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
    if (form) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const first = document.getElementById("fqName")?.value.trim() || "";
        const last = document.getElementById("fqLast")?.value.trim() || "";
        const email = document.getElementById("fqEmail")?.value.trim() || "";
        const phone = document.getElementById("fqPhone")?.value.trim() || "";
        const msg = document.getElementById("fqMsg")?.value.trim() || "";
        fetch("/api/leads", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: `${first} ${last}`.trim(), email, phone, service: "Footer Quick Form", message: msg })
        }).catch(() => {});
        const text = `Hi Sakina Travels, I am ${first} ${last} (${phone}, ${email}). ${msg}`;
        window.open("https://wa.me/971569243872?text=" + encodeURIComponent(text), "_blank");
        form.reset();
      });
    }

    const contactForm = document.getElementById("inquiryForm");
    if (contactForm) {
      contactForm.addEventListener("submit", () => {
        fetch("/api/leads", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: document.getElementById("name")?.value.trim() || "",
            phone: document.getElementById("phone")?.value.trim() || "",
            email: document.getElementById("email")?.value.trim() || "",
            service: document.getElementById("service")?.value || "Contact Form",
            message: document.getElementById("message")?.value.trim() || ""
          })
        }).catch(() => {});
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

  document.addEventListener("DOMContentLoaded", async () => {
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
})();
