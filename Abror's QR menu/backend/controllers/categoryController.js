const upload = require("../middleware/upload");
const path = require("path");
const fs = require("fs");
const { readDB, writeDB, makeId, ownsRestaurant, fail } = require("../config/db");
const { isValidOrderIndex } = require("../middleware/validator");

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

exports.getCategories = async (req, res) => {
  const db = await readDB();
  const access = ownsRestaurant(db, req.user, req.params.rid);
  if (!access.ok) return fail(res, access);

  const categories = db.categories
    .filter(c => c.restaurant_id === req.params.rid && c.is_active !== false)
    .sort((a, b) => a.order_index - b.order_index);

  res.json({ success: true, data: categories, message: "Kategoriyalar" });
};

exports.createCategory = async (req, res) => {
  const db = await readDB();
  const access = ownsRestaurant(db, req.user, req.params.rid);
  if (!access.ok) return fail(res, access);

  const name = req.body.name ? String(req.body.name).trim() : "";
  if (!name) {
    return res.status(400).json({ success: false, error: "Kategoriya nomi kiritilishi shart", statusCode: 400 });
  }

  if (req.body.order_index !== undefined && !isValidOrderIndex(req.body.order_index)) {
    return res.status(400).json({ success: false, error: "Tartib raqami musbat butun son bo'lishi kerak", statusCode: 400 });
  }

  const category = {
    id: makeId("c"),
    restaurant_id: req.params.rid,
    name,
    description: req.body.description ? String(req.body.description).trim() : "",
    image_url: req.file ? upload.url(req.file) : "",
    order_index: Number(req.body.order_index || 0),
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  db.categories.push(category);
  await writeDB(db);
  res.json({ success: true, data: category, message: "Kategoriya yaratildi" });
};

exports.updateCategory = async (req, res) => {
  const db = await readDB();
  const access = ownsRestaurant(db, req.user, req.params.rid);
  if (!access.ok) return fail(res, access);

  const c = db.categories.find(x => x.id === req.params.id && x.restaurant_id === req.params.rid && x.is_active !== false);
  if (!c) return res.status(404).json({ success: false, error: "Kategoriya topilmadi", statusCode: 404 });

  if (req.body.name !== undefined) {
    const name = String(req.body.name).trim();
    if (!name) return res.status(400).json({ success: false, error: "Kategoriya nomi bo'sh bo'lishi mumkin emas", statusCode: 400 });
    c.name = name;
  }

  if (req.body.description !== undefined) {
    c.description = String(req.body.description).trim();
  }

  if (req.body.order_index !== undefined) {
    if (!isValidOrderIndex(req.body.order_index)) {
      return res.status(400).json({ success: false, error: "Tartib raqami musbat butun son bo'lishi kerak", statusCode: 400 });
    }
    c.order_index = Number(req.body.order_index);
  }

  if (req.file) {
    deleteOldFile(c.image_url);
    c.image_url = upload.url(req.file);
  }
  c.updated_at = new Date().toISOString();

  await writeDB(db);
  res.json({ success: true, data: c, message: "Kategoriya yangilandi" });
};

exports.deleteCategory = async (req, res) => {
  const db = await readDB();
  const access = ownsRestaurant(db, req.user, req.params.rid);
  if (!access.ok) return fail(res, access);

  const c = db.categories.find(x => x.id === req.params.id && x.restaurant_id === req.params.rid);
  if (!c) return res.status(404).json({ success: false, error: "Kategoriya topilmadi", statusCode: 404 });

  c.is_active = false;
  c.updated_at = new Date().toISOString();
  db.menuItems.forEach(i => {
    if (i.category_id === c.id) i.is_available = false;
  });
  await writeDB(db);
  res.json({ success: true, data: null, message: "Kategoriya o'chirildi" });
};

exports.reorderCategories = async (req, res) => {
  const db = await readDB();
  const access = ownsRestaurant(db, req.user, req.params.rid);
  if (!access.ok) return fail(res, access);

  const orders = Array.isArray(req.body.orders) ? req.body.orders : [];
  orders.forEach(item => {
    const c = db.categories.find(x => x.id === item.id && x.restaurant_id === req.params.rid);
    if (c && isValidOrderIndex(item.order_index)) {
      c.order_index = Number(item.order_index);
    }
  });
  await writeDB(db);
  res.json({ success: true, data: null, message: "Tartib yangilandi" });
};
