/* Interactive Scroll Route Timeline & Live WhatsApp Booking Calculator */
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("bookingForm");
  const dateInput = document.getElementById("bookDate");
  const adultsInput = document.getElementById("bookAdults");
  const childrenInput = document.getElementById("bookChildren");
  const totalEl = document.getElementById("bookTotal");
  const msgEl = document.getElementById("bookMsg");

  if (dateInput) {
    const now = new Date();
    dateInput.min = new Date(now - now.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  }

  const unitPrice = parseFloat(form?.dataset.price || "0") || 0;
  const itemTitle = form?.dataset.title || document.title;

  const getCount = (el) => Math.max(0, parseInt(el?.value || "0", 10) || 0);

  function updateTotal() {
    if (!totalEl) return;
    if (unitPrice <= 0) {
      totalEl.textContent = "Custom Quote";
      return;
    }
    const adults = getCount(adultsInput);
    const children = getCount(childrenInput);
    const childPrice = Math.round(unitPrice * 0.85);
    const sum = adults * unitPrice + children * childPrice;
    totalEl.textContent = "AED " + sum.toLocaleString("en-US");
    if (msgEl) msgEl.textContent = "";
  }

  if (adultsInput) adultsInput.addEventListener("input", updateTotal);
  if (childrenInput) childrenInput.addEventListener("input", updateTotal);
  updateTotal();

  if (form) {
    // Auto-inject "Additional Requirements / Comments" field if not already present in the form
    if (!form.querySelector('#bookNotes')) {
      const totalRow = form.querySelector('.booking-total');
      if (totalRow) {
        const notesLabel = document.createElement('label');
        notesLabel.innerHTML = 'Additional Requirements / Comments<textarea id="bookNotes" name="additionalRequirements" rows="2" placeholder="Preferred flights, hotels, pickup location or special requests..." toolparamdescription="Additional requirements, preferences, or special requests." style="margin-top:4px;resize:vertical;"></textarea>';
        form.insertBefore(notesLabel, totalRow);
      }
    }

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("bookName")?.value.trim() || "Guest";
      const date = dateInput?.value || "Flexible";
      const adults = getCount(adultsInput);
      const children = getCount(childrenInput);
      const notes = document.getElementById("bookNotes")?.value.trim() || "";

      if (adults < 1) {
        if (msgEl) msgEl.textContent = "Please include at least 1 adult traveller.";
        return;
      }

      const priceNote = unitPrice > 0 ? `Estimated Total: ${totalEl?.textContent}` : "Requesting Option Price";
      const notesPart = notes ? ` Notes: ${notes}.` : "";
      const summary = `${itemTitle} on ${date} for ${adults} adult(s) and ${children} child(ren). ${priceNote}.${notesPart}`;

      fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, service: itemTitle, message: summary })
      }).catch(() => {});

      const text = `Hi Sakina Travels, I am ${name}. I'd like to book "${itemTitle}" on ${date} for ${adults} adult(s) and ${children} child(ren). ${priceNote}.${notesPart}`;
      window.open("https://wa.me/971569243872?text=" + encodeURIComponent(text), "_blank", "noopener");
    });
  }

  // Scroll-animated Route Timeline
  const route = document.getElementById("routeTimeline");
  const line = document.getElementById("routeLine");
  const stops = [...document.querySelectorAll("#routeTimeline li")];

  function drawRoute() {
    if (!route || !line) return;
    const rect = route.getBoundingClientRect();
    const mark = window.innerHeight * 0.72;
    const h = Math.max(0, Math.min(rect.height - 16, mark - rect.top));
    line.style.height = h + "px";
    stops.forEach((s) => s.classList.toggle("in", s.getBoundingClientRect().top < mark));
  }

  window.addEventListener("scroll", drawRoute, { passive: true });
  window.addEventListener("resize", drawRoute);
  drawRoute();
});
