const upload = require("../middleware/upload");
const path = require("path");
const fs = require("fs");
const QRCode = require("qrcode");
const os = require("os");
const { readDB, writeDB, makeId, ownsRestaurant, fail } = require("../config/db");
const { isValidUrl } = require("../middleware/validator");

function cleanBaseUrl(value) {
  let baseUrl = String(value || "").trim();
  if (baseUrl.startsWith("BASE_URL=")) baseUrl = baseUrl.replace(/^BASE_URL=/, "").trim();
  return baseUrl.replace(/\/$/, "");
}

function getLanAddress() {
  const nets = os.networkInterfaces();
  for (const list of Object.values(nets)) {
    for (const net of list || []) {
      if (net.family === "IPv4" && !net.internal) return net.address;
    }
  }
  return "";
}

function getBaseUrl(req) {
  const envBase = cleanBaseUrl(process.env.BASE_URL);
  const host = req.get("host") || `localhost:${process.env.PORT || 5000}`;
  const proto = req.headers["x-forwarded-proto"] || req.protocol || "http";
  const requestBase = `${proto}://${host}`;

  if (envBase && !envBase.includes("localhost") && !envBase.includes("127.0.0.1") && !envBase.includes("0.0.0.0")) {
    return envBase;
  }

  if (process.env.VERCEL || !/^(localhost|127\.0\.0\.1)(:|$)/.test(host)) return requestBase;
  const lan = getLanAddress();
  const port = host.split(":")[1] || process.env.PORT || 5000;
  if (lan) return `http://${lan}:${port}`;

  return requestBase;
}

function deleteOldFile(filePath) {
  if (!filePath || typeof filePath !== "string") return;
  // Faqat o'zimizning yuklangan rasmlarimizni o'chiramiz, tashqi URL yoki default logoni emas
  if (filePath.startsWith("http://") || filePath.startsWith("https://") || filePath.includes("assets/img/")) return;
  if (!/^\/uploads\/images\/[a-zA-Z0-9.-]+$/.test(filePath)) return;
  const fullPath = path.join(__dirname, "..", filePath);
  try {
    if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
  } catch (e) {
    // fayl o'chirishdagi xato jarayonni to'xtatmasligi kerak
  }
}

exports.getRestaurants = async (req, res) => {
  const db = await readDB();
  const list = req.user.role === "superadmin"
    ? db.restaurants.filter(r => r.is_active !== false)
    : db.restaurants.filter(r => r.admin_id === req.user.id && r.is_active !== false);
  res.json({ success: true, data: list, message: "Restoranlar" });
};

exports.createRestaurant = async (req, res) => {
  const name = req.body.name ? String(req.body.name).trim() : "";
  const address = req.body.address ? String(req.body.address).trim() : "";

  if (!name) {
    return res.status(400).json({ success: false, error: "Restoran nomi kiritilishi shart", statusCode: 400 });
  }
  if (!address) {
    return res.status(400).json({ success: false, error: "Restoran manzili kiritilishi shart", statusCode: 400 });
  }

  if (req.body.instagram && !isValidUrl(req.body.instagram)) {
    return res.status(400).json({ success: false, error: "Instagram manzili to'g'ri URL bo'lishi kerak (http:// yoki https://)", statusCode: 400 });
  }
  if (req.body.telegram && !isValidUrl(req.body.telegram)) {
    return res.status(400).json({ success: false, error: "Telegram manzili to'g'ri URL bo'lishi kerak (http:// yoki https://)", statusCode: 400 });
  }
  if (req.body.website && !isValidUrl(req.body.website)) {
    return res.status(400).json({ success: false, error: "Veb-sayt manzili to'g'ri URL bo'lishi kerak (http:// yoki https://)", statusCode: 400 });
  }

  const db = await readDB();
  if (req.user.role === 'superadmin' && req.body.admin_id && !db.users.some(u=>u.id===req.body.admin_id && u.is_active)) return res.status(400).json({success:false,error:'Faol adminni tanlang'});
  const restaurant = {
    id: makeId("r"),
    admin_id: req.user.role === "superadmin" && req.body.admin_id ? req.body.admin_id : req.user.id,
    name,
    description: req.body.description ? String(req.body.description).trim() : "",
    address,
    phone: req.body.phone ? String(req.body.phone).trim() : "",
    logo_url: req.files?.logo ? upload.url(req.files.logo[0]) : "",
    cover_url: req.files?.cover ? upload.url(req.files.cover[0]) : "",
    instagram: req.body.instagram ? String(req.body.instagram).trim() : "",
    telegram: req.body.telegram ? String(req.body.telegram).trim() : "",
    website: req.body.website ? String(req.body.website).trim() : "",
    working_hours: req.body.working_hours ? String(req.body.working_hours).trim() : "",
    is_active: true,
    qr_code_url: "",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  db.restaurants.push(restaurant);
  await writeDB(db);
  res.json({ success: true, data: restaurant, message: "Restoran yaratildi" });
};

exports.updateRestaurant = async (req, res) => {
  const db = await readDB();
  const access = ownsRestaurant(db, req.user, req.params.id);
  if (!access.ok) return fail(res, access);
  const r = access.restaurant;
  if (req.body.admin_id !== undefined && req.user.role === 'superadmin') {
    if (!db.users.some(u=>u.id===req.body.admin_id && u.is_active)) return res.status(400).json({success:false,error:'Faol adminni tanlang'});
    r.admin_id=req.body.admin_id;
  }
  if (['name','address'].some(k=>req.body[k] !== undefined && !String(req.body[k]).trim())) return res.status(400).json({success:false,error:'Nom va manzilni kiriting'});

  if (req.body.instagram && !isValidUrl(req.body.instagram)) {
    return res.status(400).json({ success: false, error: "Instagram manzili to'g'ri URL bo'lishi kerak", statusCode: 400 });
  }
  if (req.body.telegram && !isValidUrl(req.body.telegram)) {
    return res.status(400).json({ success: false, error: "Telegram manzili to'g'ri URL bo'lishi kerak", statusCode: 400 });
  }
  if (req.body.website && !isValidUrl(req.body.website)) {
    return res.status(400).json({ success: false, error: "Veb-sayt manzili to'g'ri URL bo'lishi kerak", statusCode: 400 });
  }

  ["name", "description", "address", "phone", "instagram", "telegram", "website", "working_hours"].forEach(k => {
    if (req.body[k] !== undefined) r[k] = String(req.body[k]).trim();
  });

  if (req.files?.logo) {
    deleteOldFile(r.logo_url);
    r.logo_url = upload.url(req.files.logo[0]);
  }
  if (req.files?.cover) {
    deleteOldFile(r.cover_url);
    r.cover_url = upload.url(req.files.cover[0]);
  }
  r.updated_at = new Date().toISOString();

  await writeDB(db);
  res.json({ success: true, data: r, message: "Restoran yangilandi" });
};

exports.deleteRestaurant = async (req, res) => {
  const db = await readDB();
  const access = ownsRestaurant(db, req.user, req.params.id);
  if (!access.ok) return fail(res, access);

  access.restaurant.is_active = false;
  access.restaurant.updated_at = new Date().toISOString();
  db.categories.forEach(c => {
    if (c.restaurant_id === req.params.id) {
      c.is_active = false;
      c.updated_at = new Date().toISOString();
    }
  });
  await writeDB(db);
  res.json({ success: true, data: null, message: "Restoran o'chirildi" });
};

exports.generateQR = async (req, res, next) => {
  try {
    const db = await readDB();
    const access = ownsRestaurant(db, req.user, req.params.id);
    if (!access.ok) return fail(res, access);
    const r = access.restaurant;

    const manualBase = cleanBaseUrl(req.body && req.body.base_url);
    const baseUrl = manualBase || getBaseUrl(req);
    const menuUrl = `${baseUrl}/public-menu/menu.html?id=${encodeURIComponent(r.id)}`;
    if (!isValidUrl(baseUrl)) return res.status(400).json({success:false,error:'To‘g‘ri https:// manzil kiriting'});
    r.qr_code_url = await QRCode.toDataURL(menuUrl,{width:320,margin:2});
    r.qr_menu_url = menuUrl;
    r.updated_at = new Date().toISOString();
    await writeDB(db);

    res.json({
      success: true,
      data: {
        qr_url: r.qr_code_url,
        qr_full_url: r.qr_code_url,
        menu_url: menuUrl,
        base_url: baseUrl
      },
      message: "QR kod yaratildi"
    });
  } catch (err) {
    next(err);
  }
};

exports.downloadQR = async (req, res) => {
  const db = await readDB();
  const access = ownsRestaurant(db, req.user, req.params.id);
  if (!access.ok) return fail(res, access);
  const r = access.restaurant;

  if (!r.qr_code_url) return res.status(404).json({ success: false, error: "QR topilmadi", statusCode: 404 });
  if (!r.qr_code_url.startsWith('data:image/png;base64,')) return res.status(404).json({success:false,error:'QR kodni qayta yarating'});
  res.type('png').attachment('menu-qr.png').send(Buffer.from(r.qr_code_url.split(',')[1],'base64'));
};
