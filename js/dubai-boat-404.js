/* =========================================================
   SAKINA TRAVELS — 404 DUBAI MARINA 3D SPEEDBOAT GAME
   - Controls: ArrowUp/W (Accel), ArrowDown/S (Brake),
     ArrowLeft/Right or A/D (Steer), Space (Jump)
   - Dynamic Day -> Sunset -> Dubai Night -> Rainstorm
   - Ships, buoys, leaping fish, fluid waves & PNG Scorecard
   ========================================================= */
import * as THREE from "three";

(function initDubaiBoat404() {
  const canvas = document.getElementById("boat404Canvas");
  const portal = document.getElementById("zeroPortal");
  if (!canvas || !portal) return;

  const hudScore = document.getElementById("hudScore");
  const hudSpeed = document.getElementById("hudSpeed");
  const hudWeather = document.getElementById("hudWeather");
  const startOverlay = document.getElementById("startOverlay");
  const gameOverOverlay = document.getElementById("gameOverOverlay");
  const startBtn = document.getElementById("startRaceBtn");
  const retryBtn = document.getElementById("retryRaceBtn");
  const downloadBtn = document.getElementById("downloadCardBtn");
  const shareBtn = document.getElementById("shareScoreBtn");
  const expandBtn = document.getElementById("expandGameBtn");
  const finalScoreEl = document.getElementById("finalScore");
  const finalBestEl = document.getElementById("finalBest");
  const finalJumpsEl = document.getElementById("finalJumps");
  const finalSummaryEl = document.getElementById("finalSummary");

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  } catch {
    return;
  }

  const getSize = () => ({ w: canvas.parentElement.clientWidth || 540, h: canvas.parentElement.clientHeight || 380 });
  let { w, h } = getSize();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();
  const fog = new THREE.FogExp2(0x1f3a60, 0.011);
  scene.fog = fog;
  scene.background = new THREE.Color(0x28568a);

  const camera = new THREE.PerspectiveCamera(52, w / h, 0.1, 240);
  camera.position.set(0, 3.6, 8.8);
  camera.lookAt(0, 1.1, -14);

  // Lighting
  const hemi = new THREE.HemisphereLight(0xd9ecff, 0x162b4a, 1.1);
  scene.add(hemi);

  const sunLight = new THREE.DirectionalLight(0xfff1d0, 2.2);
  sunLight.position.set(16, 22, -24);
  scene.add(sunLight);

  const boatSpot = new THREE.SpotLight(0xfff0c4, 0, 42, Math.PI / 5, 0.45, 1.2);
  boatSpot.position.set(0, 1.2, 0.5);
  boatSpot.target.position.set(0, 0, -18);
  scene.add(boatSpot);
  scene.add(boatSpot.target);

  // Sun / Moon Disc
  const celestial = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 24, 24),
    new THREE.MeshBasicMaterial({ color: 0xffe4a0 })
  );
  celestial.position.set(16, 18, -95);
  scene.add(celestial);

  // Starfield for night phase
  const starGeo = new THREE.BufferGeometry();
  const starPos = new Float32Array(320 * 3);
  for (let i = 0; i < 320; i++) {
    starPos[i * 3] = (Math.random() - 0.5) * 160;
    starPos[i * 3 + 1] = 8 + Math.random() * 44;
    starPos[i * 3 + 2] = -30 - Math.random() * 90;
  }
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.25, transparent: true, opacity: 0 });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // Dynamic Fluid Ocean Plane
  const oceanGeo = new THREE.PlaneGeometry(110, 160, 58, 72);
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanPos = oceanGeo.attributes.position;
  const oceanMat = new THREE.MeshStandardMaterial({
    color: 0x0b6b88,
    roughness: 0.16,
    metalness: 0.78,
    flatShading: true
  });
  const ocean = new THREE.Mesh(oceanGeo, oceanMat);
  ocean.position.set(0, 0, -56);
  scene.add(ocean);

  function waveHeight(x, z, t, chop = 1.0) {
    return (
      Math.sin(x * 0.35 + t * 2.1) * 0.16 * chop +
      Math.cos(z * 0.24 - t * 2.8) * 0.22 * chop +
      Math.sin((x + z) * 0.18 + t * 1.4) * 0.12 * chop
    );
  }

  // Speedboat Model
  const boat = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: 0xfafbff, roughness: 0.22, metalness: 0.35 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x5a2d9c, roughness: 0.3, metalness: 0.5 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd9af68, roughness: 0.25, metalness: 0.85 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x101c38, roughness: 0.1, metalness: 0.9, transparent: true, opacity: 0.85 });

  // Sculpted V-hull
  const hullBody = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.52, 3.4), hullMat);
  hullBody.position.y = 0.25;
  boat.add(hullBody);

  const bow = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.55, 4), hullMat);
  bow.rotation.x = -Math.PI / 2;
  bow.rotation.y = Math.PI / 4;
  bow.scale.set(1.0, 1.0, 0.48);
  bow.position.set(0, 0.26, -2.35);
  boat.add(bow);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.49, 0.12, 3.2), trimMat);
  stripe.position.set(0, 0.34, 0.05);
  boat.add(stripe);

  const goldLine = new THREE.Mesh(new THREE.BoxGeometry(1.51, 0.04, 3.25), goldMat);
  goldLine.position.set(0, 0.42, 0.05);
  boat.add(goldLine);

  const cockpit = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.36, 1.3), glassMat);
  cockpit.position.set(0, 0.62, -0.2);
  boat.add(cockpit);

  // Twin outboard engines
  [-0.32, 0.32].forEach((ex) => {
    const eng = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.52, 0.36), trimMat);
    eng.position.set(ex, 0.36, 1.82);
    boat.add(eng);
  });

  // Nav lights
  const portLight = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff3b5c }));
  portLight.position.set(-0.72, 0.52, -1.2);
  boat.add(portLight);
  const stbdLight = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), new THREE.MeshBasicMaterial({ color: 0x35f29c }));
  stbdLight.position.set(0.72, 0.52, -1.2);
  boat.add(stbdLight);

  scene.add(boat);

  // Wake & Splash Particles
  const wakeCount = 90;
  const wakeArr = new Float32Array(wakeCount * 3);
  const wakeVel = [];
  for (let i = 0; i < wakeCount; i++) {
    wakeArr[i * 3 + 1] = -10;
    wakeVel.push({ x: 0, y: 0, z: 0, life: 0 });
  }
  const wakeGeo = new THREE.BufferGeometry();
  wakeGeo.setAttribute("position", new THREE.BufferAttribute(wakeArr, 3));
  const wakePoints = new THREE.Points(wakeGeo, new THREE.PointsMaterial({ color: 0xdff8ff, size: 0.24, transparent: true, opacity: 0.85 }));
  scene.add(wakePoints);
  let wakeCursor = 0;

  function emitWake(x, y, z, burst = 1, spread = 0.3) {
    for (let k = 0; k < burst; k++) {
      const idx = wakeCursor % wakeCount;
      wakeCursor++;
      wakeArr[idx * 3] = x + (Math.random() - 0.5) * spread;
      wakeArr[idx * 3 + 1] = Math.max(0.08, y);
      wakeArr[idx * 3 + 2] = z + (Math.random() - 0.5) * 0.3;
      wakeVel[idx] = {
        x: (Math.random() - 0.5) * 2.2,
        y: 0.6 + Math.random() * (burst > 2 ? 3.5 : 1.1),
        z: 3.5 + Math.random() * 2.5,
        life: 1.0
      };
    }
  }

  // 3D Rain Particles
  const rainCount = 420;
  const rainArr = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount; i++) {
    rainArr[i * 3] = (Math.random() - 0.5) * 32;
    rainArr[i * 3 + 1] = Math.random() * 18;
    rainArr[i * 3 + 2] = 6 - Math.random() * 44;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute("position", new THREE.BufferAttribute(rainArr, 3));
  const rainMat = new THREE.PointsMaterial({ color: 0xcbe4ff, size: 0.12, transparent: true, opacity: 0 });
  const rain = new THREE.Points(rainGeo, rainMat);
  scene.add(rain);

  // Dubai Coastline Landmarks (Scrolling on left/right shores)
  const skylineObjects = [];
  const winMat = new THREE.MeshStandardMaterial({ color: 0x1b1f3a, roughness: 0.25, metalness: 0.85, emissive: 0xffe29a, emissiveIntensity: 0.25 });
  const burjMat = new THREE.MeshStandardMaterial({ color: 0xbcd4ee, roughness: 0.2, metalness: 0.85, emissive: 0x4b78b8, emissiveIntensity: 0.15 });

  function spawnSkylinePiece(zPos, side) {
    const grp = new THREE.Group();
    const xBase = side * (16 + Math.random() * 7);
    const r = Math.random();
    if (r < 0.16) {
      // Burj Khalifa inspired spire
      for (let t = 0; t < 4; t++) {
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.45 - t * 0.1, 0.6 - t * 0.1, 3.6, 6), burjMat);
        seg.position.y = t * 3.4 + 1.8;
        grp.add(seg);
      }
    } else if (r < 0.3) {
      // Burj Al Arab sail
      const sail = new THREE.Mesh(new THREE.ConeGeometry(1.8, 8.5, 4), hullMat);
      sail.scale.set(0.45, 1, 1.3);
      sail.position.y = 4.2;
      grp.add(sail);
    } else if (r < 0.42) {
      // Ain Dubai ferris wheel
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.18, 8, 28), goldMat);
      wheel.position.y = 4.5;
      grp.add(wheel);
    } else {
      // Marina skyscraper
      const hVal = 4 + Math.random() * 10;
      const wVal = 1.6 + Math.random() * 1.4;
      const b = new THREE.Mesh(new THREE.BoxGeometry(wVal, hVal, wVal), winMat);
      b.position.y = hVal / 2;
      grp.add(b);
    }
    grp.position.set(xBase, -0.3, zPos);
    scene.add(grp);
    skylineObjects.push(grp);
  }
  for (let i = 0; i < 24; i++) {
    spawnSkylinePiece(-i * 7, i % 2 === 0 ? -1 : 1);
  }

  // Obstacles (Cargo Ships, Yachts, Buoys) & Leaping Fish
  const obstacles = [];
  const fishes = [];
  const shipRedMat = new THREE.MeshStandardMaterial({ color: 0xa62639, roughness: 0.45 });
  const buoyMat = new THREE.MeshStandardMaterial({ color: 0xff4d3b, roughness: 0.35, emissive: 0x8a1a10, emissiveIntensity: 0.3 });
  const fishMat = new THREE.MeshStandardMaterial({ color: 0x76e5ff, roughness: 0.18, metalness: 0.85 });

  function spawnObstacle(zPos) {
    const laneX = (Math.random() - 0.5) * 14.5;
    const typeRoll = Math.random();
    if (typeRoll < 0.42) {
      // Cargo Ship / Luxury Yacht (tall — steer around)
      const grp = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.35, 6.2), typeRoll < 0.22 ? shipRedMat : hullMat);
      body.position.y = 0.65;
      grp.add(body);
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.25, 1.8), hullMat);
      bridge.position.set(0, 1.85, 1.4);
      grp.add(bridge);
      const cabinWin = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.35, 1.2), new THREE.MeshBasicMaterial({ color: 0xffe29a }));
      cabinWin.position.set(0, 2.0, 1.1);
      grp.add(cabinWin);
      grp.position.set(laneX, 0, zPos);
      scene.add(grp);
      obstacles.push({ mesh: grp, halfW: 1.45, halfD: 3.1, height: 2.6, jumpable: false });
    } else {
      // Channel Buoy / Floating Barrier (jumpable with SPACE!)
      const grp = new THREE.Group();
      const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.55, 1.05, 10), buoyMat);
      cone.position.y = 0.52;
      grp.add(cone);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.12, 8, 16), goldMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.15;
      grp.add(ring);
      grp.position.set(laneX, 0, zPos);
      scene.add(grp);
      obstacles.push({ mesh: grp, halfW: 0.72, halfD: 0.72, height: 1.0, jumpable: true });
    }
  }

  function spawnFish(zPos) {
    const grp = new THREE.Group();
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.15, 8), fishMat);
    body.rotation.x = Math.PI / 2;
    grp.add(body);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.4, 4), fishMat);
    tail.rotation.x = -Math.PI / 2;
    tail.position.z = 0.65;
    grp.add(tail);
    const xPos = (Math.random() - 0.5) * 15;
    grp.position.set(xPos, -0.6, zPos);
    scene.add(grp);
    fishes.push({ mesh: grp, phase: Math.random() * Math.PI * 2, arcSpeed: 2.2 + Math.random() * 1.4, xBase: xPos });
  }

  // Game State
  const keys = { left: false, right: false, up: false, down: false };
  let playing = false;
  let score = 0;
  let bestScore = Number(localStorage.getItem("sakina_404_best") || 0);
  let jumps = 0;
  let boatX = 0;
  let boatY = 0;
  let velY = 0;
  let isAirborne = false;
  let forwardSpeed = 24;
  let spawnTimer = 0;
  let fishTimer = 0;
  let lastWeatherName = "Golden Day";

  function resetWorld() {
    obstacles.forEach((o) => scene.remove(o.mesh));
    obstacles.length = 0;
    fishes.forEach((f) => scene.remove(f.mesh));
    fishes.length = 0;
    score = 0;
    jumps = 0;
    boatX = 0;
    boatY = 0;
    velY = 0;
    isAirborne = false;
    forwardSpeed = 25;
    spawnTimer = 0;
    fishTimer = 0;
    boat.position.set(0, 0, 0);
    boat.rotation.set(0, 0, 0);
    for (let z = -34; z >= -96; z -= 16) spawnObstacle(z);
    for (let z = -26; z >= -86; z -= 20) spawnFish(z);
  }

  function triggerJump() {
    if (!playing || isAirborne) return;
    velY = 9.4;
    isAirborne = true;
    jumps++;
    emitWake(boatX, 0.2, 1.4, 14, 1.1);
  }

  function startGame() {
    resetWorld();
    playing = true;
    startOverlay.classList.add("is-hidden");
    gameOverOverlay.classList.add("is-hidden");
  }

  function endGame() {
    playing = false;
    const dist = Math.floor(score);
    if (dist > bestScore) {
      bestScore = dist;
      localStorage.setItem("sakina_404_best", String(bestScore));
    }
    const rank = dist > 1800 ? "Admiral of Dubai Marina" : dist > 900 ? "Arabian Gulf Ace" : dist > 350 ? "Harbour Captain" : "Marina Navigator";
    finalScoreEl.textContent = `${dist} m`;
    finalBestEl.textContent = `${bestScore} m`;
    finalJumpsEl.textContent = String(jumps);
    finalSummaryEl.textContent = `Rank: ${rank} • Weather: ${lastWeatherName}`;
    gameOverOverlay.classList.remove("is-hidden");
  }

  // Keyboard Controls
  window.addEventListener("keydown", (e) => {
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space", " "].includes(e.key)) {
      if (playing || document.activeElement === document.body) e.preventDefault();
    }
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keys.left = true;
    if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keys.right = true;
    if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") keys.up = true;
    if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") keys.down = true;
    if (e.code === "Space" || e.key === " ") triggerJump();
  });

  window.addEventListener("keyup", (e) => {
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keys.left = false;
    if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keys.right = false;
    if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") keys.up = false;
    if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") keys.down = false;
  });

  // Touch / On-screen Button Controls
  function bindHold(btnId, keyName) {
    const el = document.getElementById(btnId);
    if (!el) return;
    const set = (v) => (ev) => { ev.preventDefault(); keys[keyName] = v; };
    el.addEventListener("pointerdown", set(true));
    el.addEventListener("pointerup", set(false));
    el.addEventListener("pointerleave", set(false));
    el.addEventListener("pointercancel", set(false));
  }
  bindHold("btnLeft", "left");
  bindHold("btnRight", "right");
  bindHold("btnUp", "up");
  bindHold("btnDown", "down");
  document.getElementById("btnJump")?.addEventListener("pointerdown", (e) => { e.preventDefault(); triggerJump(); });

  startBtn?.addEventListener("click", startGame);
  retryBtn?.addEventListener("click", startGame);
  expandBtn?.addEventListener("click", () => {
    portal.classList.toggle("is-expanded");
    setTimeout(handleResize, 360);
  });

  // Downloadable PNG Scorecard Generator
  function renderScorecardPNG() {
    const c = document.createElement("canvas");
    c.width = 1080;
    c.height = 620;
    const ctx = c.getContext("2d");

    // Deep luxury gradient
    const bg = ctx.createLinearGradient(0, 0, 1080, 620);
    bg.addColorStop(0, "#190b33");
    bg.addColorStop(0.55, "#2b1354");
    bg.addColorStop(1, "#0b1a36");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1080, 620);

    // Gold border frame
    ctx.strokeStyle = "#d9af68";
    ctx.lineWidth = 4;
    ctx.strokeRect(26, 26, 1028, 568);

    // Subtle Dubai skyline silhouette at bottom
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    const bars = [40, 110, 65, 160, 90, 290, 120, 180, 75, 140, 95, 210, 80, 130];
    bars.forEach((bh, idx) => {
      ctx.fillRect(50 + idx * 72, 594 - bh, 56, bh);
    });

    // Header brand
    ctx.fillStyle = "#f6d98e";
    ctx.font = "bold 22px Georgia, serif";
    ctx.fillText("SAKINA TRAVELS  •  DUBAI MARINA 404 CHALLENGE", 64, 86);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 58px Georgia, serif";
    ctx.fillText("SPEEDBOAT SCORECARD", 64, 158);

    // Stat boxes
    const dist = Math.floor(score);
    const stats = [
      ["DISTANCE", `${dist} m`],
      ["BEST RUN", `${bestScore} m`],
      ["WAVE JUMPS", `${jumps}`]
    ];
    stats.forEach(([label, val], idx) => {
      const bx = 64 + idx * 324;
      ctx.fillStyle = "rgba(255,255,255,0.09)";
      ctx.fillRect(bx, 215, 296, 155);
      ctx.strokeStyle = "rgba(246,217,142,0.45)";
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, 215, 296, 155);

      ctx.fillStyle = "#cbbbe8";
      ctx.font = "bold 18px sans-serif";
      ctx.fillText(label, bx + 26, 260);

      ctx.fillStyle = "#f6d98e";
      ctx.font = "bold 52px Georgia, serif";
      ctx.fillText(val, bx + 26, 330);
    });

    ctx.fillStyle = "#ffffff";
    ctx.font = "26px sans-serif";
    ctx.fillText(finalSummaryEl.textContent, 64, 442);

    ctx.fillStyle = "#dfd6f2";
    ctx.font = "20px sans-serif";
    ctx.fillText("Play at www.sakinatravel.ae/404  •  Abu Dhabi & Dubai Travel Concierge", 64, 540);
    return c;
  }

  downloadBtn?.addEventListener("click", () => {
    const c = renderScorecardPNG();
    const link = document.createElement("a");
    link.download = `sakina-dubai-speedboat-${Math.floor(score)}m.png`;
    link.href = c.toDataURL("image/png");
    link.click();
  });

  shareBtn?.addEventListener("click", async () => {
    const dist = Math.floor(score);
    const text = `I raced ${dist}m (${jumps} wave jumps) in the Sakina Travels Dubai Marina 404 Speedboat Challenge! Best: ${bestScore}m.`;
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: "Sakina Travels 404 Speedboat Score", text, url });
        return;
      } catch {
        // Fallback below
      }
    }
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      shareBtn.textContent = "✓ Copied!";
      setTimeout(() => { shareBtn.textContent = "↗ Share Score"; }, 2200);
    } catch {
      window.open(`https://wa.me/?text=${encodeURIComponent(text + " " + url)}`, "_blank", "noopener");
    }
  });

  function handleResize() {
    const next = getSize();
    w = next.w;
    h = next.h;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  window.addEventListener("resize", handleResize);

  // Weather & Day-Night Palette Interpolation
  const skyDay = new THREE.Color(0x2d6aa6);
  const skySunset = new THREE.Color(0xb84c52);
  const skyNight = new THREE.Color(0x091128);
  const skyStorm = new THREE.Color(0x1b2638);
  const tmpColor = new THREE.Color();

  const clock = new THREE.Clock();
  let elapsed = 0;

  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05);
    elapsed += dt;

    // 40-second cycle across Day -> Sunset -> Night -> Rainstorm
    const cycle = (elapsed * 0.032) % 4;
    let chop = 1.0;
    let rainAlpha = 0;

    if (cycle < 1) {
      tmpColor.lerpColors(skyDay, skySunset, cycle);
      sunLight.intensity = 2.2 - cycle * 0.5;
      starMat.opacity = 0;
      boatSpot.intensity = 0;
      lastWeatherName = cycle < 0.6 ? "Golden Day" : "Dubai Sunset";
      hudWeather.textContent = cycle < 0.6 ? "☀ Golden Day" : "🌅 Dubai Sunset";
    } else if (cycle < 2) {
      const k = cycle - 1;
      tmpColor.lerpColors(skySunset, skyNight, k);
      sunLight.intensity = 1.7 - k * 1.1;
      starMat.opacity = k * 0.9;
      boatSpot.intensity = k * 18;
      winMat.emissiveIntensity = 0.25 + k * 0.95;
      lastWeatherName = "Dubai Night";
      hudWeather.textContent = "🌙 Dubai Night";
    } else if (cycle < 3) {
      const k = cycle - 2;
      tmpColor.lerpColors(skyNight, skyStorm, k);
      chop = 1.0 + k * 0.85;
      rainAlpha = k * 0.82;
      starMat.opacity = (1 - k) * 0.6;
      boatSpot.intensity = 18;
      lastWeatherName = "Marina Rainstorm";
      hudWeather.textContent = "🌧 Rainstorm";
    } else {
      const k = cycle - 3;
      tmpColor.lerpColors(skyStorm, skyDay, k);
      chop = 1.85 - k * 0.85;
      rainAlpha = (1 - k) * 0.82;
      sunLight.intensity = 0.8 + k * 1.4;
      boatSpot.intensity = (1 - k) * 14;
      winMat.emissiveIntensity = 1.2 - k * 0.95;
      lastWeatherName = "Clearing Dawn";
      hudWeather.textContent = "🌤 Clearing Dawn";
    }

    // Subtle lightning flash during rainstorm
    if (rainAlpha > 0.45 && Math.random() < 0.008) {
      sunLight.intensity = 5.5;
      tmpColor.setHex(0x6e85b0);
    }

    scene.background.copy(tmpColor);
    fog.color.copy(tmpColor);
    rainMat.opacity = rainAlpha;

    // Animate Rain
    if (rainAlpha > 0.02) {
      for (let i = 0; i < rainCount; i++) {
        rainArr[i * 3 + 1] -= dt * 24;
        rainArr[i * 3 + 2] += dt * 10;
        if (rainArr[i * 3 + 1] < 0) {
          rainArr[i * 3 + 1] = 16 + Math.random() * 4;
          rainArr[i * 3 + 2] = 6 - Math.random() * 44;
        }
      }
      rainGeo.attributes.position.needsUpdate = true;
    }

    // Animate Ocean Waves
    for (let i = 0; i < oceanPos.count; i++) {
      const vx = oceanPos.getX(i);
      const vz = oceanPos.getZ(i);
      oceanPos.setY(i, waveHeight(vx, vz - elapsed * 8, elapsed, chop));
    }
    oceanPos.needsUpdate = true;

    // Boat Movement & Physics
    const targetSpeed = playing ? (keys.up ? 42 : keys.down ? 16 : 26) : 14;
    forwardSpeed += (targetSpeed - forwardSpeed) * 0.08;

    if (playing) {
      const steer = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      boatX = THREE.MathUtils.clamp(boatX + steer * dt * 11.5, -8.2, 8.2);
      boat.rotation.z += (-steer * 0.28 - boat.rotation.z) * 0.14;

      score += forwardSpeed * dt * 1.1;
      hudScore.textContent = `${Math.floor(score)} m`;
      hudSpeed.textContent = `${Math.round(forwardSpeed * 1.65)} KTS`;
    } else {
      boat.rotation.z *= 0.92;
    }

    const waterY = waveHeight(boatX, 0 - elapsed * 8, elapsed, chop);
    if (isAirborne) {
      velY -= 22.5 * dt;
      boatY += velY * dt;
      boat.rotation.x = THREE.MathUtils.clamp(velY * 0.04, -0.3, 0.35);
      if (boatY <= waterY) {
        boatY = waterY;
        isAirborne = false;
        velY = 0;
        emitWake(boatX, waterY + 0.15, 0.6, 18, 1.4);
      }
    } else {
      boatY = waterY;
      boat.rotation.x = Math.sin(elapsed * 3.1) * 0.04 * chop;
      if (playing || Math.random() < 0.5) emitWake(boatX, waterY + 0.08, 1.9, 2, 0.65);
    }

    boat.position.set(boatX, boatY, 0);
    boatSpot.position.set(boatX, boatY + 1.0, -0.5);
    boatSpot.target.position.set(boatX, 0, -22);
    camera.position.x += (boatX * 0.45 - camera.position.x) * 0.08;

    // Update Wake Particles
    for (let i = 0; i < wakeCount; i++) {
      const v = wakeVel[i];
      if (v.life <= 0) continue;
      wakeArr[i * 3] += v.x * dt;
      wakeArr[i * 3 + 1] += v.y * dt;
      wakeArr[i * 3 + 2] += v.z * dt;
      v.y -= 5.5 * dt;
      v.life -= dt * 1.4;
      if (v.life <= 0) wakeArr[i * 3 + 1] = -10;
    }
    wakeGeo.attributes.position.needsUpdate = true;

    // Scroll Dubai Skyline
    skylineObjects.forEach((grp) => {
      grp.position.z += forwardSpeed * dt * 0.65;
      if (grp.position.z > 14) grp.position.z -= 168;
    });

    // Update Obstacles & Collision
    if (playing) {
      spawnTimer += dt * (forwardSpeed / 24);
      if (spawnTimer > 0.72) {
        spawnTimer = 0;
        spawnObstacle(-95);
      }
      fishTimer += dt;
      if (fishTimer > 1.35) {
        fishTimer = 0;
        spawnFish(-85);
      }
    }

    for (let i = obstacles.length - 1; i >= 0; i--) {
      const o = obstacles[i];
      o.mesh.position.z += forwardSpeed * dt;
      o.mesh.position.y = waveHeight(o.mesh.position.x, o.mesh.position.z - elapsed * 8, elapsed, chop) * 0.6;

      if (playing) {
        const dx = Math.abs(boatX - o.mesh.position.x);
        const dz = Math.abs(0 - o.mesh.position.z);
        if (dx < o.halfW + 0.62 && dz < o.halfD + 1.45) {
          if (!(o.jumpable && boatY > 0.85)) {
            endGame();
          }
        }
      }
      if (o.mesh.position.z > 12) {
        scene.remove(o.mesh);
        obstacles.splice(i, 1);
      }
    }

    // Update Leaping Fish
    for (let i = fishes.length - 1; i >= 0; i--) {
      const f = fishes[i];
      f.mesh.position.z += forwardSpeed * dt * 0.85;
      const arc = Math.sin(elapsed * f.arcSpeed + f.phase);
      f.mesh.position.y = arc * 2.1 - 0.35;
      f.mesh.rotation.x = Math.cos(elapsed * f.arcSpeed + f.phase) * 0.75;
      if (f.mesh.position.z > 12) {
        scene.remove(f.mesh);
        fishes.splice(i, 1);
      }
    }

    renderer.render(scene, camera);
  });
})();
