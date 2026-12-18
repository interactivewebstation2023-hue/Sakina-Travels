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

  // Category filter buttons (Packages & Activities)
  const filterBtns = document.querySelectorAll(".filter-btn");
  const filterItems = document.querySelectorAll("[data-category]");
  if (filterBtns.length && filterItems.length) {
    filterBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        filterBtns.forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        const cat = btn.getAttribute("data-filter");
        filterItems.forEach((item) => {
          const itemCat = item.getAttribute("data-category");
          item.style.display = cat === "all" || itemCat === cat ? "" : "none";
        });
      });
    });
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
