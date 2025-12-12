const express = require("express");
const router = express.Router();
const pool = require("../db");

// POST /api/cart/add  → Add a product to cart
router.post("/add", async (req, res) => {
  try {
    const { id, name, price, category, discount = 0, rating = 0, Image } = req.body;

    if (!id || !name || !price) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    // Ensure category exists
    let categoryId = null;
    if (category) {
      const [catRows] = await pool.query("SELECT id FROM categories WHERE name = ?", [category]);
      if (catRows.length === 0) {
        return res.status(400).json({ message: "Invalid category" });
      }
      categoryId = catRows[0].id;
    }

    // Insert/update into products table (slug optional now)
    await pool.query(
      `INSERT INTO products (id, name, price, stock, category_id, image_url, slug)
       VALUES (?, ?, ?, 1, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         name = ?, price = ?, category_id = ?, image_url = ?, stock = stock + 1`,
      [
        id, name, price, categoryId, Image || "", "", "",
        name, price, categoryId, Image || ""
      ]
    );

    res.json({ message: "Added to cart successfully" });

  } catch (err) {
    console.error("Backend Cart Error:", err);
    res.status(500).json({ message: "Server error while adding to cart" });
  }
});

module.exports = router;
