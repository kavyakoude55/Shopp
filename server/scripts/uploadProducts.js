// server/scripts/uploadProducts.js
const path = require("path");
const { v2: cloudinary } = require("cloudinary");
const pool = require("../db");
require("dotenv").config();

// 1. Cloudinary config
cloudinary.config({
  cloud_name: process.env.CLOUD_NAME,
  api_key: process.env.API_KEY,
  api_secret: process.env.API_SECRET,
});

// 2. Base path to Vue assets folder
const assetsBase = path.join(__dirname, "..", "..", "client", "src", "assets");

// 3. Products map (now includes categoryId)

// Helper to make a slug from name
function makeSlug(name) {
  return name.toLowerCase().replace(/\s+/g, "-");
}

// 4. Upload one image + update/insert DB
async function uploadProductImage(absPath, item) {
  const { id, name, price, categoryId } = item;
  const slug = makeSlug(name);

  try {
    const result = await cloudinary.uploader.upload(absPath);
    const url = result.secure_url;

    // Try UPDATE first
    const [updateRes] = await pool.query(
      "UPDATE products SET image_url = ? WHERE id = ?",
      [url, id]
    );

    if (updateRes.affectedRows === 0) {
      // No row → INSERT with slug + category_id
      const [insertRes] = await pool.query(
        `INSERT INTO products (id, name, slug, price, stock, category_id, image_url)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [id, name, slug, price, 10, categoryId, url]
      );

      console.log(
        `🆕 Inserted product ${id} (${name}) with URL:\n   ${url}`
      );
    } else {
      console.log(`✅ Updated product ${id} with URL:\n   ${url}`);
    }
  } catch (err) {
    console.error(`❌ Upload failed for product ${id}:`);
    console.error(err);
  }
}

// 5. Loop over all products
async function run() {
  console.log("Assets base path:", assetsBase);
  for (const item of productsToUpload) {
    const absPath = path.join(assetsBase, item.file);
    console.log(`⬆️ Uploading ${absPath} for product ${item.id}...`);
    await uploadProductImage(absPath, item);
  }

  console.log("🎉 Done uploading all images.");
  process.exit(0);
}

run();
