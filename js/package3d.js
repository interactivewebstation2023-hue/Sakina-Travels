/* =========================================================
   SAKINA TRAVELS — PACKAGES 3D DESTINATION LANDMARK + FLIGHT ENGINE
   - Renders each destination's iconic 3D landmark (Wat Arun, Mt Fuji & Pagoda,
     Empire State, Flame Towers, Marina Bay Sands, Kazbek, Ararat, Andaman Karsts)
   - Scroll-driven Sunset -> Twilight -> Starry Night + Altitude HUD
   ========================================================= */
import * as THREE from "three";

(function initPackage3D() {
  const canvas = document.getElementById("pkg3dCanvas");
  if (!canvas) return;

  const landmarkType = canvas.dataset.landmark || "wat-arun";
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
    if (altEl) altEl.textContent = `${Math.round(p * 828)} m`;
    if (fillEl) fillEl.style.height = `${(p * 100).toFixed(1)}%`;
    stops.forEach((s) => {
      s.classList.toggle("is-in", s.getBoundingClientRect().top < window.innerHeight * 0.78);
    });
    return p;
  }

  let scrollP = updateScrollUI();
  window.addEventListener("scroll", () => { scrollP = updateScrollUI(); }, { passive: true });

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
  camera.position.set(0, 1.2, 9.2);

  scene.add(new THREE.AmbientLight(0xffe7c7, 0.95));
  const sunLight = new THREE.DirectionalLight(0xffd28e, 2.0);
  sunLight.position.set(6, 9, 5);
  scene.add(sunLight);

  const rimLight = new THREE.PointLight(0xd14d9b, 6, 28);
  rimLight.position.set(-5, 1, 4);
  scene.add(rimLight);

  // Materials
  const darkStone = new THREE.MeshStandardMaterial({ color: 0x161233, roughness: 0.45, metalness: 0.4 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe9b96e, emissive: 0xc59b5f, emissiveIntensity: 0.25, roughness: 0.28, metalness: 0.75
  });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xfff8ec, roughness: 0.5, metalness: 0.15 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x2a1b5e, emissive: 0xd14d9b, emissiveIntensity: 0.15, roughness: 0.2, metalness: 0.8
  });

  // 1. Destination-Specific 3D Landmark Group
  const landmark = new THREE.Group();
  landmark.position.set(0, -1.8, -0.5);
  scene.add(landmark);

  if (landmarkType === "wat-arun") {
    // Bangkok: Tiered central Prang spire + 4 flanking spires
    for (let i = 0; i < 6; i++) {
      const r = 1.25 - i * 0.18;
      const tier = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.82, r, 0.55, 8), darkStone);
      tier.position.y = i * 0.55;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 0.88, 0.03, 8, 24), goldMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = i * 0.55 + 0.24;
      landmark.add(tier, ring);
    }
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.5, 8), goldMat);
    spire.position.y = 3.85;
    landmark.add(spire);
    [[-1.6, 0], [1.6, 0], [0, -1.4], [0, 1.4]].forEach(([x, z]) => {
      const sub = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.0, 8), darkStone);
      sub.position.set(x, 1.0, z);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.6, 8), goldMat);
      cap.position.set(x, 2.2, z);
      landmark.add(sub, cap);
    });
  } else if (landmarkType === "fuji-pagoda") {
    // Japan: Mount Fuji + Snow Cap + 5-Tier Pagoda
    const fuji = new THREE.Mesh(new THREE.ConeGeometry(3.2, 2.8, 32), darkStone);
    fuji.position.set(-0.6, 1.4, -1.2);
    const snow = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.0, 32), snowMat);
    snow.position.set(-0.6, 2.32, -1.2);
    landmark.add(fuji, snow);
    for (let i = 0; i < 5; i++) {
      const w = 1.05 - i * 0.14;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(w, 0.28, 4), goldMat);
      roof.rotation.y = Math.PI / 4;
      roof.position.set(1.6, 0.5 + i * 0.52, 0.6);
      const body = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 0.36, w * 0.72), darkStone);
      body.position.set(1.6, 0.32 + i * 0.52, 0.6);
      landmark.add(body, roof);
    }
    const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 0.9, 8), goldMat);
    finial.position.set(1.6, 3.25, 0.6);
    landmark.add(finial);
  } else if (landmarkType === "nyc-empire") {
    // USA: Art-deco stepped Empire State Building
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.8, 1.8), darkStone);
    base.position.y = 0.4;
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.6, 1.1), darkStone);
    shaft.position.y = 2.1;
    const crown = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.8, 0.75), goldMat);
    crown.position.y = 3.8;
    const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.12, 1.4, 12), goldMat);
    needle.position.y = 4.9;
    const strip = new THREE.Mesh(new THREE.BoxGeometry(1.44, 2.4, 0.06), goldMat);
    strip.position.set(0, 2.1, 0.56);
    landmark.add(base, shaft, crown, needle, strip);
  } else if (landmarkType === "flame-towers") {
    // Baku: Trio of curved Flame Towers
    [[-1.2, 3.8, 0.18], [0, 4.6, 0], [1.2, 3.5, -0.18]].forEach(([x, h, rz]) => {
      const tower = new THREE.Mesh(new THREE.ConeGeometry(0.68, h, 16), glassMat);
      tower.position.set(x, h / 2, 0);
      tower.rotation.z = rz;
      const trim = new THREE.Mesh(new THREE.ConeGeometry(0.7, h, 16), new THREE.MeshBasicMaterial({ color: 0xe9b96e, wireframe: true, transparent: true, opacity: 0.3 }));
      trim.position.copy(tower.position);
      trim.rotation.copy(tower.rotation);
      landmark.add(tower, trim);
    });
  } else if (landmarkType === "marina-bay") {
    // Singapore: 3 Towers + Iconic SkyPark Boat Deck
    [-1.4, 0, 1.4].forEach((x) => {
      const t = new THREE.Mesh(new THREE.BoxGeometry(0.68, 3.2, 0.55), glassMat);
      t.position.set(x, 1.6, 0);
      landmark.add(t);
    });
    const skypark = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.28, 0.9), goldMat);
    skypark.position.set(0.25, 3.35, 0);
    landmark.add(skypark);
  } else if (landmarkType === "kazbek-peaks" || landmarkType === "ararat-peaks") {
    // Georgia / Armenia: Twin Alpine Peaks + Snow Caps + Stone Citadel
    const p1 = new THREE.Mesh(new THREE.ConeGeometry(2.6, 3.6, 6), darkStone);
    p1.position.set(-0.9, 1.8, -0.4);
    const s1 = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.3, 6), snowMat);
    s1.position.set(-0.9, 2.95, -0.4);
    const p2 = new THREE.Mesh(new THREE.ConeGeometry(2.0, 2.7, 6), darkStone);
    p2.position.set(1.4, 1.35, -0.6);
    const s2 = new THREE.Mesh(new THREE.ConeGeometry(0.7, 0.95, 6), snowMat);
    s2.position.set(1.4, 2.22, -0.6);
    const fort = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 1.1, 8), goldMat);
    fort.position.set(0.2, 0.55, 0.9);
    landmark.add(p1, s1, p2, s2, fort);
  } else {
    // Thailand / Phuket: Andaman Limestone Karsts
    [[-1.3, 3.4, 0.95], [0.2, 2.6, 0.75], [1.5, 3.8, 1.0]].forEach(([x, h, r]) => {
      const rock = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), darkStone);
      rock.position.set(x, h / 2, 0);
      landmark.add(rock);
    });
    const sea = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 0.08, 32), goldMat);
    sea.position.y = 0.04;
    landmark.add(sea);
  }

  // 2. Compact 3D Jetliner orbiting above the Landmark
  const jet = new THREE.Group();
  const jetBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 1.1, 10, 18), snowMat);
  jetBody.rotation.z = Math.PI / 2;
  const jetWings = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 1.5), snowMat);
  const jetTail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.32, 0.04), goldMat);
  jetTail.position.set(-0.55, 0.18, 0);
  jet.add(jetBody, jetWings, jetTail);
  jet.position.set(-2.5, 2.2, 1.2);
  scene.add(jet);

  // 3. Starfield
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
      // Landmark rises/descends smoothly with scroll + gentle 3D rotation
      landmark.position.y = -2.2 + scrollP * 1.4;
      landmark.rotation.y = Math.sin(elapsed * 0.25) * 0.25 + scrollP * 0.8;
      goldMat.emissiveIntensity = 0.2 + cl((scrollP - 0.4) / 0.4) * 0.65;

      // Jet glides across the sky
      const tx = -2.8 + scrollP * 5.6;
      const ty = 1.6 + scrollP * 1.2 + Math.sin(elapsed * 1.5) * 0.08;
      jet.position.x += (tx - jet.position.x) * 0.08;
      jet.position.y += (ty - jet.position.y) * 0.08;
      jet.rotation.z = 0.15 - scrollP * 0.1;

      starMat.opacity = 0.1 + cl((scrollP - 0.4) / 0.45) * 0.85;
      stars.rotation.y = elapsed * 0.015;
    }

    renderer.render(scene, camera);
  });
})();
