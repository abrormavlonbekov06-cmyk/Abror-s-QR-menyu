let editingRestaurantId = null;
let restaurantList = [];
const restaurantForm = document.getElementById("restaurantForm");
const restaurantGrid = document.getElementById("restaurantGrid");

async function loadRestaurants() {
  try {
    const list = await api("/api/restaurants");
    restaurantList = list;
    if (!restaurantGrid) return;
    if (!list.length) {
      restaurantGrid.innerHTML = `<div class="empty">Hali restoran yo‘q. Formadan yangi restoran qo‘shing.</div>`;
      return;
    }
    restaurantGrid.innerHTML = list.map(r => `
      <div class="card">
        <img class="rest-img" 
             src="${esc(r.cover_url || r.logo_url || '/assets/img/placeholder.svg')}" 
             alt="${esc(r.name)}"
             loading="lazy"
             width="320" height="200"
             onerror="this.src='/assets/img/placeholder.svg'">
        <h2>${esc(r.name)}</h2>
        <p class="muted">📍 ${esc(r.address)}</p>
        <p class="muted">🕒 ${esc(r.working_hours || 'Belgilanmagan')}</p>
        <div class="actions" style="margin-top:14px">
          <button class="btn secondary" onclick="editRestaurant('${esc(r.id)}')">Tahrirlash</button>
          <button class="btn" onclick="makeQR('${esc(r.id)}')">QR yaratish</button>
          <a class="btn secondary" href="/pages/categories.html?rid=${encodeURIComponent(r.id)}">Kategoriyalar</a>
          <a class="btn secondary" target="_blank" href="/public-menu/menu.html?id=${encodeURIComponent(r.id)}">Menu</a>
          <button class="btn danger" onclick="deleteRestaurant('${esc(r.id)}')">O‘chirish</button>
        </div>
      </div>
    `).join("");
  } catch (err) {
    toast(err.message || "Restoranlarni yuklashda xatolik");
  }
}

if (restaurantForm) {
  restaurantForm.onsubmit = async e => {
    e.preventDefault();
    try {
      const fd = new FormData(restaurantForm);
      if(user().role !== "superadmin") fd.delete("admin_id");
      await api(editingRestaurantId ? `/api/restaurants/${editingRestaurantId}` : "/api/restaurants", { method: editingRestaurantId ? "PUT" : "POST", body: fd });
      resetRestaurantForm();
      toast("Restoran saqlandi");
      loadRestaurants();
    } catch (err) {
      toast(err.message || "Restoran qo‘shishda xatolik");
    }
  };
}

async function makeQR(id) {
  try {
    await api(`/api/restaurants/${id}/qr`, { method: "POST" });
    toast("QR yaratildi");
    location.href = "/pages/qr-view.html";
  } catch (err) {
    toast(err.message || "QR yaratishda xatolik");
  }
}

async function deleteRestaurant(id) {
  if (!confirm("Restoranni o‘chirasizmi? Uning barcha menyusi nofaol bo‘ladi!")) return;
  try {
    await api(`/api/restaurants/${id}`, { method: "DELETE" });
    toast("Restoran o‘chirildi");
    loadRestaurants();
  } catch (err) {
    toast(err.message || "O‘chirishda xatolik");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  renderLayout({ title: "Restoran Boshqaruvi" });
  loadRestaurants();
  loadAssignments();
});

async function loadAssignments(){
 if(user()?.role!=='superadmin')return;
 try{const admins=await api('/api/admins');document.getElementById('adminAssignment').classList.remove('hidden');document.getElementById('adminSelect').innerHTML=[user(),...admins.filter(a=>a.is_active)].map(a=>'<option value="'+esc(a.id)+'">'+esc(a.full_name)+(a.role==='superadmin'?' (men)':'')+'</option>').join('');}catch(e){toast(e.message);}
}
function resetRestaurantForm(){editingRestaurantId=null;restaurantForm.reset();document.getElementById('restaurantFormTitle').textContent='Restoran qo‘shish';restaurantForm.querySelector('[type=submit]').textContent='Restoran qo‘shish';document.getElementById('cancelRestaurantEdit').classList.add('hidden');}
function editRestaurant(id){const r=restaurantList.find(r=>r.id===id);if(!r)return;resetRestaurantForm();editingRestaurantId=id;for(const key of ['name','description','address','phone','working_hours','instagram','telegram','website','admin_id']){const el=restaurantForm.elements.namedItem(key);if(el)el.value=r[key]||'';}document.getElementById('restaurantFormTitle').textContent='Restoranni tahrirlash';restaurantForm.querySelector('[type=submit]').textContent='O‘zgarishlarni saqlash';document.getElementById('cancelRestaurantEdit').classList.remove('hidden');restaurantForm.scrollIntoView({behavior:'smooth'});}
