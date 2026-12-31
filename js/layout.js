/* =========================================================
   GLOBAL LAYOUT LOADER (HEADER, FOOTER, GSAP SMOOTH SCROLL
   & TOP-TO-BOTTOM AIRPLANE PROGRESS TRACKER)
========================================================= */
(function initGlobalLayout() {
  async function injectPartial(targetId, url) {
    const mount = document.getElementById(targetId);
    if (!mount) return false;
    try {
      const res = await fetch(url);
      if (!res.ok) return false;
      mount.innerHTML = await res.text();
      return true;
    } catch {
      return false;
    }
  }

  function loadScript(src) {
    return new Promise((resolve) => {
      if (document.querySelector(`script[src="${src}"]`)) {
        resolve();
        return;
      }
      const s = document.createElement("script");
      s.src = src;
      s.onload = resolve;
      s.onerror = resolve;
      document.head.appendChild(s);
    });
  }

  function wireHeader() {
    const navbar = document.getElementById("navbar");
    const menuBtn = document.getElementById("mobileMenuBtn");
    const drawer = document.getElementById("mobileDrawer");

    window.addEventListener("scroll", () => {
      if (navbar) navbar.classList.toggle("scrolled", window.scrollY > 30);
    }, { passive: true });

    if (menuBtn && drawer) {
      menuBtn.addEventListener("click", () => {
        const open = drawer.classList.toggle("is-open");
        menuBtn.setAttribute("aria-expanded", String(open));
      });
      drawer.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => {
          drawer.classList.remove("is-open");
          menuBtn.setAttribute("aria-expanded", "false");
        });
      });
    }

    const path = window.location.pathname;
    document.querySelectorAll(".nav-links a[data-nav]").forEach((a) => {
      const nav = a.getAttribute("data-nav");
      if (nav === "/" && (path === "/" || path === "/index.html")) {
        a.classList.add("is-active");
      } else if (nav !== "/" && path.startsWith(nav)) {
        a.classList.add("is-active");
      }
    });
  }

  function wireFooterForm() {
    const form = document.getElementById("footerQuickForm");
    if (form && !form.dataset.wired) {
      form.dataset.wired = "1";
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const first = document.getElementById("fqName")?.value.trim() || "";
        const last = document.getElementById("fqLast")?.value.trim() || "";
        const email = document.getElementById("fqEmail")?.value.trim() || "";
        const phone = document.getElementById("fqPhone")?.value.trim() || "";
        const msg = document.getElementById("fqMsg")?.value.trim() || "";
        const statusEl = document.getElementById("fqStatus");
        if (statusEl) statusEl.textContent = "Submitting your enquiry...";
        try {
          await fetch("/api/leads", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name: `${first} ${last}`.trim(), email, phone, service: "Footer Quick Form", message: msg })
          });
        } catch {
          // Proceed with WhatsApp fallback
        }
        const text = `Hi Sakina Travels, I am ${first} ${last} (${phone}, ${email}). ${msg}`;
        window.open("https://wa.me/971569243872?text=" + encodeURIComponent(text), "_blank", "noopener");
        if (statusEl) statusEl.textContent = "Thank you! Sent to info@sakinatravel.ae desk & opened WhatsApp.";
        form.reset();
      });
    }

    const contactForm = document.getElementById("inquiryForm");
    const formStatus = document.getElementById("formStatus");
    if (contactForm && !contactForm.dataset.wired) {
      contactForm.dataset.wired = "1";
      contactForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const name = document.getElementById("name")?.value.trim() || "";
        const phone = document.getElementById("phone")?.value.trim() || "";
        const email = document.getElementById("email")?.value.trim() || "";
        const service = document.getElementById("service")?.value || "Custom Holiday Package";
        const destination = document.getElementById("destination")?.value.trim() || "";
        const travelDate = document.getElementById("travelDate")?.value || "";
        const adults = document.getElementById("adults")?.value || "2";
        const children = document.getElementById("children")?.value || "0";
        const budget = document.getElementById("budget")?.value.trim() || "";
        const hotelCat = document.getElementById("hotelCategory")?.value || "";
        const reqs = document.getElementById("message")?.value.trim() || "";

        const details = [
          destination && `Destination: ${destination}`,
          travelDate && `Date: ${travelDate}`,
          `Travellers: ${adults} Adult(s), ${children} Child(ren)`,
          budget && `Estimated Budget: ${budget}`,
          hotelCat && `Hotel Category: ${hotelCat}`,
          reqs && `Additional Requirements: ${reqs}`
        ].filter(Boolean).join(" | ");

        if (formStatus) {
          formStatus.textContent = "Sending your enquiry...";
          formStatus.style.color = "#5A2D9C";
        }
        try {
          const res = await fetch("/api/leads", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, phone, email, service, message: details })
          });
          if (!res.ok) throw new Error("Request failed");
          if (formStatus) {
            formStatus.textContent = "Thank you! Your enquiry has been received by our Abu Dhabi & Dubai desk (info@sakinatravel.ae).";
            formStatus.style.color = "#1f7a4c";
          }
          contactForm.reset();
        } catch {
          if (formStatus) {
            formStatus.textContent = "Saved locally — opening WhatsApp so our concierge assists you immediately.";
            formStatus.style.color = "#9b3b1f";
          }
          const waText = `Hi Sakina Travels, I am ${name} (${phone}, ${email}). Service: ${service}. ${details}`;
          window.open("https://wa.me/971569243872?text=" + encodeURIComponent(waText), "_blank", "noopener");
        }
      });
    }
  }

  async function injectTrackingTags() {
    try {
      const res = await fetch("/api/tracking");
      if (!res.ok) return;
      const data = await res.json();
      if (data.headScripts) {
        const range = document.createRange();
        document.head.appendChild(range.createContextualFragment(data.headScripts));
      }
      if (data.bodyScripts) {
        const range = document.createRange();
        document.body.appendChild(range.createContextualFragment(data.bodyScripts));
      }
    } catch {
      // Static mode fallback
    }
  }

  function initTopToBottomAirplane() {
    const rail = document.createElement("div");
    rail.className = "scroll-flight-rail";
    rail.setAttribute("aria-hidden", "true");
    rail.innerHTML = `
      <div class="scroll-flight-line"></div>
      <span class="scroll-flight-ft" id="scrollFlightFt">0 FT</span>
      <div class="scroll-flight-plane" id="scrollFlightPlane">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
          <path d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/>
        </svg>
      </div>
    `;
    document.body.appendChild(rail);

    const btn = document.createElement("button");
    btn.className = "scroll-top-btn";
    btn.id = "scrollToTopBtn";
    btn.setAttribute("aria-label", "Scroll back to top");
    btn.innerHTML = `
      <svg class="scroll-top-ring" viewBox="0 0 50 50"><circle cx="25" cy="25" r="22" id="scrollTopRingCircle"/></svg>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 19V5M5 12l7-7 7 7"/></svg>
    `;
    document.body.appendChild(btn);

    const plane = document.getElementById("scrollFlightPlane");
    const ftEl = document.getElementById("scrollFlightFt");
    const ring = document.getElementById("scrollTopRingCircle");
    const CIRC = 138;

    const pkgMilestones = Array.from(document.querySelectorAll(".pkg-stop-alt")).map((el) => {
      const m = el.textContent.match(/^(DAY\s+\d+)\s*·\s*([\d,]+)\s*FT$/i);
      if (!m) return null;
      return { el, day: m[1], ft: parseInt(m[2].replace(/,/g, ""), 10) || 8000 };
    }).filter(Boolean);

    function getSyncedFt(p) {
      if (!pkgMilestones.length) return Math.round(p * 38000);
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const pts = [{ y: 0, ft: 0 }];
      pkgMilestones.forEach((m) => {
        const cardTop = m.el.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.45;
        pts.push({ y: Math.max(1, Math.min(maxScroll, cardTop)), ft: m.ft });
      });
      pts.push({ y: maxScroll, ft: 38000 });

      const curY = window.scrollY;
      for (let i = 0; i < pts.length - 1; i++) {
        if (curY >= pts[i].y && curY <= pts[i + 1].y) {
          const span = Math.max(1, pts[i + 1].y - pts[i].y);
          const t = (curY - pts[i].y) / span;
          return Math.round(pts[i].ft + (pts[i + 1].ft - pts[i].ft) * t);
        }
      }
      return 38000;
    }

    function updateProgress() {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const p = Math.min(1, Math.max(0, window.scrollY / maxScroll));

      if (plane) {
        plane.style.top = (p * 100).toFixed(2) + "%";
      }
      if (ftEl) {
        const curFt = getSyncedFt(p);
        ftEl.style.top = (p * 100).toFixed(2) + "%";
        ftEl.textContent = `${curFt.toLocaleString("en-US")} FT`;
      }
      if (ring) {
        ring.style.strokeDashoffset = (CIRC * (1 - p)).toFixed(1);
      }
      btn.classList.toggle("is-visible", window.scrollY > 260);
    }

    btn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    window.addEventListener("scroll", () => requestAnimationFrame(updateProgress), { passive: true });
    window.addEventListener("resize", updateProgress);
    updateProgress();
  }

  async function initGlobalGSAPScroll() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    if (typeof window.gsap === "undefined") {
      await loadScript("https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js");
    }
    if (typeof window.ScrollTrigger === "undefined") {
      await loadScript("https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/ScrollTrigger.min.js");
    }
    if (typeof window.gsap === "undefined" || typeof window.ScrollTrigger === "undefined") return;

    window.gsap.registerPlugin(window.ScrollTrigger);

    // Smoothly animate subpage cards & sections on scroll (skip home where main.js handles it)
    const isHome = window.location.pathname === "/" || window.location.pathname === "/index.html";
    if (!isHome) {
      window.gsap.utils.toArray(".package-card, .service-card, .folder-card, .blog-card").forEach((card, i) => {
        window.gsap.from(card, {
          y: 28,
          opacity: 0,
          duration: 0.6,
          delay: (i % 3) * 0.06,
          ease: "power3.out",
          scrollTrigger: {
            trigger: card,
            start: "top 88%",
            once: true
          }
        });
      });
    }
  }

  registerWebMCPTools();

  document.addEventListener("DOMContentLoaded", async () => {
    registerWebMCPTools();
    await Promise.all([
      injectPartial("global-header", "/partials/header.html"),
      injectPartial("global-footer", "/partials/footer.html")
    ]);
    wireHeader();
    wireFooterForm();
    injectTrackingTags();
    initTopToBottomAirplane();
    initGlobalGSAPScroll();
  });

  function getModelContext() {
    if (typeof document !== "undefined" && document.modelContext && typeof document.modelContext.registerTool === "function") {
      return document.modelContext;
    }
    if (typeof navigator !== "undefined" && navigator.modelContext && typeof navigator.modelContext.registerTool === "function") {
      return navigator.modelContext;
    }
    return null;
  }

  function registerWebMCPTools() {
    const mc = getModelContext();
    if (!mc) return;
    if (!window.__sakinaWebMCPController) {
      window.__sakinaWebMCPController = new AbortController();
      window.__sakinaWebMCPTools = new Set();
      window.addEventListener("pagehide", () => window.__sakinaWebMCPController.abort(), { once: true });
    }
    const signal = window.__sakinaWebMCPController.signal;
    const registered = window.__sakinaWebMCPTools;

    const tools = [
      {
        name: "search_sakina_catalog",
        description: "Find Sakina Travels holiday packages, UAE activities, luxury hotels, or travel services by keyword and category.",
        inputSchema: {
          type: "object",
          properties: {
            query: { type: "string", description: "Destination, activity, or service keyword (e.g. Dubai, Japan, Desert Safari, Visa)." },
            category: {
              type: "string",
              enum: ["all", "packages", "activities", "hotels", "services"],
              description: "Catalog section to search."
            }
          },
          required: ["query"],
          additionalProperties: false
        },
        annotations: { readOnlyHint: true, consequentialHint: false },
        execute: async ({ query = "", category = "all" }) => {
          const catalog = [
            { title: "Evening Desert Safari Dubai (130 AED)", category: "activities", url: "/activities/desert-safari-dubai/" },
            { title: "Burj Khalifa At The Top (179 AED)", category: "activities", url: "/activities/burj-khalifa-at-the-top-entry-tickets/" },
            { title: "Skydive Dubai Tandem Palm Jumeirah (2,199 AED)", category: "activities", url: "/activities/sky-dive-dubai/" },
            { title: "Museum of the Future Dubai (149 AED)", category: "activities", url: "/activities/museum-of-the-future-motf/" },
            { title: "Abu Dhabi Full Day City Tour", category: "activities", url: "/activities/abu-dhabi-city-tour/" },
            { title: "Japan Tour Package (Tokyo & Kyoto)", category: "packages", url: "/packages/japan-package/" },
            { title: "Bangkok Holiday Package", category: "packages", url: "/packages/bangkok-package/" },
            { title: "Thailand Holiday Package (Phuket & Bangkok)", category: "packages", url: "/packages/thailand-package/" },
            { title: "USA Holiday Package (New York City)", category: "packages", url: "/packages/usa-package/" },
            { title: "Georgia Tour Package", category: "packages", url: "/packages/georgia-package/" },
            { title: "Baku Azerbaijan Tour Package", category: "packages", url: "/packages/baku-package/" },
            { title: "Armenia Tour Package", category: "packages", url: "/packages/armenia-package/" },
            { title: "Singapore & Brunei Package", category: "packages", url: "/packages/singapore-package/" },
            { title: "Luxury Hotels in Dubai, Abu Dhabi & London", category: "hotels", url: "/hotels/" },
            { title: "Visa Assistance & Travel Documentation", category: "services", url: "/services/visa-travel-documentation/" }
          ];
          const q = String(query).toLowerCase();
          const matches = catalog.filter(
            (item) => (category === "all" || item.category === category) && item.title.toLowerCase().includes(q)
          );
          return {
            matches: matches.length ? matches : catalog.slice(0, 6),
            totalFound: matches.length
          };
        }
      },
      {
        name: "submit_sakina_inquiry",
        description: "Submit a travel inquiry or callback request to Sakina Travels Abu Dhabi & Dubai concierge.",
        inputSchema: {
          type: "object",
          properties: {
            firstName: { type: "string", description: "Traveller first name." },
            lastName: { type: "string", description: "Traveller last name." },
            email: { type: "string", description: "Contact email address." },
            phone: { type: "string", description: "Phone or WhatsApp number." },
            message: { type: "string", description: "Travel dates, destination, or service request." }
          },
          required: ["firstName", "email", "phone", "message"],
          additionalProperties: false
        },
        annotations: { readOnlyHint: false, consequentialHint: true },
        execute: async ({ firstName, lastName = "", email, phone, message }) => {
          const res = await fetch("/api/contact", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: `${firstName} ${lastName}`.trim(),
              email,
              phone,
              subject: "WebMCP Travel Inquiry",
              message
            })
          });
          if (!res.ok) {
            return { status: "error", message: "Unable to submit inquiry right now. Call +971 56 924 3872." };
          }
          return { status: "submitted", message: "Inquiry sent to Sakina Travels concierge." };
        }
      }
    ];

    const bookingForm = document.getElementById("bookingForm");
    if (bookingForm) {
      const pageTitle = bookingForm.dataset.title || document.title;
      tools.push({
        name: "prepare_sakina_booking",
        description: `Populate the booking form on this page for ${pageTitle} and calculate total AED pricing.`,
        inputSchema: {
          type: "object",
          properties: {
            fullName: { type: "string", description: "Lead traveller full name." },
            travelDate: { type: "string", description: "Preferred travel date in YYYY-MM-DD format." },
            adults: { type: "integer", minimum: 1, description: "Number of adult travellers." },
            children: { type: "integer", minimum: 0, description: "Number of child travellers." }
          },
          required: ["fullName", "travelDate", "adults"],
          additionalProperties: false
        },
        annotations: { readOnlyHint: false, consequentialHint: false },
        execute: async ({ fullName, travelDate, adults = 2, children = 0 }) => {
          const nameEl = document.getElementById("bookName");
          const dateEl = document.getElementById("bookDate");
          const adultsEl = document.getElementById("bookAdults");
          const childrenEl = document.getElementById("bookChildren");
          if (nameEl) nameEl.value = fullName;
          if (dateEl) dateEl.value = travelDate;
          if (adultsEl) {
            adultsEl.value = String(adults);
            adultsEl.dispatchEvent(new Event("input", { bubbles: true }));
          }
          if (childrenEl) {
            childrenEl.value = String(children);
            childrenEl.dispatchEvent(new Event("input", { bubbles: true }));
          }
          const totalEl = document.getElementById("bookTotal");
          return {
            status: "ready",
            experience: pageTitle,
            estimatedTotal: totalEl ? totalEl.textContent : "Custom Quote",
            nextStep: "User can review and submit the booking form."
          };
        }
      });
    }

    for (const tool of tools) {
      if (registered.has(tool.name)) continue;
      registered.add(tool.name);
      try {
        Promise.resolve(mc.registerTool(tool, { signal })).catch((err) => {
          console.warn("WebMCP registration skipped:", err);
        });
      } catch (err) {
        console.warn("WebMCP registration skipped:", err);
      }
    }
  }
})();
