const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');
const QRCode = require('qrcode');

const outputDir = path.resolve('codes');
const BASE_URL = 'https://example.com'; // change to your base domain

if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

// Build GS1 Digital Link: https://yourdomain.com/01/<GTIN>/21/<Serial>
function buildGs1DigitalLink(gtin, serial) {
  return `${BASE_URL}/01/${gtin}/21/${serial}`;
}

async function processCsv(filePath) {
  const results = [];

  return new Promise((resolve, reject) => {
    fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (row) => results.push(row))
      .on('end', async () => {
        try {
          for (const row of results) {
            const gtin = row['GTIN (01)'];
            const serial = row['Serial Number (21)'] || 'noserial';
            const link = buildGs1DigitalLink(gtin, serial);

            const outputPath = path.join(outputDir, `${gtin}.svg`);

            await QRCode.toFile(outputPath, link, {
              errorCorrectionLevel: 'M',
              type: 'svg',
              margin: 2,
              width: 300,
            });

            console.log(`✅ GS1 Digital Link QR saved: ${outputPath}`);
          }

          resolve({ total: results.length });
        } catch (err) {
          reject(err);
        }
      })
      .on('error', reject);
  });
}

module.exports = { processCsv };
