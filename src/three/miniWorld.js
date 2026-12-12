// Bruno Simon-inspired Drivable 3D Mini-World Island Playground for Muhammad Irham Bachtiar (@starfollowme)
// Upgraded via /3d:
// - Sculpted Terracotta Island + Custom GLSL Stylized Ocean & Shoreline Foam Shader
// - RoomEnvironment PMREM PBR reflections on Cobalt Cyber-Rover, glass windshield & monuments
// - Drag-to-Orbit + Scroll-Wheel Zoom + Click-to-Drive Autopilot Waypoint + Per-Project 3D Warps
// - Giant Physics Soccer Ball + 3D Goal Post with Confetti Celebration + Spinning Windmill
// - Fixed Signpost geometry & clickability, road labels, shortest-angle warp, and sloped ramp physics

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { canvasTex, rng } from './kit.js';
import {
  addCoastalDioramaDetails,
  addDriftingClouds,
  addStreetlampsAndFlora,
  createCobbleRoadTexture,
  createCorrugatedShutterTexture,
  createCourtStoneTexture,
  createCrystalOceanMaterial,
  createDynamicSkySystem,
  createMarbleTileTexture,
  createRoofShingleTexture,
  createStripedAwningTexture,
  createStudioWindowTexture,
  createUmbrellaTexture,
  createWoodPlankTexture,
  getSeasonGroundTexture,
  SEASON_PRESETS,
  TIME_PRESETS,
} from './worldVisuals.js';
import { createRocketLaunchpad } from './rocketPad.js';
import {
  LIFE,
  setLifeLook,
  setLifeSeason,
  enlivenMaterial,
  enlivenGround,
  createGroundAo,
  addShakeAttribute,
  createShakeSystem,
  createMeadow,
  createButterflies,
  createFireflies,
  createVillagers,
  createChimneySmoke,
} from './lively.js';

export const CAR_SKINS = {
  cobalt: {
    id: 'cobalt',
    label: { id: 'Cobalt Cyber', en: 'Cobalt Cyber' },
    swatch: '#2563eb',
    body: '#2563eb',
    dark: '#1d4ed8',
    stripe: '#fffaf4',
    cage: '#181c26',
    rim: '#f8fafc',
    metal: 0.36,
    rough: 0.2,
  },
  stealth: {
    id: 'stealth',
    label: { id: 'Stealth Matte', en: 'Stealth Matte' },
    swatch: '#18181b',
    body: '#18181b',
    dark: '#09090b',
    stripe: '#00f5ff',
    cage: '#27272a',
    rim: '#38bdf8',
    metal: 0.28,
    rough: 0.56,
  },
  jdm: {
    id: 'jdm',
    label: { id: 'Putih Racing', en: 'Racing White' },
    swatch: '#f8fafc',
    body: '#f8fafc',
    dark: '#dc2626',
    stripe: '#ef4444',
    cage: '#18181b',
    rim: '#fbbf24',
    metal: 0.24,
    rough: 0.16,
  },
  sultan: {
    id: 'sultan',
    label: { id: 'Emas Sultan', en: '24K Gold' },
    swatch: '#eab308',
    body: '#eab308',
    dark: '#b45309',
    stripe: '#18181b',
    cage: '#1c1917',
    rim: '#fef08a',
    metal: 0.88,
    rough: 0.16,
  },
};

export { SEASON_PRESETS, TIME_PRESETS };

export const ISLAND_HALF = 54.0;
const DRIVE_LIMIT = 50.8;

export const ZONE_WARPS = {
  spawn: { x: 0.4, z: 6.2, heading: 0.14, label: { id: 'Spawn Plaza', en: 'Spawn Plaza' } },
  projects: { x: 0.4, z: -17.6, heading: 0.0, label: { id: 'Galeri Proyek', en: 'Projects Gallery' } },
  memes: { x: -28.0, z: -26.0, heading: 0.785, label: { id: 'Museum Meme +62', en: '+62 Meme Museum' } },
  skills: { x: 32.5, z: 2.0, heading: -Math.PI * 0.48, label: { id: 'Taman Keahlian', en: 'Skills Park' } },
  about: { x: -30.0, z: 2.6, heading: Math.PI * 0.48, label: { id: 'Hub Tentang & SMKN 11', en: 'About & Studio Hub' } },
  archive: { x: -12.5, z: 36.2, heading: Math.PI, label: { id: 'Garasi 24 Repo', en: '24-Repo Garage' } },
  contact: { x: 12.5, z: 36.2, heading: Math.PI, label: { id: 'Kotak Pos & Kontak', en: 'Contact Postbox' } },
  dock: { x: 44.0, z: 21.0, heading: -Math.PI / 2, label: { id: 'Dermaga Perahu', en: 'Boat Dock' } },
  rocket: { x: 39.1, z: -28.6, heading: 0.08, label: { id: 'Landasan Roket', en: 'Rocket Launchpad' } },
};

function shortAngleDist(a0, a1) {
  const max = Math.PI * 2;
  const da = (a1 - a0) % max;
  return ((2 * da) % max) - da;
}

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
// HELPER TEXTURES (PLAZA, BRICKS, SIGNS, NAMEPLATES, SOCCER BALL)
// =========================================================================
function createPlazaDecalTexture() {
  return canvasTex(
    1024,
    1024,
    (ctx, w, h) => {
      const cx = w / 2;
      const cy = h / 2;
      ctx.clearRect(0, 0, w, h);

      ctx.fillStyle = '#f9dec0';
      ctx.beginPath();
      ctx.arc(cx, cy, 480, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#dc8e5e';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(cx, cy, 462, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 248, 238, 0.78)';
      ctx.lineWidth = 6;
      ctx.setLineDash([28, 22]);
      ctx.beginPath();
      ctx.arc(cx, cy, 412, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#2563eb';
      const bx = cx - 270;
      const by = cy - 42;
      ctx.beginPath();
      ctx.roundRect(bx, by, 540, 56, 28);
      ctx.fill();

      ctx.fillStyle = '#fffaf4';
      ctx.font = '700 23px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('@STARFOLLOWME · FULL-STACK & MOBILE', cx, by + 29);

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
      ctx.font = '700 17px "JetBrains Mono", monospace';
      ctx.fillText('TURBO + CLICK GROUND TO DRIVE', cx + 30, ky + 74);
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
      ctx.strokeStyle = 'rgba(255,255,255,0.24)';
      ctx.lineWidth = 8;
      ctx.strokeRect(10, 10, w - 20, h - 20);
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
      ctx.fillText(repoName, 28, 98);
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
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 6;
      ctx.strokeRect(8, 8, w - 16, h - 16);
      ctx.fillStyle = textColor;
      const fs = text.length > 18 ? 34 : text.length > 14 ? 38 : 42;
      ctx.font = `800 ${fs}px "Space Grotesk", system-ui, sans-serif`;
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
      ctx.fillStyle = 'rgba(24, 24, 27, 0.78)';
      ctx.beginPath();
      ctx.roundRect(14, 14, w - 28, h - 28, 30);
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 10;
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.font = '700 26px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sub.toUpperCase(), w / 2, 86);
      ctx.fillStyle = '#fffaf4';
      ctx.font = '800 42px "Space Grotesk", system-ui, sans-serif';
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
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, 34, h);
      ctx.fillRect(w - 34, 0, 34, h);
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

function createSoccerBallTexture() {
  return canvasTex(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#fffaf4';
    ctx.fillRect(0, 0, w, h);
    const colors = ['#2563eb', '#ef4444', '#10b981', '#f59e0b'];
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(i * (w / 8), 0, w / 16, h);
    }
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, h * 0.44, w, h * 0.12);
  });
}

function createContactShadowTexture() {
  return canvasTex(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 6, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(20, 12, 28, 0.44)');
    g.addColorStop(0.65, 'rgba(20, 12, 28, 0.2)');
    g.addColorStop(1, 'rgba(20, 12, 28, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

function createRgbUnderglowTexture() {
  return canvasTex(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 8, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    g.addColorStop(0.45, 'rgba(255, 255, 255, 0.55)');
    g.addColorStop(0.8, 'rgba(255, 255, 255, 0.14)');
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

function createHeadlightBeamTexture() {
  return canvasTex(128, 128, (ctx, w, h) => {
    // Tip of ConeGeometry is at UV y=0 (top of canvas), open far end is at y=h (bottom)
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(254, 249, 195, 0.72)');
    g.addColorStop(0.28, 'rgba(254, 240, 138, 0.34)');
    g.addColorStop(0.7, 'rgba(254, 240, 138, 0.08)');
    g.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

function createHeadlightPoolTexture() {
  return canvasTex(128, 128, (ctx, w, h) => {
    // Tapered soft road illumination pool: bright near bumper (bottom y=h), fading forward (top y=0)
    const g = ctx.createRadialGradient(w * 0.5, h * 0.85, 6, w * 0.5, h * 0.62, w * 0.52);
    g.addColorStop(0, 'rgba(254, 249, 195, 0.82)');
    g.addColorStop(0.45, 'rgba(254, 240, 138, 0.35)');
    g.addColorStop(0.85, 'rgba(254, 240, 138, 0.06)');
    g.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

function createStarGeometry() {
  const shape = new THREE.Shape();
  const spikes = 5;
  const outerR = 0.52;
  const innerR = 0.23;
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / spikes - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = -Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

// =========================================================================
// MAIN MINI-WORLD ENGINE FACTORY
// =========================================================================
export function createMiniWorld(
  canvas,
  {
    featuredProjects = [],
    memeGallery = [],
    reducedMotion = false,
    onTelemetry = () => {},
    onPadChange = () => {},
    onTriggerPad = () => {},
    onHoverChange = () => {},
    onSoundEvent = () => {},
    onGoalScored = () => {},
    onStarCollected = () => {},
    onBrickHit = () => {},
    onSpeedPeak = () => {},
    onIslandVisited = () => {},
    onVehicleChange = () => {},
    onSpaceStateChange = () => {},
    onSpaceLandmarkVisited = () => {},
    onAsteroidHit = () => {},
    onReady = () => {},
  } = {},
) {
  const isMobileGpu = window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 860;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = isMobileGpu ? THREE.BasicShadowMap : THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  let currentQuality = isMobileGpu ? 'low' : 'high';
  let adaptiveDprCap = isMobileGpu ? 1.15 : 1.35;
  const getDpr = () => Math.min(window.devicePixelRatio || 1, adaptiveDprCap);
  const maxAniso = isMobileGpu ? 2 : Math.min(renderer.capabilities.getMaxAnisotropy(), 4);

  const scene = new THREE.Scene();
  const FOG_COLOR = '#f4c49c';
  scene.background = new THREE.Color(FOG_COLOR);
  scene.fog = new THREE.Fog(FOG_COLOR, isMobileGpu ? 120 : 135, isMobileGpu ? 255 : 295);

  // Subtle PBR reflections on Desktop; skipped on Mobile GPUs to avoid costly per-pixel PMREM IBL lookups!
  let envRT = null;
  let useEnvMap = !isMobileGpu;
  if (useEnvMap) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    envRT = pmrem.fromScene(new RoomEnvironment(), 0.05);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.44;
    pmrem.dispose();
  }

  const camera = new THREE.PerspectiveCamera(38, 1, 0.5, 540);

  // ---- Dynamic Day / Sunset / Cyber-Night Sky, Stars, Moon & Clouds
  const sunDirVec = new THREE.Vector3(24, 34, 18);
  // Cloud shadows are projected along the sunlight so they also slide over walls & roofs
  LIFE.sunXZ.value.set(sunDirVec.x / sunDirVec.y, sunDirVec.z / sunDirVec.y);
  const { skyDome, skyUniforms, starMat, starField, moonMesh } = createDynamicSkySystem(scene, sunDirVec);
  const moonBasePos = moonMesh.position.clone();
  const { cloudRing, cloudMat, setCloudLook } = addDriftingClouds(scene, sunDirVec, isMobileGpu);

  const hemiLight = new THREE.HemisphereLight('#e0f2fe', '#946b46', 1.08);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#fff4dc', 2.28);
  sunLight.position.copy(sunDirVec);
  sunLight.castShadow = true;
  const shSize = isMobileGpu ? 512 : 1024;
  sunLight.shadow.mapSize.set(shSize, shSize);
  sunLight.shadow.camera.near = 8;
  sunLight.shadow.camera.far = 112;
  const shHalf = isMobileGpu ? 34 : 42;
  sunLight.shadow.camera.left = -shHalf;
  sunLight.shadow.camera.right = shHalf;
  sunLight.shadow.camera.top = shHalf;
  sunLight.shadow.camera.bottom = -shHalf;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.045;
  sunLight.shadow.radius = isMobileGpu ? 1 : 2.2;
  scene.add(sunLight);
  scene.add(sunLight.target);

  const rimFill = new THREE.DirectionalLight('#7dd3fc', 0.56);
  rimFill.position.set(-22, 16, -24);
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
          loaded.offset.set(0, 1 - s);
        }
      }
    });
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    return tex;
  }

  function loadExactTexture(url) {
    const tex = texLoader.load(url);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    return tex;
  }

  // ---- Interactive & Animated RGB Prism Registry
  const interactivePads = [];
  const clickableMeshes = [];
  const staticColliders = [];
  const projectWarpMap = new Map();
  const memeWarpMap = new Map();
  const rgbCycleTargets = []; // { mat, phase, speed, sat, light, emissive }

  function registerRgb(mat, phase = 0, speed = 0.12, sat = 0.92, light = 0.56, emissive = false) {
    rgbCycleTargets.push({ mat, phase, speed, sat, light, emissive });
    return mat;
  }

  function addStaticCollider(x, z, r) {
    staticColliders.push({ x, z, r });
  }

  // =========================================================================
  // 1. LUSH MEDITERRANEAN ISLAND + BAKED VORONOI CRYSTAL OCEAN + COASTAL DIORAMA
  // =========================================================================
  const oceanSegs = isMobileGpu ? 32 : 44;
  const oceanMat = createCrystalOceanMaterial(ISLAND_HALF, isMobileGpu);
  const oceanMesh = new THREE.Mesh(new THREE.PlaneGeometry(600, 600, oceanSegs, oceanSegs), oceanMat);
  const OCEAN_SNAP = 600 / oceanSegs;
  oceanMesh.rotation.x = -Math.PI / 2;
  oceanMesh.position.y = -0.66;
  scene.add(oceanMesh);

  // Layered Natural Coastal Sandstone Cliff Strata + Sandy Beach Shelf (Fast MeshLambertMaterial!)
  const upperCliff = new THREE.Mesh(
    new RoundedBoxGeometry(ISLAND_HALF * 2 + 1.1, 0.9, ISLAND_HALF * 2 + 1.1, 3, 0.42),
    new THREE.MeshLambertMaterial({ color: '#d89b6a' }),
  );
  upperCliff.position.y = -0.47;
  upperCliff.receiveShadow = true;
  scene.add(upperCliff);

  const lowerCliff = new THREE.Mesh(
    new RoundedBoxGeometry(ISLAND_HALF * 2 + 2.2, 1.5, ISLAND_HALF * 2 + 2.2, 3, 0.65),
    new THREE.MeshLambertMaterial({ color: '#b56c44' }),
  );
  lowerCliff.position.y = -1.25;
  scene.add(lowerCliff);

  const sandRim = new THREE.Mesh(
    new RoundedBoxGeometry(ISLAND_HALF * 2 + 4.4, 0.42, ISLAND_HALF * 2 + 4.4, 3, 0.25),
    new THREE.MeshLambertMaterial({ color: '#edd4a7' }),
  );
  sandRim.position.y = -0.78;
  scene.add(sandRim);

  // Main Drivable Lush Meadow & Coastal Sand Top Surface (Click-to-Drive raycast target!)
  const groundMat = new THREE.MeshLambertMaterial({
    map: getSeasonGroundTexture('summer'),
  });
  const groundMesh = new THREE.Mesh(new THREE.PlaneGeometry(ISLAND_HALF * 2, ISLAND_HALF * 2), groundMat);
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.position.y = 0;
  groundMesh.receiveShadow = true;
  scene.add(groundMesh);

  // Organic Shoreline Boulders, Arched Palms, Ocean Lighthouse Islet + Rotating Beam, Pier & Bobbing Sailboat!
  const {
    boat: coastalSailboat,
    palmFrondMat,
    palmFrondInst,
    palmTrunkInst,
    palmNutInst,
    palmSpots,
    isletGrassMat,
    isletSandMat,
    rockInst,
    rockData,
    lighthouseBeamPivot,
    lighthouseBeamMat,
  } = addCoastalDioramaDetails(scene, ISLAND_HALF, addStaticCollider, isMobileGpu);
  const {
    motes: sunMotes,
    moteMat,
    applyBushSeason,
    lampHaloInst,
    lampGlow,
    lampCoords,
    bushPuffInst,
    bushBloomInst,
    bushCoords,
  } = addStreetlampsAndFlora(scene, addStaticCollider, isMobileGpu);

  // Click-to-Drive Waypoint Target Ripple Ring (Animated RGB Prism!)
  const waypointGroup = new THREE.Group();
  waypointGroup.visible = false;
  const wpRingMat = registerRgb(
    new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    0.15,
    0.25,
    0.95,
    0.58,
  );
  const wpRing = new THREE.Mesh(new THREE.RingGeometry(0.58, 0.86, 32), wpRingMat);
  wpRing.rotation.x = -Math.PI / 2;
  wpRing.position.y = 0.04;
  const wpPinMat = registerRgb(new THREE.MeshBasicMaterial({ color: '#38bdf8' }), 0.35, 0.25, 0.95, 0.62);
  const wpPin = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), wpPinMat);
  wpPin.position.y = 0.78;
  waypointGroup.add(wpRing, wpPin);
  scene.add(waypointGroup);

  // Grand Central Plaza Roundabout Decal (Spacious 24m diameter so driving & turning feels effortless!)
  const plazaDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(24.0, 24.0),
    new THREE.MeshLambertMaterial({
      map: createPlazaDecalTexture(),
      transparent: true,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    }),
  );
  plazaDecal.rotation.x = -Math.PI / 2;
  plazaDecal.position.set(0, 0.024, 0.8);
  plazaDecal.receiveShadow = true;
  scene.add(plazaDecal);

  // Wide 2-Lane Travertine Cobblestone Boulevards (Flush-joined to every district courtyard with zero overlap!)
  const sharedRoadTex = createCobbleRoadTexture();
  sharedRoadTex.repeat.set(1, 1.35);
  const sharedRoadMat = new THREE.MeshLambertMaterial({
    map: sharedRoadTex,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  function addRoadStrip(x, z, w, len, rotZ, label, lx, lz) {
    const road = new THREE.Mesh(new THREE.PlaneGeometry(w, len), sharedRoadMat);
    road.rotation.x = -Math.PI / 2;
    road.rotation.z = rotZ;
    road.position.set(x, 0.015, z);
    road.receiveShadow = true;
    scene.add(road);

    if (label) {
      const decal = new THREE.Mesh(
        new THREE.PlaneGeometry(4.4, 1.1),
        new THREE.MeshBasicMaterial({
          map: createSignPlankTexture(label, '#fffaf4', '#9a3412'),
          polygonOffset: true,
          polygonOffsetFactor: -4,
        }),
      );
      decal.rotation.x = -Math.PI / 2;
      decal.position.set(lx, 0.026, lz);
      scene.add(decal);
    }
  }
  addRoadStrip(0.4, -13.6, 8.2, 7.2, 0, 'PROJECTS ↑', 0.4, -13.5);
  addRoadStrip(-18.6, -17.6, 7.2, 30.0, 0.785, 'MEME +62 ↖', -17.0, -16.0);
  addRoadStrip(19.35, 1.6, 8.0, 18.2, Math.PI / 2, 'SKILLS →', 18.8, 1.6);
  addRoadStrip(-18.55, 1.6, 8.0, 16.6, -Math.PI / 2, '← ABOUT', -18.4, 1.6);
  addRoadStrip(0.2, 18.35, 8.2, 16.2, 0, '24 REPOS ↓', 0.2, 18.2);

  const courtTex = createCourtStoneTexture();
  const courtMat = new THREE.MeshLambertMaterial({
    map: courtTex,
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
  addCourtPad(0.4, -30.0, 44, 29);
  addCourtPad(39.0, 2.0, 22, 24);
  addCourtPad(-37.5, 1.8, 22, 20);
  addCourtPad(0, 34.5, 36, 17);

  // =========================================================================
  // 2. SPAWN PLAZA: GIANT 3D "IRHAM" LETTERS, CLICKABLE SIGNPOST & RAMPS
  // =========================================================================
  const letterFrontMat = new THREE.MeshStandardMaterial({ color: '#fffaf4', roughness: 0.34, metalness: 0.05 });
  const letterSideMat = new THREE.MeshStandardMaterial({ color: '#de6b40', roughness: 0.52, metalness: 0.08 });
  const letterAccentSideMat = new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.38, metalness: 0.16 });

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
    // Pivot at the bottom-centre so each letter can hop, squash & stretch in place
    geo.translate(-width / 2, 0, -extrudeSettings.depth / 2);
    const sideMat = ch === 'I' ? letterAccentSideMat : letterSideMat;
    const mesh = new THREE.Mesh(geo, [letterFrontMat, sideMat]);
    mesh.position.set(cursorX + width / 2, 0.06, extrudeSettings.depth / 2);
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
  nameGroup.position.set(-0.2, 0.28, -3.1);
  nameGroup.rotation.y = 0.06;
  nameGroup.scale.setScalar(1.06);

  // Sculpted Travertine Monument Plinth + Animated RGB Prism Light Trim beneath "IRHAM"
  const namePlinth = new THREE.Mesh(
    new RoundedBoxGeometry(totalNameW + 1.5, 0.34, 1.68, 3, 0.08),
    new THREE.MeshStandardMaterial({ color: '#f6ede0', roughness: 0.48 }),
  );
  namePlinth.position.set(0, -0.1, 0.32);
  namePlinth.castShadow = true;
  namePlinth.receiveShadow = true;
  const nameRgbMat = registerRgb(
    new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#38bdf8',
      emissiveIntensity: 1.35,
      roughness: 0.22,
    }),
    0.0,
    0.1,
    0.95,
    0.58,
    true,
  );
  const nameBrassLine = new THREE.Mesh(new THREE.BoxGeometry(totalNameW + 1.56, 0.08, 1.74), nameRgbMat);
  nameBrassLine.position.set(0, 0.04, 0.32);
  nameGroup.add(namePlinth, nameBrassLine);
  scene.add(nameGroup);

  for (let cx = -4.5; cx <= 4.3; cx += 2.15) {
    addStaticCollider(cx, -2.75, 0.98);
  }

  // ---- Clickable Directional Signpost (Planks offset forward so pole NEVER cuts text!)
  const signpost = new THREE.Group();
  signpost.position.set(-9.4, 0, 3.6);
  const woodMat = new THREE.MeshStandardMaterial({ color: '#7c4d32', roughness: 0.85 });
  const postPole = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 4.02, 12), woodMat);
  postPole.position.y = 2.01;
  postPole.castShadow = true;
  postPole.receiveShadow = true;
  signpost.add(postPole);

  const postCap = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), letterFrontMat);
  postCap.position.y = 4.06;
  signpost.add(postCap);

  const postBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.55, 0.26, 12),
    new THREE.MeshStandardMaterial({ color: '#e2c4a8', roughness: 0.85 }),
  );
  postBase.position.y = 0.13;
  postBase.castShadow = true;
  postBase.receiveShadow = true;
  signpost.add(postBase);

  const signSpecs = [
    { text: 'MEME +62 ↖', y: 3.56, rotY: 0.36, color: '#e11d48', warp: 'memes', tip: 'Warp ke Museum Meme +62' },
    { text: 'PROJECTS ↑', y: 3.0, rotY: 0.14, color: '#2563eb', warp: 'projects', tip: 'Warp ke Galeri Proyek' },
    { text: 'SKILLS →', y: 2.44, rotY: -0.2, color: '#10b981', warp: 'skills', tip: 'Warp ke Taman Skills' },
    { text: '← ABOUT', y: 1.88, rotY: 0.28, color: '#f59e0b', warp: 'about', tip: 'Warp ke Studio Tentang' },
    { text: '24 REPOS ↓', y: 1.32, rotY: -0.08, color: '#8b5cf6', warp: 'archive', tip: 'Warp ke Garasi 24 Repo' },
  ];
  const signPlankBackGeo = new RoundedBoxGeometry(2.4, 0.48, 0.14, 2, 0.03);
  const signFaceFront = new THREE.PlaneGeometry(2.32, 0.42);
  signFaceFront.translate(0, 0, 0.075);
  const signFaceBack = new THREE.PlaneGeometry(2.32, 0.42);
  signFaceBack.rotateY(Math.PI);
  signFaceBack.translate(0, 0, -0.075);
  const signDualFaceGeo = mergeGeometries([signFaceFront, signFaceBack], false);
  signFaceFront.dispose();
  signFaceBack.dispose();

  signSpecs.forEach((sp) => {
    const holder = new THREE.Group();
    holder.position.y = sp.y;
    holder.rotation.y = sp.rotY;
    const plankBack = new THREE.Mesh(signPlankBackGeo, woodMat);
    plankBack.position.z = 0.23;
    plankBack.castShadow = !isMobileGpu;
    const plankFace = new THREE.Mesh(
      signDualFaceGeo,
      new THREE.MeshLambertMaterial({ map: createSignPlankTexture(sp.text, sp.color) }),
    );
    plankFace.position.z = 0.23;
    plankFace.userData.warpZone = sp.warp;
    plankFace.userData.hoverTitle = sp.tip;
    clickableMeshes.push(plankFace);
    holder.add(plankBack, plankFace);
    signpost.add(holder);
  });
  scene.add(signpost);
  addStaticCollider(-9.4, 3.6, 0.72);

  // ---- Drivable Jump Ramps (Proper side/back blockers + smooth slope angle!)
  const ramps = [];
  function addJumpRamp(rx, rz, rw, rlen, rh) {
    const rObj = { x: rx, z: rz, w: rw, len: rlen, h: rh, slope: Math.atan2(rh, rlen) };
    ramps.push(rObj);

    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(rlen, 0);
    shape.lineTo(rlen, rh);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: rw, bevelEnabled: false });
    geo.rotateY(Math.PI / 2);
    geo.translate(-rw * 0.5, 0, rlen * 0.5);

    const grp = new THREE.Group();
    grp.position.set(rx, 0, rz);
    const body = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.65 }));
    body.castShadow = true;
    body.receiveShadow = true;
    grp.add(body);

    const slopeLen = Math.hypot(rlen, rh);
    const deck = new THREE.Mesh(
      new THREE.PlaneGeometry(rw - 0.06, slopeLen),
      new THREE.MeshStandardMaterial({
        map: createRampTexture(),
        roughness: 0.52,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
    );
    deck.rotation.x = -Math.PI / 2 + rObj.slope;
    deck.position.set(0, rh * 0.5 + 0.02, 0);
    deck.receiveShadow = true;
    grp.add(deck);
    scene.add(grp);
  }
  addJumpRamp(12.8, -10.8, 4.4, 5.6, 1.25);
  addJumpRamp(18.5, 16.5, 4.4, 5.6, 1.25);

  // =========================================================================
  // 3. MINI SOCCER PLAYGROUND: KICKABLE GIANT BALL + 3D GOAL POST!
  // =========================================================================
  const GOAL = { x: -23.5, z: 24.5, w: 5.4, h: 2.4, d: 2.0 };
  const goalGroup = new THREE.Group();
  goalGroup.position.set(GOAL.x, 0, GOAL.z);
  goalGroup.rotation.y = 0.32; // Angled toward Spawn Plaza!
  const goalPostMat = new THREE.MeshStandardMaterial({ color: '#fffaf4', roughness: 0.25, metalness: 0.2 });
  const netMat = new THREE.MeshBasicMaterial({ color: '#fffaf4', wireframe: true, transparent: true, opacity: 0.38 });

  const leftP = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, GOAL.h, 12), goalPostMat);
  leftP.position.set(-GOAL.w * 0.5, GOAL.h * 0.5, 0);
  leftP.castShadow = true;
  const rightP = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, GOAL.h, 12), goalPostMat);
  rightP.position.set(GOAL.w * 0.5, GOAL.h * 0.5, 0);
  rightP.castShadow = true;
  const crossBar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, GOAL.w + 0.22, 12), goalPostMat);
  crossBar.rotation.z = Math.PI / 2;
  crossBar.position.set(0, GOAL.h, 0);
  crossBar.castShadow = true;
  const netBox = new THREE.Mesh(new THREE.BoxGeometry(GOAL.w - 0.1, GOAL.h - 0.1, GOAL.d, 8, 5, 4), netMat);
  netBox.position.set(0, GOAL.h * 0.5, GOAL.d * 0.5);

  const goalSign = new THREE.Mesh(
    new RoundedBoxGeometry(2.8, 0.55, 0.14, 2, 0.03),
    new THREE.MeshBasicMaterial({ map: createSignPlankTexture('⚽ SCORE A GOAL!', '#10b981', '#fffaf4') }),
  );
  goalSign.position.set(0, GOAL.h + 0.45, 0);
  goalGroup.add(leftP, rightP, crossBar, netBox, goalSign);
  scene.add(goalGroup);

  // Post colliders on left/right goal posts
  const gCos = Math.cos(0.32);
  const gSin = Math.sin(0.32);
  addStaticCollider(GOAL.x - GOAL.w * 0.5 * gCos, GOAL.z + GOAL.w * 0.5 * gSin, 0.45);
  addStaticCollider(GOAL.x + GOAL.w * 0.5 * gCos, GOAL.z - GOAL.w * 0.5 * gSin, 0.45);

  // Giant Kickable Physics Beach/Soccer Ball
  const ballRadius = 0.78;
  const soccerBallMesh = new THREE.Mesh(
    new THREE.SphereGeometry(ballRadius, 24, 18),
    new THREE.MeshStandardMaterial({ map: createSoccerBallTexture(), roughness: 0.3, metalness: 0.08 }),
  );
  soccerBallMesh.castShadow = true;
  soccerBallMesh.receiveShadow = true;
  scene.add(soccerBallMesh);

  const ball = {
    x: -13.5,
    y: ballRadius,
    z: 14.5,
    vx: 0,
    vy: 0,
    vz: 0,
    homeX: -13.5,
    homeZ: 14.5,
    goalCooldown: 0,
  };
  soccerBallMesh.position.set(ball.x, ball.y, ball.z);

  // =========================================================================
  // 4. INTERACTIVE GLOWING FLOOR PADS HELPER
  // =========================================================================
  function createInteractivePad({ id, zone, x, z, w = 3.8, d = 2.1, radius = 2.7, color = '#2563eb', title, sub, type, payload, label, sublabel }) {
    const group = new THREE.Group();
    group.position.set(x, 0.038, z);

    const padMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshBasicMaterial({
        map: createPadTexture(title, sub, color),
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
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
      polygonOffset: true,
      polygonOffsetFactor: -4,
    });
    const ringMesh = new THREE.Mesh(new THREE.RingGeometry(radius * 0.72, radius * 0.82, 36), ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.008;
    group.add(ringMesh);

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

    // Register glowing floor pad ring & floating crystal beacon for smooth RGB prism pulse
    const padPhase = (interactivePads.length * 0.13) % 1;
    registerRgb(ringMat, padPhase, 0.09, 0.92, 0.58);
    registerRgb(beacon.material, padPhase + 0.08, 0.09, 0.92, 0.56, true);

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
    padMesh.userData.hoverTitle = title;
    clickableMeshes.push(padMesh);
    interactivePads.push(padObj);
    return padObj;
  }

  // =========================================================================
  // 5. NORTH ZONE — 8 FEATURED PROJECT 3D SHOWCASE BILLBOARDS + SNBT CRYSTAL ORRERY
  // =========================================================================
  const billboardSlots = [
    // Row 1 (Hero Front Row — RuangSNBT 3D & Portfolio 3D center-stage facing Spawn Plaza!)
    { x: -5.4, z: -21.5, rotY: 0.08, accent: '#06b6d4' },
    { x: 6.2, z: -21.5, rotY: -0.08, accent: '#3b82f6' },
    { x: -16.0, z: -20.2, rotY: 0.24, accent: '#2563eb' },
    { x: 16.8, z: -20.2, rotY: -0.24, accent: '#f59e0b' },
    // Row 2 (Rear Panorama Row)
    { x: -16.0, z: -38.2, rotY: 0.22, accent: '#8b5cf6' },
    { x: -5.4, z: -39.4, rotY: 0.08, accent: '#ec4899' },
    { x: 6.2, z: -39.4, rotY: -0.08, accent: '#0ea5e9' },
    { x: 16.8, z: -38.2, rotY: -0.22, accent: '#10b981' },
  ];

  const steelMat = new THREE.MeshStandardMaterial({ color: '#27272a', roughness: 0.4, metalness: 0.68 });
  const frameWhiteMat = new THREE.MeshStandardMaterial({ color: '#fffaf4', roughness: 0.32, metalness: 0.08 });
  const footingMat = new THREE.MeshStandardMaterial({ color: '#d6baa0', roughness: 0.85 });

  const bwShared = 5.65;
  const bhShared = 3.75;
  const liftYShared = 1.25;
  const bPlinthGeo = new RoundedBoxGeometry(bwShared * 0.88, 0.28, 1.15, 2, 0.06);
  const bPlinthMat = new THREE.MeshStandardMaterial({ color: '#f4ebdc', roughness: 0.56 });
  const bLegGeo = new THREE.CylinderGeometry(0.13, 0.16, liftYShared + 0.32, 10);
  const bBraceGeo = new THREE.CylinderGeometry(0.055, 0.055, 1.25, 6);
  const bHousingGeo = new RoundedBoxGeometry(bwShared, bhShared, 0.4, 2, 0.08);
  const bHousingMat = new THREE.MeshStandardMaterial({ color: '#1e2430', roughness: 0.34, metalness: 0.42 });
  const bTrimGeo = new RoundedBoxGeometry(bwShared - 0.18, bhShared - 0.18, 0.42, 2, 0.05);
  const bCapGeo = new RoundedBoxGeometry(bwShared + 0.14, 0.2, 0.52, 2, 0.05);
  const bLedGeo = new THREE.BoxGeometry(bwShared - 0.8, 0.055, 0.08);
  const bLedMat = new THREE.MeshBasicMaterial({ color: '#fef08a' });
  const bRgbBarGeo = new THREE.BoxGeometry(bwShared - 0.42, 0.06, 0.08);
  const bRgbBarMat = registerRgb(
    new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#38bdf8', emissiveIntensity: 1.5, roughness: 0.2 }),
    0.42,
    0.11,
    0.95,
    0.58,
    true,
  );
  const bScreenGeo = new THREE.PlaneGeometry(bwShared - 0.44, bhShared - 1.04);
  const bPlateGeo = new THREE.PlaneGeometry(bwShared - 0.44, 0.7);
  const bArmGeo = new THREE.BoxGeometry(0.08, 0.08, 0.55);
  const bHoodGeo = new RoundedBoxGeometry(0.46, 0.14, 0.26, 2, 0.04);
  const bSpotGeo = new THREE.ConeGeometry(2.15, 2.9, 12, 1, true);
  const bSpotMat = new THREE.MeshBasicMaterial({
    map: createHeadlightBeamTexture(),
    color: '#fef08a',
    transparent: true,
    opacity: 0.09,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const billboardNightSpots = [];

  featuredProjects.slice(0, 8).forEach((proj, idx) => {
    const slot = billboardSlots[idx];
    if (!slot) return;
    const boardGroup = new THREE.Group();
    boardGroup.position.set(slot.x, 0, slot.z);
    boardGroup.rotation.y = slot.rotY;

    const bw = bwShared;
    const bh = bhShared;
    const liftY = liftYShared;

    // Stepped Travertine Architectural Plinth Base under Billboard
    const bPlinth = new THREE.Mesh(bPlinthGeo, bPlinthMat);
    bPlinth.position.set(0, 0.14, -0.05);
    bPlinth.castShadow = true;
    bPlinth.receiveShadow = true;
    boardGroup.add(bPlinth);

    for (const lx of [-bw * 0.34, bw * 0.34]) {
      const leg = new THREE.Mesh(bLegGeo, steelMat);
      leg.position.set(lx, (liftY + 0.5) * 0.5, -0.05);
      leg.castShadow = true;
      boardGroup.add(leg);

      // Angled architectural A-frame brace struts
      const brace = new THREE.Mesh(bBraceGeo, steelMat);
      brace.position.set(lx, 0.72, -0.45);
      brace.rotation.x = -0.52;
      boardGroup.add(brace);
    }

    const housing = new THREE.Mesh(bHousingGeo, bHousingMat);
    housing.position.set(0, liftY + bh * 0.5, 0);
    housing.castShadow = true;
    housing.receiveShadow = true;
    boardGroup.add(housing);

    const innerTrim = new THREE.Mesh(bTrimGeo, frameWhiteMat);
    innerTrim.position.set(0, liftY + bh * 0.5, 0.01);
    boardGroup.add(innerTrim);

    const topCap = new THREE.Mesh(
      bCapGeo,
      new THREE.MeshStandardMaterial({ color: slot.accent, roughness: 0.3, metalness: 0.22 }),
    );
    topCap.position.set(0, liftY + bh + 0.05, 0.04);
    topCap.castShadow = true;
    boardGroup.add(topCap);

    // Warm LED Gallery Light Bar + Glowing Bottom RGB Neon Trim!
    const ledStrip = new THREE.Mesh(bLedGeo, bLedMat);
    ledStrip.position.set(0, liftY + bh - 0.05, 0.32);
    const rgbTrim = new THREE.Mesh(bRgbBarGeo, bRgbBarMat);
    rgbTrim.position.set(0, liftY + 0.04, 0.23);
    boardGroup.add(ledStrip, rgbTrim);

    const screenW = bw - 0.44;
    const screenH = bh - 1.04;
    const screenMat = new THREE.MeshBasicMaterial({
      map: loadCoverTexture(proj.image, screenW / screenH),
      toneMapped: false,
    });
    const screenMesh = new THREE.Mesh(bScreenGeo, screenMat);
    screenMesh.position.set(0, liftY + bh * 0.5 + 0.34, 0.235);
    boardGroup.add(screenMesh);

    const plateMesh = new THREE.Mesh(
      bPlateGeo,
      new THREE.MeshBasicMaterial({
        map: createBillboardNameplateTexture(proj.repoName, proj.badge.en, proj.stack),
        toneMapped: false,
      }),
    );
    plateMesh.position.set(0, liftY + 0.54, 0.235);
    boardGroup.add(plateMesh);

    for (const fx of [-1.5, 1.5]) {
      const arm = new THREE.Mesh(bArmGeo, steelMat);
      arm.position.set(fx, liftY + bh + 0.18, 0.24);
      boardGroup.add(arm);
      const hood = new THREE.Mesh(bHoodGeo, steelMat);
      hood.position.set(fx, liftY + bh + 0.16, 0.52);
      hood.rotation.x = 0.35;
      boardGroup.add(hood);
    }

    // Soft Additive Gallery Wash Cone (visible at Night so billboards glow subtly like a tech expo!)
    const nightWash = new THREE.Mesh(bSpotGeo, bSpotMat);
    nightWash.position.set(0, liftY + bh - 1.15, 0.65);
    nightWash.rotation.x = -0.14;
    nightWash.visible = false;
    boardGroup.add(nightWash);
    billboardNightSpots.push(nightWash);

    scene.add(boardGroup);

    const forward = new THREE.Vector3(0, 0, 3.45).applyAxisAngle(new THREE.Vector3(0, 1, 0), slot.rotY);
    const padX = slot.x + forward.x;
    const padZ = slot.z + forward.z;
    const pad = createInteractivePad({
      id: `proj-${proj.repoName}`,
      zone: 'projects',
      x: padX,
      z: padZ,
      w: 3.45,
      d: 1.68,
      radius: 2.55,
      color: slot.accent,
      title: proj.repoName,
      sub: 'ENTER · INSPECT',
      type: 'project',
      payload: proj.repoName,
      label: proj.title,
      sublabel: { id: 'Buka Dokumentasi & Live Demo', en: 'Open Docs & Live Demo' },
    });

    // Save exact per-project warp coordinates facing the billboard!
    projectWarpMap.set(proj.repoName, {
      x: padX,
      z: padZ,
      heading: slot.rotY,
    });

    screenMesh.userData.pad = pad;
    housing.userData.pad = pad;
    plateMesh.userData.pad = pad;
    screenMesh.userData.hoverGroup = screenMesh;
    plateMesh.userData.hoverGroup = screenMesh;
    screenMesh.userData.hoverTitle = `Buka Proyek: ${proj.repoName}`;
    plateMesh.userData.hoverTitle = `Buka Proyek: ${proj.repoName}`;
    // Only raycast lightweight 2-tri PlaneGeometry meshes (NOT 400-tri RoundedBox housing!)
    clickableMeshes.push(screenMesh, plateMesh);

    const leftPost = new THREE.Vector3(-bw * 0.34, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), slot.rotY);
    const rightPost = new THREE.Vector3(bw * 0.34, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), slot.rotY);
    addStaticCollider(slot.x + leftPost.x, slot.z + leftPost.z, 0.88);
    addStaticCollider(slot.x + rightPost.x, slot.z + rightPost.z, 0.88);
  });

  // ---- Centerpiece North Court Monument: "SNBT 3D CRYSTAL ORRERY" (Tribute to latihan-snbt-3d!)
  const snbtOrrery = new THREE.Group();
  snbtOrrery.position.set(0.4, 0, -30.4);
  const orreryBase1 = new THREE.Mesh(
    new THREE.CylinderGeometry(2.55, 2.78, 0.24, 24),
    new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.32, metalness: 0.45 }),
  );
  orreryBase1.position.y = 0.12;
  orreryBase1.receiveShadow = true;
  const orreryBase2 = new THREE.Mesh(
    new THREE.CylinderGeometry(1.9, 2.1, 0.24, 24),
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.28, metalness: 0.5 }),
  );
  orreryBase2.position.y = 0.36;
  orreryBase2.castShadow = true;
  const orreryRingMat = registerRgb(
    new THREE.MeshStandardMaterial({ color: '#22d3ee', emissive: '#06b6d4', emissiveIntensity: 1.8, roughness: 0.2 }),
    0.25,
    0.14,
    0.96,
    0.6,
    true,
  );
  const orreryFloorRing = new THREE.Mesh(new THREE.TorusGeometry(2.22, 0.06, 8, 36), orreryRingMat);
  orreryFloorRing.rotation.x = Math.PI / 2;
  orreryFloorRing.position.y = 0.26;
  const orreryOrbitRingA = new THREE.Mesh(new THREE.TorusGeometry(1.88, 0.045, 8, 36), orreryRingMat);
  orreryOrbitRingA.position.y = 2.35;
  orreryOrbitRingA.rotation.x = Math.PI / 2 - 0.18;
  const orreryOrbitRingB = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.035, 8, 32), orreryRingMat);
  orreryOrbitRingB.position.y = 2.35;
  orreryOrbitRingB.rotation.set(0.55, 0.4, 0);

  const snbtCrystalGeo = new THREE.OctahedronGeometry(0.32, 0);
  const orreryCore = new THREE.Mesh(
    snbtCrystalGeo,
    new THREE.MeshStandardMaterial({ color: '#67e8f9', emissive: '#06b6d4', emissiveIntensity: 1.6, metalness: 0.25, roughness: 0.14 }),
  );
  orreryCore.scale.set(1.45, 2.25, 1.45);
  orreryCore.position.y = 2.35;

  // 7 Jewel-Toned Orbiting Subtest Crystals (PU, PPU, PBM, LBI, LBE, PK, PM)
  const snbtSubtestColors = ['#22d3ee', '#3b82f6', '#10b981', '#fbbf24', '#a855f7', '#f97316', '#f472b6'];
  const orreryCrystals = [];
  const orreryOrbitGroup = new THREE.Group();
  orreryOrbitGroup.position.y = 2.35;
  snbtSubtestColors.forEach((hex, idx) => {
    const cMat = new THREE.MeshStandardMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: 0.95,
      metalness: 0.22,
      roughness: 0.18,
    });
    const crystal = new THREE.Mesh(snbtCrystalGeo, cMat);
    const a = (idx / 7) * Math.PI * 2;
    crystal.scale.set(0.85, 1.48, 0.85);
    crystal.position.set(Math.cos(a) * 1.88, Math.sin(a * 2) * 0.28, Math.sin(a) * 1.88);
    orreryOrbitGroup.add(crystal);
    orreryCrystals.push({ mesh: crystal, angle: a, idx });
  });

  const orreryPlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 0.62),
    new THREE.MeshBasicMaterial({
      map: createSignPlankTexture('RUANG SNBT 3D · 7 SUBTES', '#0e7490', '#ecfeff'),
      toneMapped: false,
      side: THREE.DoubleSide,
    }),
  );
  orreryPlaque.position.set(0, 0.88, 2.32);
  orreryPlaque.rotation.x = -0.22;
  const snbtPadRef = {
    type: 'project',
    payload: 'latihan-snbt-3d',
    label: { id: 'RuangSNBT 3D — Peta 7 Kristal', en: 'RuangSNBT 3D — 7 Crystal Hub' },
  };
  orreryPlaque.userData.pad = snbtPadRef;
  orreryPlaque.userData.hoverGroup = snbtOrrery;
  orreryPlaque.userData.hoverTitle = '🔮 Buka Proyek Terbaru: RuangSNBT 3D (4.375 Soal)';
  clickableMeshes.push(orreryPlaque);

  snbtOrrery.add(orreryBase1, orreryBase2, orreryFloorRing, orreryOrbitRingA, orreryOrbitRingB, orreryCore, orreryOrbitGroup, orreryPlaque);
  scene.add(snbtOrrery);
  addStaticCollider(0.4, -30.4, 2.75);

  // =========================================================================
  // 6. EAST ZONE — TECH STACK & SKILLS PARK + SPINNING WINDMILL
  // =========================================================================
  const animatedOrnaments = [];

  const skillsPad = createInteractivePad({
    id: 'zone-skills',
    zone: 'skills',
    x: 32.5,
    z: 2.0,
    w: 4.4,
    d: 2.4,
    radius: 3.2,
    color: '#10b981',
    title: 'TECH STACK',
    sub: 'ENTER · SKILLS',
    type: 'drawer',
    payload: 'skills',
    label: { id: 'Keahlian & Tech Stack', en: 'Tech Stack & Skills' },
    sublabel: { id: 'Lihat 4 Domain Engineering', en: 'Inspect 4 Engineering Domains' },
  });

  const towerConfigs = [
    { x: 39.5, z: -7.2, color: '#38bdf8', name: 'FRONTEND', h: 3.4, kind: 'frontend' },
    { x: 44.5, z: -0.5, color: '#ef4444', name: 'BACKEND', h: 4.1, kind: 'backend' },
    { x: 44.2, z: 6.8, color: '#10b981', name: 'MOBILE', h: 3.7, kind: 'mobile' },
    { x: 38.8, z: 11.4, color: '#8b5cf6', name: 'WORKFLOW', h: 3.2, kind: 'workflow' },
  ];

  towerConfigs.forEach((tc, i) => {
    const tg = new THREE.Group();
    tg.position.set(tc.x, 0, tc.z);

    // Sculpted Two-Tier Octagonal Marble & Slate Monument Pedestal
    const plinthLow = new THREE.Mesh(
      new THREE.CylinderGeometry(1.65, 1.82, 0.28, 8),
      new THREE.MeshStandardMaterial({ color: '#f5ecdf', roughness: 0.52 }),
    );
    plinthLow.position.y = 0.14;
    plinthLow.castShadow = true;
    plinthLow.receiveShadow = true;
    const plinthTop = new THREE.Mesh(
      new THREE.CylinderGeometry(1.25, 1.38, 0.32, 8),
      new THREE.MeshStandardMaterial({ color: '#27272a', roughness: 0.38, metalness: 0.45 }),
    );
    plinthTop.position.y = 0.42;
    plinthTop.castShadow = true;
    tg.add(plinthLow, plinthTop);

    const colMat = new THREE.MeshStandardMaterial({
      color: tc.color,
      roughness: 0.24,
      metalness: 0.3,
    });
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.92, tc.h, 8), colMat);
    col.position.y = 0.58 + tc.h * 0.5;
    col.castShadow = true;
    col.receiveShadow = true;
    col.userData.pad = skillsPad;
    col.userData.hoverTitle = `Buka Domain: ${tc.name}`;
    clickableMeshes.push(col);
    tg.add(col);

    // Glowing RGB Prism Energy Collar Rings crowning the Monument Column
    const glowMat = registerRgb(
      new THREE.MeshStandardMaterial({
        color: tc.color,
        emissive: tc.color,
        emissiveIntensity: 1.45,
        roughness: 0.2,
      }),
      i * 0.22,
      0.11,
      0.95,
      0.56,
      true,
    );
    const capRing = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.08, 10, 24), glowMat);
    capRing.rotation.x = Math.PI / 2;
    capRing.position.y = 0.58 + tc.h;
    const capSlate = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.82, 0.22, 8), steelMat);
    capSlate.position.y = 0.58 + tc.h + 0.1;
    tg.add(capRing, capSlate);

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
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 1.2), new THREE.MeshBasicMaterial({ color: '#6ee7b7' }));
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

    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 0.56),
      new THREE.MeshBasicMaterial({ map: createSignPlankTexture(tc.name, '#18181b', tc.color), toneMapped: false }),
    );
    plaque.position.set(0, 1.32, 0.98);
    tg.add(plaque);

    scene.add(tg);
    addStaticCollider(tc.x, tc.z, 1.65);
  });

  // Animated Mediterranean Stone & Timber Coastal Windmill on North-East Ridge
  const windmill = new THREE.Group();
  windmill.position.set(32.0, 0, -23.5);
  windmill.rotation.y = -0.45;

  const wmTimberMat = new THREE.MeshStandardMaterial({ color: '#6b4226', roughness: 0.8 });
  const wmStoneMat = new THREE.MeshStandardMaterial({ color: '#f5ebdc', roughness: 0.74 });
  const wmShingleMat = new THREE.MeshStandardMaterial({
    map: createRoofShingleTexture('#c85a32', '#953a1d'),
    roughness: 0.62,
  });
  const wmSailClothMat = new THREE.MeshStandardMaterial({
    color: '#fffbf0',
    roughness: 0.65,
    side: THREE.DoubleSide,
  });

  // Stepped circular stone foundation plinth
  const wmPlinth = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.35, 0.45, 14), wmStoneMat);
  wmPlinth.position.y = 0.22;
  wmPlinth.castShadow = true;
  wmPlinth.receiveShadow = true;

  const wmTower = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.62, 5.7, 14), wmStoneMat);
  wmTower.position.y = 3.15;
  wmTower.castShadow = true;
  wmTower.receiveShadow = true;

  // Decorative dark timber reinforcement bands & arched wooden doorway
  const wmBandLow = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.46, 0.16, 14), wmTimberMat);
  wmBandLow.position.y = 2.05;
  const wmBandHigh = new THREE.Mesh(new THREE.CylinderGeometry(1.16, 1.2, 0.16, 14), wmTimberMat);
  wmBandHigh.position.y = 4.3;

  const wmDoorFrame = new THREE.Mesh(new RoundedBoxGeometry(0.86, 1.42, 0.28, 2, 0.06), wmTimberMat);
  wmDoorFrame.position.set(0, 1.12, 1.46);
  const wmDoorWarm = new THREE.Mesh(
    new RoundedBoxGeometry(0.62, 1.2, 0.12, 2, 0.04),
    new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.7 }),
  );
  wmDoorWarm.position.set(0, 1.1, 1.56);

  // Circular timber observation balcony & wooden posts
  const wmBalcony = new THREE.Mesh(new THREE.CylinderGeometry(1.72, 1.62, 0.18, 16), wmTimberMat);
  wmBalcony.position.y = 2.88;
  wmBalcony.castShadow = true;
  const wmRail = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.055, 8, 24), wmTimberMat);
  wmRail.rotation.x = Math.PI / 2;
  wmRail.position.y = 3.45;
  for (let p = 0; p < 8; p++) {
    const ang = (p / 8) * Math.PI * 2;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.58, 6), wmTimberMat);
    post.position.set(Math.cos(ang) * 1.6, 3.18, Math.sin(ang) * 1.6);
    windmill.add(post);
  }

  // Conical terracotta shingle roof + brass spire
  const wmRoof = new THREE.Mesh(new THREE.ConeGeometry(1.38, 1.65, 14), wmShingleMat);
  wmRoof.position.y = 6.75;
  wmRoof.castShadow = true;
  const wmFinial = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), new THREE.MeshStandardMaterial({ color: '#eab308', metalness: 0.8, roughness: 0.25 }));
  wmFinial.position.y = 7.62;

  // Detailed wooden-lattice + stretched cream canvas windmill sails!
  const wmRotor = new THREE.Group();
  wmRotor.position.set(0, 5.18, 1.15);
  const wmAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.55, 10), wmTimberMat);
  wmAxle.rotation.x = Math.PI / 2;
  const wmHub = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), steelMat);
  wmHub.position.z = 0.22;
  wmRotor.add(wmAxle, wmHub);
  for (let b = 0; b < 4; b++) {
    const bladePivot = new THREE.Group();
    bladePivot.rotation.z = (b * Math.PI) / 2;
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.95, 0.1), wmTimberMat);
    spar.position.set(0, 1.48, 0.22);
    spar.castShadow = true;
    const sailCloth = new THREE.Mesh(new THREE.BoxGeometry(0.58, 2.2, 0.03), wmSailClothMat);
    sailCloth.position.set(0.32, 1.68, 0.24);
    sailCloth.rotation.y = 0.14;
    sailCloth.castShadow = true;
    bladePivot.add(spar, sailCloth);
    for (let r = 0; r < 5; r++) {
      const rung = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.045, 0.05), wmTimberMat);
      rung.position.set(0.32, 0.72 + r * 0.46, 0.22);
      bladePivot.add(rung);
    }
    wmRotor.add(bladePivot);
  }
  windmill.add(wmPlinth, wmTower, wmBandLow, wmBandHigh, wmDoorFrame, wmDoorWarm, wmBalcony, wmRail, wmRoof, wmFinial, wmRotor);
  scene.add(windmill);
  addStaticCollider(32.0, -23.5, 2.25);

  // =========================================================================
  // 7. WEST ZONE — ABOUT & SMKN 11 BANDUNG MODERN ARCHITECT'S STUDIO VILLA
  // =========================================================================
  const aboutPad = createInteractivePad({
    id: 'zone-about',
    zone: 'about',
    x: -30.0,
    z: 2.6,
    w: 4.4,
    d: 2.4,
    radius: 3.2,
    color: '#f59e0b',
    title: 'ABOUT & STORY',
    sub: 'ENTER · BIO',
    type: 'drawer',
    payload: 'about',
    label: { id: 'Tentang Irham & SMKN 11 Bandung', en: 'About Irham & SMKN 11 Bandung' },
    sublabel: { id: 'Profil & Perjalanan Teknis', en: 'Bio & Engineering Timeline' },
  });

  const studioGroup = new THREE.Group();
  studioGroup.position.set(-40.5, 0, 1.2);
  studioGroup.rotation.y = 0.25;

  const villaWoodMat = new THREE.MeshStandardMaterial({ map: createWoodPlankTexture('#a06942', '#7c4c2b'), roughness: 0.74 });
  const villaStuccoMat = new THREE.MeshStandardMaterial({ color: '#fdf8f0', roughness: 0.62 });
  const villaTrimMat = new THREE.MeshStandardMaterial({ color: '#27272a', roughness: 0.38, metalness: 0.48 });

  // Stepped Stone Terrace Foundation + Entrance Steps
  const studioTerrace = new THREE.Mesh(new RoundedBoxGeometry(7.6, 0.34, 6.2, 3, 0.07), wmStoneMat);
  studioTerrace.position.set(0, 0.17, 0.25);
  studioTerrace.castShadow = true;
  studioTerrace.receiveShadow = true;
  studioGroup.add(studioTerrace);

  const studioStep = new THREE.Mesh(new RoundedBoxGeometry(2.2, 0.16, 0.75, 2, 0.04), wmStoneMat);
  studioStep.position.set(-1.6, 0.08, 3.55);
  studioGroup.add(studioStep);

  // Main Stucco Villa Volume + Warm Timber Accent Wing
  const studioWalls = new THREE.Mesh(new RoundedBoxGeometry(6.4, 3.45, 4.7, 3, 0.12), villaStuccoMat);
  studioWalls.position.y = 2.02;
  studioWalls.castShadow = true;
  studioWalls.receiveShadow = true;
  studioWalls.userData.pad = aboutPad;
  studioWalls.userData.hoverTitle = 'Buka Profil & SMKN 11 Bandung';
  clickableMeshes.push(studioWalls);
  studioGroup.add(studioWalls);

  // Vertical Architectural Wood Louver Slats on Left Facade
  for (let l = 0; l < 6; l++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.11, 3.2, 0.18), villaWoodMat);
    slat.position.set(-3.02 + l * 0.24, 2.02, 2.38);
    slat.castShadow = true;
    studioGroup.add(slat);
  }

  // Pitched Terracotta Shingle Roof + Exposed Timber Pergola Rafters
  const roof = new THREE.Mesh(new RoundedBoxGeometry(7.35, 0.38, 5.75, 3, 0.09), wmShingleMat);
  roof.position.set(0, 3.92, 0.05);
  roof.rotation.z = -0.085;
  roof.castShadow = true;
  roof.receiveShadow = true;
  studioGroup.add(roof);

  const roofFascia = new THREE.Mesh(new RoundedBoxGeometry(7.42, 0.14, 5.82, 2, 0.03), villaTrimMat);
  roofFascia.position.set(0, 3.74, 0.05);
  roofFascia.rotation.z = -0.085;
  studioGroup.add(roofFascia);

  // Front Timber Pergola Beams extending over entrance!
  for (let r = -2.6; r <= 2.6; r += 1.04) {
    const rafter = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 1.35), villaWoodMat);
    rafter.position.set(r, 3.48, 2.72);
    rafter.castShadow = true;
    studioGroup.add(rafter);
  }

  // Recessed Panoramic Illuminated Developer Studio Window (Dual Code Monitors inside!)
  const winFrame = new THREE.Mesh(new RoundedBoxGeometry(3.25, 1.72, 0.22, 2, 0.04), villaTrimMat);
  winFrame.position.set(1.22, 2.06, 2.34);
  studioGroup.add(winFrame);

  const studioWin = new THREE.Mesh(
    new THREE.PlaneGeometry(3.0, 1.48),
    new THREE.MeshBasicMaterial({ map: createStudioWindowTexture(), toneMapped: false }),
  );
  studioWin.position.set(1.22, 2.06, 2.46);
  studioWin.userData.pad = aboutPad;
  studioWin.userData.hoverTitle = 'Buka Profil & SMKN 11 Bandung';
  clickableMeshes.push(studioWin);
  studioGroup.add(studioWin);

  // Crafted Timber Entrance Door + Brass Handle + Warm Porch Sconce Lantern
  const doorFrame = new THREE.Mesh(new RoundedBoxGeometry(1.36, 2.34, 0.2, 2, 0.04), villaTrimMat);
  doorFrame.position.set(-1.55, 1.5, 2.34);
  const door = new THREE.Mesh(new RoundedBoxGeometry(1.12, 2.16, 0.12, 2, 0.04), villaWoodMat);
  door.position.set(-1.55, 1.48, 2.42);
  const handle = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), new THREE.MeshStandardMaterial({ color: '#fbbf24', metalness: 0.85, roughness: 0.2 }));
  handle.position.set(-1.16, 1.42, 2.5);
  const porchLamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 10, 10),
    new THREE.MeshStandardMaterial({ color: '#fef9c3', emissive: '#fbbf24', emissiveIntensity: 1.9 }),
  );
  porchLamp.position.set(-0.68, 2.45, 2.46);
  studioGroup.add(doorFrame, door, handle, porchLamp);

  // Manicured Planter Box with Shrubs along the Villa Window
  const planterBox = new THREE.Mesh(new RoundedBoxGeometry(3.15, 0.44, 0.62, 2, 0.05), new THREE.MeshStandardMaterial({ color: '#c87246', roughness: 0.78 }));
  planterBox.position.set(1.22, 0.54, 2.78);
  planterBox.castShadow = true;
  studioGroup.add(planterBox);
  const hedgeMat = new THREE.MeshStandardMaterial({ color: '#589c4d', roughness: 0.78 });
  for (let h = -1.05; h <= 1.05; h += 0.7) {
    const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.36, 1), hedgeMat);
    bush.position.set(1.22 + h, 0.9, 2.78);
    bush.castShadow = true;
    studioGroup.add(bush);
  }

  // Rooftop Monolith Sign "SMKN 11 BANDUNG · RPL" (1 backing + 1 plane = 2 calls instead of 6!)
  const smkSign = new THREE.Mesh(new RoundedBoxGeometry(5.1, 0.88, 0.24, 2, 0.05), steelMat);
  smkSign.position.set(0, 4.74, 1.45);
  smkSign.castShadow = true;
  const smkSignFace = new THREE.Mesh(
    new THREE.PlaneGeometry(4.92, 0.74),
    new THREE.MeshBasicMaterial({ map: createSignPlankTexture('SMKN 11 BANDUNG · RPL', '#18181b', '#fbbf24'), toneMapped: false }),
  );
  smkSignFace.position.set(0, 4.74, 1.58);
  studioGroup.add(smkSign, smkSignFace);

  // Brick chimney on the back slope (its smoke puffs are animated by the living-world layer)
  const chimneyMat = new THREE.MeshStandardMaterial({ color: '#b65a3c', roughness: 0.82 });
  const chimney = new THREE.Mesh(new RoundedBoxGeometry(0.62, 1.15, 0.62, 2, 0.05), chimneyMat);
  chimney.position.set(2.3, 4.38, -1.3);
  chimney.castShadow = true;
  chimney.receiveShadow = true;
  const chimneyCap = new THREE.Mesh(new RoundedBoxGeometry(0.8, 0.14, 0.8, 2, 0.03), villaTrimMat);
  chimneyCap.position.set(2.3, 4.98, -1.3);
  chimneyCap.castShadow = true;
  studioGroup.add(chimney, chimneyCap);

  const dishGroup = new THREE.Group();
  dishGroup.position.set(-2.1, 4.5, -1.25);
  const dishStem = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.7, 10), steelMat);
  const dishBowl = new THREE.Mesh(
    new THREE.ConeGeometry(0.65, 0.35, 16, 1, true),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', side: THREE.DoubleSide, roughness: 0.4 }),
  );
  dishBowl.position.set(0.15, 0.45, 0);
  dishBowl.rotation.z = -0.75;
  dishGroup.add(dishStem, dishBowl);
  studioGroup.add(dishGroup);
  animatedOrnaments.push({ mesh: dishGroup, baseY: 4.5, phase: 0, spin: 0.7, noBob: true });

  const ghStand = new THREE.Group();
  ghStand.position.set(4.85, 0, 2.1);
  ghStand.rotation.y = -0.35;
  const ghPlinth = new THREE.Mesh(new RoundedBoxGeometry(2.2, 0.28, 0.9, 2, 0.05), wmStoneMat);
  ghPlinth.position.y = 0.14;
  const ghFrame = new THREE.Mesh(new RoundedBoxGeometry(3.25, 2.18, 0.22, 2, 0.06), villaTrimMat);
  ghFrame.position.y = 1.75;
  ghFrame.castShadow = true;
  const ghImg = new THREE.Mesh(
    new THREE.PlaneGeometry(2.96, 1.88),
    new THREE.MeshBasicMaterial({ map: loadCoverTexture('./images/projects/ss-starfollowme.png', 2.96 / 1.88), toneMapped: false }),
  );
  ghImg.position.set(0, 1.75, 0.12);
  ghImg.userData.pad = aboutPad;
  ghImg.userData.hoverTitle = 'Buka Profil GitHub @starfollowme';
  clickableMeshes.push(ghImg);
  const ghPost = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.9, 10), steelMat);
  ghPost.position.y = 0.55;
  ghStand.add(ghPlinth, ghFrame, ghImg, ghPost);
  studioGroup.add(ghStand);

  scene.add(studioGroup);
  addStaticCollider(-40.5, 1.2, 3.85);

  // =========================================================================
  // 8. SOUTH ZONE — 24-REPO CYBER-WORKSHOP GARAGE & HERITAGE CONTACT GAZEBO
  // =========================================================================
  const archivePad = createInteractivePad({
    id: 'zone-archive',
    zone: 'archive',
    x: -12.5,
    z: 36.2,
    w: 4.4,
    d: 2.3,
    radius: 3.1,
    color: '#8b5cf6',
    title: '24 REPOS',
    sub: 'ENTER · ARCHIVE',
    type: 'drawer',
    payload: 'archive',
    label: { id: 'Arsip Lengkap 24 Repositori', en: 'All 24 GitHub Repositories' },
    sublabel: { id: 'Cari & Filter Katalog GitHub', en: 'Search & Filter Repository Catalog' },
  });

  const garage = new THREE.Group();
  garage.position.set(-12.5, 0, 29.5);

  const gApron = new THREE.Mesh(new RoundedBoxGeometry(7.2, 0.24, 5.4, 2, 0.06), wmStoneMat);
  gApron.position.y = 0.12;
  gApron.receiveShadow = true;
  garage.add(gApron);

  const gBody = new THREE.Mesh(
    new RoundedBoxGeometry(6.3, 3.45, 4.5, 3, 0.12),
    new THREE.MeshStandardMaterial({ color: '#f3eadc', roughness: 0.62 }),
  );
  gBody.position.y = 1.94;
  gBody.castShadow = true;
  gBody.receiveShadow = true;
  gBody.userData.pad = archivePad;
  gBody.userData.hoverTitle = 'Buka Katalog 24 Repositori';
  clickableMeshes.push(gBody);
  garage.add(gBody);

  // Industrial Stepped Roof Parapet + Accent Stripe
  const gRoof = new THREE.Mesh(new RoundedBoxGeometry(6.85, 0.42, 5.05, 3, 0.08), villaTrimMat);
  gRoof.position.y = 3.72;
  gRoof.castShadow = true;
  const gNeonBar = new THREE.Mesh(
    new THREE.BoxGeometry(6.4, 0.12, 0.14),
    registerRgb(
      new THREE.MeshStandardMaterial({ color: '#a78bfa', emissive: '#8b5cf6', emissiveIntensity: 1.6 }),
      0.65,
      0.13,
      0.95,
      0.58,
      true,
    ),
  );
  gNeonBar.position.set(0, 3.55, 2.48);
  garage.add(gRoof, gNeonBar);

  // Recessed Steel Portal Frame + Corrugated Metal Roll-Up Shutter
  const shutterFrame = new THREE.Mesh(new RoundedBoxGeometry(4.2, 2.55, 0.26, 2, 0.04), villaTrimMat);
  shutterFrame.position.set(0, 1.48, 2.22);
  const shutter = new THREE.Mesh(
    new THREE.PlaneGeometry(3.84, 2.34),
    new THREE.MeshStandardMaterial({ map: createCorrugatedShutterTexture(), roughness: 0.42, metalness: 0.55 }),
  );
  shutter.position.set(0, 1.46, 2.36);
  garage.add(shutterFrame, shutter);

  // Striped Workshop Cafe Awning + Steel Support Brackets
  const awning = new THREE.Mesh(
    new RoundedBoxGeometry(4.65, 0.16, 1.25, 2, 0.04),
    new THREE.MeshStandardMaterial({ map: createStripedAwningTexture('#7c3aed', '#fffaf4'), roughness: 0.52 }),
  );
  awning.position.set(0, 2.86, 2.75);
  awning.rotation.x = -0.26;
  awning.castShadow = true;
  garage.add(awning);
  for (const ax of [-2.15, 2.15]) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.05, 6), steelMat);
    rod.position.set(ax, 3.06, 2.66);
    rod.rotation.x = -0.82;
    garage.add(rod);
  }

  // Cozy Workshop Props outside Garage: Stacked Wooden Crates & Spare Tires!
  const crateMat = new THREE.MeshStandardMaterial({ map: createWoodPlankTexture('#b67b4b', '#865229'), roughness: 0.78 });
  const c1 = new THREE.Mesh(new RoundedBoxGeometry(0.75, 0.75, 0.75, 2, 0.04), crateMat);
  c1.position.set(-2.65, 0.6, 2.58);
  c1.castShadow = true;
  const c2 = new THREE.Mesh(new RoundedBoxGeometry(0.58, 0.58, 0.58, 2, 0.04), crateMat);
  c2.position.set(-2.62, 1.26, 2.54);
  c2.rotation.y = 0.35;
  c2.castShadow = true;
  const spareTireMat = new THREE.MeshStandardMaterial({ color: '#1e2430', roughness: 0.85 });
  for (let t = 0; t < 2; t++) {
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.13, 10, 18), spareTireMat);
    tire.rotation.x = Math.PI / 2;
    tire.position.set(2.65, 0.36 + t * 0.25, 2.58);
    tire.castShadow = true;
    garage.add(tire);
  }
  garage.add(c1, c2);

  const gSign = new THREE.Mesh(new RoundedBoxGeometry(4.6, 0.88, 0.22, 2, 0.05), steelMat);
  gSign.position.set(0, 4.44, 1.65);
  gSign.castShadow = true;
  const gSignFace = new THREE.Mesh(
    new THREE.PlaneGeometry(4.42, 0.74),
    new THREE.MeshBasicMaterial({ map: createSignPlankTexture('24 REPO GARAGE', '#18181b', '#c4b5fd'), toneMapped: false }),
  );
  gSignFace.position.set(0, 4.44, 1.77);
  garage.add(gSign, gSignFace);

  scene.add(garage);
  addStaticCollider(-12.5, 29.5, 3.6);

  // ---- Heritage Contact Postbox Landmark + Cozy Timber Park Bench
  const contactPad = createInteractivePad({
    id: 'zone-contact',
    zone: 'contact',
    x: 12.5,
    z: 36.2,
    w: 4.4,
    d: 2.3,
    radius: 3.1,
    color: '#2563eb',
    title: 'CONTACT',
    sub: 'ENTER · MAILBOX',
    type: 'drawer',
    payload: 'contact',
    label: { id: 'Kontak & Pesan Privat', en: 'Contact & Private Feedback' },
    sublabel: { id: 'Email, GitHub & Kotak Pesan Privat', en: 'Direct Email, GitHub & Private Inbox' },
  });

  const postbox = new THREE.Group();
  postbox.position.set(12.5, 0, 29.5);

  // Stepped Octagonal Stone Dais
  const pbDais1 = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.45, 0.22, 8), wmStoneMat);
  pbDais1.position.y = 0.11;
  pbDais1.receiveShadow = true;
  const pbDais2 = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.85, 0.24, 8), wmStoneMat);
  pbDais2.position.y = 0.34;
  pbDais2.castShadow = true;
  pbDais2.receiveShadow = true;
  postbox.add(pbDais1, pbDais2);

  const pbPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 1.75, 16), villaTrimMat);
  pbPillar.position.y = 1.28;
  pbPillar.castShadow = true;
  const pbCollar = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.055, 8, 20), new THREE.MeshStandardMaterial({ color: '#eab308', metalness: 0.8, roughness: 0.25 }));
  pbCollar.rotation.x = Math.PI / 2;
  pbCollar.position.y = 2.05;
  postbox.add(pbPillar, pbCollar);

  // True Sculpted Curved-Top Heritage Cobalt Mailbox (Lightweight Glossy PBR!)
  const cobaltBoxMat = new THREE.MeshStandardMaterial({
    color: '#2563eb',
    roughness: 0.22,
    metalness: 0.32,
  });
  const pbBaseBox = new THREE.Mesh(new RoundedBoxGeometry(1.62, 0.85, 2.38, 3, 0.1), cobaltBoxMat);
  pbBaseBox.position.y = 2.48;
  pbBaseBox.castShadow = true;
  const pbVault = new THREE.Mesh(new THREE.CylinderGeometry(0.81, 0.81, 2.36, 20, 1, false, 0, Math.PI), cobaltBoxMat);
  pbVault.rotation.z = Math.PI / 2;
  pbVault.rotation.y = Math.PI / 2;
  pbVault.position.y = 2.86;
  pbVault.castShadow = true;
  [pbBaseBox, pbVault].forEach((m) => {
    m.userData.pad = contactPad;
    m.userData.hoverTitle = 'Buka Kontak & Kirim Feedback Privat';
    clickableMeshes.push(m);
  });
  postbox.add(pbBaseBox, pbVault);

  // Brass Mail Slot Bezel + Front Letter Flap
  const mailSlot = new THREE.Mesh(
    new RoundedBoxGeometry(1.16, 0.24, 0.14, 2, 0.04),
    new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.25, metalness: 0.82 }),
  );
  mailSlot.position.set(0, 2.94, 1.18);
  const mailSlit = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 0.06), villaTrimMat);
  mailSlit.position.set(0, 2.94, 1.24);
  postbox.add(mailSlot, mailSlit);

  const flagPivot = new THREE.Group();
  flagPivot.position.set(0.86, 2.6, 0.35);
  const flagRod = new THREE.Mesh(
    new THREE.BoxGeometry(0.09, 1.05, 0.09),
    new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.36 }),
  );
  flagRod.position.y = 0.52;
  const flagTip = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.36, 0.52),
    new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.36 }),
  );
  flagTip.position.set(0, 0.92, 0.2);
  flagPivot.add(flagRod, flagTip);
  postbox.add(flagPivot);

  const envMesh = new THREE.Mesh(new RoundedBoxGeometry(1.2, 0.8, 0.12, 2, 0.03), frameWhiteMat);
  envMesh.position.y = 4.45;
  envMesh.castShadow = true;
  postbox.add(envMesh);
  animatedOrnaments.push({ mesh: envMesh, baseY: 4.45, phase: 2.1, spin: 1.15 });

  // Cozy Timber & Wrought-Iron Park Bench beside the Postbox!
  const bench = new THREE.Group();
  bench.position.set(3.25, 0, -0.4);
  bench.rotation.y = -0.45;
  const seatSlat = new THREE.Mesh(new RoundedBoxGeometry(1.9, 0.12, 0.58, 2, 0.03), villaWoodMat);
  seatSlat.position.y = 0.52;
  seatSlat.castShadow = true;
  const backSlat = new THREE.Mesh(new RoundedBoxGeometry(1.9, 0.44, 0.1, 2, 0.03), villaWoodMat);
  backSlat.position.set(0, 0.88, -0.26);
  backSlat.rotation.x = -0.18;
  backSlat.castShadow = true;
  for (const bx of [-0.75, 0.75]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.52, 0.52), villaTrimMat);
    leg.position.set(bx, 0.26, 0);
    bench.add(leg);
  }
  bench.add(seatSlat, backSlat);
  postbox.add(bench);

  scene.add(postbox);
  addStaticCollider(12.5, 29.5, 2.25);

  // =========================================================================
  // 8B. NORTH-WEST ZONE — "MUSEUM MEME +62" OPEN-AIR GOLD GALLERY PAVILION
  // =========================================================================
  const museumOriginX = -35.5;
  const museumOriginZ = -33.5;
  const museumRotY = 0.785; // 45 deg — aligns dead-straight with the wide NW boulevard!

  const memeMuseumPad = createInteractivePad({
    id: 'zone-memes',
    zone: 'memes',
    x: ZONE_WARPS.memes.x,
    z: ZONE_WARPS.memes.z,
    w: 4.3,
    d: 2.15,
    radius: 3.1,
    color: '#e11d48',
    title: 'MEME +62',
    sub: 'ENTER · MUSEUM HD',
    type: 'meme',
    payload: 'bergizi-hd',
    label: { id: 'Museum Meme +62 (8 Koleksi HD)', en: '+62 Meme Museum (8 HD Exhibits)' },
    sublabel: { id: 'Lihat 8 Meme HD', en: 'View 8 HD Memes' },
  });

  const museumGroup = new THREE.Group();
  museumGroup.position.set(museumOriginX, 0, museumOriginZ);
  museumGroup.rotation.y = museumRotY;

  const marbleMat = new THREE.MeshStandardMaterial({ color: '#fbf6ee', roughness: 0.36, metalness: 0.06 });
  const marbleFloorMat = new THREE.MeshStandardMaterial({
    map: createMarbleTileTexture(),
    roughness: 0.34,
    metalness: 0.08,
  });
  const antiqueGoldMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.22, metalness: 0.82 });
  const brightGoldMat = new THREE.MeshStandardMaterial({ color: '#fde047', roughness: 0.18, metalness: 0.88 });
  const velvetRedMat = new THREE.MeshStandardMaterial({ color: '#be123c', roughness: 0.72, metalness: 0.06 });
  const velvetDarkMat = new THREE.MeshStandardMaterial({ color: '#3b0712', roughness: 0.65 });

  // Grand Veined Marble Exhibition Amphitheater + 2-Step Classical Front Stairs + Red Velvet Runner
  const terraceBase = new THREE.Mesh(new RoundedBoxGeometry(20.6, 0.22, 12.6, 3, 0.06), marbleFloorMat);
  terraceBase.position.set(0.3, 0.1, 0.7);
  terraceBase.receiveShadow = true;
  museumGroup.add(terraceBase);

  const stairStep = new THREE.Mesh(new RoundedBoxGeometry(4.4, 0.12, 0.68, 2, 0.04), marbleMat);
  stairStep.position.set(0, 0.06, 7.05);
  stairStep.receiveShadow = true;
  museumGroup.add(stairStep);

  const carpetRunner = new THREE.Mesh(
    new PlaneGeometryCompat(3.5, 11.4),
    velvetRedMat,
  );
  function PlaneGeometryCompat(w, d) {
    return new THREE.BoxGeometry(w, 0.04, d);
  }
  carpetRunner.position.set(0, 0.22, 2.0);
  carpetRunner.receiveShadow = true;
  museumGroup.add(carpetRunner);

  for (const trimX of [-1.82, 1.82]) {
    const carpetGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.045, 11.4), antiqueGoldMat);
    carpetGoldTrim.position.set(trimX, 0.225, 2.0);
    museumGroup.add(carpetGoldTrim);
  }

  // Sculpted Terracotta Classical Garden Urns with Cypress Shrubs flanking the Red Carpet!
  const urnMat = new THREE.MeshStandardMaterial({ color: '#c87246', roughness: 0.68 });
  const urnLeafMat = new THREE.MeshStandardMaterial({ color: '#4c8b4f', roughness: 0.75 });
  for (const ux of [-2.85, 2.85]) {
    const urnBase = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.24, 0.62, 12), urnMat);
    urnBase.position.set(ux, 0.52, 6.25);
    urnBase.castShadow = true;
    const urnRim = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.06, 8, 16), antiqueGoldMat);
    urnRim.rotation.x = Math.PI / 2;
    urnRim.position.set(ux, 0.82, 6.25);
    const urnBush = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.15, 9), urnLeafMat);
    urnBush.position.set(ux, 1.38, 6.25);
    urnBush.castShadow = true;
    museumGroup.add(urnBase, urnRim, urnBush);
  }

  // Classical Fluted Beaux-Arts Columns & Pediment Cornice above the 3 Hero Masterpieces
  for (const colX of [-5.25, 5.25]) {
    const colPlinth = new THREE.Mesh(new RoundedBoxGeometry(1.02, 0.36, 1.02, 2, 0.06), marbleMat);
    colPlinth.position.set(colX, 0.36, -2.15);
    colPlinth.castShadow = true;
    const colCollar = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 8, 16), antiqueGoldMat);
    colCollar.rotation.x = Math.PI / 2;
    colCollar.position.set(colX, 0.56, -2.15);

    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 4.45, 16), marbleMat);
    pillar.position.set(colX, 2.75, -2.15);
    pillar.castShadow = true;

    const capital = new THREE.Mesh(new RoundedBoxGeometry(0.78, 0.24, 0.78, 2, 0.05), antiqueGoldMat);
    capital.position.set(colX, 5.0, -2.15);
    museumGroup.add(colPlinth, colCollar, pillar, capital);
  }

  const archBeam = new THREE.Mesh(new RoundedBoxGeometry(11.8, 0.38, 0.74, 3, 0.07), marbleMat);
  archBeam.position.set(0, 5.22, -2.15);
  archBeam.castShadow = true;
  const corniceGold = new THREE.Mesh(new RoundedBoxGeometry(12.1, 0.14, 0.86, 2, 0.04), antiqueGoldMat);
  corniceGold.position.set(0, 5.44, -2.15);
  museumGroup.add(archBeam, corniceGold);

  const museumMarqueeBack = new THREE.Mesh(new RoundedBoxGeometry(7.6, 0.88, 0.26, 2, 0.06), antiqueGoldMat);
  museumMarqueeBack.position.set(0, 5.76, -1.95);
  museumMarqueeBack.castShadow = true;
  const museumMarquee = new THREE.Mesh(
    new THREE.PlaneGeometry(7.35, 0.74),
    new THREE.MeshBasicMaterial({
      map: createSignPlankTexture('★ MUSEUM MEME +62 ★', '#18181b', '#fde047'),
      toneMapped: false,
    }),
  );
  museumMarquee.position.set(0, 5.76, -1.81);
  museumMarquee.userData.pad = memeMuseumPad;
  museumMarquee.userData.hoverTitle = 'Buka Galeri Museum Meme +62 (HD)';
  clickableMeshes.push(museumMarquee);
  museumGroup.add(museumMarqueeBack, museumMarquee);

  const museumCrown = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), brightGoldMat);
  museumCrown.position.set(0, 6.52, -1.95);
  museumCrown.castShadow = true;
  museumGroup.add(museumCrown);
  animatedOrnaments.push({ mesh: museumCrown, baseY: 6.52, phase: 0.8, spin: 1.5 });

  // Red Velvet Rope Stanchions guarding the 3 Hero Masterpieces
  const stanchionXs = [-4.2, -1.5, 1.5, 4.2];
  stanchionXs.forEach((sx, idx) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.92, 10), antiqueGoldMat);
    post.position.set(sx, 0.62, -0.45);
    post.castShadow = true;
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.08, 12), antiqueGoldMat);
    foot.position.set(sx, 0.2, -0.45);
    const ballTop = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), brightGoldMat);
    ballTop.position.set(sx, 1.12, -0.45);
    museumGroup.add(post, foot, ballTop);

    if (idx < stanchionXs.length - 1) {
      const nextX = stanchionXs[idx + 1];
      const span = nextX - sx;
      const ropeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx, 1.02, -0.45),
        new THREE.Vector3((sx + nextX) * 0.5, 0.78, -0.38),
        new THREE.Vector3(nextX, 1.02, -0.45),
      ]);
      const ropeGeo = new THREE.TubeGeometry(ropeCurve, 14, 0.038, 8, false);
      const ropeMesh = new THREE.Mesh(ropeGeo, velvetRedMat);
      ropeMesh.castShadow = true;
      if (Math.abs(span) > 0.1) museumGroup.add(ropeMesh);
    }
  });

  // Semicircular 8-Slot Museum Layout (3 Hero Pedestal Frames + 5 Flanking Wing Easels — zero overlap!)
  const memeFrameSlots = [
    // 0: Left Hero — Jokowi Cowboy "YARE YARE..."
    { lx: -3.45, lz: -1.65, rotY: 0.2, maxDim: 2.72, hero: true },
    // 1: Center Grand Masterpiece — Restored HD Photo 3 ("Mati dalam keadaan bergizi")
    { lx: 0.0, lz: -2.05, rotY: 0.0, maxDim: 3.22, hero: true },
    // 2: Right Hero — Jokowi Horseback Oil Painting
    { lx: 3.45, lz: -1.65, rotY: -0.2, maxDim: 2.82, hero: true },
    // 3: Left Wing Inner — YNTKTS
    { lx: -6.55, lz: -0.45, rotY: 0.36, maxDim: 2.38, hero: false },
    // 4: Left Wing Outer — Bahlil "SANTAI DULU KANDA..."
    { lx: -8.65, lz: 2.35, rotY: 0.56, maxDim: 2.15, hero: false },
    // 5: Right Wing Inner — Prabowo "HOREEE.. JOGEDIN AJA"
    { lx: 6.15, lz: -0.65, rotY: -0.36, maxDim: 2.38, hero: false },
    // 6: Right Wing Middle — Jokowi "UH KAGET !"
    { lx: 7.95, lz: 1.85, rotY: -0.52, maxDim: 2.12, hero: false },
    // 7: Right Wing Outer — Jokowi "Selamat berjuang! Sukses ...."
    { lx: 9.25, lz: 4.55, rotY: -0.66, maxDim: 2.22, hero: false },
  ];

  const mCos = Math.cos(museumRotY);
  const mSin = Math.sin(museumRotY);
  const toWorldCoords = (lx, lz) => ({
    wx: museumOriginX + lx * mCos + lz * mSin,
    wz: museumOriginZ - lx * mSin + lz * mCos,
  });

  memeGallery.slice(0, 8).forEach((meme, idx) => {
    const slot = memeFrameSlots[idx];
    if (!slot) return;

    const aspect = meme.aspect || 1;
    let artW;
    let artH;
    if (aspect >= 1) {
      artW = slot.maxDim;
      artH = slot.maxDim / aspect;
    } else {
      artH = slot.maxDim;
      artW = slot.maxDim * aspect;
    }

    const holder = new THREE.Group();
    holder.position.set(slot.lx, 0.17, slot.lz);
    holder.rotation.y = slot.rotY;

    const frameBorder = slot.hero ? 0.34 : 0.24;
    const outerW = artW + frameBorder * 2;
    const outerH = artH + frameBorder * 2;
    const liftY = slot.hero ? 1.05 : 0.92;

    if (slot.hero) {
      // Sculpted Marble Pedestal + Brass Risers
      const ped = new THREE.Mesh(
        new RoundedBoxGeometry(Math.max(1.6, outerW * 0.68), 0.68, 0.82, 3, 0.07),
        marbleMat,
      );
      ped.position.y = 0.34;
      ped.castShadow = true;
      ped.receiveShadow = true;
      holder.add(ped);

      for (const rx of [-outerW * 0.24, outerW * 0.24]) {
        const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.5, 10), antiqueGoldMat);
        riser.position.set(rx, 0.85, 0);
        holder.add(riser);
      }
    } else {
      // Sculpted Gallery A-Frame Easel Legs
      for (const lxLeg of [-outerW * 0.32, outerW * 0.32]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, liftY + outerH * 0.85, 8), woodMat);
        leg.position.set(lxLeg, (liftY + outerH * 0.7) * 0.5, -0.08);
        leg.rotation.z = lxLeg < 0 ? -0.05 : 0.05;
        leg.castShadow = true;
        holder.add(leg);
      }
      const backLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, liftY + outerH * 0.72, 8), woodMat);
      backLeg.position.set(0, (liftY + outerH * 0.58) * 0.5, -0.48);
      backLeg.rotation.x = 0.24;
      backLeg.castShadow = true;
      holder.add(backLeg);
    }

    // Outer Ornate Gold Frame + Inner Gold Lip + Crimson Velvet Matboard
    const goldFrame = new THREE.Mesh(
      new RoundedBoxGeometry(outerW, outerH, slot.hero ? 0.26 : 0.18, 3, 0.06),
      antiqueGoldMat,
    );
    goldFrame.position.set(0, liftY + outerH * 0.5, 0);
    goldFrame.castShadow = true;
    goldFrame.receiveShadow = true;
    holder.add(goldFrame);

    const velvetMatBoard = new THREE.Mesh(
      new THREE.BoxGeometry(artW + 0.12, artH + 0.12, 0.05),
      velvetDarkMat,
    );
    velvetMatBoard.position.set(0, liftY + outerH * 0.5, slot.hero ? 0.12 : 0.08);
    holder.add(velvetMatBoard);

    const canvasMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(artW, artH),
      new THREE.MeshBasicMaterial({
        map: loadExactTexture(meme.image),
        toneMapped: false,
      }),
    );
    canvasMesh.position.set(0, liftY + outerH * 0.5, slot.hero ? 0.155 : 0.112);
    holder.add(canvasMesh);

    // Brass Museum Plaque under each frame
    const plaqueW = Math.min(outerW * 0.92, 2.45);
    const plaqueMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(plaqueW, 0.42),
      new THREE.MeshBasicMaterial({
        map: createSignPlankTexture(meme.shortLabel, '#18181b', '#fde047'),
        toneMapped: false,
      }),
    );
    plaqueMesh.position.set(0, liftY - 0.24, slot.hero ? 0.43 : 0.12);
    holder.add(plaqueMesh);

    // Overhead Gallery Lamp on Hero Frames
    if (slot.hero) {
      const lampArm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.48), antiqueGoldMat);
      lampArm.position.set(0, liftY + outerH + 0.12, 0.2);
      const lampHood = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.14, 0.24, 2, 0.04), brightGoldMat);
      lampHood.position.set(0, liftY + outerH + 0.1, 0.45);
      lampHood.rotation.x = 0.35;
      holder.add(lampArm, lampHood);
    }

    const triggerMemePad = {
      type: 'meme',
      payload: meme.id,
      label: meme.title,
    };
    const hoverLabel = `🖼 Klik Lihat HD: ${meme.title.id}`;
    // Only raycast lightweight 2-tri PlaneGeometry meshes (NOT high-poly beveled goldFrame!)
    [canvasMesh, plaqueMesh].forEach((m) => {
      m.userData.pad = triggerMemePad;
      m.userData.hoverGroup = canvasMesh;
      m.userData.hoverTitle = hoverLabel;
      clickableMeshes.push(m);
    });

    museumGroup.add(holder);

    // Register static collider & per-meme warp coordinates in front of the frame!
    const { wx, wz } = toWorldCoords(slot.lx, slot.lz);
    addStaticCollider(wx, wz, slot.hero ? 1.15 : 0.85);

    const totalRotY = museumRotY + slot.rotY;
    const standDist = slot.hero ? 4.3 : 3.6;
    const warpX = THREE.MathUtils.clamp(wx + Math.sin(totalRotY) * standDist, -DRIVE_LIMIT + 1.5, DRIVE_LIMIT - 1.5);
    const warpZ = THREE.MathUtils.clamp(wz + Math.cos(totalRotY) * standDist, -DRIVE_LIMIT + 1.5, DRIVE_LIMIT - 1.5);
    memeWarpMap.set(meme.id, {
      x: warpX,
      z: warpZ,
      heading: totalRotY,
    });
  });

  scene.add(museumGroup);

  // =========================================================================
  // 9. INSTANCED MULTI-SPECIES STYLIZED TREES & ROCKS (106 -> 4 DRAW CALLS!)
  // =========================================================================
  const treeSpots = [
    [-19.5, 9.2, 1.15, 0],
    [-23.5, -5.8, 1.25, 1],
    [-25.2, -10.5, 1.0, 3],
    [20.4, -7.2, 1.18, 0],
    [21.6, 10.2, 1.1, 1],
    [26.5, 14.5, 0.98, 3],
    [-24.4, -26.5, 1.08, 2],
    [-29.5, -45.6, 1.25, 0],
    [-46.2, -41.8, 1.25, 2],
    [25.6, -22.2, 1.22, 1],
    [26.5, -36.5, 1.12, 3],
    [-10.5, -45.8, 1.32, 0],
    [11.2, -45.8, 1.22, 2],
    [35.4, -14.2, 1.18, 1],
    [48.2, -10.4, 1.32, 0],
    [48.5, 12.6, 1.22, 3],
    [35.8, 20.6, 1.12, 2],
    [-44.8, -15.8, 1.18, 3],
    [-48.2, -7.8, 1.32, 0],
    [-47.6, 13.2, 1.18, 1],
    [-33.2, 16.6, 1.05, 2],
    [-31.2, 36.8, 1.25, 0],
    [25.8, 36.8, 1.22, 3],
    [26.8, 24.8, 1.02, 2],
    [0.2, 46.5, 1.28, 0],
    [48.2, -26.5, 1.22, 1],
    [44.5, 34.8, 1.22, 0],
    [-42.5, 34.5, 1.24, 3],
    [-16.5, 45.2, 1.15, 2],
    [17.5, 45.2, 1.18, 1],
    [26.5, -46.2, 1.2, 0],
    [-38.5, 25.5, 1.12, 1],
  ];

  const mainHexes = SEASON_PRESETS.summer.treeMain;
  const hiHexes = SEASON_PRESETS.summer.treeHi;
  const tDummy = new THREE.Object3D();
  const tColor = new THREE.Color();

  const trunkMatrices = [];
  const coneItems = [];
  const puffItems = [];

  treeSpots.forEach(([x, z, sc, style], tree) => {
    addStaticCollider(x, z, 0.65 * sc);

    tDummy.position.set(x, 0.76 * sc, z);
    tDummy.rotation.set(0, 0, 0);
    tDummy.scale.setScalar(sc);
    tDummy.updateMatrix();
    trunkMatrices.push(tDummy.matrix.clone());

    const cIdx = style % mainHexes.length;
    const hexMain = mainHexes[cIdx];
    const hexHi = hiHexes[cIdx];
    const kind = style % 3;

    if (kind === 0) {
      // 3-Tier Scalloped Ghibli Pine Tree
      const tiers = [
        [1.95, 1.36, 1.65, 0.0, hexMain, false],
        [2.88, 1.06, 1.5, 0.4, hexHi, true],
        [3.72, 0.68, 1.25, 0.8, hexMain, false],
      ];
      tiers.forEach(([ty, tr, th, ry, hex, isHi]) => {
        tDummy.position.set(x, ty * sc, z);
        tDummy.rotation.set(0, ry, 0);
        tDummy.scale.set(tr * sc, th * sc, tr * sc);
        tDummy.updateMatrix();
        coneItems.push({ mat: tDummy.matrix.clone(), hex, cIdx, isHi, tree });
      });
    } else if (kind === 1) {
      // Lush 4-Puff Sunlit Oak Canopy
      const puffs = [
        [0, 2.38, 0, 1.05, hexMain, false],
        [-0.65, 2.02, 0.35, 0.74, hexHi, true],
        [0.64, 2.08, -0.25, 0.72, hexMain, false],
        [0.12, 2.88, 0.22, 0.68, hexHi, true],
      ];
      puffs.forEach(([px, py, pz, pr, hex, isHi]) => {
        tDummy.position.set(x + px * sc, py * sc, z + pz * sc);
        tDummy.rotation.set(0, 0, 0);
        tDummy.scale.setScalar(pr * sc);
        tDummy.updateMatrix();
        puffItems.push({ mat: tDummy.matrix.clone(), hex, cIdx, isHi, tree });
      });
    } else {
      // Tall Sculpted Mediterranean Cypress Tree
      tDummy.position.set(x, 1.9 * sc, z);
      tDummy.rotation.set(0, 0, 0);
      tDummy.scale.set(0.76 * sc, 1.1 * sc, 0.76 * sc);
      tDummy.updateMatrix();
      puffItems.push({ mat: tDummy.matrix.clone(), hex: hexMain, cIdx, isHi: false, tree });

      tDummy.position.set(x, 2.95 * sc, z);
      tDummy.scale.set(0.57 * sc, 0.9 * sc, 0.57 * sc);
      tDummy.updateMatrix();
      puffItems.push({ mat: tDummy.matrix.clone(), hex: hexHi, cIdx, isHi: true, tree });

      tDummy.position.set(x, 3.95 * sc, z);
      tDummy.scale.set(0.45 * sc, 1.15 * sc, 0.45 * sc);
      tDummy.updateMatrix();
      coneItems.push({ mat: tDummy.matrix.clone(), hex: hexMain, cIdx, isHi: false, tree });
    }
  });

  const treeTrunkInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.16, 0.34, 1.55, 7),
    new THREE.MeshLambertMaterial({ color: '#7c4d32' }),
    trunkMatrices.length,
  );
  treeTrunkInst.castShadow = true;
  treeTrunkInst.receiveShadow = true;
  trunkMatrices.forEach((m, i) => treeTrunkInst.setMatrixAt(i, m));
  treeTrunkInst.instanceMatrix.needsUpdate = true;

  const treeConeInst = new THREE.InstancedMesh(
    new THREE.ConeGeometry(1, 1, 7),
    new THREE.MeshLambertMaterial({ color: '#ffffff' }),
    coneItems.length,
  );
  treeConeInst.castShadow = true;
  treeConeInst.receiveShadow = true;
  coneItems.forEach((d, i) => {
    treeConeInst.setMatrixAt(i, d.mat);
    treeConeInst.setColorAt(i, tColor.set(d.hex));
  });
  treeConeInst.instanceMatrix.needsUpdate = true;
  if (treeConeInst.instanceColor) treeConeInst.instanceColor.needsUpdate = true;

  const treePuffInst = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, 1),
    new THREE.MeshLambertMaterial({ color: '#ffffff' }),
    puffItems.length,
  );
  treePuffInst.castShadow = true;
  treePuffInst.receiveShadow = true;
  puffItems.forEach((d, i) => {
    treePuffInst.setMatrixAt(i, d.mat);
    treePuffInst.setColorAt(i, tColor.set(d.hex));
  });
  treePuffInst.instanceMatrix.needsUpdate = true;
  if (treePuffInst.instanceColor) treePuffInst.instanceColor.needsUpdate = true;
  scene.add(treeTrunkInst, treeConeInst, treePuffInst);

  // All 10 Meadow Rocks batched into ONE InstancedMesh
  const rockSpots = [
    [-16.2, 11.8, 0.82],
    [19.4, -11.2, 0.78],
    [-29.8, -11.2, 0.85],
    [28.2, 14.2, 0.88],
    [-33.8, 31.4, 0.92],
    [24.6, 29.8, 0.82],
    [40.5, -24.5, 0.88],
    [-40.5, 20.5, 0.84],
    [38.5, 28.5, 0.86],
    [-18.5, -40.5, 0.8],
  ];
  const meadowRockInst = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(1, 0),
    new THREE.MeshLambertMaterial({ color: '#d8a484' }),
    rockSpots.length,
  );
  meadowRockInst.castShadow = true;
  meadowRockInst.receiveShadow = true;
  rockSpots.forEach(([rx, rz, rs], i) => {
    tDummy.position.set(rx, rs * 0.48, rz);
    tDummy.rotation.set(i * 0.7, i * 1.1, 0.2);
    tDummy.scale.set(rs * 1.25, rs * 0.72, rs * 1.05);
    tDummy.updateMatrix();
    meadowRockInst.setMatrixAt(i, tDummy.matrix);
    addStaticCollider(rx, rz, rs * 0.95);
  });
  meadowRockInst.instanceMatrix.needsUpdate = true;
  scene.add(meadowRockInst);

  // =========================================================================
  // 10. INTERACTIVE PHYSICS-COLLIDABLE PROPS (12 SKILL BRICKS + 6 CONES)
  // =========================================================================
  const dynamicProps = [];

  const brickDefs = [
    { label: 'NEXT', bg: '#18181b', fg: '#ffffff', col: 0, row: 0 },
    { label: 'TS', bg: '#2563eb', fg: '#ffffff', col: 1, row: 0 },
    { label: 'PHP', bg: '#6366f1', fg: '#ffffff', col: 2, row: 0 },
    { label: 'DART', bg: '#0284c7', fg: '#ffffff', col: 3, row: 0 },
    { label: 'LARAVEL', bg: '#ef4444', fg: '#ffffff', col: 0.5, row: 1 },
    { label: 'FLUTTER', bg: '#0ea5e9', fg: '#ffffff', col: 1.5, row: 1 },
    { label: 'KOTLIN', bg: '#7c3aed', fg: '#ffffff', col: 2.5, row: 1 },
    { label: 'SQL', bg: '#f59e0b', fg: '#18181b', col: 0.5, row: 2 },
    { label: 'REACT', bg: '#06b6d4', fg: '#0f172a', col: 1.5, row: 2 },
    { label: 'TAILWIND', bg: '#14b8a6', fg: '#ffffff', col: 2.5, row: 2 },
    { label: 'GIT', bg: '#ea580c', fg: '#ffffff', col: 1.0, row: 3 },
    { label: 'WEBGL', bg: '#10b981', fg: '#ffffff', col: 2.0, row: 3 },
  ];

  const brickW = 1.24;
  const brickH = 0.72;
  const brickD = 0.72;
  const brickGeo = new RoundedBoxGeometry(brickW, brickH, brickD, 1, 0.05);
  const brickFront = new THREE.PlaneGeometry(brickW - 0.1, brickH - 0.1);
  brickFront.translate(0, 0, brickD * 0.5 + 0.005);
  const brickBack = new THREE.PlaneGeometry(brickW - 0.1, brickH - 0.1);
  brickBack.rotateY(Math.PI);
  brickBack.translate(0, 0, -brickD * 0.5 - 0.005);
  const brickLabelGeo = mergeGeometries([brickFront, brickBack], false);
  brickFront.dispose();
  brickBack.dispose();

  const wallOriginX = 10.6;
  const wallOriginZ = 0.6;
  const wallAngle = -0.32;
  const cosW = Math.cos(wallAngle);
  const sinW = Math.sin(wallAngle);

  brickDefs.forEach((b) => {
    const faceTex = createBrickLabelTexture(b.label, b.bg, b.fg);
    const sideMat = new THREE.MeshLambertMaterial({ color: b.bg });
    const faceMat = new THREE.MeshLambertMaterial({ map: faceTex });
    const brickGroup = new THREE.Group();
    const body = new THREE.Mesh(brickGeo, sideMat);
    body.castShadow = !isMobileGpu;
    body.receiveShadow = true;
    const labelMesh = new THREE.Mesh(brickLabelGeo, faceMat);
    brickGroup.add(body, labelMesh);

    const localX = (b.col - 1.5) * (brickW + 0.08);
    const hx = wallOriginX + localX * cosW;
    const hz = wallOriginZ - localX * sinW;
    const hy = brickH * 0.5 + b.row * (brickH + 0.015);

    brickGroup.position.set(hx, hy, hz);
    brickGroup.rotation.y = wallAngle;
    scene.add(brickGroup);

    dynamicProps.push({
      kind: 'brick',
      mesh: brickGroup,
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

  const coneOrangeMat = new THREE.MeshLambertMaterial({ color: '#f97316' });
  const coneWhiteMat = new THREE.MeshLambertMaterial({ color: '#fffaf4' });
  const coneCoords = [
    [6.6, 6.8],
    [7.65, 7.4],
    [7.65, 6.2],
    [8.7, 8.0],
    [8.7, 6.8],
    [8.7, 5.6],
  ];

  const cBase = new RoundedBoxGeometry(0.56, 0.09, 0.56, 1, 0.02).toNonIndexed();
  cBase.translate(0, -0.38, 0);
  const cBody = new THREE.ConeGeometry(0.24, 0.78, 10).toNonIndexed();
  cBody.translate(0, 0.04, 0);
  const coneShellGeo = mergeGeometries([cBase, cBody], false);
  cBase.dispose();
  cBody.dispose();
  const coneStripeGeo = new THREE.CylinderGeometry(0.115, 0.165, 0.19, 10);

  coneCoords.forEach(([cx, cz]) => {
    const cg = new THREE.Group();
    const shell = new THREE.Mesh(coneShellGeo, coneOrangeMat);
    shell.castShadow = !isMobileGpu;
    const stripe = new THREE.Mesh(coneStripeGeo, coneWhiteMat);
    stripe.position.y = 0.08;
    cg.add(shell, stripe);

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
    ball.x = ball.homeX;
    ball.y = ballRadius;
    ball.z = ball.homeZ;
    ball.vx = ball.vy = ball.vz = 0;
    soccerBallMesh.position.set(ball.x, ball.y, ball.z);
  }

  // =========================================================================
  // 11. SCULPTED DRIVABLE 3D MINI CYBER-ROVER (PBR CLEARCOAT + HORN PULSE)
  // =========================================================================
  const carRoot = new THREE.Group();
  const chassisGroup = new THREE.Group();
  carRoot.add(chassisGroup);

  const cobaltCarMat = new THREE.MeshStandardMaterial({
    color: '#2563eb',
    roughness: 0.2,
    metalness: 0.36,
  });
  const cobaltDarkMat = new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.3, metalness: 0.28 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: '#1e2433', roughness: 0.42, metalness: 0.62 });
  const rollCageMat = new THREE.MeshStandardMaterial({ color: '#181c26', roughness: 0.48, metalness: 0.45 });
  const windshieldMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    roughness: 0.08,
    metalness: 0.82,
  });
  const stripeWhiteMat = new THREE.MeshStandardMaterial({ color: '#fffaf4', roughness: 0.3 });
  const grilleMat = new THREE.MeshStandardMaterial({ color: '#0b1020', roughness: 0.38, metalness: 0.5 });
  const glassTrimMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.22, metalness: 0.42 });
  const brakeLightMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    emissive: '#ef4444',
    emissiveIntensity: 0.65,
    roughness: 0.2,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#1b1f29', roughness: 0.82 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.25, metalness: 0.65 });

  const skid = new THREE.Mesh(new RoundedBoxGeometry(1.52, 0.24, 2.74, 3, 0.06), darkMetalMat);
  skid.position.set(0, 0.42, 0);
  skid.castShadow = true;
  chassisGroup.add(skid);

  const bodyMesh = new THREE.Mesh(new RoundedBoxGeometry(1.66, 0.5, 2.66, 4, 0.14), cobaltCarMat);
  bodyMesh.position.set(0, 0.68, 0.02);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  chassisGroup.add(bodyMesh);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 1.2), stripeWhiteMat);
  stripe.position.set(0, 0.935, -0.68);
  chassisGroup.add(stripe);

  const hoodScoop = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.14, 0.65, 2, 0.04), cobaltDarkMat);
  hoodScoop.position.set(0, 0.96, -0.64);
  hoodScoop.castShadow = true;
  chassisGroup.add(hoodScoop);

  const frontBumper = new RoundedBoxGeometry(1.78, 0.22, 0.24, 2, 0.06);
  const frontBumperMesh = new THREE.Mesh(frontBumper, darkMetalMat);
  frontBumperMesh.position.set(0, 0.48, -1.36);
  frontBumperMesh.castShadow = true;
  chassisGroup.add(frontBumperMesh);

  // Off-Road Tubular Safari Bullbar + Electric Winch Drum + Crimson Tow Hooks!
  const bullHoop = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.042, 8, 18, Math.PI), rollCageMat);
  bullHoop.position.set(0, 0.62, -1.48);
  bullHoop.rotation.x = -0.18;
  const winchDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.44, 10), rimMat);
  winchDrum.rotation.z = Math.PI / 2;
  winchDrum.position.set(0, 0.5, -1.48);
  chassisGroup.add(bullHoop, winchDrum);
  for (const tx of [-0.52, 0.52]) {
    const towHook = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.024, 6, 12), brakeLightMat);
    towHook.rotation.y = Math.PI / 2;
    towHook.position.set(tx, 0.42, -1.48);
    chassisGroup.add(towHook);
  }

  // Sculpted Front Grille Bars, Wheel-Arch Fenders, Side Rocker Steps, Safari Snorkel & Mirrors!
  const grilleMesh = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.22, 0.08, 2, 0.02), darkMetalMat);
  grilleMesh.position.set(0, 0.7, -1.32);
  chassisGroup.add(grilleMesh);
  const slatGeo = new THREE.BoxGeometry(0.055, 0.16, 0.035);
  for (let i = 0; i < 5; i++) {
    const slat = new THREE.Mesh(slatGeo, grilleMat);
    slat.position.set(-0.25 + i * 0.125, 0.7, -1.375);
    chassisGroup.add(slat);
  }
  const grilleBadge = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), stripeWhiteMat);
  grilleBadge.position.set(0, 0.7, -1.385);
  chassisGroup.add(grilleBadge);

  const rockerStepGeo = new RoundedBoxGeometry(0.22, 0.09, 1.32, 2, 0.03);
  for (const fx of [-0.9, 0.9]) {
    for (const fz of [-0.84, 0.86]) {
      const fender = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.15, 0.86, 2, 0.05), darkMetalMat);
      fender.position.set(fx, 0.88, fz);
      fender.castShadow = true;
      chassisGroup.add(fender);
    }
    const rockerStep = new THREE.Mesh(rockerStepGeo, rollCageMat);
    rockerStep.position.set(fx * 0.98, 0.36, 0.01);
    chassisGroup.add(rockerStep);
    const mirror = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.13, 0.12, 2, 0.03), darkMetalMat);
    mirror.position.set(fx * 0.92, 1.06, -0.35);
    chassisGroup.add(mirror);
  }

  // Raised Right A-Pillar Off-Road Safari Snorkel + Rear Rally Roof Spoiler Wing!
  const snorkelPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.055, 0.68, 8), rollCageMat);
  snorkelPipe.position.set(0.74, 1.24, -0.36);
  snorkelPipe.rotation.x = -0.22;
  const snorkelHead = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.13, 0.2, 2, 0.03), darkMetalMat);
  snorkelHead.position.set(0.74, 1.58, -0.44);
  const spoilerWing = new THREE.Mesh(new RoundedBoxGeometry(1.42, 0.07, 0.32, 2, 0.025), cobaltDarkMat);
  spoilerWing.position.set(0, 1.66, 0.86);
  spoilerWing.rotation.x = 0.14;
  for (const sx of [-0.68, 0.68]) {
    const endplate = new THREE.Mesh(new RoundedBoxGeometry(0.05, 0.2, 0.38, 2, 0.02), stripeWhiteMat);
    endplate.position.set(sx, 1.64, 0.85);
    chassisGroup.add(endplate);
  }
  const cyberTailBar = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.045, 0.05), brakeLightMat);
  cyberTailBar.position.set(0, 0.84, 1.36);
  chassisGroup.add(snorkelPipe, snorkelHead, spoilerWing, cyberTailBar);

  // Rear Tailgate-Mounted Spare Tire
  const spareWheel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 0.2, 14),
    new THREE.MeshStandardMaterial({ color: '#1b1f29', roughness: 0.82 }),
  );
  spareWheel.rotation.x = Math.PI / 2;
  spareWheel.position.set(0, 0.88, 1.42);
  spareWheel.castShadow = true;
  const spareHub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.15, 0.22, 10),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', metalness: 0.65, roughness: 0.25 }),
  );
  spareHub.rotation.x = Math.PI / 2;
  spareHub.position.set(0, 0.88, 1.42);
  chassisGroup.add(spareWheel, spareHub);

  // Roof-Mounted 4-Pod Animated RGB Off-Road LED Lightbar!
  const lightbarHousing = new THREE.Mesh(new RoundedBoxGeometry(1.12, 0.12, 0.14, 2, 0.03), darkMetalMat);
  lightbarHousing.position.set(0, 1.61, -0.3);
  chassisGroup.add(lightbarHousing);
  [-0.39, -0.13, 0.13, 0.39].forEach((lx, idx) => {
    const podMat = registerRgb(
      new THREE.MeshBasicMaterial({ color: '#38bdf8' }),
      idx * 0.16,
      0.24,
      0.96,
      0.64,
    );
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.06), podMat);
    pod.position.set(lx, 1.61, -0.36);
    chassisGroup.add(pod);
  });

  const rearBumper = new THREE.Mesh(new RoundedBoxGeometry(1.74, 0.22, 0.2, 2, 0.06), darkMetalMat);
  rearBumper.position.set(0, 0.48, 1.38);
  rearBumper.castShadow = true;
  chassisGroup.add(rearBumper);

  const cabinBase = new THREE.Mesh(new RoundedBoxGeometry(1.36, 0.46, 1.38, 3, 0.1), darkMetalMat);
  cabinBase.position.set(0, 1.06, 0.16);
  cabinBase.castShadow = true;
  chassisGroup.add(cabinBase);

  const windshield = new THREE.Mesh(new RoundedBoxGeometry(1.24, 0.44, 0.08, 2, 0.02), windshieldMat);
  windshield.position.set(0, 1.15, -0.48);
  windshield.rotation.x = -0.45;
  chassisGroup.add(windshield);
  const sideWinGeo = new RoundedBoxGeometry(0.05, 0.24, 0.72, 2, 0.02);
  const sideWinMat = new THREE.MeshStandardMaterial({
    color: '#18364a',
    roughness: 0.14,
    metalness: 0.65,
    transparent: true,
    opacity: 0.78,
  });
  const doorAccentGeo = new THREE.BoxGeometry(0.024, 0.05, 1.05);
  for (const side of [-1, 1]) {
    const sideWindow = new THREE.Mesh(sideWinGeo, sideWinMat);
    sideWindow.position.set(side * 0.62, 1.32, 0.18);
    chassisGroup.add(sideWindow);
    const doorAccent = new THREE.Mesh(doorAccentGeo, glassTrimMat);
    doorAccent.position.set(side * 0.836, 0.72, 0.04);
    chassisGroup.add(doorAccent);
  }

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

  const roofFrame = new THREE.Mesh(new RoundedBoxGeometry(1.32, 0.09, 1.16, 2, 0.03), rollCageMat);
  roofFrame.position.set(0, 1.52, 0.22);
  roofFrame.castShadow = true;
  chassisGroup.add(roofFrame);

  const crateA = new THREE.Mesh(
    new RoundedBoxGeometry(0.46, 0.28, 0.42, 2, 0.04),
    new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.48 }),
  );
  crateA.position.set(-0.26, 1.7, 0.18);
  crateA.castShadow = true;
  chassisGroup.add(crateA);

  const crateB = new THREE.Mesh(
    new RoundedBoxGeometry(0.42, 0.24, 0.38, 2, 0.04),
    new THREE.MeshStandardMaterial({ color: '#10b981', roughness: 0.48 }),
  );
  crateB.position.set(0.26, 1.68, 0.24);
  crateB.castShadow = true;
  chassisGroup.add(crateB);

  const antennaPivot = new THREE.Group();
  antennaPivot.position.set(-0.56, 1.54, 0.66);
  const antRod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.022, 0.86, 6), steelMat);
  antRod.position.y = 0.43;
  const antTip = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 8, 8),
    new THREE.MeshBasicMaterial({ color: '#fbbf24' }),
  );
  antTip.position.y = 0.88;
  antennaPivot.add(antRod, antTip);
  chassisGroup.add(antennaPivot);

  const headlightMat = new THREE.MeshStandardMaterial({
    color: '#fef9c3',
    emissive: '#fde047',
    emissiveIntensity: 1.8,
    roughness: 0.15,
  });
  for (const hx of [-0.54, 0.54]) {
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.1, 14), headlightMat);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(hx, 0.72, -1.34);
    chassisGroup.add(hl);
  }

  // Soft Additive Night Headlight Cones + Road Light Pool (Zero Extra GPU Lights!)
  const headlightBeams = new THREE.Group();
  const beamTex = createHeadlightBeamTexture();
  const beamConeMat = new THREE.MeshBasicMaterial({
    map: beamTex,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (const hx of [-0.52, 0.52]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.78, 4.4, 14, 1, true), beamConeMat);
    cone.rotation.x = Math.PI / 2 + 0.07;
    cone.position.set(hx, 0.56, -3.55);
    headlightBeams.add(cone);
  }
  const beamFloorMat = new THREE.MeshBasicMaterial({
    map: createHeadlightPoolTexture(),
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const beamFloor = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 6.2), beamFloorMat);
  beamFloor.rotation.x = -Math.PI / 2;
  beamFloor.position.set(0, 0.055, -4.3);
  headlightBeams.add(beamFloor);
  headlightBeams.visible = false;
  chassisGroup.add(headlightBeams);

  for (const tx of [-0.54, 0.54]) {
    const tl = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.14, 0.08, 2, 0.03), brakeLightMat);
    tl.position.set(tx, 0.74, 1.35);
    chassisGroup.add(tl);
  }

  // Horn Expanding RGB Sonic Ring above Roof
  const hornRingMat = registerRgb(
    new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    }),
    0.2,
    0.4,
    0.98,
    0.62,
  );
  const hornRing = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.52, 32), hornRingMat);
  hornRing.rotation.x = -Math.PI / 2;
  hornRing.position.set(0, 1.9, 0);
  chassisGroup.add(hornRing);
  let hornAnim = 0;

  const turboFlames = [];
  const outerFlameMat = registerRgb(
    new THREE.MeshBasicMaterial({ color: '#ec4899', transparent: true, opacity: 0.9 }),
    0.0,
    0.55,
    0.98,
    0.56,
  );
  const innerFlameMat = registerRgb(
    new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.96 }),
    0.35,
    0.55,
    0.98,
    0.72,
  );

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

  const hubMat = registerRgb(
    new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#38bdf8', emissiveIntensity: 1.15, roughness: 0.22, metalness: 0.45 }),
    0.1,
    0.18,
    0.95,
    0.56,
    true,
  );

  // Vivid Animated RGB Neon Underglow Halo under the Cyber-Rover!
  const carRgbGlowMat = registerRgb(
    new THREE.MeshBasicMaterial({
      map: createRgbUnderglowTexture(),
      color: '#00f5ff',
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    }),
    0.0,
    0.16,
    0.98,
    0.58,
  );
  const carRgbGlow = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 4.7), carRgbGlowMat);
  carRgbGlow.rotation.x = -Math.PI / 2;
  carRgbGlow.position.set(0, 0.042, 0);
  carRoot.add(carRgbGlow);

  const wheelRadius = 0.41;
  const wheels = [];
  const wheelDefs = [
    { x: -0.92, z: -0.84, front: true },
    { x: 0.92, z: -0.84, front: true },
    { x: -0.92, z: 0.86, front: false },
    { x: 0.92, z: 0.86, front: false },
  ];

  const tireGeo = new THREE.CylinderGeometry(wheelRadius, wheelRadius, 0.36, 20);
  const treadShoulderGeo = new THREE.TorusGeometry(wheelRadius - 0.03, 0.045, 8, 20);
  const rimGeoW = new THREE.CylinderGeometry(0.24, 0.24, 0.26, 16);
  const beadlockLipGeo = new THREE.TorusGeometry(0.24, 0.036, 8, 20);
  const spokeBarGeo = new THREE.BoxGeometry(0.32, 0.055, 0.44);
  const caliperGeo = new RoundedBoxGeometry(0.08, 0.17, 0.11, 2, 0.02);
  const hubGeo = new THREE.CylinderGeometry(0.095, 0.095, 0.38, 12);

  wheelDefs.forEach((wd) => {
    const pivot = new THREE.Group();
    pivot.position.set(wd.x, wheelRadius, wd.z);
    const outSign = wd.x < 0 ? -1 : 1;

    // Non-spinning crimson racing brake caliper tucked cleanly INSIDE the deep-dish alloy spokes!
    const caliper = new THREE.Mesh(caliperGeo, brakeLightMat);
    caliper.position.set(outSign * 0.11, 0.055, wd.front ? 0.105 : -0.105);
    pivot.add(caliper);

    const spinGroup = new THREE.Group();
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    const outerShoulder = new THREE.Mesh(treadShoulderGeo, tireMat);
    outerShoulder.rotation.y = Math.PI / 2;
    outerShoulder.position.x = outSign * 0.16;
    const beadlockLip = new THREE.Mesh(beadlockLipGeo, rimMat);
    beadlockLip.rotation.y = Math.PI / 2;
    beadlockLip.position.x = outSign * 0.165;
    spinGroup.add(tire, outerShoulder, beadlockLip);

    const rim = new THREE.Mesh(rimGeoW, rimMat);
    rim.rotation.z = Math.PI / 2;
    spinGroup.add(rim);

    // 6-Spoke Deep-Dish Star Alloy Wheel!
    for (let s = 0; s < 3; s++) {
      const spoke = new THREE.Mesh(spokeBarGeo, darkMetalMat);
      spoke.rotation.x = (s * Math.PI) / 3;
      spinGroup.add(spoke);
    }

    const hub = new THREE.Mesh(hubGeo, hubMat);
    hub.rotation.z = Math.PI / 2;
    spinGroup.add(hub);

    pivot.add(spinGroup);
    carRoot.add(pivot);
    wheels.push({ pivot, spinGroup, front: wd.front });
  });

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
  // 11B. 8 COLLECTIBLE SPINNING GOLDEN GITHUB STARS MINI-GAME!
  // =========================================================================
  const starGeo = createStarGeometry();
  const starGoldMat = new THREE.MeshStandardMaterial({
    color: '#fde047',
    emissive: '#f59e0b',
    emissiveIntensity: 0.95,
    metalness: 0.72,
    roughness: 0.2,
  });
  const starHaloGeo = new THREE.RingGeometry(0.55, 0.76, 20);
  const starHaloMat = registerRgb(
    new THREE.MeshBasicMaterial({
      color: '#fde047',
      transparent: true,
      opacity: 0.58,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    0.45,
    0.16,
    0.96,
    0.6,
  );

  const starCoords = [
    { id: 'ramp-ne', x: 12.8, y: 2.25, z: -14.2 },
    { id: 'ramp-se', x: 18.5, y: 2.25, z: 13.1 },
    { id: 'projects', x: 0.4, y: 1.35, z: -29.2 },
    { id: 'memes', x: -32.5, y: 1.35, z: -30.5 },
    { id: 'skills', x: 38.5, y: 1.35, z: 2.0 },
    { id: 'about', x: -32.5, y: 1.35, z: -3.5 },
    { id: 'archive', x: -12.5, y: 1.35, z: 41.2 },
    { id: 'contact', x: 12.5, y: 1.35, z: 41.2 },
  ];

  const starCollectibles = starCoords.map((sc, idx) => {
    const grp = new THREE.Group();
    grp.position.set(sc.x, sc.y, sc.z);
    const mesh = new THREE.Mesh(starGeo, starGoldMat);
    const halo = new THREE.Mesh(starHaloGeo, starHaloMat);
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = -sc.y + 0.06;
    grp.add(mesh, halo);
    scene.add(grp);
    return { ...sc, group: grp, mesh, halo, collected: false, phase: idx * 0.85 };
  });

  function getCollectedStars() {
    return starCollectibles.filter((s) => s.collected).length;
  }

  // =========================================================================
  // 11B-2. DRIVABLE RGB SPEEDBOAT + 5 EXPLORABLE OCEAN ISLANDS
  // =========================================================================
  const BOAT_DOCK = { x: ISLAND_HALF + 12.4, z: 16.2, heading: -Math.PI / 2 };
  const BOAT_PAD = { x: 47.6, z: 21.0 };
  const BOAT_RADIUS = 2.0;
  const OCEAN_LIMIT = 172;
  const MAIN_BOX = ISLAND_HALF + 5.2;
  let vehicleMode = 'car';
  let islandsVisited = 0;
  let currentIslandName = null;
  const boat = { x: BOAT_DOCK.x, y: 0, z: BOAT_DOCK.z, heading: BOAT_DOCK.heading, speed: 0, steer: 0, pitch: 0, roll: 0, wakeTimer: 0 };
  const waterPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.6);
  const waterHit = new THREE.Vector3();

  // Short cobblestone access road from Skills Park down to the Boat Dock
  addRoadStrip(BOAT_PAD.x - 1.0, 18.4, 6.4, 8.8, 0);

  createInteractivePad({
    id: 'zone-boat',
    zone: 'dock',
    x: BOAT_PAD.x,
    z: BOAT_PAD.z,
    w: 4.2,
    d: 2.3,
    radius: 3.2,
    color: '#06b6d4',
    title: 'NAIK PERAHU',
    sub: 'ENTER · B · BOAT',
    type: 'boat',
    payload: 'boat',
    label: { id: '⛵ Naik Speedboat RGB', en: '⛵ Board RGB Speedboat' },
    sublabel: { id: 'Jelajahi 6 pulau di samudra', en: 'Explore 6 ocean islands' },
  });

  const disembarkPad = {
    id: 'boat-dock',
    type: 'disembark',
    payload: 'dock',
    color: '#06b6d4',
    label: { id: '⚓ Sandar & Turun di Dermaga', en: '⚓ Dock & Disembark' },
    sublabel: { id: 'Kembali mengemudi mobil', en: 'Back to driving the rover' },
  };

  // ---- Sculpted Sleek RGB Speedboat (True Pointed-Bow Extruded Yacht Hull + Mahogany Deck + Twin RGB Trim!)
  const boatRoot = new THREE.Group();
  const boatHullMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.24, metalness: 0.16 });

  // Build true streamlined boat hull silhouette in XZ via ExtrudeGeometry (tip points -Z!)
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-1.12, -2.15);
  hullShape.lineTo(1.12, -2.15);
  hullShape.quadraticCurveTo(1.26, 0.35, 1.02, 1.45);
  hullShape.quadraticCurveTo(0.62, 2.55, 0, 3.05);
  hullShape.quadraticCurveTo(-0.62, 2.55, -1.02, 1.45);
  hullShape.quadraticCurveTo(-1.26, 0.35, -1.12, -2.15);
  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 0.72,
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: 0.08,
    bevelSegments: 3,
  });
  hullGeo.rotateX(-Math.PI / 2); // Maps +Y shape tip -> -Z world bow cleanly!

  const boatHull = new THREE.Mesh(hullGeo, boatHullMat);
  boatHull.position.y = -0.1;
  boatHull.castShadow = true;

  // Racing accent hull waterline stripe (automatically matches active car skin!)
  const stripeGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 0.18, bevelEnabled: false });
  stripeGeo.rotateX(-Math.PI / 2);
  const boatStripe = new THREE.Mesh(stripeGeo, cobaltCarMat);
  boatStripe.scale.set(1.045, 1, 1.025);
  boatStripe.position.y = 0.28;

  // Glowing RGB neon rub-rail rim around the entire boat deck!
  const boatRgbRimMat = registerRgb(
    new THREE.MeshStandardMaterial({ color: '#00f5ff', emissive: '#00f5ff', emissiveIntensity: 1.5, roughness: 0.2 }),
    0.15,
    0.18,
    0.96,
    0.58,
    true,
  );
  const rimGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 0.07, bevelEnabled: false });
  rimGeo.rotateX(-Math.PI / 2);
  const boatRgbRim = new THREE.Mesh(rimGeo, boatRgbRimMat);
  boatRgbRim.scale.set(1.06, 1, 1.035);
  boatRgbRim.position.y = 0.58;

  // Recessed warm mahogany teak deck inlay
  const deckGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 0.06, bevelEnabled: false });
  deckGeo.rotateX(-Math.PI / 2);
  const boatDeck = new THREE.Mesh(deckGeo, villaWoodMat);
  boatDeck.scale.set(0.86, 1, 0.88);
  boatDeck.position.y = 0.68;

  // Sculpted dark cockpit console + curved wrap-around tinted windshield + twin racing seats!
  const boatCabin = new THREE.Mesh(new RoundedBoxGeometry(1.52, 0.44, 1.65, 3, 0.1), darkMetalMat);
  boatCabin.position.set(0, 0.9, 0.48);
  boatCabin.castShadow = true;

  const boatWindshield = new THREE.Mesh(new RoundedBoxGeometry(1.56, 0.48, 0.12, 2, 0.04), windshieldMat);
  boatWindshield.position.set(0, 1.18, -0.45);
  boatWindshield.rotation.x = -0.58;
  const windshieldRail = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.07, 0.08), rimMat);
  windshieldRail.position.set(0, 1.43, -0.51);
  windshieldRail.rotation.x = -0.58;
  const consoleScreen = new THREE.Mesh(
    new RoundedBoxGeometry(0.54, 0.28, 0.035, 2, 0.03),
    new THREE.MeshBasicMaterial({ color: '#38bdf8', toneMapped: false }),
  );
  consoleScreen.position.set(0, 1.18, 0.04);
  consoleScreen.rotation.x = -0.32;
  const wheelStem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.26, 8), steelMat);
  wheelStem.position.set(-0.3, 1.17, 0.13);
  const steeringWheel = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.025, 6, 16), rimMat);
  steeringWheel.position.set(-0.3, 1.29, 0.14);
  steeringWheel.rotation.x = 1.08;

  const seatMat = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.55 });
  const boatSeatGeo = new RoundedBoxGeometry(0.48, 0.44, 0.46, 2, 0.08);
  for (const sx of [-0.36, 0.36]) {
    const seat = new THREE.Mesh(boatSeatGeo, seatMat);
    seat.position.set(sx, 1.14, 0.58);
    boatRoot.add(seat);
  }

  // Twin Sculpted Racing Outboard Motors + Swept Wakeboard Radar Arch & Overhead Speaker Pods!
  for (const mx of [-0.38, 0.38]) {
    const obBody = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.94, 0.56, 2, 0.1), darkMetalMat);
    obBody.position.set(mx, 0.46, 2.38);
    const obCap = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.18, 0.5, 2, 0.05), cobaltCarMat);
    obCap.position.set(mx, 0.95, 2.38);
    const obStripe = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.06, 0.42), stripeWhiteMat);
    obStripe.position.set(mx, 0.72, 2.4);
    boatRoot.add(obBody, obCap, obStripe);
  }

  // Swept-Back Sport Wakeboard / Radar Arch + Twin Overhead Bullet Audio Pods
  for (const ax of [-0.82, 0.82]) {
    const archLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, 1.38, 8), rollCageMat);
    archLeg.position.set(ax, 1.32, 0.88);
    archLeg.rotation.x = 0.28;
    archLeg.rotation.z = ax < 0 ? -0.12 : 0.12;
    const bowRail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.35, 6), rimMat);
    bowRail.rotation.x = Math.PI / 2;
    bowRail.position.set(ax * 0.78, 0.82, -1.55);
    boatRoot.add(archLeg, bowRail);
  }
  const archTopBar = new THREE.Mesh(new RoundedBoxGeometry(1.54, 0.08, 0.22, 2, 0.03), rollCageMat);
  archTopBar.position.set(0, 1.96, 1.06);
  boatRoot.add(archTopBar);
  for (const spx of [-0.42, 0.42]) {
    const speakerPod = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.32, 10), cobaltCarMat);
    speakerPod.rotation.x = Math.PI / 2;
    speakerPod.position.set(spx, 1.84, 1.06);
    boatRoot.add(speakerPod);
  }

  const boatPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.35, 6), steelMat);
  boatPole.position.set(0.76, 1.32, 1.65);
  const boatFlag = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.34, 0.56),
    registerRgb(new THREE.MeshBasicMaterial({ color: '#38bdf8' }), 0.3, 0.2, 0.96, 0.6),
  );
  boatFlag.position.set(0.76, 1.82, 1.94);

  const boatLamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), headlightMat);
  boatLamp.position.set(0, 0.66, -2.65);

  // Soft Additive Night Bow Searchlight Cone + Water Glint Pool (reuses car headlight materials — zero extra GPU lights!)
  const boatBeamGroup = new THREE.Group();
  const boatSearchCone = new THREE.Mesh(new THREE.ConeGeometry(0.95, 6.2, 12, 1, true), beamConeMat);
  boatSearchCone.rotation.x = Math.PI / 2 + 0.08;
  boatSearchCone.position.set(0, 0.44, -5.65);
  const boatSearchPool = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 7.6), beamFloorMat);
  boatSearchPool.rotation.x = -Math.PI / 2;
  boatSearchPool.position.set(0, 0.06, -6.3);
  boatBeamGroup.add(boatSearchCone, boatSearchPool);
  boatBeamGroup.visible = false;

  const boatGlow = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 6.8), carRgbGlowMat);
  boatGlow.rotation.x = -Math.PI / 2;
  boatGlow.position.y = -0.04;

  boatRoot.add(
    boatHull,
    boatStripe,
    boatRgbRim,
    boatDeck,
    boatCabin,
    boatWindshield,
    windshieldRail,
    consoleScreen,
    wheelStem,
    steeringWheel,
    boatPole,
    boatFlag,
    boatLamp,
    boatBeamGroup,
    boatGlow,
  );
  boatRoot.position.set(boat.x, -0.52, boat.z);
  boatRoot.rotation.set(0, boat.heading, 0, 'YXZ');
  scene.add(boatRoot);

  // ---- 5 Ocean Islands to Sail Around (Seasonal Materials + Instanced Palms/Rocks/Pines/Coins!)
  const islandSandMat = new THREE.MeshLambertMaterial({ color: '#ecd3a5' });
  const islandBeachShelfMat = new THREE.MeshLambertMaterial({ color: '#f5e3bd' });
  const islandGrassMat = new THREE.MeshLambertMaterial({ color: '#7cb35e' });
  const islandRockMat = new THREE.MeshLambertMaterial({ color: '#8b6a55', flatShading: true });
  const palmTrunkMat2 = new THREE.MeshLambertMaterial({ color: '#9b6b43' });
  const palmLeafMat2 = new THREE.MeshLambertMaterial({ color: '#4d9b52', flatShading: true });
  const palmNutMat2 = new THREE.MeshLambertMaterial({ color: '#5c381e' });
  const monasPineMat = new THREE.MeshLambertMaterial({ color: '#3b7b56', flatShading: true });
  const extraIslands = [];
  const islandAnims = [];
  const islandPalmSpecs = [];
  const islandRockMats = [];
  const oceanColliders = [
    { x: 68.5, z: -34.0, r: 6.6 },
    { x: -66.5, z: 32.0, r: 6.0 },
    { x: ISLAND_HALF + 11.0, z: 26.5, r: 2.6 },
  ];

  function makeIslandBase(x, z, r, grass = true) {
    const g = new THREE.Group();
    g.position.set(x, -0.66, z);
    const sand = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.94, r * 1.12, 1.1, 18), islandSandMat);
    sand.position.y = 0.25;
    g.add(sand);
    const beachShelf = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.84, r * 0.98, 0.24, 18),
      islandBeachShelfMat,
    );
    beachShelf.position.y = 0.82;
    g.add(beachShelf);
    if (grass) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.74, r * 0.86, 0.52, 18), islandGrassMat);
      cap.position.y = 0.94; // Clean flat top at local y = 1.20 so beach towels & huts sit flush!
      g.add(cap);
    }
    scene.add(g);
    return g;
  }

  const islandPostGeo = new THREE.CylinderGeometry(0.14, 0.16, 1, 8);
  const islandSignGeo = new THREE.PlaneGeometry(8.0, 2.0);
  function addIslandSign(g, x, z, r, text, color, y) {
    const len = Math.hypot(x, z) || 1;
    const ox = (-x / len) * r * 0.82;
    const oz = (-z / len) * r * 0.82;
    const post = new THREE.Mesh(islandPostGeo, woodMat);
    post.scale.set(1, y, 1);
    post.position.set(ox, y * 0.5 + 0.6, oz);
    const sign = new THREE.Mesh(
      islandSignGeo,
      new THREE.MeshBasicMaterial({ map: createSignPlankTexture(text, color), side: THREE.DoubleSide, toneMapped: false }),
    );
    sign.position.set(ox, y + 1.2, oz);
    g.add(post, sign);
    g.updateMatrixWorld(true);
    sign.lookAt(0, -0.66 + y + 1.2, 0);
  }

  function queueIslandPalm(ix, iz, px, pz, h = 4.4, rotY = 0, grass = true) {
    islandPalmSpecs.push({
      wx: ix + px,
      wy: -0.66 + (grass ? 1.16 : 0.9),
      wz: iz + pz,
      scale: h / 3.9,
      rotY,
    });
  }

  const islRockDummy = new THREE.Object3D();
  function queueIslandRocks(ix, iz, r, count, seed) {
    const rr = rng(seed);
    for (let i = 0; i < count; i++) {
      const a = rr() * Math.PI * 2;
      const d = r * (0.9 + rr() * 0.2);
      const s = 0.7 + rr() * 1.1;
      islRockDummy.position.set(ix + Math.cos(a) * d, -0.66 + 0.45 + rr() * 0.24, iz + Math.sin(a) * d);
      islRockDummy.rotation.set(rr() * 2, rr() * 3, rr() * 0.35);
      islRockDummy.scale.set(s * (0.82 + rr() * 0.45), s * (0.7 + rr() * 0.45), s * (0.78 + rr() * 0.4));
      islRockDummy.updateMatrix();
      islandRockMats.push(islRockDummy.matrix.clone());
    }
  }

  function registerIsland(id, name, icon, x, z, r, foamIndex) {
    extraIslands.push({ id, name, icon, x, z, r, visited: false });
    oceanColliders.push({ x, z, r: r * 1.12 + 0.5 });
    oceanMat.uniforms.uIslets.value[foamIndex].set(x, z, r * 1.14, 0);
  }

  // 1. 🌋 Volcano Isle (North)
  {
    const x = -15;
    const z = -112;
    const r = 15;
    const g = makeIslandBase(x, z, r);
    const mtn = new THREE.Mesh(
      new THREE.CylinderGeometry(3.1, r * 0.68, 14, 9),
      new THREE.MeshLambertMaterial({ color: '#59433d', flatShading: true }),
    );
    mtn.position.y = 1.2 + 7;
    const summitRim = new THREE.Mesh(
      new THREE.TorusGeometry(2.65, 0.34, 6, 12),
      new THREE.MeshLambertMaterial({ color: '#3e302e', flatShading: true }),
    );
    summitRim.position.y = 1.2 + 13.95;
    summitRim.rotation.x = Math.PI / 2;
    const lava = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.22, 12), new THREE.MeshBasicMaterial({ color: '#f97316' }));
    lava.position.y = 1.2 + 14.03;
    const innerLava = new THREE.Mesh(
      new THREE.CircleGeometry(1.58, 12),
      new THREE.MeshBasicMaterial({ color: '#fde047', transparent: true, opacity: 0.85, side: THREE.DoubleSide }),
    );
    innerLava.rotation.x = -Math.PI / 2;
    innerLava.position.y = 1.2 + 14.16;
    const lavaGlow = new THREE.Mesh(
      new THREE.SphereGeometry(2.0, 12, 10),
      new THREE.MeshBasicMaterial({ color: '#fb923c', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    lavaGlow.position.y = 1.2 + 14.6;
    g.add(mtn, summitRim, lava, innerLava, lavaGlow);
    const lavaMat = new THREE.MeshBasicMaterial({ color: '#ea580c' });
    const lavaStreamGeo = new THREE.BoxGeometry(0.72, 13.6, 0.24);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.6;
      const lavaPivot = new THREE.Group();
      lavaPivot.rotation.y = a;
      const stream = new THREE.Mesh(lavaStreamGeo, lavaMat);
      // Matches exact cone slope atan2(10.2 - 3.1, 14) = 0.469 rad so lava hugs the volcano wall cleanly!
      stream.position.set(0, 1.2 + 7.0, 6.72);
      stream.rotation.x = -0.469;
      lavaPivot.add(stream);
      g.add(lavaPivot);
    }
    const smokeMat = new THREE.MeshLambertMaterial({ color: '#9ca3af', transparent: true, opacity: 0.52, depthWrite: false });
    const smokeGeo = new THREE.IcosahedronGeometry(1.4, 1);
    for (let i = 0; i < 4; i++) {
      const puff = new THREE.Mesh(smokeGeo, smokeMat);
      puff.position.y = 1.2 + 16;
      g.add(puff);
      islandAnims.push({ kind: 'smoke', mesh: puff, phase: i / 4, baseY: 1.2 + 15.2 });
    }
    queueIslandRocks(x, z, r, 7, 41);
    queueIslandPalm(x, z, 9.5, 4.5, 4.0, 1.2, true);
    queueIslandPalm(x, z, -8.5, 7.5, 4.4, 0.4, true);
    addIslandSign(g, x, z, r, '🌋 PULAU GUNUNG API', '#b91c1c', 4.6);
    islandAnims.push({ kind: 'glow', mesh: lavaGlow });
    registerIsland('volcano', { id: 'Pulau Gunung Api', en: 'Volcano Isle' }, '🌋', x, z, r, 2);
  }

  // 2. 🏰 Code Fortress Isle (East)
  {
    const x = 116;
    const z = 32;
    const r = 13;
    const g = makeIslandBase(x, z, r);
    const stoneMat = new THREE.MeshLambertMaterial({ color: '#d6d3d1' });
    const roofMat = new THREE.MeshLambertMaterial({ color: '#7c3aed' });
    const keep = new THREE.Mesh(new RoundedBoxGeometry(6.2, 6.4, 6.2, 2, 0.12), stoneMat);
    keep.position.y = 1.2 + 3.2;
    g.add(keep);
    const towerGeo = new THREE.CylinderGeometry(1.3, 1.5, 8.4, 10);
    const towerRoofGeo = new THREE.ConeGeometry(1.85, 2.8, 10);
    for (const tx of [-4.4, 4.4]) {
      for (const tz of [-4.4, 4.4]) {
        const tower = new THREE.Mesh(towerGeo, stoneMat);
        tower.position.set(tx, 1.2 + 4.2, tz);
        const roof = new THREE.Mesh(towerRoofGeo, roofMat);
        roof.position.set(tx, 1.2 + 8.4 + 1.4, tz);
        g.add(tower, roof);
      }
    }
    const gate = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.2, 2.2), woodMat);
    gate.position.set(-3.2, 1.2 + 1.6, 0);
    const entryGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.75, 2.85),
      new THREE.MeshBasicMaterial({ color: '#67e8f9', transparent: true, opacity: 0.78, side: THREE.DoubleSide }),
    );
    entryGlow.rotation.y = Math.PI / 2; // Flush with the -X fortress facade!
    entryGlow.position.set(-3.38, 1.2 + 1.48, 0);
    const entryArch = new THREE.Mesh(
      new THREE.TorusGeometry(1.08, 0.16, 8, 16, Math.PI),
      new THREE.MeshStandardMaterial({ color: '#a78bfa', emissive: '#7c3aed', emissiveIntensity: 0.65, metalness: 0.35, roughness: 0.3 }),
    );
    entryArch.rotation.y = Math.PI / 2; // Spans -Z..+Z cleanly over the -X portal!
    entryArch.position.set(-3.36, 1.2 + 2.85, 0);
    const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.2, 6), steelMat);
    flagPole.position.set(0, 1.2 + 6.4 + 1.6, 0);
    const flag = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.9, 0.05),
      registerRgb(new THREE.MeshBasicMaterial({ color: '#a855f7', side: THREE.DoubleSide }), 0.6, 0.15, 0.95, 0.6),
    );
    flag.position.set(0.85, 1.2 + 6.4 + 2.7, 0);
    g.add(entryGlow, entryArch, gate, flagPole, flag);
    queueIslandRocks(x, z, r, 6, 77);
    queueIslandPalm(x, z, 7.5, 8.0, 4.2, 2.0, true);
    addIslandSign(g, x, z, r, '🏰 BENTENG KODE', '#6d28d9', 4.2);
    islandAnims.push({ kind: 'flag', mesh: flag });
    registerIsland('fortress', { id: 'Pulau Benteng Kode', en: 'Code Fortress Isle' }, '🏰', x, z, r, 3);
  }

  // 3. 🗼 Monas +62 Isle (South)
  {
    const x = 30;
    const z = 118;
    const r = 12;
    const g = makeIslandBase(x, z, r);
    const whiteMat = new THREE.MeshLambertMaterial({ color: '#f8fafc' });
    const plinth = new THREE.Mesh(new RoundedBoxGeometry(9, 1.6, 9, 2, 0.1), whiteMat);
    plinth.position.y = 1.2 + 0.8;
    const plinthBand = new THREE.Mesh(new THREE.BoxGeometry(9.08, 0.2, 9.08), antiqueGoldMat);
    plinthBand.position.y = 1.2 + 1.32;
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 2.6, 1.4, 4), whiteMat);
    cup.rotation.y = Math.PI / 4;
    cup.position.y = 1.2 + 1.6 + 0.7;
    const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.35, 19, 4), whiteMat);
    obelisk.rotation.y = Math.PI / 4;
    obelisk.position.y = 1.2 + 3.0 + 9.5;
    const holder = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 0.75, 0.9, 8), antiqueGoldMat);
    holder.position.y = 1.2 + 22.0 + 0.45;
    const flameGlow = new THREE.Mesh(
      new THREE.SphereGeometry(0.68, 10, 8),
      new THREE.MeshBasicMaterial({ color: '#fbbf24', transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    flameGlow.position.y = 1.2 + 22.9 + 1.05;
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.95, 2.6, 8),
      new THREE.MeshStandardMaterial({ color: '#fde047', emissive: '#facc15', emissiveIntensity: 1.5, metalness: 0.6, roughness: 0.25 }),
    );
    flame.position.y = 1.2 + 22.9 + 1.3;
    g.add(plinth, plinthBand, cup, obelisk, holder, flameGlow, flame);
    const monasPineInst = new THREE.InstancedMesh(new THREE.ConeGeometry(1.0, 3.0, 7), monasPineMat, 6);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      islRockDummy.position.set(Math.cos(a) * 7.4, 1.2 + 1.5, Math.sin(a) * 7.4);
      islRockDummy.rotation.set(0, a, 0);
      islRockDummy.scale.setScalar(1);
      islRockDummy.updateMatrix();
      monasPineInst.setMatrixAt(i, islRockDummy.matrix);
    }
    monasPineInst.instanceMatrix.needsUpdate = true;
    g.add(monasPineInst);
    queueIslandRocks(x, z, r, 5, 62);
    addIslandSign(g, x, z, r, '🗼 PULAU MONAS +62', '#dc2626', 4.2);
    islandAnims.push({ kind: 'flame', mesh: flame });
    registerIsland('monas', { id: 'Pulau Monas +62', en: 'Monas +62 Isle' }, '🗼', x, z, r, 4);
  }

  // 4. 🏝 Chill Beach Isle (West)
  {
    const x = -118;
    const z = -24;
    const r = 13;
    const g = makeIslandBase(x, z, r);
    queueIslandPalm(x, z, -4.5, -5.5, 4.8, 0.3, true);
    queueIslandPalm(x, z, 5.0, -6.5, 4.4, 1.4, true);
    queueIslandPalm(x, z, -6.5, 4.5, 4.2, 2.2, true);
    queueIslandPalm(x, z, 3.5, 6.5, 5.0, 3.1, true);
    queueIslandPalm(x, z, 0.5, -1.0, 5.4, 0.9, true);
    const umbColors = ['#ef4444', '#facc15', '#38bdf8'];
    const umbPoleGeo = new THREE.CylinderGeometry(0.06, 0.06, 2.4, 6);
    const umbTopGeo = new THREE.ConeGeometry(1.55, 0.58, 12, 1, true);
    const towelGeo = new THREE.BoxGeometry(0.95, 0.05, 1.85);
    umbColors.forEach((c, i) => {
      const a = (i / 3) * Math.PI * 1.1 - 0.4;
      const ux = Math.cos(a) * 8.2;
      const uz = Math.sin(a) * 8.2;
      const pole = new THREE.Mesh(umbPoleGeo, steelMat);
      pole.position.set(ux, 1.2 + 1.2, uz);
      const top = new THREE.Mesh(
        umbTopGeo,
        new THREE.MeshLambertMaterial({ map: createUmbrellaTexture(c, '#fffaf4'), side: THREE.DoubleSide }),
      );
      top.position.set(ux, 1.2 + 2.52, uz);
      const towel = new THREE.Mesh(towelGeo, new THREE.MeshLambertMaterial({ color: c }));
      towel.position.set(ux + 1.05, 1.23, uz);
      g.add(pole, top, towel);
    });
    const hut = new THREE.Mesh(new RoundedBoxGeometry(3.2, 2.2, 3.2, 2, 0.08), villaWoodMat);
    hut.position.set(-1.5, 1.2 + 1.1, 7.0);
    const hutDoor = new THREE.Mesh(new RoundedBoxGeometry(0.82, 1.55, 0.08, 2, 0.04), darkMetalMat);
    hutDoor.position.set(-1.95, 1.2 + 0.78, 5.36);
    const hutWindow = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.62, 0.08), glassTrimMat);
    hutWindow.position.set(-0.68, 1.2 + 1.36, 5.36); // Flush inside the hut's front wall!
    const thatch = new THREE.Mesh(new THREE.ConeGeometry(3.0, 1.8, 4), new THREE.MeshLambertMaterial({ color: '#d4a373' }));
    thatch.rotation.y = Math.PI / 4;
    thatch.position.set(-1.5, 1.2 + 2.2 + 0.9, 7.0);
    g.add(hut, hutDoor, hutWindow, thatch);
    queueIslandRocks(x, z, r, 5, 93);
    addIslandSign(g, x, z, r, '🏝 PANTAI SANTAI', '#0891b2', 4.2);
    registerIsland('beach', { id: 'Pulau Pantai Santai', en: 'Chill Beach Isle' }, '🏝', x, z, r, 5);
  }

  // 5. 💎 Treasure Isle (North-East, glowing beam visible from afar)
  {
    const x = 98;
    const z = -98;
    const r = 8.5;
    const g = makeIslandBase(x, z, r, false);
    const baseY = 0.94; // Flush on top of sandy beachShelf!
    const chest = new THREE.Mesh(new RoundedBoxGeometry(1.9, 1.1, 1.3, 2, 0.08), new THREE.MeshLambertMaterial({ color: '#7c2d12' }));
    chest.position.y = baseY + 0.55;
    const lid = new THREE.Mesh(new RoundedBoxGeometry(2.0, 0.35, 1.4, 2, 0.08), antiqueGoldMat);
    lid.position.set(0, baseY + 1.25, -0.25);
    lid.rotation.x = -0.55;
    const chestTrimMat = new THREE.MeshStandardMaterial({ color: '#fbbf24', metalness: 0.82, roughness: 0.22 });
    const chestBand = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.13, 1.38), chestTrimMat);
    chestBand.position.y = baseY + 0.72;
    const lock = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.36, 0.12), chestTrimMat);
    lock.position.set(0, baseY + 0.86, 0.68); // Front clasp on +Z side (opposite the rear hinged lid!)
    const coinMat = new THREE.MeshStandardMaterial({ color: '#fde047', emissive: '#f59e0b', emissiveIntensity: 0.7, metalness: 0.86, roughness: 0.2 });
    const coinInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.22, 0.09, 10), coinMat, 7);
    for (let coin = 0; coin < 7; coin++) {
      islRockDummy.position.set(-0.55 + (coin % 4) * 0.35, baseY + 1.16 + Math.floor(coin / 4) * 0.11, -0.1 + (coin % 2) * 0.22);
      islRockDummy.rotation.set(Math.PI / 2, coin * 0.35, 0);
      islRockDummy.scale.setScalar(1);
      islRockDummy.updateMatrix();
      coinInst.setMatrixAt(coin, islRockDummy.matrix);
    }
    coinInst.instanceMatrix.needsUpdate = true;
    const gemGeo = new THREE.OctahedronGeometry(0.18, 0);
    const rubyGem = new THREE.Mesh(gemGeo, new THREE.MeshStandardMaterial({ color: '#f43f5e', emissive: '#e11d48', emissiveIntensity: 0.85, roughness: 0.15 }));
    rubyGem.position.set(-0.34, baseY + 1.28, 0.24);
    const emeraldGem = new THREE.Mesh(gemGeo, new THREE.MeshStandardMaterial({ color: '#10b981', emissive: '#059669', emissiveIntensity: 0.85, roughness: 0.15 }));
    emeraldGem.position.set(0.36, baseY + 1.26, 0.22);
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.7, 1.3, 26, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: '#fde047', transparent: true, opacity: 0.26, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }),
    );
    beam.position.y = baseY + 13;
    g.add(chest, lid, chestBand, lock, coinInst, rubyGem, emeraldGem, beam);
    queueIslandPalm(x, z, 4.0, -3.0, 4.2, 0.5, false);
    queueIslandRocks(x, z, r, 6, 15);
    addIslandSign(g, x, z, r, '💎 HARTA KARUN', '#ca8a04', 3.6);
    islandAnims.push({ kind: 'beam', mesh: beam });
    registerIsland('treasure', { id: 'Pulau Harta Karun', en: 'Treasure Isle' }, '💎', x, z, r, 6);
  }

  // 6. 🔮 Crystal SNBT Isle (South-West — Giant Neon Portal + 7 Orbiting Crystals honoring latihan-snbt-3d!)
  {
    const x = -92;
    const z = 92;
    const r = 11.5;
    const g = makeIslandBase(x, z, r);
    const cyberSlateMat = new THREE.MeshLambertMaterial({ color: '#1e293b' });
    const stage1 = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.4, 0.56, 18), cyberSlateMat);
    stage1.position.y = 1.2 + 0.28;
    const stage2 = new THREE.Mesh(new THREE.CylinderGeometry(4.1, 4.6, 0.44, 18), new THREE.MeshLambertMaterial({ color: '#0f172a' }));
    stage2.position.y = 1.2 + 0.78;
    const stageRing = new THREE.Mesh(
      new THREE.TorusGeometry(4.9, 0.14, 8, 32),
      registerRgb(new THREE.MeshStandardMaterial({ color: '#22d3ee', emissive: '#06b6d4', emissiveIntensity: 1.8 }), 0.1, 0.14, 0.96, 0.6, true),
    );
    stageRing.rotation.x = Math.PI / 2;
    stageRing.position.y = 1.2 + 0.6;

    const giantPortalOuter = new THREE.Mesh(
      new THREE.TorusGeometry(4.6, 0.24, 10, 32),
      registerRgb(new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0ea5e9', emissiveIntensity: 1.7 }), 0.35, 0.12, 0.96, 0.58, true),
    );
    giantPortalOuter.position.y = 1.2 + 6.4;
    const giantPortalInner = new THREE.Mesh(
      new THREE.TorusGeometry(3.25, 0.14, 8, 28),
      registerRgb(new THREE.MeshStandardMaterial({ color: '#a855f7', emissive: '#7c3aed', emissiveIntensity: 1.7 }), 0.72, 0.15, 0.96, 0.6, true),
    );
    giantPortalInner.position.y = 1.2 + 6.4;

    const giantCore = new THREE.Mesh(
      snbtCrystalGeo,
      new THREE.MeshStandardMaterial({ color: '#67e8f9', emissive: '#06b6d4', emissiveIntensity: 1.65, roughness: 0.14, metalness: 0.25 }),
    );
    giantCore.scale.set(3.2, 5.2, 3.2);
    giantCore.position.y = 1.2 + 6.4;

    const crystalIsleOrbit = new THREE.Group();
    crystalIsleOrbit.position.y = 1.2 + 6.4;
    snbtSubtestColors.forEach((hex, idx) => {
      const a = (idx / 7) * Math.PI * 2;
      const c = new THREE.Mesh(
        snbtCrystalGeo,
        new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 1.15, roughness: 0.16, metalness: 0.2 }),
      );
      c.scale.set(1.85, 3.1, 1.85);
      c.position.set(Math.cos(a) * 5.6, Math.sin(a * 2) * 0.95, Math.sin(a) * 5.6);
      crystalIsleOrbit.add(c);
    });

    g.add(stage1, stage2, stageRing, giantPortalOuter, giantPortalInner, giantCore, crystalIsleOrbit);
    queueIslandPalm(x, z, -7.2, -5.5, 4.4, 1.1, true);
    queueIslandPalm(x, z, -6.5, 5.6, 4.1, 2.7, true);
    queueIslandRocks(x, z, r, 5, 108);
    addIslandSign(g, x, z, r, '🔮 PULAU KRISTAL 3D', '#0891b2', 4.4);
    islandAnims.push({ kind: 'portalOuter', mesh: giantPortalOuter });
    islandAnims.push({ kind: 'portalInner', mesh: giantPortalInner });
    islandAnims.push({ kind: 'crystalOrbit', mesh: crystalIsleOrbit });
    islandAnims.push({ kind: 'crystalCore', mesh: giantCore, baseY: 1.2 + 6.4 });
    registerIsland('crystal', { id: 'Pulau Kristal 3D', en: 'Crystal SNBT Isle' }, '🔮', x, z, r, 7);
  }

  // ---- 2 Playful Breaching Ocean Dolphins (Graceful Jumping Arcs in the Turquoise Sea!)
  const dolphinSpecs = [
    { cx: 76, cz: 38, r: 9.5, spd: 0.52, phase: 0.3 },
    { cx: -64, cz: -68, r: 10.5, spd: -0.46, phase: 2.6 },
  ];
  const dolphinMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.22, metalness: 0.25 });
  const dolphinBellyMat = new THREE.MeshLambertMaterial({ color: '#e0f2fe' });
  const dolphinBodyGeo = new THREE.SphereGeometry(0.45, 10, 8);
  const dolphinFinGeo = new THREE.ConeGeometry(0.18, 0.52, 5);
  const dolphinFlukeGeo = new THREE.BoxGeometry(0.75, 0.08, 0.32);
  const dolphins = dolphinSpecs.map((sp) => {
    const dg = new THREE.Group();
    const body = new THREE.Mesh(dolphinBodyGeo, dolphinMat);
    body.scale.set(0.75, 0.72, 2.35);
    const snout = new THREE.Mesh(dolphinFinGeo, dolphinMat);
    snout.rotation.x = Math.PI / 2;
    snout.scale.set(0.7, 0.9, 0.7);
    snout.position.set(0, -0.04, 1.15);
    const dorsal = new THREE.Mesh(dolphinFinGeo, dolphinMat);
    dorsal.position.set(0, 0.42, -0.1);
    dorsal.rotation.x = -0.45;
    const belly = new THREE.Mesh(dolphinBodyGeo, dolphinBellyMat);
    belly.scale.set(0.58, 0.4, 1.8);
    belly.position.set(0, -0.16, 0.08);
    const fluke = new THREE.Mesh(dolphinFlukeGeo, dolphinMat);
    fluke.position.set(0, 0.02, -1.12);
    dg.add(body, snout, dorsal, belly, fluke);
    scene.add(dg);
    return { group: dg, ...sp };
  });

  // Batch ALL 9 Ocean-Island Palms (curved 5-seg trunks + coconuts + arched 2-seg fronds) into 3 InstancedMeshes!
  {
    const iTrunkMats = [];
    const iFrondMats = [];
    const iNutMats = [];
    const pParent = new THREE.Object3D();
    const pChild = new THREE.Object3D();
    const pFrondPivot = new THREE.Object3D();
    const pFrondChild = new THREE.Object3D();
    pParent.add(pChild);
    pFrondPivot.add(pFrondChild);

    for (const sp of islandPalmSpecs) {
      pParent.position.set(sp.wx, sp.wy, sp.wz);
      pParent.rotation.set(0, sp.rotY, 0);
      pParent.scale.setScalar(sp.scale);
      pParent.updateMatrixWorld(true);

      let curY = 0;
      let curX = 0;
      for (let s = 0; s < 5; s++) {
        const segH = 0.72;
        const taper = 1 - s * 0.11;
        pChild.position.set(curX + s * 0.09, curY + segH * 0.48, 0);
        pChild.rotation.set(0, 0, -0.09 * (s + 1));
        pChild.scale.set(taper, 1, taper);
        pChild.updateMatrixWorld(true);
        iTrunkMats.push(pChild.matrixWorld.clone());
        curX += Math.sin(0.09 * (s + 1)) * segH * 0.6;
        curY += segH * 0.92;
      }

      const crownX = curX + 0.34;
      const crownY = curY + 0.08;
      for (let c = 0; c < 3; c++) {
        const ca = (c / 3) * Math.PI * 2;
        pChild.position.set(crownX + Math.cos(ca) * 0.16, crownY - 0.14, Math.sin(ca) * 0.16);
        pChild.rotation.set(0, 0, 0);
        pChild.scale.setScalar(1);
        pChild.updateMatrixWorld(true);
        iNutMats.push(pChild.matrixWorld.clone());
      }

      pParent.add(pFrondPivot);
      pFrondPivot.position.set(crownX, crownY, 0);
      for (let f = 0; f < 6; f++) {
        pFrondPivot.rotation.set(0, (f / 6) * Math.PI * 2 + 0.25, 0);
        pFrondPivot.updateMatrixWorld(true);

        pFrondChild.position.set(0.72, 0.14, 0);
        pFrondChild.rotation.set(0, 0, 0.2);
        pFrondChild.scale.set(1.45, 0.07, 0.56);
        pFrondChild.updateMatrixWorld(true);
        iFrondMats.push(pFrondChild.matrixWorld.clone());

        pFrondChild.position.set(1.86, 0.04, 0);
        pFrondChild.rotation.set(0, 0, -0.42);
        pFrondChild.scale.set(1.16, 0.06, 0.4);
        pFrondChild.updateMatrixWorld(true);
        iFrondMats.push(pFrondChild.matrixWorld.clone());
      }
      pParent.remove(pFrondPivot);
    }

    const islandPalmTrunkInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.17, 0.2, 0.72, 6), palmTrunkMat2, iTrunkMats.length);
    iTrunkMats.forEach((m, i) => islandPalmTrunkInst.setMatrixAt(i, m));
    islandPalmTrunkInst.instanceMatrix.needsUpdate = true;

    const islandPalmFrondInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), palmLeafMat2, iFrondMats.length);
    iFrondMats.forEach((m, i) => islandPalmFrondInst.setMatrixAt(i, m));
    islandPalmFrondInst.instanceMatrix.needsUpdate = true;

    const islandPalmNutInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.14, 6, 6), palmNutMat2, iNutMats.length);
    iNutMats.forEach((m, i) => islandPalmNutInst.setMatrixAt(i, m));
    islandPalmNutInst.instanceMatrix.needsUpdate = true;

    const islandRockInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), islandRockMat, islandRockMats.length);
    islandRockMats.forEach((m, i) => islandRockInst.setMatrixAt(i, m));
    islandRockInst.instanceMatrix.needsUpdate = true;

    scene.add(islandPalmTrunkInst, islandPalmFrondInst, islandPalmNutInst, islandRockInst);
  }

  // ---- 8 Gliding Archipelago Seagulls (Only 3 InstancedMesh Draw Calls Total!)
  const gullSpecs = [
    { cx: 12, cz: -18, r: 34, y: 16.5, spd: 0.22, phase: 0.2 },
    { cx: -16, cz: 10, r: 42, y: 18.8, spd: -0.19, phase: 1.7 },
    { cx: 52, cz: 18, r: 28, y: 15.2, spd: 0.27, phase: 2.8 },
    { cx: -15, cz: -102, r: 26, y: 21.5, spd: 0.24, phase: 0.9 },
    { cx: 108, cz: 26, r: 24, y: 19.2, spd: -0.25, phase: 4.1 },
    { cx: 26, cz: 112, r: 25, y: 22.0, spd: 0.21, phase: 5.0 },
    { cx: -112, cz: -20, r: 24, y: 16.0, spd: -0.23, phase: 3.4 },
    { cx: 92, cz: -92, r: 22, y: 17.4, spd: 0.28, phase: 2.1 },
  ];
  const gullMat = new THREE.MeshLambertMaterial({ color: '#fffaf4' });
  const gullBodyGeo = new THREE.ConeGeometry(0.11, 0.52, 5);
  gullBodyGeo.rotateX(Math.PI / 2);
  const gullWingGeo = new THREE.BoxGeometry(0.62, 0.04, 0.18);
  const gullBodyInst = new THREE.InstancedMesh(gullBodyGeo, gullMat, gullSpecs.length);
  const gullWingLInst = new THREE.InstancedMesh(gullWingGeo, gullMat, gullSpecs.length);
  const gullWingRInst = new THREE.InstancedMesh(gullWingGeo, gullMat, gullSpecs.length);
  gullBodyInst.frustumCulled = false;
  gullWingLInst.frustumCulled = false;
  gullWingRInst.frustumCulled = false;
  scene.add(gullBodyInst, gullWingLInst, gullWingRInst);
  const gullParent = new THREE.Object3D();
  const gullWingDummy = new THREE.Object3D();
  gullParent.add(gullWingDummy);
  function updateSeagulls(now) {
    for (let i = 0; i < gullSpecs.length; i++) {
      const g = gullSpecs[i];
      const ang = now * g.spd + g.phase;
      const gx = g.cx + Math.cos(ang) * g.r;
      const gz = g.cz + Math.sin(ang) * g.r;
      const gy = g.y + Math.sin(now * 1.4 + g.phase) * 0.85;
      const heading = g.spd > 0 ? -ang : -ang + Math.PI;
      const flap = Math.sin(now * 5.8 + g.phase * 3.1) * 0.42;

      gullParent.position.set(gx, gy, gz);
      gullParent.rotation.set(0, heading, g.spd > 0 ? -0.14 : 0.14);
      gullParent.updateMatrixWorld(true);
      gullBodyInst.setMatrixAt(i, gullParent.matrixWorld);

      gullWingDummy.position.set(-0.31, Math.sin(flap) * 0.12, 0);
      gullWingDummy.rotation.set(0, 0, -flap);
      gullWingDummy.updateMatrixWorld(true);
      gullWingLInst.setMatrixAt(i, gullWingDummy.matrixWorld);

      gullWingDummy.position.set(0.31, Math.sin(flap) * 0.12, 0);
      gullWingDummy.rotation.set(0, 0, flap);
      gullWingDummy.updateMatrixWorld(true);
      gullWingRInst.setMatrixAt(i, gullWingDummy.matrixWorld);
    }
    gullBodyInst.instanceMatrix.needsUpdate = true;
    gullWingLInst.instanceMatrix.needsUpdate = true;
    gullWingRInst.instanceMatrix.needsUpdate = true;
  }
  updateSeagulls(0);

  function pushBoatOutOfBox(minX, maxX, minZ, maxZ) {
    if (boat.x > minX && boat.x < maxX && boat.z > minZ && boat.z < maxZ) {
      const dl = boat.x - minX;
      const dr = maxX - boat.x;
      const dn = boat.z - minZ;
      const ds = maxZ - boat.z;
      const m = Math.min(dl, dr, dn, ds);
      if (m === dl) boat.x = minX;
      else if (m === dr) boat.x = maxX;
      else if (m === dn) boat.z = minZ;
      else boat.z = maxZ;
      boat.speed *= 0.45;
    }
  }

  function stepBoatPhysics(dt, now) {
    let fwd = 0;
    let turnIn = 0;
    let direct = false;
    if (!paused && !photoMode) {
      let vx = 0;
      let vy = 0;
      if (joyInput.active) {
        vx = joyInput.x;
        vy = joyInput.y;
        direct = true;
      } else if (driveMode === 'easy') {
        const kx = (controls.right ? 1 : 0) - (controls.left ? 1 : 0);
        const ky = (controls.backward ? 1 : 0) - (controls.forward ? 1 : 0);
        if (kx || ky) {
          const km = Math.hypot(kx, ky);
          vx = kx / km;
          vy = ky / km;
          direct = true;
        }
      } else {
        fwd = (controls.forward ? 1 : 0) - (controls.backward ? 1 : 0);
        turnIn = (controls.left ? 1 : 0) - (controls.right ? 1 : 0);
      }

      if (direct) {
        const mag = Math.min(1, Math.hypot(vx, vy));
        const sinY = Math.sin(camYaw);
        const cosY = Math.cos(camYaw);
        const wx = cosY * vx - sinY * -vy;
        const wz = -sinY * vx - cosY * -vy;
        const diff = shortAngleDist(boat.heading, Math.atan2(-wx, -wz));
        boat.heading += THREE.MathUtils.clamp(diff, -2.5 * dt, 2.5 * dt);
        turnIn = THREE.MathUtils.clamp(diff * 1.2, -1, 1);
        fwd = mag * (Math.abs(diff) > 2.0 ? 0.35 : 1);
      } else if (fwd === 0 && turnIn === 0 && autoDriveTarget) {
        const dx = autoDriveTarget.x - boat.x;
        const dz = autoDriveTarget.z - boat.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 3.2) {
          autoDriveTarget = null;
          waypointGroup.visible = false;
        } else {
          const diff = shortAngleDist(boat.heading, Math.atan2(-dx, -dz));
          boat.heading += THREE.MathUtils.clamp(diff, -2.2 * dt, 2.2 * dt);
          turnIn = THREE.MathUtils.clamp(diff * 1.2, -1, 1);
          fwd = Math.abs(diff) > 1.8 ? 0.4 : dist < 10 ? 0.6 : 1;
          direct = true;
        }
      }
    }

    const boosting = !paused && !photoMode && controls.boost && boat.speed > 1;
    const maxSpeed = boosting ? 32 : 20;
    if (fwd > 0) boat.speed += (boosting ? 30 : 17) * fwd * dt;
    else if (fwd < 0) boat.speed -= 15 * dt;
    else boat.speed *= Math.exp(-1.3 * dt);
    if (!paused && controls.brake) boat.speed *= Math.exp(-3.2 * dt);
    boat.speed = THREE.MathUtils.clamp(boat.speed, -7, maxSpeed);
    if (Math.abs(boat.speed) < 0.05 && fwd === 0) boat.speed = 0;

    boat.steer = THREE.MathUtils.lerp(boat.steer, turnIn, 1 - Math.exp(-6 * dt));
    if (!direct && Math.abs(boat.speed) > 0.3) {
      boat.heading += boat.steer * 1.5 * Math.min(Math.abs(boat.speed) / 6, 1) * Math.sign(boat.speed) * dt;
    }

    const dirX = -Math.sin(boat.heading);
    const dirZ = -Math.cos(boat.heading);
    boat.x += dirX * boat.speed * dt;
    boat.z += dirZ * boat.speed * dt;

    // Shore collisions: main island, wooden pier, islets & ocean islands
    pushBoatOutOfBox(-MAIN_BOX, MAIN_BOX, -MAIN_BOX, MAIN_BOX);
    pushBoatOutOfBox(MAIN_BOX - 1, ISLAND_HALF + 8.4 + BOAT_RADIUS, 21 - 1.6 - BOAT_RADIUS, 21 + 1.6 + BOAT_RADIUS);
    for (const c of oceanColliders) {
      const dx = boat.x - c.x;
      const dz = boat.z - c.z;
      const minD = c.r + BOAT_RADIUS;
      const dSq = dx * dx + dz * dz;
      if (dSq < minD * minD && dSq > 0.0001) {
        const d = Math.sqrt(dSq);
        boat.x = c.x + (dx / d) * minD;
        boat.z = c.z + (dz / d) * minD;
        boat.speed *= 0.5;
      }
    }
    const rr = Math.hypot(boat.x, boat.z);
    if (rr > OCEAN_LIMIT) {
      boat.x *= OCEAN_LIMIT / rr;
      boat.z *= OCEAN_LIMIT / rr;
      boat.speed *= 0.5;
    }

    const sp = Math.min(Math.abs(boat.speed) / 20, 1.3);
    boat.pitch = THREE.MathUtils.lerp(boat.pitch, sp * 0.09 + (fwd > 0 ? 0.03 : 0), 1 - Math.exp(-4 * dt));
    boat.roll = THREE.MathUtils.lerp(boat.roll, -boat.steer * sp * 0.16, 1 - Math.exp(-4 * dt));
    const bob = reducedMotion ? 0 : Math.sin(now * 1.9 + boat.x * 0.1) * 0.09;
    boatRoot.position.set(boat.x, -0.52 + bob, boat.z);
    boatRoot.rotation.set(
      boat.pitch + (reducedMotion ? 0 : Math.sin(now * 1.4) * 0.025),
      boat.heading,
      boat.roll + (reducedMotion ? 0 : Math.cos(now * 1.2) * 0.03),
      'YXZ',
    );

    // Foamy wake trail (RGB sparkle while turbo boosting!)
    boat.wakeTimer -= dt;
    if (Math.abs(boat.speed) > 2.5 && boat.wakeTimer <= 0) {
      boat.wakeTimer = boosting ? 0.035 : 0.06;
      const rX = Math.cos(boat.heading);
      const rZ = -Math.sin(boat.heading);
      const wakeCols = ['#38bdf8', '#a855f7', '#ec4899', '#22d3ee'];
      const col = boosting ? wakeCols[Math.floor(now * 12) % wakeCols.length] : '#f0f9ff';
      for (const side of [-0.85, 0.85]) {
        spawnParticle(
          boat.x - dirX * 2.7 + rX * side,
          -0.42,
          boat.z - dirZ * 2.7 + rZ * side,
          rX * side * 1.8 - dirX * 1.2,
          0.7,
          rZ * side * 1.8 - dirZ * 1.2,
          col,
          0.55,
          0.85,
        );
      }
    }
    if (controls.fire) fireSpaceLaser();
    return boosting;
  }

  function updateIslandDiscovery() {
    let near = null;
    for (const isl of extraIslands) {
      const d = Math.hypot(boat.x - isl.x, boat.z - isl.z);
      if (d < isl.r + 22) near = isl;
      if (!isl.visited && d < isl.r + 11) {
        isl.visited = true;
        islandsVisited++;
        onSoundEvent('star');
        for (let c = 0; c < 12; c++) {
          const ang = (c / 12) * Math.PI * 2;
          spawnParticle(boat.x, 0.6, boat.z, Math.cos(ang) * 4, 3.5, Math.sin(ang) * 4, '#fde047', 0.5, 0.8);
        }
        onIslandVisited({ id: isl.id, name: isl.name, icon: isl.icon, count: islandsVisited, total: extraIslands.length });
      }
    }
    currentIslandName = near ? near.name : null;
  }

  function boardBoat() {
    if (vehicleMode === 'boat') return;
    warpAnim = null;
    autoDriveTarget = null;
    waypointGroup.visible = false;
    clearControls();
    car.x = BOAT_PAD.x;
    car.z = BOAT_PAD.z;
    car.y = 0;
    car.vy = 0;
    car.speed = 0;
    car.airborne = false;
    car.heading = -Math.PI / 2;
    carRoot.position.set(car.x, 0, car.z);
    carRoot.rotation.y = car.heading;
    vehicleMode = 'boat';
    boat.x = BOAT_DOCK.x;
    boat.z = BOAT_DOCK.z;
    boat.heading = BOAT_DOCK.heading;
    boat.speed = 0;
    boat.steer = 0;
    camDist = Math.max(camDist, 27);
    onSoundEvent('warp');
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      spawnParticle(boat.x, -0.3, boat.z, Math.cos(a) * 3.6, 2.2, Math.sin(a) * 3.6, '#e0f2fe', 0.55, 0.6);
    }
    if (activePad) {
      activePad = null;
      onPadChange(null);
    }
    renderer.shadowMap.needsUpdate = true;
    onVehicleChange('boat');
  }

  function leaveBoat() {
    if (vehicleMode !== 'boat') return;
    vehicleMode = 'car';
    autoDriveTarget = null;
    waypointGroup.visible = false;
    clearControls();
    boat.x = BOAT_DOCK.x;
    boat.z = BOAT_DOCK.z;
    boat.heading = BOAT_DOCK.heading;
    boat.speed = 0;
    boat.pitch = 0;
    boat.roll = 0;
    boatRoot.position.set(boat.x, -0.52, boat.z);
    boatRoot.rotation.set(0, boat.heading, 0, 'YXZ');
    car.x = BOAT_PAD.x - 4.2;
    car.z = BOAT_PAD.z;
    car.y = 0;
    car.speed = 0;
    car.heading = Math.PI / 2;
    car.landingSquish = 0.14;
    sunMotes.position.set(0, 0, 0);
    currentIslandName = null;
    camDist = Math.min(camDist, 26);
    onSoundEvent('reset');
    renderer.shadowMap.needsUpdate = true;
    onVehicleChange('car');
  }

  function toggleBoat() {
    if (spacePhase !== 'earth') return;
    if (vehicleMode === 'boat') leaveBoat();
    else boardBoat();
  }

  // =========================================================================
  // 11B-2. ROCKET LAUNCHPAD + LAZY-LOADED HELIOCENTRIC 3D SOLAR SYSTEM REALM!
  // =========================================================================
  const rocketLaunchpad = createRocketLaunchpad({
    scene,
    x: 40.5,
    z: -36.0,
    addStaticCollider,
    registerRgb,
    createSignPlankTexture,
    createInteractivePad,
    clickableMeshes,
  });

  let spaceRealm = null;
  let spaceRealmPromise = null;
  let pendingOrbitSpeed = 1.0;

  function ensureSpaceRealm() {
    if (spaceRealm) return Promise.resolve(spaceRealm);
    if (!spaceRealmPromise) {
      spaceRealmPromise = import('./spaceWorld.js').then(({ createSpaceRealm }) => {
        spaceRealm = createSpaceRealm({
          registerRgb,
          isMobileGpu,
        });
        if (spaceRealm.spaceShip?.applyShipSkin) {
          spaceRealm.spaceShip.applyShipSkin(currentCarSkin);
        }
        spaceRealm.setOrbitSpeed(pendingOrbitSpeed);
        return spaceRealm;
      });
    }
    return spaceRealmPromise;
  }

  let spacePhase = 'earth'; // 'earth' | 'launching' | 'space' | 'landing'
  let launchStartNow = 0;
  let warpOverlayTriggered = false;
  let spaceVisitedCount = 0;
  let asteroidsDestroyed = 0;
  let currentSpaceLandmark = null;
  let spaceAutoTarget = null;
  let spaceOrbitOffset = 0;
  let ringBoostTimer = 0;
  let solarSlingshotCooldown = 0;

  function setOrbitSpeed(mult) {
    pendingOrbitSpeed = Math.max(0, Math.min(8, Number(mult) || 0));
    if (spaceRealm) spaceRealm.setOrbitSpeed(pendingOrbitSpeed);
    return pendingOrbitSpeed;
  }

  function getOrbitSpeed() {
    return spaceRealm ? spaceRealm.getOrbitSpeed() : pendingOrbitSpeed;
  }

  function cycleOrbitSpeed() {
    const cur = getOrbitSpeed();
    const next = cur === 1 ? 4 : cur > 1 ? 0 : 1;
    return setOrbitSpeed(next);
  }

  function triggerSolarSlingshot() {
    if (!spaceRealm || spacePhase !== 'space') return;
    ringBoostTimer = 2.4;
    solarSlingshotCooldown = 4.5;
    spaceCraft.speed = Math.max(spaceCraft.speed, 94);
    onSoundEvent('boostRing');
    const cols = ['#fde047', '#fb923c', '#ffffff', '#38bdf8'];
    for (let k = 0; k < 22; k++) {
      const a = (k / 22) * Math.PI * 2;
      spaceRealm.spawnIon(
        spaceCraft.x + Math.cos(a) * 2.8,
        spaceCraft.y + Math.sin(a) * 2.0,
        spaceCraft.z + Math.sin(a) * 2.8,
        Math.cos(a) * 9.5,
        Math.sin(a) * 7.5,
        Math.sin(a * 2) * 8.5,
        cols[k % cols.length],
        1.05,
      );
    }
  }

  function fireSpaceLaser() {
    if (!spaceRealm || spacePhase !== 'space' || paused || photoMode) return false;
    const fired = spaceRealm.fireLasers(
      spaceCraft.x,
      spaceCraft.y,
      spaceCraft.z,
      spaceCraft.heading,
      spaceCraft.pitch,
    );
    if (fired) onSoundEvent('laser');
    return fired;
  }
  const SPACE_LIMIT = 265;
  const spaceCraft = {
    x: 0,
    y: 22,
    z: 98,
    vy: 0,
    heading: 0,
    speed: 0,
    steer: 0,
    roll: 0,
    pitch: 0,
    ionTimer: 0,
    ionSide: 1,
  };

  function flyToSpaceLandmark(landmarkId) {
    if (!spaceRealm || spacePhase !== 'space') return;
    const lm = spaceRealm.spaceLandmarks.find((l) => l.id === landmarkId);
    if (!lm) return;
    spaceAutoTarget = lm;
    spaceOrbitOffset = 0;
    spaceRealm.autoBeacon.position.set(lm.x, lm.y, lm.z);
    spaceRealm.autoBeacon.visible = true;
    onSoundEvent('clickDrive');
  }

  function enterSpaceInstant() {
    if (!spaceRealm) {
      onSpaceStateChange({ state: 'loading', mode: 'toSpace' });
      ensureSpaceRealm().then(() => {
        if (spacePhase !== 'landing') enterSpaceInstant();
      });
      return;
    }
    if (vehicleMode === 'boat') leaveBoat();
    clearControls();
    warpAnim = null;
    autoDriveTarget = null;
    spaceAutoTarget = null;
    spaceRealm.autoBeacon.visible = false;
    waypointGroup.visible = false;
    spacePhase = 'space';
    launchStartNow = 0;
    warpOverlayTriggered = false;
    ringBoostTimer = 0;
    solarSlingshotCooldown = 0;
    spaceOrbitOffset = 0;
    spaceCraft.x = 0;
    spaceCraft.y = 22;
    spaceCraft.z = 98;
    spaceCraft.vy = 0;
    spaceCraft.heading = 0;
    spaceCraft.speed = 12;
    spaceCraft.steer = 0;
    spaceCraft.roll = 0;
    spaceCraft.pitch = -0.1;
    spaceRealm.spaceShip.root.position.set(spaceCraft.x, spaceCraft.y, spaceCraft.z);
    spaceRealm.spaceShip.root.rotation.set(spaceCraft.pitch, 0, 0, 'YXZ');
    camera.far = 1350;
    camera.updateProjectionMatrix();
    camDist = window.innerWidth < 640 ? 22.5 : 18.0;
    camPitch = 0.25;
    camYaw = 0.0;
    const off = computeCameraOffset(camDist, camYaw, camPitch);
    camPos.set(spaceCraft.x + off.ox, spaceCraft.y + off.oy + 1.4, spaceCraft.z + off.oz);
    camLook.set(spaceCraft.x, spaceCraft.y - 2.6, spaceCraft.z - 22);
    camera.position.copy(camPos);
    camera.lookAt(camLook);
    if (activePad) {
      activePad = null;
      onPadChange(null);
    }
    onSpaceStateChange({ state: 'space' });
    onVehicleChange('space');
  }

  function launchRocket() {
    if (spacePhase !== 'earth') return;
    // Start lazy-loading & compiling the 3D Solar System immediately during liftoff!
    ensureSpaceRealm();
    if (vehicleMode === 'boat') leaveBoat();
    clearControls();
    warpAnim = null;
    autoDriveTarget = null;
    waypointGroup.visible = false;
    // Park Cyber-Rover safely at launch observation deck
    car.x = ZONE_WARPS.rocket.x;
    car.z = ZONE_WARPS.rocket.z;
    car.y = 0;
    car.speed = 0;
    car.heading = ZONE_WARPS.rocket.heading;
    carRoot.position.set(car.x, 0, car.z);
    carRoot.rotation.y = car.heading;
    rocketLaunchpad.rocketObj.root.position.copy(rocketLaunchpad.homePos);
    rocketLaunchpad.rocketObj.flameGroup.visible = true;
    spacePhase = 'launching';
    launchStartNow = performance.now() / 1000;
    warpOverlayTriggered = false;
    if (activePad) {
      activePad = null;
      onPadChange(null);
    }
    onSoundEvent('rocketLaunch');
    onSpaceStateChange({ state: 'launching' });
  }

  function landOnEarth(instant = false) {
    if (spacePhase === 'earth') return;
    if (!instant && spacePhase === 'landing') return;
    clearControls();
    autoDriveTarget = null;
    waypointGroup.visible = false;
    if (instant) {
      spacePhase = 'earth';
      camera.far = 540;
      camera.updateProjectionMatrix();
      rocketLaunchpad.rocketObj.root.position.copy(rocketLaunchpad.homePos);
      rocketLaunchpad.rocketObj.flameGroup.visible = false;
      car.x = ZONE_WARPS.rocket.x;
      car.z = ZONE_WARPS.rocket.z;
      car.y = 0;
      car.speed = 0;
      car.heading = ZONE_WARPS.rocket.heading;
      camPitch = 0.6;
      camYaw = 0.48;
      camDist = 23.2;
      currentSpaceLandmark = null;
      onSpaceStateChange({ state: 'earth' });
      onVehicleChange('car');
      return;
    }
    spacePhase = 'landing';
    launchStartNow = performance.now() / 1000;
    onSoundEvent('spaceLand');
    onSpaceStateChange({ state: 'loading', mode: 'toEarth' });
  }

  function toggleSpace() {
    if (spacePhase === 'space') landOnEarth(false);
    else if (spacePhase === 'earth') launchRocket();
  }

  function stepSpacePhysics(dt, now) {
    ringBoostTimer = Math.max(0, ringBoostTimer - dt);
    solarSlingshotCooldown = Math.max(0, solarSlingshotCooldown - dt);
    let fwd = 0;
    let turnIn = 0;
    let vertIn = 0;
    let manualActive = false;

    if (!paused && !photoMode) {
      // Climb = SPACE or E (or Mobile ▲ NAIK); Dive = Q / Ctrl / F (or Mobile ▼ TURUN) — works simultaneously with Joystick & WASD!
      const climbNow = controls.climb || controls.brake;
      const diveNow = controls.dive;
      vertIn = (climbNow ? 1 : 0) - (diveNow ? 1 : 0);

      if (joyInput.active) {
        fwd = -joyInput.y;
        turnIn = -joyInput.x;
        manualActive = Math.hypot(joyInput.x, joyInput.y) > 0.08 || vertIn !== 0;
      } else {
        fwd = (controls.forward ? 1 : 0) - (controls.backward ? 1 : 0);
        turnIn = (controls.left ? 1 : 0) - (controls.right ? 1 : 0);
        manualActive = Boolean(fwd || turnIn || vertIn || controls.hoverStop);
      }
    }

    if (manualActive && spaceAutoTarget) {
      spaceAutoTarget = null;
      spaceRealm.autoBeacon.visible = false;
    }

    // Smooth 3D Moving-Planet Click-to-Fly Starfighter Autopilot (tracks live orbiting planet X, Y & Z!)
    let autoBoosting = false;
    if (spaceAutoTarget && !paused && !photoMode) {
      spaceRealm.autoBeacon.position.set(spaceAutoTarget.x, spaceAutoTarget.y ?? 0, spaceAutoTarget.z);
      const dx = spaceAutoTarget.x - spaceCraft.x;
      const dy = (spaceAutoTarget.y ?? 0) - spaceCraft.y;
      const dz = spaceAutoTarget.z - spaceCraft.z;
      const dist = Math.hypot(dx, dy, dz);
      const stopDist = spaceAutoTarget.r + (spaceAutoTarget.isStar ? 10.5 : 8.0);
      if (dist <= stopDist) {
        spaceAutoTarget = null;
        spaceRealm.autoBeacon.visible = false;
        spaceCraft.speed *= 0.25;
      } else {
        const desiredH = Math.atan2(-dx, -dz);
        const diff = shortAngleDist(spaceCraft.heading, desiredH);
        turnIn = THREE.MathUtils.clamp(diff * 2.4, -1, 1);
        fwd = dist > stopDist + 16 ? 1.0 : THREE.MathUtils.clamp((dist - stopDist) / 16, 0.3, 1.0);
        autoBoosting = dist > stopDist + 28 && Math.abs(diff) < 0.48;
        vertIn = THREE.MathUtils.clamp(dy * 0.14, -1, 1);
      }
    }

    const boosting = !paused && !photoMode && (controls.boost || ringBoostTimer > 0 || autoBoosting);
    const maxSpeed = boosting ? 98 : 54;
    if (fwd > 0 || boosting) {
      const accel = boosting ? 76 : 44;
      spaceCraft.speed += accel * Math.max(fwd, boosting ? 1 : 0) * dt;
    } else if (fwd < 0) {
      const decel = spaceCraft.speed > 2 ? 54 : 30;
      spaceCraft.speed += decel * fwd * dt;
    } else {
      spaceCraft.speed *= Math.exp(-1.35 * dt);
    }
    if (!paused && controls.hoverStop) {
      spaceCraft.speed *= Math.exp(-7.5 * dt);
    }
    spaceCraft.speed = THREE.MathUtils.clamp(spaceCraft.speed, -22, maxSpeed);

    // Zero-G RCS Yaw & TRUE 3D Pitch Controls (Works smoothly both while hovering AND at full hyper-speed!)
    spaceCraft.steer = THREE.MathUtils.lerp(spaceCraft.steer, turnIn, 1 - Math.exp(-8.5 * dt));
    const turnRate = boosting ? 1.95 : 2.45;
    spaceCraft.heading += spaceCraft.steer * turnRate * dt;

    // Nose pitches smoothly up (+46°) when climbing and down (-46°) when diving, levels out cleanly when released!
    const targetPitch = vertIn * 0.78;
    spaceCraft.pitch = THREE.MathUtils.lerp(spaceCraft.pitch, targetPitch, 1 - Math.exp(-7.5 * dt));

    const cosP = Math.cos(spaceCraft.pitch);
    const dirX = -Math.sin(spaceCraft.heading) * cosP;
    const dirY = Math.sin(spaceCraft.pitch);
    const dirZ = -Math.cos(spaceCraft.heading) * cosP;
    const rightX = Math.cos(spaceCraft.heading);
    const rightZ = -Math.sin(spaceCraft.heading);

    const directClimbVy = vertIn * 26.0;
    spaceCraft.vy = THREE.MathUtils.lerp(spaceCraft.vy, directClimbVy, 1 - Math.exp(-7.0 * dt));

    spaceCraft.x += dirX * spaceCraft.speed * dt;
    spaceCraft.z += dirZ * spaceCraft.speed * dt;
    spaceCraft.y = THREE.MathUtils.clamp(
      spaceCraft.y + (dirY * Math.max(0, spaceCraft.speed) * 0.85 + spaceCraft.vy) * dt,
      -72.0,
      82.0,
    );

    // Check 6 Orbiting Glowing RGB Space Boost Rings in TRUE 3D space!
    for (let i = 0; i < spaceRealm.boostRings.length; i++) {
      const br = spaceRealm.boostRings[i];
      if (br.cooldown > 0) continue;
      const rdx = spaceCraft.x - br.x;
      const rdy = spaceCraft.y - br.y;
      const rdz = spaceCraft.z - br.z;
      if (rdx * rdx + rdy * rdy + rdz * rdz < (br.r + 1.0) * (br.r + 1.0)) {
        br.cooldown = 3.0;
        ringBoostTimer = 1.85;
        spaceCraft.speed = Math.max(spaceCraft.speed, 84);
        onSoundEvent('boostRing');
        const cols = ['#22d3ee', '#a855f7', '#f472b6', '#fde047'];
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * Math.PI * 2;
          spaceRealm.spawnIon(
            br.x + Math.cos(a) * 3.2,
            br.y + Math.sin(a) * 3.2,
            br.z,
            Math.cos(a) * 4.5,
            Math.sin(a) * 4.5,
            -dirZ * 6,
            cols[k % cols.length],
            0.95,
          );
        }
      }
    }

    // Gentle orbital boundary & TRUE 3D spherical planet + Sun thermal-shield deflection!
    const rr = Math.hypot(spaceCraft.x, spaceCraft.z);
    if (rr > SPACE_LIMIT) {
      spaceCraft.x *= SPACE_LIMIT / rr;
      spaceCraft.z *= SPACE_LIMIT / rr;
      spaceCraft.speed *= 0.6;
    }

    // Thrilling Solar Gravity-Assist Slingshot when skimming close to the Sun's blazing corona!
    const sunDist = Math.hypot(spaceCraft.x, spaceCraft.y, spaceCraft.z);
    if (sunDist > 17.5 && sunDist < 24.5 && spaceCraft.speed > 26 && solarSlingshotCooldown <= 0 && !spaceAutoTarget) {
      triggerSolarSlingshot();
    }

    let nearestPad = null;
    let nearestDist = Infinity;
    let nearLandmark = null;
    const totalDiscoverable = spaceRealm.spaceLandmarks.filter((l) => !l.isStar && l.id !== 'earth').length;
    for (const lm of spaceRealm.spaceLandmarks) {
      const dx = spaceCraft.x - lm.x;
      const dy = spaceCraft.y - (lm.y ?? 0);
      const dz = spaceCraft.z - lm.z;
      const d = Math.hypot(dx, dy, dz);
      const minD = lm.isStar ? 17.8 : lm.r * 0.86;
      if (d < minD && d > 0.01) {
        spaceCraft.x = lm.x + (dx / d) * minD;
        spaceCraft.y = (lm.y ?? 0) + (dy / d) * minD;
        spaceCraft.z = lm.z + (dz / d) * minD;
        spaceCraft.speed *= 0.45;
      }
      if (d < lm.r + 22) nearLandmark = lm;
      if (d < lm.r + 15.5 && d < nearestDist) {
        nearestDist = d;
        nearestPad = lm.pad;
      }
      if (!lm.visited && !lm.isStar && d < lm.r + 17) {
        lm.visited = true;
        spaceVisitedCount++;
        onSoundEvent('star');
        onSpaceLandmarkVisited({
          id: lm.id,
          name: lm.name,
          icon: lm.icon,
          count: spaceVisitedCount,
          total: totalDiscoverable,
        });
      }
    }
    currentSpaceLandmark = nearLandmark ? nearLandmark.name : null;

    if (nearestPad !== activePad) {
      activePad = nearestPad;
      if (activePad) onSoundEvent('padEnter');
      onPadChange(activePad);
    }

    // Expressive MK-XII Cyber Starfighter Wing Banking Roll + True 3D Pitch!
    const targetRoll = spaceCraft.steer * 0.66;
    spaceCraft.roll = THREE.MathUtils.lerp(spaceCraft.roll, targetRoll, 1 - Math.exp(-8.0 * dt));
    const hoverBob = Math.sin(now * 2.2) * 0.12;
    spaceRealm.spaceShip.root.position.set(spaceCraft.x, spaceCraft.y + hoverBob, spaceCraft.z);
    spaceRealm.spaceShip.root.rotation.set(spaceCraft.pitch, spaceCraft.heading, spaceCraft.roll, 'YXZ');

    // Dual Vector-Thrust Engine Ion Streams aligned to 3D pitch & twin nozzles!
    spaceCraft.ionTimer -= dt;
    if ((Math.abs(spaceCraft.speed) > 1.5 || Math.abs(spaceCraft.vy) > 2 || boosting) && spaceCraft.ionTimer <= 0) {
      spaceCraft.ionTimer = boosting ? 0.018 : 0.042;
      spaceCraft.ionSide *= -1;
      const nozzleOff = spaceCraft.ionSide * 0.68;
      const cols = boosting ? ['#00f5ff', '#f472b6', '#c084fc', '#ffffff'] : ['#38bdf8', '#67e8f9', '#818cf8'];
      const col = cols[Math.floor(now * 18) % cols.length];
      spaceRealm.spawnIon(
        spaceCraft.x - dirX * 2.75 + rightX * nozzleOff,
        spaceCraft.y + hoverBob - dirY * 2.75,
        spaceCraft.z - dirZ * 2.75 + rightZ * nozzleOff,
        -dirX * 5.5 + (Math.random() - 0.5) * 0.8,
        -dirY * 5.5 + (Math.random() - 0.5) * 0.6,
        -dirZ * 5.5 + (Math.random() - 0.5) * 0.8,
        col,
        boosting ? 0.72 : 0.44,
      );
    }
    if (controls.fire) fireSpaceLaser();
    return boosting;
  }

  // =========================================================================
  // 11C. DYNAMIC WORLD CUSTOMIZER: 4 SEASONS, DAY/SUNSET/NIGHT, CAR SKINS, RGB & PHOTO MODE
  // =========================================================================
  let currentSeason = 'summer';
  let life = null; // Living-world layer (meadow, wind, villagers, butterflies...) - created after batching
  let currentTime = 'sunset';
  let currentCarSkin = 'cobalt';
  let currentRgbMode = 'rainbow';
  let photoMode = false;
  let brickHitNotified = false;
  let speedPeakNotified = false;
  const rockSeasonTmp = new THREE.Color();
  const winterRocks = ['#9cb8d1', '#7f9cb8', '#c3d8eb', '#88a1b8'];
  const merahCol = new THREE.Color('#ef4444');
  const putihCol = new THREE.Color('#ffffff');
  const tmpRgbCol = new THREE.Color();

  function setSeason(seasonKey) {
    const key = seasonKey in SEASON_PRESETS ? seasonKey : 'summer';
    currentSeason = key;
    const p = SEASON_PRESETS[key];

    groundMat.map = getSeasonGroundTexture(key);
    groundMat.needsUpdate = true;

    upperCliff.material.color.set(p.upperCliff);
    lowerCliff.material.color.set(p.lowerCliff);
    sandRim.material.color.set(p.sandRim);
    palmFrondMat.color.set(p.palmFrond);
    isletGrassMat.color.set(p.isletGrass);
    isletSandMat.color.set(p.sandRim);
    islandGrassMat.color.set(p.isletGrass);
    islandSandMat.color.set(p.sandRim);
    islandBeachShelfMat.color.set(key === 'winter' ? '#e8f3fc' : key === 'autumn' ? '#ebd1a4' : key === 'spring' ? '#f7ebd4' : '#f5e3bd');
    islandRockMat.color.set(key === 'winter' ? '#9cb8d1' : '#8b6a55');
    monasPineMat.color.set(p.treeMain[2]);
    palmLeafMat2.color.set(p.palmFrond);
    hedgeMat.color.set(p.bushColors[0]);
    urnLeafMat.color.set(p.treeMain[0]);
    meadowRockInst.material.color.set(key === 'winter' ? '#b3cce0' : '#d8a484');

    rockData.forEach((d, i) => {
      rockInst.setColorAt(i, rockSeasonTmp.set(key === 'winter' ? winterRocks[i % winterRocks.length] : d.hex));
    });
    if (rockInst.instanceColor) rockInst.instanceColor.needsUpdate = true;

    coneItems.forEach((d, i) => {
      const hex = d.isHi ? p.treeHi[d.cIdx] : p.treeMain[d.cIdx];
      treeConeInst.setColorAt(i, tColor.set(hex));
    });
    if (treeConeInst.instanceColor) treeConeInst.instanceColor.needsUpdate = true;

    puffItems.forEach((d, i) => {
      const hex = d.isHi ? p.treeHi[d.cIdx] : p.treeMain[d.cIdx];
      treePuffInst.setColorAt(i, tColor.set(hex));
    });
    if (treePuffInst.instanceColor) treePuffInst.instanceColor.needsUpdate = true;

    applyBushSeason(p);

    oceanMat.uniforms.uShallow.value.set(p.oceanShallow);
    oceanMat.uniforms.uMidWater.value.set(p.oceanMid);
    oceanMat.uniforms.uDeep.value.set(p.oceanDeep);

    moteMat.uniforms.uMode.value = p.weatherMode;
    moteMat.uniforms.uColorA.value.set(p.weatherColorA);
    moteMat.uniforms.uColorB.value.set(p.weatherColorB);
    setLifeSeason(key);
    if (life) life.meadow.setSeason(key);
    refreshLifeAmbience();
    if (paused) renderer.render(scene, camera);
  }

  function setTimeOfDay(timeKey) {
    const key = timeKey in TIME_PRESETS ? timeKey : 'sunset';
    currentTime = key;
    const tp = TIME_PRESETS[key];

    skyUniforms.uTopColor.value.set(tp.skyTop);
    skyUniforms.uMidColor.value.set(tp.skyMid);
    skyUniforms.uHorizonColor.value.set(tp.skyHorizon);
    skyUniforms.uSunStrength.value = tp.isNight ? 0.0 : key === 'day' ? 0.85 : 1.0;
    skyUniforms.uNightAmt.value = tp.isNight ? 1.0 : 0.0;

    starMat.uniforms.uOpacity.value = tp.starOpacity;
    moonMesh.visible = tp.isNight;

    scene.background.set(tp.fog);
    scene.fog.color.set(tp.fog);

    hemiLight.color.set(tp.hemiSky);
    hemiLight.groundColor.set(tp.hemiGround);
    hemiLight.intensity = tp.hemiInt + (useEnvMap ? 0 : 0.22);

    sunLight.color.set(tp.sunColor);
    sunLight.intensity = tp.sunInt;

    rimFill.color.set(tp.rimColor);
    rimFill.intensity = tp.rimInt;

    renderer.toneMappingExposure = tp.exposure;
    if (useEnvMap) scene.environmentIntensity = tp.isNight ? 0.28 : 0.44;

    oceanMat.uniforms.uSkyTint.value.set(tp.skyTint);
    oceanMat.uniforms.uHorizon.value.set(tp.fog);
    oceanMat.uniforms.uBright.value = tp.oceanMul;

    setCloudLook(key);

    lampHaloInst.visible = tp.isNight || key === 'sunset';
    lampHaloInst.material.opacity = tp.isNight ? 0.88 : 0.28;
    lampGlow.visible = tp.isNight || key === 'sunset';
    lampGlow.material.opacity = tp.isNight ? 0.95 : 0.4;
    if (lighthouseBeamPivot && lighthouseBeamMat) {
      lighthouseBeamPivot.visible = tp.isNight || key === 'sunset';
      lighthouseBeamMat.opacity = tp.isNight ? 0.44 : 0.18;
    }
    for (let i = 0; i < billboardNightSpots.length; i++) {
      billboardNightSpots[i].visible = tp.isNight;
    }
    porchLamp.material.emissiveIntensity = tp.isNight ? 3.4 : 1.9;

    headlightBeams.visible = tp.isNight;
    boatBeamGroup.visible = tp.isNight;
    headlightMat.emissiveIntensity = tp.isNight ? 3.2 : 1.8;
    carRgbGlow.scale.setScalar(tp.isNight ? 1.34 : 1.0);
    boatGlow.scale.setScalar(tp.isNight ? 1.24 : 1.0);
    setLifeLook(key, { clouds: !reducedMotion });
    refreshLifeAmbience();
    renderer.shadowMap.needsUpdate = true;
    if (paused) renderer.render(scene, camera);
  }

  function setCarSkin(skinKey) {
    const key = skinKey in CAR_SKINS ? skinKey : 'cobalt';
    currentCarSkin = key;
    const sk = CAR_SKINS[key];
    cobaltCarMat.color.set(sk.body);
    cobaltCarMat.metalness = sk.metal;
    cobaltCarMat.roughness = sk.rough;
    cobaltDarkMat.color.set(sk.dark);
    stripeWhiteMat.color.set(sk.stripe);
    rollCageMat.color.set(sk.cage);
    rimMat.color.set(sk.rim);
    spareHub.material.color.set(sk.rim);
    if (spaceRealm?.spaceShip?.applyShipSkin) {
      spaceRealm.spaceShip.applyShipSkin(key);
    }
    if (paused) renderer.render(spacePhase === 'space' && spaceRealm ? spaceRealm.spaceScene : scene, camera);
  }

  function setRgbMode(modeKey) {
    const allowed = ['rainbow', 'cyber', 'merahputih', 'off'];
    currentRgbMode = allowed.includes(modeKey) ? modeKey : 'rainbow';
    if (paused) renderer.render(scene, camera);
  }

  function setPhotoMode(active) {
    photoMode = Boolean(active);
    if (photoMode) {
      clearControls();
      autoDriveTarget = null;
      waypointGroup.visible = false;
    }
  }

  function captureScreenshot() {
    renderer.render(spacePhase === 'space' && spaceRealm ? spaceRealm.spaceScene : scene, camera);
    return canvas.toDataURL('image/png');
  }

  // =========================================================================
  // 12. SINGLE-DRAW-CALL INSTANCED PARTICLE POOL (96 -> 1 DRAW CALL!)
  // =========================================================================
  const MAX_PARTICLES = 96;
  const particleGeo = new THREE.IcosahedronGeometry(0.22, 0);
  const particleMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  const particleInst = new THREE.InstancedMesh(particleGeo, particleMat, MAX_PARTICLES);
  particleInst.frustumCulled = false;
  scene.add(particleInst);

  const pDummy = new THREE.Object3D();
  const pColor = new THREE.Color();
  const zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
  const particles = [];
  for (let i = 0; i < MAX_PARTICLES; i++) {
    particleInst.setMatrixAt(i, zeroMat);
    particleInst.setColorAt(i, pColor.set('#f8e0c4'));
    particles.push({ x: 0, y: -99, z: 0, life: 0, maxLife: 0.6, vx: 0, vy: 0, vz: 0, scale0: 0.4 });
  }
  particleInst.instanceMatrix.needsUpdate = true;
  if (particleInst.instanceColor) particleInst.instanceColor.needsUpdate = true;
  let particleCursor = 0;
  let activeParticles = 0;

  function spawnParticle(x, y, z, vx, vy, vz, colorHex = '#f8e0c4', scale0 = 0.45, maxLife = 0.55) {
    const idx = particleCursor;
    particleCursor = (particleCursor + 1) % MAX_PARTICLES;
    const p = particles[idx];
    if (p.life <= 0) activeParticles++;
    p.x = x;
    p.y = y;
    p.z = z;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.life = maxLife;
    p.maxLife = maxLife;
    p.scale0 = scale0;
    pDummy.position.set(x, y, z);
    pDummy.scale.setScalar(scale0);
    pDummy.updateMatrix();
    particleInst.setMatrixAt(idx, pDummy.matrix);
    particleInst.setColorAt(idx, pColor.set(colorHex));
    particleInst.instanceMatrix.needsUpdate = true;
    if (particleInst.instanceColor) particleInst.instanceColor.needsUpdate = true;
  }

  // =========================================================================
  // 13. CAR STATE, ORBIT/ZOOM CAMERA, CLICK-TO-DRIVE & RAYCASTING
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
    climb: false,
    dive: false,
    hoverStop: false,
    fire: false,
  };

  // Easy Camera-Relative Steering (default for effortless laptop & mobile control!) + 360° Analog Joystick
  let driveMode = 'easy'; // 'easy' (screen-directional WASD/arrows) | 'classic' (tank steering)
  const joyInput = { x: 0, y: 0, active: false };

  function setJoystick(nx, ny) {
    const mag = Math.hypot(nx, ny);
    if (mag < 0.06) {
      joyInput.x = 0;
      joyInput.y = 0;
      joyInput.active = false;
      return;
    }
    const clampMag = Math.min(1, mag);
    joyInput.x = (nx / mag) * clampMag;
    joyInput.y = (ny / mag) * clampMag;
    joyInput.active = true;
    autoDriveTarget = null;
    waypointGroup.visible = false;
  }

  function setDriveMode(mode) {
    driveMode = mode === 'classic' ? 'classic' : 'easy';
  }

  function getDriveMode() {
    return driveMode;
  }

  let paused = false;
  let activePad = null;
  let currentZoneKey = 'spawn';
  let warpAnim = null;
  let autoDriveTarget = null; // { x, z } for Click-to-Drive!

  // User Orbit & Zoom Camera Modifiers
  let camYaw = 0.48; // Default classic Bruno Simon isometric azimuth
  let camPitch = 0.6; // Scenic panoramic elevation over grand island
  let camDist = 23.2; // Zoomable distance (12.2 .. 42.0)

  const camPos = new THREE.Vector3();
  const camLook = new THREE.Vector3(car.x, 0.72, car.z - 1.8);

  function computeCameraOffset(dist, yaw, pitch) {
    const horiz = Math.cos(pitch) * dist;
    return {
      ox: Math.sin(yaw) * horiz,
      oy: Math.sin(pitch) * dist,
      oz: Math.cos(yaw) * horiz,
    };
  }
  const initOff = computeCameraOffset(camDist, camYaw, camPitch);
  camPos.set(car.x + initOff.ox, initOff.oy, car.z + initOff.oz);
  camera.position.copy(camPos);
  camera.lookAt(camLook);

  carRoot.position.set(car.x, car.y, car.z);
  carRoot.rotation.y = car.heading;
  carContactShadow.position.set(car.x, 0.026, car.z);

  function setControl(name, isDown) {
    if (name in controls) {
      controls[name] = Boolean(isDown);
      if (isDown && (name === 'forward' || name === 'backward' || name === 'left' || name === 'right')) {
        autoDriveTarget = null;
        waypointGroup.visible = false;
      }
      if (isDown && name === 'boost') onSoundEvent('boost');
    }
  }

  function clearControls() {
    Object.keys(controls).forEach((k) => {
      controls[k] = false;
    });
    joyInput.x = 0;
    joyInput.y = 0;
    joyInput.active = false;
  }

  function setPaused(val) {
    paused = Boolean(val);
    if (paused) clearControls();
    else lastTime = performance.now() / 1000;
  }

  function honkHorn() {
    car.landingSquish = -0.14; // Cheerful upward hop!
    hornAnim = 1.0;
    onSoundEvent('horn');
    // Villagers nearby wave back & the IRHAM letters do a little hop wave
    if (life) life.villagers.onHorn();
    if (vehicleMode === 'car' && Math.hypot(car.x, car.z + 3) < 30) triggerLetterWave();
  }

  function resetCamera() {
    if (spacePhase === 'space') {
      spaceOrbitOffset = 0;
      camPitch = 0.23;
      camDist = window.innerWidth < 640 ? 22.0 : 17.5;
      return;
    }
    camYaw = 0.48;
    camPitch = 0.6;
    camDist = 23.2;
  }

  function resetWorld(alsoRebuildProps = true) {
    if (spacePhase !== 'earth') {
      landOnEarth(true);
    }
    if (vehicleMode === 'boat') leaveBoat();
    warpAnim = null;
    autoDriveTarget = null;
    waypointGroup.visible = false;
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
    renderer.shadowMap.needsUpdate = true;
    onSoundEvent('reset');
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      spawnParticle(car.x, 0.35, car.z, Math.cos(ang) * 3.2, 1.8, Math.sin(ang) * 3.2, '#93c5fd', 0.55, 0.5);
    }
  }

  function startWarp(tx, tz, th) {
    if (spacePhase !== 'earth') landOnEarth(true);
    if (vehicleMode === 'boat') leaveBoat();
    autoDriveTarget = null;
    waypointGroup.visible = false;
    car.speed = 0;
    car.vy = 0;
    car.y = 0;
    const deltaH = shortAngleDist(car.heading, th);
    warpAnim = {
      t: 0,
      dur: reducedMotion ? 0.05 : 0.58,
      sx: car.x,
      sz: car.z,
      sh: car.heading,
      tx,
      tz,
      th: car.heading + deltaH, // Shortest rotation path — NEVER spins wildly!
    };
    onSoundEvent('warp');
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2;
      spawnParticle(car.x, 0.45, car.z, Math.cos(ang) * 4.2, 2.2, Math.sin(ang) * 4.2, '#60a5fa', 0.6, 0.45);
    }
  }

  function warpToZone(zoneKey, instant = false) {
    const dest = ZONE_WARPS[zoneKey];
    if (!dest) return;
    if (spacePhase !== 'earth') landOnEarth(true);
    if (instant) {
      if (vehicleMode === 'boat') leaveBoat();
      car.x = dest.x;
      car.z = dest.z;
      car.y = 0;
      car.heading = dest.heading;
      const off = computeCameraOffset(camDist, camYaw, camPitch);
      camPos.set(car.x + off.ox, off.oy, car.z + off.oz);
      camLook.set(car.x, 0.75, car.z - 1.6);
      camera.position.copy(camPos);
      camera.lookAt(camLook);
      return;
    }
    startWarp(dest.x, dest.z, dest.heading);
  }

  function warpToProject(repoName) {
    const dest = projectWarpMap.get(repoName);
    if (dest) {
      startWarp(dest.x, dest.z, dest.heading);
    } else {
      warpToZone('projects');
    }
  }

  function warpToMeme(memeId) {
    const dest = memeWarpMap.get(memeId);
    if (dest) {
      startWarp(dest.x, dest.z, dest.heading);
    } else {
      warpToZone('memes');
    }
  }

  function triggerActivePad() {
    if (activePad) onTriggerPad(activePad);
  }

  // ---- Drag-to-Orbit + 2-Finger Pinch-Zoom (Mobile!) + Scroll-Zoom + Click-able 3D Objects + Click-to-Drive Ground
  const raycaster = new THREE.Raycaster();
  const ptrNdc = new THREE.Vector2();
  const activeTouches = new Map();
  let pinchStartDist = 0;
  let pinchStartCamDist = camDist;
  let isDraggingOrbit = false;
  let orbitPointerId = null;
  let dragMoved = 0;
  let downX = 0;
  let downY = 0;
  let lastPtrX = 0;
  let lastPtrY = 0;
  let hoveredGroup = null;

  function setRayFromClient(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    ptrNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    ptrNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ptrNdc, camera);
  }

  function getInteractiveHit(clientX, clientY) {
    setRayFromClient(clientX, clientY);
    const list = spacePhase === 'space' && spaceRealm ? spaceRealm.spaceClickables : clickableMeshes;
    const hits = raycaster.intersectObjects(list, false);
    if (hits.length > 0) return hits[0].object;
    return null;
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (paused || e.button !== 0) return;
    activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activeTouches.size === 2) {
      const pts = [...activeTouches.values()];
      pinchStartDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      pinchStartCamDist = camDist;
      isDraggingOrbit = false;
      dragMoved = 99; // Suppress click-to-drive on pinch gesture
      return;
    }
    if (activeTouches.size === 1) {
      isDraggingOrbit = true;
      orbitPointerId = e.pointerId;
      dragMoved = 0;
      downX = lastPtrX = e.clientX;
      downY = lastPtrY = e.clientY;
    }
  });

  let lastHoverCast = 0;
  function onWindowPointerMove(e) {
      if (paused) {
        canvas.style.cursor = 'default';
        onHoverChange(null, e.clientX, e.clientY);
        return;
      }

      if (activeTouches.has(e.pointerId)) {
        activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (activeTouches.size === 2 && pinchStartDist > 10) {
          const pts = [...activeTouches.values()];
          const curDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          const ratio = pinchStartDist / Math.max(curDist, 10);
          camDist = THREE.MathUtils.clamp(pinchStartCamDist * ratio, 12.2, 42.0);
          return;
        }
      }

      if (isDraggingOrbit && e.pointerId === orbitPointerId) {
        const dx = e.clientX - lastPtrX;
        const dy = e.clientY - lastPtrY;
        lastPtrX = e.clientX;
        lastPtrY = e.clientY;
        dragMoved += Math.hypot(dx, dy);
        if (dragMoved > 6) {
          if (spacePhase === 'space') {
            spaceOrbitOffset -= dx * 0.0065;
            camPitch = THREE.MathUtils.clamp(camPitch + dy * 0.0045, 0.08, 0.85);
          } else {
            camYaw -= dx * 0.0065;
            camPitch = THREE.MathUtils.clamp(camPitch + dy * 0.005, 0.28, 1.08);
          }
          canvas.style.cursor = 'grabbing';
          onHoverChange(null, e.clientX, e.clientY);
          return;
        }
      }

      // Skip hover raycasting on touch pointers, in photoMode, while driving fast, or within 50ms throttle window!
      if (photoMode || e.pointerType === 'touch' || Math.abs(car.speed) > 3.5) {
        if (hoveredGroup) {
          hoveredGroup.scale.setScalar(1);
          hoveredGroup = null;
        }
        onHoverChange(null, e.clientX, e.clientY);
        return;
      }
      const nowMs = performance.now();
      if (nowMs - lastHoverCast < 50) return;
      lastHoverCast = nowMs;

      const hitObj = getInteractiveHit(e.clientX, e.clientY);
      const nextGroup = hitObj?.userData?.hoverGroup || null;
      if (hoveredGroup && hoveredGroup !== nextGroup) {
        hoveredGroup.scale.setScalar(1);
      }
      hoveredGroup = nextGroup;
      if (hoveredGroup) {
        hoveredGroup.scale.setScalar(1.035);
      }

      if (hitObj) {
        canvas.style.cursor = 'pointer';
        onHoverChange(hitObj.userData?.hoverTitle || hitObj.userData?.pad?.label?.id || 'Klik untuk Buka', e.clientX, e.clientY);
      } else {
        canvas.style.cursor = 'grab';
        onHoverChange(null, e.clientX, e.clientY);
      }
  }
  window.addEventListener('pointermove', onWindowPointerMove, { passive: true });

  function handlePointerRelease(e) {
    activeTouches.delete(e.pointerId);
    if (e.pointerId !== orbitPointerId) return;
    const wasDragging = isDraggingOrbit;
    isDraggingOrbit = false;
    orbitPointerId = null;
    if (!wasDragging || paused || photoMode) return;

    if (Math.hypot(e.clientX - downX, e.clientY - downY) <= 10 && dragMoved <= 12) {
      // 1. Check clickable 3D billboard / signpost / pad / building / Space Planet first
      const hitObj = getInteractiveHit(e.clientX, e.clientY);
      if (hitObj) {
        if (hitObj.userData?.spaceLandmark) {
          const lm = hitObj.userData.spaceLandmark;
          const dist = Math.hypot(spaceCraft.x - lm.x, spaceCraft.z - lm.z);
          if (dist <= lm.r + 14) {
            onSoundEvent('open');
            onTriggerPad(lm.pad);
          } else {
            flyToSpaceLandmark(lm.id);
          }
          return;
        }
        if (hitObj.userData?.warpZone) {
          warpToZone(hitObj.userData.warpZone);
          return;
        }
        if (hitObj.userData?.pad) {
          onSoundEvent('open');
          onTriggerPad(hitObj.userData.pad);
          return;
        }
      }
      if (spacePhase === 'space') return;

      // 2. Otherwise raycast onto the island ground for Click-to-Drive autopilot!
      setRayFromClient(e.clientX, e.clientY);
      if (vehicleMode === 'boat') {
        const hitPt = raycaster.ray.intersectPlane(waterPlane, waterHit);
        if (hitPt) {
          let tx = hitPt.x;
          let tz = hitPt.z;
          const rr = Math.hypot(tx, tz);
          if (rr > OCEAN_LIMIT) {
            tx *= OCEAN_LIMIT / rr;
            tz *= OCEAN_LIMIT / rr;
          }
          autoDriveTarget = { x: tx, z: tz };
          waypointGroup.position.set(tx, -0.55, tz);
          waypointGroup.visible = true;
          onSoundEvent('clickDrive');
        }
        return;
      }
      const gHits = raycaster.intersectObject(groundMesh, false);
      if (gHits.length > 0) {
        const pt = gHits[0].point;
        const tx = THREE.MathUtils.clamp(pt.x, -DRIVE_LIMIT + 1, DRIVE_LIMIT - 1);
        const tz = THREE.MathUtils.clamp(pt.z, -DRIVE_LIMIT + 1, DRIVE_LIMIT - 1);
        autoDriveTarget = { x: tx, z: tz };
        waypointGroup.position.set(tx, 0.01, tz);
        waypointGroup.visible = true;
        onSoundEvent('clickDrive');
      }
    }
  }
  window.addEventListener('pointerup', handlePointerRelease);
  window.addEventListener('pointercancel', handlePointerRelease);

  canvas.addEventListener('dblclick', () => {
    if (!paused) resetCamera();
  });

  canvas.addEventListener(
    'wheel',
    (e) => {
      if (paused) return;
      e.preventDefault();
      camDist = THREE.MathUtils.clamp(camDist + e.deltaY * 0.016, 12.2, 42.0);
    },
    { passive: false },
  );

  function resize() {
    const w = Math.max(window.innerWidth, 320);
    const h = Math.max(window.innerHeight, 320);
    renderer.setPixelRatio(getDpr());
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < 640 ? 46 : 37;
    camera.updateProjectionMatrix();
    if (paused) renderer.render(scene, camera);
  }
  resize();
  window.addEventListener('resize', resize);

  function computeZoneKey(x, z) {
    if (x > 29 && z < -25) return 'rocket';
    if (x > 41 && z > 15 && z < 28) return 'dock';
    if (x < -19.5 && z < -13.0) return 'memes';
    if (z < -12.5) return 'projects';
    if (x > 21.0) return 'skills';
    if (x < -20.0) return 'about';
    if (z > 21.0) return x < 0 ? 'archive' : 'contact';
    return 'spawn';
  }

  // ---- Proper Sloped Ramp Query (Blocks Side/Back Wall Snapping!)
  function evaluateRamps(x, z, prevY) {
    for (const r of ramps) {
      const dx = Math.abs(x - r.x);
      const zMin = r.z - r.len * 0.5;
      const zMax = r.z + r.len * 0.5;
      if (dx <= r.w * 0.52 && z >= zMin && z <= zMax) {
        const t = THREE.MathUtils.clamp((zMax - z) / r.len, 0, 1);
        const h = t * r.h;
        // Only allow driving onto the ramp if the car is already near/above the ramp height (entering from low south end or airborne)!
        if (prevY + 0.36 >= h) {
          return { onRamp: true, h, slope: r.slope, blocked: false, r };
        }
        return { onRamp: false, h: 0, slope: 0, blocked: true, r };
      }
    }
    return { onRamp: false, h: 0, slope: 0, blocked: false, r: null };
  }

  // =========================================================================
  // 14. MAIN SIMULATION & RENDER LOOP (60 FPS)
  // =========================================================================
  let lastTime = performance.now() / 1000;
  let telemetryTimer = 0;
  let frames = 0;
  let rafId = 0;
  let hitSoundCooldown = 0;

  function stepCarPhysics(dt, now) {
    if (warpAnim) {
      warpAnim.t += dt;
      const u = Math.min(1, warpAnim.t / warpAnim.dur);
      const ease = 1 - Math.pow(1 - u, 3);
      car.x = THREE.MathUtils.lerp(warpAnim.sx, warpAnim.tx, ease);
      car.z = THREE.MathUtils.lerp(warpAnim.sz, warpAnim.tz, ease);
      car.y = Math.sin(u * Math.PI) * 1.45;
      car.heading = THREE.MathUtils.lerp(warpAnim.sh, warpAnim.th, ease);
      if (u >= 1) {
        car.y = 0;
        car.landingSquish = 0.16;
        warpAnim = null;
      }
      return;
    }

    let fwd = 0;
    let turnIn = 0;
    let directVectorActive = false;

    if (!paused) {
      // Compute combined screen-relative direction from 360° Joystick OR Easy-Mode WASD/Arrows!
      let vecX = 0;
      let vecY = 0;
      if (joyInput.active) {
        vecX = joyInput.x;
        vecY = joyInput.y;
        directVectorActive = true;
      } else if (driveMode === 'easy') {
        const kx = (controls.right ? 1 : 0) - (controls.left ? 1 : 0);
        const ky = (controls.backward ? 1 : 0) - (controls.forward ? 1 : 0);
        if (kx !== 0 || ky !== 0) {
          const km = Math.hypot(kx, ky);
          vecX = kx / km;
          vecY = ky / km;
          directVectorActive = true;
        }
      } else {
        // Classic car-relative tank controls (W/S throttle, A/D steer)
        fwd = (controls.forward ? 1 : 0) - (controls.backward ? 1 : 0);
        turnIn = (controls.left ? 1 : 0) - (controls.right ? 1 : 0);
      }

      if (directVectorActive) {
        const mag = Math.min(1, Math.hypot(vecX, vecY));
        // Project screen-space vector (vecX right, -vecY up) onto world XZ using camera azimuth (camYaw)!
        const sinY = Math.sin(camYaw);
        const cosY = Math.cos(camYaw);
        const wx = cosY * vecX - sinY * -vecY;
        const wz = -sinY * vecX - cosY * -vecY;
        const desiredHeading = Math.atan2(-wx, -wz);
        const diff = shortAngleDist(car.heading, desiredHeading);

        // Ultra-responsive arcade turning even from standstill — zero confusing reverse-steer!
        const maxTurnStep = (controls.brake ? 6.2 : 4.8) * dt;
        car.heading += THREE.MathUtils.clamp(diff, -maxTurnStep, maxTurnStep);
        turnIn = THREE.MathUtils.clamp(diff * 1.15, -1, 1);
        fwd = mag * (Math.abs(diff) > 2.15 ? 0.38 : 1.0);
      } else if (fwd === 0 && turnIn === 0 && autoDriveTarget) {
        // Click / Tap-to-Drive Autopilot Steering!
        const dx = autoDriveTarget.x - car.x;
        const dz = autoDriveTarget.z - car.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 1.35) {
          autoDriveTarget = null;
          waypointGroup.visible = false;
        } else {
          const desiredHeading = Math.atan2(-dx, -dz);
          const diff = shortAngleDist(car.heading, desiredHeading);
          const maxTurnStep = 4.5 * dt;
          car.heading += THREE.MathUtils.clamp(diff, -maxTurnStep, maxTurnStep);
          turnIn = THREE.MathUtils.clamp(diff * 1.25, -1, 1);
          fwd = Math.abs(diff) > 1.85 ? 0.45 : dist < 4.2 ? 0.65 : 1.0;
          directVectorActive = true;
        }
      }
    }

    const boosting = !paused && controls.boost && (fwd > 0 || car.speed > 2);
    const handbraking = !paused && controls.brake;

    const maxSpeed = boosting ? 34.5 : 22.0;
    const accel = boosting ? 42.0 : 26.5;

    let accelFeel = 0;
    if (fwd > 0) {
      car.speed += accel * fwd * dt;
      accelFeel = boosting ? 1.45 : 1.0;
    } else if (fwd < 0) {
      car.speed -= (car.speed > 0.5 ? 29.0 : 14.5) * dt;
      accelFeel = -1.1;
    } else {
      car.speed *= Math.exp(-4.2 * dt);
      if (Math.abs(car.speed) < 0.08) car.speed = 0;
    }

    if (handbraking) {
      car.speed *= Math.exp(-5.8 * dt);
      accelFeel = -1.2;
    }

    car.speed = THREE.MathUtils.clamp(car.speed, -9.5, maxSpeed);

    const targetSteer = turnIn * 0.56;
    car.steer = THREE.MathUtils.lerp(car.steer, targetSteer, 1 - Math.exp(-12 * dt));

    // Only apply classic wheel-speed turning when NOT using direct camera-relative arcade steering
    if (!directVectorActive && Math.abs(car.speed) > 0.15) {
      const dirSign = car.speed >= 0 ? 1 : -1;
      const speedFactor = Math.min(Math.abs(car.speed) / 5.2, 1.0);
      const driftBoost = handbraking ? 1.48 : 1.0;
      car.heading += car.steer * 2.6 * speedFactor * driftBoost * dirSign * dt;
    }

    const dirX = -Math.sin(car.heading);
    const dirZ = -Math.cos(car.heading);
    const prevX = car.x;
    const prevZ = car.z;
    const prevY = car.y;

    car.x += dirX * car.speed * dt;
    car.z += dirZ * car.speed * dt;

    // Island shoreline curb clamp
    if (Math.abs(car.x) > DRIVE_LIMIT) {
      car.x = Math.sign(car.x) * DRIVE_LIMIT;
      car.speed *= -0.28;
    }
    if (Math.abs(car.z) > DRIVE_LIMIT) {
      car.z = Math.sign(car.z) * DRIVE_LIMIT;
      car.speed *= -0.28;
    }

    // Ramp & Jump Physics
    const rampRes = evaluateRamps(car.x, car.z, prevY);
    let activeSlopePitch = 0;
    if (rampRes.blocked) {
      // Hit tall side/back wall of jump ramp — push out cleanly!
      car.x = prevX;
      car.z = prevZ;
      car.speed *= -0.32;
    } else if (car.y <= rampRes.h + 0.08 && car.vy <= 0.2) {
      car.y = rampRes.h;
      if (rampRes.onRamp) {
        activeSlopePitch = rampRes.slope * (-dirZ); // Pitch nose up when driving up slope!
      }
      if (rampRes.h > 0.82 && car.speed > 7.2 && dirZ < -0.45) {
        car.vy = Math.min(car.speed * 0.5, 11.2);
        car.airborne = true;
        onSoundEvent('jump');
      } else {
        if (car.airborne) {
          car.landingSquish = 0.22;
          car.airborne = false;
          onSoundEvent('land');
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            spawnParticle(car.x, 0.2, car.z, Math.cos(a) * 2.4, 1.1, Math.sin(a) * 2.4, '#f5d4b0', 0.48, 0.45);
          }
        }
        car.vy = (car.y - prevY) / Math.max(dt, 0.008);
        if (rampRes.h === 0) car.vy = 0;
      }
    } else {
      car.vy -= 25.5 * dt;
      car.y += car.vy * dt;
      car.airborne = true;
      if (car.y <= rampRes.h) {
        car.y = rampRes.h;
        car.vy = 0;
        car.airborne = false;
        car.landingSquish = 0.24;
        onSoundEvent('land');
      }
    }

    // Static collider pushout
    const carRadius = 1.16;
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

    const targetPitch = activeSlopePitch - accelFeel * 0.068 + (car.airborne ? 0.14 : 0);
    const targetRoll = -car.steer * Math.min(Math.abs(car.speed) / 14, 1.2) * 0.14 * (car.speed >= 0 ? 1 : -1);
    car.pitch = THREE.MathUtils.lerp(car.pitch, targetPitch, 1 - Math.exp(-10 * dt));
    car.roll = THREE.MathUtils.lerp(car.roll, targetRoll, 1 - Math.exp(-10 * dt));
    car.landingSquish = THREE.MathUtils.lerp(car.landingSquish, 0, 1 - Math.exp(-10 * dt));

    const engineBob = Math.sin(now * (Math.abs(car.speed) > 1 ? 26 : 8)) * (Math.abs(car.speed) > 1 ? 0.016 : 0.005);
    chassisGroup.rotation.x = car.pitch;
    chassisGroup.rotation.z = car.roll;
    chassisGroup.position.y = -car.landingSquish + engineBob;

    // Horn sonic ring animation
    if (hornAnim > 0) {
      hornAnim = Math.max(0, hornAnim - dt * 2.2);
      const s = 1 + (1 - hornAnim) * 4.2;
      hornRing.scale.setScalar(s);
      hornRingMat.opacity = hornAnim * 0.85;
    } else {
      hornRingMat.opacity = 0;
    }

    antennaPivot.rotation.x = THREE.MathUtils.lerp(
      antennaPivot.rotation.x,
      THREE.MathUtils.clamp(car.speed * 0.028, -0.35, 0.65),
      1 - Math.exp(-8 * dt),
    );
    antennaPivot.rotation.z = THREE.MathUtils.lerp(antennaPivot.rotation.z, -car.roll * 2.4, 1 - Math.exp(-8 * dt));

    const brakingVisual = fwd < 0 || handbraking;
    brakeLightMat.emissiveIntensity = THREE.MathUtils.lerp(
      brakeLightMat.emissiveIntensity,
      brakingVisual ? 3.4 : 0.65,
      1 - Math.exp(-14 * dt),
    );

    turboFlames.forEach((fg, idx) => {
      fg.visible = boosting;
      if (boosting) {
        const flick = 0.8 + Math.sin(now * 58 + idx * 2.4) * 0.35;
        fg.scale.set(1, 1, flick);
      }
    });

    car.wheelSpin -= (car.speed * dt) / wheelRadius;
    for (const w of wheels) {
      if (w.front) w.pivot.rotation.y = car.steer;
      w.spinGroup.rotation.x = car.wheelSpin;
    }

    car.dustTimer -= dt;
    const kickingDust =
      !car.airborne &&
      ((Math.abs(car.speed) > 4.2 && (boosting || handbraking || Math.abs(turnIn) > 0)) ||
        (fwd > 0 && car.speed > 1.5 && car.speed < 11));
    if (kickingDust && car.dustTimer <= 0) {
      car.dustTimer = boosting ? 0.032 : 0.068;
      const rightX = Math.cos(car.heading);
      const rightZ = -Math.sin(car.heading);
      const rgbTrailColors = ['#38bdf8', '#a855f7', '#ec4899', '#f59e0b', '#10b981'];
      const trailHex = boosting ? rgbTrailColors[Math.floor(now * 12) % rgbTrailColors.length] : '#f7dec2';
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
          trailHex,
          boosting ? 0.52 : 0.36,
          boosting ? 0.44 : 0.55,
        );
      }
    }
  }

  function stepDynamicPropsAndBall(dt) {
    hitSoundCooldown = Math.max(0, hitSoundCooldown - dt);
    const dirX = -Math.sin(car.heading);
    const dirZ = -Math.cos(car.heading);
    const carVx = dirX * car.speed;
    const carVz = dirZ * car.speed;

    const carSpheres = [
      { x: car.x + dirX * 0.72, z: car.z + dirZ * 0.72, r: 0.96 },
      { x: car.x - dirX * 0.72, z: car.z - dirZ * 0.72, r: 0.96 },
    ];

    // ---- Soccer Ball Physics & Goal Detection!
    ball.goalCooldown = Math.max(0, ball.goalCooldown - dt);
    for (const cs of carSpheres) {
      const bdx = ball.x - cs.x;
      const bdz = ball.z - cs.z;
      const minBD = ballRadius + cs.r;
      const bdSq = bdx * bdx + bdz * bdz;
      if (bdSq < minBD * minBD && Math.abs(ball.y - (car.y + 0.75)) < 1.5) {
        const bd = Math.max(Math.sqrt(bdSq), 0.01);
        const nx = bdx / bd;
        const nz = bdz / bd;
        ball.x = cs.x + nx * (minBD + 0.05);
        ball.z = cs.z + nz * (minBD + 0.05);
        const kick = Math.max(Math.abs(car.speed) * 1.35, 8.5);
        ball.vx = carVx * 0.65 + nx * kick;
        ball.vz = carVz * 0.65 + nz * kick;
        ball.vy = Math.max(ball.vy, 3.2 + Math.abs(car.speed) * 0.22);
        if (hitSoundCooldown <= 0) {
          onSoundEvent('kick');
          hitSoundCooldown = 0.12;
        }
        break;
      }
    }

    ball.vy -= 22 * dt;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.z += ball.vz * dt;
    if (ball.y <= ballRadius) {
      ball.y = ballRadius;
      if (ball.vy < -1.5) ball.vy = -ball.vy * 0.65;
      else ball.vy = 0;
      const drag = Math.exp(-1.25 * dt);
      ball.vx *= drag;
      ball.vz *= drag;
    }
    if (Math.abs(ball.x) > DRIVE_LIMIT) {
      ball.x = Math.sign(ball.x) * DRIVE_LIMIT;
      ball.vx *= -0.75;
    }
    if (Math.abs(ball.z) > DRIVE_LIMIT) {
      ball.z = Math.sign(ball.z) * DRIVE_LIMIT;
      ball.vz *= -0.75;
    }
    soccerBallMesh.position.set(ball.x, ball.y, ball.z);
    soccerBallMesh.rotation.x += (ball.vz * dt) / ballRadius;
    soccerBallMesh.rotation.z -= (ball.vx * dt) / ballRadius;

    // Transform ball into Goal local space to check GOAL!
    const relX = ball.x - GOAL.x;
    const relZ = ball.z - GOAL.z;
    const gx = relX * gCos - relZ * gSin;
    const gz = relX * gSin + relZ * gCos;
    if (
      ball.goalCooldown <= 0 &&
      Math.abs(gx) < GOAL.w * 0.46 &&
      gz > 0.15 &&
      gz < GOAL.d + 0.3 &&
      ball.y < GOAL.h
    ) {
      ball.goalCooldown = 2.5;
      onSoundEvent('goal');
      onGoalScored();
      const confettiColors = ['#2563eb', '#f59e0b', '#10b981', '#ec4899', '#38bdf8'];
      for (let c = 0; c < 26; c++) {
        const ang = (c / 26) * Math.PI * 2;
        const spd = 3.5 + Math.random() * 5.5;
        spawnParticle(
          GOAL.x,
          1.4,
          GOAL.z,
          Math.cos(ang) * spd,
          4.5 + Math.random() * 5.0,
          Math.sin(ang) * spd,
          confettiColors[c % confettiColors.length],
          0.48,
          1.1,
        );
      }
      setTimeout(() => {
        ball.x = ball.homeX;
        ball.y = ballRadius + 2.5;
        ball.z = ball.homeZ;
        ball.vx = ball.vz = 0;
        ball.vy = 0;
      }, 950);
    }

    // ---- Skill Bricks & Cones Physics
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

          wakeNearby(p.x, p.z, 2.8);
          car.speed *= 0.98;
          spawnParticle(p.x, p.y, p.z, nx * 2.5, 2.2, nz * 2.5, '#fff3e0', 0.42, 0.4);
          if (!brickHitNotified) {
            brickHitNotified = true;
            onBrickHit();
          }
          if (hitSoundCooldown <= 0) {
            onSoundEvent('brick');
            hitSoundCooldown = 0.08;
          }
          break;
        }
      }
    }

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

    for (const p of dynamicProps) {
      if (!p.awake) continue;
      p.vy -= 26 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;

      p.rx += p.wx * dt;
      p.ry += p.wy * dt;
      p.rz += p.wz * dt;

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

      if (Math.abs(p.x) > DRIVE_LIMIT) {
        p.x = Math.sign(p.x) * DRIVE_LIMIT;
        p.vx *= -0.5;
      }
      if (Math.abs(p.z) > DRIVE_LIMIT) {
        p.z = Math.sign(p.z) * DRIVE_LIMIT;
        p.vz *= -0.5;
      }

      p.mesh.position.set(p.x, p.y, p.z);
      p.mesh.rotation.set(p.rx, p.ry, p.rz);
    }
  }

  function stepParticles(dt) {
    if (activeParticles <= 0) return;
    let dirty = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = particles[i];
      if (p.life <= 0) continue;
      p.life -= dt;
      dirty = true;
      if (p.life <= 0) {
        activeParticles = Math.max(0, activeParticles - 1);
        particleInst.setMatrixAt(i, zeroMat);
        continue;
      }
      const ratio = p.life / p.maxLife;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.vy -= 2.2 * dt;
      pDummy.position.set(p.x, p.y, p.z);
      pDummy.scale.setScalar(p.scale0 * ratio * 1.4);
      pDummy.updateMatrix();
      particleInst.setMatrixAt(i, pDummy.matrix);
    }
    if (dirty) particleInst.instanceMatrix.needsUpdate = true;
  }

  // Adaptive FPS Resolution Guard & Dirty-Check Shadow Frustum State
  let lastSunX = 9999;
  let lastSunZ = 9999;
  let perfFrameCount = 0;
  let perfAccumSec = 0;
  let currentFps = 60;

  function tick() {
    rafId = requestAnimationFrame(tick);
    if (document.hidden) return;

    const now = performance.now() / 1000;
    const rawDt = now - lastTime;
    lastTime = now;

    // Zero-GPU sleep when a full-screen modal/drawer is open (after initial frames have rendered!)
    if (paused && frames > 2) return;

    const dt = Math.min(rawDt, 0.05);

    // Silent Adaptive DPR Guard: keeps frame-rate silky smooth on both weak laptops & smartphones!
    if (frames > 8 && rawDt > 0 && rawDt < 0.25) {
      perfFrameCount++;
      perfAccumSec += rawDt;
      if (perfAccumSec >= 1.5) {
        currentFps = Math.round(perfFrameCount / perfAccumSec);
        const minDpr = isMobileGpu || currentQuality === 'low' ? 0.8 : 1.0;
        if (currentFps < 46 && adaptiveDprCap > minDpr) {
          adaptiveDprCap = Math.max(minDpr, Number((adaptiveDprCap - 0.18).toFixed(2)));
          renderer.setPixelRatio(getDpr());
        }
        perfFrameCount = 0;
        perfAccumSec = 0;
      }
    }

    // ---- SPACE PHASE 1: CINEMATIC ROCKET LIFTOFF ON ISLAND -> COSMIC WARP LOAD
    if (spacePhase === 'launching') {
      const elapsed = Math.max(0, now - launchStartNow);
      const liftY = 0.45 + Math.pow(elapsed, 2.35) * 16.5;
      rocketLaunchpad.rocketObj.root.position.set(rocketLaunchpad.homePos.x, liftY, rocketLaunchpad.homePos.z);
      const fl = 1.45 + Math.sin(now * 42) * 0.35 + elapsed * 0.5;
      rocketLaunchpad.rocketObj.flameGroup.scale.set(1.18, fl, 1.18);

      // Roaring exhaust smoke plumes across the launch deck
      if (elapsed < 1.95) {
        const exCols = ['#fef08a', '#fb923c', '#f8fafc', '#38bdf8'];
        for (let k = 0; k < 2; k++) {
          spawnParticle(
            rocketLaunchpad.homePos.x + (Math.random() - 0.5) * 1.4,
            Math.max(0.4, liftY - 1.2),
            rocketLaunchpad.homePos.z + (Math.random() - 0.5) * 1.4,
            (Math.random() - 0.5) * 6.5,
            -2.5 + Math.random() * 2.5,
            (Math.random() - 0.5) * 6.5,
            exCols[(frames + k) % exCols.length],
            0.85 + Math.random() * 0.65,
            0.75,
          );
        }
      }
      stepParticles(dt);
      oceanMat.uniforms.uTime.value = now;

      // Dramatic unobstructed camera shake & skyward rocket tracking!
      const shake = Math.max(0, 1 - elapsed * 0.45) * 0.24;
      camera.position.set(
        rocketLaunchpad.homePos.x + 11 + Math.sin(now * 55) * shake,
        6.8 + Math.min(28, liftY * 0.38) + Math.cos(now * 48) * shake,
        rocketLaunchpad.homePos.z + 20,
      );
      camera.lookAt(rocketLaunchpad.homePos.x, liftY + 3.2, rocketLaunchpad.homePos.z);

      if (elapsed >= 1.55 && !warpOverlayTriggered) {
        warpOverlayTriggered = true;
        onSpaceStateChange({ state: 'loading', mode: 'toSpace' });
      }
      if (elapsed >= 2.45 && spaceRealm) {
        enterSpaceInstant();
        renderer.render(spaceRealm.spaceScene, camera);
        return;
      }
      renderer.render(scene, camera);
      return;
    }

    // ---- SPACE PHASE 2: ATMOSPHERIC RE-ENTRY LANDING BACK TO 3D ISLAND
    if (spacePhase === 'landing') {
      const elapsed = Math.max(0, now - launchStartNow);
      if (elapsed >= 0.85) {
        landOnEarth(true);
        renderer.render(scene, camera);
        return;
      }
      if (spaceRealm) renderer.render(spaceRealm.spaceScene, camera);
      return;
    }

    // ---- SPACE PHASE 3: LIVING HELIOCENTRIC 3D SOLAR SYSTEM & CYBER STARFIGHTER CHASE-CAM!
    if (spacePhase === 'space' && spaceRealm) {
      // Advance ALL planetary, lunar, IRHAM-11 & warp-gate orbits BEFORE collision/autopilot so frame is 100% synced!
      spaceRealm.stepOrbits(paused ? 0 : dt);
      const spaceBoosting = stepSpacePhysics(dt, now);
      if (photoMode && !isDraggingOrbit && !reducedMotion) {
        spaceOrbitOffset += dt * 0.34;
      } else if (!isDraggingOrbit && (Math.abs(spaceCraft.speed) > 1.2 || Math.abs(spaceCraft.vy) > 1.5)) {
        // Gently self-center chase camera directly behind the starfighter's twin V-tail when flying!
        spaceOrbitOffset *= Math.exp(-3.4 * dt);
      }

      const cosP = Math.cos(spaceCraft.pitch);
      const dirX = -Math.sin(spaceCraft.heading) * cosP;
      const dirY = Math.sin(spaceCraft.pitch);
      const dirZ = -Math.cos(spaceCraft.heading) * cosP;
      const rightX = Math.cos(spaceCraft.heading);
      const rightZ = -Math.sin(spaceCraft.heading);
      const chaseYaw = spaceCraft.heading + spaceOrbitOffset;
      // Dynamic chase pitch: sweeps gracefully beneath the tail when climbing UP and rises above wings when diving DOWN!
      const dynCamPitch = THREE.MathUtils.clamp(camPitch - spaceCraft.pitch * 0.58, -0.46, 0.88);
      const pullback = photoMode ? 1.28 : spaceBoosting ? 1.15 : 1.0;
      const targetDist = THREE.MathUtils.clamp(camDist, 12.2, 34.0) * pullback;
      const { ox, oy, oz } = computeCameraOffset(targetDist, chaseYaw, dynCamPitch);
      const bankSlide = -spaceCraft.steer * 1.45;
      const ease = 1 - Math.exp(-7.5 * dt);
      camPos.x = THREE.MathUtils.lerp(camPos.x, spaceCraft.x + ox + rightX * bankSlide, ease);
      camPos.y = THREE.MathUtils.lerp(camPos.y, spaceCraft.y + oy + 1.45, ease);
      camPos.z = THREE.MathUtils.lerp(camPos.z, spaceCraft.z + oz + rightZ * bankSlide, ease);
      camera.position.copy(camPos);

      const lookAhead = photoMode ? 2.5 : 15.0;
      camLook.x = THREE.MathUtils.lerp(camLook.x, spaceCraft.x + dirX * lookAhead, ease);
      camLook.y = THREE.MathUtils.lerp(camLook.y, spaceCraft.y + 1.1 + dirY * lookAhead, ease);
      camLook.z = THREE.MathUtils.lerp(camLook.z, spaceCraft.z + dirZ * lookAhead, ease);
      camera.lookAt(camLook);

      const baseFov = window.innerWidth < 640 ? 54 : 46;
      const targetFov = baseFov + (spaceBoosting ? 11.0 : Math.min(4.5, Math.abs(spaceCraft.speed) * 0.08));
      if (Math.abs(camera.fov - targetFov) > 0.02) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 1 - Math.exp(-6.5 * dt));
        camera.updateProjectionMatrix();
      }

      spaceRealm.stepSpaceVisuals(
        dt,
        now,
        camera,
        camPos,
        spaceRealm.spaceShip.root.position,
        spaceCraft.heading,
        spaceCraft.pitch,
        spaceBoosting,
        spaceCraft.speed,
        () => {
          asteroidsDestroyed++;
          onSoundEvent('asteroidBoom');
          onAsteroidHit({ count: asteroidsDestroyed });
        },
        spaceCraft.steer,
      );

      telemetryTimer += dt;
      if (telemetryTimer >= 0.05) {
        telemetryTimer = 0;
        const kmhNow = Math.round(Math.hypot(spaceCraft.speed, spaceCraft.vy) * 6.5);
        // Compute live compass beacon target (autopilot target if set, else closest cosmic landmark!)
        let compassLm = spaceAutoTarget;
        let compassDist = Infinity;
        if (compassLm) {
          compassDist = Math.hypot(compassLm.x - spaceCraft.x, (compassLm.y ?? 4.5) - spaceCraft.y, compassLm.z - spaceCraft.z);
        } else {
          for (let i = 0; i < spaceRealm.spaceLandmarks.length; i++) {
            const lm = spaceRealm.spaceLandmarks[i];
            const dd = Math.hypot(lm.x - spaceCraft.x, (lm.y ?? 4.5) - spaceCraft.y, lm.z - spaceCraft.z);
            if (dd < compassDist) {
              compassDist = dd;
              compassLm = lm;
            }
          }
        }
        const compassDy = compassLm ? (compassLm.y ?? 4.5) - spaceCraft.y : 0;
        onTelemetry({
          kmh: kmhNow,
          boosting: spaceBoosting,
          drifting: false,
          zone: 'space',
          vehicle: 'space',
          island: currentSpaceLandmark,
          altitude: Math.round(spaceCraft.y),
          asteroids: asteroidsDestroyed,
          compass: compassLm
            ? {
                icon: compassLm.icon,
                name: compassLm.name,
                dist: Math.max(0, Math.round(compassDist - compassLm.r)),
                dy: Math.round(compassDy),
                auto: Boolean(spaceAutoTarget),
              }
            : null,
          planets: spaceRealm.spaceLandmarks,
          radarSpan: spaceRealm.radarSpan,
          orbitSpeed: spaceRealm.getOrbitSpeed(),
          x: spaceCraft.x,
          z: spaceCraft.z,
          heading: spaceCraft.heading,
        });
      }

      renderer.render(spaceRealm.spaceScene, camera);
      window.__spaceReady = true;
      if (++frames === 1) onReady();
      if (frames === 2) window.__ready = true;
      window.__perf = {
        calls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        geometries: renderer.info.memory.geometries,
        textures: renderer.info.memory.textures,
        fps: currentFps,
        dpr: renderer.getPixelRatio(),
        season: currentSeason,
        time: currentTime,
        space: true,
      };
      return;
    }

    oceanMat.uniforms.uTime.value = now;
    moteMat.uniforms.uTime.value = now;
    starMat.uniforms.uTime.value = now;
    skyUniforms.uTime.value = now;
    LIFE.time.value = now;
    // Pulse launchpad gantry aviation beacon on Earth
    rocketLaunchpad.gantryBeacon.scale.setScalar(0.85 + Math.sin(now * 5.5) * 0.25);

    let boatBoosting = false;
    if (vehicleMode === 'boat') {
      boatBoosting = stepBoatPhysics(dt, now);
      updateIslandDiscovery();
      sunMotes.position.set(boat.x, 0, boat.z);
    } else {
      stepCarPhysics(dt, now);
      if (!reducedMotion) boatRoot.position.y = -0.52 + Math.sin(now * 1.6) * 0.07;
    }
    stepDynamicPropsAndBall(dt);
    const fol = vehicleMode === 'boat' ? boat : car;
    updateLife(dt, now, fol);
    stepParticles(dt);

    // Collectible Spinning GitHub Stars Check & Animation
    for (let i = 0; i < starCollectibles.length; i++) {
      const s = starCollectibles[i];
      if (s.collected) continue;
      s.mesh.rotation.y = now * 2.2 + s.phase;
      s.mesh.position.y = Math.sin(now * 2.8 + s.phase) * 0.22;
      s.halo.scale.setScalar(0.92 + Math.sin(now * 4 + s.phase) * 0.14);

      const dx = car.x - s.x;
      const dz = car.z - s.z;
      if (dx * dx + dz * dz < 5.05 && Math.abs(car.y + 0.85 - s.y) < 2.25) {
        s.collected = true;
        s.group.visible = false;
        onSoundEvent('star');
        const sparkCols = ['#fde047', '#f59e0b', '#38bdf8', '#ffffff'];
        for (let c = 0; c < 14; c++) {
          const ang = (c / 14) * Math.PI * 2;
          const spd = 2.8 + Math.random() * 3.8;
          spawnParticle(
            s.x,
            s.y,
            s.z,
            Math.cos(ang) * spd,
            2.6 + Math.random() * 3.2,
            Math.sin(ang) * spd,
            sparkCols[c % sparkCols.length],
            0.46,
            0.78,
          );
        }
        onStarCollected({ id: s.id, count: getCollectedStars(), total: starCollectibles.length });
      }
    }

    carRoot.position.set(car.x, car.y, car.z);
    carRoot.rotation.y = car.heading;
    carContactShadow.position.set(car.x, 0.026, car.z);
    carContactShadow.rotation.z = -car.heading;
    const shScale = Math.max(0.55, 1 - car.y * 0.14);
    carContactShadow.scale.setScalar(shScale);

    // Update shadow camera frustum & schedule shadow-map refresh smartly (cuts driving & idle GPU shadow passes by 70%+!)
    if (renderer.shadowMap.enabled) {
      const isMoving = Math.abs(fol.speed) > 0.08 || car.airborne || Boolean(warpAnim) || Math.hypot(ball.vx, ball.vz) > 0.1;
      const sunStep = isMobileGpu || currentQuality === 'low' ? 3.2 : 2.2;
      if (Math.abs(fol.x - lastSunX) > sunStep || Math.abs(fol.z - lastSunZ) > sunStep) {
        lastSunX = fol.x;
        lastSunZ = fol.z;
        sunLight.position.set(fol.x + 24, 34, fol.z + 18);
        sunLight.target.position.set(fol.x, 0, fol.z);
        sunLight.target.updateMatrixWorld();
        renderer.shadowMap.needsUpdate = true;
      } else {
        const moveMod = isMobileGpu || currentQuality === 'low' ? 4 : 2;
        const idleMod = isMobileGpu || currentQuality === 'low' ? 18 : 10;
        if (isMoving ? frames % moveMod === 0 : frames % idleMod === 0) {
          renderer.shadowMap.needsUpdate = true;
        }
      }
    }

    // Infinite ocean, sky dome & stars follow the explorer (grid-snapped so waves never swim)
    oceanMesh.position.set(Math.round(fol.x / OCEAN_SNAP) * OCEAN_SNAP, -0.66, Math.round(fol.z / OCEAN_SNAP) * OCEAN_SNAP);

    // Drone Photo Mode gentle panoramic auto-orbit (pauses while user manually drags!)
    if (photoMode && !isDraggingOrbit && !reducedMotion) {
      camYaw += dt * 0.24;
    }

    // Smooth Orbitable + Zoomable Isometric Follow Camera (follows car OR speedboat)
    const dirX = -Math.sin(fol.heading);
    const dirZ = -Math.cos(fol.heading);
    const boosting =
      vehicleMode === 'boat' ? boatBoosting : !paused && !photoMode && controls.boost && (controls.forward || car.speed > 2);
    const pullback = photoMode ? 1.18 : boosting ? 1.12 : 1.0;
    const lookAhead = photoMode ? 0 : THREE.MathUtils.clamp(fol.speed * 0.22, -1.6, 4.6);

    const { ox, oy, oz } = computeCameraOffset(camDist * pullback, camYaw, camPitch);
    const desiredCamX = fol.x + ox + dirX * lookAhead * 0.35;
    const desiredCamY = oy + fol.y * 0.35;
    const desiredCamZ = fol.z + oz + dirZ * lookAhead * 0.35;

    const camEase = 1 - Math.exp(-6.2 * dt);
    camPos.x = THREE.MathUtils.lerp(camPos.x, desiredCamX, camEase);
    camPos.y = THREE.MathUtils.lerp(camPos.y, desiredCamY, camEase);
    camPos.z = THREE.MathUtils.lerp(camPos.z, desiredCamZ, camEase);
    camera.position.copy(camPos);
    skyDome.position.set(camPos.x, 0, camPos.z);
    starField.position.set(camPos.x, 0, camPos.z);
    moonMesh.position.set(moonBasePos.x + camPos.x, moonBasePos.y, moonBasePos.z + camPos.z);

    const desiredLookX = fol.x + dirX * lookAhead * 0.55;
    const desiredLookZ = fol.z - (photoMode ? 0.6 : 1.6) + dirZ * lookAhead * 0.55;
    camLook.x = THREE.MathUtils.lerp(camLook.x, desiredLookX, camEase);
    camLook.y = THREE.MathUtils.lerp(camLook.y, 0.75 + fol.y * 0.25, camEase);
    camLook.z = THREE.MathUtils.lerp(camLook.z, desiredLookZ, camEase);
    camera.lookAt(camLook);

    const baseFov = window.innerWidth < 640 ? 46 : 37;
    const targetFov = baseFov + (boosting ? 4.2 : 0);
    if (Math.abs(camera.fov - targetFov) > 0.02) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 1 - Math.exp(-6 * dt));
      camera.updateProjectionMatrix();
    }

    if (waypointGroup.visible) {
      wpRing.scale.setScalar(0.85 + Math.sin(now * 6) * 0.18);
      wpPin.position.y = 0.72 + Math.sin(now * 5) * 0.18;
      wpPin.rotation.y = now * 3;
    }

    let nearestPad = null;
    let nearestDist = Infinity;
    for (const pad of interactivePads) {
      const d = Math.hypot(car.x - pad.x, car.z - pad.z);
      const inside = vehicleMode === 'car' && d < pad.radius;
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
    if (vehicleMode === 'boat' && Math.hypot(boat.x - BOAT_DOCK.x, boat.z - BOAT_DOCK.z) < 9) {
      nearestPad = disembarkPad;
    }

    if (nearestPad !== activePad) {
      activePad = nearestPad;
      if (activePad) onSoundEvent('padEnter');
      onPadChange(activePad);
    }

    if (!reducedMotion) {
      for (const o of animatedOrnaments) {
        o.mesh.rotation.y = now * o.spin + o.phase;
        if (!o.noBob) o.mesh.position.y = o.baseY + Math.sin(now * 2.1 + o.phase) * 0.18;
      }
      flagPivot.rotation.x = Math.sin(now * 2.6) * 0.22;
      wmRotor.rotation.z = -now * 0.95;

      // Gently bob coastal sailboat on the turquoise ocean swell!
      coastalSailboat.position.y = -0.45 + Math.sin(now * 1.45) * 0.12;
      coastalSailboat.rotation.z = Math.sin(now * 1.15) * 0.075;
      coastalSailboat.rotation.x = Math.cos(now * 0.95) * 0.05;

      // Smoothly rotate single-draw-call cloud ring, lighthouse beam, SNBT Orrery, seagulls & dolphins!
      cloudRing.rotation.y += dt * 0.012;
      if (lighthouseBeamPivot && lighthouseBeamPivot.visible) {
        lighthouseBeamPivot.rotation.y = now * 0.55;
      }
      orreryOrbitGroup.rotation.y = now * 0.48;
      orreryOrbitRingA.rotation.z = now * 0.35;
      orreryOrbitRingB.rotation.y = -now * 0.52;
      orreryCore.rotation.y = -now * 0.85;
      orreryCore.position.y = 2.35 + Math.sin(now * 2.2) * 0.14;
      for (let i = 0; i < orreryCrystals.length; i++) {
        const oc = orreryCrystals[i];
        oc.mesh.rotation.y = now * 1.4 + oc.idx;
        oc.mesh.position.y = Math.sin(now * 2.4 + oc.angle * 2) * 0.26;
      }
      updateSeagulls(now);

      for (let i = 0; i < dolphins.length; i++) {
        const d = dolphins[i];
        const ang = now * d.spd + d.phase;
        const dx = d.cx + Math.cos(ang) * d.r;
        const dz = d.cz + Math.sin(ang) * d.r;
        const jumpPhase = (now * 0.62 + d.phase) % (Math.PI * 2);
        const arc = Math.sin(jumpPhase);
        const dy = -1.35 + Math.max(-0.5, arc) * 3.15;
        const heading = d.spd > 0 ? -ang : -ang + Math.PI;
        d.group.position.set(dx, dy, dz);
        d.group.rotation.set(-Math.cos(jumpPhase) * 0.65, heading, 0, 'YXZ');
      }

      // Ocean island life: smooth volcano smoke, Monas flame flicker, treasure beam pulse, fortress flag & Crystal Isle
      for (const a of islandAnims) {
        if (a.kind === 'smoke') {
          const t = (now * 0.16 + a.phase) % 1;
          const env = Math.sin(t * Math.PI);
          a.mesh.position.set(Math.sin(t * 5.2 + a.phase * 9) * 1.5, a.baseY + t * 9.5, Math.cos(t * 4.6) * 1.1);
          a.mesh.scale.setScalar(Math.max(0.01, env * (1.2 + t * 1.55)));
        } else if (a.kind === 'glow') {
          a.mesh.scale.setScalar(1 + Math.sin(now * 3.2) * 0.12);
        } else if (a.kind === 'flame') {
          a.mesh.scale.set(1 + Math.sin(now * 9) * 0.06, 1 + Math.sin(now * 7.3) * 0.12, 1 + Math.cos(now * 8.1) * 0.06);
        } else if (a.kind === 'beam') {
          a.mesh.material.opacity = 0.2 + Math.sin(now * 2.4) * 0.08;
          a.mesh.rotation.y = now * 0.6;
        } else if (a.kind === 'flag') {
          a.mesh.rotation.y = Math.sin(now * 2.8) * 0.25;
        } else if (a.kind === 'portalOuter') {
          a.mesh.rotation.y = now * 0.42;
          a.mesh.rotation.x = Math.sin(now * 0.35) * 0.24;
        } else if (a.kind === 'portalInner') {
          a.mesh.rotation.y = -now * 0.65;
          a.mesh.rotation.z = now * 0.35;
        } else if (a.kind === 'crystalOrbit') {
          a.mesh.rotation.y = now * 0.38;
        } else if (a.kind === 'crystalCore') {
          a.mesh.rotation.y = -now * 0.72;
          a.mesh.position.y = a.baseY + Math.sin(now * 2.2) * 0.32;
        }
      }

      // Smooth 60 FPS RGB Spectrum Modes (Rainbow / Cyber Cyan-Purple / Merah-Putih / Off)!
      const isNight = currentTime === 'night';
      for (let i = 0; i < rgbCycleTargets.length; i++) {
        const t = rgbCycleTargets[i];
        if (currentRgbMode === 'rainbow') {
          const hue = (now * t.speed + t.phase) % 1;
          tmpRgbCol.setHSL(hue, t.sat, t.light);
        } else if (currentRgbMode === 'cyber') {
          const wave = 0.5 + 0.5 * Math.sin(now * (t.speed * 7.5) + t.phase * 6.28);
          tmpRgbCol.setHSL(0.51 + wave * 0.36, 0.96, 0.58);
        } else if (currentRgbMode === 'merahputih') {
          const wave = 0.5 + 0.5 * Math.sin(now * (t.speed * 9.0) + t.phase * 6.28);
          tmpRgbCol.copy(merahCol).lerp(putihCol, wave);
        } else {
          tmpRgbCol.set('#38bdf8');
        }
        t.mat.color.copy(tmpRgbCol);
        if (t.emissive && t.mat.emissive) {
          t.mat.emissive.copy(tmpRgbCol);
          t.mat.emissiveIntensity = isNight ? 2.1 : 1.35;
        }
      }
      const glowBase = currentRgbMode === 'off' ? 0.22 : isNight ? 0.92 : 0.56;
      carRgbGlowMat.opacity = boosting ? Math.min(1, glowBase + 0.28) : glowBase + Math.sin(now * 3.4) * 0.08;
    }

    telemetryTimer += dt;
    if (telemetryTimer >= 0.05) {
      telemetryTimer = 0;
      const kmhNow = Math.round(Math.abs(fol.speed) * 3.6);
      if (kmhNow >= 98 && !speedPeakNotified && vehicleMode === 'car') {
        speedPeakNotified = true;
        onSpeedPeak(kmhNow);
      }
      currentZoneKey = vehicleMode === 'boat' ? 'ocean' : computeZoneKey(car.x, car.z);
      onTelemetry({
        kmh: kmhNow,
        boosting,
        drifting: !paused && controls.brake && Math.abs(fol.speed) > 3,
        zone: currentZoneKey,
        vehicle: vehicleMode,
        island: currentIslandName,
        x: fol.x,
        z: fol.z,
        heading: fol.heading,
      });
    }

    renderer.render(scene, camera);

    if (++frames === 1) {
      onReady();
    }
    if (frames === 2) {
      window.__ready = true;
    }
    window.__perf = {
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
      fps: currentFps,
      dpr: renderer.getPixelRatio(),
      season: currentSeason,
      time: currentTime,
      skin: currentCarSkin,
      rgb: currentRgbMode,
    };
  }

  // =========================================================================
  // 14. STATIC GEOMETRY BATCHER & MATTE LAMBERT OPTIMIZER (CUTS ~70% DRAW CALLS!)
  // =========================================================================
  function optimizeStaticWorld() {
    scene.updateMatrixWorld(true);

    const dynamicSet = new Set();
    const markSubtree = (root) => {
      if (!root) return;
      root.traverse((n) => dynamicSet.add(n));
    };

    [
      carRoot,
      carContactShadow,
      boatRoot,
      soccerBallMesh,
      waypointGroup,
      oceanMesh,
      skyDome,
      starField,
      moonMesh,
      cloudRing,
      sunMotes,
      coastalSailboat,
      lighthouseBeamPivot,
      wmRotor,
      flagPivot,
      dishGroup,
      snbtOrrery,
      rocketLaunchpad.rocketObj.root,
      rocketLaunchpad.gantryBeacon,
      groundMesh,
      upperCliff,
      lowerCliff,
      sandRim,
    ].forEach(markSubtree);

    dolphins.forEach((d) => markSubtree(d.group));
    dynamicProps.forEach((p) => markSubtree(p.mesh));
    starCollectibles.forEach((s) => markSubtree(s.group));
    animatedOrnaments.forEach((o) => markSubtree(o.mesh));
    islandAnims.forEach((a) => markSubtree(a.mesh));
    billboardNightSpots.forEach((ns) => dynamicSet.add(ns));
    interactivePads.forEach((p) => {
      dynamicSet.add(p.ringMesh);
      dynamicSet.add(p.beacon);
    });
    clickableMeshes.forEach((m) => dynamicSet.add(m));

    // Materials mutated at runtime (seasons, skins, night mode, RGB cycle) are preserved by exact reference!
    const protectedMats = new Set([
      groundMat,
      upperCliff.material,
      lowerCliff.material,
      sandRim.material,
      palmFrondMat,
      isletGrassMat,
      isletSandMat,
      islandGrassMat,
      islandSandMat,
      islandBeachShelfMat,
      islandRockMat,
      monasPineMat,
      palmLeafMat2,
      hedgeMat,
      urnLeafMat,
      meadowRockInst.material,
      cloudMat,
      lampHaloInst.material,
      headlightMat,
      carRgbGlowMat,
      porchLamp.material,
      cobaltCarMat,
      cobaltDarkMat,
      stripeWhiteMat,
      rollCageMat,
      rimMat,
      spareHub.material,
      brakeLightMat,
      hornRingMat,
      ...rgbCycleTargets.map((t) => t.mat),
    ]);

    const lambertCache = new Map();
    const getOptimizedMat = (mat) => {
      if (!mat || protectedMats.has(mat)) return mat;
      if (mat.isMeshStandardMaterial && (mat.metalness || 0) < 0.35 && (mat.roughness ?? 0.5) > 0.28 && !mat.normalMap) {
        const key = [
          mat.color?.getHexString?.() || '',
          mat.map?.uuid || 'nomap',
          mat.emissive?.getHexString?.() || '000000',
          mat.emissiveIntensity || 0,
          mat.transparent ? 1 : 0,
          mat.opacity ?? 1,
          mat.side,
          mat.flatShading ? 1 : 0,
          mat.polygonOffset ? mat.polygonOffsetFactor : 0,
        ].join('|');
        let cached = lambertCache.get(key);
        if (!cached) {
          cached = new THREE.MeshLambertMaterial({
            color: mat.color.clone(),
            map: mat.map || null,
            emissive: mat.emissive ? mat.emissive.clone() : new THREE.Color(0x000000),
            emissiveIntensity: mat.emissiveIntensity ?? 1,
            transparent: Boolean(mat.transparent),
            opacity: mat.opacity ?? 1,
            side: mat.side,
            flatShading: Boolean(mat.flatShading),
            polygonOffset: Boolean(mat.polygonOffset),
            polygonOffsetFactor: mat.polygonOffsetFactor || 0,
            depthWrite: mat.depthWrite !== false,
          });
          lambertCache.set(key, cached);
        }
        return cached;
      }
      return mat;
    };

    const batches = new Map();
    const tmpBox = new THREE.Box3();
    const tmpSize = new THREE.Vector3();
    const tmpCenter = new THREE.Vector3();

    // Helper to merge static child meshes inside a moving vehicle group (car chassis & speedboat!)
    const mergeLocalGroup = (rootGroup, skipLocal = new Set()) => {
      rootGroup.updateMatrixWorld(true);
      const invRoot = new THREE.Matrix4().copy(rootGroup.matrixWorld).invert();
      const localBatches = new Map();
      rootGroup.children.forEach((child) => {
        if (!child.isMesh || child.isInstancedMesh || skipLocal.has(child) || Array.isArray(child.material) || !child.material) return;
        const m = child.material;
        const hasUv = Boolean(child.geometry?.attributes?.uv);
        const k = `${m.uuid}|uv:${hasUv ? 1 : 0}|cs:${child.castShadow ? 1 : 0}|rs:${child.receiveShadow ? 1 : 0}`;
        let list = localBatches.get(k);
        if (!list) {
          list = { mat: m, cs: child.castShadow, rs: child.receiveShadow, hasUv, meshes: [] };
          localBatches.set(k, list);
        }
        list.meshes.push(child);
      });
      for (const b of localBatches.values()) {
        if (b.meshes.length < 2) continue;
        const geos = [];
        let ok = true;
        for (const m of b.meshes) {
          const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
          const relMat = new THREE.Matrix4().multiplyMatrices(invRoot, m.matrixWorld);
          g.applyMatrix4(relMat);
          for (const attr of Object.keys(g.attributes)) {
            if (attr !== 'position' && attr !== 'normal' && attr !== 'uv') g.deleteAttribute(attr);
          }
          if (!g.attributes.normal) g.computeVertexNormals();
          if (b.hasUv && !g.attributes.uv) {
            ok = false;
            g.dispose();
            break;
          }
          if (!b.hasUv && g.attributes.uv) g.deleteAttribute('uv');
          geos.push(g);
        }
        if (!ok || geos.length < 2) {
          geos.forEach((g) => g.dispose());
          continue;
        }
        const merged = mergeGeometries(geos, false);
        geos.forEach((g) => g.dispose());
        if (!merged) continue;
        const mm = new THREE.Mesh(merged, b.mat);
        mm.castShadow = b.cs;
        mm.receiveShadow = b.rs;
        rootGroup.add(mm);
        b.meshes.forEach((orig) => rootGroup.remove(orig));
      }
    };

    // Merge static multi-part Cyber-Rover chassis & Speedboat deck sub-meshes (cuts ~35 live vehicle draw calls!)
    mergeLocalGroup(chassisGroup, new Set([spareHub, hornRing]));
    mergeLocalGroup(boatRoot, new Set([boatGlow, boatFlag, boatLamp]));

    scene.traverse((obj) => {
      if (!obj.isMesh || obj.isInstancedMesh || !obj.visible || dynamicSet.has(obj)) return;
      if (!obj.geometry || Array.isArray(obj.material) || !obj.material) return;
      if (obj.material.isShaderMaterial) return;

      const optMat = getOptimizedMat(obj.material);
      if (optMat !== obj.material) obj.material = optMat;

      tmpBox.setFromObject(obj);
      tmpBox.getSize(tmpSize);
      tmpBox.getCenter(tmpCenter);

      // Trim micro-object shadow casters on mobile (keeps crisp shadows on landmarks & car while slashing shadow pass!)
      let cs = Boolean(obj.castShadow);
      if (cs && isMobileGpu && tmpSize.length() < 2.2) {
        cs = false;
        obj.castShadow = false;
      }
      const rs = Boolean(obj.receiveShadow);
      const hasUv = Boolean(obj.geometry.attributes?.uv);
      // Spatial cell bucket (55m) keeps per-zone & per-island frustum culling 100% effective!
      const cellX = Math.round(tmpCenter.x / 55);
      const cellZ = Math.round(tmpCenter.z / 55);
      const key = `${optMat.uuid}|c:${cellX},${cellZ}|uv:${hasUv ? 1 : 0}|cs:${cs ? 1 : 0}|rs:${rs ? 1 : 0}`;
      let list = batches.get(key);
      if (!list) {
        list = { mat: optMat, cs, rs, hasUv, meshes: [] };
        batches.set(key, list);
      }
      list.meshes.push(obj);
    });

    for (const batch of batches.values()) {
      if (batch.meshes.length < 2) continue;
      const geos = [];
      let valid = true;
      for (const m of batch.meshes) {
        let g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
        g.applyMatrix4(m.matrixWorld);
        for (const attr of Object.keys(g.attributes)) {
          if (attr !== 'position' && attr !== 'normal' && attr !== 'uv') {
            g.deleteAttribute(attr);
          }
        }
        if (!g.attributes.normal) g.computeVertexNormals();
        if (batch.hasUv && !g.attributes.uv) {
          valid = false;
          g.dispose();
          break;
        }
        if (!batch.hasUv && g.attributes.uv) g.deleteAttribute('uv');
        geos.push(g);
      }
      if (!valid || geos.length < 2) {
        geos.forEach((g) => g.dispose());
        continue;
      }
      const merged = mergeGeometries(geos, false);
      geos.forEach((g) => g.dispose());
      if (!merged) continue;

      const mergedMesh = new THREE.Mesh(merged, batch.mat);
      mergedMesh.castShadow = batch.cs;
      mergedMesh.receiveShadow = batch.rs;
      scene.add(mergedMesh);

      for (const m of batch.meshes) {
        if (m.parent) m.parent.remove(m);
      }
    }
  }

  // =========================================================================
  // 15. LIVING WORLD LAYER: WIND, BUMP WIGGLES, MEADOW, BUTTERFLIES, FIREFLIES, VILLAGERS & SMOKE
  // =========================================================================

  // Occupancy grid of everything standing on the island, so grass & flowers only grow on open lawn.
  // (also stamps the footprint of everything standing on the island into the contact-shadow map)
  function buildMeadowMask(groundAo = null) {
    const CELL = 0.5;
    const HALF = 50;
    const N = Math.ceil((HALF * 2) / CELL);
    const blocked = new Uint8Array(N * N);
    const toCell = (v) => Math.floor((v + HALF) / CELL);
    const clampCell = (c) => Math.min(N - 1, Math.max(0, c));
    const markRect = (x0, z0, x1, z1) => {
      if (x1 < -HALF || z1 < -HALF || x0 > HALF || z0 > HALF) return;
      const i0 = clampCell(toCell(x0));
      const i1 = clampCell(toCell(x1));
      const j0 = clampCell(toCell(z0));
      const j1 = clampCell(toCell(z1));
      for (let j = j0; j <= j1; j++) {
        for (let i = i0; i <= i1; i++) blocked[j * N + i] = 1;
      }
    };

    const skip = new Set();
    [
      carRoot,
      carContactShadow,
      boatRoot,
      soccerBallMesh,
      waypointGroup,
      oceanMesh,
      skyDome,
      starField,
      moonMesh,
      cloudRing,
      sunMotes,
      groundMesh,
      upperCliff,
      lowerCliff,
      sandRim,
      coastalSailboat,
    ].forEach((root) => {
      if (root) root.traverse((n) => skip.add(n));
    });

    scene.updateMatrixWorld(true);
    const MARGIN = 0.3;
    const wBox = new THREE.Box3();
    const lBox = new THREE.Box3();
    const inv = new THREE.Matrix4();
    const ray = new THREE.Ray();
    const instM = new THREE.Matrix4();
    const scl = new THREE.Vector3();

    const aoBox = new THREE.Box3();
    const stamp = (geo, worldMatrix) => {
      if (!geo.boundingBox) geo.computeBoundingBox();
      wBox.copy(geo.boundingBox).applyMatrix4(worldMatrix);
      if (wBox.isEmpty() || wBox.max.y < 0.004 || wBox.min.y > 0.9) return;
      const w = wBox.max.x - wBox.min.x;
      const d = wBox.max.z - wBox.min.z;
      if (w > 80 || d > 80) return;
      // Anything standing on the ground (not flat paving) pools a soft contact shadow around its base
      const tall = groundAo && wBox.max.y > 0.5 && wBox.min.y < 0.6;
      if (w * d < 9) {
        markRect(wBox.min.x - MARGIN, wBox.min.z - MARGIN, wBox.max.x + MARGIN, wBox.max.z + MARGIN);
        if (tall) groundAo.stampBox(wBox.min.x, wBox.min.z, wBox.max.x, wBox.max.z);
        return;
      }
      inv.copy(worldMatrix).invert();
      if (tall) {
        aoBox.copy(geo.boundingBox);
        groundAo.stampWhere(wBox.min.x, wBox.min.z, wBox.max.x, wBox.max.z, (x, z) => {
          ray.origin.set(x, 30, z);
          ray.direction.set(0, -1, 0);
          ray.applyMatrix4(inv);
          return ray.intersectsBox(aoBox);
        });
      }
      // Big footprints (diagonal roads, courts, terraces): precise vertical ray vs. the oriented local box
      if (wBox.max.x + MARGIN < -HALF || wBox.max.z + MARGIN < -HALF || wBox.min.x - MARGIN > HALF || wBox.min.z - MARGIN > HALF) return;
      scl.setFromMatrixScale(worldMatrix);
      lBox.copy(geo.boundingBox);
      lBox.min.x -= MARGIN / (scl.x || 1);
      lBox.max.x += MARGIN / (scl.x || 1);
      lBox.min.y -= MARGIN / (scl.y || 1);
      lBox.max.y += MARGIN / (scl.y || 1);
      lBox.min.z -= MARGIN / (scl.z || 1);
      lBox.max.z += MARGIN / (scl.z || 1);
      const i0 = clampCell(toCell(wBox.min.x - MARGIN));
      const i1 = clampCell(toCell(wBox.max.x + MARGIN));
      const j0 = clampCell(toCell(wBox.min.z - MARGIN));
      const j1 = clampCell(toCell(wBox.max.z + MARGIN));
      for (let j = j0; j <= j1; j++) {
        for (let i = i0; i <= i1; i++) {
          const k = j * N + i;
          if (blocked[k]) continue;
          ray.origin.set(-HALF + (i + 0.5) * CELL, 30, -HALF + (j + 0.5) * CELL);
          ray.direction.set(0, -1, 0);
          ray.applyMatrix4(inv);
          if (ray.intersectsBox(lBox)) blocked[k] = 1;
        }
      }
    };

    scene.traverseVisible((o) => {
      if (!o.isMesh || !o.geometry || skip.has(o)) return;
      if (o.isInstancedMesh) {
        for (let k = 0; k < o.count; k++) {
          o.getMatrixAt(k, instM);
          instM.premultiply(o.matrixWorld);
          stamp(o.geometry, instM);
        }
        return;
      }
      stamp(o.geometry, o.matrixWorld);
    });

    // Trees, lamps, palms, towers... keep a little clearing around every collider
    for (const c of staticColliders) {
      const r = c.r + 0.35;
      if (c.x + r < -HALF || c.z + r < -HALF || c.x - r > HALF || c.z - r > HALF) continue;
      const i0 = clampCell(toCell(c.x - r));
      const i1 = clampCell(toCell(c.x + r));
      const j0 = clampCell(toCell(c.z - r));
      const j1 = clampCell(toCell(c.z + r));
      for (let j = j0; j <= j1; j++) {
        for (let i = i0; i <= i1; i++) {
          const dx = -HALF + (i + 0.5) * CELL - c.x;
          const dz = -HALF + (j + 0.5) * CELL - c.z;
          if (dx * dx + dz * dz < r * r) blocked[j * N + i] = 1;
        }
      }
    }

    // Stay on the green lawn (the ground texture fades to a sandy shore near the rim & corners)
    return (x, z) => {
      if (Math.abs(x) > 47 || Math.abs(z) > 47 || x * x + z * z > 57 * 57) return false;
      return !blocked[clampCell(toCell(z)) * N + clampCell(toCell(x))];
    };
  }

  function createLifeLayer(isFree, groundAo) {
    const lowGpu = isMobileGpu;

    // ---- 1. Wind for every plant + bump wiggles on the ones the rover can brush past
    const treeWind = { amp: 0.0035, flutter: 0, base: 0 };
    const leafWind = { amp: 0.0035, flutter: 0.012, base: 0 };
    const palmWind = { amp: 0.0042, flutter: 0, base: 0 };
    const bushWind = { amp: 0.05, flutter: 0.01, base: 0 };
    const isleWind = { amp: 0.003, flutter: 0, base: -0.4 };
    const plantCfg = new Map([
      [treeTrunkInst.material, { wind: treeWind, shake: true }],
      [treeConeInst.material, { wind: leafWind, shake: true }],
      [treePuffInst.material, { wind: leafWind, shake: true }],
      [palmTrunkInst.material, { wind: palmWind, shake: true }],
      [palmFrondMat, { wind: { ...palmWind, flutter: 0.02 }, shake: true }],
      [palmNutInst.material, { wind: palmWind, shake: true }],
      [bushPuffInst.material, { wind: bushWind, shake: true }],
      [bushBloomInst.material, { wind: { ...bushWind, flutter: 0.014 }, shake: true }],
      [palmTrunkMat2, { wind: isleWind }],
      [palmLeafMat2, { wind: { ...isleWind, flutter: 0.018 } }],
      [palmNutMat2, { wind: isleWind }],
      [monasPineMat, { wind: { amp: 0.004, flutter: 0.008, base: 1.2 } }],
      [hedgeMat, { wind: { amp: 0.05, flutter: 0.008, base: 0.4 } }],
      [urnLeafMat, { wind: { amp: 0.05, flutter: 0.008, base: 0.8 } }],
    ]);

    const range = (start, n) => Array.from({ length: n }, (_, k) => start + k);
    const shakeTargets = [];
    const trunkShake = addShakeAttribute(treeTrunkInst);
    const coneShake = addShakeAttribute(treeConeInst);
    const puffShake = addShakeAttribute(treePuffInst);
    const coneIdx = treeSpots.map(() => []);
    const puffIdx = treeSpots.map(() => []);
    coneItems.forEach((d, i) => coneIdx[d.tree].push(i));
    puffItems.forEach((d, i) => puffIdx[d.tree].push(i));
    treeSpots.forEach(([x, z, sc], ti) => {
      shakeTargets.push({
        kind: 'tree',
        x,
        z,
        r: 0.65 * sc,
        top: 3.1 * sc,
        amt: 0,
        wasActive: false,
        touching: false,
        attrs: [
          { attr: trunkShake, idx: [ti] },
          { attr: coneShake, idx: coneIdx[ti] },
          { attr: puffShake, idx: puffIdx[ti] },
        ],
      });
    });
    // Palms: 5 trunk segments, 3 coconuts & 12 fronds each (palmSpots order); islet palms are out of reach
    const palmTrunkShake = addShakeAttribute(palmTrunkInst);
    const palmNutShake = addShakeAttribute(palmNutInst);
    const palmFrondShake = addShakeAttribute(palmFrondInst);
    palmSpots.forEach(([x, z, sc, , onIsland], pi) => {
      if (!onIsland) return;
      shakeTargets.push({
        kind: 'palm',
        x,
        z,
        r: 0.55 * sc,
        top: 4.0 * sc,
        amt: 0,
        wasActive: false,
        touching: false,
        attrs: [
          { attr: palmTrunkShake, idx: range(pi * 5, 5) },
          { attr: palmNutShake, idx: range(pi * 3, 3) },
          { attr: palmFrondShake, idx: range(pi * 12, 12) },
        ],
      });
    });
    // Flower bushes: 3 puffs + 4 blooms each (the rover can drive right through them)
    const bushPuffShake = addShakeAttribute(bushPuffInst);
    const bushBloomShake = addShakeAttribute(bushBloomInst);
    bushCoords.forEach(([x, z, sc], bi) => {
      shakeTargets.push({
        kind: 'bush',
        x,
        z,
        r: 0.5 * sc,
        top: 0.85 * sc,
        amt: 0,
        wasActive: false,
        touching: false,
        attrs: [
          { attr: bushPuffShake, idx: range(bi * 3, 3) },
          { attr: bushBloomShake, idx: range(bi * 4, 4) },
        ],
      });
    });
    const shake = createShakeSystem(shakeTargets);

    // ---- 2. Meadow grass tufts & wildflower patches on the open lawn
    const meadow = createMeadow({
      scene,
      isFree,
      grassCount: lowGpu ? 1200 : 2600,
      flowerCount: lowGpu ? 240 : 480,
    });
    if (currentQuality === 'low') meadow.setDensity(lowGpu ? 0.5 : 0.65);

    // ---- 3. Butterflies around flowers & bushes by day, fireflies around trees at night
    const bushSpots = bushCoords.map(([x, z]) => [x, z]);
    const butterflies = createButterflies({
      scene,
      homes: [...meadow.clusters, ...bushSpots],
      count: lowGpu ? 10 : 16,
    });
    const fireflies = createFireflies({
      scene,
      spots: [...treeSpots.map(([x, z]) => [x, z]), ...meadow.clusters, ...bushSpots],
      count: lowGpu ? 70 : 140,
    });

    // ---- 4. Villagers living their little lives around every zone
    scene.updateMatrixWorld(true);
    const museumSpot = museumGroup.localToWorld(new THREE.Vector3(-3.2, 0, 1.6));
    const benchSpot = bench.localToWorld(new THREE.Vector3(0, 0, 0.04));
    const SKIN = ['#8d5524', '#c68642', '#e0ac69', '#d1a374', '#a0522d'];
    const villagerDefs = [
      // Plaza stroller looping around the IRHAM monument square
      {
        kind: 'walk',
        path: [[-6.2, 1.4, 1.5], [4.9, 1.4], [5.2, 9.6, 2.5], [-6.0, 9.8]],
        shirt: '#f97316',
        pants: '#1e3a8a',
        skin: SKIN[1],
        hair: '#1f1a17',
        speed: 1.05,
      },
      // Selfie in front of the giant letters (pink hijab)
      { kind: 'selfie', x: 2.3, z: -0.85, yaw: 0.05, shirt: '#fde68a', sleeves: '#fde68a', pants: '#7c3aed', skin: SKIN[2], hair: '#ec4899' },
      // Gallery visitors
      {
        kind: 'walk',
        path: [[-9.5, -26.4, 3], [10.5, -26.4, 3], [10.5, -34.6, 2], [-9.5, -34.6, 2]],
        shirt: '#0ea5e9',
        pants: '#334155',
        skin: SKIN[2],
        hair: '#3b2f2f',
        speed: 0.9,
      },
      { kind: 'watch', x: 11.2, z: -17.6, yaw: 2.02, shirt: '#a855f7', pants: '#1f2937', skin: SKIN[0], hair: '#111827' },
      // Museum guest admiring the hero frames
      {
        kind: 'watch',
        x: museumSpot.x,
        y: 0.22,
        z: museumSpot.z,
        yaw: museumRotY + Math.PI,
        shirt: '#10b981',
        pants: '#78350f',
        skin: SKIN[1],
        hair: '#4b3621',
      },
      // SMK student in uniform strolling through the Skills Park
      {
        kind: 'walk',
        path: [[36.4, -3.2, 2], [41.6, -3.2], [41.6, 7.4, 2.5], [36.4, 7.4]],
        shirt: '#f8fafc',
        sleeves: '#f8fafc',
        pants: '#6b7280',
        skin: SKIN[3],
        hair: '#1c1917',
        speed: 1.15,
      },
      // Boulevard jogger
      {
        kind: 'walk',
        path: [
          [5.0, 12.6],
          [5.0, 16.8],
          [4.3, 18.0],
          [5.0, 19.2],
          [5.0, 27.4, 1.5],
          [-4.8, 27.4],
          [-4.8, 19.2],
          [-4.1, 18.0],
          [-4.8, 16.8],
          [-4.8, 12.6, 1.5],
        ],
        shirt: '#facc15',
        pants: '#1e40af',
        skin: SKIN[2],
        hair: '#2d2a26',
        speed: 1.6,
      },
      // Grandpa resting on the postbox bench
      { kind: 'sit', x: benchSpot.x, y: 0.58, z: benchSpot.z, yaw: -0.45, shirt: '#ef4444', pants: '#374151', skin: SKIN[0], hair: '#d4d4d8' },
      // Fisherman in a caping hat at the end of the pier
      { kind: 'fish', x: 62.15, y: 0.05, z: 21.7, yaw: Math.PI / 2, shirt: '#2563eb', pants: '#57534e', skin: SKIN[4], hair: '#1c1917', hat: '#e8c27a' },
    ];
    const villagers = createVillagers({ scene, defs: villagerDefs });

    // ---- 5. Cozy smoke from the villa chimney
    const smokeAt = studioGroup.localToWorld(new THREE.Vector3(2.3, 5.12, -1.3));
    const smoke = createChimneySmoke({ scene, x: smokeAt.x, y: smokeAt.y, z: smokeAt.z, count: lowGpu ? 7 : 10 });

    // ---- 6. Stylized shading (soft sky rim + contact occlusion) on every remaining lit model
    const flatMats = new Set([
      groundMat,
      sharedRoadMat,
      courtMat,
      upperCliff.material,
      lowerCliff.material,
      sandRim.material,
      isletGrassMat,
      isletSandMat,
      islandGrassMat,
      islandSandMat,
      islandBeachShelfMat,
    ]);
    const vehicleMats = new Set();
    [carRoot, boatRoot, coastalSailboat].forEach((root) =>
      root.traverse((o) => {
        if (!o.material) return;
        (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => vehicleMats.add(m));
      }),
    );
    scene.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        if (!m || flatMats.has(m) || m.transparent || m.userData.life) continue;
        enlivenMaterial(m, { ...(plantCfg.get(m) || {}), ao: !vehicleMats.has(m) });
      }
    });

    // ---- 7. Contact shadows: soft pools under tree canopies & palm bases (buildings, rocks, lamps,
    // benches... were stamped by the meadow mask), baked into one small texture
    treeSpots.forEach(([x, z, sc]) => groundAo.stampDisk(x, z, 1.35 * sc, 0.55));
    palmSpots.forEach(([x, z, sc]) => groundAo.stampDisk(x, z, 0.6 * sc, 0.7));
    // ...plus the warm light pools under every streetlamp head & the villa porch lantern
    lampCoords.forEach(([x, z]) => groundAo.stampLight(x + 0.45, z, 4.6, 1));
    const porchAt = porchLamp.getWorldPosition(new THREE.Vector3());
    groundAo.stampLight(porchAt.x, porchAt.z, 3.2, 0.75);
    groundAo.bake(1.1);

    // Lawn, roads, courts & cliffs keep their flat look but catch cloud & contact shadows too
    enlivenGround(groundMat, { variation: true });
    flatMats.forEach((m) => enlivenGround(m, { paving: m === courtMat }));
    // ...and so does the sea
    oceanMat.uniforms.uCloudTex.value = LIFE.noise.value;
    oceanMat.uniforms.uCloudAmt = LIFE.cloud;

    return {
      meadow,
      butterflies,
      fireflies,
      villagers,
      smoke,
      shake,
      ctx: { carActive: false, carX: 0, carZ: 0, carSpeed: 0, carAirborne: false, reducedMotion: false, waterY: -0.66 },
    };
  }

  // Butterflies, fireflies & chimney smoke follow both the season and the time of day
  function refreshLifeAmbience() {
    if (!life) return;
    const night = currentTime === 'night';
    // Reduced-motion visitors get a calm scene: no fluttering butterflies or blinking fireflies
    const ambient = reducedMotion ? 0 : 1;
    const flyShare = ambient * ({ spring: 1, summer: 0.85, autumn: 0.45, winter: 0 }[currentSeason] ?? 0.85);
    life.butterflies.setAmount(night ? 0 : currentTime === 'sunset' ? flyShare * 0.6 : flyShare);
    const glowShare = ambient * (currentSeason === 'winter' ? 0 : currentSeason === 'autumn' ? 0.6 : 1);
    life.fireflies.setAmount(night ? glowShare : currentTime === 'sunset' ? glowShare * 0.2 : 0);
    life.smoke.setNight(night);
  }

  function spawnLeafBurst(t, spd) {
    const p = SEASON_PRESETS[currentSeason];
    const cols =
      t.kind === 'bush'
        ? [...p.bloomColors, ...p.bushColors]
        : t.kind === 'palm'
          ? [p.palmFrond, p.palmFrond, '#a3e635']
          : [...p.treeMain, ...p.treeHi];
    const n = Math.min(9, 3 + Math.round(spd * 0.45));
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2;
      const out = 0.5 + Math.random() * 1.3;
      spawnParticle(
        t.x + Math.cos(a) * t.r * 1.4,
        t.top * (0.55 + Math.random() * 0.4),
        t.z + Math.sin(a) * t.r * 1.4,
        Math.cos(a) * out,
        0.6 + Math.random() * 1.1,
        Math.sin(a) * out,
        cols[Math.floor(Math.random() * cols.length)],
        t.kind === 'bush' ? 0.26 : 0.32,
        1.0 + Math.random() * 0.5,
      );
    }
  }

  function updateLife(dt, now, fol) {
    if (!life) return;
    LIFE.time.value = now;
    LIFE.wind.value = reducedMotion ? 0 : 1;
    const onWheels = vehicleMode === 'car';
    LIFE.push.value.set(onWheels ? car.x : 9999, onWheels ? car.y : 99, onWheels ? car.z : 9999);

    const ctx = life.ctx;
    ctx.carActive = onWheels;
    ctx.carX = car.x;
    ctx.carZ = car.z;
    ctx.carSpeed = car.speed;
    ctx.carAirborne = car.airborne;
    ctx.reducedMotion = reducedMotion;
    life.villagers.update(dt, now, ctx);
    life.fireflies.update(dt);

    if (!reducedMotion) {
      life.butterflies.update(dt, now, ctx);
      life.smoke.update(dt, now);

      // Brushing past (or bumping into) trees, palms & bushes makes them wiggle and shed a few leaves
      if (onWheels && car.y < 1.4) {
        const spd = Math.abs(car.speed);
        for (const t of life.shake.targets) {
          const dx = car.x - t.x;
          const dz = car.z - t.z;
          const reach = 1.16 + t.r + 0.2;
          if (dx * dx + dz * dz < reach * reach) {
            if (!t.touching && spd > 0.6) {
              life.shake.poke(t, Math.min(1, 0.4 + spd * 0.08));
              spawnLeafBurst(t, spd);
            } else if (spd > 0.6) {
              life.shake.poke(t, dt * Math.min(spd, 10) * 0.12);
            }
            t.touching = true;
          } else {
            t.touching = false;
          }
        }
      }
      life.shake.update(dt);
    }

    updateLetterWave(dt, fol);
  }

  // ---- IRHAM letters: a playful hop-wave every few seconds (and whenever the horn honks nearby)
  let letterWaveT = -1;
  let letterWaveTimer = 6;
  const letterTmp = new THREE.Vector3();
  function triggerLetterWave() {
    if (reducedMotion || letterWaveT >= 0) return;
    letterWaveT = 0;
    builtLetters.forEach((m) => {
      m.userData.landed = false;
    });
  }

  function updateLetterWave(dt, fol) {
    letterWaveTimer -= dt;
    if (letterWaveTimer <= 0) {
      letterWaveTimer = 10 + Math.random() * 6;
      if (Math.hypot(fol.x, fol.z + 3) < 48) triggerLetterWave();
    }
    if (letterWaveT < 0) return;
    letterWaveT += dt;
    let running = false;
    for (let i = 0; i < builtLetters.length; i++) {
      const m = builtLetters[i];
      const t = letterWaveT - i * 0.12;
      let y = 0;
      let sx = 1;
      let sy = 1;
      let rz = 0;
      if (t < 0) {
        running = true;
      } else if (t < 0.8) {
        running = true;
        if (t < 0.1) {
          // Anticipation squash
          const k = Math.sin((t / 0.1) * Math.PI * 0.5);
          sy = 1 - 0.14 * k;
          sx = 1 + 0.07 * k;
        } else if (t < 0.6) {
          // Airborne stretch + tiny wobble
          const k = (t - 0.1) / 0.5;
          const s = Math.sin(k * Math.PI);
          y = s * 0.62;
          sy = 1 + 0.1 * s;
          sx = 1 - 0.05 * s;
          rz = Math.sin(k * Math.PI * 2) * 0.07 * (i % 2 ? 1 : -1);
        } else {
          // Landing squash + a puff of dust
          if (!m.userData.landed) {
            m.userData.landed = true;
            m.getWorldPosition(letterTmp);
            for (let k = 0; k < 3; k++) {
              const a = Math.random() * Math.PI * 2;
              spawnParticle(
                letterTmp.x + Math.cos(a) * 0.5,
                letterTmp.y + 0.05,
                letterTmp.z + 0.45 + Math.sin(a) * 0.25,
                Math.cos(a) * 1.4,
                0.9,
                Math.abs(Math.sin(a)) * 0.8,
                '#f5e6d3',
                0.3,
                0.45,
              );
            }
          }
          const k = (t - 0.6) / 0.2;
          const s = Math.sin(k * Math.PI);
          sy = 1 - 0.12 * s;
          sx = 1 + 0.06 * s;
        }
      }
      m.position.y = 0.06 + y;
      m.scale.set(sx, sy, sx);
      m.rotation.z = rz;
    }
    // Refresh hopping-letter shadows every other frame (or once more when the wave settles)
    if (renderer.shadowMap.enabled && (frames % 2 === 0 || !running)) renderer.shadowMap.needsUpdate = true;
    if (!running) letterWaveT = -1;
  }

  function setQuality(mode = 'auto') {
    const next = mode === 'low' || mode === 'high' ? mode : isMobileGpu ? 'low' : 'high';
    currentQuality = next;
    const isLow = next === 'low';
    renderer.shadowMap.enabled = !isLow || !isMobileGpu;
    adaptiveDprCap = isLow ? (isMobileGpu ? 0.9 : 1.0) : isMobileGpu ? 1.15 : 1.35;
    renderer.setPixelRatio(getDpr());
    useEnvMap = !isLow && Boolean(envRT);
    scene.environment = useEnvMap ? envRT.texture : null;
    if (isLow && !envRT) {
      scene.environment = null;
    } else if (!isLow && !envRT) {
      const pmrem = new THREE.PMREMGenerator(renderer);
      envRT = pmrem.fromScene(new RoomEnvironment(), 0.05);
      scene.environment = envRT.texture;
      useEnvMap = true;
      pmrem.dispose();
    }
    if (life) life.meadow.setDensity(isLow ? (isMobileGpu ? 0.5 : 0.65) : 1);
    setTimeOfDay(currentTime);
    renderer.shadowMap.needsUpdate = true;
    if (paused) renderer.render(scene, camera);
  }

  // Meadow mask must be measured from the individual meshes (before they are merged into batches)
  const groundAo = createGroundAo();
  const meadowFree = buildMeadowMask(groundAo);
  optimizeStaticWorld();
  life = createLifeLayer(meadowFree, groundAo);

  // Initialize default golden-hour lighting cleanly (after all state & scene objects are ready)
  setTimeOfDay('sunset');

  rafId = requestAnimationFrame(tick);

  return {
    scene,
    camera,
    renderer,
    setControl,
    setJoystick,
    setDriveMode,
    getDriveMode,
    setQuality,
    getQuality: () => currentQuality,
    isMobileGpu,
    setSeason,
    getSeason: () => currentSeason,
    setTimeOfDay,
    getTimeOfDay: () => currentTime,
    setCarSkin,
    getCarSkin: () => currentCarSkin,
    setRgbMode,
    getRgbMode: () => currentRgbMode,
    setPhotoMode,
    getPhotoMode: () => photoMode,
    captureScreenshot,
    getCollectedStars,
    boardBoat,
    leaveBoat,
    toggleBoat,
    launchRocket,
    landOnEarth,
    toggleSpace,
    enterSpaceInstant,
    flyToSpaceLandmark,
    fireSpaceLaser,
    triggerSolarSlingshot,
    setOrbitSpeed,
    getOrbitSpeed,
    cycleOrbitSpeed,
    getSpaceLandmarks: () => (spaceRealm ? spaceRealm.spaceLandmarks : []),
    getSpacePhase: () => spacePhase,
    getVehicle: () => (spacePhase === 'space' ? 'space' : vehicleMode),
    getIslandsVisited: () => islandsVisited,
    clearControls,
    setPaused,
    resetWorld,
    resetCamera,
    honkHorn,
    warpToZone,
    warpToProject,
    warpToMeme,
    triggerActivePad,
    dispose() {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onWindowPointerMove);
      window.removeEventListener('pointerup', handlePointerRelease);
      window.removeEventListener('pointercancel', handlePointerRelease);
      if (envRT) envRT.dispose();
      renderer.dispose();
    },
  };
}
