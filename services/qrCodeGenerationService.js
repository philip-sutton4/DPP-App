  const fs = require('fs');
  const path = require('path');
  const csv = require('csv-parser');
  const QRCode = require('qrcode');
  const PRODUCT = require('../models/product');

  const outputDir = path.resolve('codes');
  const BASE_URL = 'https://example.com'; // change to your base domain

  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  // Build GS1 Digital Link: https://yourdomain.com/01/<GTIN>/21/<Serial>
  function buildGs1DigitalLink(gtin, serialNumber) {
    return `${BASE_URL}/01/${gtin}/21/${serialNumber}`;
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
                continue; // Skip further processing if the record already exists
              }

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

            console.log(`✅ ${gtinData.length} GTIN(s) added`);
            console.log(`⚠️ ${skippedCount} GTIN(s) skipped`);

            resolve({ total: gtinData.length, skipped: skippedCount, skippedGtins: skippedGtins });
          } catch (err) {
            reject(err);
          }
        })
        .on('error', reject);
    });
  }

  module.exports = { processCsv };
