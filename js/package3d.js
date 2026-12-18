/* =========================================================
   SAKINA TRAVELS — PACKAGES 3D SCROLL FLIGHT & SKYLINE ENGINE
   - Three.js 3D Jetliner + Golden Meridian + Clouds + Starfield
   - Scroll-driven Sunset -> Twilight -> Starry Night + Altitude HUD
   - clock.getDelta() + setAnimationLoop, dpr <= 2, reduced-motion safe
   ========================================================= */
import * as THREE from "three";

(function initPackage3D() {
  const canvas = document.getElementById("pkg3dCanvas");
  if (!canvas) return;

  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const sky2 = document.getElementById("pkgSky2");
  const sky3 = document.getElementById("pkgSky3");
  const altEl = document.getElementById("pkgAltVal");
  const fillEl = document.getElementById("pkgHudFill");
  const stops = Array.from(document.querySelectorAll(".pkg-stop"));

  const cl = (v) => Math.min(1, Math.max(0, v));

  function updateScrollUI() {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const p = cl(window.scrollY / maxScroll);
    if (sky2) sky2.style.opacity = cl((p - 0.12) / 0.35).toFixed(3);
    if (sky3) sky3.style.opacity = cl((p - 0.48) / 0.38).toFixed(3);
    if (altEl) altEl.textContent = `${Math.round(p * 38000).toLocaleString("en-US")} ft`;
    if (fillEl) fillEl.style.height = `${(p * 100).toFixed(1)}%`;

    stops.forEach((s) => {
      const top = s.getBoundingClientRect().top;
      s.classList.toggle("is-in", top < window.innerHeight * 0.78);
    });
    return p;
  }

  let scrollP = updateScrollUI();
  window.addEventListener("scroll", () => {
    scrollP = updateScrollUI();
  }, { passive: true });

  // WebGL 3D Scene
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch {
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 120);
  camera.position.set(0, 0.8, 8.5);

  scene.add(new THREE.AmbientLight(0xffe7c7, 1.0));
  const sunLight = new THREE.DirectionalLight(0xffd28e, 2.0);
  sunLight.position.set(6, 8, 5);
  scene.add(sunLight);

  const rimLight = new THREE.PointLight(0xd14d9b, 6, 25);
  rimLight.position.set(-5, -2, 4);
  scene.add(rimLight);

  // 3D Stylized Realistic Jetliner Group
  const jet = new THREE.Group();
  scene.add(jet);

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xfff8ec, roughness: 0.28, metalness: 0.55 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xc59b5f, roughness: 0.3, metalness: 0.75 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0x5a2d9c, roughness: 0.35, metalness: 0.5 });

  // Fuselage
  const fuse = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 1.9, 12, 24), bodyMat);
  fuse.rotation.z = Math.PI / 2;
  jet.add(fuse);

  // Swept Wings
  const wingGeo = new THREE.BoxGeometry(0.55, 0.04, 2.55);
  const wings = new THREE.Mesh(wingGeo, bodyMat);
  wings.position.set(-0.05, -0.04, 0);
  jet.add(wings);

  // Gold Wingtip Fins
  const finGeo = new THREE.BoxGeometry(0.18, 0.16, 0.06);
  const finL = new THREE.Mesh(finGeo, goldMat);
  finL.position.set(-0.18, 0.04, 1.28);
  const finR = finL.clone();
  finR.position.z = -1.28;
  jet.add(finL, finR);

  // Tail Stabilizer
  const tailV = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.55, 0.05), accentMat);
  tailV.position.set(-0.92, 0.3, 0);
  tailV.rotation.z = 0.28;
  jet.add(tailV);

  const tailH = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.035, 0.92), goldMat);
  tailH.position.set(-0.95, 0.08, 0);
  jet.add(tailH);

  // Twin Engines
  const engGeo = new THREE.CylinderGeometry(0.09, 0.08, 0.42, 16);
  const engL = new THREE.Mesh(engGeo, goldMat);
  engL.rotation.z = Math.PI / 2;
  engL.position.set(0.05, -0.14, 0.55);
  const engR = engL.clone();
  engR.position.z = -0.55;
  jet.add(engL, engR);

  jet.rotation.y = 0.35;
  jet.rotation.z = 0.14;

  // Starfield
  const STAR_COUNT = 260;
  const starArr = new Float32Array(STAR_COUNT * 3);
  for (let i = 0; i < STAR_COUNT; i++) {
    starArr[i * 3] = (Math.random() - 0.5) * 26;
    starArr[i * 3 + 1] = (Math.random() - 0.5) * 16;
    starArr[i * 3 + 2] = -6 - Math.random() * 14;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starArr, 3));
  const starMat = new THREE.PointsMaterial({ color: 0xfff8ec, size: 0.06, transparent: true, opacity: 0.1 });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // Soft 3D Cloud Puffs
  const clouds = new THREE.Group();
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, transparent: true, opacity: 0.45 });
  for (let i = 0; i < 14; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.6 + (i % 3) * 0.35, 16, 12), cloudMat);
    puff.scale.set(1.9, 0.55, 1.0);
    puff.position.set((Math.random() - 0.5) * 14, -1.8 + Math.random() * 3.5, -2 - Math.random() * 6);
    clouds.add(puff);
  }
  scene.add(clouds);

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
      // Jet climbs, banks, and glides across the sky with scroll progress
      const targetX = -2.2 + scrollP * 4.4;
      const targetY = -0.6 + scrollP * 2.1 + Math.sin(elapsed * 1.4) * 0.08;
      jet.position.x += (targetX - jet.position.x) * 0.08;
      jet.position.y += (targetY - jet.position.y) * 0.08;
      jet.rotation.z = 0.18 - scrollP * 0.12 + Math.sin(elapsed * 1.1) * 0.03;
      jet.rotation.x = Math.sin(elapsed * 0.9) * 0.05;

      clouds.position.y = -scrollP * 3.2;
      clouds.position.x = -elapsed * 0.18 % 6;
      starMat.opacity = 0.1 + cl((scrollP - 0.4) / 0.45) * 0.85;
      stars.rotation.y = elapsed * 0.015;
    }

    renderer.render(scene, camera);
  });
})();
