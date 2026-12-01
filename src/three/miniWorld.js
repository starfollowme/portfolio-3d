// Bruno Simon-inspired Drivable 3D Mini-World Playground for Muhammad Irham Bachtiar (@starfollowme)
// Warm desert-clay / golden-hour diorama · Custom 60 FPS arcade car physics · Rigid-body prop smashing
// Zero external physics WASM · Real project screenshot 3D billboards · Dynamic car-centered 2048 shadows

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { canvasTex, rng } from './kit.js';

const WORLD_LIMIT = 43.5;

export const ZONE_WARPS = {
  spawn: { x: 0.4, z: 3.6, heading: 0.22, label: { id: 'Spawn Plaza', en: 'Spawn Plaza' } },
  projects: { x: 0.4, z: -8.6, heading: 0.0, label: { id: 'Galeri Proyek', en: 'Projects Gallery' } },
  skills: { x: 21.4, z: 2.0, heading: -Math.PI * 0.45, label: { id: 'Taman Keahlian', en: 'Skills Park' } },
  about: { x: -19.2, z: 2.5, heading: Math.PI * 0.45, label: { id: 'Hub Tentang & SMKN 11', en: 'About & Studio Hub' } },
  archive: { x: -7.6, z: 22.6, heading: 0.0, label: { id: 'Garasi 22 Repo', en: '22-Repo Garage' } },
  contact: { x: 7.6, z: 22.4, heading: 0.0, label: { id: 'Kotak Pos & Kontak', en: 'Contact Postbox' } },
};

// =========================================================================
// PROCEDURAL 3D GEOMETRIC BLOCK LETTERS ("IRHAM")
// =========================================================================
function createBlockLetterShape(char) {
  const s = new THREE.Shape();
  if (char === 'I') {
    s.moveTo(0, 0);
    s.lineTo(0.68, 0);
    s.lineTo(0.68, 2.28);
    s.lineTo(0, 2.28);
    s.closePath();
    return { shape: s, width: 0.68 };
  }
  if (char === 'R') {
    s.moveTo(0, 0);
    s.lineTo(0.58, 0);
    s.lineTo(0.58, 0.88);
    s.lineTo(0.86, 0.88);
    s.lineTo(1.26, 0);
    s.lineTo(1.9, 0);
    s.lineTo(1.42, 0.98);
    s.lineTo(1.7, 1.2);
    s.lineTo(1.78, 1.62);
    s.lineTo(1.56, 2.1);
    s.lineTo(1.08, 2.28);
    s.lineTo(0, 2.28);
    s.closePath();

    const hole = new THREE.Path();
    hole.moveTo(0.58, 1.32);
    hole.lineTo(0.58, 1.78);
    hole.lineTo(1.02, 1.78);
    hole.lineTo(1.18, 1.66);
    hole.lineTo(1.18, 1.44);
    hole.lineTo(1.02, 1.32);
    hole.closePath();
    s.holes.push(hole);
    return { shape: s, width: 1.9 };
  }
  if (char === 'H') {
    s.moveTo(0, 0);
    s.lineTo(0.58, 0);
    s.lineTo(0.58, 0.88);
    s.lineTo(1.26, 0.88);
    s.lineTo(1.26, 0);
    s.lineTo(1.84, 0);
    s.lineTo(1.84, 2.28);
    s.lineTo(1.26, 2.28);
    s.lineTo(1.26, 1.42);
    s.lineTo(0.58, 1.42);
    s.lineTo(0.58, 2.28);
    s.lineTo(0, 2.28);
    s.closePath();
    return { shape: s, width: 1.84 };
  }
  if (char === 'A') {
    s.moveTo(0, 0);
    s.lineTo(0.6, 0);
    s.lineTo(0.76, 0.52);
    s.lineTo(1.38, 0.52);
    s.lineTo(1.54, 0);
    s.lineTo(2.14, 0);
    s.lineTo(1.38, 2.28);
    s.lineTo(0.76, 2.28);
    s.closePath();

    const hole = new THREE.Path();
    hole.moveTo(0.9, 0.98);
    hole.lineTo(1.07, 1.62);
    hole.lineTo(1.24, 0.98);
    hole.closePath();
    s.holes.push(hole);
    return { shape: s, width: 2.14 };
  }
  // 'M'
  s.moveTo(0, 0);
  s.lineTo(0.56, 0);
  s.lineTo(0.56, 1.32);
  s.lineTo(1.06, 0.52);
  s.lineTo(1.26, 0.52);
  s.lineTo(1.76, 1.32);
  s.lineTo(1.76, 0);
  s.lineTo(2.32, 0);
  s.lineTo(2.32, 2.28);
  s.lineTo(1.76, 2.28);
  s.lineTo(1.16, 1.32);
  s.lineTo(0.56, 2.28);
  s.lineTo(0, 2.28);
  s.closePath();
  return { shape: s, width: 2.32 };
}

// =========================================================================
// HELPER TEXTURES (GROUND, BRICKS, SIGNS, NAMEPLATES)
// =========================================================================
function createClayGroundTexture() {
  return canvasTex(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#f1bf94';
      ctx.fillRect(0, 0, w, h);

      const rand = rng(42);
      // Soft terracotta grain speckles
      for (let i = 0; i < 4200; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const r = 0.8 + rand() * 2.2;
        ctx.fillStyle = rand() > 0.5 ? 'rgba(255, 244, 228, 0.14)' : 'rgba(186, 108, 62, 0.11)';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      // Subtle architectural tile seams
      ctx.strokeStyle = 'rgba(176, 102, 58, 0.065)';
      ctx.lineWidth = 2;
      for (let p = 0; p < w; p += 128) {
        ctx.beginPath();
        ctx.moveTo(p, 0);
        ctx.lineTo(p, h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, p);
        ctx.lineTo(w, p);
        ctx.stroke();
      }
    },
    { repeat: [26, 26], aniso: 8 },
  );
}

function createRoadStripTexture(labelText = '', arrowDir = 'up') {
  return canvasTex(
    512,
    1024,
    (ctx, w, h) => {
      ctx.fillStyle = '#f8dbb9';
      ctx.fillRect(0, 0, w, h);

      // Warm terracotta border curbing
      ctx.fillStyle = '#df9a6d';
      ctx.fillRect(0, 0, 24, h);
      ctx.fillRect(w - 24, 0, 24, h);

      // Crisp cream lane dashes
      ctx.fillStyle = 'rgba(255, 250, 242, 0.85)';
      for (let y = 36; y < h - 36; y += 116) {
        ctx.fillRect(w / 2 - 8, y, 16, 62);
      }

      if (labelText) {
        ctx.save();
        ctx.translate(w / 2, h * 0.5);
        if (arrowDir === 'down') ctx.rotate(Math.PI);
        ctx.fillStyle = '#b45c34';
        ctx.font = '800 42px "Space Grotesk", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(labelText, 0, 0);
        ctx.restore();
      }
    },
    { aniso: 8 },
  );
}

function createPlazaDecalTexture() {
  return canvasTex(
    1024,
    1024,
    (ctx, w, h) => {
      const cx = w / 2;
      const cy = h / 2;
      ctx.clearRect(0, 0, w, h);

      // Soft warm cream-sand roundabout disk
      ctx.fillStyle = '#f8dbb9';
      ctx.beginPath();
      ctx.arc(cx, cy, 480, 0, Math.PI * 2);
      ctx.fill();

      // Double terracotta accent rings
      ctx.strokeStyle = '#dc8e5e';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(cx, cy, 462, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 248, 238, 0.72)';
      ctx.lineWidth = 6;
      ctx.setLineDash([28, 22]);
      ctx.beginPath();
      ctx.arc(cx, cy, 412, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Ground banner directly below the 3D IRHAM letters
      ctx.fillStyle = '#2563eb';
      const bx = cx - 260;
      const by = cy - 42;
      ctx.beginPath();
      ctx.roundRect(bx, by, 520, 56, 28);
      ctx.fill();

      ctx.fillStyle = '#fffaf4';
      ctx.font = '700 24px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('@STARFOLLOWME · FULL-STACK & MOBILE', cx, by + 29);

      // Signature Bruno Simon painted floor keycap hint
      const drawKey = (x, y, kw, label) => {
        ctx.fillStyle = 'rgba(139, 68, 36, 0.14)';
        ctx.beginPath();
        ctx.roundRect(x - kw / 2, y - 24, kw, 48, 12);
        ctx.fill();
        ctx.strokeStyle = 'rgba(139, 68, 36, 0.42)';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = '#7c361a';
        ctx.font = '700 22px "Space Grotesk", system-ui, sans-serif';
        ctx.fillText(label, x, y + 1);
      };

      const ky = cy + 286;
      drawKey(cx - 110, ky - 56, 52, 'W');
      drawKey(cx - 168, ky, 52, 'A');
      drawKey(cx - 110, ky, 52, 'S');
      drawKey(cx - 52, ky, 52, 'D');
      drawKey(cx + 96, ky - 26, 136, 'SHIFT');
      ctx.fillStyle = '#8b4324';
      ctx.font = '700 18px "JetBrains Mono", monospace';
      ctx.fillText('TURBO BOOST', cx + 96, ky + 22);
      ctx.fillText('DRIVE & SMASH BLOCKS →', cx, ky + 76);
    },
    { aniso: 8 },
  );
}

function createBrickLabelTexture(label, bgHex, fgHex) {
  return canvasTex(
    256,
    160,
    (ctx, w, h) => {
      ctx.fillStyle = bgHex;
      ctx.fillRect(0, 0, w, h);

      // Crisp inset clay rim
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 8;
      ctx.strokeRect(10, 10, w - 20, h - 20);

      // Top highlight gloss bar
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(14, 14, w - 28, 22);

      ctx.fillStyle = fgHex;
      const fontSize = label.length > 6 ? 34 : label.length > 4 ? 42 : 52;
      ctx.font = `800 ${fontSize}px "Space Grotesk", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, w / 2, h / 2 + 4);
    },
    { aniso: 4 },
  );
}

function createBillboardNameplateTexture(repoName, badge, stack) {
  return canvasTex(
    768,
    160,
    (ctx, w, h) => {
      ctx.fillStyle = '#18181b';
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#38bdf8';
      ctx.font = '700 22px "JetBrains Mono", monospace';
      ctx.textBaseline = 'middle';
      ctx.fillText(badge.toUpperCase(), 28, 42);

      ctx.fillStyle = '#fffaf4';
      ctx.font = '800 40px "Space Grotesk", system-ui, sans-serif';
      ctx.fillText(repoName, 28, 96);

      ctx.fillStyle = '#a1a1aa';
      ctx.font = '600 22px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(stack.slice(0, 3).join(' · '), w - 28, 98);
    },
    { aniso: 4 },
  );
}

function createSignPlankTexture(text, bgColor, textColor = '#fffaf4') {
  return canvasTex(
    512,
    128,
    (ctx, w, h) => {
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 6;
      ctx.strokeRect(8, 8, w - 16, h - 16);
      ctx.fillStyle = textColor;
      ctx.font = '800 44px "Space Grotesk", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, w / 2, h / 2 + 2);
    },
    { aniso: 4 },
  );
}

function createPadTexture(title, sub, accent) {
  return canvasTex(
    512,
    256,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(24, 24, 27, 0.72)';
      ctx.beginPath();
      ctx.roundRect(14, 14, w - 28, h - 28, 30);
      ctx.fill();

      ctx.strokeStyle = accent;
      ctx.lineWidth = 10;
      ctx.stroke();

      ctx.fillStyle = accent;
      ctx.font = '700 28px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sub.toUpperCase(), w / 2, 88);

      ctx.fillStyle = '#fffaf4';
      ctx.font = '800 44px "Space Grotesk", system-ui, sans-serif';
      ctx.fillText(title, w / 2, 162);
    },
    { aniso: 4 },
  );
}

function createRampTexture() {
  return canvasTex(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(0, 0, w, h);

      // Side borders
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, 34, h);
      ctx.fillRect(w - 34, 0, 34, h);

      // Crisp forward chevrons
      ctx.strokeStyle = '#fffbeb';
      ctx.lineWidth = 28;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let y = 110; y < h; y += 130) {
        ctx.beginPath();
        ctx.moveTo(110, y + 48);
        ctx.lineTo(w / 2, y - 28);
        ctx.lineTo(w - 110, y + 48);
        ctx.stroke();
      }
    },
    { aniso: 4 },
  );
}

function createContactShadowTexture() {
  return canvasTex(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 6, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(92, 42, 18, 0.45)');
    g.addColorStop(0.65, 'rgba(92, 42, 18, 0.22)');
    g.addColorStop(1, 'rgba(92, 42, 18, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

// =========================================================================
// MAIN MINI-WORLD ENGINE FACTORY
// =========================================================================
export function createMiniWorld(
  canvas,
  {
    featuredProjects = [],
    reducedMotion = false,
    onTelemetry = () => {},
    onPadChange = () => {},
    onTriggerPad = () => {},
  } = {},
) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const getDpr = () => Math.min(window.devicePixelRatio || 1, 1.75);
  const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);

  const scene = new THREE.Scene();
  const FOG_COLOR = '#efb082';
  scene.background = new THREE.Color(FOG_COLOR);
  scene.fog = new THREE.Fog(FOG_COLOR, 48, 128);

  const camera = new THREE.PerspectiveCamera(37, 1, 0.5, 220);

  // ---- Golden-Hour Warm Lighting & Car-Centered 2048 Dynamic Shadow Map
  const hemiLight = new THREE.HemisphereLight('#fff6e8', '#cf774c', 1.18);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#fff2db', 2.45);
  sunLight.position.set(24, 34, 18);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 6;
  sunLight.shadow.camera.far = 96;
  const shHalf = 34;
  sunLight.shadow.camera.left = -shHalf;
  sunLight.shadow.camera.right = shHalf;
  sunLight.shadow.camera.top = shHalf;
  sunLight.shadow.camera.bottom = -shHalf;
  sunLight.shadow.bias = -0.00045;
  sunLight.shadow.normalBias = 0.045;
  scene.add(sunLight);
  scene.add(sunLight.target);

  const rimFill = new THREE.DirectionalLight('#c4b5fd', 0.45);
  rimFill.position.set(-22, 14, -24);
  scene.add(rimFill);

  // ---- Texture Loader (Real Project Screenshots, Cover-Fit sRGB)
  const texLoader = new THREE.TextureLoader();
  function loadCoverTexture(url, aspectTarget) {
    const tex = texLoader.load(url, (loaded) => {
      const img = loaded.image;
      if (img && img.width && img.height && aspectTarget) {
        const imgAspect = img.width / img.height;
        if (imgAspect > aspectTarget) {
          const s = aspectTarget / imgAspect;
          loaded.repeat.set(s, 1);
          loaded.offset.set((1 - s) * 0.5, 0);
        } else {
          const s = imgAspect / aspectTarget;
          loaded.repeat.set(1, s);
          loaded.offset.set(0, 1 - s); // Keep top UI bar visible
        }
      }
    });
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    return tex;
  }

  // ---- Interactive Registry (Pads, Clickables, Static Colliders)
  const interactivePads = [];
  const clickableMeshes = [];
  const staticColliders = []; // { x, z, r } circular bumpers

  function addStaticCollider(x, z, r) {
    staticColliders.push({ x, z, r });
  }

  // =========================================================================
  // 1. GROUND PLANE, PLAZA ROUNDABOUT & CARDINAL ROADS
  // =========================================================================
  const groundMat = new THREE.MeshStandardMaterial({
    map: createClayGroundTexture(),
    roughness: 0.92,
    metalness: 0.0,
  });
  const groundMesh = new THREE.Mesh(new THREE.PlaneGeometry(340, 340), groundMat);
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.position.y = 0;
  groundMesh.receiveShadow = true;
  scene.add(groundMesh);

  // Plaza Roundabout Decal
  const plazaDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(17.4, 17.4),
    new THREE.MeshStandardMaterial({
      map: createPlazaDecalTexture(),
      transparent: true,
      roughness: 0.88,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  plazaDecal.rotation.x = -Math.PI / 2;
  plazaDecal.position.set(0, 0.014, 0.4);
  plazaDecal.receiveShadow = true;
  scene.add(plazaDecal);

  // Road Avenues (North, South, East, West)
  function addRoadStrip(x, z, w, len, rotY, label, arrowDir = 'up') {
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(w, len),
      new THREE.MeshStandardMaterial({
        map: createRoadStripTexture(label, arrowDir),
        roughness: 0.88,
        metalness: 0.0,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    );
    road.rotation.x = -Math.PI / 2;
    road.rotation.z = rotY;
    road.position.set(x, 0.01, z);
    road.receiveShadow = true;
    scene.add(road);
  }
  addRoadStrip(0.4, -14.8, 5.2, 16.4, 0, 'PROJECTS', 'up');
  addRoadStrip(15.2, 1.4, 4.8, 15.6, Math.PI / 2, 'SKILLS', 'up');
  addRoadStrip(-14.8, 1.4, 4.8, 15.6, -Math.PI / 2, 'ABOUT', 'up');
  addRoadStrip(0.2, 14.8, 5.0, 14.2, 0, '22 REPOS', 'down');

  // Subtle cream court pads under the 4 zone destinations
  const courtMat = new THREE.MeshStandardMaterial({
    color: '#f6d5b2',
    roughness: 0.9,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  function addCourtPad(x, z, w, d) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), courtMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.008, z);
    m.receiveShadow = true;
    scene.add(m);
  }
  addCourtPad(0.4, -17.5, 29, 17); // North Drive-In Projects Court
  addCourtPad(25.5, 2.0, 15, 16); // East Skills Park Court
  addCourtPad(-24.2, 1.8, 14, 14); // West About Studio Court
  addCourtPad(0, 20.5, 24, 11); // South Garage & Contact Court

  // =========================================================================
  // 2. SPAWN PLAZA: GIANT 3D "IRHAM" LETTERS, SIGNPOST & JUMP RAMP
  // =========================================================================
  const letterFrontMat = new THREE.MeshStandardMaterial({
    color: '#fffaf4',
    roughness: 0.36,
    metalness: 0.05,
  });
  const letterSideMat = new THREE.MeshStandardMaterial({
    color: '#de6b40',
    roughness: 0.56,
    metalness: 0.06,
  });
  const letterAccentSideMat = new THREE.MeshStandardMaterial({
    color: '#2563eb',
    roughness: 0.44,
    metalness: 0.12,
  });

  const nameGroup = new THREE.Group();
  const letters = ['I', 'R', 'H', 'A', 'M'];
  const extrudeSettings = {
    depth: 0.62,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.055,
    bevelSegments: 3,
  };
  let cursorX = 0;
  const letterSpacing = 0.28;
  const builtLetters = [];
  for (const ch of letters) {
    const { shape, width } = createBlockLetterShape(ch);
    const geo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
    const sideMat = ch === 'I' ? letterAccentSideMat : letterSideMat;
    const mesh = new THREE.Mesh(geo, [letterFrontMat, sideMat]);
    mesh.position.set(cursorX, 0.06, 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    builtLetters.push(mesh);
    nameGroup.add(mesh);
    cursorX += width + letterSpacing;
  }
  const totalNameW = cursorX - letterSpacing;
  builtLetters.forEach((m) => {
    m.position.x -= totalNameW * 0.5;
  });
  nameGroup.position.set(-0.2, 0, -2.05);
  nameGroup.rotation.y = 0.06;
  scene.add(nameGroup);

  // Soft colliders across the IRHAM monument
  for (let cx = -4.2; cx <= 4.0; cx += 2.05) {
    addStaticCollider(cx, -1.75, 0.95);
  }

  // ---- Directional Signpost at Spawn Plaza (-6.2, 0, 2.2)
  const signpost = new THREE.Group();
  signpost.position.set(-6.3, 0, 2.2);
  const woodMat = new THREE.MeshStandardMaterial({ color: '#7c4d32', roughness: 0.85 });
  const postPole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 3.6, 12), woodMat);
  postPole.position.y = 1.8;
  postPole.castShadow = true;
  postPole.receiveShadow = true;
  signpost.add(postPole);

  const postBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.55, 0.26, 12),
    new THREE.MeshStandardMaterial({ color: '#e2c4a8', roughness: 0.85 }),
  );
  postBase.position.y = 0.13;
  postBase.castShadow = true;
  postBase.receiveShadow = true;
  signpost.add(postBase);

  const signSpecs = [
    { text: 'PROJECTS ↑', y: 3.18, rotY: 0.15, color: '#2563eb' },
    { text: 'SKILLS →', y: 2.58, rotY: -0.25, color: '#10b981' },
    { text: '← ABOUT', y: 1.98, rotY: 0.35, color: '#f59e0b' },
    { text: '22 REPOS ↓', y: 1.38, rotY: -0.1, color: '#8b5cf6' },
  ];
  signSpecs.forEach((sp) => {
    const plank = new THREE.Mesh(
      new RoundedBoxGeometry(2.35, 0.48, 0.12, 2, 0.03),
      [
        woodMat,
        woodMat,
        woodMat,
        woodMat,
        new THREE.MeshStandardMaterial({ map: createSignPlankTexture(sp.text, sp.color), roughness: 0.45 }),
        new THREE.MeshStandardMaterial({ map: createSignPlankTexture(sp.text, sp.color), roughness: 0.45 }),
      ],
    );
    plank.position.y = sp.y;
    plank.rotation.y = sp.rotY;
    plank.castShadow = true;
    signpost.add(plank);
  });
  scene.add(signpost);
  addStaticCollider(-6.3, 2.2, 0.72);

  // ---- Drivable Jump Ramp (-7.2, 0, -4.6)
  const RAMP = { x: -7.2, z: -4.6, w: 3.4, len: 4.6, h: 1.02 };
  const rampShape = new THREE.Shape();
  rampShape.moveTo(0, 0);
  rampShape.lineTo(RAMP.len, 0);
  rampShape.lineTo(RAMP.len, RAMP.h);
  rampShape.closePath();
  const rampGeo = new THREE.ExtrudeGeometry(rampShape, { depth: RAMP.w, bevelEnabled: false });
  rampGeo.rotateY(Math.PI / 2); // Align slope rising from south (+Z) up toward north (-Z)
  rampGeo.translate(-RAMP.w * 0.5, 0, RAMP.len * 0.5);

  const rampGroup = new THREE.Group();
  rampGroup.position.set(RAMP.x, 0, RAMP.z);
  const rampBody = new THREE.Mesh(
    rampGeo,
    new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.65 }),
  );
  rampBody.castShadow = true;
  rampBody.receiveShadow = true;
  rampGroup.add(rampBody);

  // Painted chevron top deck aligned to ramp slope
  const slopeAngle = Math.atan2(RAMP.h, RAMP.len);
  const slopeLen = Math.hypot(RAMP.len, RAMP.h);
  const rampDeck = new THREE.Mesh(
    new THREE.PlaneGeometry(RAMP.w - 0.06, slopeLen),
    new THREE.MeshStandardMaterial({
      map: createRampTexture(),
      roughness: 0.55,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
  rampDeck.rotation.x = -Math.PI / 2 + slopeAngle;
  rampDeck.position.set(0, RAMP.h * 0.5 + 0.02, 0);
  rampDeck.receiveShadow = true;
  rampGroup.add(rampDeck);
  scene.add(rampGroup);

  // =========================================================================
  // 3. INTERACTIVE GLOWING FLOOR PADS HELPER
  // =========================================================================
  function createInteractivePad({ id, zone, x, z, w = 3.8, d = 2.1, radius = 2.7, color = '#2563eb', title, sub, type, payload, label, sublabel }) {
    const group = new THREE.Group();
    group.position.set(x, 0.024, z);

    const padMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshBasicMaterial({
        map: createPadTexture(title, sub, color),
        transparent: true,
        depthWrite: false,
      }),
    );
    padMesh.rotation.x = -Math.PI / 2;
    group.add(padMesh);

    const ringMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ringMesh = new THREE.Mesh(new THREE.RingGeometry(radius * 0.72, radius * 0.82, 36), ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.01;
    group.add(ringMesh);

    // Subtle floating beacon diamond above pad corner
    const beacon = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.22, 0),
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.65,
        roughness: 0.25,
      }),
    );
    beacon.position.set(w * 0.48, 0.85, -d * 0.45);
    beacon.castShadow = true;
    group.add(beacon);

    scene.add(group);

    const padObj = {
      id,
      zone,
      x,
      z,
      radius,
      color,
      type,
      payload,
      label,
      sublabel,
      ringMesh,
      ringMat,
      beacon,
      active: false,
    };
    padMesh.userData.pad = padObj;
    clickableMeshes.push(padMesh);
    interactivePads.push(padObj);
    return padObj;
  }

  // =========================================================================
  // 4. NORTH ZONE — 6 FEATURED PROJECT 3D SHOWCASE BILLBOARDS
  // =========================================================================
  const billboardSlots = [
    { x: -9.0, z: -11.4, rotY: 0.22, accent: '#2563eb' },
    { x: 0.4, z: -12.4, rotY: 0.06, accent: '#0ea5e9' },
    { x: 9.8, z: -11.4, rotY: -0.16, accent: '#10b981' },
    { x: -9.0, z: -22.8, rotY: 0.2, accent: '#f59e0b' },
    { x: 0.4, z: -23.8, rotY: 0.06, accent: '#8b5cf6' },
    { x: 9.8, z: -22.8, rotY: -0.16, accent: '#ec4899' },
  ];

  const steelMat = new THREE.MeshStandardMaterial({ color: '#27272a', roughness: 0.42, metalness: 0.65 });
  const frameWhiteMat = new THREE.MeshStandardMaterial({ color: '#fffaf4', roughness: 0.35, metalness: 0.08 });
  const footingMat = new THREE.MeshStandardMaterial({ color: '#d6baa0', roughness: 0.85 });

  featuredProjects.slice(0, 6).forEach((proj, idx) => {
    const slot = billboardSlots[idx];
    const boardGroup = new THREE.Group();
    boardGroup.position.set(slot.x, 0, slot.z);
    boardGroup.rotation.y = slot.rotY;

    const bw = 6.1;
    const bh = 3.9;
    const liftY = 1.25;

    // Twin steel legs + concrete footings
    for (const lx of [-bw * 0.34, bw * 0.34]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, liftY + 0.4, 12), steelMat);
      leg.position.set(lx, (liftY + 0.4) * 0.5, -0.05);
      leg.castShadow = true;
      boardGroup.add(leg);

      const foot = new THREE.Mesh(new RoundedBoxGeometry(0.75, 0.26, 0.75, 2, 0.05), footingMat);
      foot.position.set(lx, 0.13, -0.05);
      foot.castShadow = true;
      foot.receiveShadow = true;
      boardGroup.add(foot);
    }

    // Main rounded billboard housing
    const housing = new THREE.Mesh(new RoundedBoxGeometry(bw, bh, 0.38, 3, 0.08), frameWhiteMat);
    housing.position.set(0, liftY + bh * 0.5, 0);
    housing.castShadow = true;
    housing.receiveShadow = true;
    boardGroup.add(housing);

    // Top color accent cap bar
    const topCap = new THREE.Mesh(
      new RoundedBoxGeometry(bw + 0.08, 0.18, 0.46, 2, 0.05),
      new THREE.MeshStandardMaterial({ color: slot.accent, roughness: 0.35 }),
    );
    topCap.position.set(0, liftY + bh + 0.04, 0.02);
    topCap.castShadow = true;
    boardGroup.add(topCap);

    // Real Project Screenshot Panel (crisp un-tonemapped sRGB)
    const screenW = bw - 0.38;
    const screenH = bh - 1.05;
    const screenMat = new THREE.MeshBasicMaterial({
      map: loadCoverTexture(proj.image, screenW / screenH),
      toneMapped: false,
    });
    const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(screenW, screenH), screenMat);
    screenMesh.position.set(0, liftY + bh * 0.5 + 0.34, 0.205);
    boardGroup.add(screenMesh);

    // Bottom crisp nameplate strip
    const plateMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(screenW, 0.72),
      new THREE.MeshBasicMaterial({
        map: createBillboardNameplateTexture(proj.repoName, proj.badge.en, proj.stack),
        toneMapped: false,
      }),
    );
    plateMesh.position.set(0, liftY + 0.56, 0.205);
    boardGroup.add(plateMesh);

    // Twin overhead gallery floodlight hoods
    for (const fx of [-1.6, 1.6]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.55), steelMat);
      arm.position.set(fx, liftY + bh + 0.18, 0.24);
      boardGroup.add(arm);
      const hood = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.14, 0.26, 2, 0.04), steelMat);
      hood.position.set(fx, liftY + bh + 0.16, 0.52);
      hood.rotation.x = 0.35;
      boardGroup.add(hood);
    }

    scene.add(boardGroup);

    // Compute world position of the interactive ground pad directly in front of the billboard
    const forward = new THREE.Vector3(0, 0, 3.35).applyAxisAngle(new THREE.Vector3(0, 1, 0), slot.rotY);
    const pad = createInteractivePad({
      id: `proj-${proj.repoName}`,
      zone: 'projects',
      x: slot.x + forward.x,
      z: slot.z + forward.z,
      w: 3.6,
      d: 1.75,
      radius: 2.55,
      color: slot.accent,
      title: proj.repoName,
      sub: 'ENTER · INSPECT',
      type: 'project',
      payload: proj.repoName,
      label: proj.title,
      sublabel: { id: 'Buka Dokumentasi Proyek', en: 'Open Project Docs' },
    });

    // Make the 3D billboard housing & screen clickable too!
    screenMesh.userData.pad = pad;
    housing.userData.pad = pad;
    plateMesh.userData.pad = pad;
    clickableMeshes.push(screenMesh, housing, plateMesh);

    // Colliders on the billboard posts
    const leftPost = new THREE.Vector3(-bw * 0.34, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), slot.rotY);
    const rightPost = new THREE.Vector3(bw * 0.34, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), slot.rotY);
    addStaticCollider(slot.x + leftPost.x, slot.z + leftPost.z, 0.9);
    addStaticCollider(slot.x + rightPost.x, slot.z + rightPost.z, 0.9);
  });

  // =========================================================================
  // 5. EAST ZONE — TECH STACK & SKILLS PARK (4 MONUMENT TOWERS)
  // =========================================================================
  const animatedOrnaments = [];

  const skillsPad = createInteractivePad({
    id: 'zone-skills',
    zone: 'skills',
    x: 21.4,
    z: 2.0,
    w: 4.0,
    d: 2.2,
    radius: 2.9,
    color: '#10b981',
    title: 'TECH STACK',
    sub: 'ENTER · SKILLS',
    type: 'drawer',
    payload: 'skills',
    label: { id: 'Keahlian & Tech Stack', en: 'Tech Stack & Skills' },
    sublabel: { id: 'Lihat 4 Domain Engineering', en: 'Inspect 4 Engineering Domains' },
  });

  const towerConfigs = [
    { x: 26.8, z: -4.2, color: '#38bdf8', name: 'FRONTEND', h: 3.4, kind: 'frontend' },
    { x: 30.2, z: 0.4, color: '#ef4444', name: 'BACKEND', h: 4.1, kind: 'backend' },
    { x: 30.0, z: 5.4, color: '#10b981', name: 'MOBILE', h: 3.7, kind: 'mobile' },
    { x: 25.8, z: 8.4, color: '#8b5cf6', name: 'WORKFLOW', h: 3.2, kind: 'workflow' },
  ];

  towerConfigs.forEach((tc, i) => {
    const tg = new THREE.Group();
    tg.position.set(tc.x, 0, tc.z);

    // Terracotta plinth
    const plinth = new THREE.Mesh(
      new RoundedBoxGeometry(2.6, 0.46, 2.6, 3, 0.08),
      new THREE.MeshStandardMaterial({ color: '#fff8ef', roughness: 0.5 }),
    );
    plinth.position.y = 0.23;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    tg.add(plinth);

    // Colored tower column
    const colMat = new THREE.MeshStandardMaterial({ color: tc.color, roughness: 0.35, metalness: 0.14 });
    const col = new THREE.Mesh(new RoundedBoxGeometry(1.45, tc.h, 1.45, 3, 0.14), colMat);
    col.position.y = 0.46 + tc.h * 0.5;
    col.castShadow = true;
    col.receiveShadow = true;
    col.userData.pad = skillsPad;
    clickableMeshes.push(col);
    tg.add(col);

    // Floating top emblem sculpture
    const topper = new THREE.Group();
    topper.position.y = 0.46 + tc.h + 1.05;
    if (tc.kind === 'frontend') {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.1, 12, 32), colMat);
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), frameWhiteMat);
      ring.castShadow = true;
      topper.add(ring, core);
    } else if (tc.kind === 'backend') {
      for (let s = 0; s < 3; s++) {
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.24, 20), s === 1 ? frameWhiteMat : colMat);
        disc.position.y = (s - 1) * 0.38;
        disc.castShadow = true;
        topper.add(disc);
      }
    } else if (tc.kind === 'mobile') {
      const phone = new THREE.Mesh(new RoundedBoxGeometry(0.75, 1.38, 0.14, 3, 0.06), steelMat);
      const scr = new THREE.Mesh(
        new THREE.PlaneGeometry(0.62, 1.2),
        new THREE.MeshBasicMaterial({ color: '#6ee7b7' }),
      );
      scr.position.z = 0.075;
      phone.castShadow = true;
      topper.add(phone, scr);
    } else {
      const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(0.45, 0.13, 48, 8), colMat);
      knot.castShadow = true;
      topper.add(knot);
    }
    tg.add(topper);
    animatedOrnaments.push({ mesh: topper, baseY: topper.position.y, phase: i * 1.4, spin: 0.9 });

    // Front tower label plaque
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 0.56),
      new THREE.MeshBasicMaterial({ map: createSignPlankTexture(tc.name, '#18181b', tc.color) }),
    );
    plaque.position.set(0, 1.15, 0.76);
    tg.add(plaque);

    scene.add(tg);
    addStaticCollider(tc.x, tc.z, 1.65);
  });

  // =========================================================================
  // 6. WEST ZONE — ABOUT & SMKN 11 BANDUNG STUDIO PAVILION
  // =========================================================================
  const aboutPad = createInteractivePad({
    id: 'zone-about',
    zone: 'about',
    x: -19.2,
    z: 2.5,
    w: 4.0,
    d: 2.2,
    radius: 2.9,
    color: '#f59e0b',
    title: 'ABOUT & STORY',
    sub: 'ENTER · BIO',
    type: 'drawer',
    payload: 'about',
    label: { id: 'Tentang Irham & SMKN 11 Bandung', en: 'About Irham & SMKN 11 Bandung' },
    sublabel: { id: 'Profil & Perjalanan Teknis', en: 'Bio & Engineering Timeline' },
  });

  const studioGroup = new THREE.Group();
  studioGroup.position.set(-26.4, 0, 1.2);
  studioGroup.rotation.y = 0.25;

  // Warm cream architectural pavilion body
  const studioWalls = new THREE.Mesh(
    new RoundedBoxGeometry(6.2, 3.4, 4.6, 3, 0.14),
    new THREE.MeshStandardMaterial({ color: '#fff8ef', roughness: 0.55 }),
  );
  studioWalls.position.y = 1.7;
  studioWalls.castShadow = true;
  studioWalls.receiveShadow = true;
  studioWalls.userData.pad = aboutPad;
  clickableMeshes.push(studioWalls);
  studioGroup.add(studioWalls);

  // Slanted terracotta studio roof
  const roof = new THREE.Mesh(
    new RoundedBoxGeometry(6.9, 0.42, 5.3, 3, 0.1),
    new THREE.MeshStandardMaterial({ color: '#d96b43', roughness: 0.62 }),
  );
  roof.position.set(0, 3.62, 0);
  roof.rotation.z = -0.07;
  roof.castShadow = true;
  studioGroup.add(roof);

  // Glowing studio bay window
  const studioWin = new THREE.Mesh(
    new RoundedBoxGeometry(2.8, 1.45, 0.12, 2, 0.04),
    new THREE.MeshStandardMaterial({
      color: '#fef08a',
      emissive: '#f59e0b',
      emissiveIntensity: 0.65,
      roughness: 0.2,
    }),
  );
  studioWin.position.set(1.2, 1.75, 2.3);
  studioGroup.add(studioWin);

  // Studio front door
  const door = new THREE.Mesh(
    new RoundedBoxGeometry(1.1, 2.1, 0.12, 2, 0.04),
    new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.45 }),
  );
  door.position.set(-1.6, 1.05, 2.3);
  studioGroup.add(door);

  // Marquee Sign: SMKN 11 BANDUNG
  const smkSign = new THREE.Mesh(
    new RoundedBoxGeometry(4.8, 0.86, 0.2, 2, 0.05),
    [
      steelMat,
      steelMat,
      steelMat,
      steelMat,
      new THREE.MeshBasicMaterial({ map: createSignPlankTexture('SMKN 11 BANDUNG · RPL', '#18181b', '#fbbf24') }),
      steelMat,
    ],
  );
  smkSign.position.set(0, 4.35, 1.45);
  smkSign.castShadow = true;
  studioGroup.add(smkSign);

  // Rotating rooftop code dish
  const dishGroup = new THREE.Group();
  dishGroup.position.set(-2.0, 4.1, -1.2);
  const dishStem = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.7, 10), steelMat);
  const dishBowl = new THREE.Mesh(
    new THREE.ConeGeometry(0.65, 0.35, 16, 1, true),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', side: THREE.DoubleSide, roughness: 0.4 }),
  );
  dishBowl.position.set(0.15, 0.45, 0);
  dishBowl.rotation.z = -0.75;
  dishGroup.add(dishStem, dishBowl);
  studioGroup.add(dishGroup);
  animatedOrnaments.push({ mesh: dishGroup, baseY: 4.1, phase: 0, spin: 0.7, noBob: true });

  // Mini GitHub Profile Stand right next to studio
  const ghStand = new THREE.Group();
  ghStand.position.set(4.5, 0, 2.1);
  ghStand.rotation.y = -0.35;
  const ghFrame = new THREE.Mesh(new RoundedBoxGeometry(3.2, 2.15, 0.22, 2, 0.06), frameWhiteMat);
  ghFrame.position.y = 1.65;
  ghFrame.castShadow = true;
  const ghImg = new THREE.Mesh(
    new THREE.PlaneGeometry(2.9, 1.85),
    new THREE.MeshBasicMaterial({ map: loadCoverTexture('./images/projects/ss-starfollowme.png', 2.9 / 1.85), toneMapped: false }),
  );
  ghImg.position.set(0, 1.65, 0.12);
  ghImg.userData.pad = aboutPad;
  clickableMeshes.push(ghImg);
  const ghPost = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.85, 10), steelMat);
  ghPost.position.y = 0.42;
  ghStand.add(ghFrame, ghImg, ghPost);
  studioGroup.add(ghStand);

  scene.add(studioGroup);
  addStaticCollider(-26.4, 1.2, 3.6);

  // =========================================================================
  // 7. SOUTH ZONE — 22-REPO GARAGE & CONTACT POSTBOX (FACING +Z CAMERA)
  // =========================================================================
  const archivePad = createInteractivePad({
    id: 'zone-archive',
    zone: 'archive',
    x: -7.6,
    z: 22.6,
    w: 4.0,
    d: 2.1,
    radius: 2.85,
    color: '#8b5cf6',
    title: '22 REPOS',
    sub: 'ENTER · ARCHIVE',
    type: 'drawer',
    payload: 'archive',
    label: { id: 'Arsip Lengkap 22 Repositori', en: 'All 22 GitHub Repositories' },
    sublabel: { id: 'Cari & Filter Katalog GitHub', en: 'Search & Filter Repository Catalog' },
  });

  // 22-Repo Garage Building (facing +Z so shutter & rooftop sign face the isometric camera!)
  const garage = new THREE.Group();
  garage.position.set(-7.6, 0, 17.4);

  const gBody = new THREE.Mesh(
    new RoundedBoxGeometry(6.2, 3.3, 4.4, 3, 0.12),
    new THREE.MeshStandardMaterial({ color: '#e8dccb', roughness: 0.6 }),
  );
  gBody.position.y = 1.65;
  gBody.castShadow = true;
  gBody.receiveShadow = true;
  gBody.userData.pad = archivePad;
  clickableMeshes.push(gBody);
  garage.add(gBody);

  const gRoof = new THREE.Mesh(
    new RoundedBoxGeometry(6.7, 0.36, 4.9, 3, 0.08),
    new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.5 }),
  );
  gRoof.position.y = 3.45;
  gRoof.castShadow = true;
  garage.add(gRoof);

  // Roll-up shutter door facing south (+Z) toward pad & isometric camera
  const shutter = new THREE.Mesh(
    new RoundedBoxGeometry(3.8, 2.35, 0.14, 2, 0.03),
    new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.45, metalness: 0.4 }),
  );
  shutter.position.set(0, 1.2, 2.2);
  garage.add(shutter);

  // Violet striped garage awning
  const awning = new THREE.Mesh(
    new RoundedBoxGeometry(4.4, 0.2, 1.0, 2, 0.04),
    new THREE.MeshStandardMaterial({ color: '#8b5cf6', roughness: 0.45 }),
  );
  awning.position.set(0, 2.68, 2.55);
  awning.rotation.x = -0.25;
  awning.castShadow = true;
  garage.add(awning);

  const gSign = new THREE.Mesh(
    new RoundedBoxGeometry(4.2, 0.85, 0.22, 2, 0.05),
    [
      steelMat,
      steelMat,
      steelMat,
      steelMat,
      new THREE.MeshBasicMaterial({ map: createSignPlankTexture('22 REPO GARAGE', '#18181b', '#c4b5fd') }),
      steelMat,
    ],
  );
  gSign.position.set(0, 4.12, 1.5);
  gSign.castShadow = true;
  garage.add(gSign);

  scene.add(garage);
  addStaticCollider(-7.6, 17.4, 3.4);

  // ---- Contact Postbox & Private Feedback Kiosk
  const contactPad = createInteractivePad({
    id: 'zone-contact',
    zone: 'contact',
    x: 7.6,
    z: 22.4,
    w: 4.0,
    d: 2.1,
    radius: 2.85,
    color: '#2563eb',
    title: 'CONTACT',
    sub: 'ENTER · MAILBOX',
    type: 'drawer',
    payload: 'contact',
    label: { id: 'Kontak & Pesan Privat', en: 'Contact & Private Feedback' },
    sublabel: { id: 'Email, GitHub & Kotak Pesan Privat', en: 'Direct Email, GitHub & Private Inbox' },
  });

  const postbox = new THREE.Group();
  postbox.position.set(7.6, 0, 17.4);

  const pbPedestal = new THREE.Mesh(
    new RoundedBoxGeometry(2.8, 0.4, 2.8, 3, 0.08),
    new THREE.MeshStandardMaterial({ color: '#fff8ef', roughness: 0.6 }),
  );
  pbPedestal.position.y = 0.2;
  pbPedestal.castShadow = true;
  pbPedestal.receiveShadow = true;
  postbox.add(pbPedestal);

  const pbPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 1.8, 16), steelMat);
  pbPillar.position.y = 1.2;
  pbPillar.castShadow = true;
  postbox.add(pbPillar);

  const cobaltBoxMat = new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.3, metalness: 0.2 });
  const pbMain = new THREE.Mesh(new RoundedBoxGeometry(1.7, 1.3, 2.5, 4, 0.32), cobaltBoxMat);
  pbMain.position.y = 2.65;
  pbMain.castShadow = true;
  pbMain.userData.pad = contactPad;
  clickableMeshes.push(pbMain);
  postbox.add(pbMain);

  // White mail slot flap on south (+Z) face
  const mailSlot = new THREE.Mesh(new RoundedBoxGeometry(1.12, 0.22, 0.14, 2, 0.04), frameWhiteMat);
  mailSlot.position.set(0, 2.8, 1.24);
  postbox.add(mailSlot);

  // Animated red postal flag on the right side
  const flagPivot = new THREE.Group();
  flagPivot.position.set(0.92, 2.55, 0.35);
  const flagRod = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 1.05, 0.1),
    new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.4 }),
  );
  flagRod.position.y = 0.52;
  const flagTip = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.36, 0.52),
    new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.4 }),
  );
  flagTip.position.set(0, 0.92, 0.2);
  flagPivot.add(flagRod, flagTip);
  postbox.add(flagPivot);

  // Floating white envelope emblem above postbox
  const envMesh = new THREE.Mesh(new RoundedBoxGeometry(1.2, 0.8, 0.12, 2, 0.03), frameWhiteMat);
  envMesh.position.y = 4.3;
  envMesh.castShadow = true;
  postbox.add(envMesh);
  animatedOrnaments.push({ mesh: envMesh, baseY: 4.3, phase: 2.1, spin: 1.15 });

  scene.add(postbox);
  addStaticCollider(7.6, 17.4, 1.85);

  // =========================================================================
  // 8. STYLIZED LOW-POLY CLAY TREES, ROCKS & PERIMETER BOLLARDS
  // =========================================================================
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#8a583b', roughness: 0.88 });
  const foliagePalette = [
    new THREE.MeshStandardMaterial({ color: '#6ea16e', roughness: 0.78 }),
    new THREE.MeshStandardMaterial({ color: '#84b26b', roughness: 0.78 }),
    new THREE.MeshStandardMaterial({ color: '#538264', roughness: 0.8 }),
    new THREE.MeshStandardMaterial({ color: '#df8b46', roughness: 0.76 }),
  ];

  function addStylizedTree(x, z, scale = 1, style = 0) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.scale.setScalar(scale);

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.35, 8), trunkMat);
    trunk.position.y = 0.67;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    g.add(trunk);

    const mat = foliagePalette[style % foliagePalette.length];
    if (style % 2 === 0) {
      // Layered low-poly pine
      const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.18, 1.75, 7), mat);
      c1.position.y = 1.95;
      c1.castShadow = true;
      c1.receiveShadow = true;
      const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.86, 1.45, 7), mat);
      c2.position.y = 2.95;
      c2.castShadow = true;
      g.add(c1, c2);
    } else {
      // Soft rounded lollipop clay tree
      const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 1), mat);
      crown.position.y = 2.15;
      crown.scale.set(1.05, 1.15, 1.05);
      crown.castShadow = true;
      crown.receiveShadow = true;
      g.add(crown);
    }
    scene.add(g);
    addStaticCollider(x, z, 0.65 * scale);
  }

  const treeSpots = [
    // Framing Spawn Plaza gently on outer left/right (never blocking camera-to-car!)
    [-12.2, 5.2, 1.05, 0],
    [-14.2, -3.5, 1.18, 1],
    [-11.8, -6.8, 0.92, 3],
    [13.4, -4.6, 1.1, 0],
    [14.2, 6.2, 1.0, 1],
    [11.8, 8.8, 0.88, 3],
    // North Gallery border
    [-16.2, -13.5, 1.2, 2],
    [-16.8, -22.5, 1.05, 0],
    [16.6, -14.2, 1.15, 1],
    [16.8, -23.5, 1.0, 3],
    [-6.5, -29.8, 1.25, 0],
    [6.8, -29.8, 1.15, 2],
    // East Skills Park border
    [22.4, -9.2, 1.1, 1],
    [34.2, -6.4, 1.25, 0],
    [35.0, 7.6, 1.15, 3],
    [22.8, 12.6, 1.0, 2],
    // West About Hub border
    [-22.5, -7.8, 1.15, 3],
    [-33.5, -4.8, 1.25, 0],
    [-33.2, 8.2, 1.1, 1],
    [-21.2, 10.6, 0.95, 2],
    // South Garage & Contact border
    [-14.8, 22.8, 1.15, 0],
    [-13.5, 15.2, 0.9, 1],
    [14.8, 22.8, 1.15, 3],
    [14.2, 14.8, 0.92, 2],
    [0.2, 28.5, 1.2, 0],
  ];
  treeSpots.forEach(([tx, tz, sc, st]) => addStylizedTree(tx, tz, sc, st));

  // Decorative smooth clay boulders
  const rockMat = new THREE.MeshStandardMaterial({ color: '#d8a484', roughness: 0.86 });
  const rockSpots = [
    [-10.2, 6.8, 0.72],
    [12.4, -7.2, 0.65],
    [-16.4, -8.5, 0.85],
    [18.2, 9.2, 0.78],
    [-15.8, 19.4, 0.8],
    [14.6, 18.8, 0.7],
  ];
  rockSpots.forEach(([rx, rz, rs], i) => {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rs, 0), rockMat);
    rock.position.set(rx, rs * 0.48, rz);
    rock.rotation.set(i * 0.7, i * 1.1, 0.2);
    rock.scale.set(1.25, 0.72, 1.05);
    rock.castShadow = true;
    rock.receiveShadow = true;
    scene.add(rock);
    addStaticCollider(rx, rz, rs * 0.95);
  });

  // =========================================================================
  // 9. INTERACTIVE PHYSICS-COLLIDABLE PROPS (12 SKILL BRICKS + 6 CONES)
  // =========================================================================
  const dynamicProps = [];

  const brickDefs = [
    // Base row (4)
    { label: 'NEXT', bg: '#18181b', fg: '#ffffff', col: 0, row: 0 },
    { label: 'TS', bg: '#2563eb', fg: '#ffffff', col: 1, row: 0 },
    { label: 'PHP', bg: '#6366f1', fg: '#ffffff', col: 2, row: 0 },
    { label: 'DART', bg: '#0284c7', fg: '#ffffff', col: 3, row: 0 },
    // Row 2 (3)
    { label: 'LARAVEL', bg: '#ef4444', fg: '#ffffff', col: 0.5, row: 1 },
    { label: 'FLUTTER', bg: '#0ea5e9', fg: '#ffffff', col: 1.5, row: 1 },
    { label: 'KOTLIN', bg: '#7c3aed', fg: '#ffffff', col: 2.5, row: 1 },
    // Row 3 (3)
    { label: 'SQL', bg: '#f59e0b', fg: '#18181b', col: 0.5, row: 2 },
    { label: 'REACT', bg: '#06b6d4', fg: '#0f172a', col: 1.5, row: 2 },
    { label: 'TAILWIND', bg: '#14b8a6', fg: '#ffffff', col: 2.5, row: 2 },
    // Top Row (2)
    { label: 'GIT', bg: '#ea580c', fg: '#ffffff', col: 1.0, row: 3 },
    { label: 'WEBGL', bg: '#10b981', fg: '#ffffff', col: 2.0, row: 3 },
  ];

  const brickW = 1.24;
  const brickH = 0.72;
  const brickD = 0.72;
  const brickGeo = new RoundedBoxGeometry(brickW, brickH, brickD, 2, 0.06);

  // Angle the 12-brick skill wall slightly toward the isometric camera right near Spawn Plaza!
  const wallOriginX = 6.9;
  const wallOriginZ = 0.4;
  const wallAngle = -0.32;
  const cosW = Math.cos(wallAngle);
  const sinW = Math.sin(wallAngle);

  brickDefs.forEach((b) => {
    const faceTex = createBrickLabelTexture(b.label, b.bg, b.fg);
    const sideMat = new THREE.MeshStandardMaterial({ color: b.bg, roughness: 0.42, metalness: 0.08 });
    const faceMat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.36, metalness: 0.06 });
    const mesh = new THREE.Mesh(brickGeo, [sideMat, sideMat, sideMat, sideMat, faceMat, faceMat]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    const localX = (b.col - 1.5) * (brickW + 0.08);
    const hx = wallOriginX + localX * cosW;
    const hz = wallOriginZ - localX * sinW;
    const hy = brickH * 0.5 + b.row * (brickH + 0.015);

    mesh.position.set(hx, hy, hz);
    mesh.rotation.y = wallAngle;
    scene.add(mesh);

    dynamicProps.push({
      kind: 'brick',
      mesh,
      x: hx,
      y: hy,
      z: hz,
      vx: 0,
      vy: 0,
      vz: 0,
      rx: 0,
      ry: wallAngle,
      rz: 0,
      wx: 0,
      wy: 0,
      wz: 0,
      radius: 0.62,
      halfH: brickH * 0.5,
      mass: 1.0,
      awake: false,
      homeX: hx,
      homeY: hy,
      homeZ: hz,
      homeRy: wallAngle,
    });
  });

  // 6 Bowling-Triangle Traffic Cones right in the approach path near Spawn Plaza
  const coneOrangeMat = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.48 });
  const coneWhiteMat = new THREE.MeshStandardMaterial({ color: '#fffaf4', roughness: 0.38 });
  const coneCoords = [
    [4.2, 4.6],
    [5.15, 5.15],
    [5.15, 4.05],
    [6.1, 5.7],
    [6.1, 4.6],
    [6.1, 3.5],
  ];

  coneCoords.forEach(([cx, cz]) => {
    const cg = new THREE.Group();
    const base = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.09, 0.56, 2, 0.02), coneOrangeMat);
    base.position.y = -0.38;
    base.castShadow = true;
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.78, 14), coneOrangeMat);
    body.position.y = 0.04;
    body.castShadow = true;
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.165, 0.19, 14), coneWhiteMat);
    stripe.position.y = 0.08;
    cg.add(base, body, stripe);

    const hy = 0.42;
    cg.position.set(cx, hy, cz);
    scene.add(cg);

    dynamicProps.push({
      kind: 'cone',
      mesh: cg,
      x: cx,
      y: hy,
      z: cz,
      vx: 0,
      vy: 0,
      vz: 0,
      rx: 0,
      ry: 0,
      rz: 0,
      wx: 0,
      wy: 0,
      wz: 0,
      radius: 0.34,
      halfH: 0.42,
      mass: 0.45,
      awake: false,
      homeX: cx,
      homeY: hy,
      homeZ: cz,
      homeRy: 0,
    });
  });

  function resetDynamicProps() {
    for (const p of dynamicProps) {
      p.x = p.homeX;
      p.y = p.homeY;
      p.z = p.homeZ;
      p.vx = p.vy = p.vz = 0;
      p.rx = 0;
      p.ry = p.homeRy;
      p.rz = 0;
      p.wx = p.wy = p.wz = 0;
      p.awake = false;
      p.mesh.position.set(p.x, p.y, p.z);
      p.mesh.rotation.set(0, p.ry, 0);
    }
  }

  // =========================================================================
  // 10. SCULPTED DRIVABLE 3D MINI CYBER-ROVER / SPORTS BUGGY
  // =========================================================================
  const carRoot = new THREE.Group();
  const chassisGroup = new THREE.Group();
  carRoot.add(chassisGroup);

  const cobaltCarMat = new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.28, metalness: 0.24 });
  const cobaltDarkMat = new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.32, metalness: 0.22 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: '#1e2433', roughness: 0.45, metalness: 0.55 });
  const rollCageMat = new THREE.MeshStandardMaterial({ color: '#181c26', roughness: 0.5, metalness: 0.4 });
  const windshieldMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.12, metalness: 0.72 });
  const stripeWhiteMat = new THREE.MeshStandardMaterial({ color: '#fffaf4', roughness: 0.35 });

  // Lower skid chassis
  const skid = new THREE.Mesh(new RoundedBoxGeometry(1.52, 0.24, 2.74, 3, 0.06), darkMetalMat);
  skid.position.set(0, 0.42, 0);
  skid.castShadow = true;
  chassisGroup.add(skid);

  // Main rounded cobalt body
  const bodyMesh = new THREE.Mesh(new RoundedBoxGeometry(1.66, 0.5, 2.66, 4, 0.14), cobaltCarMat);
  bodyMesh.position.set(0, 0.68, 0.02);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  chassisGroup.add(bodyMesh);

  // Crisp white racing hood stripe
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 1.2), stripeWhiteMat);
  stripe.position.set(0, 0.935, -0.68);
  chassisGroup.add(stripe);

  // Sculpted front nose hood slope + cyan grille slit
  const hoodScoop = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.14, 0.65, 2, 0.04), cobaltDarkMat);
  hoodScoop.position.set(0, 0.96, -0.64);
  hoodScoop.castShadow = true;
  chassisGroup.add(hoodScoop);

  // Front bull-bar & rear bumper
  const frontBumper = new THREE.Mesh(new RoundedBoxGeometry(1.74, 0.22, 0.22, 2, 0.06), darkMetalMat);
  frontBumper.position.set(0, 0.48, -1.36);
  frontBumper.castShadow = true;
  chassisGroup.add(frontBumper);

  const rearBumper = new THREE.Mesh(new RoundedBoxGeometry(1.74, 0.22, 0.2, 2, 0.06), darkMetalMat);
  rearBumper.position.set(0, 0.48, 1.38);
  rearBumper.castShadow = true;
  chassisGroup.add(rearBumper);

  // Cabin base & tinted angled windshield
  const cabinBase = new THREE.Mesh(new RoundedBoxGeometry(1.36, 0.46, 1.38, 3, 0.1), darkMetalMat);
  cabinBase.position.set(0, 1.06, 0.16);
  cabinBase.castShadow = true;
  chassisGroup.add(cabinBase);

  const windshield = new THREE.Mesh(new RoundedBoxGeometry(1.24, 0.44, 0.08, 2, 0.02), windshieldMat);
  windshield.position.set(0, 1.15, -0.48);
  windshield.rotation.x = -0.45;
  chassisGroup.add(windshield);

  // Matte Dark Roll-Cage Bars + Roof Rack
  const cagePosts = [
    [-0.62, 1.24, -0.38, -0.22],
    [0.62, 1.24, -0.38, -0.22],
    [-0.62, 1.26, 0.72, 0.16],
    [0.62, 1.26, 0.72, 0.16],
  ];
  cagePosts.forEach(([px, py, pz, tiltX]) => {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.64, 8), rollCageMat);
    bar.position.set(px, py, pz);
    bar.rotation.x = tiltX;
    bar.castShadow = true;
    chassisGroup.add(bar);
  });

  // Roof frame + rack bars
  const roofFrame = new THREE.Mesh(new RoundedBoxGeometry(1.32, 0.09, 1.16, 2, 0.03), rollCageMat);
  roofFrame.position.set(0, 1.52, 0.22);
  roofFrame.castShadow = true;
  chassisGroup.add(roofFrame);

  // Miniature colorful cargo crates strapped to the roof rack
  const crateA = new THREE.Mesh(
    new RoundedBoxGeometry(0.56, 0.24, 0.48, 2, 0.04),
    new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.45 }),
  );
  crateA.position.set(-0.28, 1.66, 0.22);
  crateA.castShadow = true;
  const crateB = new THREE.Mesh(
    new RoundedBoxGeometry(0.46, 0.2, 0.44, 2, 0.04),
    new THREE.MeshStandardMaterial({ color: '#10b981', roughness: 0.45 }),
  );
  crateB.position.set(0.3, 1.64, 0.28);
  crateB.castShadow = true;
  chassisGroup.add(crateA, crateB);

  // Whip antenna that reacts dynamically to acceleration & turns!
  const antennaPivot = new THREE.Group();
  antennaPivot.position.set(-0.56, 1.52, 0.72);
  const antRod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.024, 0.95, 6), darkMetalMat);
  antRod.position.y = 0.47;
  const antTip = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 10, 10),
    new THREE.MeshStandardMaterial({ color: '#facc15', emissive: '#f59e0b', emissiveIntensity: 0.8 }),
  );
  antTip.position.y = 0.96;
  antennaPivot.add(antRod, antTip);
  chassisGroup.add(antennaPivot);

  // Warm Glowing Headlights + Subtle Light Cones
  const headlightMat = new THREE.MeshStandardMaterial({
    color: '#fef9c3',
    emissive: '#fde047',
    emissiveIntensity: 2.0,
    roughness: 0.15,
  });
  const beamMat = new THREE.MeshBasicMaterial({
    color: '#fef3c7',
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (const hx of [-0.54, 0.54]) {
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 14), headlightMat);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(hx, 0.72, -1.33);
    chassisGroup.add(hl);

    const beam = new THREE.Mesh(new THREE.ConeGeometry(0.62, 2.2, 12, 1, true), beamMat);
    beam.rotation.x = -Math.PI / 2;
    beam.position.set(hx, 0.64, -2.42);
    chassisGroup.add(beam);
  }

  // Dynamic Red Tail Brake Lights
  const brakeLightMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    emissive: '#ef4444',
    emissiveIntensity: 0.65,
    roughness: 0.2,
  });
  for (const tx of [-0.54, 0.54]) {
    const tl = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.14, 0.08, 2, 0.03), brakeLightMat);
    tl.position.set(tx, 0.74, 1.35);
    chassisGroup.add(tl);
  }

  // Dual Rear Exhaust Pipes + Turbo Boost Flames
  const turboFlames = [];
  const outerFlameMat = new THREE.MeshBasicMaterial({ color: '#f97316', transparent: true, opacity: 0.88 });
  const innerFlameMat = new THREE.MeshBasicMaterial({ color: '#7dd3fc', transparent: true, opacity: 0.95 });

  for (const ex of [-0.34, 0.34]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.28, 10), darkMetalMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(ex, 0.38, 1.46);
    chassisGroup.add(pipe);

    const flameGroup = new THREE.Group();
    flameGroup.position.set(ex, 0.38, 1.62);
    const outerCone = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.85, 8), outerFlameMat);
    outerCone.rotation.x = Math.PI / 2;
    outerCone.position.z = 0.42;
    const innerCone = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.52, 8), innerFlameMat);
    innerCone.rotation.x = Math.PI / 2;
    innerCone.position.z = 0.26;
    flameGroup.add(outerCone, innerCone);
    flameGroup.visible = false;
    chassisGroup.add(flameGroup);
    turboFlames.push(flameGroup);
  }

  // 4 Independently Steering & Spinning Chunky Wheels
  const tireMat = new THREE.MeshStandardMaterial({ color: '#1b1f29', roughness: 0.85 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.32, metalness: 0.45 });
  const hubMat = new THREE.MeshStandardMaterial({ color: '#3b82f6', roughness: 0.3, metalness: 0.4 });

  const wheelRadius = 0.41;
  const wheels = [];
  const wheelDefs = [
    { x: -0.92, z: -0.84, front: true },
    { x: 0.92, z: -0.84, front: true },
    { x: -0.92, z: 0.86, front: false },
    { x: 0.92, z: 0.86, front: false },
  ];

  wheelDefs.forEach((wd) => {
    const pivot = new THREE.Group();
    pivot.position.set(wd.x, wheelRadius, wd.z);

    const spinGroup = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(wheelRadius, wheelRadius, 0.34, 18), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    spinGroup.add(tire);

    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.36, 12), rimMat);
    rim.rotation.z = Math.PI / 2;
    spinGroup.add(rim);

    // Cross spokes so wheel spinning is unmistakably visible!
    const spokeA = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.4), darkMetalMat);
    const spokeB = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.4, 0.06), darkMetalMat);
    spinGroup.add(spokeA, spokeB);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.39, 10), hubMat);
    hub.rotation.z = Math.PI / 2;
    spinGroup.add(hub);

    pivot.add(spinGroup);
    carRoot.add(pivot);
    wheels.push({ pivot, spinGroup, front: wd.front });
  });

  // Soft contact shadow directly underneath car
  const carContactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 3.8),
    new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      depthWrite: false,
    }),
  );
  carContactShadow.rotation.x = -Math.PI / 2;
  carContactShadow.position.y = 0.026;
  scene.add(carContactShadow);

  scene.add(carRoot);

  // =========================================================================
  // 11. POOLED TIRE DUST & TURBO / IMPACT PARTICLES
  // =========================================================================
  const MAX_PARTICLES = 70;
  const particleGeo = new THREE.IcosahedronGeometry(0.22, 0);
  const particles = [];
  for (let i = 0; i < MAX_PARTICLES; i++) {
    const mat = new THREE.MeshStandardMaterial({
      color: '#f8e0c4',
      roughness: 0.9,
      transparent: true,
      opacity: 0,
    });
    const m = new THREE.Mesh(particleGeo, mat);
    m.visible = false;
    scene.add(m);
    particles.push({ mesh: m, mat, life: 0, maxLife: 0.6, vx: 0, vy: 0, vz: 0, scale0: 0.4 });
  }
  let particleCursor = 0;

  function spawnParticle(x, y, z, vx, vy, vz, colorHex = '#f8e0c4', scale0 = 0.45, maxLife = 0.55) {
    const p = particles[particleCursor];
    particleCursor = (particleCursor + 1) % MAX_PARTICLES;
    p.mesh.position.set(x, y, z);
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.life = maxLife;
    p.maxLife = maxLife;
    p.scale0 = scale0;
    p.mat.color.set(colorHex);
    p.mat.opacity = 0.72;
    p.mesh.scale.setScalar(scale0);
    p.mesh.visible = true;
  }

  // =========================================================================
  // 12. CAR STATE, INPUTS, WARP AUTOPILOT & RAYCASTING
  // =========================================================================
  const car = {
    x: ZONE_WARPS.spawn.x,
    y: 0,
    z: ZONE_WARPS.spawn.z,
    vy: 0,
    heading: ZONE_WARPS.spawn.heading,
    speed: 0,
    steer: 0,
    wheelSpin: 0,
    pitch: 0,
    roll: 0,
    landingSquish: 0,
    airborne: false,
    dustTimer: 0,
  };

  const controls = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    boost: false,
    brake: false,
  };

  let paused = false;
  let activePad = null;
  let currentZoneKey = 'spawn';
  let warpAnim = null;

  // Smooth Isometric Camera State
  const CAM_BASE_OFFSET = new THREE.Vector3(9.4, 13.4, 17.8);
  const camPos = new THREE.Vector3(car.x + CAM_BASE_OFFSET.x, CAM_BASE_OFFSET.y, car.z + CAM_BASE_OFFSET.z);
  const camLook = new THREE.Vector3(car.x, 0.7, car.z - 2.6);
  camera.position.copy(camPos);
  camera.lookAt(camLook);

  // Sync car transform immediately for Frame 0
  carRoot.position.set(car.x, car.y, car.z);
  carRoot.rotation.y = car.heading;
  carContactShadow.position.set(car.x, 0.026, car.z);

  function setControl(name, isDown) {
    if (name in controls) controls[name] = Boolean(isDown);
  }

  function clearControls() {
    Object.keys(controls).forEach((k) => {
      controls[k] = false;
    });
  }

  function setPaused(val) {
    paused = Boolean(val);
    if (paused) clearControls();
  }

  function resetWorld(alsoRebuildProps = true) {
    warpAnim = null;
    car.x = ZONE_WARPS.spawn.x;
    car.y = 0;
    car.z = ZONE_WARPS.spawn.z;
    car.vy = 0;
    car.heading = ZONE_WARPS.spawn.heading;
    car.speed = 0;
    car.steer = 0;
    car.pitch = 0;
    car.roll = 0;
    car.landingSquish = 0.14;
    if (alsoRebuildProps) resetDynamicProps();
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      spawnParticle(car.x, 0.35, car.z, Math.cos(ang) * 3.2, 1.8, Math.sin(ang) * 3.2, '#93c5fd', 0.55, 0.5);
    }
  }

  function warpToZone(zoneKey) {
    const dest = ZONE_WARPS[zoneKey];
    if (!dest) return;
    car.speed = 0;
    car.vy = 0;
    car.y = 0;
    warpAnim = {
      t: 0,
      dur: reducedMotion ? 0.05 : 0.62,
      sx: car.x,
      sz: car.z,
      sh: car.heading,
      tx: dest.x,
      tz: dest.z,
      th: dest.heading,
    };
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2;
      spawnParticle(car.x, 0.45, car.z, Math.cos(ang) * 4.2, 2.2, Math.sin(ang) * 4.2, '#60a5fa', 0.6, 0.45);
    }
  }

  function triggerActivePad() {
    if (activePad) onTriggerPad(activePad);
  }

  // ---- Click / Hover Raycasting on 3D Billboards, Pads & Landmarks
  const raycaster = new THREE.Raycaster();
  const ptrNdc = new THREE.Vector2();
  let downX = 0;
  let downY = 0;

  function getHitPad(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    ptrNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    ptrNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ptrNdc, camera);
    const hits = raycaster.intersectObjects(clickableMeshes, false);
    for (const h of hits) {
      if (h.object.userData?.pad) return h.object.userData.pad;
    }
    return null;
  }

  canvas.addEventListener('pointerdown', (e) => {
    downX = e.clientX;
    downY = e.clientY;
  });

  canvas.addEventListener('pointerup', (e) => {
    if (paused) return;
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 10) return;
    const hitPad = getHitPad(e.clientX, e.clientY);
    if (hitPad) onTriggerPad(hitPad);
  });

  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (paused) {
        canvas.style.cursor = 'default';
        return;
      }
      const hitPad = getHitPad(e.clientX, e.clientY);
      canvas.style.cursor = hitPad ? 'pointer' : 'default';
    },
    { passive: true },
  );

  // ---- Resize Handler
  function resize() {
    const w = Math.max(window.innerWidth, 320);
    const h = Math.max(window.innerHeight, 320);
    renderer.setPixelRatio(getDpr());
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < 640 ? 46 : 37;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  // ---- Determine Zone Badge from Car Coordinates
  function computeZoneKey(x, z) {
    if (z < -6.8) return 'projects';
    if (x > 13.5) return 'skills';
    if (x < -12.8) return 'about';
    if (z > 13.2) return x < 0 ? 'archive' : 'contact';
    return 'spawn';
  }

  // ---- Ramp Elevation Query
  function getRampHeight(x, z) {
    const dx = Math.abs(x - RAMP.x);
    if (dx > RAMP.w * 0.52) return 0;
    const zMin = RAMP.z - RAMP.len * 0.5;
    const zMax = RAMP.z + RAMP.len * 0.5;
    if (z < zMin || z > zMax) return 0;
    const t = (zMax - z) / RAMP.len; // 0 at south entrance, 1 at north jump lip
    return THREE.MathUtils.clamp(t, 0, 1) * RAMP.h;
  }

  // =========================================================================
  // 13. MAIN SIMULATION & RENDER LOOP (60 FPS)
  // =========================================================================
  let lastTime = performance.now() / 1000;
  let telemetryTimer = 0;
  let frames = 0;
  let rafId = 0;

  function stepCarPhysics(dt, now) {
    if (warpAnim) {
      warpAnim.t += dt;
      const u = Math.min(1, warpAnim.t / warpAnim.dur);
      const ease = 1 - Math.pow(1 - u, 3);
      car.x = THREE.MathUtils.lerp(warpAnim.sx, warpAnim.tx, ease);
      car.z = THREE.MathUtils.lerp(warpAnim.sz, warpAnim.tz, ease);
      car.y = Math.sin(u * Math.PI) * 1.4;
      car.heading = THREE.MathUtils.lerp(warpAnim.sh, warpAnim.th, ease);
      if (u >= 1) {
        car.y = 0;
        car.landingSquish = 0.16;
        warpAnim = null;
      }
      return;
    }

    const fwd = paused ? 0 : (controls.forward ? 1 : 0) - (controls.backward ? 1 : 0);
    const turnIn = paused ? 0 : (controls.left ? 1 : 0) - (controls.right ? 1 : 0);
    const boosting = !paused && controls.boost && (controls.forward || car.speed > 2);
    const handbraking = !paused && controls.brake;

    const maxSpeed = boosting ? 28.5 : 17.5;
    const accel = boosting ? 36.0 : 21.5;

    let accelFeel = 0;
    if (fwd > 0) {
      car.speed += accel * dt;
      accelFeel = boosting ? 1.45 : 1.0;
    } else if (fwd < 0) {
      car.speed -= (car.speed > 0.5 ? 29.0 : 14.0) * dt;
      accelFeel = -1.1;
    } else {
      // Natural coasting drag
      const drag = Math.exp(-3.4 * dt);
      car.speed *= drag;
      if (Math.abs(car.speed) < 0.08) car.speed = 0;
    }

    if (handbraking) {
      car.speed *= Math.exp(-5.8 * dt);
      accelFeel = -1.2;
    }

    car.speed = THREE.MathUtils.clamp(car.speed, -9.0, maxSpeed);

    // Smooth front-wheel steering angle
    const targetSteer = turnIn * 0.56;
    car.steer = THREE.MathUtils.lerp(car.steer, targetSteer, 1 - Math.exp(-12 * dt));

    // Heading rotation scaled by speed (and tightened slightly when drifting with handbrake)
    if (Math.abs(car.speed) > 0.15) {
      const dirSign = car.speed >= 0 ? 1 : -1;
      const speedFactor = Math.min(Math.abs(car.speed) / 5.5, 1.0);
      const driftBoost = handbraking ? 1.45 : 1.0;
      car.heading += car.steer * 2.55 * speedFactor * driftBoost * dirSign * dt;
    }

    // Forward vector: heading = 0 faces -Z (North)
    const dirX = -Math.sin(car.heading);
    const dirZ = -Math.cos(car.heading);
    const vx = dirX * car.speed;
    const vz = dirZ * car.speed;

    car.x += vx * dt;
    car.z += vz * dt;

    // World boundary elastic clamp
    if (Math.abs(car.x) > WORLD_LIMIT) {
      car.x = Math.sign(car.x) * WORLD_LIMIT;
      car.speed *= -0.3;
    }
    if (Math.abs(car.z) > WORLD_LIMIT) {
      car.z = Math.sign(car.z) * WORLD_LIMIT;
      car.speed *= -0.3;
    }

    // Ramp & Jump vertical physics
    const rampH = getRampHeight(car.x, car.z);
    if (car.y <= rampH + 0.06 && car.vy <= 0.1) {
      const prevY = car.y;
      car.y = rampH;
      if (rampH > 0.72 && car.speed > 7 && dirZ < -0.4) {
        // Launch off top lip of jump ramp!
        car.vy = Math.min(car.speed * 0.48, 10.5);
        car.airborne = true;
      } else {
        if (car.airborne) {
          car.landingSquish = 0.22;
          car.airborne = false;
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            spawnParticle(car.x, 0.2, car.z, Math.cos(a) * 2.4, 1.1, Math.sin(a) * 2.4, '#f5d4b0', 0.48, 0.45);
          }
        }
        car.vy = (car.y - prevY) / Math.max(dt, 0.008);
        if (rampH === 0) car.vy = 0;
      }
    } else {
      car.vy -= 26 * dt;
      car.y += car.vy * dt;
      car.airborne = true;
      if (car.y <= rampH) {
        car.y = rampH;
        car.vy = 0;
        car.airborne = false;
        car.landingSquish = 0.24;
      }
    }

    // Static collider pushout (keeps car cleanly outside buildings, posts & trees)
    const carRadius = 1.18;
    for (const sc of staticColliders) {
      const dx = car.x - sc.x;
      const dz = car.z - sc.z;
      const minD = carRadius + sc.r;
      const dSq = dx * dx + dz * dz;
      if (dSq < minD * minD && dSq > 0.0001) {
        const d = Math.sqrt(dSq);
        const nx = dx / d;
        const nz = dz / d;
        car.x = sc.x + nx * minD;
        car.z = sc.z + nz * minD;
        car.speed *= 0.45;
      }
    }

    // Spring body pitch & roll + suspension squish + whip antenna
    const targetPitch = -accelFeel * 0.072 + (car.airborne ? -0.14 : 0);
    const targetRoll = -car.steer * Math.min(Math.abs(car.speed) / 14, 1.2) * 0.14 * (car.speed >= 0 ? 1 : -1);
    car.pitch = THREE.MathUtils.lerp(car.pitch, targetPitch, 1 - Math.exp(-9 * dt));
    car.roll = THREE.MathUtils.lerp(car.roll, targetRoll, 1 - Math.exp(-9 * dt));
    car.landingSquish = THREE.MathUtils.lerp(car.landingSquish, 0, 1 - Math.exp(-10 * dt));

    const engineBob = Math.sin(now * (Math.abs(car.speed) > 1 ? 26 : 8)) * (Math.abs(car.speed) > 1 ? 0.018 : 0.006);
    chassisGroup.rotation.x = car.pitch;
    chassisGroup.rotation.z = car.roll;
    chassisGroup.position.y = -car.landingSquish + engineBob;

    antennaPivot.rotation.x = THREE.MathUtils.lerp(
      antennaPivot.rotation.x,
      THREE.MathUtils.clamp(car.speed * 0.028, -0.35, 0.65),
      1 - Math.exp(-8 * dt),
    );
    antennaPivot.rotation.z = THREE.MathUtils.lerp(antennaPivot.rotation.z, -car.roll * 2.4, 1 - Math.exp(-8 * dt));

    // Dynamic brake light brightness
    const brakingVisual = fwd < 0 || handbraking;
    brakeLightMat.emissiveIntensity = THREE.MathUtils.lerp(
      brakeLightMat.emissiveIntensity,
      brakingVisual ? 3.4 : 0.65,
      1 - Math.exp(-14 * dt),
    );

    // Turbo flames visual
    turboFlames.forEach((fg, idx) => {
      fg.visible = boosting;
      if (boosting) {
        const flick = 0.8 + Math.sin(now * 58 + idx * 2.4) * 0.35;
        fg.scale.set(1, 1, flick);
      }
    });

    // Wheel spin & steering angles
    car.wheelSpin -= (car.speed * dt) / wheelRadius;
    for (const w of wheels) {
      if (w.front) w.pivot.rotation.y = car.steer;
      w.spinGroup.rotation.x = car.wheelSpin;
    }

    // Subtle tire dust puffs behind rear wheels when accelerating, turboing, or drifting
    car.dustTimer -= dt;
    const kickingDust =
      !car.airborne &&
      ((Math.abs(car.speed) > 4.2 && (boosting || handbraking || Math.abs(turnIn) > 0)) ||
        (fwd > 0 && car.speed > 1.5 && car.speed < 11));
    if (kickingDust && car.dustTimer <= 0) {
      car.dustTimer = boosting ? 0.032 : 0.068;
      const rightX = Math.cos(car.heading);
      const rightZ = -Math.sin(car.heading);
      for (const side of [-0.85, 0.85]) {
        const rx = car.x - dirX * 1.15 + rightX * side;
        const rz = car.z - dirZ * 1.15 + rightZ * side;
        spawnParticle(
          rx,
          0.22,
          rz,
          -dirX * 1.6 + (Math.random() - 0.5) * 1.1,
          0.9 + Math.random() * 0.7,
          -dirZ * 1.6 + (Math.random() - 0.5) * 1.1,
          boosting ? '#fed7aa' : '#f7dec2',
          boosting ? 0.5 : 0.36,
          boosting ? 0.42 : 0.55,
        );
      }
    }
  }

  function stepDynamicProps(dt) {
    const dirX = -Math.sin(car.heading);
    const dirZ = -Math.cos(car.heading);
    const carVx = dirX * car.speed;
    const carVz = dirZ * car.speed;

    // Two bounding circles for car front & rear for crisp bumper collisions
    const carSpheres = [
      { x: car.x + dirX * 0.72, z: car.z + dirZ * 0.72, r: 0.96 },
      { x: car.x - dirX * 0.72, z: car.z - dirZ * 0.72, r: 0.96 },
    ];

    const wakeNearby = (cx, cz, radius) => {
      const rSq = radius * radius;
      for (const q of dynamicProps) {
        if (q.awake) continue;
        const dx = q.x - cx;
        const dz = q.z - cz;
        if (dx * dx + dz * dz < rSq) {
          q.awake = true;
          q.vy += 0.45;
        }
      }
    };

    // 1. Car-to-prop impulses
    for (const p of dynamicProps) {
      for (const cs of carSpheres) {
        const dx = p.x - cs.x;
        const dz = p.z - cs.z;
        const minD = p.radius + cs.r;
        const dSq = dx * dx + dz * dz;
        if (dSq < minD * minD && Math.abs(p.y - (car.y + 0.75)) < 1.35) {
          const d = Math.max(Math.sqrt(dSq), 0.01);
          const nx = dx / d;
          const nz = dz / d;
          const overlap = minD - d;
          p.x += nx * (overlap + 0.04);
          p.z += nz * (overlap + 0.04);

          const impactSpeed = Math.max(Math.abs(car.speed), 5.5);
          const mult = p.kind === 'cone' ? 1.45 : 1.1;
          p.vx = carVx * 0.92 + nx * impactSpeed * 0.72 * mult;
          p.vz = carVz * 0.92 + nz * impactSpeed * 0.72 * mult;
          p.vy = Math.max(p.vy, 3.6 + impactSpeed * 0.28);
          p.wx += (Math.random() - 0.5) * 14;
          p.wy += (Math.random() - 0.5) * 14;
          p.wz += (Math.random() - 0.5) * 14;
          p.awake = true;

          // Wake stacked bricks above & beside so the pyramid cascades dramatically!
          wakeNearby(p.x, p.z, 2.8);

          // Tiny tactile bump & dust burst
          car.speed *= 0.975;
          spawnParticle(p.x, p.y, p.z, nx * 2.5, 2.2, nz * 2.5, '#fff3e0', 0.42, 0.4);
          break;
        }
      }
    }

    // 2. Pairwise prop-to-prop impulse (domino scatter!)
    for (let i = 0; i < dynamicProps.length; i++) {
      const a = dynamicProps[i];
      if (!a.awake) continue;
      for (let j = i + 1; j < dynamicProps.length; j++) {
        const b = dynamicProps[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dz = b.z - a.z;
        const minD = a.radius + b.radius;
        const dSq = dx * dx + dy * dy + dz * dz;
        if (dSq < minD * minD && dSq > 0.0001) {
          const d = Math.sqrt(dSq);
          const nx = dx / d;
          const ny = dy / d;
          const nz = dz / d;
          const pen = (minD - d) * 0.5;
          a.x -= nx * pen;
          a.y = Math.max(a.halfH, a.y - ny * pen);
          a.z -= nz * pen;
          b.x += nx * pen;
          b.y = Math.max(b.halfH, b.y + ny * pen);
          b.z += nz * pen;

          if (!b.awake) b.awake = true;
          const rvx = b.vx - a.vx;
          const rvy = b.vy - a.vy;
          const rvz = b.vz - a.vz;
          const velN = rvx * nx + rvy * ny + rvz * nz;
          if (velN < 0) {
            const imp = -1.35 * velN * 0.5;
            a.vx -= nx * imp;
            a.vy -= ny * imp;
            a.vz -= nz * imp;
            b.vx += nx * imp;
            b.vy += ny * imp;
            b.vz += nz * imp;
            b.wx += (Math.random() - 0.5) * 6;
            b.wz += (Math.random() - 0.5) * 6;
          }
        }
      }
    }

    // 3. Integrate awake props with gravity, ground bounce & angular spin
    for (const p of dynamicProps) {
      if (!p.awake) continue;
      p.vy -= 26 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;

      p.rx += p.wx * dt;
      p.ry += p.wy * dt;
      p.rz += p.wz * dt;

      // Ground bounce & sliding friction
      if (p.y <= p.halfH) {
        p.y = p.halfH;
        if (p.vy < -1.4) {
          p.vy = -p.vy * 0.42;
          p.wx *= 0.72;
          p.wz *= 0.72;
        } else {
          p.vy = 0;
        }
        const f = Math.exp(-3.6 * dt);
        p.vx *= f;
        p.vz *= f;
        const af = Math.exp(-4.6 * dt);
        p.wx *= af;
        p.wy *= af;
        p.wz *= af;
      }

      // Soft world clamp so props never vanish
      if (Math.abs(p.x) > WORLD_LIMIT) {
        p.x = Math.sign(p.x) * WORLD_LIMIT;
        p.vx *= -0.5;
      }
      if (Math.abs(p.z) > WORLD_LIMIT) {
        p.z = Math.sign(p.z) * WORLD_LIMIT;
        p.vz *= -0.5;
      }

      p.mesh.position.set(p.x, p.y, p.z);
      p.mesh.rotation.set(p.rx, p.ry, p.rz);
    }
  }

  function stepParticles(dt) {
    for (const p of particles) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.mesh.visible = false;
        continue;
      }
      const ratio = p.life / p.maxLife;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.vy -= 1.6 * dt;
      p.mesh.scale.setScalar(p.scale0 * (1.5 - ratio * 0.6));
      p.mat.opacity = ratio * 0.68;
    }
  }

  function tick() {
    rafId = requestAnimationFrame(tick);
    if (document.hidden) return;

    const now = performance.now() / 1000;
    const dt = Math.min(now - lastTime, 0.05);
    lastTime = now;

    stepCarPhysics(dt, now);
    stepDynamicProps(dt);
    stepParticles(dt);

    // Update car root transform & contact shadow
    carRoot.position.set(car.x, car.y, car.z);
    carRoot.rotation.y = car.heading;
    carContactShadow.position.set(car.x, 0.026, car.z);
    carContactShadow.rotation.z = -car.heading;
    const shScale = Math.max(0.55, 1 - car.y * 0.14);
    carContactShadow.scale.setScalar(shScale);

    // Keep 2048 directional shadow frustum tightly centered on the car!
    sunLight.position.set(car.x + 24, 34, car.z + 18);
    sunLight.target.position.set(car.x, 0, car.z);
    sunLight.target.updateMatrixWorld();

    // Smooth Isometric Follow Camera with Velocity Look-Ahead & Turbo Pullback
    const dirX = -Math.sin(car.heading);
    const dirZ = -Math.cos(car.heading);
    const boosting = !paused && controls.boost && (controls.forward || car.speed > 2);
    const pullback = boosting ? 1.12 : 1.0;
    const lookAhead = THREE.MathUtils.clamp(car.speed * 0.22, -1.6, 4.6);

    const desiredCamX = car.x + CAM_BASE_OFFSET.x * pullback + dirX * lookAhead * 0.35;
    const desiredCamY = CAM_BASE_OFFSET.y * (boosting ? 1.06 : 1.0) + car.y * 0.35;
    const desiredCamZ = car.z + CAM_BASE_OFFSET.z * pullback + dirZ * lookAhead * 0.35;

    const camEase = 1 - Math.exp(-5.4 * dt);
    camPos.x = THREE.MathUtils.lerp(camPos.x, desiredCamX, camEase);
    camPos.y = THREE.MathUtils.lerp(camPos.y, desiredCamY, camEase);
    camPos.z = THREE.MathUtils.lerp(camPos.z, desiredCamZ, camEase);
    camera.position.copy(camPos);

    const desiredLookX = car.x + dirX * lookAhead * 0.55;
    const desiredLookZ = car.z - 2.3 + dirZ * lookAhead * 0.55;
    camLook.x = THREE.MathUtils.lerp(camLook.x, desiredLookX, camEase);
    camLook.y = THREE.MathUtils.lerp(camLook.y, 0.72 + car.y * 0.25, camEase);
    camLook.z = THREE.MathUtils.lerp(camLook.z, desiredLookZ, camEase);
    camera.lookAt(camLook);

    const baseFov = window.innerWidth < 640 ? 46 : 37;
    const targetFov = baseFov + (boosting ? 4.2 : 0);
    if (Math.abs(camera.fov - targetFov) > 0.02) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 1 - Math.exp(-6 * dt));
      camera.updateProjectionMatrix();
    }

    // Animate glowing pads, floating beacons, ornaments & postbox flag
    let nearestPad = null;
    let nearestDist = Infinity;
    for (const pad of interactivePads) {
      const d = Math.hypot(car.x - pad.x, car.z - pad.z);
      const inside = d < pad.radius;
      if (inside && d < nearestDist) {
        nearestDist = d;
        nearestPad = pad;
      }
      const pulse = 1 + Math.sin(now * 3.4 + pad.x) * (inside ? 0.12 : 0.05);
      pad.ringMesh.scale.setScalar(inside ? 1.12 * pulse : pulse);
      pad.ringMat.opacity = inside ? 0.96 : 0.48 + Math.sin(now * 3 + pad.z) * 0.12;
      pad.beacon.rotation.y = now * (inside ? 3.2 : 1.4);
      pad.beacon.position.y = 0.85 + Math.sin(now * 2.8 + pad.x) * 0.16;
    }

    if (nearestPad !== activePad) {
      activePad = nearestPad;
      onPadChange(activePad);
    }

    if (!reducedMotion) {
      for (const o of animatedOrnaments) {
        o.mesh.rotation.y = now * o.spin + o.phase;
        if (!o.noBob) o.mesh.position.y = o.baseY + Math.sin(now * 2.1 + o.phase) * 0.18;
      }
      flagPivot.rotation.x = Math.sin(now * 2.6) * 0.22;
    }

    // Telemetry updates throttled ~20 Hz for crisp DOM speed/zone readout
    telemetryTimer += dt;
    if (telemetryTimer >= 0.05) {
      telemetryTimer = 0;
      currentZoneKey = computeZoneKey(car.x, car.z);
      onTelemetry({
        kmh: Math.round(Math.abs(car.speed) * 4.2),
        boosting,
        drifting: !paused && controls.brake && Math.abs(car.speed) > 3,
        zone: currentZoneKey,
        x: car.x,
        z: car.z,
      });
    }

    renderer.render(scene, camera);

    if (++frames === 2) {
      window.__ready = true;
    }
  }

  rafId = requestAnimationFrame(tick);

  return {
    setControl,
    clearControls,
    setPaused,
    warpToZone,
    resetWorld,
    triggerActivePad,
    getActivePad: () => activePad,
    getZone: () => currentZoneKey,
    renderer,
    scene,
    camera,
    dispose() {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      renderer.dispose();
    },
  };
}
