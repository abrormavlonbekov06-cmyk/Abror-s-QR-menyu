let editingCategoryId=null;
let categoryList=[];
const restaurantSelect = document.getElementById("restaurantSelect");
const catForm = document.getElementById("catForm");
const catRows = document.getElementById("catRows");
let currentRid = new URLSearchParams(location.search).get("rid");

async function loadRests() {
  try {
    const rests = await api("/api/restaurants");
    if (!rests || !rests.length) {
      if (restaurantSelect) restaurantSelect.innerHTML = `<option value="">Restoran topilmadi</option>`;
      if (catRows) catRows.innerHTML = `<tr><td colspan="4" class="muted" style="text-align:center;padding:18px;">Avval restoran qo‘shing</td></tr>`;
      return;
    }
    if (restaurantSelect) {
      restaurantSelect.innerHTML = rests.map(r => `<option value="${esc(r.id)}">${esc(r.name)}</option>`).join("");
      if (currentRid && rests.some(r => r.id === currentRid)) {
        restaurantSelect.value = currentRid;
      } else {
        currentRid = restaurantSelect.value;
      }
    }
    await loadCats();
  } catch (err) {
    toast(err.message || "Restoranlarni yuklashda xatolik");
  }
}

async function loadCats() {
  try {
    if (restaurantSelect) currentRid = restaurantSelect.value;
    if (!currentRid) return;
    const cats = await api(`/api/restaurants/${currentRid}/categories`);
    categoryList=cats;
    if (!catRows) return;
    if (!cats || !cats.length) {
      catRows.innerHTML = `<tr><td colspan="4" class="muted" style="text-align:center;padding:18px;">Hali kategoriya qo‘shilmagan</td></tr>`;
      return;
    }
    catRows.innerHTML = cats.map(c => `
      <tr>
        <td><strong>${esc(c.name)}</strong></td>
        <td>${Number(c.order_index || 0)}</td>
        <td><span class="status ${c.is_active !== false ? 'active' : 'inactive'}">${c.is_active !== false ? 'Faol' : 'O‘chiq'}</span></td>
        <td class="actions">
          <a class="btn secondary small-btn" href="/pages/menu-items.html?cid=${encodeURIComponent(c.id)}">Taomlar</a>
          <button class="btn secondary small-btn" onclick="editCategory('${esc(c.id)}')">Tahrirlash</button>
          <button class="btn danger small-btn" onclick="delCat('${esc(c.id)}')">O‘chirish</button>
        </td>
      </tr>
    `).join("");
  } catch (err) {
    toast(err.message || "Kategoriyalarni yuklashda xatolik");
  }
}

if (restaurantSelect) {
  restaurantSelect.addEventListener("change", ()=>{currentRid=restaurantSelect.value;resetCategoryForm();loadCats();});
}

if (catForm) {
  catForm.addEventListener("submit", async function(e) {
    e.preventDefault();
    try {
      const fd = new FormData(catForm);
      const rid = fd.get("restaurant_id");
      if (!rid) return toast("Restoran tanlang");
      fd.delete("restaurant_id");
      await api(`/api/restaurants/${rid}/categories${editingCategoryId ? "/"+editingCategoryId : ""}`, { method: editingCategoryId ? "PUT" : "POST", body: fd });
      resetCategoryForm();
      if (restaurantSelect) restaurantSelect.value = rid;
      toast("Kategoriya saqlandi");
      await loadCats();
    } catch (err) {
      toast(err.message || "Kategoriya qo‘shishda xatolik");
    }
  });
}

async function delCat(id) {
  if (!confirm("Kategoriyani o‘chirasizmi? Unga tegishli taomlar ham nofaol bo‘ladi!")) return;
  try {
    await api(`/api/restaurants/${currentRid}/categories/${id}`, { method: "DELETE" });
    toast("Kategoriya o‘chirildi");
    await loadCats();
  } catch (err) {
    toast(err.message || "O‘chirishda xatolik");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  renderLayout({ title: "Kategoriya Boshqaruvi" });
  loadRests();
});

function resetCategoryForm(){editingCategoryId=null;catForm.reset();restaurantSelect.value=currentRid;document.getElementById('categoryFormTitle').textContent='Kategoriya qo‘shish';catForm.querySelector('[type=submit]').textContent='Kategoriya qo‘shish';document.getElementById('cancelCategoryEdit').classList.add('hidden');}
function editCategory(id){const c=categoryList.find(c=>c.id===id);if(!c)return;resetCategoryForm();editingCategoryId=id;for(const key of ['name','description','order_index'])catForm.elements.namedItem(key).value=c[key]??'';document.getElementById('categoryFormTitle').textContent='Kategoriyani tahrirlash';catForm.querySelector('[type=submit]').textContent='Saqlash';document.getElementById('cancelCategoryEdit').classList.remove('hidden');catForm.scrollIntoView({behavior:'smooth'});}
