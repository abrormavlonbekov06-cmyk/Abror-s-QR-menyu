const jwt = require("jsonwebtoken");
const { readDB } = require("../config/db");

async function auth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) return res.status(401).json({ success: false, error: "Token talab qilinadi", statusCode: 401 });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const db = await readDB();
    const user = db.users.find(u => u.id === decoded.id && u.is_active);
    if (!user) return res.status(401).json({ success: false, error: "Foydalanuvchi faol emas yoki topilmadi", statusCode: 401 });

    if ((decoded.version || 0) !== (user.token_version || 0)) return res.status(401).json({success:false,error:"Qayta kiring"});
    req.user = { id: user.id, full_name: user.full_name, email: user.email, role: user.role };

    // must_change_password tekshiruvi (faqat change-password va logout marshrutlariga ruxsat)
    const isExempt = req.originalUrl.includes("/change-password") || req.originalUrl.includes("/logout");
    if (user.must_change_password && !isExempt) {
      return res.status(403).json({
        success: false,
        error: "Avval parolingizni o'zgartirishingiz shart",
        statusCode: 403,
        must_change_password: true
      });
    }

    next();
  } catch (err) {
    return res.status(401).json({ success: false, error: "Token noto'g'ri yoki muddati tugagan", statusCode: 401 });
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    // Superadmin har doim barcha admin rollari huquqlariga ega
    if (req.user.role === "superadmin" || roles.includes(req.user.role)) {
      return next();
    }
    return res.status(403).json({ success: false, error: "Ushbu amal uchun ruxsat yo'q", statusCode: 403 });
  };
}

module.exports = { auth, requireRole };
