/* Shared interactive logic for Sakina Travels subpages */
document.addEventListener("DOMContentLoaded", () => {
  const navbar = document.getElementById("navbar");
  const menuBtn = document.getElementById("mobileMenuBtn");
  const drawer = document.getElementById("mobileDrawer");

  window.addEventListener("scroll", () => {
    if (navbar) navbar.classList.toggle("scrolled", window.scrollY > 30);
  });

  if (menuBtn && drawer) {
    menuBtn.addEventListener("click", () => {
      const open = drawer.classList.toggle("is-open");
      menuBtn.setAttribute("aria-expanded", String(open));
    });
  }

  // Category filter buttons (Packages, Hotels & Activities) + ?filter= URL param support
  const filterBtns = document.querySelectorAll(".filter-btn");
  const filterItems = document.querySelectorAll("[data-category]");
  function applyFilter(cat) {
    filterBtns.forEach((b) => b.classList.toggle("is-active", b.getAttribute("data-filter") === cat));
    filterItems.forEach((item) => {
      const itemCat = item.getAttribute("data-category");
      item.style.display = cat === "all" || itemCat === cat ? "" : "none";
    });
  }
  if (filterBtns.length && filterItems.length) {
    filterBtns.forEach((btn) => {
      btn.addEventListener("click", () => applyFilter(btn.getAttribute("data-filter")));
    });
    const urlFilter = new URLSearchParams(window.location.search).get("filter");
    if (urlFilter) applyFilter(urlFilter);
  }

  // Contact / Inquiry Form feedback
  const inquiryForm = document.getElementById("inquiryForm");
  const formStatus = document.getElementById("formStatus");
  if (inquiryForm && formStatus) {
    inquiryForm.addEventListener("submit", (e) => {
      e.preventDefault();
      formStatus.textContent = "Thank you! Our Dubai & Abu Dhabi travel concierge will contact you shortly.";
      formStatus.style.color = "#5A2D9C";
      inquiryForm.reset();
    });
  }
});
