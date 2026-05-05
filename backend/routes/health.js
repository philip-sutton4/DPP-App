const express = require('express');
const router = express.Router();
const { isHealthy } = require('../config/database');

router.get('/', (req, res) => {
  if (!isHealthy()) {
    return res.status(503).json({ status: 'unhealthy', db: 'disconnected' });
  }
  res.status(200).json({ status: 'ok' });
});

module.exports = router;