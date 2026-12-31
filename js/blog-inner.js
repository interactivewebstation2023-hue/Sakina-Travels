/* =========================================================
   SAKINA TRAVELS — INNER BLOG CONTROLLER & 3D OVERLAY
   - Sticky route TOC with sliding jet indicator
   - Scroll reveal + interactive Pack Your Bag checklist
   - Lightweight Three.js floating plane, balloon & globe
   ========================================================= */
(function initBlogInner() {
  const calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.body.classList.add("bi-body");

  // 1. Move TOC & Plan With Sakina into left sticky rail
  const layout = document.querySelector(".article-layout");
  const toc = document.querySelector(".article-toc");
  const sideCta = document.querySelector(".sidebar-cta");
  if (layout && toc && !layout.querySelector(".bi-toc-rail")) {
    const rail = document.createElement("aside");
    rail.className = "bi-toc-rail";
    rail.setAttribute("aria-label", "Table of contents");
    rail.appendChild(toc);
    if (sideCta) rail.appendChild(sideCta);
    layout.insertBefore(rail, layout.firstChild);
  }

  // 2. Add sliding jet marker to dashed TOC route
  const tocList = document.querySelector(".article-toc-list");
  const links = Array.from(document.querySelectorAll(".article-toc-list a"));
  let jet = null;
  if (tocList && !document.getElementById("sbJet")) {
    jet = document.createElement("span");
    jet.id = "sbJet";
    jet.setAttribute("aria-hidden", "true");
    jet.textContent = "✈️";
    tocList.insertBefore(jet, tocList.firstChild);
  }

  const spy = () => {
    if (!links.length) return;
    let cur = 0;
    links.forEach((l, i) => {
      const id = (l.getAttribute("href") || "").replace(/^#/, "");
      const target = id ? document.getElementById(id) : null;
      if (target && target.getBoundingClientRect().top < window.innerHeight * 0.45) cur = i;
    });
    links.forEach((l, i) => l.classList.toggle("is-active", i === cur));
    if (jet && links[cur]) jet.style.top = (links[cur].offsetTop + 6) + "px";
  };
  window.addEventListener("scroll", spy, { passive: true });
  spy();

  // 3. Scroll reveal
  const revealTargets = document.querySelectorAll(
    ".article-takeaways, .article-section-block, .article-pullquote, .bi-spotlight-wrap, .bi-bag, .article-packages-section"
  );
  revealTargets.forEach((el) => el.classList.add("bi-rv"));
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: "0px 0px -50px" });
    revealTargets.forEach((el) => io.observe(el));
  } else {
    revealTargets.forEach((el) => el.classList.add("in"));
  }

  // 4. Interactive Pack Your Bag checklist
  document.querySelectorAll(".bi-bag").forEach((bag) => {
    const btns = Array.from(bag.querySelectorAll("button"));
    const countEl = bag.querySelector(".bi-bag-count");
    btns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const next = btn.getAttribute("aria-pressed") !== "true";
        btn.setAttribute("aria-pressed", String(next));
        const n = btns.filter((x) => x.getAttribute("aria-pressed") === "true").length;
        if (countEl) {
          countEl.textContent = n === btns.length
            ? `All ${btns.length} packed! Ready for takeoff.`
            : `${n} of ${btns.length} packed`;
        }
      });
    });
  });

  // 5. Floating Three.js 3D plane, hot-air balloon & wireframe globe
  if (calm || document.getElementById("sb3d")) return;
  const cv = document.createElement("canvas");
  cv.id = "sb3d";
  cv.setAttribute("aria-hidden", "true");
  document.body.appendChild(cv);

  window.addEventListener("load", () => {
    const s = document.createElement("script");
    s.src = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";
    s.onload = () => {
      let R;
      try { R = new window.THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true }); } catch { return; }
      const THREE = window.THREE;
      R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      const scene = new THREE.Scene();
      const cam = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
      cam.position.z = 20;
      scene.add(new THREE.HemisphereLight(0xffffff, 0x5b2a9d, 1.05));
      const sun = new THREE.DirectionalLight(0xffd9a0, 0.6);
      sun.position.set(5, 8, 10);
      scene.add(sun);

      const mesh = (g, c, p, x = 0, y = 0, z = 0) => {
        const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: c }));
        m.position.set(x, y, z);
        p.add(m);
        return m;
      };
      const box = (a, b, c) => new THREE.BoxGeometry(a, b, c);
      const ball = (r, n = 16) => new THREE.SphereGeometry(r, n, n);

      // Plane
      const plane = new THREE.Group();
      const body = new THREE.Group();
      plane.add(body);
      scene.add(plane);
      mesh(new THREE.CylinderGeometry(0.32, 0.22, 2.4, 14), 0xffffff, body).rotation.z = -Math.PI / 2;
      mesh(ball(0.32), 0xd6478f, body, 1.2);
      mesh(box(0.7, 0.08, 3), 0x5b2a9d, body, 0.1);
      mesh(box(0.4, 0.06, 1.2), 0x5b2a9d, body, -1.05);
      mesh(box(0.45, 0.7, 0.08), 0xe9b56a, body, -1.05, 0.4);
      const prop = mesh(box(0.06, 1.1, 0.12), 0x2e1360, body, 1.55);

      // Hot air balloon
      const bal = new THREE.Group();
      scene.add(bal);
      mesh(ball(1), 0xd6478f, bal).scale.y = 1.15;
      mesh(new THREE.TorusGeometry(0.98, 0.09, 8, 28), 0xe9b56a, bal).rotation.x = Math.PI / 2;
      mesh(box(0.5, 0.4, 0.5), 0x8a5a33, bal, 0, -1.75);

      // Globe with orbit ring
      const globe = new THREE.Group();
      scene.add(globe);
      mesh(new THREE.IcosahedronGeometry(1.3, 1), 0x5b2a9d, globe);
      globe.add(new THREE.Mesh(new THREE.IcosahedronGeometry(1.34, 1), new THREE.MeshBasicMaterial({ color: 0xe9b56a, wireframe: true })));
      mesh(new THREE.TorusGeometry(1.9, 0.04, 8, 60), 0xd6478f, globe).rotation.x = 1.2;

      let W = 1, H = 1;
      const size = () => {
        R.setSize(window.innerWidth, window.innerHeight, false);
        cam.aspect = window.innerWidth / window.innerHeight;
        cam.updateProjectionMatrix();
        H = Math.tan(20 * Math.PI / 180) * 20;
        W = H * cam.aspect;
      };
      window.addEventListener("resize", size);
      size();

      let p = 0;
      const at = (t) => new THREE.Vector3(Math.cos(t * Math.PI * 5) * (W - 1.6), H * 0.55 - t * H * 1.1 + Math.sin(t * 22) * 0.7, Math.sin(t * Math.PI * 5) * 2);
      R.setAnimationLoop((ms) => {
        const t = ms / 1000;
        const goal = window.scrollY / (document.documentElement.scrollHeight - window.innerHeight || 1);
        p += (goal - p) * 0.06;
        const a = at(p), b = at(p + 0.004), small = window.innerWidth < 820 ? 0.42 : 0.78;
        plane.position.copy(a);
        plane.scale.setScalar(small);
        plane.rotation.set(0, b.x > a.x ? 0 : Math.PI, Math.atan2(b.y - a.y, Math.abs(b.x - a.x)));
        body.rotation.x = 0.5 + (goal - p) * 40;
        prop.rotation.x = t * 30;
        bal.position.set(-W + 1.4, -H - 3 + ((p * 2.4) % 1) * (H * 2 + 6) + Math.sin(t) * 0.2, -2);
        bal.rotation.y = t * 0.4;
        bal.scale.setScalar(small);
        globe.position.set(W - 2.2, -H - 3 + Math.max(0, p - 0.75) * 22, -1);
        globe.rotation.y = t * 0.5 + p * 12;
        globe.scale.setScalar(small);
        R.render(scene, cam);
      });
    };
    document.head.appendChild(s);
  });
})();
