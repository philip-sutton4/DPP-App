const mongoose = require('mongoose');
const Schema = mongoose.Schema;
const ProductSchema = new Schema ({
    gtin: {
        type: String,
        required: true,
        unique: true
    },
    expirationDate: {
        type: String,
        required: true
    },
    batchNumber: {
        type: String,
        required: true,
        unique: true
    },
    serialNumber: {
        type: String,
        required: true
    }
    });

module.exports = mongoose.model('product', ProductSchema, 'products');