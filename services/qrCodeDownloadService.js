const path = require('path');
const fs = require('fs');
const archiver = require('archiver');

const codesDir = path.resolve(__dirname, '../codes');

function getQRCodePath(gtin) {
  return path.join(codesDir, `${gtin}.svg`);
}

function qrCodeExists(gtin) {
  const filePath = getQRCodePath(gtin);
  return fs.existsSync(filePath);
}

// New service function to handle ZIP creation
function createZipForGTINs(gtins) {
  const archive = archiver('zip', { zlib: { level: 9 } });
  
  const validGTINs = gtins.filter(gtin => qrCodeExists(gtin));  // Filter valid GTINs
  
  validGTINs.forEach(gtin => {
    const filePath = getQRCodePath(gtin);
    archive.file(filePath, { name: `${gtin}.svg` });
  });
  
  archive.finalize();  // Finalize the zip creation
  
  return archive;
}

module.exports = {
  getQRCodePath,
  qrCodeExists,
  createZipForGTINs  // Expose the new method
};