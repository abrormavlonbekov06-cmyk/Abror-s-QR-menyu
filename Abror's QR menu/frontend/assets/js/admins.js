let editingAdminId=null;
let adminList=[];
const adminForm = document.getElementById("adminForm");
const adminRows = document.getElementById("adminRows");

async function loadAdmins() {
  try {
    const admins = await api("/api/admins");
    adminList=admins;
    if (!adminRows) return;
    if (!admins.length) {
      adminRows.innerHTML = `<tr><td colspan="4" class="muted" style="text-align:center;padding:18px;">Adminlar mavjud emas</td></tr>`;
      return;
    }
    adminRows.innerHTML = admins.map(a => `
      <tr>
        <td><strong>${esc(a.full_name)}</strong></td>
        <td>${esc(a.email)}</td>
        <td><span class="status ${a.is_active ? 'active' : 'inactive'}">${a.is_active ? 'Faol' : 'O‘chiq'}</span></td>
        <td class="actions">
          <button class="btn secondary small-btn" onclick="editAdmin('${esc(a.id)}')">Tahrirlash</button>
          <button class="btn secondary small-btn" onclick="toggleAdmin('${esc(a.id)}')">${a.is_active ? "Kirishni to‘xtatish" : "Kirishni yoqish"}</button>
          <button class="btn danger small-btn" onclick="deleteAdmin('${esc(a.id)}')">O‘chirish</button>
        </td>
      </tr>
    `).join("");
  } catch (err) {
    toast(err.message || "Adminlarni yuklashda xatolik");
  }
}

if (adminForm) {
  adminForm.onsubmit = async e => {
    e.preventDefault();
    try {
      const fd = new FormData(adminForm);
      if(!fd.get("password"))fd.delete("password");
      await api(editingAdminId ? `/api/admins/${editingAdminId}` : "/api/admins", {
        method: editingAdminId ? "PUT" : "POST",
        body: JSON.stringify(Object.fromEntries(fd))
      });
      resetAdminForm();
      toast("Admin saqlandi");
      loadAdmins();
    } catch (err) {
      toast(err.message || "Admin yaratishda xatolik");
    }
  };
}

async function toggleAdmin(id) {
  try {
    await api(`/api/admins/${id}/toggle`, { method: "PATCH" });
    toast("Admin holati o‘zgardi");
    loadAdmins();
  } catch (err) {
    toast(err.message || "Holatni o‘zgartirishda xatolik");
  }
}

async function deleteAdmin(id) {
  if (!confirm("Adminni o‘chirasizmi? Uning barcha restoranlari ham nofaol bo‘ladi!")) return;
  try {
    await api(`/api/admins/${id}`, { method: "DELETE" });
    toast("Admin o‘chirildi");
    loadAdmins();
  } catch (err) {
    toast(err.message || "O‘chirishda xatolik");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  renderLayout({ title: "Admin Boshqaruvi" });
  loadAdmins();
});

function resetAdminForm(){editingAdminId=null;adminForm.reset();adminForm.elements.password.required=true;document.getElementById('adminFormTitle').textContent='Admin qo‘shish';adminForm.querySelector('[type=submit]').textContent='Admin yaratish';document.getElementById('cancelAdminEdit').classList.add('hidden');}
function editAdmin(id){const a=adminList.find(a=>a.id===id);if(!a)return;resetAdminForm();editingAdminId=id;adminForm.elements.full_name.value=a.full_name;adminForm.elements.email.value=a.email;adminForm.elements.password.required=false;document.getElementById('adminFormTitle').textContent='Adminni tahrirlash';adminForm.querySelector('[type=submit]').textContent='Saqlash';document.getElementById('cancelAdminEdit').classList.remove('hidden');toast('Parolni almashtirmasangiz, parol maydonini bo‘sh qoldiring.');adminForm.scrollIntoView({behavior:'smooth'});}
