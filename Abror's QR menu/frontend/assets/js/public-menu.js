let data = null;
let current = "all";
const params = new URLSearchParams(location.search);
const rid = params.get("id") || "default";

const searchInput = document.getElementById("searchInput");
const tabs = document.getElementById("tabs");
const menuGrid = document.getElementById("menuGrid");
const catTitle = document.getElementById("catTitle");

function money(n) {
  return Number(n || 0).toLocaleString() + " so‘m";
}

function render() {
  if (!data) return;
  let items = [];
  if (current === "all") {
    items = data.categories.flatMap(c => c.items.map(i => ({ ...i, cat: c.name })));
  } else if (current === "popular") {
    items = data.popular.map(i => ({ ...i, cat: "Mashhur" }));
  } else {
    const cat = data.categories.find(c => c.id === current);
    items = cat ? cat.items.map(i => ({ ...i, cat: cat.name })) : [];
  }

  const q = searchInput ? searchInput.value.toLowerCase().trim() : "";
  if (q) {
    items = items.filter(i =>
      String(i.name || "").toLowerCase().includes(q) ||
      String(i.description || "").toLowerCase().includes(q)
    );
  }

  if (menuGrid) {
    menuGrid.innerHTML = items.length ? items.map(i => `
      <article class="card public-menu-card">
        <img class="food-img" 
             src="${esc(i.image_url || '/assets/img/placeholder.svg')}" 
             alt="${esc(i.name)}"
             loading="lazy"
             width="280" height="190"
             onerror="this.src='/assets/img/placeholder.svg'">
        <p><span class="pill">${i.is_popular ? '🔥 Mashhur' : esc(i.cat)}</span></p>
        <h2 style="margin-top:10px">${esc(i.name)}</h2>
        <p class="muted">${esc(i.description || 'Tavsif berilmagan')}</p>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px;gap:10px">
          <span class="price">${money(i.price)}</span>
          <span class="pill">${esc(i.weight || '')}</span>
        </div>
      </article>
    `).join("") : `<div class="empty">Taom topilmadi.</div>`;
  }

  if (catTitle) {
    catTitle.textContent = current === "all"
      ? "Barcha taomlar"
      : current === "popular"
        ? "Mashhur taomlar"
        : (data.categories.find(c => c.id === current)?.name || "Taomlar");
  }
}

async function initPublicMenu() {
  try {
    data = await api(`/api/public/menu/${encodeURIComponent(rid)}`);
    const r = data.restaurant;
    document.title = r.name + " — Menyu";

    const titleEl = document.getElementById("title");
    const rNameEl = document.getElementById("rName");
    const fNameEl = document.getElementById("fName");
    const descEl = document.getElementById("desc");
    const addrEl = document.getElementById("addr");
    const phoneEl = document.getElementById("phone");
    const hoursEl = document.getElementById("hours");
    const fAddrEl = document.getElementById("fAddr");
    const fPhoneEl = document.getElementById("fPhone");
    const fHoursEl = document.getElementById("fHours");
    const rHoursEl = document.getElementById("rHours");
    const popularCountEl = document.getElementById("popularCount");
    const logoEl = document.getElementById("logo");
    const heroEl = document.getElementById("hero");

    if (titleEl) titleEl.textContent = r.name;
    if (rNameEl) rNameEl.textContent = r.name;
    if (fNameEl) fNameEl.textContent = r.name;
    if (descEl) descEl.textContent = r.description || "Restoran menyusi";
    if (addrEl) addrEl.textContent = r.address || "";
    if (phoneEl) phoneEl.textContent = r.phone || "";
    if (hoursEl) hoursEl.textContent = r.working_hours || "";
    if (fAddrEl) fAddrEl.textContent = "📍 " + (r.address || "");
    if (fPhoneEl) fPhoneEl.textContent = "📞 " + (r.phone || "");
    if (fHoursEl) fHoursEl.textContent = r.working_hours || "";
    if (rHoursEl) rHoursEl.textContent = r.working_hours || "";
    if (popularCountEl) popularCountEl.textContent = (data.popular ? data.popular.length : 0) + " ta taom";

    if (logoEl) {
      logoEl.src = r.logo_url || "/assets/img/logo.webp";
      logoEl.onerror = () => { logoEl.src = "/assets/img/placeholder.svg"; };
    }

    if (heroEl) {
      const coverUrl = r.cover_url || "https://images.unsplash.com/photo-1552566626-52f8b828add9?q=80&w=1800&auto=format&fit=crop";
      heroEl.style.setProperty("--cover", `url("${coverUrl}")`);
    }

    if (tabs) {
      tabs.innerHTML = `
        <button class="tab active" data-id="all" type="button">Hammasi</button>
        <button class="tab" data-id="popular" type="button">🔥 Mashhur</button>
      ` + data.categories.map(c => `
        <button class="tab" data-id="${esc(c.id)}" type="button">${esc(c.name)}</button>
      `).join("");

      tabs.querySelectorAll(".tab").forEach(t => {
        t.onclick = () => {
          tabs.querySelectorAll(".tab").forEach(x => x.classList.remove("active"));
          t.classList.add("active");
          current = t.dataset.id;
          render();
        };
      });
    }

    if (searchInput) {
      searchInput.oninput = render;
    }

    render();
  } catch (err) {
    document.body.innerHTML = `
      <main class="public-main" style="margin-top:40px;">
        <div class="card" style="text-align:center;padding:40px;">
          <h1>Xatolik yuz berdi</h1>
          <p class="muted" style="margin-top:12px;">${esc(err.message || "Menyuni yuklab bo‘lmadi")}</p>
        </div>
      </main>
    `;
  }
}

document.addEventListener("DOMContentLoaded", initPublicMenu);
