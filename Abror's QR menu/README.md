# QR menyu — mijoz uchun demo

Oddiy mehmon saytning bosh sahifasida menyuni ko‘radi. Kirish talab qilinmaydi.
Administrator uchun: /admin yoki /pages/login.html.

## Boshqaruv
1. Bosh sahifa — qisqa qo‘llanma va hisoblar.
2. Restoranlar — restoran qo‘shish, tahrirlash, o‘chirish va admin biriktirish.
3. Kategoriyalar — menyu guruhlarini qo‘shish, tahrirlash va o‘chirish.
4. Taomlar — nom, narx, tavsif, rasm; mavjudlikni yoqish/o‘chirish.
5. QR kod — mehmon menyusiga havola, yuklab olish va chop etish.
6. Adminlar — faqat bosh administrator; yangi hisoblar va kirishni boshqarish.

Yangi admin birinchi kirishda parolini yangilaydi. Bosh administrator barcha restoranlarni boshqaradi; boshqa adminlar faqat o‘zlariga biriktirilgan restoranlarni boshqaradi. Ochiq ro‘yxatdan o‘tish yo‘q.

## Lokal ishga tushirish
npm install
npm run seed
npm start

backend/.env ichida SUPERADMIN_EMAIL, SUPERADMIN_PASSWORD hamda kamida 32 belgili JWT_SECRET va JWT_REFRESH_SECRET bo‘lishi kerak. Seed mavjud menyuni saqlaydi va eski demo hisoblarni nofaol qiladi. Parollar brauzer kodida saqlanmaydi.

## Vercel
Frontend build: npm run build → public/.
API: api/index.js → Express.
PostgreSQL DATABASE_URL Vercel/Neon integratsiyasi orqali beriladi.
JWT_SECRET, JWT_REFRESH_SECRET, SUPERADMIN_EMAIL, SUPERADMIN_PASSWORD_HASH, TRUST_PROXY=1 muhit o‘zgaruvchilari server uchun kerak.
Bo‘sh baza birinchi so‘rovda backend/data/demo.json dan va parol xeshidan yaratiladi. Mavjud bazani qayta deploy o‘zgartirmaydi.

Rasmlar 2 MB gacha, PostgreSQL ichida data URL tarzida saqlanadi; bu kichik demo uchun. Katta haqiqiy loyiha uchun rasmlarni alohida obyekt saqlash xizmatiga o‘tkazish kerak. Baza versiyasi parallel o‘zgarishlarning ustiga yozilib ketishini to‘xtatadi; to‘qnashuv bo‘lsa qayta saqlash so‘raladi.

## Tekshirish
npm test
npm run build

Testlar: mehmon kirishi, bosh admin va admin huquqlari, restoran biriktirish, taom CRUD, yashirish, QR, rasm yuklash, parol va sessiya bekor qilinishi.
