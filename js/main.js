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
   8. INTERACTIVE DESTINATION OVALS + HOVER AIRPLANE + MODAL CAROUSEL
--------------------------------------------------------- */
function initDestinationOvals() {
  const grid = document.getElementById("destDarkGrid");
  const runway = document.getElementById("destRunway");
  const plane = document.getElementById("destFlyingPlane");
  const ovals = document.querySelectorAll(".dest-oval");
  const nameEl = document.getElementById("destName");
  const tagEl = document.getElementById("destTag");
  const copyEl = document.getElementById("destCopy");

  const modal = document.getElementById("destModal");
  const closeBtn = document.getElementById("destModalCloseBtn");
  const closeBg = document.getElementById("destModalCloseBg");
  const dmHeroImg = document.getElementById("dmHeroImg");
  const dmLink = document.getElementById("dmLink");
  const dmCityLabel = document.getElementById("dmCityLabel");
  const dmTrack = document.getElementById("dmCarouselTrack");
  const dmDots = document.getElementById("dmCarouselDots");
  const dmPrev = document.getElementById("dmPrev");
  const dmNext = document.getElementById("dmNext");

  if (!ovals.length || !nameEl || !tagEl || !copyEl) return;

  const CITY_DATA = {
    Dubai: {
      hero: "/assets/dubai-sunset.webp",
      link: "/activities/",
      slides: [
        { img: "/assets/activities/jeep-safari.webp", title: "Evening 4×4 Jeep Desert Safari & BBQ", price: "130.00 AED" },
        { img: "/assets/activities/skydive-palm.webp", title: "Skydive Dubai over Palm Jumeirah", price: "2,199.00 AED" },
        { img: "/assets/activities/burj-khalifa-at-the-top-entry-tickets.webp", title: "Burj Khalifa At The Top (124th & 125th)", price: "179.00 AED" },
        { img: "/assets/activities/museum-of-the-future-motf.webp", title: "Museum of the Future Entry & Tour", price: "149.00 AED" },
        { img: "/assets/activities/inside-burj-al-arab-tour.webp", title: "Inside Burj Al Arab Guided Tour", price: "249.00 AED" }
      ]
    },
    Japan: {
      hero: "/assets/cities/japan.webp",
      link: "/packages/japan-package/",
      slides: [
        { img: "/assets/cities/japan.webp", title: "Kyoto Crimson Pagoda & Heritage Walk", price: "6-Day Package" },
        { img: "/assets/dubai-night.webp", title: "Tokyo Neon Districts & Shibuya Crossing", price: "Halal-Friendly" },
        { img: "/assets/cities/georgia.webp", title: "Mount Fuji Scenic Day Excursion", price: "Guided Tour" }
      ]
    },
    Thailand: {
      hero: "/assets/cities/thailand.webp",
      link: "/packages/thailand-package/",
      slides: [
        { img: "/assets/cities/thailand.webp", title: "Phuket & Phi Phi Limestone Lagoons", price: "8-Day Package" },
        { img: "/assets/cities/bangkok.webp", title: "Bangkok Wat Arun & Chao Phraya Cruise", price: "6-Day Package" },
        { img: "/assets/activities/aquaventure-water-park.webp", title: "Island Hopping & Snorkeling Cove", price: "Private Boat" }
      ]
    },
    Georgia: {
      hero: "/assets/cities/georgia.webp",
      link: "/packages/georgia-package/",
      slides: [
        { img: "/assets/cities/georgia.webp", title: "Tbilisi Old Town & Narikala Fortress", price: "Custom Tour" },
        { img: "/assets/dubai-editorial-left.webp", title: "Bakuriani & Kazbegi Alpine Cable Car", price: "UAE Departure" },
        { img: "/assets/cities/baku.webp", title: "Caucasus Mountain Scenic Pass", price: "Private Guide" }
      ]
    },
    Azerbaijan: {
      hero: "/assets/cities/baku.webp",
      link: "/packages/baku-package/",
      slides: [
        { img: "/assets/cities/baku.webp", title: "Baku Flame Towers & Caspian Boulevard", price: "4 Nights" },
        { img: "/assets/cities/georgia.webp", title: "Icherisheher Old City & Maiden Tower", price: "City Tour" },
        { img: "/assets/dubai-night.webp", title: "Shahdag Mountain Day Excursion", price: "Halal Dining" }
      ]
    },
    USA: {
      hero: "/assets/cities/usa.webp",
      link: "/packages/usa-package/",
      slides: [
        { img: "/assets/cities/usa.webp", title: "Manhattan Skyline & Brooklyn Bridge", price: "6-Day Tour" },
        { img: "/assets/dubai-night.webp", title: "Times Square & Broadway Lights", price: "City Explorer" },
        { img: "/assets/activities/dubai-helicopter-services-by-heli-dubai.webp", title: "Statue of Liberty Harbor Cruise", price: "Included" }
      ]
    }
  };

  let lastPlaneX = 0;

  function parkPlaneOnRunway() {
    if (!grid || !runway || !plane) return;
    const gRect = grid.getBoundingClientRect();
    const rRect = runway.getBoundingClientRect();
    const x = rRect.left - gRect.left + 8;
    const y = rRect.top - gRect.top - 18;
    lastPlaneX = x;
    if (typeof gsap !== "undefined") {
      gsap.to(plane, {
        x,
        y,
        rotation: 90,
        rotationX: 0,
        rotationY: 0,
        scale: 0.72,
        duration: 0.9,
        ease: "power3.inOut"
      });
    } else {
      plane.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(90deg) scale(0.72)`;
    }
  }

  function movePlaneTo(target) {
    if (!grid || !plane || !target) return;
    const gRect = grid.getBoundingClientRect();
    const tRect = target.getBoundingClientRect();
    const x = tRect.left - gRect.left + tRect.width / 2 - 37;
    const y = tRect.top - gRect.top - 6;
    const goingRight = x >= lastPlaneX;
    const angle = goingRight ? 58 : -58;
    const bankY = goingRight ? 22 : -22;
    lastPlaneX = x;
    if (typeof gsap !== "undefined") {
      gsap.to(plane, {
        x,
        y,
        rotation: angle,
        rotationX: 18,
        rotationY: bankY,
        scale: 1.08,
        duration: 0.85,
        ease: "power3.out"
      });
    } else {
      plane.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${angle}deg) scale(1.08)`;
    }
  }

  // Park plane on DXB Runway by default; return to runway when mouse leaves circles
  setTimeout(parkPlaneOnRunway, 120);
  window.addEventListener("resize", parkPlaneOnRunway);
  const ovalsWrap = document.getElementById("destOvalsWrap");
  if (ovalsWrap) {
    ovalsWrap.addEventListener("mouseleave", parkPlaneOnRunway);
  }

  let slideIndex = 0;
  let slideCount = 0;
  let autoTimer = null;

  function goToSlide(idx) {
    if (!dmTrack || slideCount === 0) return;
    slideIndex = (idx + slideCount) % slideCount;
    dmTrack.style.transform = `translateX(-${slideIndex * 100}%)`;
    dmDots?.querySelectorAll("button").forEach((d, i) => d.classList.toggle("is-active", i === slideIndex));
  }

  function startCarousel() {
    clearInterval(autoTimer);
    autoTimer = setInterval(() => goToSlide(slideIndex + 1), 2800);
  }

  function openModal(cityName) {
    if (!modal) return;
    const info = CITY_DATA[cityName] || CITY_DATA.Dubai;
    if (dmHeroImg) {
      dmHeroImg.src = info.hero;
      dmHeroImg.alt = cityName;
    }
    if (dmLink) dmLink.href = info.link;
    if (dmCityLabel) dmCityLabel.textContent = cityName;

    if (dmTrack && dmDots) {
      dmTrack.innerHTML = info.slides
        .map(
          (s) => `<div class="dest-slide"><img src="${s.img}" alt="${s.title}" /><div class="dest-slide-caption"><strong>${s.title}</strong><span>${s.price}</span></div></div>`
        )
        .join("");
      slideCount = info.slides.length;
      dmDots.innerHTML = info.slides
        .map((_, i) => `<button type="button" aria-label="Slide ${i + 1}" class="${i === 0 ? "is-active" : ""}"></button>`)
        .join("");
      dmDots.querySelectorAll("button").forEach((d, i) => d.addEventListener("click", () => { goToSlide(i); startCarousel(); }));
      goToSlide(0);
      startCarousel();
    }

    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeModal() {
    if (!modal) return;
    clearInterval(autoTimer);
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  ovals.forEach((btn) => {
    const activate = () => {
      ovals.forEach((o) => o.classList.remove("is-active"));
      btn.classList.add("is-active");
      nameEl.textContent = btn.dataset.name || "";
      tagEl.textContent = btn.dataset.tag || "";
      copyEl.textContent = btn.dataset.copy || "";
      movePlaneTo(btn);
    };
    btn.addEventListener("mouseenter", activate);
    btn.addEventListener("focus", activate);
    btn.addEventListener("click", () => {
      activate();
      openModal(btn.dataset.name || "Dubai", btn.dataset.tag || "", btn.dataset.copy || "");
    });
  });

  if (dmPrev) dmPrev.addEventListener("click", () => { goToSlide(slideIndex - 1); startCarousel(); });
  if (dmNext) dmNext.addEventListener("click", () => { goToSlide(slideIndex + 1); startCarousel(); });
  if (closeBtn) closeBtn.addEventListener("click", closeModal);
  if (closeBg) closeBg.addEventListener("click", closeModal);
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal?.classList.contains("is-open")) closeModal();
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
