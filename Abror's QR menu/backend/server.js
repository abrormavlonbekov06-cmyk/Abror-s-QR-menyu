require("express-async-errors");
require("dotenv").config({ path: require("path").join(__dirname, ".env") });

const express = require("express");
const cors = require("cors");
const path = require("path");
const os = require("os");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const errorHandler = require("./middleware/errorHandler");

const authRoutes = require("./routes/auth");
const adminRoutes = require("./routes/admins");
const restaurantRoutes = require("./routes/restaurants");
const categoryRoutes = require("./routes/categories");
const menuRoutes = require("./routes/menus");
const statsController = require("./controllers/statsController");
const { auth } = require("./middleware/auth");

// ── Startup JWT maxfiylik tekshiruvi ──
function checkSecret(name) {
  const val = process.env[name];
  if (!val || val.length < 32) {
    console.error(`\n❌ XAVFSIZLIK XATOSI: ${name} topilmadi yoki 32 belgidan qisqa!`);
    console.error(`Generatsiya qilish uchun quyidagi buyruqni bering:`);
    console.error(`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"\n`);
    process.exit(1);
  }
}
checkSecret("JWT_SECRET");
checkSecret("JWT_REFRESH_SECRET");

const app = express();
const PORT = process.env.PORT || 5000;

// ── Trust Proxy sozlamasi ──
const trustProxy = process.env.TRUST_PROXY;
if (trustProxy === "1" || trustProxy === "true") {
  app.set("trust proxy", 1);
}

// ── Helmet & CSP ──
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
      imgSrc: ["'self'", "data:", "blob:", "https:", "http:"],
      connectSrc: ["'self'"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
      frameAncestors: ["'none'"]
    }
  },
  crossOriginEmbedderPolicy: false
}));

// ── CORS sozlamasi ──
const allowedOriginsEnv = process.env.ALLOWED_ORIGINS;
let corsOptions;
if (allowedOriginsEnv && allowedOriginsEnv.trim()) {
  const origins = allowedOriginsEnv.split(",").map(o => o.trim()).filter(Boolean);
  corsOptions = { origin: origins, credentials: true };
} else {
  corsOptions = { origin: false, credentials: true }; // Faqat same-origin
}
app.use(cors(corsOptions));

app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));

// ── Uploads & Frontend statik fayllari ──
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.use(express.static(path.join(__dirname, "../frontend")));

app.get("/", (req, res) => {
  res.redirect("/public-menu/menu.html");
});

// ── Rate Limiting (15 daqiqada IP dan 10 ta urinish) ──
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: "Juda ko'p urinish. 15 daqiqadan keyin qaytadan urinib ko'ring.",
    statusCode: 429
  }
});

app.use("/api/auth/login", authLimiter);
app.use("/api/auth/refresh", authLimiter);

// ── Marshrutlar ──
app.use("/api/auth", authRoutes);
app.use("/api/admins", adminRoutes);
app.use("/api/restaurants", restaurantRoutes);
app.use("/api", categoryRoutes);
app.use("/api", menuRoutes);
app.get("/api/stats", auth, statsController.getStats);

app.use(errorHandler);

function getLanUrl() {
  const nets = os.networkInterfaces();
  for (const list of Object.values(nets)) {
    for (const net of list || []) {
      if (net.family === "IPv4" && !net.internal) {
        return `http://${net.address}:${PORT}`;
      }
    }
  }
  return null;
}

if (require.main === module) app.listen(PORT, "0.0.0.0", () => {
  const lanUrl = getLanUrl();
  console.log(`QR Menu System ishlayapti: http://localhost:${PORT}`);
  if (lanUrl) console.log(`Telefon uchun LAN URL: ${lanUrl}`);
  console.log("QR skaner ishlashi uchun telefon va notebook bir xil Wi‑Fi tarmog'ida bo'lsin.");
});

app.get("/admin",(req,res)=>res.redirect("/pages/login.html"));
module.exports=app;
