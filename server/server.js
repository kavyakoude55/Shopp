// server/server.js
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const productsRouter = require('./routes/products');

const app = express();

app.use(cors());
app.use(express.json());

// Routes
app.use('/api/products', productsRouter);


const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

const cartRoutes = require("./routes/cart");
app.use("/api/cart", cartRoutes);