const express = require('express');
const PRODUCT = require('../models/product');

const router = express.Router();

router.get('/', async (req, res) => {
    try {
        const allProducts = await PRODUCT.find();
        res.json(allProducts);

    } catch (err) {
        res.status(500).send('Internal Server Error');
        console.log(err);
    }
});

router.delete('/', async (req, res) => {
  try {
    const gtin = req.body.gtin;

    if (!gtin) {
      return res.status(400).json({ error: 'Missing gtin in request body' });
    }

    const result = await PRODUCT.deleteMany({ gtin: gtin });

    res.json({
      message: `${result.deletedCount} product(s) deleted.`,
      deletedCount: result.deletedCount,
    });
  } catch (err) {
    console.error(err);
    res.status(500).send('Internal Server Error');
  }
});

module.exports = router;