// UI Yordamchi Funksiyalari

document.addEventListener("DOMContentLoaded", () => {
  const currentPage = location.pathname.split("/").pop() || "dashboard.html";

  // Sidebar navigatsiyasida faol havolani belgilash
  document.querySelectorAll(".nav a, .nav-menu a").forEach(link => {
    const href = link.getAttribute("href");
    if (href && href.includes(currentPage)) {
      link.classList.add("active");
    }
  });
});

function printQR() {
  window.print();
}
