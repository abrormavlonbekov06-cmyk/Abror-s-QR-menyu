const categorySelect = document.getElementById("categorySelect");
const itemForm = document.getElementById("itemForm");
const itemsList = document.getElementById("itemsList");
const formTitle = document.getElementById("formTitle");
const cancelEditBtn = document.getElementById("cancelEditBtn");
let currentCid = new URLSearchParams(location.search).get("cid");
let editingItemId = null;

async function loadCategoriesForItems() {
  try {
    const restaurants = await api("/api/restaurants");
    let allCategories = [];
    for (const r of restaurants) {
      const cats = await api(`/api/restaurants/${r.id}/categories`);
      cats.forEach(cat => allCategories.push({ ...cat, restaurantName: r.name }));
    }
    if (!allCategories.length) {
      if (categorySelect) categorySelect.innerHTML = `<option value="">Kategoriya topilmadi</option>`;
      if (itemsList) itemsList.innerHTML = `<div class="empty">Avval restoran va kategoriya qo‘shing.</div>`;
      return;
    }
    if (categorySelect) {
      categorySelect.innerHTML = allCategories.map(cat => `<option value="${esc(cat.id)}">${esc(cat.name)} — ${esc(cat.restaurantName)}</option>`).join("");
      if (currentCid && allCategories.some(c => c.id === currentCid)) {
        categorySelect.value = currentCid;
      } else {
        currentCid = categorySelect.value;
      }
    }
    await loadItems();
  } catch (err) {
    toast(err.message || "Kategoriyalarni yuklashda xatolik");
  }
}

async function loadItems() {
  try {
    if (categorySelect) currentCid = categorySelect.value;
    editingItemId = null;
    if (cancelEditBtn) cancelEditBtn.classList.add("hidden");
    if (formTitle) formTitle.textContent = "Yangi Taom Qo‘shish";

    if (!currentCid) {
      if (itemsList) itemsList.innerHTML = `<div class="empty">Kategoriya tanlang.</div>`;
      return;
    }
    const items = await api(`/api/categories/${currentCid}/items`);
    if (!itemsList) return;
    if (!items || !items.length) {
      itemsList.innerHTML = `<div class="empty">Bu kategoriyada hali taom yo‘q. Chap tomondagi forma orqali qo‘shing.</div>`;
      return;
    }
    itemsList.innerHTML = items.map(item => `
      <div class="admin-food-card">
        <div class="food-img-box">
          <img src="${esc(item.image_url || '/assets/img/placeholder.svg')}" 
               alt="${esc(item.name)}" 
               loading="lazy"
               width="280" height="165"
               onerror="this.src='/assets/img/placeholder.svg'">
        </div>
        <div class="food-info">
          <div class="food-title-row">
            <h3>${esc(item.name)}</h3>
            ${item.is_popular ? `<span class="badge">🔥 Mashhur</span>` : ``}
          </div>
          <p>${esc(item.description || 'Tavsif berilmagan')}</p>
          <div class="food-meta">
            <span>${esc(item.weight || 'Vazn yo‘q')}</span>
            <span>${esc(item.calories || 'Kaloriya yo‘q')}</span>
            <span class="${item.is_available === false ? 'status inactive' : 'status active'}">${item.is_available === false ? 'Tugagan' : 'Mavjud'}</span>
          </div>
          <div class="food-bottom">
            <strong>${Number(item.price || 0).toLocaleString()} so‘m</strong>
          </div>
          <div class="food-switch">
            <button class="btn secondary small-btn" onclick="editItem('${esc(item.id)}')">Tahrirlash</button>
            <button class="btn ok small-btn" onclick="toggleItem('${esc(item.id)}')">${item.is_available === false ? "Menyuda ko‘rsatish" : "Vaqtincha yashirish"}</button>
            <button class="btn danger small-btn" onclick="deleteItem('${esc(item.id)}')">O‘chirish</button>
          </div>
        </div>
      </div>
    `).join("");
  } catch (err) {
    toast(err.message || "Taomlarni yuklashda xatolik");
  }
}

if (categorySelect) {
  categorySelect.addEventListener("change", ()=>{currentCid=categorySelect.value;cancelEdit();loadItems();});
}

if (itemForm) {
  itemForm.addEventListener("submit", async function(e) {
    e.preventDefault();
    try {
      const fd = new FormData(itemForm);
      const cid = fd.get("category_id");
      if (!cid) {
        toast("Kategoriya tanlang");
        return;
      }
      fd.delete("category_id");
      fd.set("is_popular", fd.get("is_popular") === "on" ? "true" : "false");
      const url = editingItemId ? `/api/categories/${cid}/items/${editingItemId}` : `/api/categories/${cid}/items`;
      await api(url, { method: editingItemId ? "PUT" : "POST", body: fd, headers: {} });
      itemForm.reset();
      if (categorySelect) categorySelect.value = cid;
      editingItemId = null;
      if (cancelEditBtn) cancelEditBtn.classList.add("hidden");
      if (formTitle) formTitle.textContent = "Yangi Taom Qo‘shish";
      toast("Taom muvaffaqiyatli saqlandi");
      await loadItems();
    } catch (err) {
      toast(err.message || "Taomni saqlashda xatolik");
    }
  });
}

async function editItem(id) {
  try {
    const items = await api(`/api/categories/${currentCid}/items`);
    const item = items.find(x => x.id === id);
    if (!item) return toast("Taom topilmadi");
    editingItemId = id;
    if (formTitle) formTitle.textContent = "Taomni tahrirlash";
    if (cancelEditBtn) cancelEditBtn.classList.remove("hidden");
    itemForm.elements.namedItem("name").value = item.name || "";
    itemForm.price.value = item.price || 0;
    itemForm.description.value = item.description || "";
    itemForm.weight.value = item.weight || "";
    itemForm.calories.value = item.calories || "";
    itemForm.order_index.value = item.order_index || 0;
    itemForm.is_popular.checked = !!item.is_popular;
    if (categorySelect) categorySelect.value = currentCid;
    window.scrollTo({ top: 0, behavior: "smooth" });
  } catch (err) {
    toast(err.message || "Yuklashda xatolik");
  }
}

function cancelEdit() {
  editingItemId = null;
  if (itemForm) itemForm.reset();
  if (categorySelect) categorySelect.value = currentCid;
  if (formTitle) formTitle.textContent = "Yangi Taom Qo‘shish";
  if (cancelEditBtn) cancelEditBtn.classList.add("hidden");
}

async function toggleItem(id) {
  try {
    await api(`/api/categories/${currentCid}/items/${id}/toggle`, { method: "PATCH" });
    toast("Mavjudlik holati o‘zgardi");
    await loadItems();
  } catch (err) {
    toast(err.message);
  }
}

async function deleteItem(id) {
  if (!confirm("Taomni o‘chirasizmi?")) return;
  try {
    await api(`/api/categories/${currentCid}/items/${id}`, { method: "DELETE" });
    toast("Taom o‘chirildi");
    await loadItems();
  } catch (err) {
    toast(err.message || "Taomni o‘chirishda xatolik");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  renderLayout({ title: "Taomlar Boshqaruvi" });
  loadCategoriesForItems();
});
