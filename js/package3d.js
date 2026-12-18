/* =========================================================
   SAKINA TRAVELS — PACKAGES PHOTOREALISTIC 3D PARALLAX ENGINE
   - Drives photorealistic landmark 3D depth/scale/parallax on scroll + pointer
   - Transitions Sunset -> Twilight -> Starry Night + Altitude HUD
   - Adds subtle Three.js golden stardust & atmospheric depth (no blocky primitives)
   ========================================================= */
import * as THREE from "three";

(function initPackage3D() {
  const canvas = document.getElementById("pkg3dCanvas");
  const landmarkImg = document.getElementById("pkgLandmarkImg");
  if (!canvas && !landmarkImg) return;

  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const sky2 = document.getElementById("pkgSky2");
  const sky3 = document.getElementById("pkgSky3");
  const altEl = document.getElementById("pkgAltVal");
  const fillEl = document.getElementById("pkgHudFill");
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
  const cl = (v) => Math.min(1, Math.max(0, v));

  const pointer = { tx: 0, ty: 0, x: 0, y: 0 };
  if (!reducedMotion) {
    window.addEventListener("pointermove", (e) => {
      pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });
  }

  function updateScrollUI() {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const p = cl(window.scrollY / maxScroll);
    if (sky2) sky2.style.opacity = cl((p - 0.12) / 0.35).toFixed(3);
    if (sky3) sky3.style.opacity = cl((p - 0.45) / 0.4).toFixed(3);

    if (!reducedMotion) {
      altLabels.forEach((item, idx) => {
        const rect = item.stop.getBoundingClientRect();
        const localP = cl((window.innerHeight * 0.92 - rect.top) / (window.innerHeight * 0.52));
        const prevFt = idx === 0 ? 0 : altLabels[idx - 1].targetFt;
        const curFt = Math.round(prevFt + (item.targetFt - prevFt) * localP);
        item.el.textContent = `${item.day} · ${curFt.toLocaleString("en-US")} FT`;
      });
    }

    if (landmarkImg && !reducedMotion) {
      const scale = 1.04 + p * 0.14;
      const ty = -p * 6;
      const rx = -pointer.y * 1.6;
      const ry = pointer.x * 2.2;
      landmarkImg.style.transform = `perspective(1200px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(${ty.toFixed(2)}vh) scale(${scale.toFixed(3)})`;
      landmarkImg.style.filter = `brightness(${(0.88 - p * 0.24).toFixed(2)}) saturate(${(1.12 - p * 0.12).toFixed(2)})`;
    }

    stops.forEach((s) => {
      s.classList.toggle("is-in", s.getBoundingClientRect().top < window.innerHeight * 0.78);
    });
    return p;
  }

  let scrollP = updateScrollUI();
  window.addEventListener("scroll", () => { scrollP = updateScrollUI(); }, { passive: true });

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

  // Golden & Ivory Atmospheric Stardust
  const COUNT = 260;
  const posArr = new Float32Array(COUNT * 3);
  for (let i = 0; i < COUNT; i++) {
    posArr[i * 3] = (Math.random() - 0.5) * 24;
    posArr[i * 3 + 1] = (Math.random() - 0.5) * 14;
    posArr[i * 3 + 2] = (Math.random() - 0.5) * 10;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(posArr, 3));
  const starMat = new THREE.PointsMaterial({ color: 0xffe6b3, size: 0.065, transparent: true, opacity: 0.25 });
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
      stars.rotation.y = elapsed * 0.015 + pointer.x * 0.06;
      stars.rotation.x = pointer.y * 0.04;
      starMat.opacity = 0.2 + cl((scrollP - 0.35) / 0.45) * 0.72;
      if (landmarkImg) updateScrollUI();
    }
    renderer.render(scene, camera);
  });
})();
