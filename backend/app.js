require('./telemetry');
require('dotenv').config({
  path: `.env.${process.env.NODE_ENV}`
});
const express = require("express");
const cors = require('cors');
const database = require('./config/database');
const health = require('./routes/health')
const auth = require('./routes/auth');
const uploadRoutes = require('./routes/uploads');
const downloadRoutes = require('./routes/downloads');
const downloadProducts = require('./routes/products');
const downloadUsers = require('./routes/users');
const analyticsRoutes = require('./routes/analytics');
const configPath = process.env.CONFIG_PATH;
const config = require(configPath);

const app = express();
app.use(express.json());

if (process.env.NODE_ENV === 'local') {
  app.use(cors());
}

database.connect();

const port = config.server.port || 3000;

app.use('/health', health);
app.use('/auth', auth);
app.use('/uploads', uploadRoutes);
app.use('/downloads', downloadRoutes);
app.use('/products', downloadProducts);
app.use('/users', downloadUsers);
app.use('/analytics', analyticsRoutes);

app.get("/", (req, res) => {
  res.send("Hello World!");
});

app.listen(port, () => {
  console.log(`Example app listening on port ${port}!`);
});
