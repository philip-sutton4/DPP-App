require('dotenv').config({
  path: `.env.${process.env.NODE_ENV}`
});
const express = require("express");
const database = require('./config/database');
const auth = require('./routes/auth');
const uploadRoutes = require('./routes/uploads');
const downloadRoutes = require('./routes/downloads');
const downloadProducts = require('./routes/products');
const downloadUsers = require('./routes/users');
const configPath = process.env.CONFIG_PATH;
const config = require(configPath);

const app = express();
app.use(express.json());

database.connect();

const port = config.server.port || 3000;

const cors = require('cors');
app.use(cors({
    origin: config.cors.allowed_url,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  }));

app.use('/auth', auth);
app.use('/uploads', uploadRoutes);
app.use('/downloads', downloadRoutes);
app.use('/products', downloadProducts);
app.use('/users', downloadUsers);

app.get("/", (req, res) => {
  res.send("Hello World!");
});

app.listen(port, () => {
  console.log(`Example app listening on port ${port}!`);
});
