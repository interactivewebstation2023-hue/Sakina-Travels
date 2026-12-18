/* =========================================================
   SAKINA TRAVELS — JAPAN 3D SCROLL STORYTELLING ENGINE
   - Left & Right Sakura trees with gentle breeze sway
   - Falling Pink Sakura Petals + Night Starfield (Three.js)
   - Scroll-driven 3D Mount Fuji (upper) -> 3D Kyoto Temple (lower)
   - Day/Sunset -> Twilight -> Starry Night sky transition
   ========================================================= */
import * as THREE from "three";

(function initJapan3D() {
  const canvas = document.getElementById("pkg3dCanvas");
  const fuji = document.getElementById("jpFuji");
  const temple = document.getElementById("jpTemple");
  const sakuraL = document.getElementById("jpSakuraL");
  const sakuraR = document.getElementById("jpSakuraR");
  const sky2 = document.getElementById("pkgSky2");
  const sky3 = document.getElementById("pkgSky3");
  const stops = Array.from(document.querySelectorAll(".pkg-stop"));
  const altLabels = stops.map((s) => {
    const el = s.querySelector(".pkg-stop-alt");
    if (!el) return null;
    const m = el.textContent.match(/^(DAY\s+\d+)\s*·\s*([\d,]+)\s*FT$/i);
    if (!m) return null;
    return {
      stop: s,
      el,
      day: m[1],
      targetFt: parseInt(m[2].replace(/,/g, ""), 10) || 8000
    };
  }).filter(Boolean);

  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cl = (v) => Math.min(1, Math.max(0, v));

  const pointer = { tx: 0, ty: 0, x: 0, y: 0 };
  if (!reducedMotion) {
    window.addEventListener("pointermove", (e) => {
      pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });
  }

  function updateScroll() {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const p = cl(window.scrollY / maxScroll);

    // Day/Sunset -> Twilight -> Starry Night
    if (sky2) sky2.style.opacity = cl((p - 0.14) / 0.32).toFixed(3);
    if (sky3) sky3.style.opacity = cl((p - 0.46) / 0.38).toFixed(3);

    // Live scroll-driven FT climb on each Day card
    if (!reducedMotion) {
      altLabels.forEach((item, idx) => {
        const rect = item.stop.getBoundingClientRect();
        const localP = cl((window.innerHeight * 0.92 - rect.top) / (window.innerHeight * 0.52));
        const prevFt = idx === 0 ? 0 : altLabels[idx - 1].targetFt;
        const curFt = Math.round(prevFt + (item.targetFt - prevFt) * localP);
        item.el.textContent = `${item.day} · ${curFt.toLocaleString("en-US")} FT`;
      });
    }

    if (!reducedMotion) {
      // Mount Fuji: large & dramatic from 0% -> 58% scroll, rises & zooms then fades out
      if (fuji) {
        const fujiOut = cl((p - 0.42) / 0.22);
        const fujiOp = Math.max(0, 1 - fujiOut);
        const fujiScale = 1.0 + p * 0.22;
        const fujiY = 4 - p * 30;
        fuji.style.opacity = fujiOp.toFixed(3);
        fuji.style.transform = `translate3d(${(pointer.x * 16).toFixed(1)}px, ${fujiY.toFixed(2)}vh, 0) perspective(1200px) rotateY(${(pointer.x * 5).toFixed(2)}deg) scale(${fujiScale.toFixed(3)})`;
      }

      // Kyoto Pagoda Temple: positioned on the right side so it is never hidden behind centered cards
      if (temple) {
        const tIn = cl((p - 0.30) / 0.26);
        const tY = 36 - tIn * 36;
        const tScale = 0.92 + tIn * 0.12;
        temple.style.opacity = (tIn * 0.98).toFixed(3);
        temple.style.transform = `translate3d(${(-pointer.x * 10).toFixed(1)}px, ${tY.toFixed(2)}vh, 0) perspective(1200px) rotateY(${(pointer.x * -5).toFixed(2)}deg) scale(${tScale.toFixed(3)})`;
      }

      // Sakura trees frame left & right edges with gentle breeze parallax
      if (sakuraL) sakuraL.style.transform = `translateY(${(-p * 12).toFixed(2)}vh) rotate(${(pointer.x * 1.8).toFixed(2)}deg)`;
      if (sakuraR) sakuraR.style.transform = `scaleX(-1) translateY(${(-p * 12).toFixed(2)}vh) rotate(${(-pointer.x * 1.8).toFixed(2)}deg)`;
    }

    stops.forEach((s) => {
      s.classList.toggle("is-in", s.getBoundingClientRect().top < window.innerHeight * 0.78);
    });
    return p;
  }

  let scrollP = updateScroll();
  window.addEventListener("scroll", () => { scrollP = updateScroll(); }, { passive: true });

  if (!canvas) return;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch {
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.z = 10;

  // 1. Falling Pink Sakura Petals
  const PETALS = 140;
  const pArr = new Float32Array(PETALS * 3);
  const pVel = [];
  for (let i = 0; i < PETALS; i++) {
    pArr[i * 3] = (Math.random() - 0.5) * 18;
    pArr[i * 3 + 1] = (Math.random() - 0.5) * 12;
    pArr[i * 3 + 2] = (Math.random() - 0.5) * 6;
    pVel.push({
      vx: -0.25 - Math.random() * 0.35,
      vy: -0.55 - Math.random() * 0.65,
      phase: Math.random() * Math.PI * 2
    });
  }
  const petalGeo = new THREE.BufferGeometry();
  petalGeo.setAttribute("position", new THREE.BufferAttribute(pArr, 3));
  const petalMat = new THREE.PointsMaterial({ color: 0xffb7d5, size: 0.14, transparent: true, opacity: 0.88 });
  const petals = new THREE.Points(petalGeo, petalMat);
  scene.add(petals);

  // 2. Night Starfield
  const STARS = 220;
  const sArr = new Float32Array(STARS * 3);
  for (let i = 0; i < STARS; i++) {
    sArr[i * 3] = (Math.random() - 0.5) * 24;
    sArr[i * 3 + 1] = (Math.random() - 0.5) * 14;
    sArr[i * 3 + 2] = -4 - Math.random() * 10;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(sArr, 3));
  const starMat = new THREE.PointsMaterial({ color: 0xfff8ec, size: 0.055, transparent: true, opacity: 0.05 });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight, false);
  });

  const clock = new THREE.Clock();
  let elapsed = 0;
  renderer.setAnimationLoop(() => {
    const dt = clock.getDelta();
    elapsed += dt;

    if (!reducedMotion) {
      pointer.x += (pointer.tx - pointer.x) * 0.06;
      pointer.y += (pointer.ty - pointer.y) * 0.06;

      const pos = petalGeo.attributes.position.array;
      for (let i = 0; i < PETALS; i++) {
        pos[i * 3] += (pVel[i].vx + Math.sin(elapsed * 1.4 + pVel[i].phase) * 0.25) * dt;
        pos[i * 3 + 1] += pVel[i].vy * dt;
        if (pos[i * 3 + 1] < -6.5) pos[i * 3 + 1] = 6.5;
        if (pos[i * 3] < -9.5) pos[i * 3] = 9.5;
      }
      petalGeo.attributes.position.needsUpdate = true;

      starMat.opacity = cl((scrollP - 0.35) / 0.45) * 0.85;
      stars.rotation.y = elapsed * 0.012;
      updateScroll();
    }

    renderer.render(scene, camera);
  });
})();
