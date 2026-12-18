/* =========================================================
   SAKINA TRAVELS — CONTACT PAGE 3D INTERACTIVE GLOBE (THREE.JS)
   - Uses clock.getDelta() + setAnimationLoop (60fps frame-rate independent)
   - DPR capped at 2, IntersectionObserver offscreen pause
   - 3D Sakina Globe + Golden Flight Arcs from UAE Hub
========================================================= */
import * as THREE from "three";

(function initContactGlobe3D() {
  const canvas = document.getElementById("contact3dCanvas");
  const container = document.getElementById("contact3dStage");
  if (!canvas || !container) return;

  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance"
    });
  } catch {
    return;
  }

  const getSize = () => ({
    w: container.clientWidth || window.innerWidth,
    h: container.clientHeight || 520
  });

  let { w, h } = getSize();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h, false);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 100);
  camera.position.set(0, 0.2, 7.6);

  // Soft daylight-balanced studio lighting for light luxury theme
  scene.add(new THREE.AmbientLight(0xffffff, 1.15));
  const keyLight = new THREE.DirectionalLight(0xf6d98e, 1.65);
  keyLight.position.set(5, 6, 5);
  scene.add(keyLight);

  const rimLight = new THREE.PointLight(0xd14d9b, 5, 18);
  rimLight.position.set(-4, -2, 3);
  scene.add(rimLight);

  const globeGroup = new THREE.Group();
  globeGroup.position.set(2.3, 0.55, -0.5);
  scene.add(globeGroup);

  const GLOBE_R = 1.05;

  // 1. Soft Translucent Pearl-Lavender Globe (keeps all dark headings 100% readable)
  const sphereGeo = new THREE.SphereGeometry(GLOBE_R, 48, 36);
  const sphereMat = new THREE.MeshStandardMaterial({
    color: 0xd9c7f2,
    emissive: 0x5a2d9c,
    emissiveIntensity: 0.18,
    roughness: 0.35,
    metalness: 0.2,
    transparent: true,
    opacity: 0.42
  });
  globeGroup.add(new THREE.Mesh(sphereGeo, sphereMat));

  // 2. Golden Meridian Wireframe Overlay
  const wireMat = new THREE.MeshBasicMaterial({
    color: 0xc59b5f,
    wireframe: true,
    transparent: true,
    opacity: 0.52
  });
  globeGroup.add(new THREE.Mesh(new THREE.SphereGeometry(GLOBE_R + 0.02, 22, 16), wireMat));

  // 3. Equatorial Gold Orbital Ring
  const orbitRing = new THREE.Mesh(
    new THREE.TorusGeometry(GLOBE_R + 0.36, 0.012, 12, 96),
    new THREE.MeshBasicMaterial({ color: 0xc59b5f, transparent: true, opacity: 0.65 })
  );
  orbitRing.rotation.x = Math.PI * 0.42;
  orbitRing.rotation.y = -0.25;
  globeGroup.add(orbitRing);

  // Helper: lat/lon -> 3D Vector3 on sphere
  function latLonToVec3(lat, lon, radius = GLOBE_R + 0.03) {
    const phi = (90 - lat) * (Math.PI / 180);
    const theta = (lon + 180) * (Math.PI / 180);
    return new THREE.Vector3(
      -radius * Math.sin(phi) * Math.cos(theta),
      radius * Math.cos(phi),
      radius * Math.sin(phi) * Math.sin(theta)
    );
  }

  // UAE Hub (Dubai / Abu Dhabi: 24.45° N, 54.37° E)
  const uaePos = latLonToVec3(24.45, 54.37, GLOBE_R + 0.04);
  const uaeBeacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xd14d9b })
  );
  uaeBeacon.position.copy(uaePos);
  globeGroup.add(uaeBeacon);

  // Global Destinations connected from UAE
  const hubs = [
    { lat: 51.5, lon: -0.12 },  // London
    { lat: 35.67, lon: 139.65 }, // Tokyo
    { lat: 13.75, lon: 100.5 },  // Bangkok
    { lat: 41.71, lon: 44.82 },  // Tbilisi
    { lat: 40.40, lon: 49.86 },  // Baku
    { lat: 40.71, lon: -74.0 }   // New York
  ];

  const arcMat = new THREE.MeshBasicMaterial({ color: 0xd14d9b, transparent: true, opacity: 0.8 });
  const nodeGeo = new THREE.SphereGeometry(0.048, 12, 12);
  const nodeMat = new THREE.MeshBasicMaterial({ color: 0xffe39e });

  hubs.forEach((hPos) => {
    const dest = latLonToVec3(hPos.lat, hPos.lon, GLOBE_R + 0.04);
    const node = new THREE.Mesh(nodeGeo, nodeMat);
    node.position.copy(dest);
    globeGroup.add(node);

    const mid = uaePos.clone().add(dest).multiplyScalar(0.5).normalize().multiplyScalar(GLOBE_R + 0.42);
    const curve = new THREE.QuadraticBezierCurve3(uaePos, mid, dest);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 36, 0.011, 6, false), arcMat);
    globeGroup.add(tube);
  });

  // 4. Stardust Particles
  const COUNT = 320;
  const posArr = new Float32Array(COUNT * 3);
  for (let i = 0; i < COUNT; i++) {
    posArr[i * 3] = (Math.random() - 0.5) * 14;
    posArr[i * 3 + 1] = (Math.random() - 0.5) * 10;
    posArr[i * 3 + 2] = (Math.random() - 0.5) * 8 - 2;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(posArr, 3));
  const stars = new THREE.Points(
    pGeo,
    new THREE.PointsMaterial({ color: 0xf6d98e, size: 0.04, transparent: true, opacity: 0.65 })
  );
  scene.add(stars);

  // Initial orientation facing UAE/Europe/Asia
  globeGroup.rotation.y = -2.2;
  globeGroup.rotation.x = 0.22;

  // Pointer interaction
  const pointer = { tx: 0, ty: 0, x: 0, y: 0 };
  container.addEventListener(
    "pointermove",
    (e) => {
      if (reducedMotion) return;
      const rect = container.getBoundingClientRect();
      pointer.tx = ((e.clientX - rect.left) / rect.width - 0.5) * 0.8;
      pointer.ty = ((e.clientY - rect.top) / rect.height - 0.5) * 0.5;
    },
    { passive: true }
  );

  // Pause when offscreen
  let isVisible = true;
  const obs = new IntersectionObserver((entries) => {
    isVisible = entries[0].isIntersecting;
  }, { threshold: 0.02 });
  obs.observe(container);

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
    if (!isVisible) return;
    elapsed += dt;

    pointer.x += (pointer.tx - pointer.x) * 0.06;
    pointer.y += (pointer.ty - pointer.y) * 0.06;

    if (!reducedMotion) {
      globeGroup.rotation.y += dt * 0.16;
      globeGroup.rotation.x = 0.22 + pointer.y * 0.35;
      orbitRing.rotation.z = elapsed * 0.12;
      stars.rotation.y = elapsed * 0.02;
    }

    const pulse = 1 + Math.sin(elapsed * 3.5) * 0.28;
    uaeBeacon.scale.setScalar(pulse);

    renderer.render(scene, camera);
  });
})();
