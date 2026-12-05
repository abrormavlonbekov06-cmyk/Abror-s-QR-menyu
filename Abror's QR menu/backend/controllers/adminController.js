const bcrypt = require("bcryptjs");
const { readDB, writeDB, makeId } = require("../config/db");
const { isValidEmail, isValidPassword } = require("../middleware/validator");

function safeAdmin(admin) {
  const { password, refresh_token, refresh_token_hash, ...safe } = admin;
  return safe;
}

exports.getAdmins = async (req, res) => {
  const db = await readDB();
  const admins = db.users.filter(u => u.role === "admin").map(safeAdmin);
  res.json({ success: true, data: admins, message: "Adminlar ro'yxati" });
};

exports.getAdmin = async (req, res) => {
  const db = await readDB();
  const admin = db.users.find(u => u.id === req.params.id && u.role === "admin");
  if (!admin) return res.status(404).json({ success: false, error: "Admin topilmadi", statusCode: 404 });
  res.json({ success: true, data: safeAdmin(admin), message: "Admin ma'lumoti" });
};

exports.createAdmin = async (req, res) => {
  const { full_name, email, password } = req.body || {};

  if (!full_name || !String(full_name).trim()) {
    return res.status(400).json({ success: false, error: "Admin ismi kiritilishi shart", statusCode: 400 });
  }

  if (!isValidEmail(email)) {
    return res.status(400).json({ success: false, error: "To'g'ri email manzil kiriting (masalan: admin@example.com)", statusCode: 400 });
  }

  if (!isValidPassword(password)) {
    return res.status(400).json({
      success: false,
      error: "Parol kamida 8 ta belgidan iborat bo'lishi va kamida bitta harf hamda bitta raqamni o'z ichiga olishi kerak",
      statusCode: 400
    });
  }

  const db = await readDB();
  const cleanEmail = String(email).trim().toLowerCase();
  if (db.users.some(u => String(u.email).toLowerCase() === cleanEmail)) {
    return res.status(400).json({ success: false, error: "Ushbu email bilan foydalanuvchi allaqachon mavjud", statusCode: 400 });
  }

  const admin = {
    id: makeId("u"),
    full_name: String(full_name).trim(),
    email: cleanEmail,
    password: await bcrypt.hash(password, 10),
    role: "admin",
    is_active: true,
    must_change_password: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  db.users.push(admin);
  await writeDB(db);
  res.json({ success: true, data: safeAdmin(admin), message: "Admin muvaffaqiyatli yaratildi" });
};

exports.updateAdmin = async (req, res) => {
  const db = await readDB();
  const admin = db.users.find(u => u.id === req.params.id && u.role === "admin");
  if (!admin) return res.status(404).json({ success: false, error: "Admin topilmadi", statusCode: 404 });

  if (req.body.email) {
    if (!isValidEmail(req.body.email)) {
      return res.status(400).json({ success: false, error: "To'g'ri email manzil kiriting", statusCode: 400 });
    }
    const cleanEmail = String(req.body.email).trim().toLowerCase();
    if (db.users.some(u => u.id !== admin.id && String(u.email).toLowerCase() === cleanEmail)) {
      return res.status(400).json({ success: false, error: "Ushbu email boshqa foydalanuvchida mavjud", statusCode: 400 });
    }
    admin.email = cleanEmail;
  }

  if (req.body.full_name !== undefined) {
    if (!String(req.body.full_name).trim()) {
      return res.status(400).json({ success: false, error: "Admin ismi bo'sh bo'lishi mumkin emas", statusCode: 400 });
    }
    admin.full_name = String(req.body.full_name).trim();
  }

  if (req.body.password) {
    if (!isValidPassword(req.body.password)) {
      return res.status(400).json({
        success: false,
        error: "Yangi parol kamida 8 ta belgidan iborat bo'lishi va kamida bitta harf hamda bitta raqamni o'z ichiga olishi kerak",
        statusCode: 400
      });
    }
    admin.password = await bcrypt.hash(req.body.password, 12);
    admin.token_version = (admin.token_version || 0) + 1;
    admin.must_change_password = true;
    admin.refresh_token_hash = "";
    delete admin.refresh_token;
  }

  admin.updated_at = new Date().toISOString();
  await writeDB(db);

  res.json({ success: true, data: safeAdmin(admin), message: "Admin ma'lumotlari yangilandi" });
};

exports.deleteAdmin = async (req, res) => {
  const db = await readDB();
  const admin = db.users.find(u => u.id === req.params.id && u.role === "admin");
  if (!admin) return res.status(404).json({ success: false, error: "Admin topilmadi", statusCode: 404 });

  admin.is_active = false;
  admin.refresh_token_hash = "";
  delete admin.refresh_token;
  admin.updated_at = new Date().toISOString();

  // Admin o'chirilganda uning barcha restoranlari va kategoriyalarini nofaol (deactivate) qilish
  const adminRestaurants = db.restaurants.filter(r => r.admin_id === admin.id);
  adminRestaurants.forEach(r => {
    r.is_active = false;
    r.updated_at = new Date().toISOString();
    db.categories.forEach(c => {
      if (c.restaurant_id === r.id) {
        c.is_active = false;
        c.updated_at = new Date().toISOString();
      }
    });
  });

  await writeDB(db);
  res.json({ success: true, data: null, message: "Admin va unga tegishli restoranlar o'chirildi" });
};

exports.toggleAdmin = async (req, res) => {
  const db = await readDB();
  const admin = db.users.find(u => u.id === req.params.id && u.role === "admin");
  if (!admin) return res.status(404).json({ success: false, error: "Admin topilmadi", statusCode: 404 });

  admin.is_active = !admin.is_active;
  admin.token_version = (admin.token_version || 0) + 1;
  if (!admin.is_active) {
    admin.refresh_token_hash = "";
    delete admin.refresh_token;
  }
  admin.updated_at = new Date().toISOString();
  await writeDB(db);
  res.json({ success: true, data: safeAdmin(admin), message: "Admin holati o'zgartirildi" });
};
