const upload = require("../middleware/upload");
const path = require("path");
const fs = require("fs");
const { readDB, writeDB, makeId, ownsCategory, fail } = require("../config/db");
const { isValidPrice, isValidOrderIndex, isValidUrl } = require("../middleware/validator");

function deleteOldFile(filePath) {
  if (!filePath || typeof filePath !== "string") return;
  if (filePath.startsWith("http://") || filePath.startsWith("https://") || filePath.includes("assets/img/")) return;
  if (!/^\/uploads\/images\/[a-zA-Z0-9.-]+$/.test(filePath)) return;
  const fullPath = path.join(__dirname, "..", filePath);
  try {
    if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
  } catch (e) {
    // e'tiborga olinmaydi
  }
}

exports.getItems = async (req, res) => {
  const db = await readDB();
  const access = ownsCategory(db, req.user, req.params.cid);
  if (!access.ok) return fail(res, access);

  const items = db.menuItems
    .filter(i => i.category_id === req.params.cid)
    .sort((a, b) => a.order_index - b.order_index);
  res.json({ success: true, data: items, message: "Taomlar" });
};

exports.createItem = async (req, res) => {
  const db = await readDB();
  const access = ownsCategory(db, req.user, req.params.cid);
  if (!access.ok) return fail(res, access);

  const name = req.body.name ? String(req.body.name).trim() : "";
  if (!name) {
    return res.status(400).json({ success: false, error: "Taom nomi kiritilishi shart", statusCode: 400 });
  }

  if (!isValidPrice(req.body.price)) {
    return res.status(400).json({ success: false, error: "Narx 0 yoki undan katta son bo'lishi kerak", statusCode: 400 });
  }

  if (req.body.order_index !== undefined && !isValidOrderIndex(req.body.order_index)) {
    return res.status(400).json({ success: false, error: "Tartib raqami musbat butun son bo'lishi kerak", statusCode: 400 });
  }

  if (req.body.image_url && !isValidUrl(req.body.image_url) && !req.body.image_url.startsWith("/")) {
    return res.status(400).json({ success: false, error: "Rasm manzili to'g'ri URL bo'lishi kerak", statusCode: 400 });
  }

  const item = {
    id: makeId("m"),
    category_id: req.params.cid,
    name,
    description: req.body.description ? String(req.body.description).trim() : "",
    image_url: req.file ? upload.url(req.file) : (req.body.image_url ? String(req.body.image_url).trim() : ""),
    price: Number(req.body.price),
    weight: req.body.weight ? String(req.body.weight).trim() : "",
    calories: req.body.calories ? String(req.body.calories).trim() : "",
    is_available: req.body.is_available !== "false" && req.body.is_available !== false,
    is_popular: req.body.is_popular === "true" || req.body.is_popular === true || req.body.is_popular === "on",
    order_index: Number(req.body.order_index || 0),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  db.menuItems.push(item);
  await writeDB(db);
  res.json({ success: true, data: item, message: "Taom yaratildi" });
};

exports.updateItem = async (req, res) => {
  const db = await readDB();
  const access = ownsCategory(db, req.user, req.params.cid);
  if (!access.ok) return fail(res, access);

  const item = db.menuItems.find(x => x.id === req.params.id && x.category_id === req.params.cid);
  if (!item) return res.status(404).json({ success: false, error: "Taom topilmadi", statusCode: 404 });

  if (req.body.name !== undefined) {
    const name = String(req.body.name).trim();
    if (!name) return res.status(400).json({ success: false, error: "Taom nomi bo'sh bo'lishi mumkin emas", statusCode: 400 });
    item.name = name;
  }

  if (req.body.price !== undefined) {
    if (!isValidPrice(req.body.price)) {
      return res.status(400).json({ success: false, error: "Narx 0 yoki undan katta son bo'lishi kerak", statusCode: 400 });
    }
    item.price = Number(req.body.price);
  }

  if (req.body.order_index !== undefined) {
    if (!isValidOrderIndex(req.body.order_index)) {
      return res.status(400).json({ success: false, error: "Tartib raqami musbat butun son bo'lishi kerak", statusCode: 400 });
    }
    item.order_index = Number(req.body.order_index);
  }

  if (req.body.image_url !== undefined && !req.file) {
    const imgUrl = String(req.body.image_url).trim();
    if (imgUrl && !isValidUrl(imgUrl) && !imgUrl.startsWith("/")) {
      return res.status(400).json({ success: false, error: "Rasm manzili to'g'ri URL bo'lishi kerak", statusCode: 400 });
    }
    item.image_url = imgUrl;
  }

  ["description", "weight", "calories"].forEach(k => {
    if (req.body[k] !== undefined) item[k] = String(req.body[k]).trim();
  });

  if (req.body.is_available !== undefined) {
    item.is_available = req.body.is_available === "true" || req.body.is_available === true || req.body.is_available === "on";
  }

  if (req.body.is_popular !== undefined) {
    item.is_popular = req.body.is_popular === "true" || req.body.is_popular === true || req.body.is_popular === "on";
  }

  if (req.file) {
    deleteOldFile(item.image_url);
    item.image_url = upload.url(req.file);
  }
  item.updated_at = new Date().toISOString();

  await writeDB(db);
  res.json({ success: true, data: item, message: "Taom yangilandi" });
};

exports.deleteItem = async (req, res) => {
  const db = await readDB();
  const item = db.menuItems.find(x => x.id === req.params.id && x.category_id === req.params.cid);
  if (!item) return res.status(404).json({ success: false, error: "Taom topilmadi", statusCode: 404 });

  const access = ownsCategory(db, req.user, item.category_id);
  if (!access.ok) return fail(res, access);

  deleteOldFile(item.image_url);

  db.menuItems = db.menuItems.filter(x => x.id !== req.params.id);
  await writeDB(db);
  res.json({ success: true, data: null, message: "Taom o'chirildi" });
};

exports.toggleItem = async (req, res) => {
  const db = await readDB();
  const item = db.menuItems.find(x => x.id === req.params.id && x.category_id === req.params.cid);
  if (!item) return res.status(404).json({ success: false, error: "Taom topilmadi", statusCode: 404 });

  const access = ownsCategory(db, req.user, item.category_id);
  if (!access.ok) return fail(res, access);

  item.is_available = !item.is_available;
  item.updated_at = new Date().toISOString();
  await writeDB(db);
  res.json({ success: true, data: item, message: "Mavjudlik holati o'zgartirildi" });
};

exports.publicMenu = async (req, res) => {
  const db = await readDB();
  const restaurant = db.restaurants.find(r => (req.params.restaurantId === "default" || r.id === req.params.restaurantId) && r.is_active !== false);
  if (!restaurant) return res.status(404).json({ success: false, error: "Restoran topilmadi", statusCode: 404 });

  const categories = db.categories
    .filter(c => c.restaurant_id === restaurant.id && c.is_active !== false)
    .sort((a, b) => a.order_index - b.order_index)
    .map(c => ({
      ...c,
      items: db.menuItems
        .filter(i => i.category_id === c.id && i.is_available !== false)
        .sort((a, b) => a.order_index - b.order_index)
    }));

  const popular = categories.flatMap(c => c.items.map(i => ({ ...i, category_name: c.name }))).filter(i => i.is_popular);
  res.json({ success: true, data: { restaurant, categories, popular }, message: "Public menu" });
};

exports.publicCategories = async (req, res) => {
  const db = await readDB();
  const restaurant = db.restaurants.find(r => r.id === req.params.restaurantId && r.is_active !== false);
  if (!restaurant) return res.status(404).json({ success: false, error: "Restoran topilmadi", statusCode: 404 });
  const categories = db.categories.filter(c => c.restaurant_id === req.params.restaurantId && c.is_active !== false);
  res.json({ success: true, data: categories, message: "Public categories" });
};

exports.publicCategoryItems = async (req, res) => {
  const db = await readDB();
  const restaurant = db.restaurants.find(r => r.id === req.params.restaurantId && r.is_active !== false);
  if (!restaurant) return res.status(404).json({ success: false, error: "Restoran topilmadi", statusCode: 404 });

  const category = db.categories.find(c => c.id === req.params.cid && c.restaurant_id === req.params.restaurantId && c.is_active !== false);
  if (!category) return res.status(404).json({ success: false, error: "Kategoriya topilmadi", statusCode: 404 });

  const items = db.menuItems.filter(i => i.category_id === category.id && i.is_available !== false);
  res.json({ success: true, data: { category, items }, message: "Public category items" });
};
