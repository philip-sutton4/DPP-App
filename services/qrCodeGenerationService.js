const { uploadCounter, uploadDurationHistogram, tracer } = require('../telemetry');
const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');
const QRCode = require('qrcode');
const PRODUCT = require('../models/product');
const { SpanStatusCode } = require('@opentelemetry/api');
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

// ── Validation ────────────────────────────────────────────────────────────────

const REQUIRED_FIELDS = ['GTIN (01)', 'Batch Number (10)'];

function validateRow(row) {
  const missingFields = REQUIRED_FIELDS.filter(field => !row[field] || row[field].trim() === '');
  if (missingFields.length > 0) {
    throw new Error(`Missing required fields: ${missingFields.join(', ')}`);
  }
}

// ── GS1 Digital Link ──────────────────────────────────────────────────────────

function buildGs1DigitalLink(gtin, serialNumber) {
  return `${BASE_URL}/01/${gtin}/21/${serialNumber}`;
}

// ── HTML Generation ───────────────────────────────────────────────────────────

function generateProductHtml(gtin, productData) {
  let rows = '';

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
      rows += `
        <tr>
          <td class="label">${key}</td>
          <td>${value}</td>
        </tr>
      `;
    }
  }

  return `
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
          ${rows}
        </table>
      </div>
    </div>
  </body>
  </html>
  `;
}

// ── File Operations ───────────────────────────────────────────────────────────

function writeHtmlFile(gtin, serialNumber, htmlContent) {
  const folderPath = path.join(htmlOutputDir, '/01', gtin, '/21', serialNumber);
  const filePath = path.join(folderPath, 'index.html');

  if (!fs.existsSync(folderPath)) {
    fs.mkdirSync(folderPath, { recursive: true });
  }

  fs.writeFileSync(filePath, htmlContent);
  console.log(`✅ HTML file saved: ${filePath}`);
  return filePath;
}

function removeHtmlFile(gtin, serialNumber) {
  const folderPath = path.join(htmlOutputDir, '/01', gtin, '/21', serialNumber);
  if (fs.existsSync(folderPath)) {
    fs.rmSync(folderPath, { recursive: true, force: true });
    console.log(`🗑️ HTML file removed for GTIN ${gtin}`);
  }
}

function removeQrFile(gtin) {
  const outputPath = path.join(outputDir, `${gtin}.svg`);
  if (fs.existsSync(outputPath)) {
    fs.rmSync(outputPath, { force: true });
    console.log(`🗑️ QR file removed for GTIN ${gtin}`);
  }
}

// ── Database ──────────────────────────────────────────────────────────────────

async function writeToDb(gtinRecord) {
  await PRODUCT.create(gtinRecord);
}

async function removeFromDb(gtin) {
  await PRODUCT.deleteOne({ gtin });
  console.log(`🗑️ DB record removed for GTIN ${gtin}`);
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

// ── Per-GTIN Processing ───────────────────────────────────────────────────────

async function processGtin(row) {
  const gtin = row['GTIN (01)'] || 'unknown';

  return tracer.startActiveSpan(`processGtin ${gtin}`, async (span) => {
    try {
      // 1. Validate required fields
      validateRow(row);

      const expirationDate = row['Expiration Date (17)'] || 'noexpdate';
      const batchNumber = row['Batch Number (10)'];
      const serialNumber = row['Serial Number (21)'] || 'noSerial';

      span.setAttributes({
        'gtin': gtin,
        'gtin.batch': batchNumber,
        'gtin.serial': serialNumber,
        'gtin.expiration': expirationDate,
      });

      // 2. Check for duplicates
      const exists = await checkIfGtinExists(gtin);
      if (exists) {
        console.log(`⚠️ GTIN ${gtin} already exists in DB. Skipping.`);
        span.setAttributes({ 'gtin.status': 'skipped' });
        span.end();
        return 'skipped';
      }

      // 3. Write DB record first
      await writeToDb({ gtin, serialNumber, expirationDate, batchNumber });
      console.log(`✅ DB record saved for GTIN ${gtin}`);

      let htmlFilePath = null;
      let qrGenerated = false;

      try {
        // 4. Generate HTML
        const productData = {};
        for (const [key, value] of Object.entries(row)) {
          productData[key] = value;
        }
        const htmlContent = generateProductHtml(gtin, productData);
        htmlFilePath = writeHtmlFile(gtin, serialNumber, htmlContent);

        // 5. Generate QR code
        const link = buildGs1DigitalLink(gtin, serialNumber);
        const qrFilePath = path.join(outputDir, `${gtin}.svg`);
        await QRCode.toFile(qrFilePath, link, {
          errorCorrectionLevel: 'M',
          type: 'svg',
          margin: 2,
          width: 300,
        });
        qrGenerated = true;

        console.log(`✅ GS1 Digital Link QR saved: ${qrFilePath}`);
        span.setAttributes({ 'gtin.status': 'success' });
        span.end();
        return 'success';

      } catch (fileErr) {
        // 6. Rollback — remove any files that were generated and the DB record
        console.error(`❌ File generation failed for GTIN ${gtin}:`, fileErr);

        if (htmlFilePath) removeHtmlFile(gtin, serialNumber);
        if (qrGenerated) removeQrFile(gtin);
        await removeFromDb(gtin);

        span.recordException(fileErr);
        span.setStatus({ code: SpanStatusCode.ERROR, message: fileErr.message });
        span.setAttributes({ 'gtin.status': 'error', 'gtin.error': 'file_generation_failed' });
        span.end();
        return 'error';
      }

    } catch (err) {
      // Validation or unexpected errors
      span.recordException(err);
      span.setStatus({ code: SpanStatusCode.ERROR, message: err.message });
      span.setAttributes({ 'gtin.status': 'error', 'gtin.error': 'validation_failed' });
      span.end();
      throw err; // rethrow so processCsv catch handles it
    }
  });
}

// ── Main CSV Processor ────────────────────────────────────────────────────────

async function processCsv(filePath) {
  const results = [];
  const skippedGtins = [];
  let successCount = 0;
  let skippedCount = 0;
  let errorCount = 0;

  return new Promise((resolve, reject) => {
    fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (row) => results.push(row))
      .on('end', async () => {
        try {
          for (const row of results) {
            const gtin = row['GTIN (01)'] || 'unknown';
            const gtinStart = Date.now();

            try {
              const status = await processGtin(row);
              const gtinDuration = Date.now() - gtinStart;

              uploadCounter.add(1, { status });

              if (status === 'success') {
                uploadDurationHistogram.record(gtinDuration);
                successCount++;
              } else if (status === 'skipped') {
                skippedCount++;
                skippedGtins.push(gtin);
              } else {
                errorCount++;
              }

            } catch (gtinErr) {
              // Validation errors or unexpected errors
              uploadCounter.add(1, { status: 'error' });
              errorCount++;
              console.error(`❌ Error processing GTIN ${gtin}:`, gtinErr.message);
            }
          }

          console.log(`✅ ${successCount} GTIN(s) added`);
          console.log(`⚠️ ${skippedCount} GTIN(s) skipped`);
          console.log(`❌ ${errorCount} GTIN(s) failed`);

          resolve({ total: successCount, skipped: skippedCount, errors: errorCount, skippedGtins });
        } catch (err) {
          reject(err);
        }
      })
      .on('error', reject);
  });
}

module.exports = { processCsv };