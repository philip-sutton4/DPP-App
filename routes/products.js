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

module.exports = router;