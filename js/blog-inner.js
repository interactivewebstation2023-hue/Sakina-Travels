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

    // 2a. Interactive 3D perspective tilt + specular sheen on cover card
    const coverCard = hero.querySelector(".article-cover-wrap");
    if (coverCard && !calm) {
      hero.addEventListener("pointermove", (e) => {
        const r = hero.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5;
        const ny = (e.clientY - r.top) / r.height - 0.5;
        coverCard.style.transform = `perspective(1000px) rotateX(${(-ny * 10).toFixed(2)}deg) rotateY(${(nx * 12).toFixed(2)}deg) translateZ(6px)`;
        coverCard.style.setProperty("--mx", `${((e.clientX - r.left) / r.width) * 100}%`);
        coverCard.style.setProperty("--my", `${((e.clientY - r.top) / r.height) * 100}%`);
      }, { passive: true });
      hero.addEventListener("pointerleave", () => {
        coverCard.style.transform = "perspective(1000px) rotateX(0deg) rotateY(-2deg) rotateZ(1.2deg)";
      });
    }

    // 2b. Live Three.js WebGL Aurora Wave + Orbital Rings + Interactive Stardust
    // (Skip when full-page #dubaiScrollCanvas scene is active so only 1 WebGL context runs)
    if (!calm && !hero.querySelector(".bi-webgl-canvas") && !document.getElementById("dubaiScrollCanvas")) {
      const canvas = document.createElement("canvas");
      canvas.className = "bi-webgl-canvas";
      canvas.setAttribute("aria-hidden", "true");
      hero.insertBefore(canvas, hero.firstChild);

      import("https://esm.sh/three@0.170.0").then((THREE) => {
        let renderer;
        try {
          renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
        } catch {
          canvas.remove();
          return;
        }
        const getSize = () => ({ w: hero.clientWidth || window.innerWidth, h: hero.clientHeight || 420 });
        let { w, h } = getSize();
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(w, h, false);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(46, w / h, 0.1, 100);
        camera.position.set(0, 0.2, 9.2);

        // Soft glowing sprite texture for stars & beacons
        const glowC = document.createElement("canvas");
        glowC.width = 64; glowC.height = 64;
        const gCtx = glowC.getContext("2d");
        const grad = gCtx.createRadialGradient(32, 32, 2, 32, 32, 32);
        grad.addColorStop(0, "rgba(255,250,230,1)");
        grad.addColorStop(0.4, "rgba(233,190,116,0.55)");
        grad.addColorStop(1, "rgba(0,0,0,0)");
        gCtx.fillStyle = grad;
        gCtx.fillRect(0, 0, 64, 64);
        const glowTex = new THREE.CanvasTexture(glowC);

        // 1) Flowing Silk Aurora Particle Wave
        const waveCols = 42, waveRows = 14, waveCount = waveCols * waveRows;
        const wavePos = new Float32Array(waveCount * 3);
        const waveColors = new Float32Array(waveCount * 3);
        const cPurple = new THREE.Color(0x8e56e8);
        const cMagenta = new THREE.Color(0xd14d9b);
        const cGold = new THREE.Color(0xe9be74);
        for (let i = 0; i < waveCols; i++) {
          for (let j = 0; j < waveRows; j++) {
            const idx = i * waveRows + j;
            const u = i / (waveCols - 1);
            const v = j / (waveRows - 1);
            wavePos[idx * 3] = (u - 0.5) * 20;
            wavePos[idx * 3 + 1] = (v - 0.5) * 2.8 - 0.9;
            wavePos[idx * 3 + 2] = -2.6 + (v - 0.5) * 2.6;
            const col = u < 0.5 ? cPurple.clone().lerp(cMagenta, u * 2) : cMagenta.clone().lerp(cGold, (u - 0.5) * 2);
            waveColors[idx * 3] = col.r;
            waveColors[idx * 3 + 1] = col.g;
            waveColors[idx * 3 + 2] = col.b;
          }
        }
        const waveGeo = new THREE.BufferGeometry();
        waveGeo.setAttribute("position", new THREE.BufferAttribute(wavePos, 3));
        waveGeo.setAttribute("color", new THREE.BufferAttribute(waveColors, 3));
        const waveMat = new THREE.PointsMaterial({
          size: 0.14,
          map: glowTex,
          vertexColors: true,
          transparent: true,
          opacity: 0.72,
          depthWrite: false,
          blending: THREE.AdditiveBlending
        });
        const aurora = new THREE.Points(waveGeo, waveMat);
        scene.add(aurora);

        // 2) Delicate Orbital Compass Rings + Travelling Flight Beacon
        const orbitGroup = new THREE.Group();
        orbitGroup.position.set(3.2, 0.25, -2.5);
        const ringMat1 = new THREE.MeshBasicMaterial({ color: 0xe9be74, transparent: true, opacity: 0.26, wireframe: false });
        const ring1 = new THREE.Mesh(new THREE.TorusGeometry(2.65, 0.012, 8, 96), ringMat1);
        ring1.rotation.set(1.15, 0.28, 0.1);
        orbitGroup.add(ring1);

        const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.01, 8, 84), new THREE.MeshBasicMaterial({ color: 0xd14d9b, transparent: true, opacity: 0.24 }));
        ring2.rotation.set(0.85, -0.5, 0.3);
        orbitGroup.add(ring2);

        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 12), new THREE.MeshBasicMaterial({ color: 0xffe8b0 }));
        orbitGroup.add(beacon);
        scene.add(orbitGroup);

        // 3) Interactive Stardust Burst Pool
        const dustCount = 120;
        const dustPos = new Float32Array(dustCount * 3);
        for (let i = 0; i < dustCount; i++) {
          dustPos[i * 3] = (Math.random() - 0.5) * 18;
          dustPos[i * 3 + 1] = (Math.random() - 0.5) * 7;
          dustPos[i * 3 + 2] = -1.5 - Math.random() * 5;
        }
        const dustGeo = new THREE.BufferGeometry();
        dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
        const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
          size: 0.12,
          map: glowTex,
          color: 0xf4d28b,
          transparent: true,
          opacity: 0.65,
          depthWrite: false,
          blending: THREE.AdditiveBlending
        }));
        scene.add(dust);

        // Mouse parallax + playful tap ripple
        const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
        let pulse = 0;
        hero.addEventListener("pointermove", (e) => {
          const r = hero.getBoundingClientRect();
          ptr.tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
          ptr.ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
        }, { passive: true });
        hero.addEventListener("pointerdown", () => { pulse = 1.0; }, { passive: true });

        let heroVisible = true;
        const heroObs = new IntersectionObserver((entries) => { heroVisible = entries[0].isIntersecting; }, { threshold: 0.02 });
        heroObs.observe(hero);

        window.addEventListener("resize", () => {
          const s = getSize();
          w = s.w; h = s.h;
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h, false);
        });

        const clock = new THREE.Clock();
        let t = 0;
        renderer.setAnimationLoop(() => {
          if (!heroVisible) return;
          const dt = clock.getDelta();
          t += dt;
          ptr.x += (ptr.tx - ptr.x) * 0.05;
          ptr.y += (ptr.ty - ptr.y) * 0.05;
          pulse *= 0.94;

          camera.position.x = ptr.x * 0.55;
          camera.position.y = 0.2 - ptr.y * 0.35;
          camera.lookAt(0, 0, -2);

          // Undulate aurora wave vertices
          const pArr = waveGeo.attributes.position.array;
          for (let i = 0; i < waveCols; i++) {
            for (let j = 0; j < waveRows; j++) {
              const idx = i * waveRows + j;
              const x = pArr[idx * 3];
              const v = j / (waveRows - 1);
              pArr[idx * 3 + 1] =
                (v - 0.5) * 2.6 - 0.85 +
                Math.sin(x * 0.42 + t * 1.1 + ptr.x * 1.2) * (0.42 + pulse * 0.4) +
                Math.cos(v * 3.1 + t * 0.8) * 0.22;
            }
          }
          waveGeo.attributes.position.needsUpdate = true;

          // Spin orbital rings & beacon
          ring1.rotation.z += dt * 0.14;
          ring2.rotation.z -= dt * 0.2;
          const ang = t * 0.72;
          beacon.position.set(Math.cos(ang) * 2.65, Math.sin(ang) * 1.1, Math.sin(ang) * 2.4);
          orbitGroup.rotation.y = ptr.x * 0.22;

          // Drift stardust gently
          dust.rotation.y = t * 0.015 + ptr.x * 0.08;
          dust.position.y = Math.sin(t * 0.3) * 0.15;

          renderer.render(scene, camera);
        });
      }).catch(() => {
        canvas.remove();
      });
    }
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
