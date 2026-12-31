/* =========================================================
   SAKINA TRAVELS — INNER BLOG INTERACTIVE CONTROLLER
   - Camel reading progress bar + setting sun parallax
   - Auto-wraps sticky TOC rail + scrollspy active highlight
   - Scroll reveal (.bi-rv) + interactive Pack Your Bag confetti
   ========================================================= */
(function initBlogInner() {
  const calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.body.classList.add("bi-body");

  // 1. Sleek editorial reading progress bar (no camel emoji)
  if (!document.getElementById("biBar")) {
    const bar = document.createElement("div");
    bar.id = "biBar";
    bar.setAttribute("aria-hidden", "true");
    document.body.appendChild(bar);
  }

  // 2. Ensure hero container sits cleanly in editorial split layout (no desert/camel/sun)
  const hero = document.querySelector(".article-hero");
  const sunEl = null;
  if (hero) {
    hero.querySelectorAll(".bi-sun, .bi-dune, .bi-walk").forEach((el) => el.remove());
  }

  // 3. Build Sticky TOC Rail on left side of article
  const layout = document.querySelector(".article-layout");
  const toc = document.querySelector(".article-toc");
  const sideCta = document.querySelector(".sidebar-cta");
  if (layout && toc && !layout.querySelector(".bi-toc-rail")) {
    const rail = document.createElement("aside");
    rail.className = "bi-toc-rail";
    rail.setAttribute("aria-label", "Article navigation");
    rail.appendChild(toc);
    if (sideCta) rail.appendChild(sideCta);
    layout.insertBefore(rail, layout.firstChild);
  }

  // Ensure every H2/section linked by TOC has active scrollspy highlighting
  const tocLinks = Array.from(document.querySelectorAll(".article-toc-list a"));
  const sections = tocLinks
    .map((a) => {
      const id = (a.getAttribute("href") || "").replace(/^#/, "");
      return id ? document.getElementById(id) : null;
    })
    .filter(Boolean);

  if (sections.length && "IntersectionObserver" in window) {
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = "#" + entry.target.id;
            tocLinks.forEach((lnk) => {
              lnk.classList.toggle("is-active", lnk.getAttribute("href") === id);
            });
          }
        });
      },
      { rootMargin: "-18% 0px -65% 0px", threshold: 0.01 }
    );
    sections.forEach((s) => spy.observe(s));
  }

  // 4. Scroll-driven camel progress bar & setting sun parallax
  const bar = document.getElementById("biBar");
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight || 1;
    const pct = Math.min(100, Math.max(0, (window.scrollY / max) * 100));
    if (bar) bar.style.width = pct + "%";
    if (sunEl && !calm) {
      sunEl.style.transform = `translateY(${window.scrollY * 0.34}px)`;
    }
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // 5. Scroll reveal for blocks, notes, spotlights, bags & next cards
  const revealTargets = document.querySelectorAll(
    ".article-section-block, .article-takeaways, .article-pullquote, .bi-spotlight-wrap, .bi-bag, .article-next-card"
  );
  revealTargets.forEach((el) => el.classList.add("bi-rv"));
  if ("IntersectionObserver" in window) {
    const rvIo = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            rvIo.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    revealTargets.forEach((el) => rvIo.observe(el));
  } else {
    revealTargets.forEach((el) => el.classList.add("in"));
  }

  // 6. Interactive Pack Your Bag checklist + confetti
  document.querySelectorAll(".bi-bag").forEach((bag) => {
    const btns = Array.from(bag.querySelectorAll("button"));
    const countEl = bag.querySelector(".bi-bag-count");
    const iconEl = bag.querySelector(".bi-bag-icon");
    btns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const pressed = btn.getAttribute("aria-pressed") === "true";
        btn.setAttribute("aria-pressed", String(!pressed));
        const packed = btns.filter((b) => b.getAttribute("aria-pressed") === "true").length;
        if (countEl) {
          countEl.textContent =
            packed === btns.length
              ? `All ${btns.length} packed! You’re ready for an unforgettable trip.`
              : `${packed} of ${btns.length} packed`;
        }
        if (calm) return;
        if (iconEl) iconEl.animate([{ transform: "scale(1)" }, { transform: "scale(1.32, 0.76)" }, { transform: "scale(1)" }], 460);
        if (packed === btns.length) {
          for (let i = 0; i < 26; i++) {
            const p = document.createElement("span");
            p.className = "bi-pop";
            p.textContent = ["🎉", "⭐", "🌴", "✈️"][i % 4];
            p.style.left = Math.random() * 100 + "vw";
            p.style.top = "-30px";
            document.body.appendChild(p);
            p.animate(
              [{ transform: "none", opacity: 1 }, { transform: `translateY(105vh) rotate(${Math.random() * 680}deg)`, opacity: 0.15 }],
              { duration: 1400 + Math.random() * 1200, easing: "ease-in" }
            ).onfinish = () => p.remove();
          }
        }
      });
    });
  });
})();
