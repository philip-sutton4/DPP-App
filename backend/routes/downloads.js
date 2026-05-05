const express = require('express');
const downloadService = require('../services/qrCodeDownloadService');

const router = express.Router();

router.get('/zip', (req, res) => {
    const gtinsParam = req.query.gtins;
    if (!gtinsParam) {
      return res.status(400).send('No GTINs provided');
    }
  
    const gtins = gtinsParam.split(',');
  
    res.attachment('qr-codes.zip');  // Set the download header for ZIP file
    
    // Use service to create the ZIP archive
    const archive = downloadService.createZipForGTINs(gtins);

    archive.on('error', err => {
      console.error(err);
      res.status(500).send({ error: 'Error creating ZIP' });
    });
  
    archive.pipe(res);  // Pipe the archive to the response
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