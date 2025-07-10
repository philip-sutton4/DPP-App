const express = require('express');
const upload = require('../services/uploadService');
const { processCsv } = require('../services/qrCodeGenerationService');
const downloadService = require('../services/qrCodeDownloadService');
const archiver = require('archiver');

const router = express.Router();

router.post('/csv', upload.single('csvFile'), async (req, res) => {
  if (!req.file) {
    return res.status(400).send('No file uploaded or invalid file type.');
  }
  try {
    const result = await processCsv(req.file.path);
    res.send({
      message: 'CSV file uploaded and QR codes generated successfully.',
      filename: req.file.filename,
      path: req.file.path,
      qrCodesSaved: result.total
    });
  } catch (err) {
    console.error('QR generation error:', err);
    res.status(500).send({
      message: 'Error generating QR codes from CSV',
      error: err.message
    });
  }
});

router.get('/zip', (req, res) => {
    // Receive multiple gtins as comma-separated query param, e.g. ?gtins=012,098,123
    const gtinsParam = req.query.gtins;
    if (!gtinsParam) {
      return res.status(400).send('No GTINs provided');
    }
  
    const gtins = gtinsParam.split(',');
  
    res.attachment('qr-codes.zip'); // sets headers to force download
  
    const archive = archiver('zip', { zlib: { level: 9 } });
    archive.on('error', err => {
      console.error(err);
      res.status(500).send({ error: 'Error creating ZIP' });
    });
  
    archive.pipe(res);
  
    gtins.forEach(gtin => {
      if (downloadService.qrCodeExists(gtin)) {
        const filePath = downloadService.getQRCodePath(gtin);
        // Add file to ZIP with its GTIN as filename inside ZIP
        archive.file(filePath, { name: `${gtin}.svg` });
      }
    });
  
    archive.finalize();
  });

router.get('/:gtin', (req, res) => {
    const { gtin } = req.params;
  
    if (!downloadService.qrCodeExists(gtin)) {
      return res.status(404).send('QR code not found');
    }
  
    const filePath = downloadService.getQRCodePath(gtin);
    res.download(filePath, `${gtin}.svg`, err => {
      if (err) {
        console.error('Error sending file:', err);
        res.status(500).send('Server error');
      }
    });
  });

module.exports = router;