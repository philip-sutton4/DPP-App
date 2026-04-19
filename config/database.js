const mongoose = require("mongoose");
const path = require('path');
require('dotenv').config();

const configPath = process.env.CONFIG_PATH;
const config = require(configPath);

const MONGO_URI = `mongodb+srv://${config.db.connection_string}/${config.db.name}?retryWrites=true&w=majority&appName=Cluster0`;

const connect = async () => {
  mongoose.connection.on('connected', () => console.log('DB connection successful'));
  mongoose.connection.on('disconnected', () => console.warn('DB disconnected'));
  mongoose.connection.on('error', (err) => console.error('DB error:', err));

  await mongoose.connect(MONGO_URI, {
    serverSelectionTimeoutMS: 5000,
    heartbeatFrequencyMS: 10000,
    socketTimeoutMS: 45000,
  });
};

const isHealthy = () => mongoose.connection.readyState === 1;

module.exports = { connect, isHealthy };