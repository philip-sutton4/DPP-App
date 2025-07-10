const express = require("express");
const uploadRoutes = require('./routes/uploads');
const downloadRoutes = require('./routes/downloads');
const cors = require('cors');

const app = express();
const port = 3000;
app.use(cors());
app.use(cors({
    origin: 'http://localhost:9000',
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type', 'Authorization']
  }));

app.use('/uploads', uploadRoutes);
app.use('/downloads', downloadRoutes);

app.get("/", (req, res) => {
  res.send("Hello World!");
});

app.listen(port, () => {
  console.log(`Example app listening on port ${port}!`);
});
