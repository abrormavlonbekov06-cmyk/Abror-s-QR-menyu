async function loadDashboardStats() {
  const sRestaurants = document.getElementById("sRestaurants");
  const sCategories = document.getElementById("sCategories");
  const sItems = document.getElementById("sItems");
  const sPopular = document.getElementById("sPopular");

  try {
    const stats = await api("/api/stats");
    if (sRestaurants) sRestaurants.textContent = stats.restaurantsCount || 0;
    if (sCategories) sCategories.textContent = stats.categoriesCount || 0;
    if (sItems) sItems.textContent = stats.itemsCount || 0;
    if (sPopular) sPopular.textContent = stats.popularCount || 0;

    // So'nggi taomlar ro'yxati (agar container mavjud bo'lsa)
    const recentContainer = document.getElementById("recentItemsList");
    if(recentContainer && !stats.recentItems?.length)recentContainer.innerHTML='<p class="muted">Hali taom yo‘q. Taomlar bo‘limidan birinchi taomni qo‘shing.</p>';
    if (recentContainer && stats.recentItems && stats.recentItems.length) {
      recentContainer.innerHTML = stats.recentItems.map(item => `
        <div class="card" style="display:flex;align-items:center;gap:14px;padding:12px;">
          <img src="${esc(item.image_url || '/assets/img/placeholder.svg')}" 
               onerror="this.src='/assets/img/placeholder.svg'" 
               alt="${esc(item.name)}" 
               loading="lazy" 
               width="48" height="48" 
               style="border-radius:10px;object-fit:cover;">
          <div style="flex:1;">
            <strong style="font-size:14px;">${esc(item.name)}</strong>
            <p class="muted" style="font-size:12px;">${Number(item.price || 0).toLocaleString()} so‘m</p>
          </div>
          ${item.is_popular ? '<span class="badge" style="font-size:11px;">🔥 Mashhur</span>' : ''}
        </div>
      `).join("");
    }
  } catch (err) {
    toast(err.message || "Statistikani yuklashda xatolik");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  renderLayout({ title: "Bosh sahifa" });
  loadDashboardStats();
});
