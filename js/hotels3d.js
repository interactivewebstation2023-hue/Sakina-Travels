/* =========================================================
   SAKINA TRAVELS — ARCHITECTURAL 3D TWILIGHT LANDMARKS
   - 4 Distinct 3D Scenes:
     * hub      (/hotels/)                     — Unified Dubai • Abu Dhabi • London panorama
     * dubai    (/guides/dubai-luxury-hotels/) — Y-wing Burj Khalifa, Burj Al Arab sail, Atlantis terraces
     * abudhabi (/guides/abu-dhabi-hotels/)    — Emirates Palace domes, minarets & Etihad Towers
     * london   (/guides/london-luxury-hotels/)— Faceted Shard, Big Ben & rotating London Eye
   - Fine architectural curtain-wall PBR textures, glowing water reflections,
     volumetric twilight moon & smooth pointer-parallax camera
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
  const mode = path.includes("london")
    ? "london"
    : path.includes("abu-dhabi") || path.includes("yas-island")
      ? "abudhabi"
      : path.includes("dubai")
        ? "dubai"
        : "hub";

  const getSize = () => ({ w: stage.clientWidth || window.innerWidth, h: stage.clientHeight || 430 });
  let { w, h } = getSize();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;

  const scene = new THREE.Scene();
  const fogHex = mode === "london" ? 0x111a38 : mode === "abudhabi" ? 0x1c1038 : 0x190d33;
  scene.fog = new THREE.FogExp2(fogHex, 0.024);

  const camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 140);
  camera.position.set(0, 2.15, 13.4);
  camera.lookAt(0, 1.35, -2.5);

  // Layered architectural lighting
  scene.add(new THREE.HemisphereLight(0xc2b0f0, 0x1d0f3a, 1.15));

  const keyLight = new THREE.DirectionalLight(0xffe6b8, 2.25);
  keyLight.position.set(8, 12, 9);
  scene.add(keyLight);

  const coolRim = new THREE.DirectionalLight(0x7acbff, 1.25);
  coolRim.position.set(-10, 6, -5);
  scene.add(coolRim);

  const horizonGlow = new THREE.PointLight(0xe5b96f, 18, 38, 1.4);
  horizonGlow.position.set(0, 1.6, 2.2);
  scene.add(horizonGlow);

  // Fine architectural glass curtain-wall texture (sleek horizontal slabs + soft recessed glow)
  function createCurtainWallTexture(floors = 48, mullions = 18, warmTone = true) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 512;
    const ctx = c.getContext("2d");

    // Deep tinted glass base gradient (warmer near base, cooler sky reflection near top)
    const grad = ctx.createLinearGradient(0, 0, 0, c.height);
    grad.addColorStop(0, warmTone ? "#1f1c3a" : "#152544");
    grad.addColorStop(0.55, warmTone ? "#181331" : "#101b36");
    grad.addColorStop(1, "#0d091f");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, c.width, c.height);

    const fh = c.height / floors;
    const mw = c.width / mullions;

    // Subtle interior lit office/suite bands
    for (let f = 1; f < floors - 1; f++) {
      const bandChance = Math.random();
      if (bandChance > 0.35) {
        const y = f * fh + 1.5;
        const hBar = Math.max(1.4, fh - 3.2);
        const startM = Math.floor(Math.random() * 4);
        for (let m = startM; m < mullions; m++) {
          if (Math.random() > 0.42) {
            const alpha = 0.14 + Math.random() * 0.28;
            ctx.fillStyle = warmTone
              ? (Math.random() > 0.2 ? `rgba(247, 210, 138, ${alpha})` : `rgba(195, 225, 255, ${alpha * 0.85})`)
              : `rgba(186, 224, 255, ${alpha})`;
            ctx.fillRect(m * mw + 1, y, Math.max(2, mw - 2), hBar);
          }
        }
      }
      // Ultra-crisp floor slab line
      ctx.fillStyle = "rgba(10, 6, 22, 0.72)";
      ctx.fillRect(0, f * fh, c.width, 1.3);
    }

    // Fine vertical curtain mullions
    ctx.fillStyle = "rgba(255, 240, 210, 0.055)";
    for (let m = 0; m < mullions; m++) {
      ctx.fillRect(m * mw, 0, 1, c.height);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  // Fine diagrid texture for Burj Al Arab & Gherkin
  function createDiagridTexture() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#192646";
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = "rgba(235, 206, 150, 0.28)";
    ctx.lineWidth = 2;
    const step = 32;
    for (let i = -256; i < 512; i += step) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + 256, 256); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(i, 256); ctx.lineTo(i + 256, 0); ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 3);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // Shimmering vertical light reflection texture on water
  function createGlowSpriteTexture(innerColor, outerColor) {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 256;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(128, 128, 6, 128, 128, 128);
    g.addColorStop(0, innerColor);
    g.addColorStop(0.35, outerColor);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  const warmTex = createCurtainWallTexture(54, 20, true);
  const coolTex = createCurtainWallTexture(60, 22, false);
  const diagridTex = createDiagridTexture();

  const warmGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x261d46,
    roughness: 0.16,
    metalness: 0.85,
    clearcoat: 0.8,
    clearcoatRoughness: 0.12,
    emissive: 0xffffff,
    emissiveMap: warmTex,
    emissiveIntensity: 0.9
  });

  const coolGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x1c2b52,
    roughness: 0.14,
    metalness: 0.9,
    clearcoat: 0.9,
    clearcoatRoughness: 0.1,
    emissive: 0xffffff,
    emissiveMap: coolTex,
    emissiveIntensity: 0.85
  });

  const diagridMat = new THREE.MeshPhysicalMaterial({
    color: 0xdbe6f6,
    roughness: 0.28,
    metalness: 0.55,
    map: diagridTex,
    emissive: 0x5d89c4,
    emissiveIntensity: 0.25
  });

  const alabasterMat = new THREE.MeshStandardMaterial({
    color: 0xf4ecf7,
    roughness: 0.34,
    metalness: 0.12,
    emissive: 0x6f4a86,
    emissiveIntensity: 0.14
  });

  const sandstoneMat = new THREE.MeshStandardMaterial({
    color: 0xd4be9b,
    roughness: 0.48,
    metalness: 0.18
  });

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe6be73,
    roughness: 0.22,
    metalness: 0.92,
    emissive: 0xc59b5f,
    emissiveIntensity: 0.32
  });

  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: 0x1d1336,
    roughness: 0.45,
    metalness: 0.6
  });

  const skyline = new THREE.Group();
  skyline.position.y = -0.3;
  scene.add(skyline);

  // Subtle luminous horizon mist ring
  const horizonBand = new THREE.Mesh(
    new THREE.PlaneGeometry(70, 9),
    new THREE.MeshBasicMaterial({
      map: createGlowSpriteTexture("rgba(218,175,108,0.28)", "rgba(116,74,178,0.14)"),
      transparent: true,
      depthWrite: false
    })
  );
  horizonBand.position.set(0, 1.35, -13);
  scene.add(horizonBand);

  // Reflective harbour water plane
  const waterGeo = new THREE.PlaneGeometry(72, 34, 72, 36);
  waterGeo.rotateX(-Math.PI / 2);
  const waterPos = waterGeo.attributes.position;
  const waterBaseY = new Float32Array(waterPos.count);
  for (let i = 0; i < waterPos.count; i++) waterBaseY[i] = waterPos.getY(i);

  const waterMat = new THREE.MeshPhysicalMaterial({
    color: mode === "london" ? 0x0c1b36 : 0x140b2f,
    roughness: 0.09,
    metalness: 0.94,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08
  });
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.position.set(0, -0.3, 4.5);
  scene.add(water);

  // Sleek waterfront promenade quay + subtle golden handrail strip
  const quay = new THREE.Mesh(new THREE.BoxGeometry(46, 0.22, 1.6), darkTrimMat);
  quay.position.set(0, 0.04, -1.2);
  skyline.add(quay);
  const quayLight = new THREE.Mesh(new THREE.BoxGeometry(44, 0.025, 0.04), goldMat);
  quayLight.position.set(0, 0.16, -0.45);
  skyline.add(quayLight);

  // Add subtle shimmering water reflection streak beneath hero towers
  const reflectionStreaks = [];
  function addWaterReflection(x, width, colorHex, opacity = 0.24) {
    const tex = createGlowSpriteTexture(colorHex, "rgba(0,0,0,0)");
    const streak = new THREE.Mesh(
      new THREE.PlaneGeometry(width, 6.2),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    streak.rotation.x = -Math.PI / 2;
    streak.position.set(x, -0.27, 1.9);
    scene.add(streak);
    reflectionStreaks.push({ mesh: streak, baseOpacity: opacity });
  }

  const beaconMeshes = [];
  const animatedRotators = [];

  // Helper: sleek chamfered modern skyscraper (far more realistic than raw boxes)
  function addSleekTower(x, z, wV, hV, dV, mat, spire = false, setback = true) {
    const g = new THREE.Group();
    // Podium
    const podium = new THREE.Mesh(new THREE.BoxGeometry(wV * 1.18, 0.36, dV * 1.15), darkTrimMat);
    podium.position.y = 0.18;
    g.add(podium);

    // Main shaft
    const main = new THREE.Mesh(new THREE.BoxGeometry(wV, hV, dV), mat);
    main.position.y = hV / 2;
    g.add(main);

    // Vertical champagne corner fins
    const finGeo = new THREE.BoxGeometry(0.028, hV + 0.08, 0.028);
    [[-wV / 2, -dV / 2], [wV / 2, -dV / 2], [-wV / 2, dV / 2], [wV / 2, dV / 2]].forEach(([fx, fz]) => {
      const fin = new THREE.Mesh(finGeo, goldMat);
      fin.position.set(fx, hV / 2, fz);
      g.add(fin);
    });

    if (setback) {
      const topH = hV * 0.16;
      const crown = new THREE.Mesh(new THREE.BoxGeometry(wV * 0.72, topH, dV * 0.72), mat);
      crown.position.y = hV + topH / 2;
      g.add(crown);
      const crownBand = new THREE.Mesh(new THREE.BoxGeometry(wV * 0.76, 0.032, dV * 0.76), goldMat);
      crownBand.position.y = hV + 0.015;
      g.add(crownBand);
      const crownCap = new THREE.Mesh(new THREE.BoxGeometry(wV * 0.48, 0.06, dV * 0.48), goldMat);
      crownCap.position.y = hV + topH + 0.03;
      g.add(crownCap);
      if (spire) {
        const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.035, 0.9, 10), goldMat);
        sp.position.y = hV + topH + 0.48;
        g.add(sp);
        const bc = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffd78c }));
        bc.position.y = hV + topH + 0.93;
        g.add(bc);
        beaconMeshes.push(bc);
      }
    }
    g.position.set(x, 0, z);
    skyline.add(g);
  }

  // Sculpted Y-wing Burj Khalifa architectural model
  function buildBurjKhalifa(x, z, scale = 1) {
    const grp = new THREE.Group();
    const tiers = 16;
    const totalH = 7.4;
    for (let i = 0; i < tiers; i++) {
      const t = i / tiers;
      const th = (totalH / tiers) * (1.08 - t * 0.15);
      const ty = i * (totalH / tiers) * 0.92;
      const baseRad = 0.72 * Math.pow(1 - t * 0.82, 1.08);
      // Central hexagonal core
      const core = new THREE.Mesh(new THREE.CylinderGeometry(baseRad * 0.56, baseRad * 0.62, th, 6), coolGlassMat);
      core.position.y = ty + th / 2;
      grp.add(core);
      // 3 spiral setback Y-wings
      for (let wIdx = 0; wIdx < 3; wIdx++) {
        const ang = (wIdx * Math.PI * 2) / 3 + i * 0.1;
        const wingLen = baseRad * (1.65 - ((i + wIdx) % 3) * 0.14);
        const wing = new THREE.Mesh(
          new THREE.CylinderGeometry(baseRad * 0.24, baseRad * 0.3, th, 10),
          i % 3 === 0 ? warmGlassMat : coolGlassMat
        );
        wing.scale.set(0.75, 1, 1.65);
        wing.position.set(Math.sin(ang) * wingLen * 0.42, ty + th / 2, Math.cos(ang) * wingLen * 0.42);
        wing.rotation.y = ang;
        grp.add(wing);
      }
      // Subtle metallic floor ring every 3 tiers
      if (i % 3 === 0) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(baseRad * 0.68, 0.012, 8, 24), goldMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = ty + th;
        grp.add(ring);
      }
    }
    // Telescopic spire
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.068, 1.85, 12), goldMat);
    spire.position.y = 7.45;
    grp.add(spire);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), new THREE.MeshBasicMaterial({ color: 0xffe9b0 }));
    beacon.position.y = 8.4;
    grp.add(beacon);
    beaconMeshes.push(beacon);

    grp.scale.setScalar(scale);
    grp.position.set(x, 0, z);
    skyline.add(grp);
    addWaterReflection(x, 1.7 * scale, "rgba(255,214,132,0.55)", 0.28);
  }

  // Sculpted Burj Al Arab curved sail + exoskeleton + helipad
  function buildBurjAlArab(x, z, scale = 1) {
    const grp = new THREE.Group();
    const sailShape = new THREE.Shape();
    sailShape.moveTo(-0.08, 0);
    sailShape.lineTo(0.32, 0);
    sailShape.quadraticCurveTo(1.22, 1.45, 0.48, 3.15);
    sailShape.lineTo(-0.08, 3.35);
    sailShape.closePath();

    const sailGeo = new THREE.ExtrudeGeometry(sailShape, {
      depth: 0.42,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.04,
      bevelSegments: 3
    });
    sailGeo.center();
    const sail = new THREE.Mesh(sailGeo, diagridMat);
    sail.position.set(0.15, 1.65, 0);
    grp.add(sail);

    // Gold vertical spine mast
    const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.042, 4.1, 10), goldMat);
    spine.position.set(-0.28, 2.05, 0);
    grp.add(spine);

    // Horizontal exoskeleton bracing arcs
    for (let i = 0; i < 4; i++) {
      const brace = new THREE.Mesh(new THREE.TorusGeometry(0.55 + (i === 1 ? 0.14 : 0), 0.018, 8, 20, Math.PI * 0.8), goldMat);
      brace.position.set(-0.02, 0.75 + i * 0.62, 0.24);
      brace.rotation.z = -0.35;
      grp.add(brace);
    }

    // Iconic cantilevered helipad
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.05, 20), alabasterMat);
    pad.position.set(0.52, 2.86, 0);
    grp.add(pad);
    const padRing = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.012, 8, 24), goldMat);
    padRing.rotation.x = Math.PI / 2;
    padRing.position.set(0.52, 2.89, 0);
    grp.add(padRing);

    grp.scale.setScalar(scale);
    grp.position.set(x, 0, z);
    skyline.add(grp);
    addWaterReflection(x, 1.2 * scale, "rgba(130,200,255,0.45)", 0.22);
  }

  // Sculpted Atlantis The Royal cantilevered sky-blocks
  function buildAtlantisRoyal(x, z, scale = 1) {
    const grp = new THREE.Group();
    const blockSpecs = [
      [-1.0, 0.4, 0.7, 0.8], [-0.45, 0.4, 0.65, 0.75], [0.45, 0.4, 0.65, 0.75], [1.0, 0.4, 0.7, 0.8],
      [-0.85, 1.2, 0.72, 0.75], [0.85, 1.2, 0.72, 0.75],
      [-0.5, 2.0, 1.1, 0.72], [0.55, 2.0, 0.9, 0.72],
      [0.0, 2.82, 1.85, 0.68] // iconic sky-bridge
    ];
    blockSpecs.forEach(([bx, by, bw, bh], i) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.48), i % 2 === 0 ? warmGlassMat : coolGlassMat);
      m.position.set(bx, by, (i % 3 - 1) * 0.06);
      grp.add(m);
      const lip = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.03, 0.028, 0.52), goldMat);
      lip.position.set(bx, by + bh / 2, (i % 3 - 1) * 0.06);
      grp.add(lip);
    });
    grp.scale.setScalar(scale);
    grp.position.set(x, 0, z);
    skyline.add(grp);
    addWaterReflection(x, 2.1 * scale, "rgba(255,205,120,0.42)", 0.18);
  }

  // Sculpted Emirates Palace / Grand Mosque alabaster dome complex
  function buildEmiratesPalace(x, z, scale = 1) {
    const grp = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.85, 1.5), alabasterMat);
    base.position.y = 0.42;
    grp.add(base);

    // Arched portico colonnade trim
    for (let i = -5; i <= 5; i++) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.66, 10), goldMat);
      col.position.set(i * 0.37, 0.35, 0.76);
      grp.add(col);
    }

    const cornice = new THREE.Mesh(new THREE.BoxGeometry(4.52, 0.06, 1.62), goldMat);
    cornice.position.y = 0.86;
    grp.add(cornice);

    // Grand central dome + side domes
    [[-1.45, 0.34], [-0.72, 0.42], [0, 0.74], [0.72, 0.42], [1.45, 0.34]].forEach(([dx, rad]) => {
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.96, rad, 0.22, 24), sandstoneMat);
      drum.position.set(dx, 0.96, 0);
      grp.add(drum);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(rad, 28, 18, 0, Math.PI * 2, 0, Math.PI / 2), alabasterMat);
      dome.position.set(dx, 1.07, 0);
      grp.add(dome);
      const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.028, rad * 0.55 + 0.14, 10), goldMat);
      finial.position.set(dx, 1.07 + rad + (rad * 0.28), 0);
      grp.add(finial);
    });

    // Slender octagonal minarets
    [-2.15, 2.15].forEach((mx) => {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.115, 3.0, 8), alabasterMat);
      shaft.position.set(mx, 1.5, 0.42);
      grp.add(shaft);
      const balcony = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.08, 8), goldMat);
      balcony.position.set(mx, 2.35, 0.42);
      grp.add(balcony);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42, 8), goldMat);
      cap.position.set(mx, 3.21, 0.42);
      grp.add(cap);
    });

    grp.scale.setScalar(scale);
    grp.position.set(x, 0, z);
    skyline.add(grp);
    addWaterReflection(x, 3.6 * scale, "rgba(255,224,160,0.48)", 0.26);
  }

  // Sculpted The Shard (tapered multi-facet glass pyramid with notched crown)
  function buildTheShard(x, z, scale = 1) {
    const grp = new THREE.Group();
    const shard = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.85, 5.8, 8), coolGlassMat);
    shard.position.y = 2.9;
    grp.add(shard);
    // Offset glass shards around crown
    for (let i = 0; i < 6; i++) {
      const ang = (i * Math.PI * 2) / 6;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.9 + (i % 3) * 0.22, 0.025), goldMat);
      fin.position.set(Math.cos(ang) * 0.11, 5.78, Math.sin(ang) * 0.11);
      fin.rotation.y = -ang;
      grp.add(fin);
    }
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), new THREE.MeshBasicMaterial({ color: 0xb8e6ff }));
    beacon.position.y = 6.22;
    grp.add(beacon);
    beaconMeshes.push(beacon);

    grp.scale.setScalar(scale);
    grp.position.set(x, 0, z);
    skyline.add(grp);
    addWaterReflection(x, 1.3 * scale, "rgba(130,205,255,0.46)", 0.24);
  }

  // Sculpted Big Ben / Elizabeth Tower
  function buildBigBen(x, z, scale = 1) {
    const grp = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.56, 3.2, 0.56), sandstoneMat);
    shaft.position.y = 1.6;
    grp.add(shaft);
    const clockBox = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.68, 0.68), sandstoneMat);
    clockBox.position.y = 3.25;
    grp.add(clockBox);
    const dialMat = new THREE.MeshBasicMaterial({ color: 0xffe49c });
    [[0, 0, 0.35], [0, 0, -0.35]].forEach(([dx, dy, dz]) => {
      const d = new THREE.Mesh(new THREE.CircleGeometry(0.24, 24), dialMat);
      d.position.set(dx, 3.25 + dy, dz);
      if (dz < 0) d.rotation.y = Math.PI;
      grp.add(d);
    });
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.46, 1.35, 4), goldMat);
    spire.rotation.y = Math.PI / 4;
    spire.position.y = 4.26;
    grp.add(spire);
    grp.scale.setScalar(scale);
    grp.position.set(x, 0, z);
    skyline.add(grp);
    addWaterReflection(x, 0.9 * scale, "rgba(255,214,132,0.45)", 0.2);
  }

  // Rotating London Eye Ferris wheel with capsules
  function buildLondonEye(x, z, scale = 1) {
    const grp = new THREE.Group();
    const wheel = new THREE.Group();
    const radius = 1.48;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.04, 12, 56), goldMat);
    wheel.add(rim);
    const innerRim = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.88, 0.018, 8, 48), alabasterMat);
    wheel.add(innerRim);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.28, 16), goldMat);
    hub.rotation.x = Math.PI / 2;
    wheel.add(hub);

    const caps = 20;
    for (let i = 0; i < caps; i++) {
      const ang = (i * Math.PI * 2) / caps;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.012, radius * 2, 0.012), alabasterMat);
      spoke.rotation.z = ang;
      if (i < caps / 2) wheel.add(spoke);
      const pod = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.06, 6, 10), new THREE.MeshBasicMaterial({ color: 0xffe0a8 }));
      pod.position.set(Math.cos(ang) * (radius + 0.08), Math.sin(ang) * (radius + 0.08), 0);
      wheel.add(pod);
    }
    wheel.position.y = 1.75;
    grp.add(wheel);
    animatedRotators.push(wheel);

    // A-frame support legs
    [-0.45, 0.45].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.055, 2.15, 8), darkTrimMat);
      leg.position.set(lx, 0.9, 0.24);
      leg.rotation.z = lx > 0 ? 0.34 : -0.34;
      grp.add(leg);
    });

    grp.scale.setScalar(scale);
    grp.position.set(x, 0, z);
    skyline.add(grp);
    addWaterReflection(x, 1.9 * scale, "rgba(255,216,150,0.34)", 0.18);
  }

  // Framing skyline placed cleanly left & right so the center hero title stays legible
  const flankingTowers = [
    [-9.6, -5.0, 0.95, 2.8, 0.85, warmGlassMat, false],
    [-8.2, -4.4, 0.82, 3.8, 0.8, coolGlassMat, true],
    [-6.9, -4.8, 0.95, 3.1, 0.9, warmGlassMat, false],
    [-5.5, -4.0, 0.78, 4.4, 0.8, coolGlassMat, true],
    [5.5, -4.1, 0.82, 4.5, 0.8, warmGlassMat, true],
    [6.9, -4.7, 0.92, 3.2, 0.85, coolGlassMat, false],
    [8.3, -4.3, 0.85, 3.9, 0.8, warmGlassMat, true],
    [9.7, -5.1, 0.95, 2.7, 0.85, coolGlassMat, false]
  ];
  flankingTowers.forEach(([x, z, wV, hV, dV, mat, sp]) => addSleekTower(x, z, wV, hV, dV, mat, sp));

  // Build city-specific landmark ensemble
  if (mode === "dubai") {
    buildBurjKhalifa(0.0, -3.9, 0.96);
    buildBurjAlArab(-3.4, -2.5, 0.96);
    buildAtlantisRoyal(3.2, -2.6, 0.86);
  } else if (mode === "abudhabi") {
    buildEmiratesPalace(0.0, -2.7, 1.05);
    addSleekTower(-3.9, -3.4, 0.72, 4.6, 0.68, coolGlassMat, true);
    addSleekTower(-3.1, -3.7, 0.58, 3.7, 0.62, warmGlassMat, false);
    addSleekTower(3.9, -3.4, 0.74, 4.8, 0.7, coolGlassMat, true);
    addSleekTower(3.1, -3.7, 0.6, 3.8, 0.64, warmGlassMat, false);
  } else if (mode === "london") {
    buildTheShard(3.4, -3.2, 0.98);
    buildBigBen(-3.5, -2.6, 0.98);
    buildLondonEye(-0.1, -3.8, 1.0);
  } else {
    // Unified Hub (/hotels/) — Dubai center + Abu Dhabi left + London right
    buildBurjKhalifa(0.0, -4.1, 0.92);
    buildEmiratesPalace(-3.8, -2.7, 0.78);
    buildTheShard(3.5, -3.1, 0.82);
    buildLondonEye(1.9, -3.8, 0.68);
  }

  // Soft glowing moon with volumetric halo
  const moonGroup = new THREE.Group();
  const moonDisc = new THREE.Mesh(new THREE.CircleGeometry(0.46, 36), new THREE.MeshBasicMaterial({ color: 0xfff3d6 }));
  moonGroup.add(moonDisc);
  const moonHalo = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 3.2),
    new THREE.MeshBasicMaterial({
      map: createGlowSpriteTexture("rgba(255,232,175,0.45)", "rgba(180,145,235,0.12)"),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  moonHalo.position.z = -0.05;
  moonGroup.add(moonHalo);
  moonGroup.position.set(5.6, 4.4, -14);
  scene.add(moonGroup);

  // Subtle starfield + drifting golden dust particles
  const starCount = 260;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    starPos[i * 3] = (Math.random() - 0.5) * 38;
    starPos[i * 3 + 1] = 1.4 + Math.random() * 10;
    starPos[i * 3 + 2] = -7 - Math.random() * 16;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xfff2d2, size: 0.055, transparent: true, opacity: 0.72 })));

  const dustCount = 48;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 18;
    dustPos[i * 3 + 1] = 0.2 + Math.random() * 4.2;
    dustPos[i * 3 + 2] = -1 + Math.random() * 5;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xf4cf82, size: 0.055, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending }));
  scene.add(dust);

  const pointer = { tx: 0, ty: 0, x: 0, y: 0 };
  stage.addEventListener("pointermove", (e) => {
    if (reducedMotion) return;
    const rect = stage.getBoundingClientRect();
    pointer.tx = ((e.clientX - rect.left) / rect.width - 0.5) * 1.1;
    pointer.ty = ((e.clientY - rect.top) / rect.height - 0.5) * 0.42;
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

    pointer.x += (pointer.tx - pointer.x) * 0.045;
    pointer.y += (pointer.ty - pointer.y) * 0.045;

    if (!reducedMotion) {
      camera.position.x = pointer.x * 1.15 + Math.sin(elapsed * 0.14) * 0.32;
      camera.position.y = 2.15 - pointer.y * 0.4;
      camera.lookAt(0, 1.35, -2.5);

      for (let i = 0; i < waterPos.count; i++) {
        const vx = waterPos.getX(i);
        const vz = waterPos.getZ(i);
        waterPos.setY(i, waterBaseY[i] + Math.sin(vx * 0.72 + elapsed * 1.15) * 0.028 + Math.cos(vz * 0.95 + elapsed * 0.9) * 0.02);
      }
      waterPos.needsUpdate = true;

      animatedRotators.forEach((r) => { r.rotation.z += dt * 0.09; });

      beaconMeshes.forEach((b, idx) => {
        b.scale.setScalar(0.85 + 0.35 * Math.sin(elapsed * 2.2 + idx * 1.3));
      });

      reflectionStreaks.forEach((s, idx) => {
        s.mesh.material.opacity = s.baseOpacity * (0.85 + 0.15 * Math.sin(elapsed * 1.6 + idx));
      });

      dust.position.y = Math.sin(elapsed * 0.25) * 0.18;
    }

    renderer.render(scene, camera);
  });
})();
