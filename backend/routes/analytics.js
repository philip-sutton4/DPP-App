const express = require('express');
const router = express.Router();
const User = require('../models/user');
const PRODUCT = require('../models/product');

// user metrics
router.get('/registeredUsers', async (req, res) => {
    try {
        const userCount = await User.countDocuments({email: { $ne: null }});
        res.json({ count: userCount });
    }
        catch (err) {
            console.error(err);
            res.status(500).json({ msg: 'Metric error' });
        }
    });

//document metrics
router.get('/documentsStoredInDatabase', async (req, res) => {
    try {
        const documentCount = await PRODUCT.countDocuments({gtin: { $ne: null }});
        res.json({ count: documentCount });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: 'Metric error' });
    }
});


module.exports = router;