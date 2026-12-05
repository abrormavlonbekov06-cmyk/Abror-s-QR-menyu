require("dotenv").config({ path: require("path").join(__dirname, ".env") });

const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const { readDB, writeDB } = require("./config/db");

async function seed() {
  const db = await readDB();

  const email=(process.env.SUPERADMIN_EMAIL||'').trim().toLowerCase();
  const password=process.env.SUPERADMIN_PASSWORD;
  if(!email||!password||password.length<8) throw new Error('SUPERADMIN_EMAIL va SUPERADMIN_PASSWORD sozlang');
  let owner=db.users.find(u=>u.email===email);
  if(!owner){owner={id:'u-owner',email,full_name:'Abror',password:await bcrypt.hash(password,12),role:'superadmin',is_active:true,must_change_password:false,created_at:new Date().toISOString()};db.users.push(owner);}
  for(const u of db.users){if(u.id!==owner.id&&(u.role==='superadmin'||/@qrmenu\.uz$|@example\.com$/.test(u.email))){u.is_active=false;u.refresh_token_hash='';for(const r of db.restaurants)if(r.admin_id===u.id)r.admin_id=owner.id;}}
  if (!db.restaurants.length) {
    db.restaurants.push({
      id: "r-1",
      admin_id: owner.id,
      name: "Abror Cafe",
      description: "Sifatli taomlar, yoqimli muhit va tezkor xizmat.",
      address: "Toshkent, Chilonzor tumani",
      phone: "+998 90 123 45 67",
      logo_url: "/assets/img/logo.png",
      cover_url: "https://images.unsplash.com/photo-1552566626-52f8b828add9?q=80&w=1800&auto=format&fit=crop",
      instagram: "https://instagram.com/",
      telegram: "https://t.me/",
      website: "",
      working_hours: "09:00 - 23:00",
      is_active: true,
      qr_code_url: "",
      created_at: new Date().toISOString()
    });
  }

  if (!db.categories.length) {
    db.categories.push(
      { id: "c-1", restaurant_id: "r-1", name: "Milliy taomlar", description: "Osh, manti, shashlik", image_url: "", order_index: 1, is_active: true, created_at: new Date().toISOString() },
      { id: "c-2", restaurant_id: "r-1", name: "Fast Food", description: "Burger, pizza, lavash", image_url: "", order_index: 2, is_active: true, created_at: new Date().toISOString() },
      { id: "c-3", restaurant_id: "r-1", name: "Ichimliklar", description: "Sovuq va issiq ichimliklar", image_url: "", order_index: 3, is_active: true, created_at: new Date().toISOString() },
      { id: "c-4", restaurant_id: "r-1", name: "Desertlar", description: "Shirinliklar", image_url: "", order_index: 4, is_active: true, created_at: new Date().toISOString() }
    );
  }

  if (!db.menuItems.length) {
    db.menuItems.push(
      { id: "m-1", category_id: "c-1", name: "Toshkent Oshi", description: "Mol go'shti, sabzi, guruch va ziravorlar.", image_url: "https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?q=80&w=1200&auto=format&fit=crop", price: 38000, weight: "350g", calories: "650 kcal", is_available: true, is_popular: true, order_index: 1, created_at: new Date().toISOString() },
      { id: "m-2", category_id: "c-1", name: "Shashlik Assorti", description: "Ko'mirda pishirilgan suvli shashlik.", image_url: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?q=80&w=1200&auto=format&fit=crop", price: 55000, weight: "300g", calories: "700 kcal", is_available: true, is_popular: true, order_index: 2, created_at: new Date().toISOString() },
      { id: "m-3", category_id: "c-2", name: "Double Burger", description: "Mol go'shti kotleti, cheddar pishloq va sous.", image_url: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?q=80&w=1200&auto=format&fit=crop", price: 45000, weight: "320g", calories: "780 kcal", is_available: true, is_popular: true, order_index: 1, created_at: new Date().toISOString() },
      { id: "m-4", category_id: "c-2", name: "Pepperoni Pizza", description: "Mozzarella, pepperoni va pomidor sousi.", image_url: "https://images.unsplash.com/photo-1513104890138-7c749659a591?q=80&w=1200&auto=format&fit=crop", price: 79000, weight: "30 sm", calories: "1100 kcal", is_available: true, is_popular: false, order_index: 2, created_at: new Date().toISOString() },
      { id: "m-5", category_id: "c-3", name: "Moxito", description: "Limon, yalpiz va muz.", image_url: "https://images.unsplash.com/photo-1551024709-8f23befc6f87?q=80&w=1200&auto=format&fit=crop", price: 24000, weight: "400ml", calories: "120 kcal", is_available: true, is_popular: true, order_index: 1, created_at: new Date().toISOString() },
      { id: "m-6", category_id: "c-4", name: "Chocolate Cake", description: "Yumshoq shokoladli tort va krem.", image_url: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?q=80&w=1200&auto=format&fit=crop", price: 30000, weight: "1 bo'lak", calories: "420 kcal", is_available: true, is_popular: true, order_index: 1, created_at: new Date().toISOString() }
    );
  }

  await writeDB(db);
  console.log("Seed ma'lumotlari muvaffaqiyatli saqlandi!");
  console.log('Bosh administrator tayyor. Mavjud menyu saqlandi.');
}
seed().then(()=>process.exit(0)).catch(e=>{console.error(e.message);process.exit(1)});
