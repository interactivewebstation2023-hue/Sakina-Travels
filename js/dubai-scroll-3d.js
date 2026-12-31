/* =========================================================
   SAKINA TRAVELS — DUBAI SUNSET TO NIGHT
   Full-Page Scroll-Driven 3D WebGL Cinematic Experience
   Chapters driven by exact scroll progress (0.0 -> 1.0):
   - 0.00–0.28: 4:30 PM • Golden Hour Red Sand Dunes
   - 0.28–0.54: 6:15 PM • Al Seef & Museum of the Future Torus
   - 0.54–0.78: 7:30 PM • Burj Khalifa Y-Wing Ascent
   - 0.78–1.00: 9:30 PM • Dubai Marina Night Sail
   ========================================================= */
import * as THREE from "https://esm.sh/three@0.170.0";

(function initDubaiScroll3D() {
  const calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canvas = document.getElementById("dubaiScrollCanvas");
  if (!canvas || calm) return;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  } catch {
    return;
  }

  let w = window.innerWidth;
  let h = window.innerHeight;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.34;

  const scene = new THREE.Scene();
  const cSunset = new THREE.Color(0x4a1d4f);
  const cDusk = new THREE.Color(0x2a114d);
  const cNight = new THREE.Color(0x0c0720);
  const cMarina = new THREE.Color(0x09112b);
  scene.background = cSunset.clone();
  scene.fog = new THREE.FogExp2(cSunset.getHex(), 0.024);

  const camera = new THREE.PerspectiveCamera(44, w / h, 0.1, 160);
  camera.position.set(0, 2.2, 13);

  // Lighting
  const hemi = new THREE.HemisphereLight(0xf6c177, 0x261147, 1.1);
  scene.add(hemi);
  const sunLight = new THREE.DirectionalLight(0xffd08a, 2.2);
  sunLight.position.set(6, 7, 5);
  scene.add(sunLight);
  const rimLight = new THREE.DirectionalLight(0xd14d9b, 1.15);
  rimLight.position.set(-7, 4, -5);
  scene.add(rimLight);
  const marinaGlow = new THREE.PointLight(0x52c7ff, 12, 34);
  marinaGlow.position.set(0, 1.4, -22);
  scene.add(marinaGlow);

  // Glow sprite helper
  const makeGlow = (inner, outer) => {
    const c = document.createElement("canvas");
    c.width = 128; c.height = 128;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
    g.addColorStop(0, inner);
    g.addColorStop(0.38, outer);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const goldGlowTex = makeGlow("rgba(255,244,206,1)", "rgba(233,190,116,0.45)");
  const magGlowTex = makeGlow("rgba(255,190,235,0.95)", "rgba(209,77,155,0.35)");

  // Shared materials
  const goldMat = new THREE.MeshPhysicalMaterial({ color: 0xe9be74, metalness: 0.9, roughness: 0.2, emissive: 0xc59b5f, emissiveIntensity: 0.3 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x241948, metalness: 0.88, roughness: 0.14, clearcoat: 0.9, emissive: 0x3b1f6f, emissiveIntensity: 0.28 });

  // ── CHAPTER 1: Golden Hour Desert Dunes & Setting Sun ──
  const duneGroup = new THREE.Group();
  const duneGeo = new THREE.PlaneGeometry(58, 28, 56, 28);
  duneGeo.rotateX(-Math.PI / 2);
  const dPos = duneGeo.attributes.position;
  for (let i = 0; i < dPos.count; i++) {
    const x = dPos.getX(i);
    const z = dPos.getZ(i);
    dPos.setY(i, Math.sin(x * 0.22) * 0.9 + Math.cos(z * 0.32 + x * 0.08) * 0.65 - 1.1);
  }
  duneGeo.computeVertexNormals();
  const duneMesh = new THREE.Mesh(
    duneGeo,
    new THREE.MeshStandardMaterial({ color: 0xb67252, roughness: 0.88, metalness: 0.08 })
  );
  duneMesh.position.set(0, -1.3, 1);
  duneGroup.add(duneMesh);

  const sunOrb = new THREE.Group();
  sunOrb.add(new THREE.Mesh(new THREE.CircleGeometry(2.1, 40), new THREE.MeshBasicMaterial({ color: 0xffdf9a })));
  const sunHalo = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 11),
    new THREE.MeshBasicMaterial({ map: goldGlowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  sunHalo.position.z = -0.1;
  sunOrb.add(sunHalo);
  sunOrb.position.set(4.2, 2.2, -16);
  duneGroup.add(sunOrb);
  scene.add(duneGroup);

  // ── CHAPTER 2: Museum of the Future Torus + Dubai Frame Arch (OPEN RIGHT beside #sec-2) ──
  const futureGroup = new THREE.Group();
  futureGroup.position.set(5.4, 1.8, -14);
  const torus = new THREE.Mesh(
    new THREE.TorusGeometry(2.35, 0.52, 20, 64),
    new THREE.MeshPhysicalMaterial({ color: 0xe6e0f0, metalness: 0.92, roughness: 0.16, emissive: 0x6f399e, emissiveIntensity: 0.22 })
  );
  torus.scale.set(0.85, 1.18, 0.6);
  futureGroup.add(torus);
  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.42, 0.03, 10, 72),
    new THREE.MeshBasicMaterial({ color: 0xe9be74, transparent: true, opacity: 0.65 })
  );
  innerRing.scale.set(0.85, 1.18, 0.6);
  futureGroup.add(innerRing);

  // Golden Dubai Frame off to left
  const frameGroup = new THREE.Group();
  frameGroup.position.set(-8.6, 0.4, -2);
  const fTop = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.28, 0.28), goldMat);
  fTop.position.y = 2.6;
  const fBot = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.28, 0.28), goldMat);
  fBot.position.y = -1.2;
  const fL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 4.08, 0.28), goldMat);
  fL.position.set(-1.06, 0.7, 0);
  const fR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 4.08, 0.28), goldMat);
  fR.position.set(1.06, 0.7, 0);
  frameGroup.add(fTop, fBot, fL, fR);
  futureGroup.add(frameGroup);
  scene.add(futureGroup);

  // ── CHAPTER 3: Sculpted Y-Wing Burj Khalifa Tower (OPEN LEFT beside #sec-3) ──
  const burjGroup = new THREE.Group();
  burjGroup.position.set(-5.2, -3.5, -24);
  for (let i = 0; i < 16; i++) {
    const t = i / 16;
    const th = 0.62 * (1.05 - t * 0.14);
    const ty = i * 0.56;
    const rad = 1.05 * Math.pow(1 - t * 0.82, 1.05);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.58, rad * 0.64, th, 6), glassMat);
    core.position.y = ty;
    burjGroup.add(core);
    for (let wIdx = 0; wIdx < 3; wIdx++) {
      const ang = (wIdx * Math.PI * 2) / 3 + i * 0.12;
      const wing = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.24, rad * 0.3, th, 8), glassMat);
      wing.scale.set(0.72, 1, 1.65);
      wing.position.set(Math.sin(ang) * rad * 0.7, ty, Math.cos(ang) * rad * 0.7);
      wing.rotation.y = ang;
      burjGroup.add(wing);
    }
    if (i % 3 === 0) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(rad * 0.72, 0.018, 8, 24), goldMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = ty + th * 0.5;
      burjGroup.add(ring);
    }
  }
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.09, 2.5, 12), goldMat);
  spire.position.y = 10.1;
  burjGroup.add(spire);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), new THREE.MeshBasicMaterial({ color: 0xffe8aa }));
  beacon.position.y = 11.4;
  burjGroup.add(beacon);
  scene.add(burjGroup);

  // ── CHAPTER 4: Marina Reflective Water & Illuminated Dhow Cruise ──
  const waterGeo = new THREE.PlaneGeometry(76, 38, 64, 32);
  waterGeo.rotateX(-Math.PI / 2);
  const wPos = waterGeo.attributes.position;
  const wBaseY = new Float32Array(wPos.count);
  for (let i = 0; i < wPos.count; i++) wBaseY[i] = wPos.getY(i);
  const water = new THREE.Mesh(
    waterGeo,
    new THREE.MeshPhysicalMaterial({ color: 0x0c1b3a, metalness: 0.94, roughness: 0.1, clearcoat: 1.0 })
  );
  water.position.set(0, -1.9, -34);
  scene.add(water);

  const dhow = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.42, 0.85), new THREE.MeshStandardMaterial({ color: 0x4b2a1e, roughness: 0.6 }));
  const deckLight = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.72), new THREE.MeshBasicMaterial({ color: 0xffd27a }));
  deckLight.position.y = 0.25;
  const sail = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.8, 3), new THREE.MeshBasicMaterial({ color: 0xfff0d2, transparent: true, opacity: 0.78 }));
  sail.position.set(0.1, 1.15, 0);
  sail.scale.set(1, 1, 0.18);
  dhow.add(hull, deckLight, sail);
  dhow.position.set(2.5, -1.72, -32);
  scene.add(dhow);

  // Persistent interactive stardust & embers across entire page
  const pCount = 260;
  const pPos = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount; i++) {
    pPos[i * 3] = (Math.random() - 0.5) * 34;
    pPos[i * 3 + 1] = (Math.random() - 0.4) * 14;
    pPos[i * 3 + 2] = 6 - Math.random() * 44;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
  const particles = new THREE.Points(
    pGeo,
    new THREE.PointsMaterial({ size: 0.18, map: goldGlowTex, transparent: true, opacity: 0.72, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  scene.add(particles);

  const magCount = 90;
  const mPos = new Float32Array(magCount * 3);
  for (let i = 0; i < magCount; i++) {
    mPos[i * 3] = (Math.random() - 0.5) * 32;
    mPos[i * 3 + 1] = (Math.random() - 0.4) * 12;
    mPos[i * 3 + 2] = 2 - Math.random() * 40;
  }
  const mGeo = new THREE.BufferGeometry();
  mGeo.setAttribute("position", new THREE.BufferAttribute(mPos, 3));
  const magDust = new THREE.Points(
    mGeo,
    new THREE.PointsMaterial({ size: 0.22, map: magGlowTex, transparent: true, opacity: 0.42, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  scene.add(magDust);

  // HUD live chapter / time indicator
  const hudTime = document.getElementById("d3dTime");
  const hudChapter = document.getElementById("d3dChapter");
  const hudFill = document.getElementById("d3dFill");

  // Scroll & pointer state
  const state = { p: 0, targetP: 0, mx: 0, my: 0, tmx: 0, tmy: 0, pulse: 0 };
  const updateScroll = () => {
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    state.targetP = Math.min(1, Math.max(0, window.scrollY / max));
  };
  window.addEventListener("scroll", updateScroll, { passive: true });
  updateScroll();

  window.addEventListener("pointermove", (e) => {
    state.tmx = (e.clientX / window.innerWidth - 0.5) * 2;
    state.tmy = (e.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });
  window.addEventListener("pointerdown", () => { state.pulse = 1; }, { passive: true });

  window.addEventListener("resize", () => {
    w = window.innerWidth;
    h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  });

  const tmpCol = new THREE.Color();
  const clock = new THREE.Clock();
  let t = 0;

  renderer.setAnimationLoop(() => {
    const dt = clock.getDelta();
    t += dt;
    state.p += (state.targetP - state.p) * 0.065;
    state.mx += (state.tmx - state.mx) * 0.05;
    state.my += (state.tmy - state.my) * 0.05;
    state.pulse *= 0.93;

    const p = state.p;

    // Interpolate sky/fog color across 4 Dubai evening phases
    if (p < 0.33) {
      tmpCol.copy(cSunset).lerp(cDusk, p / 0.33);
    } else if (p < 0.68) {
      tmpCol.copy(cDusk).lerp(cNight, (p - 0.33) / 0.35);
    } else {
      tmpCol.copy(cNight).lerp(cMarina, (p - 0.68) / 0.32);
    }
    scene.background.copy(tmpCol);
    scene.fog.color.copy(tmpCol);

    // Camera glides smoothly forward & up through all 4 chapters
    const targetZ = 12.5 - p * 38.0;
    const targetY = 2.0 + Math.sin(p * Math.PI) * 3.8 - (p > 0.72 ? (p - 0.72) * 8.0 : 0);
    camera.position.x = state.mx * 1.15 + Math.sin(t * 0.2) * 0.25;
    camera.position.y = targetY - state.my * 0.45;
    camera.position.z = targetZ;
    camera.lookAt(state.mx * 0.4, 0.8 + Math.sin(p * Math.PI) * 2.2 - (p > 0.72 ? (p - 0.72) * 4.5 : 0), targetZ - 14);

    // Sun sinks as evening deepens
    sunOrb.position.y = 2.6 - p * 11.5;

    // Gentle landmark motion
    torus.rotation.y = Math.sin(t * 0.32) * 0.28;
    innerRing.rotation.z = t * 0.16;
    burjGroup.rotation.y = t * 0.08 + state.mx * 0.15;
    beacon.scale.setScalar(0.85 + 0.35 * Math.sin(t * 2.6) + state.pulse * 0.5);

    // Dhow gently sails across Marina water
    dhow.position.x = 2.5 - Math.sin(t * 0.22) * 3.2;
    dhow.rotation.z = Math.sin(t * 0.9) * 0.03;

    // Water ripples
    for (let i = 0; i < wPos.count; i++) {
      const vx = wPos.getX(i);
      const vz = wPos.getZ(i);
      wPos.setY(i, wBaseY[i] + Math.sin(vx * 0.48 + t * 1.1) * 0.08 + Math.cos(vz * 0.6 + t * 0.9) * 0.06);
    }
    wPos.needsUpdate = true;

    // Stardust gentle swirl
    particles.rotation.y = t * 0.012 + state.mx * 0.04;
    magDust.rotation.y = -t * 0.018;
    particles.material.opacity = 0.65 + state.pulse * 0.3;

    // Update live HUD pill
    if (hudFill) hudFill.style.width = `${Math.round(p * 100)}%`;
    if (hudTime && hudChapter) {
      if (p < 0.26) {
        hudTime.textContent = "4:30 PM";
        hudChapter.textContent = "Golden Sand Dunes";
      } else if (p < 0.52) {
        hudTime.textContent = "6:15 PM";
        hudChapter.textContent = "Souks & Future";
      } else if (p < 0.78) {
        hudTime.textContent = "7:45 PM";
        hudChapter.textContent = "Burj Khalifa Ascent";
      } else {
        hudTime.textContent = "9:30 PM";
        hudChapter.textContent = "Marina Night Sail";
      }
    }

    renderer.render(scene, camera);
  });
})();
