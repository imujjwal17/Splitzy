require('dotenv').config();
const express = require('express');
const connectDB = require('./src/config/db');

const app = express();

connectDB();

app.get('/', (req, res) => {
  res.send('Hello, Splitzy!');
});

app.listen(3000, () => {
  console.log('Server is running on port 3000');
});
