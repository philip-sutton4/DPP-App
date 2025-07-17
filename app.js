const express = require("express");
const database = require('./config/database');
const auth = require('./routes/auth');
const uploadRoutes = require('./routes/uploads');
const downloadRoutes = require('./routes/downloads');
const downloadProducts = require('./routes/products');
const downloadUsers = require('./routes/users');
const cors = require('cors');

const app = express();
app.use(express.json());
database.connect();
const port = 3000;
app.use(cors());
app.use(cors({
    origin: 'http://localhost:9000',
    methods: ['GET', 'POST'],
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
