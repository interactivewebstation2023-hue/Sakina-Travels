import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

/* =========================================================
   SAKINA TRAVELS — PREMIUM 3D DUBAI WEBGL EXPERIENCE
   - Three.js + EffectComposer (UnrealBloomPass)
   - Custom GLSL Shaders (Sky Dome, Desert Dunes, Gulf Water, MOTF)
   - InstancedMesh Skyline (1 draw call for 110 towers)
   - Scroll-driven 3D Camera Flythrough + 3D Flight Path
========================================================= */

const canvas = document.getElementById("dubai3dCanvas");
const heroSection = document.getElementById("hero");

if (canvas && heroSection) {
  initDubai3DScene(canvas, heroSection);
}

function initDubai3DScene(canvasEl, heroEl) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: canvasEl,
      antialias: false,
      powerPreference: "high-performance",
      alpha: false
    });
  } catch (err) {
    console.warn("WebGL unavailable, using 2D fallback:", err);
    return;
  }

  // Activate 3D mode (hides 2D SVG fallback)
  document.body.classList.add("webgl-active");

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const maxDpr = Math.min(window.devicePixelRatio || 1, 2);

  renderer.setPixelRatio(maxDpr);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.85;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x130826, 0.0115);

  const camera = new THREE.PerspectiveCamera(
    52,
    window.innerWidth / window.innerHeight,
    0.1,
    300
  );
  camera.position.set(0, 6.2, 42);

  // Post-processing: RenderPass -> UnrealBloomPass -> OutputPass
  const composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    0.28, // subtle luxury glow without washing out hero text
    0.42, // radius
    0.92  // high threshold so only beacons/window lights bloom
  );
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());

  // Lighting
  const ambientLight = new THREE.AmbientLight(0x522a88, 1.35);
  scene.add(ambientLight);

  const sunLight = new THREE.DirectionalLight(0xf6d98e, 2.2);
  sunLight.position.set(16, 18, -28);
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0xe84f9c, 1.4);
  rimLight.position.set(-22, 10, 12);
  scene.add(rimLight);

  // -------------------------------------------------------
  // 1. CUSTOM GLSL TWILIGHT ARABIAN SKY DOME
  // -------------------------------------------------------
  const skyUniforms = {
    uTime: { value: 0 },
    uScroll: { value: 0 },
    uNight: { value: 0 }
  };

  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: skyUniforms,
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      varying vec3 vWorldPos;
      uniform float uTime;
      uniform float uScroll;
      uniform float uNight;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);

        // Act 1: Moody Dubai Golden-Hour Sunset (high contrast for white/gold hero text)
        vec3 dayZenith = vec3(0.06, 0.09, 0.22);
        vec3 dayMid = vec3(0.28, 0.12, 0.30);
        vec3 dayHorizon = vec3(0.58, 0.26, 0.20);

        // Act 2/3: Sakina Arabian Twilight & Night
        vec3 nightZenith = vec3(0.035, 0.015, 0.08);
        vec3 nightMid = vec3(0.14, 0.055, 0.29);
        vec3 nightHorizon = vec3(0.45, 0.14, 0.38);

        vec3 topCol = mix(dayZenith, nightZenith, uNight);
        vec3 midCol = mix(dayMid, nightMid, uNight);
        vec3 horCol = mix(dayHorizon, nightHorizon, uNight);

        vec3 col = mix(horCol, midCol, smoothstep(0.45, 0.68, h));
        col = mix(col, topCol, smoothstep(0.62, 0.92, h));

        // Subtle warm Arabian sunset glow behind skyline
        vec3 sunDir = normalize(vec3(0.28, 0.18 - uScroll * 0.22, -0.95));
        float sunAmt = max(dot(dir, sunDir), 0.0);
        col += vec3(0.92, 0.62, 0.30) * pow(sunAmt, 16.0) * mix(0.35, 0.14, uNight);

        // Subtle twinkling stars fade in as night falls
        if (dir.y > 0.12) {
          vec2 starUv = floor(dir.xz / max(dir.y, 0.15) * 90.0);
          float s = hash(starUv);
          if (s > 0.992) {
            float twinkle = 0.55 + 0.45 * sin(uTime * 2.4 + s * 100.0);
            col += vec3(0.98, 0.88, 0.65) * twinkle * smoothstep(0.12, 0.5, dir.y) * uNight;
          }
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(160, 32, 24), skyMat);
  scene.add(skyDome);

  // -------------------------------------------------------
  // 2. CUSTOM GLSL ARABIAN DESERT DUNES (FOREGROUND)
  // -------------------------------------------------------
  const duneUniforms = {
    uTime: { value: 0 }
  };

  const duneMat = new THREE.ShaderMaterial({
    uniforms: duneUniforms,
    vertexShader: `
      varying vec2 vUv;
      varying float vElev;
      uniform float uTime;

      void main() {
        vUv = uv;
        vec3 pos = position;
        float wave1 = sin(pos.x * 0.14 + 0.8) * cos(pos.y * 0.12) * 2.1;
        float wave2 = sin(pos.x * 0.32 - pos.y * 0.18) * 0.85;
        float ripple = sin(pos.x * 2.2 + uTime * 0.35) * 0.05;
        float elev = wave1 + wave2 + ripple;
        pos.z += elev;
        vElev = elev;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      varying float vElev;

      void main() {
        vec3 shadowSand = vec3(0.08, 0.03, 0.16);
        vec3 midSand = vec3(0.24, 0.11, 0.32);
        vec3 goldCrest = vec3(0.82, 0.60, 0.34);

        float crest = smoothstep(0.2, 2.5, vElev);
        vec3 col = mix(shadowSand, midSand, smoothstep(-1.5, 1.2, vElev));
        col = mix(col, goldCrest, crest * 0.55);

        // Distance fade
        float fade = smoothstep(0.0, 0.25, vUv.y) * (1.0 - smoothstep(0.82, 1.0, vUv.y));
        gl_FragColor = vec4(col * (0.65 + 0.35 * fade), 1.0);
      }
    `
  });

  const dunesMesh = new THREE.Mesh(new THREE.PlaneGeometry(150, 52, 128, 64), duneMat);
  dunesMesh.rotation.x = -Math.PI / 2;
  dunesMesh.position.set(0, -2.6, 18);
  scene.add(dunesMesh);

  // -------------------------------------------------------
  // 3. CUSTOM GLSL ARABIAN GULF WATER (MIDGROUND)
  // -------------------------------------------------------
  const waterUniforms = {
    uTime: { value: 0 }
  };

  const waterMat = new THREE.ShaderMaterial({
    uniforms: waterUniforms,
    vertexShader: `
      varying vec2 vUv;
      uniform float uTime;
      void main() {
        vUv = uv;
        vec3 pos = position;
        pos.z += sin(pos.x * 0.9 + uTime * 1.3) * 0.08 + cos(pos.y * 1.1 + uTime * 1.1) * 0.08;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime;
      void main() {
        float shimmer = sin(vUv.x * 60.0 + uTime * 2.0) * sin(vUv.y * 40.0 - uTime * 1.5);
        vec3 baseWater = vec3(0.05, 0.025, 0.14);
        vec3 goldReflect = vec3(0.95, 0.78, 0.44);
        vec3 pinkReflect = vec3(0.88, 0.28, 0.58);

        float centerGlow = exp(-pow((vUv.x - 0.52) * 3.8, 2.0));
        vec3 col = baseWater;
        col += goldReflect * max(shimmer, 0.0) * centerGlow * 0.42;
        col += pinkReflect * max(-shimmer, 0.0) * 0.18;
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(180, 90, 64, 48), waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(0, -1.4, -36);
  scene.add(waterMesh);

  // -------------------------------------------------------
  // 4. DUBAI SKYLINE LANDMARKS
  // -------------------------------------------------------
  const dubaiGroup = new THREE.Group();
  scene.add(dubaiGroup);

  const towerBodyMat = new THREE.MeshStandardMaterial({
    color: 0x241046,
    roughness: 0.35,
    metalness: 0.75
  });

  const goldEmissiveMat = new THREE.MeshStandardMaterial({
    color: 0xf6d98e,
    emissive: 0xc59b5f,
    emissiveIntensity: 1.4,
    roughness: 0.2,
    metalness: 0.9
  });

  const magentaEmissiveMat = new THREE.MeshStandardMaterial({
    color: 0xe84f9c,
    emissive: 0xe84f9c,
    emissiveIntensity: 1.3
  });

  // A. BURJ KHALIFA (Hero Centerpiece, Right-Center)
  const burjGroup = new THREE.Group();
  burjGroup.position.set(11.5, -1.4, -22);

  const tiers = [
    { rTop: 2.2, rBot: 2.8, h: 6.5, y: 3.25 },
    { rTop: 1.75, rBot: 2.2, h: 6.0, y: 9.5 },
    { rTop: 1.3, rBot: 1.75, h: 5.8, y: 15.4 },
    { rTop: 0.88, rBot: 1.3, h: 5.5, y: 21.05 },
    { rTop: 0.48, rBot: 0.88, h: 5.0, y: 26.3 },
    { rTop: 0.16, rBot: 0.48, h: 4.4, y: 31.0 }
  ];

  tiers.forEach((t, idx) => {
    const geo = new THREE.CylinderGeometry(t.rTop, t.rBot, t.h, 6);
    const mesh = new THREE.Mesh(geo, towerBodyMat);
    mesh.position.y = t.y;
    burjGroup.add(mesh);

    // Glowing golden setback ring
    const ringGeo = new THREE.TorusGeometry(t.rTop + 0.04, 0.055, 8, 24);
    const ring = new THREE.Mesh(ringGeo, idx % 2 === 0 ? goldEmissiveMat : magentaEmissiveMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = t.y + t.h / 2;
    burjGroup.add(ring);
  });

  // Spire & Pulsing Beacon
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.16, 6.2, 8), goldEmissiveMat);
  spire.position.y = 36.2;
  burjGroup.add(spire);

  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 16), goldEmissiveMat);
  beacon.position.y = 39.4;
  burjGroup.add(beacon);

  dubaiGroup.add(burjGroup);

  // B. BURJ AL ARAB (Left Coast)
  const baaGroup = new THREE.Group();
  baaGroup.position.set(-14.5, -1.4, -18);

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 15.5, 10), goldEmissiveMat);
  mast.position.set(0, 7.75, 0);
  baaGroup.add(mast);

  // Sculpted 3D Sail
  const sailShape = new THREE.Shape();
  sailShape.moveTo(0, 0);
  sailShape.lineTo(2.4, 0);
  sailShape.quadraticCurveTo(5.8, 6.2, 0.2, 13.0);
  sailShape.lineTo(0, 13.0);
  sailShape.closePath();

  const sailGeo = new THREE.ExtrudeGeometry(sailShape, {
    depth: 1.2,
    bevelEnabled: true,
    bevelSize: 0.1,
    bevelThickness: 0.1
  });
  const sailMesh = new THREE.Mesh(sailGeo, towerBodyMat);
  sailMesh.position.set(0, 0.5, -0.6);
  baaGroup.add(sailMesh);

  // Helipad
  const helipad = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.18, 20), goldEmissiveMat);
  helipad.position.set(1.9, 10.6, 0);
  baaGroup.add(helipad);

  dubaiGroup.add(baaGroup);

  // C. MUSEUM OF THE FUTURE (Center-Left, Custom GLSL Calligraphy Torus)
  const motfUniforms = {
    uTime: { value: 0 }
  };

  const motfMat = new THREE.ShaderMaterial({
    uniforms: motfUniforms,
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      uniform float uTime;
      void main() {
        vec3 base = vec3(0.16, 0.08, 0.32);
        // Flowing Arabic-calligraphy-inspired golden light bands
        float band1 = smoothstep(0.92, 0.99, sin(vUv.x * 26.0 + vUv.y * 8.0 - uTime * 1.4));
        float band2 = smoothstep(0.94, 0.995, cos(vUv.x * 18.0 - vUv.y * 12.0 + uTime * 0.9));
        float fresnel = pow(1.0 - abs(vNormal.z), 2.2);

        vec3 gold = vec3(1.0, 0.85, 0.48);
        vec3 magenta = vec3(0.92, 0.32, 0.62);

        vec3 col = base + gold * (band1 + band2 * 0.7) * 1.35 + magenta * fresnel * 0.45;
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const motfGroup = new THREE.Group();
  motfGroup.position.set(-4.2, 2.2, -16);
  const motfTorus = new THREE.Mesh(new THREE.TorusGeometry(3.1, 1.05, 32, 64), motfMat);
  motfTorus.scale.set(1.0, 1.25, 0.85);
  motfTorus.rotation.z = -0.18;
  motfGroup.add(motfTorus);
  dubaiGroup.add(motfGroup);

  // D. DUBAI FRAME (Mid-Left Background)
  const frameGroup = new THREE.Group();
  frameGroup.position.set(-9.2, -1.4, -27);
  const pillarGeo = new THREE.BoxGeometry(0.65, 9.2, 0.65);
  const leftPillar = new THREE.Mesh(pillarGeo, goldEmissiveMat);
  leftPillar.position.set(-1.9, 4.6, 0);
  const rightPillar = new THREE.Mesh(pillarGeo, goldEmissiveMat);
  rightPillar.position.set(1.9, 4.6, 0);
  const topBridge = new THREE.Mesh(new THREE.BoxGeometry(4.45, 0.65, 0.65), goldEmissiveMat);
  topBridge.position.set(0, 9.2, 0);
  frameGroup.add(leftPillar, rightPillar, topBridge);
  dubaiGroup.add(frameGroup);

  // E. INSTANCED DUBAI SKYLINE TOWERS (110 Towers, 1 Draw Call)
  const TOWER_COUNT = 110;
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const instancedMat = new THREE.MeshStandardMaterial({
    color: 0x1b0b38,
    roughness: 0.45,
    metalness: 0.7
  });
  const cityInstanced = new THREE.InstancedMesh(boxGeo, instancedMat, TOWER_COUNT);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < TOWER_COUNT; i++) {
    const angle = (i / TOWER_COUNT) * Math.PI * 1.4 - Math.PI * 0.7;
    const radius = 24 + (i % 5) * 4.5 + Math.random() * 4;
    const x = Math.sin(angle) * radius * 1.35;
    const z = -Math.cos(angle) * radius - 8;
    const h = 3.5 + Math.random() * 14;
    const w = 1.0 + Math.random() * 1.4;

    dummy.position.set(x, -1.4 + h / 2, z);
    dummy.scale.set(w, h, w);
    dummy.updateMatrix();
    cityInstanced.setMatrixAt(i, dummy.matrix);
  }
  cityInstanced.instanceMatrix.needsUpdate = true;
  dubaiGroup.add(cityInstanced);

  // F. 3D SETTING ARABIAN SUN
  const sunMat = new THREE.MeshBasicMaterial({
    color: 0xffe3a3,
    transparent: true,
    opacity: 0.95
  });
  const arabianSun = new THREE.Mesh(new THREE.SphereGeometry(3.8, 32, 32), sunMat);
  arabianSun.position.set(14, 13.5, -52);
  scene.add(arabianSun);

  // G. 3D ILLUMINATED CITY WINDOW LIGHTS (1 DRAW CALL)
  const WIN_COUNT = 240;
  const winMat = new THREE.MeshBasicMaterial({
    color: 0xffd98a,
    transparent: true,
    opacity: 0
  });
  const winGeo = new THREE.PlaneGeometry(0.24, 0.36);
  const cityWindows = new THREE.InstancedMesh(winGeo, winMat, WIN_COUNT);
  for (let i = 0; i < WIN_COUNT; i++) {
    const tIdx = i % TOWER_COUNT;
    const angle = (tIdx / TOWER_COUNT) * Math.PI * 1.4 - Math.PI * 0.7;
    const radius = 24 + (tIdx % 5) * 4.5;
    const tx = Math.sin(angle) * radius * 1.35;
    const tz = -Math.cos(angle) * radius - 8;
    dummy.position.set(
      tx + ((i % 3) - 1) * 0.35,
      0.5 + ((i * 1.7) % 10.5),
      tz + 0.95
    );
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    cityWindows.setMatrixAt(i, dummy.matrix);
  }
  cityWindows.instanceMatrix.needsUpdate = true;
  dubaiGroup.add(cityWindows);

  // H. 3D ARABIAN DHOW SAILBOAT ON DUBAI CREEK
  const dhowGroup = new THREE.Group();
  const dhowHull = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.42, 0.78),
    new THREE.MeshStandardMaterial({ color: 0x0a1230, roughness: 0.6 })
  );
  const dhowMast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 2.5, 8), goldEmissiveMat);
  dhowMast.position.set(0.1, 1.35, 0);
  const dhowSail = new THREE.Mesh(
    new THREE.ConeGeometry(1.15, 2.2, 3),
    new THREE.MeshStandardMaterial({ color: 0xfff6e6, emissive: 0xe9b96e, emissiveIntensity: 0.25, roughness: 0.7 })
  );
  dhowSail.position.set(0.32, 1.3, 0);
  dhowSail.scale.set(0.9, 1, 0.14);
  dhowGroup.add(dhowHull, dhowMast, dhowSail);
  dhowGroup.position.set(-18, -1.22, -4.5);
  scene.add(dhowGroup);

  // -------------------------------------------------------
  // 5. 3D SAKINA ORBITAL FLIGHT ARC & JET
  // -------------------------------------------------------
  const flightCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-22, 4.5, 4),
    new THREE.Vector3(-7, 11.5, -6),
    new THREE.Vector3(6, 15.0, -14),
    new THREE.Vector3(24, 21.0, -22)
  ]);

  const flightGeo = new THREE.TubeGeometry(flightCurve, 80, 0.06, 8, false);
  const flightMat = new THREE.MeshBasicMaterial({
    color: 0xf6d98e,
    transparent: true,
    opacity: 0.65
  });
  const flightTube = new THREE.Mesh(flightGeo, flightMat);
  scene.add(flightTube);

  // 3D Stylized Golden Jet
  const jetGroup = new THREE.Group();
  const jetBody = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.3, 8), goldEmissiveMat);
  jetBody.rotation.x = Math.PI / 2;
  const jetWings = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.05, 0.42), goldEmissiveMat);
  jetWings.position.z = -0.1;
  jetGroup.add(jetBody, jetWings);
  scene.add(jetGroup);

  // -------------------------------------------------------
  // 6. GOLDEN DESERT STARDUST PARTICLES
  // -------------------------------------------------------
  const PARTICLE_COUNT = 850;
  const pPositions = new Float32Array(PARTICLE_COUNT * 3);
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    pPositions[i * 3] = (Math.random() - 0.5) * 90;
    pPositions[i * 3 + 1] = Math.random() * 34 - 1;
    pPositions[i * 3 + 2] = (Math.random() - 0.5) * 70 - 10;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(pPositions, 3));
  const pMat = new THREE.PointsMaterial({
    color: 0xf6d98e,
    size: 0.16,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending
  });
  const starDust = new THREE.Points(pGeo, pMat);
  scene.add(starDust);

  // -------------------------------------------------------
  // 7. INTERACTIVE POINTER PARALLAX + SCROLL FLYTHROUGH
  // -------------------------------------------------------
  let targetMouseX = 0;
  let targetMouseY = 0;
  let currentMouseX = 0;
  let currentMouseY = 0;

  window.addEventListener("pointermove", (e) => {
    if (prefersReducedMotion) return;
    targetMouseX = (e.clientX / window.innerWidth - 0.5) * 2;
    targetMouseY = (e.clientY / window.innerHeight - 0.5) * 2;
  });

  function getHeroScrollProgress() {
    const rect = heroEl.getBoundingClientRect();
    const scrollable = heroEl.offsetHeight - window.innerHeight;
    if (scrollable <= 0) return 0;
    return THREE.MathUtils.clamp(-rect.top / scrollable, 0, 1);
  }

  // Pause rendering when hero is scrolled out of view
  let isHeroVisible = true;
  const observer = new IntersectionObserver(
    (entries) => {
      isHeroVisible = entries[0].isIntersecting;
    },
    { threshold: 0.01 }
  );
  observer.observe(heroEl);

  // Resize Handler
  function handleResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    bloomPass.setSize(w, h);
  }
  window.addEventListener("resize", handleResize);

  // -------------------------------------------------------
  // 8. RENDER LOOP
  // -------------------------------------------------------
  const clock = new THREE.Clock();
  const readoutEl = document.getElementById("landmarkReadout");

  function animate() {
    requestAnimationFrame(animate);
    if (!isHeroVisible) return;

    const elapsed = clock.getElapsedTime();
    const scrollP = getHeroScrollProgress();

    // Update Shaders & Sunset-to-Night Transition
    const nightProgress = THREE.MathUtils.clamp((scrollP - 0.25) / 0.48, 0, 1);
    skyUniforms.uTime.value = elapsed;
    skyUniforms.uScroll.value = scrollP;
    skyUniforms.uNight.value = nightProgress;
    duneUniforms.uTime.value = elapsed;
    waterUniforms.uTime.value = elapsed;
    motfUniforms.uTime.value = elapsed;

    // Descend 3D Sun & turn on city tower window lights
    arabianSun.position.y = THREE.MathUtils.lerp(13.5, -6.5, scrollP);
    sunMat.opacity = THREE.MathUtils.clamp(1.0 - nightProgress * 1.15, 0, 0.95);
    winMat.opacity = THREE.MathUtils.clamp((scrollP - 0.35) / 0.35, 0, 0.92);

    // Sail 3D Arabian Dhow across Dubai Creek
    dhowGroup.position.x = -20 + ((elapsed * 1.1) % 44);
    dhowGroup.position.y = -1.22 + Math.sin(elapsed * 1.8) * 0.05;

    // Beacon pulse
    const pulse = 1.0 + Math.sin(elapsed * 3.2) * 0.35;
    beacon.scale.setScalar(pulse);

    // Gentle stardust drift
    if (!prefersReducedMotion) {
      starDust.rotation.y = elapsed * 0.018;
    }

    // Move 3D Jet along Dubai Flight Arc based on scroll
    const jetT = THREE.MathUtils.clamp(0.08 + scrollP * 0.88, 0.02, 0.98);
    const jetPos = flightCurve.getPointAt(jetT);
    const jetLook = flightCurve.getPointAt(Math.min(jetT + 0.02, 1.0));
    jetGroup.position.copy(jetPos);
    jetGroup.lookAt(jetLook);

    // Smooth pointer parallax
    currentMouseX += (targetMouseX - currentMouseX) * 0.05;
    currentMouseY += (targetMouseY - currentMouseY) * 0.05;

    // Scroll-driven 3D Camera Flythrough
    const camX = THREE.MathUtils.lerp(0, 6.5, scrollP) + currentMouseX * 1.8;
    const camY = THREE.MathUtils.lerp(6.2, 12.8, scrollP) - currentMouseY * 0.9;
    const camZ = THREE.MathUtils.lerp(42, 16.5, scrollP);

    camera.position.set(camX, camY, camZ);

    const lookX = THREE.MathUtils.lerp(0, 7.2, scrollP);
    const lookY = THREE.MathUtils.lerp(5.5, 16.0, scrollP);
    const lookZ = THREE.MathUtils.lerp(-18, -22, scrollP);
    camera.lookAt(lookX, lookY, lookZ);

    // Update Telemetry Readout
    if (readoutEl) {
      if (scrollP < 0.33) {
        readoutEl.textContent = "Burj Al Arab • Jumeirah Coast (3D)";
      } else if (scrollP < 0.66) {
        readoutEl.textContent = "Museum of the Future • Sheikh Zayed Rd";
      } else {
        readoutEl.textContent = "Burj Khalifa • 828m Downtown Dubai";
      }
    }

    composer.render();
  }

  animate();
}
