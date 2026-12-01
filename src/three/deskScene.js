// Cozy 3D Developer Workstation Desk Scene (Henry Heffernan inspired)
// Warm walnut desk, acoustic wood slats, floating shelf, brass articulated lamp with warm pool of light,
// coffee mug with rising steam, dual studio speakers, ultrawide monitor running live IrhamOS preview canvas,
// 65% mechanical keyboard with coiled aviator cable, mouse, and 3D smartphone on aluminum charging stand.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { canvasTex, lathe } from './kit.js';

const CAMERA_VIEWS = {
  desk: {
    pos: new THREE.Vector3(0.28, 1.98, 3.68),
    target: new THREE.Vector3(0.0, 0.96, -0.34),
    fov: 38,
  },
  monitor: {
    pos: new THREE.Vector3(0.0, 1.28, 1.28),
    target: new THREE.Vector3(0.0, 1.26, -0.58),
    fov: 35,
  },
  phone: {
    pos: new THREE.Vector3(0.84, 0.92, 1.48),
    target: new THREE.Vector3(1.42, 0.48, 0.24),
    fov: 31,
  },
  fullscreen: {
    pos: new THREE.Vector3(0.0, 1.28, 1.05),
    target: new THREE.Vector3(0.0, 1.26, -0.58),
    fov: 34,
  },
};

function makeWalnutTexture(seedTone = 'rich') {
  return canvasTex(1024, 512, (ctx, w, h) => {
    const base = seedTone === 'rich' ? '#4a2c1c' : '#3d2417';
    const dark = seedTone === 'rich' ? '#2c180e' : '#24140c';
    const warm = seedTone === 'rich' ? '#633c26' : '#533220';

    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, base);
    grad.addColorStop(0.35, warm);
    grad.addColorStop(0.7, base);
    grad.addColorStop(1, dark);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Organic wood grain streaks
    for (let i = 0; i < 180; i++) {
      const y = (i / 180) * h;
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(20,10,5,0.28)' : 'rgba(130,82,48,0.16)';
      ctx.lineWidth = 1 + (i % 4) * 0.9;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= w; x += 64) {
        const wave = Math.sin(x * 0.008 + i * 0.37) * 5 + Math.cos(x * 0.019 - i * 0.2) * 2.5;
        ctx.lineTo(x, y + wave);
      }
      ctx.stroke();
    }

    // Subtle horizontal plank seam variation
    for (let p = 1; p < 5; p++) {
      const py = (p / 5) * h;
      ctx.fillStyle = 'rgba(12,6,3,0.22)';
      ctx.fillRect(0, py, w, 2);
    }
  });
}

function makeDeskMatTexture() {
  return canvasTex(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#151822';
    ctx.fillRect(0, 0, w, h);

    // Fine fabric cross-weave
    ctx.fillStyle = 'rgba(255,255,255,0.024)';
    for (let y = 0; y < h; y += 4) {
      for (let x = (y % 8 === 0 ? 0 : 2); x < w; x += 6) {
        ctx.fillRect(x, y, 2, 1);
      }
    }

    // Subtle stitched border
    ctx.strokeStyle = 'rgba(148,163,184,0.18)';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.setLineDash([]);
  });
}

function makeLedStripTexture() {
  return canvasTex(512, 32, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#f59e0b');
    g.addColorStop(0.32, '#fb923c');
    g.addColorStop(0.65, '#6366f1');
    g.addColorStop(1, '#38bdf8');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

function makeNameplateTexture() {
  return canvasTex(512, 144, (ctx, w, h) => {
    ctx.fillStyle = '#0d1018';
    ctx.fillRect(0, 0, w, h);

    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, 'rgba(245,158,11,0.18)');
    g.addColorStop(1, 'rgba(56,189,248,0.18)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(251,191,36,0.65)';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    ctx.fillStyle = '#fef3c7';
    ctx.font = '700 42px "Space Grotesk", ui-sans-serif, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('@starfollowme', w / 2, h / 2 - 14);

    ctx.fillStyle = '#38bdf8';
    ctx.font = '600 20px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText('IRHAMOS // BANDUNG', w / 2, h / 2 + 28);
  });
}

function makeSoftParticleTexture(colorInner = 'rgba(255,255,255,0.85)', colorOuter = 'rgba(255,255,255,0)') {
  return canvasTex(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, colorInner);
    g.addColorStop(0.45, colorInner.replace(/[\d.]+\)$/, '0.32)'));
    g.addColorStop(1, colorOuter);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

/**
 * Draws the live IrhamOS Desktop preview directly onto the 3D Monitor CanvasTexture
 * so the 3D workstation screen authentically mirrors the real interactive OS!
 */
function drawMonitorOSPreview(ctx, w, h, { lang = 'id', hovered = false, blink = true } = {}) {
  // 1. Deep nocturnal twilight wallpaper
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#090d1a');
  bg.addColorStop(0.55, '#11182c');
  bg.addColorStop(1, '#1a1426');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Ambient aurora blobs
  const glowA = ctx.createRadialGradient(w * 0.22, h * 0.26, 20, w * 0.22, h * 0.26, w * 0.42);
  glowA.addColorStop(0, 'rgba(56, 189, 248, 0.26)');
  glowA.addColorStop(1, 'transparent');
  ctx.fillStyle = glowA;
  ctx.fillRect(0, 0, w, h);

  const glowB = ctx.createRadialGradient(w * 0.78, h * 0.74, 20, w * 0.78, h * 0.74, w * 0.45);
  glowB.addColorStop(0, 'rgba(245, 158, 11, 0.24)');
  glowB.addColorStop(1, 'transparent');
  ctx.fillStyle = glowB;
  ctx.fillRect(0, 0, w, h);

  // Subtle wallpaper dot grid
  ctx.fillStyle = 'rgba(255,255,255,0.045)';
  for (let gx = 32; gx < w; gx += 40) {
    for (let gy = 52; gy < h - 76; gy += 40) {
      ctx.fillRect(gx, gy, 2, 2);
    }
  }

  // 2. Top Menu Bar
  ctx.fillStyle = 'rgba(8, 11, 20, 0.88)';
  ctx.fillRect(0, 0, w, 38);
  ctx.fillStyle = 'rgba(255,255,255,0.09)';
  ctx.fillRect(0, 38, w, 1);

  // OS pill badge
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.arc(24, 19, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 17px "Space Grotesk", ui-sans-serif, sans-serif';
  ctx.fillText('IrhamOS 2.6', 40, 25);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 15px "Plus Jakarta Sans", ui-sans-serif, sans-serif';
  ctx.fillText('Projects   Terminal   About   Feedback', 170, 25);

  // Live Bandung WIB clock
  let timeStr = '21:45 WIB';
  try {
    timeStr =
      new Intl.DateTimeFormat('id-ID', {
        timeZone: 'Asia/Jakarta',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).format(new Date()) + ' WIB';
  } catch {
    // Fallback
  }
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 15px "JetBrains Mono", ui-monospace, monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`BANDUNG · ${timeStr}`, w - 22, 24);
  ctx.textAlign = 'left';

  // 3. Desktop Icons on Far Left
  const icons = [
    { label: 'Projects', color: '#38bdf8' },
    { label: 'Terminal', color: '#f59e0b' },
    { label: 'About', color: '#818cf8' },
    { label: 'Feedback', color: '#34d399' },
  ];
  icons.forEach((ic, idx) => {
    const ix = 26;
    const iy = 64 + idx * 96;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.beginPath();
    ctx.roundRect(ix, iy, 58, 58, 14);
    ctx.fill();
    ctx.strokeStyle = ic.color + '88';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = ic.color;
    ctx.beginPath();
    ctx.roundRect(ix + 16, iy + 16, 26, 26, 6);
    ctx.fill();

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 12px "Plus Jakarta Sans", ui-sans-serif, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(ic.label, ix + 29, iy + 76);
  });
  ctx.textAlign = 'left';

  // 4. Mini Window A: Projects.app (Left-Center)
  const wx = 114;
  const wy = 66;
  const ww = 648;
  const wh = 532;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 28;
  ctx.fillStyle = 'rgba(13, 18, 32, 0.94)';
  ctx.beginPath();
  ctx.roundRect(wx, wy, ww, wh, 16);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = hovered ? 'rgba(56,189,248,0.8)' : 'rgba(148,163,184,0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(wx, wy, ww, wh, 16);
  ctx.stroke();

  // Title bar
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  ctx.fillRect(wx + 2, wy + 2, ww - 4, 42);
  ['#fb7185', '#fbbf24', '#34d399'].forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(wx + 24 + i * 20, wy + 23, 6, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 15px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('Projects.app — Featured (6) · All 22 Repos', wx + 94, wy + 28);

  // Project cards inside preview window
  const cards = [
    { name: 'absen', tag: 'Laravel + Flutter', color: '#38bdf8' },
    { name: 'jadwal_puasa', tag: 'Web Audio + JS', color: '#f59e0b' },
    { name: 'market01', tag: 'Laravel E-Commerce', color: '#34d399' },
    { name: 'kotlin-lms', tag: 'Kotlin + Flutter', color: '#a78bfa' },
  ];
  cards.forEach((card, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const cx = wx + 22 + col * 308;
    const cy = wy + 68 + row * 218;
    ctx.fillStyle = 'rgba(24, 33, 56, 0.85)';
    ctx.beginPath();
    ctx.roundRect(cx, cy, 294, 200, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.09)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Thumbnail bar
    const cg = ctx.createLinearGradient(cx, cy, cx + 294, cy + 108);
    cg.addColorStop(0, card.color + '44');
    cg.addColorStop(1, '#0b1020');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.roundRect(cx + 10, cy + 10, 274, 102, 8);
    ctx.fill();

    // Accent bar inside thumbnail
    ctx.fillStyle = card.color;
    ctx.fillRect(cx + 22, cy + 28, 86, 8);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(cx + 22, cy + 48, 210, 8);
    ctx.fillRect(cx + 22, cy + 66, 150, 8);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 20px "Space Grotesk", ui-sans-serif, sans-serif';
    ctx.fillText(card.name, cx + 16, cy + 144);

    ctx.fillStyle = card.color;
    ctx.font = '600 14px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(card.tag, cx + 16, cy + 174);
  });

  // 5. Mini Window B: Terminal.app (Right)
  const tx = 786;
  const ty = 92;
  const tw = 468;
  const th = 486;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 28;
  ctx.fillStyle = 'rgba(9, 12, 22, 0.96)';
  ctx.beginPath();
  ctx.roundRect(tx, ty, tw, th, 16);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(tx, ty, tw, th, 16);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  ctx.fillRect(tx + 2, ty + 2, tw - 4, 40);
  ['#fb7185', '#fbbf24', '#34d399'].forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(tx + 22 + i * 20, ty + 22, 6, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 15px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('Terminal.app — zsh', tx + 88, ty + 27);

  const lines = [
    { col: '#34d399', text: 'irham@bandung ~ % neofetch' },
    { col: '#f59e0b', text: '   ___      __                   ___  ___' },
    { col: '#f59e0b', text: '  |_ _|_ _ | |_  __ _ _ __  ___ / _ \\/ __|' },
    { col: '#38bdf8', text: '   | || \'_|| \' \\/ _` | \'  \\|___| (_) \\__ \\' },
    { col: '#38bdf8', text: '  |___|_||_||_|\\__,_|_|_|_|    \\___/|___/' },
    { col: '#94a3b8', text: '  ──────────────────────────────────────' },
    { col: '#e2e8f0', text: '  USER   Muhammad Irham Bachtiar' },
    { col: '#e2e8f0', text: '  HANDLE @starfollowme · Bandung' },
    { col: '#e2e8f0', text: '  REPOS  22 Public GitHub Builds' },
    { col: '#38bdf8', text: '  STACK  Laravel · Next.js · Flutter · Kotlin' },
    { col: '#34d399', text: '  STATUS Available for Hire & Collab' },
    { col: '#94a3b8', text: '' },
    { col: '#f8fafc', text: `irham@bandung ~ % ${hovered ? 'boot --interactive' : 'ls projects/'}${blink ? '█' : ''}` },
  ];
  ctx.font = '500 14px "JetBrains Mono", ui-monospace, monospace';
  lines.forEach((ln, idx) => {
    ctx.fillStyle = ln.col;
    ctx.fillText(ln.text, tx + 20, ty + 76 + idx * 29);
  });

  // 6. Floating Bottom Dock
  const dockW = 390;
  const dockH = 62;
  const dockX = (w - dockW) / 2;
  const dockY = h - 78;
  ctx.fillStyle = 'rgba(15, 21, 36, 0.86)';
  ctx.beginPath();
  ctx.roundRect(dockX, dockY, dockW, dockH, 20);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const dockColors = ['#38bdf8', '#f59e0b', '#818cf8', '#34d399', '#fb7185'];
  dockColors.forEach((col, i) => {
    const bx = dockX + 26 + i * 70;
    const by = dockY + 11;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.roundRect(bx, by, 40, 40, 11);
    ctx.fill();
    if (i < 2) {
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(bx + 20, dockY + dockH - 5, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // Interactive hover prompt ribbon on 3D monitor
  if (hovered) {
    ctx.fillStyle = 'rgba(56, 189, 248, 0.94)';
    ctx.beginPath();
    ctx.roundRect(w / 2 - 190, h / 2 - 26, 380, 52, 26);
    ctx.fill();
    ctx.fillStyle = '#06101f';
    ctx.font = '700 20px "Space Grotesk", ui-sans-serif, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(lang === 'id' ? 'KLIK UNTUK MASUK IRHAMOS →' : 'CLICK TO LAUNCH IRHAMOS →', w / 2, h / 2 + 7);
    ctx.textAlign = 'left';
  }
}

export function createDeskScene(canvas, {
  reducedMotion = false,
  initialMode = 'desk',
  initialLang = 'id',
  onMonitorClick = () => {},
  onPhoneClick = () => {},
  onHoverChange = () => {},
} = {}) {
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

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#090b12');
  scene.fog = new THREE.FogExp2('#090b12', 0.068);

  // Studio IBL for rich anodized aluminum, brass, and ceramic speculars
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.36;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 40);
  let activeView = CAMERA_VIEWS[initialMode] ? initialMode : 'desk';
  const curPos = CAMERA_VIEWS[activeView].pos.clone();
  const curTarget = CAMERA_VIEWS[activeView].target.clone();
  let curFov = CAMERA_VIEWS[activeView].fov;
  camera.position.copy(curPos);
  camera.fov = curFov;
  camera.lookAt(curTarget);

  let currentLang = initialLang;
  let lampOn = true;

  // =========================================================================
  // LIGHTING (Warm Cozy Brass Lamp + Cool Monitor Glow + Sunset Bias Wash)
  // =========================================================================
  const hemi = new THREE.HemisphereLight('#475c8c', '#261810', 0.65);
  scene.add(hemi);

  // Subtle cool architectural studio rim light from upper-right
  const rimDir = new THREE.DirectionalLight('#93c5fd', 0.85);
  rimDir.position.set(4.5, 4.8, 3.2);
  rimDir.castShadow = true;
  rimDir.shadow.mapSize.set(1024, 1024);
  rimDir.shadow.camera.near = 1;
  rimDir.shadow.camera.far = 16;
  rimDir.shadow.camera.left = -4.2;
  rimDir.shadow.camera.right = 4.2;
  rimDir.shadow.camera.top = 3.6;
  rimDir.shadow.camera.bottom = -1.6;
  rimDir.shadow.bias = -0.0005;
  rimDir.shadow.normalBias = 0.025;
  scene.add(rimDir);

  // Warm sunset-amber bias glow behind the monitor bathing the wood slats
  const biasWarm = new THREE.PointLight('#ff9234', 3.4, 6.2, 1.65);
  biasWarm.position.set(-0.55, 1.32, -1.16);
  scene.add(biasWarm);

  // Cool indigo-cyan bias accent on right wall behind monitor
  const biasCool = new THREE.PointLight('#38bdf8', 2.2, 5.4, 1.7);
  biasCool.position.set(1.25, 1.25, -1.16);
  scene.add(biasCool);

  // Monitor screen front illumination onto keyboard & desk mat
  const screenGlow = new THREE.PointLight('#60a5fa', 1.85, 4.4, 1.75);
  screenGlow.position.set(0.0, 1.18, 0.16);
  scene.add(screenGlow);

  // =========================================================================
  // MATERIALS
  // =========================================================================
  const walnutTex = makeWalnutTexture('rich');
  const walnutSlatTex = makeWalnutTexture('deep');
  const walnutMat = new THREE.MeshStandardMaterial({
    map: walnutTex,
    roughness: 0.44,
    metalness: 0.06,
  });
  const slatMat = new THREE.MeshStandardMaterial({
    map: walnutSlatTex,
    roughness: 0.56,
    metalness: 0.05,
  });
  const matteBlackMat = new THREE.MeshStandardMaterial({
    color: '#12141c',
    roughness: 0.65,
    metalness: 0.28,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: '#1e222e',
    roughness: 0.28,
    metalness: 0.84,
  });
  const aluminumMat = new THREE.MeshStandardMaterial({
    color: '#8e97a8',
    roughness: 0.26,
    metalness: 0.88,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#d4a353',
    roughness: 0.24,
    metalness: 0.9,
  });
  const bezelGlassMat = new THREE.MeshStandardMaterial({
    color: '#06070a',
    roughness: 0.1,
    metalness: 0.18,
  });

  // =========================================================================
  // 1. STUDIO BACK WALL, ACOUSTIC WOOD SLATS & FLOATING SHELF
  // =========================================================================
  const backWall = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 10),
    new THREE.MeshStandardMaterial({ color: '#0f121b', roughness: 0.92, metalness: 0.04 }),
  );
  backWall.position.set(0, 1.7, -1.64);
  backWall.receiveShadow = true;
  scene.add(backWall);

  // Acoustic dark felt panel
  const acousticBacking = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 4.4, 0.03),
    new THREE.MeshStandardMaterial({ color: '#0a0c12', roughness: 0.96, metalness: 0.02 }),
  );
  acousticBacking.position.set(0, 1.55, -1.61);
  acousticBacking.receiveShadow = true;
  scene.add(acousticBacking);

  // Vertical walnut acoustic wood slats (InstancedMesh)
  const slatCount = 44;
  const slatGeo = new THREE.BoxGeometry(0.078, 4.36, 0.048);
  const slatInst = new THREE.InstancedMesh(slatGeo, slatMat, slatCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < slatCount; i++) {
    const x = -3.225 + i * 0.15;
    dummy.position.set(x, 1.55, -1.568);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    slatInst.setMatrixAt(i, dummy.matrix);
  }
  slatInst.receiveShadow = true;
  slatInst.castShadow = true;
  scene.add(slatInst);

  // Floating walnut wall shelf above monitor
  const shelf = new THREE.Mesh(new RoundedBoxGeometry(3.45, 0.075, 0.42, 3, 0.015), walnutMat);
  shelf.position.set(0.0, 2.44, -1.36);
  shelf.castShadow = true;
  shelf.receiveShadow = true;
  scene.add(shelf);

  const shelfTopY = 2.478;

  // Mini terracotta succulent pot on left of shelf
  const potGroup = new THREE.Group();
  potGroup.position.set(-1.26, shelfTopY, -1.34);
  const potGeo = lathe([
    [0.0, 0.0],
    [0.09, 0.0],
    [0.125, 0.19],
    [0.132, 0.21],
    [0.112, 0.21],
    [0.105, 0.17],
  ]);
  const potMesh = new THREE.Mesh(
    potGeo,
    new THREE.MeshStandardMaterial({ color: '#b45c3c', roughness: 0.72, metalness: 0.04 }),
  );
  potMesh.castShadow = true;
  potGroup.add(potMesh);

  const soilMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.105, 0.1, 0.03, 18),
    new THREE.MeshStandardMaterial({ color: '#2b1e16', roughness: 0.95 }),
  );
  soilMesh.position.y = 0.17;
  potGroup.add(soilMesh);

  const leafMat = new THREE.MeshStandardMaterial({ color: '#228b54', roughness: 0.45, metalness: 0.05 });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.22, 6), leafMat);
    leaf.position.set(Math.cos(a) * 0.05, 0.24 + (i % 2) * 0.04, Math.sin(a) * 0.05);
    leaf.rotation.set(Math.sin(a) * 0.55, a, -Math.cos(a) * 0.55);
    potGroup.add(leaf);
  }
  scene.add(potGroup);

  // Minimalist stacked/standing tech books on shelf
  const bookSpecs = [
    { x: -0.66, h: 0.34, color: '#dc2626', rotZ: 0 },
    { x: -0.57, h: 0.31, color: '#2563eb', rotZ: 0 },
    { x: -0.45, h: 0.32, color: '#0ea5e9', rotZ: -0.18 },
  ];
  bookSpecs.forEach((b) => {
    const book = new THREE.Mesh(
      new RoundedBoxGeometry(0.068, b.h, 0.24, 2, 0.008),
      new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.52, metalness: 0.08 }),
    );
    book.position.set(b.x, shelfTopY + b.h * 0.5, -1.35);
    book.rotation.z = b.rotZ;
    book.castShadow = true;
    scene.add(book);
  });

  // Glowing acrylic @starfollowme nameplate on shelf
  const plaqueBase = new THREE.Mesh(new RoundedBoxGeometry(0.92, 0.04, 0.14, 2, 0.01), darkMetalMat);
  plaqueBase.position.set(0.45, shelfTopY + 0.02, -1.34);
  scene.add(plaqueBase);

  const plaqueFace = new THREE.Mesh(
    new THREE.BoxGeometry(0.86, 0.24, 0.025),
    new THREE.MeshBasicMaterial({ map: makeNameplateTexture(), toneMapped: false }),
  );
  plaqueFace.position.set(0.45, shelfTopY + 0.155, -1.34);
  scene.add(plaqueFace);

  // Brass geometric accent on far right of shelf
  const gemPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.04, 24), darkMetalMat);
  gemPedestal.position.set(1.32, shelfTopY + 0.02, -1.34);
  scene.add(gemPedestal);
  const shelfGem = new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 0), brassMat);
  shelfGem.position.set(1.32, shelfTopY + 0.16, -1.34);
  scene.add(shelfGem);

  // =========================================================================
  // 2. RICH WALNUT DESK SLAB, STEEL LEGS, DESK MAT & REAR LED STRIP
  // =========================================================================
  const deskSlab = new THREE.Mesh(new RoundedBoxGeometry(6.4, 0.13, 2.5, 4, 0.024), walnutMat);
  deskSlab.position.set(0, -0.065, 0);
  deskSlab.receiveShadow = true;
  deskSlab.castShadow = true;
  scene.add(deskSlab);

  // Rear RGB/warm-amber-to-cyan diffuser LED strip
  const ledStripMat = new THREE.MeshBasicMaterial({
    map: makeLedStripTexture(),
    toneMapped: false,
  });
  const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.026, 0.025), ledStripMat);
  ledStrip.position.set(0, -0.03, -1.255);
  scene.add(ledStrip);

  // Sturdy steel desk legs
  for (const lx of [-2.72, 2.72]) {
    const legA = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.1, 0.08), matteBlackMat);
    legA.position.set(lx, -1.18, -0.95);
    scene.add(legA);
    const legB = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.1, 0.08), matteBlackMat);
    legB.position.set(lx, -1.18, 0.85);
    scene.add(legB);
    const cross = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 1.85), matteBlackMat);
    cross.position.set(lx, -0.17, -0.05);
    scene.add(cross);
  }

  // Matte woven dark charcoal desk mat
  const deskMat = new THREE.Mesh(
    new RoundedBoxGeometry(2.85, 0.014, 1.12, 3, 0.006),
    new THREE.MeshStandardMaterial({
      map: makeDeskMatTexture(),
      roughness: 0.92,
      metalness: 0.02,
    }),
  );
  deskMat.position.set(0.06, 0.007, 0.34);
  deskMat.receiveShadow = true;
  scene.add(deskMat);

  // =========================================================================
  // 3. HERO ULTRAWIDE STUDIO MONITOR + LIVE IRHAMOS CANVAS TEXTURE
  // =========================================================================
  const monitorArm = new THREE.Group();
  scene.add(monitorArm);

  // Desk clamp & brushed aluminum column
  const clampBase = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.04, 0.24, 3, 0.01), darkMetalMat);
  clampBase.position.set(0, 0.02, -1.04);
  monitorArm.add(clampBase);

  const armPole = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 1.32, 24), aluminumMat);
  armPole.position.set(0, 0.68, -1.02);
  armPole.castShadow = true;
  monitorArm.add(armPole);

  const armNeck = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.09, 0.44, 3, 0.02), aluminumMat);
  armNeck.position.set(0, 1.26, -0.82);
  monitorArm.add(armNeck);

  const vesaPlate = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.34, 0.05, 3, 0.015), darkMetalMat);
  vesaPlate.position.set(0, 1.26, -0.63);
  monitorArm.add(vesaPlate);

  // Monitor Body Group (interactive click target!)
  const monitorGroup = new THREE.Group();
  monitorGroup.position.set(0.0, 1.26, -0.58);
  monitorGroup.rotation.x = -0.032;
  scene.add(monitorGroup);

  const monW = 2.66;
  const monH = 1.56;
  const monD = 0.082;
  const monChassis = new THREE.Mesh(new RoundedBoxGeometry(monW, monH, monD, 4, 0.028), darkMetalMat);
  monChassis.castShadow = true;
  monChassis.receiveShadow = true;
  monitorGroup.add(monChassis);

  // Subtle brushed-aluminum studio chin accent bar
  const monChin = new THREE.Mesh(new RoundedBoxGeometry(monW - 0.02, 0.085, 0.018, 2, 0.008), aluminumMat);
  monChin.position.set(0, -monH * 0.5 + 0.045, monD * 0.5 + 0.002);
  monitorGroup.add(monChin);

  // Tiny green power LED indicator on chin
  const monLedMat = new THREE.MeshBasicMaterial({ color: '#34d399', toneMapped: false });
  const monLed = new THREE.Mesh(new THREE.CircleGeometry(0.012, 16), monLedMat);
  monLed.position.set(monW * 0.5 - 0.14, -monH * 0.5 + 0.045, monD * 0.5 + 0.013);
  monitorGroup.add(monLed);

  // Glossy black glass bezel
  const monBezel = new THREE.Mesh(new THREE.PlaneGeometry(monW - 0.06, monH - 0.12), bezelGlassMat);
  monBezel.position.set(0, 0.035, monD * 0.5 + 0.004);
  monitorGroup.add(monBezel);

  // Live Procedural IrhamOS Desktop Preview Canvas
  const osCanvas = document.createElement('canvas');
  osCanvas.width = 1280;
  osCanvas.height = 720;
  const osCtx = osCanvas.getContext('2d');
  drawMonitorOSPreview(osCtx, 1280, 720, { lang: currentLang, hovered: false, blink: true });

  const osScreenTex = new THREE.CanvasTexture(osCanvas);
  osScreenTex.colorSpace = THREE.SRGBColorSpace;
  osScreenTex.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);

  const screenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.48, 1.38),
    new THREE.MeshBasicMaterial({ map: osScreenTex, toneMapped: false }),
  );
  screenMesh.position.set(0, 0.038, monD * 0.5 + 0.008);
  screenMesh.name = 'monitor-screen';
  monitorGroup.add(screenMesh);

  // Subtle webcam dot on top bezel
  const webcam = new THREE.Mesh(
    new THREE.CircleGeometry(0.014, 16),
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.1, metalness: 0.8 }),
  );
  webcam.position.set(0, monH * 0.5 - 0.035, monD * 0.5 + 0.009);
  monitorGroup.add(webcam);

  // =========================================================================
  // 4. 65% MECHANICAL KEYBOARD (INSTANCED KEYCAPS) + COILED AVIATOR CABLE
  // =========================================================================
  const kbGroup = new THREE.Group();
  kbGroup.position.set(-0.18, 0.016, 0.36);
  kbGroup.rotation.x = 0.065;
  scene.add(kbGroup);

  const kbW = 1.26;
  const kbH = 0.056;
  const kbD = 0.44;
  const kbCase = new THREE.Mesh(new RoundedBoxGeometry(kbW, kbH, kbD, 4, 0.018), darkMetalMat);
  kbCase.position.y = kbH * 0.5;
  kbCase.castShadow = true;
  kbCase.receiveShadow = true;
  kbGroup.add(kbCase);

  // Subtle warm-amber side/front accent diffuser strip on keyboard case
  const kbGlow = new THREE.Mesh(
    new THREE.BoxGeometry(kbW - 0.04, 0.008, kbD + 0.004),
    new THREE.MeshBasicMaterial({ color: '#f59e0b', transparent: true, opacity: 0.55 }),
  );
  kbGlow.position.y = 0.012;
  kbGroup.add(kbGlow);

  // Recessed switch plate
  const kbPlate = new THREE.Mesh(new THREE.BoxGeometry(kbW - 0.07, 0.008, kbD - 0.07), matteBlackMat);
  kbPlate.position.y = kbH + 0.001;
  kbGroup.add(kbPlate);

  // 65% key layout specification: [row, colUnits, widthUnits, colorHex]
  const keyDefs = [];
  const C_ALPHA = '#222836';
  const C_MOD = '#30394e';
  const C_AMBER = '#f59e0b';
  const C_CYAN = '#38bdf8';

  const rowSpecs = [
    [
      [1, C_AMBER], [1, C_ALPHA], [1, C_ALPHA], [1, C_ALPHA], [1, C_ALPHA], [1, C_ALPHA], [1, C_ALPHA],
      [1, C_ALPHA], [1, C_ALPHA], [1, C_ALPHA], [1, C_ALPHA], [1, C_ALPHA], [1, C_ALPHA], [2, C_MOD], [1, C_CYAN],
    ],
    [
      [1.5, C_MOD], [1, C_ALPHA], [1, C_ALPHA], [1, C_ALPHA], [1, C_ALPHA], [1, C_ALPHA], [1, C_ALPHA],
      [1, C_ALPHA], [1, C_ALPHA], [1, C_ALPHA], [1, C_ALPHA], [1, C_ALPHA], [1, C_ALPHA], [1.5, C_MOD], [1, C_MOD],
    ],
    [
      [1.75, C_MOD], [1, C_ALPHA], [1, C_ALPHA], [1, C_ALPHA], [1, C_ALPHA], [1, C_ALPHA], [1, C_ALPHA],
      [1, C_ALPHA], [1, C_ALPHA], [1, C_ALPHA], [1, C_ALPHA], [1, C_ALPHA], [2.25, C_AMBER], [1, C_MOD],
    ],
    [
      [2.25, C_MOD], [1, C_ALPHA], [1, C_ALPHA], [1, C_ALPHA], [1, C_ALPHA], [1, C_ALPHA], [1, C_ALPHA],
      [1, C_ALPHA], [1, C_ALPHA], [1, C_ALPHA], [1, C_ALPHA], [1.75, C_MOD], [1, C_CYAN], [1, C_MOD],
    ],
    [
      [1.25, C_MOD], [1.25, C_MOD], [1.25, C_MOD], [6.25, C_CYAN], [1, C_MOD], [1, C_MOD],
      [1, C_CYAN], [1, C_CYAN], [1, C_CYAN], [1, C_MOD],
    ],
  ];

  const unit = 0.072;
  const gap = 0.008;
  const totalU = 16;
  rowSpecs.forEach((row, rIdx) => {
    let cursorU = 0;
    row.forEach(([wU, color]) => {
      const centerU = cursorU + wU * 0.5;
      keyDefs.push({
        x: (centerU - totalU * 0.5) * unit,
        z: (rIdx - 2) * 0.074,
        sx: wU * unit - gap,
        color,
      });
      cursorU += wU;
    });
  });

  const keyGeo = new RoundedBoxGeometry(1, 0.032, 0.064, 2, 0.007);
  const keyMat = new THREE.MeshStandardMaterial({ roughness: 0.48, metalness: 0.08 });
  const keyInst = new THREE.InstancedMesh(keyGeo, keyMat, keyDefs.length);
  const tmpColor = new THREE.Color();
  keyDefs.forEach((kd, i) => {
    dummy.position.set(kd.x, kbH + 0.016, kd.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(kd.sx, 1, 1);
    dummy.updateMatrix();
    keyInst.setMatrixAt(i, dummy.matrix);
    keyInst.setColorAt(i, tmpColor.set(kd.color));
  });
  keyInst.castShadow = true;
  keyInst.receiveShadow = true;
  kbGroup.add(keyInst);

  // Coiled Aviator USB-C Keyboard Cable
  const cablePts = [];
  cablePts.push(new THREE.Vector3(-0.56, 0.035, 0.14));
  cablePts.push(new THREE.Vector3(-0.56, 0.025, 0.04));
  // Neat horizontal coil loop
  const coilTurns = 11;
  const coilSteps = coilTurns * 12;
  for (let i = 0; i <= coilSteps; i++) {
    const t = i / coilSteps;
    const angle = t * coilTurns * Math.PI * 2;
    const cx = -0.5 + t * 0.42;
    const cy = 0.032 + Math.sin(angle) * 0.017;
    const cz = 0.03 + Math.cos(angle) * 0.017;
    cablePts.push(new THREE.Vector3(cx, cy, cz));
  }
  cablePts.push(new THREE.Vector3(0.06, 0.022, 0.03));
  cablePts.push(new THREE.Vector3(0.18, 0.02, -0.35));
  cablePts.push(new THREE.Vector3(0.08, 0.02, -0.88));
  const cableCurve = new THREE.CatmullRomCurve3(cablePts);
  const cableMesh = new THREE.Mesh(
    new THREE.TubeGeometry(cableCurve, 180, 0.0065, 8, false),
    new THREE.MeshStandardMaterial({ color: '#c27b38', roughness: 0.72, metalness: 0.15 }),
  );
  cableMesh.castShadow = true;
  scene.add(cableMesh);

  // Metallic Aviator Connector cylinder
  const aviator = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.11, 16), aluminumMat);
  aviator.rotation.z = Math.PI / 2;
  aviator.position.set(0.0, 0.025, 0.03);
  scene.add(aviator);

  // =========================================================================
  // 5. WIRELESS ERGONOMIC MOUSE
  // =========================================================================
  const mouseGroup = new THREE.Group();
  mouseGroup.position.set(0.78, 0.015, 0.39);
  mouseGroup.rotation.y = -0.1;
  scene.add(mouseGroup);

  const mouseBody = new THREE.Mesh(
    new RoundedBoxGeometry(0.16, 0.068, 0.27, 4, 0.032),
    new THREE.MeshStandardMaterial({ color: '#1b202d', roughness: 0.36, metalness: 0.24 }),
  );
  mouseBody.position.y = 0.032;
  mouseBody.castShadow = true;
  mouseGroup.add(mouseBody);

  const scrollWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.024, 16), aluminumMat);
  scrollWheel.rotation.z = Math.PI / 2;
  scrollWheel.position.set(0, 0.064, -0.065);
  mouseGroup.add(scrollWheel);

  const mouseLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.024, 0.004, 0.008),
    new THREE.MeshBasicMaterial({ color: '#38bdf8', toneMapped: false }),
  );
  mouseLed.position.set(0, 0.068, -0.02);
  mouseGroup.add(mouseLed);

  // =========================================================================
  // 6. WARM BRASS ARTICULATED DESK LAMP (CASTING COZY GOLDEN POOL OF LIGHT)
  // =========================================================================
  const lampGroup = new THREE.Group();
  lampGroup.position.set(-2.08, 0.0, -0.26);
  lampGroup.rotation.y = 0.42;
  scene.add(lampGroup);

  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.048, 32), matteBlackMat);
  lampBase.position.y = 0.024;
  lampBase.castShadow = true;
  lampBase.receiveShadow = true;
  lampGroup.add(lampBase);

  const lampBaseRing = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.009, 12, 48), brassMat);
  lampBaseRing.rotation.x = Math.PI / 2;
  lampBaseRing.position.y = 0.044;
  lampGroup.add(lampBaseRing);

  // Lower articulated brass arm
  const lowerArm = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.78, 16), brassMat);
  lowerArm.position.set(-0.08, 0.41, -0.04);
  lowerArm.rotation.z = 0.24;
  lowerArm.castShadow = true;
  lampGroup.add(lowerArm);

  // Brass elbow joint
  const elbowJoint = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.06, 20), brassMat);
  elbowJoint.rotation.x = Math.PI / 2;
  elbowJoint.position.set(-0.17, 0.78, -0.04);
  lampGroup.add(elbowJoint);

  // Upper articulated brass arm reaching gracefully over desk
  const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.92, 16), brassMat);
  upperArm.position.set(0.16, 1.12, -0.02);
  upperArm.rotation.z = -0.78;
  upperArm.castShadow = true;
  lampGroup.add(upperArm);

  // Lamp Shade Head Assembly
  const shadePivot = new THREE.Group();
  shadePivot.position.set(0.51, 1.43, 0.0);
  shadePivot.rotation.z = 0.56;
  lampGroup.add(shadePivot);

  const shadeCap = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.068, 0.1, 24), brassMat);
  shadeCap.position.y = 0.06;
  shadePivot.add(shadeCap);

  const shadeOuter = new THREE.Mesh(
    new THREE.ConeGeometry(0.26, 0.3, 32, 1, true),
    new THREE.MeshStandardMaterial({
      color: '#171a22',
      roughness: 0.34,
      metalness: 0.65,
      side: THREE.FrontSide,
    }),
  );
  shadeOuter.position.y = -0.1;
  shadeOuter.castShadow = true;
  shadePivot.add(shadeOuter);

  const shadeInnerMat = new THREE.MeshStandardMaterial({
    color: '#f5b864',
    emissive: '#ff9d3b',
    emissiveIntensity: 0.9,
    roughness: 0.28,
    metalness: 0.72,
    side: THREE.BackSide,
  });
  const shadeInner = new THREE.Mesh(new THREE.ConeGeometry(0.254, 0.295, 32, 1, true), shadeInnerMat);
  shadeInner.position.y = -0.1;
  shadePivot.add(shadeInner);

  const bulbMat = new THREE.MeshBasicMaterial({ color: '#fff3d1', toneMapped: false });
  const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 20, 16), bulbMat);
  lampBulb.position.y = -0.12;
  shadePivot.add(lampBulb);

  // Real Cozy Golden SpotLight + Warm Fill PointLight
  const lampSpot = new THREE.SpotLight('#ffb259', 18, 7.2, 0.74, 0.72, 1.45);
  lampSpot.position.set(-1.55, 1.35, -0.12);
  lampSpot.target.position.set(-0.88, 0.0, 0.26);
  lampSpot.castShadow = true;
  lampSpot.shadow.mapSize.set(1024, 1024);
  lampSpot.shadow.bias = -0.0006;
  lampSpot.shadow.normalBias = 0.02;
  scene.add(lampSpot);
  scene.add(lampSpot.target);

  const lampFill = new THREE.PointLight('#ffa044', 2.4, 3.6, 1.85);
  lampFill.position.set(-1.5, 1.18, -0.05);
  scene.add(lampFill);

  // =========================================================================
  // 7. CERAMIC COFFEE MUG + CORK COASTER + RISING STEAM PARTICLES
  // =========================================================================
  const mugGroup = new THREE.Group();
  mugGroup.position.set(-1.38, 0.0, 0.44);
  mugGroup.rotation.y = 0.55;
  scene.add(mugGroup);

  const coaster = new THREE.Mesh(
    new THREE.CylinderGeometry(0.19, 0.195, 0.016, 28),
    new THREE.MeshStandardMaterial({ color: '#8f623d', roughness: 0.88, metalness: 0.02 }),
  );
  coaster.position.y = 0.008;
  coaster.receiveShadow = true;
  mugGroup.add(coaster);

  const mugGeo = lathe([
    [0.0, 0.016],
    [0.125, 0.016],
    [0.138, 0.04],
    [0.142, 0.25],
    [0.138, 0.272],
    [0.122, 0.272],
    [0.118, 0.23],
    [0.0, 0.23],
  ], 32);
  const mugBody = new THREE.Mesh(
    mugGeo,
    new THREE.MeshStandardMaterial({ color: '#ebe3d5', roughness: 0.34, metalness: 0.06 }),
  );
  mugBody.castShadow = true;
  mugBody.receiveShadow = true;
  mugGroup.add(mugBody);

  // Terracotta accent glaze lower band on mug
  const mugBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.141, 0.135, 0.075, 32, 1, true),
    new THREE.MeshStandardMaterial({ color: '#9c4c2f', roughness: 0.58, metalness: 0.04 }),
  );
  mugBand.position.y = 0.062;
  mugGroup.add(mugBand);

  const mugHandle = new THREE.Mesh(
    new THREE.TorusGeometry(0.072, 0.018, 12, 24, Math.PI * 1.15),
    new THREE.MeshStandardMaterial({ color: '#ebe3d5', roughness: 0.36 }),
  );
  mugHandle.position.set(0.135, 0.155, 0);
  mugHandle.rotation.z = -Math.PI * 0.58;
  mugGroup.add(mugHandle);

  const espresso = new THREE.Mesh(
    new THREE.CircleGeometry(0.12, 24),
    new THREE.MeshStandardMaterial({ color: '#24130a', roughness: 0.14, metalness: 0.1 }),
  );
  espresso.rotation.x = -Math.PI / 2;
  espresso.position.y = 0.238;
  mugGroup.add(espresso);

  // Rising Coffee Steam Wisps
  const steamTex = makeSoftParticleTexture('rgba(255,246,235,0.42)', 'rgba(255,246,235,0)');
  const steamParticles = [];
  const steamGroup = new THREE.Group();
  steamGroup.position.set(-1.38, 0.26, 0.44);
  scene.add(steamGroup);

  for (let i = 0; i < 12; i++) {
    const mat = new THREE.SpriteMaterial({
      map: steamTex,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    const phase = i / 12;
    steamParticles.push({ sprite, phase, seed: i * 1.73 });
    steamGroup.add(sprite);
  }

  // =========================================================================
  // 8. DUAL BOOKSHELF STUDIO SPEAKERS (LEFT & RIGHT)
  // =========================================================================
  function createStudioSpeaker(side) {
    const sp = new THREE.Group();
    sp.position.set(side * 1.92, 0.0, -0.68);
    sp.rotation.y = -side * 0.26;

    // Isolation foam wedge pad
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.042, 0.44), matteBlackMat);
    pad.position.y = 0.021;
    pad.castShadow = true;
    sp.add(pad);

    // Walnut wood enclosure
    const cab = new THREE.Mesh(new RoundedBoxGeometry(0.45, 0.72, 0.42, 3, 0.018), walnutMat);
    cab.position.y = 0.40;
    cab.castShadow = true;
    cab.receiveShadow = true;
    sp.add(cab);

    // Matte charcoal recessed front baffle
    const baffle = new THREE.Mesh(new RoundedBoxGeometry(0.41, 0.68, 0.02, 2, 0.01), matteBlackMat);
    baffle.position.set(0, 0.40, 0.205);
    sp.add(baffle);

    // Signature Amber-Gold Kevlar Woofer Cone
    const wooferRing = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.016, 12, 32), darkMetalMat);
    wooferRing.position.set(0, 0.27, 0.218);
    sp.add(wooferRing);

    const wooferCone = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.04, 0.04, 28, 1, true),
      new THREE.MeshStandardMaterial({ color: '#d9822b', roughness: 0.42, metalness: 0.22, side: THREE.DoubleSide }),
    );
    wooferCone.rotation.x = Math.PI / 2;
    wooferCone.position.set(0, 0.27, 0.205);
    sp.add(wooferCone);

    const dustCap = new THREE.Mesh(new THREE.SphereGeometry(0.042, 16, 12), matteBlackMat);
    dustCap.scale.z = 0.45;
    dustCap.position.set(0, 0.27, 0.205);
    sp.add(dustCap);

    // Silk dome tweeter + brass trim ring
    const tweeterRing = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.008, 12, 28), brassMat);
    tweeterRing.position.set(0, 0.55, 0.218);
    sp.add(tweeterRing);

    const tweeterDome = new THREE.Mesh(new THREE.SphereGeometry(0.042, 16, 12), darkMetalMat);
    tweeterDome.scale.z = 0.4;
    tweeterDome.position.set(0, 0.55, 0.215);
    sp.add(tweeterDome);

    // Warm status LED
    const spLed = new THREE.Mesh(
      new THREE.CircleGeometry(0.008, 12),
      new THREE.MeshBasicMaterial({ color: '#f59e0b', toneMapped: false }),
    );
    spLed.position.set(0.15, 0.68, 0.218);
    sp.add(spLed);

    return sp;
  }

  scene.add(createStudioSpeaker(-1));
  scene.add(createStudioSpeaker(1));

  // =========================================================================
  // 9. 3D SMARTPHONE ON ALUMINUM CHARGING STAND (e-Absen Sebelas Mobile UI)
  // =========================================================================
  const texLoader = new THREE.TextureLoader();
  const phoneTexCache = new Map();
  const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);

  function loadCoverTexture(url, targetAspect, onLoadCb) {
    if (phoneTexCache.has(url)) {
      onLoadCb?.();
      return phoneTexCache.get(url);
    }
    const tex = texLoader.load(url, (loaded) => {
      const img = loaded.image;
      if (img && img.width && img.height && targetAspect) {
        const imgAspect = img.width / img.height;
        if (imgAspect > targetAspect) {
          const scale = targetAspect / imgAspect;
          loaded.repeat.set(scale, 1);
          loaded.offset.set((1 - scale) * 0.5, 0);
        } else {
          const scale = imgAspect / targetAspect;
          loaded.repeat.set(1, scale);
          loaded.offset.set(0, 1 - scale);
        }
      }
      onLoadCb?.();
    });
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    phoneTexCache.set(url, tex);
    return tex;
  }

  const phoneRig = new THREE.Group();
  phoneRig.position.set(1.48, 0.0, 0.26);
  phoneRig.rotation.y = -0.44;
  scene.add(phoneRig);

  // CNC Brushed Aluminum Charging Stand
  const standBase = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.032, 0.42, 3, 0.012), aluminumMat);
  standBase.position.y = 0.016;
  standBase.castShadow = true;
  standBase.receiveShadow = true;
  phoneRig.add(standBase);

  const standLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.006, 0.012),
    new THREE.MeshBasicMaterial({ color: '#34d399', toneMapped: false }),
  );
  standLed.position.set(0, 0.033, 0.18);
  phoneRig.add(standLed);

  const standArm = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.52, 0.028, 2, 0.008), aluminumMat);
  standArm.position.set(0, 0.26, -0.06);
  standArm.rotation.x = -0.24;
  standArm.castShadow = true;
  phoneRig.add(standArm);

  const standLip = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.024, 0.09, 2, 0.008), darkMetalMat);
  standLip.position.set(0, 0.078, 0.055);
  standLip.rotation.x = -0.22;
  phoneRig.add(standLip);

  // Brushed Titanium Smartphone
  const phoneGroup = new THREE.Group();
  phoneGroup.position.set(0, 0.50, 0.01);
  phoneGroup.rotation.x = -0.22;
  phoneRig.add(phoneGroup);

  const pW = 0.44;
  const pH = 0.90;
  const pD = 0.042;
  const titaniumMat = new THREE.MeshStandardMaterial({ color: '#454c5e', roughness: 0.22, metalness: 0.9 });
  const phoneChassis = new THREE.Mesh(new RoundedBoxGeometry(pW, pH, pD, 5, 0.048), titaniumMat);
  phoneChassis.castShadow = true;
  phoneChassis.receiveShadow = true;
  phoneGroup.add(phoneChassis);

  const phoneBezel = new THREE.Mesh(new THREE.PlaneGeometry(pW - 0.026, pH - 0.026), bezelGlassMat);
  phoneBezel.position.z = pD * 0.5 + 0.001;
  phoneGroup.add(phoneBezel);

  const pScrW = pW - 0.054;
  const pScrH = pH - 0.054;
  let phoneTextureReady = false;
  const phoneScreenMat = new THREE.MeshBasicMaterial({
    map: loadCoverTexture('./images/projects/project-akhir.png', pScrW / pScrH, () => {
      phoneTextureReady = true;
    }),
    toneMapped: false,
  });
  const phoneScreenMesh = new THREE.Mesh(new THREE.PlaneGeometry(pScrW, pScrH), phoneScreenMat);
  phoneScreenMesh.position.z = pD * 0.5 + 0.003;
  phoneScreenMesh.name = 'phone-screen';
  phoneGroup.add(phoneScreenMesh);

  // Dynamic Island pill
  const island = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.026), bezelGlassMat);
  island.position.set(0, pScrH * 0.5 - 0.036, pD * 0.5 + 0.005);
  phoneGroup.add(island);

  // Side titanium power button
  const phoneBtn = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.11, 0.016), titaniumMat);
  phoneBtn.position.set(pW * 0.5 + 0.004, 0.12, 0);
  phoneGroup.add(phoneBtn);

  // Gentle screen accent light on phone stand
  const phoneGlow = new THREE.PointLight('#38bdf8', 0.65, 1.5, 2.0);
  phoneGlow.position.set(1.36, 0.56, 0.54);
  scene.add(phoneGlow);

  // =========================================================================
  // 10. WARM FLOATING STUDIO DUST MOTES
  // =========================================================================
  const dustCount = 56;
  const dustPos = new Float32Array(dustCount * 3);
  const dustBase = [];
  for (let i = 0; i < dustCount; i++) {
    const x = (Math.random() - 0.5) * 6.2;
    const y = 0.25 + Math.random() * 2.55;
    const z = -1.2 + Math.random() * 2.8;
    dustPos[i * 3] = x;
    dustPos[i * 3 + 1] = y;
    dustPos[i * 3 + 2] = z;
    dustBase.push([x, y, z, Math.random() * Math.PI * 2]);
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({
    map: makeSoftParticleTexture('rgba(255, 214, 153, 0.78)', 'rgba(255, 214, 153, 0)'),
    size: 0.055,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  scene.add(dustPoints);

  // =========================================================================
  // RAYCASTING, POINTER PARALLAX & INTERACTIVE HOTSPOTS
  // =========================================================================
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2(99, 99);
  let ptrX = 0;
  let ptrY = 0;
  let hoveredTarget = null; // 'monitor' | 'phone' | 'lamp' | null

  const monitorTargets = [screenMesh, monChassis, monBezel];
  const phoneTargets = [phoneScreenMesh, phoneChassis, standBase];
  const lampTargets = [shadeOuter, shadeInner, lampBulb, lampBase];

  function updateHover() {
    if (activeView === 'monitor' || activeView === 'fullscreen') {
      if (hoveredTarget !== null) {
        hoveredTarget = null;
        canvas.style.cursor = 'default';
        onHoverChange(null);
      }
      return;
    }

    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects([...monitorTargets, ...phoneTargets, ...lampTargets], false);
    let next = null;
    if (hits.length) {
      const obj = hits[0].object;
      if (monitorTargets.includes(obj)) next = 'monitor';
      else if (phoneTargets.includes(obj)) next = 'phone';
      else if (lampTargets.includes(obj)) next = 'lamp';
    }
    if (next !== hoveredTarget) {
      hoveredTarget = next;
      canvas.style.cursor = next ? 'pointer' : 'default';
      onHoverChange(next);
      redrawMonitor(true);
    }
  }

  let pointerDownX = 0;
  let pointerDownY = 0;

  canvas.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
    const ny = -((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 + 1;
    pointerNdc.set(nx, ny);
    ptrX = nx;
    ptrY = -ny;
    updateHover();
  });

  canvas.addEventListener('pointerdown', (e) => {
    pointerDownX = e.clientX;
    pointerDownY = e.clientY;
  });

  canvas.addEventListener('click', (e) => {
    if (Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY) > 10) return;
    if (activeView === 'monitor' || activeView === 'fullscreen') return;
    updateHover();
    if (hoveredTarget === 'monitor') {
      onMonitorClick();
    } else if (hoveredTarget === 'phone') {
      onPhoneClick();
    } else if (hoveredTarget === 'lamp') {
      toggleLamp();
    }
  });

  let blinkState = true;
  function redrawMonitor(force = false) {
    if (!force && (activeView === 'monitor' || activeView === 'fullscreen')) return;
    drawMonitorOSPreview(osCtx, 1280, 720, {
      lang: currentLang,
      hovered: hoveredTarget === 'monitor' && activeView === 'desk',
      blink: blinkState,
    });
    osScreenTex.needsUpdate = true;
  }

  function toggleLamp() {
    lampOn = !lampOn;
    bulbMat.color.set(lampOn ? '#fff3d1' : '#3a342c');
    shadeInnerMat.emissiveIntensity = lampOn ? 0.9 : 0.04;
    return lampOn;
  }

  function setView(mode, { instant = false } = {}) {
    if (!CAMERA_VIEWS[mode]) return;
    activeView = mode;
    if (instant) {
      curPos.copy(CAMERA_VIEWS[mode].pos);
      curTarget.copy(CAMERA_VIEWS[mode].target);
      curFov = CAMERA_VIEWS[mode].fov;
      camera.position.copy(curPos);
      camera.fov = curFov;
      camera.updateProjectionMatrix();
      camera.lookAt(curTarget);
    }
    if (mode !== 'desk') {
      hoveredTarget = null;
      canvas.style.cursor = 'default';
      onHoverChange(null);
    }
    redrawMonitor(true);
  }

  function setPhoneScreen(url) {
    phoneScreenMat.map = loadCoverTexture(url, pScrW / pScrH);
    phoneScreenMat.needsUpdate = true;
  }

  function setLanguage(lang) {
    currentLang = lang;
    redrawMonitor(true);
  }

  function resize() {
    const w = Math.max(window.innerWidth, 320);
    const h = Math.max(window.innerHeight, 320);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Slight FOV widening on portrait / narrow viewports so full desk fits cleanly
    const baseFov = CAMERA_VIEWS[activeView].fov;
    camera.fov = w < 720 ? baseFov + 10 : curFov;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  // =========================================================================
  // ANIMATION LOOP
  // =========================================================================
  let lastTime = performance.now() / 1000;
  let lastPreviewRedraw = 0;
  let frameCount = 0;
  const goalPos = new THREE.Vector3();
  const goalTarget = new THREE.Vector3();

  function tick() {
    requestAnimationFrame(tick);
    if (document.hidden) return;

    const now = performance.now() / 1000;
    const dt = Math.min(now - lastTime, 0.08);
    lastTime = now;

    // Live WIB clock + blinking cursor update on 3D monitor preview once per 0.8s
    if (now - lastPreviewRedraw > 0.85 && activeView !== 'fullscreen') {
      lastPreviewRedraw = now;
      blinkState = !blinkState;
      redrawMonitor();
    }

    // Smooth critically-damped camera glide + subtle parallax in Desk/Phone views
    const spec = CAMERA_VIEWS[activeView];
    const parallaxScale = reducedMotion ? 0 : activeView === 'desk' ? 1 : activeView === 'phone' ? 0.35 : 0;
    goalPos.set(
      spec.pos.x + ptrX * 0.22 * parallaxScale,
      spec.pos.y - ptrY * 0.11 * parallaxScale,
      spec.pos.z,
    );
    goalTarget.set(
      spec.target.x + ptrX * 0.05 * parallaxScale,
      spec.target.y - ptrY * 0.03 * parallaxScale,
      spec.target.z,
    );

    const smooth = 1 - Math.exp(-5.4 * dt);
    curPos.lerp(goalPos, smooth);
    curTarget.lerp(goalTarget, smooth);

    const targetFov = window.innerWidth < 720 ? spec.fov + 10 : spec.fov;
    curFov = THREE.MathUtils.lerp(curFov, targetFov, smooth);
    if (Math.abs(camera.fov - curFov) > 0.02) {
      camera.fov = curFov;
      camera.updateProjectionMatrix();
    }
    camera.position.copy(curPos);
    camera.lookAt(curTarget);

    // Smooth lamp dimming/brightening
    const targetSpot = lampOn ? 18 : 0.4;
    const targetFill = lampOn ? 2.4 : 0.05;
    lampSpot.intensity = THREE.MathUtils.lerp(lampSpot.intensity, targetSpot, 1 - Math.exp(-8 * dt));
    lampFill.intensity = THREE.MathUtils.lerp(lampFill.intensity, targetFill, 1 - Math.exp(-8 * dt));

    // Gentle living animations
    if (!reducedMotion) {
      // Rising coffee steam puffs
      steamParticles.forEach((sp) => {
        const life = (now * 0.22 + sp.phase) % 1;
        sp.sprite.position.set(
          Math.sin(now * 1.4 + sp.seed) * (0.025 + life * 0.06),
          life * 0.62,
          Math.cos(now * 1.1 + sp.seed) * (0.02 + life * 0.04),
        );
        const s = 0.09 + life * 0.24;
        sp.sprite.scale.set(s, s, 1);
        // Smooth bell curve opacity
        const alpha = Math.sin(life * Math.PI) * 0.24;
        sp.sprite.material.opacity = alpha;
      });

      // Subtle floating dust motes
      const arr = dustGeo.attributes.position.array;
      for (let i = 0; i < dustCount; i++) {
        const [bx, by, bz, ph] = dustBase[i];
        arr[i * 3] = bx + Math.sin(now * 0.35 + ph) * 0.08;
        arr[i * 3 + 1] = by + Math.cos(now * 0.28 + ph * 1.3) * 0.06;
        arr[i * 3 + 2] = bz;
      }
      dustGeo.attributes.position.needsUpdate = true;

      // Subtle shelf brass sculpture slow rotation
      shelfGem.rotation.y = now * 0.4;
      shelfGem.rotation.x = Math.sin(now * 0.3) * 0.15;

      // Monitor breathing LED
      monLedMat.color.setHSL(0.43, 0.72, 0.48 + Math.sin(now * 2.1) * 0.1);
    }

    renderer.render(scene, camera);

    frameCount += 1;
    if (frameCount >= 4 && (phoneTextureReady || frameCount >= 24)) {
      window.__ready = true;
    }
  }
  requestAnimationFrame(tick);

  return {
    setView,
    setPhoneScreen,
    setLanguage,
    toggleLamp,
    getLampState: () => lampOn,
    getView: () => activeView,
    resize,
    renderer,
    scene,
    camera,
  };
}
