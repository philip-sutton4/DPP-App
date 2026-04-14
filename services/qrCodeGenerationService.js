const { uploadCounter, skippedCounter, uploadDurationHistogram } = require('../telemetry');
const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');
const QRCode = require('qrcode');
const PRODUCT = require('../models/product');
require('dotenv').config();
const configPath = process.env.CONFIG_PATH;

const config = require(configPath);

const outputDir = path.resolve('codes');
const htmlOutputDir = path.resolve('html');
const BASE_URL = config.product_pages.base_url;

  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }
  if (!fs.existsSync(htmlOutputDir)) {
  fs.mkdirSync(htmlOutputDir, { recursive: true });
}

  function buildGs1DigitalLink(gtin, serialNumber) {
    return `${BASE_URL}/01/${gtin}/21/${serialNumber}`;
  }

function generateProductHtml(gtin, productData) {
  let rows = '';

  // Loop through the product data to dynamically create the rows for the HTML table
  for (const [key, value] of Object.entries(productData)) {
    if (value.includes(';')) {
      const items = value.split(';');

      items.forEach(item => {
        const [subKey, subValue] = item.split(':');
        if (subKey && subValue) {
          rows += `
            <tr>
              <td class="label">${subKey.trim()}</td>
              <td>${subValue.trim()}</td>
            </tr>
          `;
        }
      });
    } else {
      // If no semicolons, just display the key-value as is
      rows += `
        <tr>
          <td class="label">${key}</td>
          <td>${value}</td>
        </tr>
      `;
    }
  }

  const htmlContent = `
  <!DOCTYPE html>
  <html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
    <title>Digital Product Passport – ${gtin}</title>
    <style>
      body { font-family: Arial, sans-serif; margin: 0; padding: 20px; background: #f4f4f4; color: #333; }
      .passport { background: #fff; padding: 20px; max-width: 800px; margin: auto; box-shadow: 0 0 10px rgba(0,0,0,0.1); border-radius: 8px; }
      h1, h2 { color: #00695c; }
      .section { margin-bottom: 20px; }
      table { width: 100%; border-collapse: collapse; margin-top: 10px; }
      table, th, td { border: 1px solid #ddd; }
      th, td { padding: 10px; text-align: left; }
      .label { font-weight: bold; }
    </style>
  </head>
  <body>
    <div class="passport">
      <h1>Digital Product Passport</h1>
      <h2>${gtin}</h2>

      <div class="section">
        <h3>📦 Product Information</h3>
        <table>
          ${rows} <!-- Inject dynamic rows here -->
        </table>
      </div>
    </div>
  </body>
  </html>
  `;
  return htmlContent;
}

  // Write HTML file to disk
  function writeHtmlFile(gtin, serialNumber, htmlContent) {
  const folderPath = path.join(htmlOutputDir, '/01', gtin, '/21', serialNumber);  // Fix the folder path construction
  const filePath = path.join(folderPath, 'index.html');  // Fix file path construction (removed extra brace)

  // Create directory if it doesn't exist
  if (!fs.existsSync(folderPath)) {
    fs.mkdirSync(folderPath, { recursive: true });
  }

  // Write the HTML file
  fs.writeFileSync(filePath, htmlContent);
  console.log(`✅ HTML file saved: ${filePath}`);
}



  async function writeToDb(gtinData) {
    try {
      // Insert GTINs using the Product model
      await PRODUCT.insertMany(gtinData);
    } catch (err) {
      console.error('Error saving GTINs to MongoDB:', err);
    }
  }

  async function checkIfGtinExists(gtin) {
    try {
      const existingProduct = await PRODUCT.findOne({ gtin });
      return existingProduct ? true : false;
    } catch (err) {
      console.error('Error checking if GTIN exists in DB:', err);
      return false;
    }
  }

  async function processCsv(filePath) {
    const results = [];
    const gtinData = [];
    let skippedCount = 0;
    let skippedGtins = [];

    const startTime = Date.now();

    return new Promise((resolve, reject) => {
      fs.createReadStream(filePath)
        .pipe(csv())
        .on('data', (row) => results.push(row))
        .on('end', async () => {
          try {
            for (const row of results) {
              const gtin = row['GTIN (01)'];
              const expirationDate = row['Expiration Date (17)'] || 'noexpdate';
              const batchNumber = row['Batch Number (10)'];
              const serialNumber = row['Serial Number (21)'] || 'noSerial';

              const exists = await checkIfGtinExists(gtin);
              if (exists) {
                skippedCount++;
                skippedGtins.push(gtin);
                console.log(`⚠️ GTIN ${gtin} already exists in DB. Skipping QR generation.`);
                continue;
              }
              
              const productData = {};
                for (const [key, value] of Object.entries(row)) {
                  productData[key] = value;
                }

            // Generate HTML for each GTIN
            const htmlContent = generateProductHtml(gtin, productData);
            writeHtmlFile(gtin, serialNumber, htmlContent);

              const link = buildGs1DigitalLink(gtin, serialNumber);

              gtinData.push({ gtin, serialNumber, expirationDate, batchNumber});

              const outputPath = path.join(outputDir, `${gtin}.svg`);

              await QRCode.toFile(outputPath, link, {
                errorCorrectionLevel: 'M',
                type: 'svg',
                margin: 2,
                width: 300,
              });

              console.log(`✅ GS1 Digital Link QR saved: ${outputPath}`);
            }

            if (gtinData.length > 0) {
              await writeToDb(gtinData);
            }

            const durationMs = Date.now() - startTime;

            uploadCounter.add(gtinData.length, { status: 'success' });
            skippedCounter.add(skippedCount);
            uploadDurationHistogram.record(durationMs, {
            file: path.basename(filePath),
          });

            console.log(`✅ ${gtinData.length} GTIN(s) added`);
            console.log(`⚠️ ${skippedCount} GTIN(s) skipped`);

            resolve({ total: gtinData.length, skipped: skippedCount, skippedGtins: skippedGtins });
          } catch (err) {
            uploadCounter.add(1, { status: 'error' });
            reject(err);
          }
        })
        .on('error', reject);
    });
  }

  module.exports = { processCsv };
