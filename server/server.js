const express = require('express');
const app = express();

// Optional: middleware, routes etc.
app.get('/', (req, res) => {
  res.send('Hello, Splitzy!');
});

app.listen(3000, () => {
  console.log('Server is running on port 3000');
});

