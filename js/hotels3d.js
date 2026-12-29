/* =========================================================
   SAKINA TRAVELS — REALISTIC 3D TWILIGHT SKYLINE & WATERFRONT
   - City-aware 3D architecture for Dubai, Abu Dhabi & London
   - Procedural lit window facades, reflective harbour water, stars & landmarks
   ========================================================= */
import * as THREE from "three";

(function initHotels3D() {
  const canvas = document.getElementById("hotels3dCanvas");
  const stage = document.getElementById("hotels3dStage");
  if (!canvas || !stage) return;

  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch {
    return;
  }

  const path = window.location.pathname.toLowerCase();
  const mode = path.includes("london") ? "london" : path.includes("abu-dhabi") || path.includes("yas-island") ? "abudhabi" : "dubai";

  const getSize = () => ({ w: stage.clientWidth || window.innerWidth, h: stage.clientHeight || 400 });
  let { w, h } = getSize();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  const fogColor = mode === "london" ? 0x10182e : mode === "abudhabi" ? 0x170e2e : 0x140a28;
  scene.fog = new THREE.FogExp2(fogColor, 0.032);

  const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 120);
  camera.position.set(0, 1.85, 11.2);
  camera.lookAt(0, 1.1, 0);

  // Atmospheric lighting
  scene.add(new THREE.HemisphereLight(0x9b89d9, 0x1a0c2e, 0.95));
  const moonLight = new THREE.DirectionalLight(0xffe1a8, 2.0);
  moonLight.position.set(7, 10, 6);
  scene.add(moonLight);

  const rimLight = new THREE.DirectionalLight(0x6bd4ff, 1.1);
  rimLight.position.set(-8, 4, -4);
  scene.add(rimLight);

  const warmHarbour = new THREE.PointLight(0xffb454, 10, 26);
  warmHarbour.position.set(0, 0.9, 3.5);
  scene.add(warmHarbour);

  // Procedural glowing window facade texture
  function createWindowTexture(cols, rows, warmBias = 0.72) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 512;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#0e0a1c";
    ctx.fillRect(0, 0, c.width, c.height);

    const cw = c.width / cols;
    const ch = c.height / rows;
    for (let r = 1; r < rows - 1; r++) {
      for (let col = 1; col < cols - 1; col++) {
        const lit = Math.random();
        if (lit > 0.34) {
          const isWarm = Math.random() < warmBias;
          ctx.fillStyle = isWarm
            ? `rgba(255, ${198 + Math.floor(Math.random() * 42)}, ${115 + Math.floor(Math.random() * 55)}, ${0.45 + Math.random() * 0.5})`
            : `rgba(175, 225, 255, ${0.35 + Math.random() * 0.45})`;
          ctx.fillRect(col * cw + 2, r * ch + 2, Math.max(2, cw - 4), Math.max(2, ch - 5));
        }
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  const winTexA = createWindowTexture(12, 34, 0.78);
  const winTexB = createWindowTexture(10, 28, 0.62);

  const glassDarkMat = new THREE.MeshStandardMaterial({
    color: 0x1c1438,
    roughness: 0.22,
    metalness: 0.82,
    emissive: 0xffffff,
    emissiveMap: winTexA,
    emissiveIntensity: 0.85
  });

  const glassCoolMat = new THREE.MeshStandardMaterial({
    color: 0x162442,
    roughness: 0.18,
    metalness: 0.88,
    emissive: 0xffffff,
    emissiveMap: winTexB,
    emissiveIntensity: 0.78
  });

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x3b2c52,
    roughness: 0.55,
    metalness: 0.25
  });

  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xe6be78,
    roughness: 0.25,
    metalness: 0.9,
    emissive: 0xc59b5f,
    emissiveIntensity: 0.22
  });

  const skyline = new THREE.Group();
  skyline.position.y = -0.35;
  scene.add(skyline);

  // Reflective harbour water
  const waterGeo = new THREE.PlaneGeometry(56, 28, 64, 32);
  waterGeo.rotateX(-Math.PI / 2);
  const waterPos = waterGeo.attributes.position;
  const waterBaseY = new Float32Array(waterPos.count);
  for (let i = 0; i < waterPos.count; i++) waterBaseY[i] = waterPos.getY(i);

  const waterMat = new THREE.MeshStandardMaterial({
    color: mode === "london" ? 0x0d1b30 : 0x120b2a,
    roughness: 0.14,
    metalness: 0.92
  });
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.position.set(0, -0.35, 3);
  scene.add(water);

  // Promenade seawall
  const wall = new THREE.Mesh(new THREE.BoxGeometry(36, 0.26, 1.4), stoneMat);
  wall.position.set(0, 0.08, -1.0);
  skyline.add(wall);

  const beaconMeshes = [];
  function addTower(x, z, wVal, hVal, dVal, mat, hasSpire = false) {
    const grp = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(wVal, hVal, dVal), mat);
    base.position.y = hVal / 2;
    grp.add(base);

    // Architectural crown / setback
    const crown = new THREE.Mesh(new THREE.BoxGeometry(wVal * 0.72, hVal * 0.14, dVal * 0.72), mat);
    crown.position.y = hVal + (hVal * 0.07);
    grp.add(crown);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(wVal * 0.76, 0.04, dVal * 0.76), goldTrimMat);
    trim.position.y = hVal + 0.02;
    grp.add(trim);

    if (hasSpire) {
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.05, 0.85, 8), goldTrimMat);
      spire.position.y = hVal + hVal * 0.14 + 0.4;
      grp.add(spire);
      const beacon = new THREE.Mesh(
        new THREE.SphereGeometry(0.045, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xffd27d })
      );
      beacon.position.y = hVal + hVal * 0.14 + 0.84;
      grp.add(beacon);
      beaconMeshes.push(beacon);
    }
    grp.position.set(x, 0, z);
    skyline.add(grp);
  }

  // Background skyline silhouette
  const bgSpecs = [
    [-8.6, -5.2, 1.0, 2.5, 0.9], [-7.2, -4.4, 0.9, 3.3, 0.9], [-5.8, -4.8, 1.1, 2.8, 1.0],
    [-4.3, -3.9, 0.85, 4.1, 0.85], [-2.9, -4.5, 1.0, 3.1, 0.9], [2.8, -4.3, 0.95, 3.4, 0.9],
    [4.2, -3.8, 0.9, 4.3, 0.9], [5.7, -4.7, 1.1, 2.9, 1.0], [7.2, -4.2, 0.95, 3.5, 0.9],
    [8.7, -5.0, 1.0, 2.4, 0.9]
  ];
  bgSpecs.forEach(([x, z, wV, hV, dV], idx) => {
    addTower(x, z, wV, hV, dV, idx % 2 === 0 ? glassDarkMat : glassCoolMat, idx % 3 === 1);
  });

  // City-specific hero landmarks
  if (mode === "dubai") {
    // Burj-inspired stepped central spire
    const burj = new THREE.Group();
    const tiers = [
      [0.95, 1.4, 0], [0.72, 1.3, 1.4], [0.52, 1.25, 2.7], [0.34, 1.15, 3.95], [0.18, 0.95, 5.1]
    ];
    tiers.forEach(([rad, th, ty]) => {
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.72, rad, th, 8), glassCoolMat);
      seg.position.y = ty + th / 2;
      burj.add(seg);
    });
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.09, 1.3, 8), goldTrimMat);
    tip.position.y = 6.7;
    burj.add(tip);
    const topLight = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffe4a8 }));
    topLight.position.y = 7.36;
    burj.add(topLight);
    beaconMeshes.push(topLight);
    burj.position.set(0, 0, -3.1);
    skyline.add(burj);

    // Sail-shaped resort silhouette
    const sail = new THREE.Mesh(new THREE.ConeGeometry(0.75, 3.2, 4, 1, false, Math.PI / 4), glassDarkMat);
    sail.scale.set(0.55, 1, 1.35);
    sail.position.set(-2.1, 1.6, -2.5);
    skyline.add(sail);

    addTower(2.0, -2.4, 0.8, 2.7, 0.75, glassDarkMat, true);
    addTower(-3.5, -2.6, 0.75, 2.2, 0.75, glassCoolMat, false);
    addTower(3.5, -2.7, 0.85, 2.4, 0.8, glassCoolMat, false);
  } else if (mode === "abudhabi") {
    // Grand Mosque-inspired white/gold domes
    const mosque = new THREE.Group();
    const alabaster = new THREE.MeshStandardMaterial({ color: 0xf0e9f8, roughness: 0.35, metalness: 0.15 });
    const baseHall = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.85, 1.6), alabaster);
    baseHall.position.y = 0.42;
    mosque.add(baseHall);
    [-1.1, 0, 1.1].forEach((dx, idx) => {
      const r = idx === 1 ? 0.62 : 0.42;
      const dome = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), alabaster);
      dome.position.set(dx, 0.85, 0);
      mosque.add(dome);
      const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.03, 0.32, 8), goldTrimMat);
      finial.position.set(dx, 0.85 + r + 0.14, 0);
      mosque.add(finial);
    });
    [-1.75, 1.75].forEach((mx) => {
      const min = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 2.6, 12), alabaster);
      min.position.set(mx, 1.3, 0.4);
      mosque.add(min);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.35, 12), goldTrimMat);
      cap.position.set(mx, 2.75, 0.4);
      mosque.add(cap);
    });
    mosque.position.set(0, 0, -2.5);
    skyline.add(mosque);

    addTower(-2.9, -2.9, 0.72, 3.3, 0.72, glassCoolMat, true);
    addTower(2.9, -2.8, 0.78, 3.6, 0.75, glassDarkMat, true);
  } else {
    // London: The Shard glass pyramid + Big Ben clock tower + London Eye
    const shard = new THREE.Mesh(new THREE.ConeGeometry(0.85, 5.2, 4), glassCoolMat);
    shard.position.set(1.8, 2.6, -2.9);
    skyline.add(shard);

    const bigBen = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.56, 3.3, 0.56), stoneMat);
    shaft.position.y = 1.65;
    bigBen.add(shaft);
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.6, 16), new THREE.MeshBasicMaterial({ color: 0xffe09c }));
    dial.rotation.x = Math.PI / 2;
    dial.position.y = 2.85;
    bigBen.add(dial);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.95, 4), goldTrimMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 3.77;
    bigBen.add(roof);
    bigBen.position.set(-1.9, 0, -2.4);
    skyline.add(bigBen);

    const eye = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.045, 12, 48), goldTrimMat);
    eye.position.set(-0.1, 1.85, -3.5);
    skyline.add(eye);
  }

  // Soft glowing moon + halo
  const moon = new THREE.Mesh(new THREE.CircleGeometry(0.58, 32), new THREE.MeshBasicMaterial({ color: 0xfff0cc }));
  moon.position.set(4.8, 4.1, -12);
  scene.add(moon);

  // Crisp starfield
  const sCount = 260;
  const sPos = new Float32Array(sCount * 3);
  for (let i = 0; i < sCount; i++) {
    sPos[i * 3] = (Math.random() - 0.5) * 32;
    sPos[i * 3 + 1] = 1.0 + Math.random() * 9;
    sPos[i * 3 + 2] = -6 - Math.random() * 14;
  }
  const sGeo = new THREE.BufferGeometry();
  sGeo.setAttribute("position", new THREE.BufferAttribute(sPos, 3));
  const stars = new THREE.Points(sGeo, new THREE.PointsMaterial({ color: 0xfff3d6, size: 0.055, transparent: true, opacity: 0.8 }));
  scene.add(stars);

  const pointer = { tx: 0, ty: 0, x: 0, y: 0 };
  stage.addEventListener("pointermove", (e) => {
    if (reducedMotion) return;
    const rect = stage.getBoundingClientRect();
    pointer.tx = ((e.clientX - rect.left) / rect.width - 0.5) * 0.9;
    pointer.ty = ((e.clientY - rect.top) / rect.height - 0.5) * 0.45;
  }, { passive: true });

  let visible = true;
  const obs = new IntersectionObserver((entries) => { visible = entries[0].isIntersecting; }, { threshold: 0.02 });
  obs.observe(stage);

  window.addEventListener("resize", () => {
    const next = getSize();
    w = next.w;
    h = next.h;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  });

  const clock = new THREE.Clock();
  let elapsed = 0;
  renderer.setAnimationLoop(() => {
    const dt = clock.getDelta();
    if (!visible) return;
    elapsed += dt;

    pointer.x += (pointer.tx - pointer.x) * 0.05;
    pointer.y += (pointer.ty - pointer.y) * 0.05;

    if (!reducedMotion) {
      camera.position.x = pointer.x * 1.1 + Math.sin(elapsed * 0.18) * 0.35;
      camera.position.y = 1.85 - pointer.y * 0.45;
      camera.lookAt(0, 1.15, -2);

      // Gentle harbour water ripple
      for (let i = 0; i < waterPos.count; i++) {
        const vx = waterPos.getX(i);
        const vz = waterPos.getZ(i);
        waterPos.setY(i, waterBaseY[i] + Math.sin(vx * 0.9 + elapsed * 1.4) * 0.025 + Math.cos(vz * 1.1 + elapsed * 1.1) * 0.02);
      }
      waterPos.needsUpdate = true;

      // Subtle beacon pulse
      beaconMeshes.forEach((b, idx) => {
        const s = 0.85 + 0.35 * Math.sin(elapsed * 2.4 + idx);
        b.scale.setScalar(s);
      });
    }
    renderer.render(scene, camera);
  });
})();
