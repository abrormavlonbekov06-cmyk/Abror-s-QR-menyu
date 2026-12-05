let restaurants = [];
const restaurantSelect = document.getElementById("restaurantSelect");
const networkStatus = document.getElementById("networkStatus");
const qrBox = document.getElementById("qrBox");
const manualBaseUrl = document.getElementById("manualBaseUrl");

async function loadRestaurants() {
  try {
    restaurants = await api("/api/restaurants");
    if (!restaurants || !restaurants.length) {
      if (restaurantSelect) restaurantSelect.innerHTML = `<option value="">Restoran topilmadi</option>`;
      if (networkStatus) networkStatus.textContent = "Avval restoran yarating";
      return;
    }
    if (restaurantSelect) {
      restaurantSelect.innerHTML = restaurants.map(r => `<option value="${esc(r.id)}">${esc(r.name)}</option>`).join("");
    }
    if (networkStatus) networkStatus.textContent = "Restoran tanlandi ✅";
  } catch (e) {
    if (networkStatus) networkStatus.textContent = "Xato: " + e.message;
    toast(e.message);
  }
}

async function generateQR() {
  try {
    const id = restaurantSelect ? restaurantSelect.value : null;
    if (!id) return toast("Avval restoran tanlang");

    const manualUrl = manualBaseUrl ? manualBaseUrl.value.trim() : "";
    const body = manualUrl ? JSON.stringify({ base_url: manualUrl }) : undefined;

    const data = await api(`/api/restaurants/${id}/qr`, {
      method: "POST",
      body
    });

    if (qrBox) {
      qrBox.innerHTML = `
        <h2>QR tayyor ✅</h2>
        <p class="muted">Telefon kamerasi bilan skaner qilib ko‘ring.</p>
        <div class="qr-image-wrap">
          <img src="${esc(data.qr_url)}" alt="QR kod" width="290" height="290" loading="lazy">
        </div>
        <div class="url-box">${esc(data.menu_url)}</div>
        <div class="qr-actions">
          <a class="btn ok" href="${esc(data.qr_url)}" download="menu-qr.png">Yuklab olish</a>
          <button class="btn secondary" onclick="window.print()">Chop etish</button>
          <a class="btn" target="_blank" href="${esc(data.menu_url)}">Menyuni ochish</a>
        </div>
        <p class="muted small">QR ichidagi URL: ${esc(data.base_url || '')}</p>
      `;
    }
    if (networkStatus) networkStatus.textContent = "QR yaratildi ✅";
    toast("QR kod muvaffaqiyatli yaratildi");
  } catch (e) {
    toast(e.message);
  }
}

function testSelectedMenu() {
  const id = (restaurantSelect && restaurantSelect.value) || "r-1";
  window.open(`/public-menu/menu.html?id=${encodeURIComponent(id)}`, "_blank");
}

document.addEventListener("DOMContentLoaded", () => {
  renderLayout({
    title: "QR Ko‘rish",
    topActions: `<button class="btn secondary" onclick="testSelectedMenu()">Menyuni test qilish</button>`
  });
  loadRestaurants();
});
