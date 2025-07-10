const path = require('path');
const fs = require('fs');

const codesDir = path.resolve(__dirname, '../codes');

function getQRCodePath(gtin) {
  return path.join(codesDir, `${gtin}.svg`);
}

function qrCodeExists(gtin) {
  const filePath = getQRCodePath(gtin);
  return fs.existsSync(filePath);
}

module.exports = {
  getQRCodePath,
  qrCodeExists
};