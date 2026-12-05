const fs = require("fs");
const path = require("path");

const dbPath = path.join(__dirname, "../data/db.json");

function ensureShape(db){
  db.users = Array.isArray(db.users) ? db.users : [];
  db.restaurants = Array.isArray(db.restaurants) ? db.restaurants : [];
  db.categories = Array.isArray(db.categories) ? db.categories : [];
  db.menuItems = Array.isArray(db.menuItems) ? db.menuItems : [];
  return db;
}

let pool, ready;
const versions = new WeakMap();
async function database() {
 if (!pool) pool = new (require('pg').Pool)({connectionString:process.env.DATABASE_URL,max:3});
 if (!ready) ready = pool.query('CREATE TABLE IF NOT EXISTS qr_menu_state (id INTEGER PRIMARY KEY, data JSONB NOT NULL, version INTEGER NOT NULL DEFAULT 0)').catch(e=>{ready=null;throw e});
 await ready;
}
async function readDB(){
 if(process.env.DATABASE_URL){
  await database(); let result=await pool.query('SELECT data,version FROM qr_menu_state WHERE id=1');
  if (!result.rowCount && process.env.SUPERADMIN_EMAIL && process.env.SUPERADMIN_PASSWORD_HASH) {
   const initial=ensureShape(JSON.parse(fs.readFileSync(path.join(__dirname,'../data/demo.json'),'utf8')));
   initial.users=[{id:'u-owner',email:process.env.SUPERADMIN_EMAIL.trim().toLowerCase(),full_name:'Abror',password:process.env.SUPERADMIN_PASSWORD_HASH,role:'superadmin',is_active:true,must_change_password:false,created_at:new Date().toISOString()}];
   await pool.query('INSERT INTO qr_menu_state(id,data) VALUES(1,$1) ON CONFLICT DO NOTHING',[JSON.stringify(initial)]);
   result=await pool.query('SELECT data,version FROM qr_menu_state WHERE id=1');
  }
  const db=ensureShape(result.rows[0]?.data||{}); versions.set(db,result.rows[0]?.version??-1); return db;
 }
 if(process.env.VERCEL) throw new Error('DATABASE_URL sozlanmagan');
 const file=process.env.DB_FILE||dbPath;
 return ensureShape(fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{});
}
async function writeDB(db){
 if(process.env.DATABASE_URL){
  await database(); const version=versions.get(db);
  const result=version===-1
   ?await pool.query('INSERT INTO qr_menu_state(id,data) VALUES(1,$1) ON CONFLICT DO NOTHING RETURNING version',[JSON.stringify(ensureShape(db))])
   :await pool.query('UPDATE qr_menu_state SET data=$1,version=version+1 WHERE id=1 AND version=$2 RETURNING version',[JSON.stringify(ensureShape(db)),version]);
  if(!result.rowCount){const e=new Error('Boshqa admin ma’lumotni yangiladi. Sahifani yangilab qayta saqlang.');e.status=409;throw e;}
  versions.set(db,result.rows[0].version);return;
 }
 if(process.env.VERCEL) throw new Error('DATABASE_URL sozlanmagan');
 const file=process.env.DB_FILE||dbPath;
 fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file+'.tmp',JSON.stringify(ensureShape(db),null,2));fs.renameSync(file+'.tmp',file);
}

function makeId(prefix){
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 9999)}`;
}

function ownsRestaurant(db, user, restaurantId){
  const restaurant = db.restaurants.find(r => r.id === restaurantId && r.is_active !== false);
  if(!restaurant) return { ok:false, status:404, error:"Restoran topilmadi" };
  if(user.role !== "superadmin" && restaurant.admin_id !== user.id) return { ok:false, status:403, error:"Bu restoran sizga tegishli emas" };
  return { ok:true, restaurant };
}

function ownsCategory(db, user, categoryId){
  const category = db.categories.find(c => c.id === categoryId && c.is_active !== false);
  if(!category) return { ok:false, status:404, error:"Kategoriya topilmadi" };
  const access = ownsRestaurant(db, user, category.restaurant_id);
  if(!access.ok) return access;
  return { ok:true, category, restaurant:access.restaurant };
}

function fail(res, access){
  return res.status(access.status || 400).json({ success:false, error:access.error || "Xato", statusCode:access.status || 400 });
}

module.exports = { readDB, writeDB, makeId, ownsRestaurant, ownsCategory, fail };
