/* =========================================================
   SAKINA TRAVELS — GSAP MOTION & DUBAI SCROLL ENGINE
========================================================= */

document.addEventListener("DOMContentLoaded", () => {
  const hasGSAP = typeof gsap !== "undefined" && typeof ScrollTrigger !== "undefined";
  if (hasGSAP) {
    gsap.registerPlugin(ScrollTrigger);
  }

  initParticlesCanvas();
  initNavbar();
  initFAQ();
  initPhysicsFAQs();
  initDestinationOvals();
  initFooterForm();

  if (hasGSAP) {
    runLogoRevealPreloader(() => {
      initHeroEntrance();
      initDubaiScrollStory();
      initSectionReveals();
    });
  } else {
    // Graceful fallback if CDN is blocked
    const preloader = document.getElementById("preloader");
    if (preloader) preloader.style.display = "none";
    document.body.classList.remove("is-loading");
  }
});

/* ---------------------------------------------------------
   1. GOLDEN DESERT DUST & TWILIGHT STARS CANVAS
--------------------------------------------------------- */
function initParticlesCanvas() {
  const canvas = document.getElementById("dubaiParticles");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  let width = 0;
  let height = 0;
  const particles = [];
  const COUNT = 64;

  function resize() {
    width = canvas.width = canvas.offsetWidth || window.innerWidth;
    height = canvas.height = canvas.offsetHeight || window.innerHeight;
  }
  resize();
  window.addEventListener("resize", resize);

  for (let i = 0; i < COUNT; i++) {
    particles.push({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 1.8 + 0.5,
      vx: (Math.random() - 0.5) * 0.18,
      vy: -Math.random() * 0.25 - 0.05,
      alpha: Math.random() * 0.65 + 0.2,
      gold: Math.random() > 0.35
    });
  }

  function tick() {
    ctx.clearRect(0, 0, width, height);
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.y < -10) {
        p.y = height + 10;
        p.x = Math.random() * width;
      }
      if (p.x < -10) p.x = width + 10;
      if (p.x > width + 10) p.x = -10;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.gold
        ? `rgba(246, 217, 142, ${p.alpha})`
        : `rgba(232, 79, 156, ${p.alpha * 0.75})`;
      ctx.fill();
    }
    requestAnimationFrame(tick);
  }
  tick();
}

/* ---------------------------------------------------------
   2. CINEMATIC LOGO REVEAL PRELOADER
--------------------------------------------------------- */
function runLogoRevealPreloader(onComplete) {
  const preloader = document.getElementById("preloader");
  if (!preloader) {
    document.body.classList.remove("is-loading");
    onComplete();
    return;
  }

  const tl = gsap.timeline({
    defaults: { ease: "power3.out" },
    onComplete: () => {
      document.body.classList.remove("is-loading");
      preloader.style.display = "none";
      onComplete();
    }
  });

  tl.to(".preloader-logo-wrap", {
    opacity: 1,
    y: 0,
    scale: 1,
    duration: 0.85,
    ease: "back.out(1.4)"
  })
    .to(
      ".preloader-rule",
      {
        scaleX: 1,
        duration: 0.65,
        stagger: 0.08,
        ease: "power2.inOut"
      },
      "-=0.45"
    )
    .to(
      ".preloader-brand-reveal",
      {
        opacity: 1,
        y: 0,
        duration: 0.55
      },
      "-=0.4"
    )
    .to(
      ".preloader-tagline",
      {
        opacity: 1,
        y: 0,
        duration: 0.5
      },
      "-=0.3"
    )
    .to(preloader, {
      yPercent: -100,
      duration: 0.78,
      ease: "power4.inOut",
      delay: 0.35
    });
}

/* ---------------------------------------------------------
   3. INITIAL HERO ENTRANCE (AFTER LOGO REVEAL)
--------------------------------------------------------- */
function initHeroEntrance() {
  const tl = gsap.timeline({ defaults: { ease: "power3.out", duration: 0.75 } });

  tl.from(".dubai-bg-sunset", { scale: 1.08, opacity: 0.6, duration: 1.05 })
    .from(".hero-badge", { y: 18, opacity: 0 }, "-=0.7")
    .from(".hero-emblem", { scale: 0.82, opacity: 0, ease: "back.out(1.4)" }, "-=0.55")
    .from(".hero-title .title-line", { y: 28, opacity: 0, stagger: 0.12 }, "-=0.45")
    .from(".hero-lead", { y: 18, opacity: 0 }, "-=0.45")
    .from(".hero-cta-group", { y: 16, opacity: 0 }, "-=0.45")
    .from(".hero-scroll-cue", { opacity: 0, y: 10 }, "-=0.3");
}

/* ---------------------------------------------------------
   4. DUBAI PINNED SCROLL STORYTELLING + FLIGHT PATH
--------------------------------------------------------- */
function initDubaiScrollStory() {
  const heroSection = document.getElementById("hero");
  const flightGlow = document.getElementById("flightPathGlow");
  const flightPlane = document.getElementById("flightPlane");
  const readout = document.getElementById("landmarkReadout");

  // Setup SVG flight path stroke-dasharray for scrub drawing
  let pathLen = 1700;
  if (flightGlow && typeof flightGlow.getTotalLength === "function") {
    pathLen = flightGlow.getTotalLength();
    gsap.set(flightGlow, {
      strokeDasharray: pathLen,
      strokeDashoffset: pathLen
    });
  }

  const scrollTl = gsap.timeline({
    scrollTrigger: {
      trigger: heroSection,
      start: "top top",
      end: "bottom bottom",
      scrub: 1.1,
      onUpdate: (self) => {
        const p = self.progress;

        // Commercial Airplane flying along curved path BEHIND Burj Khalifa occluder:
        // P0(-90, 470), P1(560, 185), P2(1530, 205)
        if (flightPlane) {
          const t = p;
          const mt = 1 - t;
          const x = mt * mt * -90 + 2 * mt * t * 560 + t * t * 1530;
          const y = mt * mt * 470 + 2 * mt * t * 185 + t * t * 205;
          const dx = 2 * mt * (560 - -90) + 2 * t * (1530 - 560);
          const dy = 2 * mt * (185 - 470) + 2 * t * (205 - 185);
          const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
          flightPlane.setAttribute("transform", `translate(${x.toFixed(1)}, ${y.toFixed(1)}) rotate(${angle.toFixed(1)})`);
        }

        // Dynamic Dubai landmark telemetry readout
        if (readout) {
          if (p < 0.33) {
            readout.textContent = "Dubai Golden Sunset • Burj Al Arab Coast";
          } else if (p < 0.66) {
            readout.textContent = "Twilight Transition • Museum of the Future";
          } else {
            readout.textContent = "Dubai Illuminated Night • Burj Khalifa 828m";
          }
        }
      }
    }
  });

  // 3-Act Storytelling + Flow Dubai Sunset-to-Night Crossfade + 3D Depth Zoom
  scrollTl
    .to(".dubai-bg", { scale: 1.12, y: -18, duration: 1, ease: "none" }, 0)
    .to(".dubai-bg-night", { opacity: 1, duration: 0.42, ease: "power1.inOut" }, 0.25)
    .to(".skyline-occluder", { scale: 1.06, y: -12, duration: 1, ease: "none" }, 0)
    .to(flightGlow, { strokeDashoffset: 0, duration: 1, ease: "none" }, 0)
    .to(".hero-phase-1", { y: -40, opacity: 0, pointerEvents: "none", duration: 0.14, ease: "power2.in" }, 0.18)
    .to(".hero-scroll-cue", { opacity: 0, y: 12, duration: 0.12 }, 0.14)
    .to(
      ".hero-phase-2",
      {
        opacity: 1,
        y: 0,
        pointerEvents: "auto",
        duration: 0.14,
        ease: "power3.out"
      },
      0.32
    )
    .to(
      ".hero-phase-2",
      {
        opacity: 0,
        y: -40,
        pointerEvents: "none",
        duration: 0.12,
        ease: "power2.in"
      },
      0.56
    )
    .to(
      ".hero-phase-3",
      {
        opacity: 1,
        y: 0,
        pointerEvents: "auto",
        duration: 0.16,
        ease: "power3.out"
      },
      0.68
    );
}

/* ---------------------------------------------------------
   5. SECTION & CARD SCROLL REVEALS
--------------------------------------------------------- */
function initSectionReveals() {
  gsap.utils.toArray(".reveal-up").forEach((el) => {
    gsap.from(el, {
      y: 34,
      opacity: 0,
      duration: 0.75,
      ease: "power3.out",
      scrollTrigger: {
        trigger: el,
        start: "top 86%",
        once: true
      }
    });
  });

  gsap.utils.toArray(".packages-grid, .pillars-grid, .stories-grid, .reviews-grid, .faq-list").forEach((grid) => {
    const cards = grid.querySelectorAll(".reveal-card, .faq-item");
    if (!cards.length) return;
    gsap.from(cards, {
      y: 34,
      scale: 0.96,
      opacity: 0,
      duration: 0.68,
      stagger: 0.08,
      ease: "power3.out",
      scrollTrigger: {
        trigger: grid,
        start: "top 85%",
        once: true
      }
    });
  });

  // Why Travel With Us pills stagger
  gsap.from(".visa-strip .visa-pill", {
    y: 16,
    opacity: 0,
    duration: 0.5,
    stagger: 0.07,
    ease: "power2.out",
    scrollTrigger: {
      trigger: ".visa-strip",
      start: "top 88%",
      once: true
    }
  });
}

/* ---------------------------------------------------------
   6. NAVBAR SCROLL & MOBILE DRAWER
--------------------------------------------------------- */
function initNavbar() {
  const navbar = document.getElementById("navbar");
  const menuBtn = document.getElementById("mobileMenuBtn");
  const drawer = document.getElementById("mobileDrawer");

  window.addEventListener("scroll", () => {
    if (!navbar) return;
    navbar.classList.toggle("scrolled", window.scrollY > 40);
  });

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
}

/* ---------------------------------------------------------
   7. FAQ ACCORDION
--------------------------------------------------------- */
function initFAQ() {
  const items = document.querySelectorAll(".faq-item");
  items.forEach((item) => {
    const btn = item.querySelector(".faq-question");
    if (!btn) return;
    btn.addEventListener("click", () => {
      const isOpen = item.classList.contains("is-open");
      items.forEach((other) => {
        other.classList.remove("is-open");
        const otherBtn = other.querySelector(".faq-question");
        if (otherBtn) otherBtn.setAttribute("aria-expanded", "false");
      });
      if (!isOpen) {
        item.classList.add("is-open");
        btn.setAttribute("aria-expanded", "true");
      }
    });
  });
}

/* ---------------------------------------------------------
   8. INTERACTIVE DESTINATION OVAL SWITCHER
--------------------------------------------------------- */
function initDestinationOvals() {
  const ovals = document.querySelectorAll(".dest-oval");
  const nameEl = document.getElementById("destName");
  const tagEl = document.getElementById("destTag");
  const copyEl = document.getElementById("destCopy");
  if (!ovals.length || !nameEl || !tagEl || !copyEl) return;

  ovals.forEach((btn) => {
    btn.addEventListener("click", () => {
      ovals.forEach((o) => o.classList.remove("is-active"));
      btn.classList.add("is-active");
      nameEl.textContent = btn.dataset.name || "";
      tagEl.textContent = btn.dataset.tag || "";
      copyEl.textContent = btn.dataset.copy || "";
    });
  });
}

/* ---------------------------------------------------------
   9. FOOTER QUICK CONTACT FORM -> WHATSAPP
--------------------------------------------------------- */
function initFooterForm() {
  const form = document.getElementById("footerQuickForm");
  if (!form) return;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const first = document.getElementById("fqName")?.value.trim() || "";
    const last = document.getElementById("fqLast")?.value.trim() || "";
    const email = document.getElementById("fqEmail")?.value.trim() || "";
    const phone = document.getElementById("fqPhone")?.value.trim() || "";
    const msg = document.getElementById("fqMsg")?.value.trim() || "";
    const text = `Hi Sakina Travels, I am ${first} ${last} (${phone}, ${email}). ${msg}`;
    window.open("https://wa.me/971569243872?text=" + encodeURIComponent(text), "_blank");
    form.reset();
  });
}

/* ---------------------------------------------------------
   10. MATTER.JS PHYSICS FALLING & DRAGGABLE FAQ CARDS
--------------------------------------------------------- */
function initPhysicsFAQs() {
  const stage = document.getElementById("faqPhysicsStage");
  if (!stage || typeof Matter === "undefined") return;
  if (window.innerWidth <= 768 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const cards = [...stage.querySelectorAll(".faq-phys-card")];
  if (!cards.length) return;

  const { Engine, World, Bodies, Body, Mouse, MouseConstraint, Runner } = Matter;
  const engine = Engine.create({ gravity: { x: 0, y: 1.05 } });
  const runner = Runner.create();

  let W = stage.clientWidth;
  let H = stage.clientHeight;
  const THICK = 80;

  let walls = [];
  function buildWalls() {
    if (walls.length) World.remove(engine.world, walls);
    W = stage.clientWidth;
    H = stage.clientHeight;
    walls = [
      Bodies.rectangle(W / 2, H + THICK / 2, W + 200, THICK, { isStatic: true }), // floor
      Bodies.rectangle(-THICK / 2, H / 2, THICK, H * 3, { isStatic: true }),      // left
      Bodies.rectangle(W + THICK / 2, H / 2, THICK, H * 3, { isStatic: true })    // right
    ];
    World.add(engine.world, walls);
  }
  buildWalls();

  const cardBodies = cards.map((el, i) => {
    const cw = el.offsetWidth || 290;
    const ch = el.offsetHeight || 130;
    const cols = Math.max(2, Math.floor(W / 310));
    const col = i % cols;
    const row = Math.floor(i / cols);
    const startX = ((col + 0.5) / cols) * (W - 120) + 60;
    const startY = -120 - row * 180 - (i % 3) * 45;

    const body = Bodies.rectangle(startX, startY, cw, ch, {
      restitution: 0.42,
      friction: 0.45,
      frictionAir: 0.014,
      chamfer: { radius: 16 }
    });
    Body.setAngle(body, (Math.random() - 0.5) * 0.35);
    Body.setAngularVelocity(body, (Math.random() - 0.5) * 0.04);
    return { el, body, w: cw, h: ch };
  });

  // Mouse drag & spin interaction
  const mouse = Mouse.create(stage);
  // Allow page scrolling when wheeling over the physics stage
  mouse.element.removeEventListener("mousewheel", mouse.mousewheel);
  mouse.element.removeEventListener("DOMMouseScroll", mouse.mousewheel);

  const mouseConstraint = MouseConstraint.create(engine, {
    mouse,
    constraint: { stiffness: 0.22, render: { visible: false } }
  });
  World.add(engine.world, mouseConstraint);

  let started = false;
  function dropCards() {
    if (!started) {
      started = true;
      World.add(engine.world, cardBodies.map((c) => c.body));
      Runner.run(runner, engine);
      syncLoop();
    } else {
      const cols = Math.max(2, Math.floor(W / 310));
      cardBodies.forEach((c, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        Body.setPosition(c.body, {
          x: ((col + 0.5) / cols) * (W - 120) + 60,
          y: -100 - row * 160
        });
        Body.setVelocity(c.body, { x: (Math.random() - 0.5) * 3, y: 0 });
        Body.setAngle(c.body, (Math.random() - 0.5) * 0.35);
        Body.setAngularVelocity(c.body, (Math.random() - 0.5) * 0.05);
      });
    }
  }

  function syncLoop() {
    for (const c of cardBodies) {
      const { x, y } = c.body.position;
      const angle = c.body.angle;
      c.el.style.transform = `translate3d(${(x - c.w / 2).toFixed(1)}px, ${(y - c.h / 2).toFixed(1)}px, 0) rotate(${angle.toFixed(4)}rad)`;
    }
    requestAnimationFrame(syncLoop);
  }

  const obs = new IntersectionObserver(
    (entries) => {
      if (entries[0].isIntersecting) {
        dropCards();
        obs.disconnect();
      }
    },
    { threshold: 0.2 }
  );
  obs.observe(stage);

  const resetBtn = document.getElementById("faqResetBtn");
  if (resetBtn) {
    resetBtn.addEventListener("click", dropCards);
  }

  window.addEventListener("resize", buildWalls);
}
