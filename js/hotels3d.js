/* =========================================================
   SAKINA TRAVELS — HOTELS & GUIDES 3D ARCHITECTURAL SKYLINE
   - Three.js 3D glass & gold skyline prisms for Dubai, Abu Dhabi & London
   - clock.getDelta() + setAnimationLoop, dpr <= 2, offscreen pause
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

  const getSize = () => ({ w: stage.clientWidth || window.innerWidth, h: stage.clientHeight || 360 });
  let { w, h } = getSize();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h, false);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
  camera.position.set(0, 1.4, 8.2);

  scene.add(new THREE.AmbientLight(0xdcc8ff, 0.9));
  const goldLight = new THREE.DirectionalLight(0xf6d98e, 1.8);
  goldLight.position.set(5, 7, 5);
  scene.add(goldLight);

  const magentaLight = new THREE.PointLight(0xd14d9b, 6, 22);
  magentaLight.position.set(-5, 2, 4);
  scene.add(magentaLight);

  const skylineGroup = new THREE.Group();
  skylineGroup.position.y = -1.2;
  scene.add(skylineGroup);

  const towerMat = new THREE.MeshStandardMaterial({
    color: 0x3b1b70,
    roughness: 0.25,
    metalness: 0.65,
    transparent: true,
    opacity: 0.72
  });
  const wireMat = new THREE.MeshBasicMaterial({
    color: 0xc59b5f,
    wireframe: true,
    transparent: true,
    opacity: 0.24
  });

  const towers = [];
  const specs = [
    [-4.8, 1.6, 0.55], [-3.8, 2.3, 0.6], [-2.8, 1.8, 0.5], [-1.7, 2.9, 0.65],
    [-0.6, 3.6, 0.55], [0.5, 2.6, 0.6], [1.6, 3.2, 0.58], [2.7, 2.1, 0.52],
    [3.8, 2.7, 0.6], [4.9, 1.7, 0.5]
  ];

  specs.forEach(([x, height, width], i) => {
    const geo = new THREE.BoxGeometry(width, height, width);
    const mesh = new THREE.Mesh(geo, towerMat);
    mesh.position.set(x, height / 2, (i % 3) * -0.8);
    const edge = new THREE.Mesh(geo, wireMat);
    mesh.add(edge);
    skylineGroup.add(mesh);
    towers.push({ mesh, baseY: height / 2, phase: i * 0.65 });
  });

  // Floating gold particles
  const pCount = 180;
  const pArr = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount; i++) {
    pArr[i * 3] = (Math.random() - 0.5) * 14;
    pArr[i * 3 + 1] = Math.random() * 5;
    pArr[i * 3 + 2] = (Math.random() - 0.5) * 6;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(pArr, 3));
  const dust = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0xf6d98e, size: 0.045, transparent: true, opacity: 0.65 }));
  scene.add(dust);

  const pointer = { tx: 0, ty: 0, x: 0, y: 0 };
  stage.addEventListener("pointermove", (e) => {
    if (reducedMotion) return;
    const rect = stage.getBoundingClientRect();
    pointer.tx = ((e.clientX - rect.left) / rect.width - 0.5) * 0.6;
    pointer.ty = ((e.clientY - rect.top) / rect.height - 0.5) * 0.3;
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

    pointer.x += (pointer.tx - pointer.x) * 0.06;
    pointer.y += (pointer.ty - pointer.y) * 0.06;

    if (!reducedMotion) {
      skylineGroup.rotation.y = pointer.x * 0.35 + Math.sin(elapsed * 0.25) * 0.06;
      camera.position.y = 1.4 - pointer.y * 0.4;
      towers.forEach((t) => {
        t.mesh.position.y = t.baseY + Math.sin(elapsed * 1.1 + t.phase) * 0.06;
      });
      dust.rotation.y = elapsed * 0.03;
    }
    renderer.render(scene, camera);
  });
})();
