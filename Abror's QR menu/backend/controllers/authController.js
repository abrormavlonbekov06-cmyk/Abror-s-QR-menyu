const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { readDB, writeDB } = require("../config/db");
const { isValidEmail, isValidPassword } = require("../middleware/validator");

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function signAccessToken(user) {
  return jwt.sign(
    { id: user.id, full_name: user.full_name, email: user.email, role: user.role, version: user.token_version || 0 },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "1h" }
  );
}

function signRefreshToken(user) {
  return jwt.sign(
    { id: user.id, type: "refresh", jti: crypto.randomUUID() },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "7d" }
  );
}

function safeUser(user) {
  return {
    id: user.id,
    full_name: user.full_name,
    email: user.email,
    role: user.role,
    is_active: user.is_active,
    must_change_password: !!user.must_change_password
  };
}

exports.login = async (req, res) => {
  const { email, password } = req.body || {};

  if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
    return res.status(400).json({ success: false, error: "Email va parol kiritilishi shart", statusCode: 400 });
  }

  const db = await readDB();
  const cleanEmail = String(email).trim().toLowerCase();
  const user = db.users.find(u => String(u.email).toLowerCase() === cleanEmail && u.is_active);

  if (!user) {
    return res.status(400).json({ success: false, error: "Email yoki parol xato", statusCode: 400 });
  }

  const match = await bcrypt.compare(password, user.password);
  if (!match) {
    return res.status(400).json({ success: false, error: "Email yoki parol xato", statusCode: 400 });
  }

  const token = signAccessToken(user);
  const refreshToken = signRefreshToken(user);

  // Faqat SHA-256 hashini saqlaymiz, plain tokenni o'chiramiz
  user.refresh_token_hash = hashToken(refreshToken);
  delete user.refresh_token;
  user.updated_at = new Date().toISOString();
  await writeDB(db);

  res.json({
    success: true,
    data: { token, refreshToken, user: safeUser(user) },
    message: "Login muvaffaqiyatli"
  });
};

exports.me = async (req, res) => {
  const db = await readDB();
  const user = db.users.find(u => u.id === req.user.id && u.is_active);
  if (!user) return res.status(404).json({ success: false, error: "Foydalanuvchi topilmadi", statusCode: 404 });
  res.json({ success: true, data: safeUser(user), message: "OK" });
};

exports.logout = async (req, res) => {
  const db = await readDB();
  const user = db.users.find(u => u.id === req.user.id);
  if (user) {
    user.token_version = (user.token_version || 0) + 1;
    user.refresh_token_hash = "";
    delete user.refresh_token;
    user.updated_at = new Date().toISOString();
    await writeDB(db);
  }
  res.json({ success: true, data: null, message: "Logout qilindi" });
};

exports.refresh = async (req, res) => {
  const { refreshToken } = req.body || {};
  if (!refreshToken) return res.status(401).json({ success: false, error: "Refresh token talab qilinadi", statusCode: 401 });

  try {
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    if (decoded.type !== "refresh") {
      return res.status(401).json({ success: false, error: "Noto'g'ri token turi", statusCode: 401 });
    }

    const incomingHash = hashToken(refreshToken);
    const db = await readDB();
    const user = db.users.find(u => u.id === decoded.id && u.is_active && u.refresh_token_hash === incomingHash);

    if (!user) {
      return res.status(401).json({ success: false, error: "Refresh token eskirgan yoki bekor qilingan", statusCode: 401 });
    }

    // Token rotation: yangi access va refresh token yaratamiz
    const token = signAccessToken(user);
    const newRefreshToken = signRefreshToken(user);

    user.refresh_token_hash = hashToken(newRefreshToken);
    delete user.refresh_token;
    user.updated_at = new Date().toISOString();
    await writeDB(db);

    res.json({
      success: true,
      data: { token, refreshToken: newRefreshToken, user: safeUser(user) },
      message: "Token yangilandi"
    });
  } catch (err) {
    return res.status(401).json({ success: false, error: "Refresh token muddati tugagan yoki noto'g'ri", statusCode: 401 });
  }
};

exports.changePassword = async (req, res) => {
  const { oldPassword, newPassword } = req.body || {};

  if (!oldPassword || !newPassword) {
    return res.status(400).json({ success: false, error: "Eski parol va yangi parol kiritilishi shart", statusCode: 400 });
  }

  if (!isValidPassword(newPassword)) {
    return res.status(400).json({
      success: false,
      error: "Yangi parol kamida 8 ta belgidan iborat bo'lishi va kamida bitta harf hamda bitta raqamni o'z ichiga olishi kerak",
      statusCode: 400
    });
  }

  const db = await readDB();
  const user = db.users.find(u => u.id === req.user.id);
  if (!user) return res.status(404).json({ success: false, error: "Foydalanuvchi topilmadi", statusCode: 404 });

  const match = await bcrypt.compare(oldPassword, user.password);
  if (!match) return res.status(400).json({ success: false, error: "Eski parol noto'g'ri", statusCode: 400 });

  user.password = await bcrypt.hash(newPassword, 12);
  user.token_version = (user.token_version || 0) + 1;
  // Parol o'zgarganda barcha refresh tokenlar bekor qilinadi
  user.refresh_token_hash = "";
  delete user.refresh_token;
  user.must_change_password = false;
  user.updated_at = new Date().toISOString();
  await writeDB(db);

  res.json({ success: true, data: null, message: "Parol muvaffaqiyatli o'zgartirildi" });
};
