const express = require('express');
const upload = require('../services/uploadService');
const { processCsv } = require('../services/qrCodeGenerationService');

const router = express.Router();

router.post('/csv', upload.single('csvFile'), async (req, res) => {
  if (!req.file) {
    return res.status(400).send('No file uploaded or invalid file type.');
  }
  try {
    const result = await processCsv(req.file.path);
    res.json({
      message: 'CSV file uploaded and QR codes generated successfully.',
      filename: req.file.filename,
      path: req.file.path,
      qrCodesSaved: {
        total: result.total,
        skipped: result.skipped,
        skippedGtins: result.skippedGtins
      }
    });
  } catch (err) {
    console.error('QR generation error:', err);
    res.status(500).send({
      message: 'Error generating QR codes from CSV',
      error: err.message
    });
  }
});


module.exports = router;