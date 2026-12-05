// Kiritilgan ma'lumotlarni o'zbek tilidagi toza xabarlar bilan tekshirish helperlari

function isValidEmail(email) {
  if (!email || typeof email !== "string") return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function isValidPassword(password) {
  if (!password || typeof password !== "string") return false;
  if (password.length < 8) return false;
  const hasLetter = /[a-zA-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  return hasLetter && hasNumber;
}

function isValidUrl(url) {
  if (!url || typeof url !== "string") return true; // Bo'sh bo'lsa ixtiyoriy
  return /^https?:\/\/.+/i.test(url.trim());
}

function isValidPrice(price) {
  if (price === undefined || price === null || price === "") return false;
  const num = Number(price);
  return !isNaN(num) && num >= 0;
}

function isValidOrderIndex(index) {
  if (index === undefined || index === null || index === "") return true;
  const num = Number(index);
  return Number.isInteger(num) && num >= 0;
}

module.exports = {
  isValidEmail,
  isValidPassword,
  isValidUrl,
  isValidPrice,
  isValidOrderIndex
};
