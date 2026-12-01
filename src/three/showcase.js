// Interactive 3D Studio Hardware Stage (Apple / Linear / Raycast style)
// Sculpted Space-Black MacBook Pro + Brushed Titanium Smartphone displaying real project screenshots.
// Zero scroll-hijacking (wheel zoom disabled so page scroll stays 100% native) + auto-pauses offscreen.

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export function createHeroShowcase(canvas, initialPreset, { reducedMotion = false } = {}) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const getDpr = () => Math.min(window.devicePixelRatio || 1, 1.75);

  const scene = new THREE.Scene();

  // Studio PBR environment reflections for CNC aluminum & titanium
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.85;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
  camera.position.set(0.35, 1.55, 6.35);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.enableZoom = false; // Never trap vertical page scrolling!
  controls.enablePan = false;
  controls.minPolarAngle = Math.PI * 0.28;
  controls.maxPolarAngle = Math.PI * 0.58;
  controls.minAzimuthAngle = -Math.PI * 0.35;
  controls.maxAzimuthAngle = Math.PI * 0.35;
  controls.target.set(0.32, 0.42, 0);
  controls.update();

  // ---- Studio 3-Point Lighting
  const keyLight = new THREE.DirectionalLight('#f8fafc', 2.4);
  keyLight.position.set(4, 7, 6);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight('#93c5fd', 1.2);
  fillLight.position.set(-5, 3, 4);
  scene.add(fillLight);

  const rimLight = new THREE.PointLight(initialPreset?.accent || '#3b82f6', 6.5, 14, 1.6);
  rimLight.position.set(0.6, 1.4, -2.6);
  scene.add(rimLight);

  // ---- Root Rig (floats & responds gently to pointer)
  const rig = new THREE.Group();
  scene.add(rig);

  // Studio Pedestal & Glowing Accent Halo Ring
  const pedestalGeo = new THREE.CylinderGeometry(2.75, 2.95, 0.08, 64);
  const pedestalMat = new THREE.MeshStandardMaterial({
    color: '#0e1017',
    roughness: 0.35,
    metalness: 0.7,
  });
  const pedestal = new THREE.Mesh(pedestalGeo, pedestalMat);
  pedestal.position.set(0.3, -0.78, -0.1);
  rig.add(pedestal);

  const haloRingMat = new THREE.MeshBasicMaterial({
    color: initialPreset?.accent || '#3b82f6',
    transparent: true,
    opacity: 0.65,
  });
  const haloRing = new THREE.Mesh(new THREE.TorusGeometry(2.82, 0.014, 12, 96), haloRingMat);
  haloRing.rotation.x = Math.PI / 2;
  haloRing.position.set(0.3, -0.74, -0.1);
  rig.add(haloRing);

  // Subtle background studio gyroscope ring
  const bgArcMat = new THREE.MeshStandardMaterial({
    color: '#272a36',
    metalness: 0.9,
    roughness: 0.2,
  });
  const bgArc = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.016, 12, 96), bgArcMat);
  bgArc.position.set(0.25, 0.65, -1.35);
  bgArc.rotation.set(0.22, -0.18, 0.1);
  rig.add(bgArc);

  // ---- Texture Loader Cache (Crisp sRGB UI Textures)
  const texLoader = new THREE.TextureLoader();
  const texCache = new Map();
  const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);

  function loadScreenTexture(url, aspectTarget) {
    if (texCache.has(url)) return texCache.get(url);
    const tex = texLoader.load(url, (loaded) => {
      // Cover-fit UV crop so screenshots never look stretched
      const img = loaded.image;
      if (img && img.width && img.height && aspectTarget) {
        const imgAspect = img.width / img.height;
        if (imgAspect > aspectTarget) {
          const scale = aspectTarget / imgAspect;
          loaded.repeat.set(scale, 1);
          loaded.offset.set((1 - scale) * 0.5, 0);
        } else {
          const scale = imgAspect / aspectTarget;
          loaded.repeat.set(1, scale);
          loaded.offset.set(0, 1 - scale); // Anchor top of web/mobile UI!
        }
      }
    });
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    texCache.set(url, tex);
    return tex;
  }

  // =========================================================================
  // 1. SPACE-BLACK MACBOOK PRO 16"
  // =========================================================================
  const laptop = new THREE.Group();
  laptop.position.set(-0.38, -0.68, -0.05);
  laptop.rotation.y = 0.22;
  rig.add(laptop);

  const aluminumMat = new THREE.MeshStandardMaterial({
    color: '#1f222b',
    metalness: 0.85,
    roughness: 0.24,
  });
  const darkWellMat = new THREE.MeshStandardMaterial({
    color: '#0b0d12',
    metalness: 0.3,
    roughness: 0.72,
  });
  const bezelMat = new THREE.MeshStandardMaterial({
    color: '#050608',
    metalness: 0.15,
    roughness: 0.08,
  });

  // Base chassis
  const baseW = 3.05;
  const baseD = 2.05;
  const baseH = 0.095;
  const baseMesh = new THREE.Mesh(new RoundedBoxGeometry(baseW, baseH, baseD, 4, 0.032), aluminumMat);
  laptop.add(baseMesh);

  // Recessed keyboard well
  const wellMesh = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.015, 1.08), darkWellMat);
  wellMesh.position.set(0, baseH * 0.5 + 0.002, -0.24);
  laptop.add(wellMesh);

  // Instanced 60-key chiclet keyboard matrix
  const cols = 12;
  const rows = 5;
  const keyGeo = new RoundedBoxGeometry(0.185, 0.018, 0.165, 2, 0.015);
  const keyMat = new THREE.MeshStandardMaterial({
    color: '#12151e',
    roughness: 0.55,
    metalness: 0.2,
    emissive: '#38bdf8',
    emissiveIntensity: 0.06,
  });
  const keysInst = new THREE.InstancedMesh(keyGeo, keyMat, cols * rows);
  const dummy = new THREE.Object3D();
  let ki = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      dummy.position.set(
        (c - (cols - 1) * 0.5) * 0.212,
        baseH * 0.5 + 0.012,
        -0.64 + r * 0.202,
      );
      dummy.updateMatrix();
      keysInst.setMatrixAt(ki++, dummy.matrix);
    }
  }
  laptop.add(keysInst);

  // Force-Touch glass trackpad
  const trackpadMat = new THREE.MeshStandardMaterial({
    color: '#181b23',
    metalness: 0.5,
    roughness: 0.18,
  });
  const trackpad = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.62), trackpadMat);
  trackpad.rotation.x = -Math.PI / 2;
  trackpad.position.set(0, baseH * 0.5 + 0.004, 0.62);
  laptop.add(trackpad);

  // Front lip thumb notch
  const lipNotch = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.04), darkWellMat);
  lipNotch.position.set(0, 0.02, baseD * 0.5 - 0.01);
  laptop.add(lipNotch);

  // Hinged Display Lid
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, baseH * 0.5, -baseD * 0.5 + 0.05);
  lidPivot.rotation.x = -0.26; // Open ~105 degrees
  laptop.add(lidPivot);

  const lidH = 1.96;
  const lidShell = new THREE.Mesh(new RoundedBoxGeometry(baseW, lidH, 0.055, 4, 0.024), aluminumMat);
  lidShell.position.set(0, lidH * 0.5, -0.02);
  lidPivot.add(lidShell);

  const lidBezel = new THREE.Mesh(new THREE.PlaneGeometry(baseW - 0.06, lidH - 0.06), bezelMat);
  lidBezel.position.set(0, lidH * 0.5, 0.009);
  lidPivot.add(lidBezel);

  const screenW = 2.84;
  const screenH = 1.76;
  const laptopScreenMat = new THREE.MeshBasicMaterial({
    map: loadScreenTexture(initialPreset.laptopImg, screenW / screenH),
    toneMapped: false,
  });
  const laptopScreen = new THREE.Mesh(new THREE.PlaneGeometry(screenW, screenH), laptopScreenMat);
  laptopScreen.position.set(0, lidH * 0.5 + 0.02, 0.012);
  lidPivot.add(laptopScreen);

  // Camera notch on top bezel
  const camNotch = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.055), bezelMat);
  camNotch.position.set(0, lidH - 0.09, 0.015);
  lidPivot.add(camNotch);

  // =========================================================================
  // 2. BRUSHED TITANIUM SMARTPHONE (FLUTTER / KOTLIN SHOWCASE)
  // =========================================================================
  const phone = new THREE.Group();
  phone.position.set(1.88, 0.34, 0.78);
  phone.rotation.set(-0.08, -0.38, -0.04);
  rig.add(phone);

  const titaniumMat = new THREE.MeshStandardMaterial({
    color: '#383d4b',
    metalness: 0.88,
    roughness: 0.22,
  });

  const phoneW = 0.92;
  const phoneH = 1.88;
  const phoneD = 0.085;
  const phoneBody = new THREE.Mesh(new RoundedBoxGeometry(phoneW, phoneH, phoneD, 5, 0.09), titaniumMat);
  phone.add(phoneBody);

  const phoneBezel = new THREE.Mesh(new THREE.PlaneGeometry(phoneW - 0.05, phoneH - 0.05), bezelMat);
  phoneBezel.position.z = phoneD * 0.5 + 0.001;
  phone.add(phoneBezel);

  const pScreenW = 0.82;
  const pScreenH = 1.76;
  const phoneScreenMat = new THREE.MeshBasicMaterial({
    map: loadScreenTexture(initialPreset.phoneImg, pScreenW / pScreenH),
    toneMapped: false,
  });
  const phoneScreen = new THREE.Mesh(new THREE.PlaneGeometry(pScreenW, pScreenH), phoneScreenMat);
  phoneScreen.position.z = phoneD * 0.5 + 0.003;
  phone.add(phoneScreen);

  // Dynamic Island pill
  const island = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.05), bezelMat);
  island.position.set(0, pScreenH * 0.5 - 0.075, phoneD * 0.5 + 0.005);
  phone.add(island);

  // Side Titanium Power Button
  const sideBtn = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.22, 0.03), titaniumMat);
  sideBtn.position.set(phoneW * 0.5 + 0.008, 0.24, 0);
  phone.add(sideBtn);

  // =========================================================================
  // 3. FLOATING METALLIC STUDIO ACCENTS & DUST
  // =========================================================================
  const accentMat = new THREE.MeshStandardMaterial({
    color: initialPreset?.accent || '#3b82f6',
    metalness: 0.75,
    roughness: 0.18,
    emissive: initialPreset?.accent || '#3b82f6',
    emissiveIntensity: 0.25,
  });

  const gemA = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), accentMat);
  gemA.position.set(-2.15, 1.35, -0.6);
  rig.add(gemA);

  const gemB = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 14, 36), accentMat);
  gemB.position.set(2.35, 1.52, -0.5);
  rig.add(gemB);

  // Subtle ambient studio particles
  const pCount = 70;
  const pPos = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount; i++) {
    pPos[i * 3] = (Math.random() - 0.5) * 7.5;
    pPos[i * 3 + 1] = Math.random() * 3.6 - 0.8;
    pPos[i * 3 + 2] = (Math.random() - 0.5) * 4.5 - 0.5;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const dustMat = new THREE.PointsMaterial({
    color: '#93c5fd',
    size: 0.032,
    transparent: true,
    opacity: 0.55,
  });
  const dust = new THREE.Points(dustGeo, dustMat);
  scene.add(dust);

  // ---- Pointer Tilt + Spring Impulse on Preset Switch
  let ptrX = 0;
  let ptrY = 0;
  let pulseKick = 0;

  window.addEventListener(
    'pointermove',
    (e) => {
      ptrX = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      ptrY = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
    },
    { passive: true },
  );

  function resize() {
    const rect = canvas.parentElement?.getBoundingClientRect();
    const w = Math.max(Math.floor(rect?.width || 600), 280);
    const h = Math.max(Math.floor(rect?.height || 460), 260);
    renderer.setPixelRatio(getDpr());
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Slightly widen FOV on narrow mobile containers so both Laptop + Phone fit cleanly
    camera.fov = w < 500 ? 42 : 34;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  // Pause rendering automatically when Hero stage scrolls out of viewport
  let visible = true;
  const io = new IntersectionObserver(
    (entries) => {
      visible = entries[0]?.isIntersecting ?? true;
    },
    { threshold: 0.02 },
  );
  io.observe(canvas);

  let targetAccent = new THREE.Color(initialPreset?.accent || '#3b82f6');
  let frames = 0;

  function setPreset(preset) {
    if (!preset) return;
    laptopScreenMat.map = loadScreenTexture(preset.laptopImg, screenW / screenH);
    laptopScreenMat.needsUpdate = true;
    phoneScreenMat.map = loadScreenTexture(preset.phoneImg, pScreenW / pScreenH);
    phoneScreenMat.needsUpdate = true;
    targetAccent.set(preset.accent || '#3b82f6');
    pulseKick = 0.09;
  }

  let last = performance.now() / 1000;
  function tick() {
    requestAnimationFrame(tick);
    if (document.hidden || !visible) return;

    const now = performance.now() / 1000;
    const dt = Math.min(now - last, 0.1);
    last = now;

    pulseKick = THREE.MathUtils.lerp(pulseKick, 0, 1 - Math.exp(-6 * dt));
    rimLight.color.lerp(targetAccent, 0.08);
    haloRingMat.color.lerp(targetAccent, 0.08);
    accentMat.color.lerp(targetAccent, 0.08);
    accentMat.emissive.lerp(targetAccent, 0.08);

    if (!reducedMotion) {
      const targetRotY = ptrX * 0.14;
      const targetRotX = ptrY * 0.06 - pulseKick;
      rig.rotation.y = THREE.MathUtils.lerp(rig.rotation.y, targetRotY, 0.06);
      rig.rotation.x = THREE.MathUtils.lerp(rig.rotation.x, targetRotX, 0.06);

      laptop.position.y = -0.68 + Math.sin(now * 1.3) * 0.035;
      phone.position.y = 0.34 + Math.sin(now * 1.7 + 1.1) * 0.055;
      phone.rotation.y = -0.38 + Math.sin(now * 0.9) * 0.05 + pulseKick * 1.4;

      gemA.rotation.x = now * 0.7;
      gemA.rotation.y = now * 0.9;
      gemB.rotation.x = -now * 0.6;
      gemB.rotation.z = now * 0.8;
      bgArc.rotation.z = 0.1 + Math.sin(now * 0.5) * 0.06;
    }

    controls.update();
    renderer.render(scene, camera);

    if (++frames === 2) {
      window.__ready = true;
    }
  }
  requestAnimationFrame(tick);

  return { setPreset, resize, renderer, scene, camera };
}
