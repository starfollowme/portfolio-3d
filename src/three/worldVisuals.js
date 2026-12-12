// Ultra-Optimized 60 FPS Procedural Shaders, 4-Season Engine, Day/Sunset/Night Sky,
// Baked Water Caustics, GPU Falling Weather Particles & InstancedMesh Scenery.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { canvasTex, rng } from './kit.js';

// =========================================================================
// 0. 4-SEASON & 3-TIME-OF-DAY VISUAL PRESETS
// =========================================================================
export const SEASON_PRESETS = {
  summer: {
    id: 'summer',
    label: { id: '☀ Panas', en: '☀ Summer' },
    groundStops: ['#96c46e', '#7fb45f', '#73a858', '#d8be8a', '#e8cfa0'],
    patchHi: 'rgba(184, 220, 118, 0.24)',
    patchLo: 'rgba(84, 138, 68, 0.20)',
    bladeHi: 'rgba(202, 234, 138, 0.22)',
    bladeLo: 'rgba(66, 114, 54, 0.18)',
    shoreHex: '#e7cc9d',
    upperCliff: '#d89b6a',
    lowerCliff: '#b56c44',
    sandRim: '#edd4a7',
    treeMain: ['#4d9654', '#6cb057', '#3b7b56', '#e08b3e'],
    treeHi: ['#65b265', '#86c664', '#4f966a', '#f0a756'],
    bushColors: ['#5fa052', '#72b45c', '#4c8b4f'],
    bloomColors: ['#fb7185', '#fbbf24', '#f8fafc', '#c084fc'],
    palmFrond: '#4d9b52',
    isletGrass: '#7eb560',
    oceanShallow: '#2dd4bf',
    oceanMid: '#0ea5e9',
    oceanDeep: '#035c91',
    weatherMode: 0, // Golden floating motes
    weatherColorA: '#fef3c7',
    weatherColorB: '#fde68a',
  },
  spring: {
    id: 'spring',
    label: { id: '🌸 Semi (Sakura)', en: '🌸 Spring' },
    groundStops: ['#a4d47c', '#88c26b', '#76b45e', '#dfcaa0', '#eedcb8'],
    patchHi: 'rgba(249, 168, 212, 0.19)',
    patchLo: 'rgba(104, 178, 92, 0.2)',
    bladeHi: 'rgba(251, 207, 232, 0.34)',
    bladeLo: 'rgba(72, 138, 66, 0.18)',
    shoreHex: '#efe0be',
    upperCliff: '#d9a47e',
    lowerCliff: '#b57b5b',
    sandRim: '#f3e5c7',
    treeMain: ['#f472b6', '#f9a8d4', '#ec4899', '#65b86e'],
    treeHi: ['#fbcfe8', '#fce7f3', '#f472b6', '#86efac'],
    bushColors: ['#68b86a', '#f9a8d4', '#5ca864'],
    bloomColors: ['#f472b6', '#fbcfe8', '#ffffff', '#e879f9'],
    palmFrond: '#5cb865',
    isletGrass: '#88c973',
    oceanShallow: '#34d399',
    oceanMid: '#38bdf8',
    oceanDeep: '#0284c7',
    weatherMode: 1, // Falling pink sakura petals!
    weatherColorA: '#fbcfe8',
    weatherColorB: '#f472b6',
  },
  autumn: {
    id: 'autumn',
    label: { id: '🍂 Gugur', en: '🍂 Autumn' },
    groundStops: ['#c9a45c', '#b68e4c', '#a27942', '#d7b57d', '#e5c694'],
    patchHi: 'rgba(245, 158, 11, 0.24)',
    patchLo: 'rgba(154, 78, 34, 0.2)',
    bladeHi: 'rgba(251, 191, 36, 0.28)',
    bladeLo: 'rgba(146, 64, 14, 0.22)',
    shoreHex: '#e2c28d',
    upperCliff: '#c47b47',
    lowerCliff: '#98532c',
    sandRim: '#e3c496',
    treeMain: ['#ea580c', '#dc2626', '#d97706', '#b45309'],
    treeHi: ['#fb923c', '#f87171', '#fbbf24', '#f59e0b'],
    bushColors: ['#b45309', '#c2410c', '#a16207'],
    bloomColors: ['#fbbf24', '#fb923c', '#ef4444', '#fef08a'],
    palmFrond: '#a18a32',
    isletGrass: '#b8924d',
    oceanShallow: '#14b8a6',
    oceanMid: '#0284c7',
    oceanDeep: '#0c4a6e',
    weatherMode: 2, // Fluttering golden/crimson autumn leaves!
    weatherColorA: '#fb923c',
    weatherColorB: '#ef4444',
  },
  winter: {
    id: 'winter',
    label: { id: '❄ Salju', en: '❄ Winter' },
    groundStops: ['#f4f9ff', '#e4effa', '#d7e7f6', '#c6ddf2', '#d9ecfc'],
    patchHi: 'rgba(255, 255, 255, 0.45)',
    patchLo: 'rgba(147, 197, 253, 0.24)',
    bladeHi: 'rgba(255, 255, 255, 0.48)',
    bladeLo: 'rgba(186, 230, 253, 0.3)',
    shoreHex: '#cfe4f7',
    upperCliff: '#9cb8d1',
    lowerCliff: '#6b86a1',
    sandRim: '#dcebf7',
    treeMain: ['#e2effb', '#336b6e', '#cbdceb', '#477d7f'],
    treeHi: ['#ffffff', '#e0f2fe', '#f8fafc', '#bae6fd'],
    bushColors: ['#dceaf7', '#53868b', '#eef6fd'],
    bloomColors: ['#e0f2fe', '#7dd3fc', '#ffffff', '#c7d2fe'],
    palmFrond: '#7aa9b0',
    isletGrass: '#e6f1fc',
    oceanShallow: '#7dd3fc',
    oceanMid: '#0369a1',
    oceanDeep: '#082f49',
    weatherMode: 3, // Gentle falling 3D snowflakes!
    weatherColorA: '#ffffff',
    weatherColorB: '#bae6fd',
  },
};

export const TIME_PRESETS = {
  day: {
    id: 'day',
    label: { id: '☀ Siang', en: '☀ Day' },
    skyTop: '#2563eb',
    skyMid: '#60a5fa',
    skyHorizon: '#cfe9ff',
    fog: '#cfe9ff',
    hemiSky: '#f0f9ff',
    hemiGround: '#7ca36b',
    hemiInt: 1.24,
    sunColor: '#fffbeb',
    sunInt: 2.38,
    rimColor: '#bae6fd',
    rimInt: 0.55,
    skyTint: '#e0f2fe',
    exposure: 1.08,
    starOpacity: 0.0,
    isNight: false,
    oceanMul: 1.04,
  },
  sunset: {
    id: 'sunset',
    label: { id: '🌅 Senja', en: '🌅 Sunset' },
    skyTop: '#3b82f6',
    skyMid: '#93c5fd',
    skyHorizon: '#f4c49c',
    fog: '#f4c49c',
    hemiSky: '#e0f2fe',
    hemiGround: '#946b46',
    hemiInt: 1.08,
    sunColor: '#fff4dc',
    sunInt: 2.28,
    rimColor: '#7dd3fc',
    rimInt: 0.56,
    skyTint: '#fde6c4',
    exposure: 1.06,
    starOpacity: 0.12,
    isNight: false,
    oceanMul: 1.0,
  },
  night: {
    id: 'night',
    label: { id: '🌙 Malam Neon', en: '🌙 Cyber Night' },
    skyTop: '#030712',
    skyMid: '#0f172a',
    skyHorizon: '#1e1b4b',
    fog: '#17193a',
    hemiSky: '#6366f1',
    hemiGround: '#1e1b4b',
    hemiInt: 0.72,
    sunColor: '#a5b4fc',
    sunInt: 0.92,
    rimColor: '#38bdf8',
    rimInt: 0.85,
    skyTint: '#312e81',
    exposure: 1.12,
    starOpacity: 1.0,
    isNight: true,
    oceanMul: 0.44,
  },
};

// =========================================================================
// 1. PROCEDURAL TERRAIN, ROAD, MARBLE & BUILDING TEXTURES (LAZY-CACHED)
// =========================================================================
const groundTextureCache = new Map();

export function getSeasonGroundTexture(seasonKey = 'summer') {
  const key = seasonKey in SEASON_PRESETS ? seasonKey : 'summer';
  if (groundTextureCache.has(key)) return groundTextureCache.get(key);
  const p = SEASON_PRESETS[key];

  const tex = canvasTex(
    1024,
    1024,
    (ctx, w, h) => {
      const baseGrad = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.08, w * 0.5, h * 0.5, w * 0.65);
      baseGrad.addColorStop(0, p.groundStops[0]);
      baseGrad.addColorStop(0.55, p.groundStops[1]);
      baseGrad.addColorStop(0.84, p.groundStops[2]);
      baseGrad.addColorStop(0.92, p.groundStops[3]);
      baseGrad.addColorStop(1, p.groundStops[4]);
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, 0, w, h);

      const rand = rng(108);
      for (let i = 0; i < 200; i++) {
        const x = 65 + rand() * (w - 130);
        const y = 65 + rand() * (h - 130);
        const r = 18 + rand() * 58;
        const g = ctx.createRadialGradient(x, y, 2, x, y, r);
        const col = rand() > 0.48 ? p.patchHi : p.patchLo;
        g.addColorStop(0, col);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = 0; i < 4000; i++) {
        const x = 52 + rand() * (w - 104);
        const y = 52 + rand() * (h - 104);
        const len = 3 + rand() * 6;
        ctx.strokeStyle = rand() > 0.5 ? p.bladeHi : p.bladeLo;
        ctx.lineWidth = key === 'winter' ? 1.5 : 1.1;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (rand() - 0.5) * 3, y - len);
        ctx.stroke();
      }

      ctx.strokeStyle = p.shoreHex;
      ctx.lineWidth = 42;
      ctx.strokeRect(21, 21, w - 42, h - 42);

      for (let i = 0; i < 1000; i++) {
        const edge = Math.floor(rand() * 4);
        let x;
        let y;
        if (edge === 0) {
          x = rand() * w;
          y = rand() * 62;
        } else if (edge === 1) {
          x = rand() * w;
          y = h - rand() * 62;
        } else if (edge === 2) {
          x = rand() * 62;
          y = rand() * h;
        } else {
          x = w - rand() * 62;
          y = rand() * h;
        }
        ctx.fillStyle = rand() > 0.5 ? 'rgba(255, 250, 240, 0.34)' : 'rgba(150, 125, 95, 0.22)';
        ctx.beginPath();
        ctx.arc(x, y, 1 + rand() * 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    { aniso: 4 },
  );

  groundTextureCache.set(key, tex);
  return tex;
}

export function createLushIslandGroundTexture() {
  return getSeasonGroundTexture('summer');
}

export function createCobbleRoadTexture() {
  return canvasTex(
    256,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#efe1cb';
      ctx.fillRect(0, 0, w, h);

      const rand = rng(77);
      const rows = 20;
      const cols = 6;
      const cw = (w - 32) / cols;
      const ch = h / rows;
      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * (cw * 0.45);
        for (let c = -1; c <= cols; c++) {
          const x = 16 + c * cw + offset;
          const y = r * ch;
          const shade = 232 + Math.floor(rand() * 18);
          ctx.fillStyle = `rgb(${shade}, ${shade - 14}, ${shade - 34})`;
          ctx.fillRect(x + 1, y + 1, cw - 2, ch - 2);
        }
      }

      ctx.fillStyle = '#c87246';
      ctx.fillRect(0, 0, 15, h);
      ctx.fillRect(w - 15, 0, 15, h);
      ctx.fillStyle = '#f7e9d4';
      ctx.fillRect(14, 0, 3, h);
      ctx.fillRect(w - 17, 0, 3, h);

      ctx.fillStyle = 'rgba(110, 48, 22, 0.35)';
      for (let y = 0; y < h; y += 32) {
        ctx.fillRect(0, y, 15, 2);
        ctx.fillRect(w - 15, y, 15, 2);
      }

      ctx.fillStyle = 'rgba(255, 252, 245, 0.92)';
      for (let y = 18; y < h - 18; y += 58) {
        ctx.beginPath();
        ctx.roundRect(w / 2 - 4, y, 8, 29, 3);
        ctx.fill();
      }
    },
    { aniso: 4 },
  );
}

export function createCourtStoneTexture() {
  return canvasTex(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#eee0ca';
      ctx.fillRect(0, 0, w, h);
      const rand = rng(91);
      const step = 32;
      for (let y = 0; y < h; y += step) {
        for (let x = 0; x < w; x += step) {
          const v = 234 + Math.floor(rand() * 16);
          ctx.fillStyle = `rgb(${v}, ${v - 13}, ${v - 30})`;
          ctx.fillRect(x + 1, y + 1, step - 2, step - 2);
        }
      }
      ctx.strokeStyle = '#cf7a4c';
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, w - 8, h - 8);
    },
    { aniso: 4 },
  );
}

export function createMarbleTileTexture() {
  return canvasTex(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#fbf6ee';
      ctx.fillRect(0, 0, w, h);
      const rand = rng(202);
      const step = 32;
      for (let y = 0; y < h; y += step) {
        for (let x = 0; x < w; x += step) {
          const isAlt = (x / step + y / step) % 2 === 0;
          ctx.fillStyle = isAlt ? '#fdf9f2' : '#f4ebdc';
          ctx.fillRect(x + 1, y + 1, step - 1, step - 1);
          ctx.strokeStyle = 'rgba(198, 168, 126, 0.2)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x + rand() * step, y + rand() * step);
          ctx.quadraticCurveTo(x + step * 0.5, y + rand() * step, x + rand() * step, y + step);
          ctx.stroke();
        }
      }
      ctx.strokeStyle = '#d4a13e';
      ctx.lineWidth = 6;
      ctx.strokeRect(6, 6, w - 12, h - 12);
    },
    { repeat: [2, 1.5], aniso: 4 },
  );
}

export function createRoofShingleTexture(baseHex = '#c85a32', darkHex = '#9c3e1e') {
  return canvasTex(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, w, h);
      const rows = 8;
      const cols = 8;
      const cw = w / cols;
      const ch = h / rows;
      for (let r = 0; r < rows; r++) {
        const y = r * ch;
        ctx.fillStyle = darkHex;
        ctx.fillRect(0, y + ch - 4, w, 4);
        for (let c = 0; c < cols; c++) {
          const x = c * cw + (r % 2 ? cw * 0.5 : 0);
          ctx.fillStyle = 'rgba(255, 232, 205, 0.16)';
          ctx.beginPath();
          ctx.arc(x, y + ch * 0.6, cw * 0.42, 0, Math.PI, true);
          ctx.fill();
          ctx.strokeStyle = 'rgba(85, 25, 10, 0.28)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x, y + ch);
          ctx.stroke();
        }
      }
    },
    { repeat: [2, 2], aniso: 4 },
  );
}

export function createCorrugatedShutterTexture() {
  return canvasTex(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#475569';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 16) {
        ctx.fillStyle = '#64748b';
        ctx.fillRect(0, y, w, 5);
        ctx.fillStyle = '#334155';
        ctx.fillRect(0, y + 11, w, 5);
      }
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(w * 0.42, h * 0.78, w * 0.16, 12);
    },
    { aniso: 4 },
  );
}

export function createStripedAwningTexture(colA = '#7c3aed', colB = '#fffaf4') {
  return canvasTex(
    256,
    128,
    (ctx, w, h) => {
      const stripes = 8;
      const sw = w / stripes;
      for (let i = 0; i < stripes; i++) {
        ctx.fillStyle = i % 2 === 0 ? colA : colB;
        ctx.fillRect(i * sw, 0, sw, h);
      }
      ctx.fillStyle = 'rgba(0,0,0,0.14)';
      ctx.fillRect(0, h - 14, w, 14);
    },
    { aniso: 4 },
  );
}

export function createUmbrellaTexture(colA = '#ef4444', colB = '#fffaf4') {
  return canvasTex(
    256,
    64,
    (ctx, w, h) => {
      const panels = 12;
      const pw = w / panels;
      for (let i = 0; i < panels; i++) {
        ctx.fillStyle = i % 2 === 0 ? colA : colB;
        ctx.fillRect(i * pw, 0, pw + 1, h);
      }
      ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
      ctx.fillRect(0, h - 8, w, 8);
    },
    { aniso: 4 },
  );
}

export function createWoodPlankTexture(base = '#9a6540', grain = '#7a4a2a') {
  return canvasTex(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 32) {
        ctx.fillStyle = grain;
        ctx.fillRect(0, y, w, 3);
        ctx.fillStyle = 'rgba(255, 240, 220, 0.12)';
        ctx.fillRect(0, y + 4, w, 6);
      }
    },
    { repeat: [2, 2], aniso: 4 },
  );
}

export function createStudioWindowTexture() {
  return canvasTex(
    512,
    256,
    (ctx, w, h) => {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#fef3c7');
      bg.addColorStop(1, '#f59e0b');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const lamp = ctx.createRadialGradient(w * 0.5, 42, 8, w * 0.5, 42, 130);
      lamp.addColorStop(0, 'rgba(255, 255, 240, 0.95)');
      lamp.addColorStop(1, 'rgba(255, 240, 180, 0)');
      ctx.fillStyle = lamp;
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#451a03';
      ctx.fillRect(46, h - 54, w - 92, 54);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(105, h - 134, 128, 72);
      ctx.fillRect(252, h - 134, 128, 72);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(113, h - 126, 112, 56);
      ctx.fillStyle = '#818cf8';
      ctx.fillRect(260, h - 126, 112, 56);
      ctx.fillStyle = '#e0f2fe';
      for (let i = 0; i < 4; i++) {
        ctx.fillRect(122, h - 116 + i * 11, 56 + (i % 2) * 28, 5);
        ctx.fillRect(270, h - 116 + i * 11, 48 + ((i + 1) % 2) * 32, 5);
      }

      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.beginPath();
      ctx.moveTo(30, 0);
      ctx.lineTo(130, 0);
      ctx.lineTo(60, h);
      ctx.lineTo(-40, h);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, w - 10, h - 10);
      ctx.beginPath();
      ctx.moveTo(w * 0.5, 0);
      ctx.lineTo(w * 0.5, h);
      ctx.stroke();
    },
    { aniso: 4 },
  );
}

// =========================================================================
// 2. ULTRA-FAST BAKED VORONOI CAUSTICS OCEAN SHADER (DYNAMIC TIME & SEASON!)
// =========================================================================
function createBakedWaterLookupTexture() {
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  const rand = rng(909);

  const grid = 6;
  const ptsX = new Float32Array(grid * grid);
  const ptsY = new Float32Array(grid * grid);
  for (let gy = 0; gy < grid; gy++) {
    for (let gx = 0; gx < grid; gx++) {
      const idx = gy * grid + gx;
      ptsX[idx] = gx + 0.15 + rand() * 0.7;
      ptsY[idx] = gy + 0.15 + rand() * 0.7;
    }
  }

  const nGrid = 8;
  const nVals = new Float32Array(nGrid * nGrid);
  for (let i = 0; i < nVals.length; i++) nVals[i] = rand();

  const samplePeriodicNoise = (u, v, freq) => {
    const fx = (((u * freq) % freq) + freq) % freq;
    const fy = (((v * freq) % freq) + freq) % freq;
    const x0 = Math.floor(fx);
    const y0 = Math.floor(fy);
    const x1 = (x0 + 1) % freq;
    const y1 = (y0 + 1) % freq;
    const tx = fx - x0;
    const ty = fy - y0;
    const sx = tx * tx * (3 - 2 * tx);
    const sy = ty * ty * (3 - 2 * ty);
    const i00 = nVals[(y0 % nGrid) * nGrid + (x0 % nGrid)];
    const i10 = nVals[(y0 % nGrid) * nGrid + (x1 % nGrid)];
    const i01 = nVals[(y1 % nGrid) * nGrid + (x0 % nGrid)];
    const i11 = nVals[(y1 % nGrid) * nGrid + (x1 % nGrid)];
    return (i00 * (1 - sx) + i10 * sx) * (1 - sy) + (i01 * (1 - sx) + i11 * sx) * sy;
  };

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const py = v * grid;
    const cy = Math.floor(py);
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const px = u * grid;
      const cx = Math.floor(px);

      let d1 = 99;
      let d2 = 99;
      for (let oy = -1; oy <= 1; oy++) {
        const ny = (cy + oy + grid) % grid;
        for (let ox = -1; ox <= 1; ox++) {
          const nx = (cx + ox + grid) % grid;
          const idx = ny * grid + nx;
          let dx = ptsX[idx] - px;
          let dy = ptsY[idx] - py;
          if (dx > grid * 0.5) dx -= grid;
          if (dx < -grid * 0.5) dx += grid;
          if (dy > grid * 0.5) dy -= grid;
          if (dy < -grid * 0.5) dy += grid;
          const dist = Math.hypot(dx, dy);
          if (dist < d1) {
            d2 = d1;
            d1 = dist;
          } else if (dist < d2) {
            d2 = dist;
          }
        }
      }
      const edge = Math.max(0, Math.min(1, 1 - (d2 - d1) / 0.22));
      const caustic = edge * edge;

      const nA = samplePeriodicNoise(u, v, 8);
      const nB = samplePeriodicNoise(u + 0.37, v + 0.19, 16);
      const foam = nA * 0.65 + nB * 0.35;

      const slopeX = Math.sin(u * Math.PI * 4 + v * Math.PI * 2) * 0.5 + Math.cos(u * Math.PI * 6 - v * Math.PI * 4) * 0.35;
      const slopeZ = Math.cos(v * Math.PI * 4 - u * Math.PI * 2) * 0.5 + Math.sin(v * Math.PI * 6 + u * Math.PI * 4) * 0.35;

      const out = (y * size + x) * 4;
      data[out] = Math.round(caustic * 255);
      data[out + 1] = Math.round(foam * 255);
      data[out + 2] = Math.round(Math.max(0, Math.min(1, slopeX * 0.5 + 0.5)) * 255);
      data[out + 3] = Math.round(Math.max(0, Math.min(1, slopeZ * 0.5 + 0.5)) * 255);
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

export function createCrystalOceanMaterial(islandHalf, lowQuality = false) {
  const waterMap = createBakedWaterLookupTexture();
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uIslandHalf: { value: islandHalf },
      uWaterMap: { value: waterMap },
      uSunDir: { value: new THREE.Vector3(24, 34, 18).normalize() },
      uShallow: { value: new THREE.Color('#2dd4bf') },
      uMidWater: { value: new THREE.Color('#0ea5e9') },
      uDeep: { value: new THREE.Color('#035c91') },
      uSkyTint: { value: new THREE.Color('#fde6c4') },
      uHorizon: { value: new THREE.Color('#f4c49c') },
      uBright: { value: 1.0 },
      // Drifting cloud shadows, shared with the island (wired up by the living-world layer)
      uCloudTex: { value: null },
      uCloudAmt: { value: 0 },
      uIslets: {
        value: [
          new THREE.Vector4(68.5, -34.0, 6.2, 0),
          new THREE.Vector4(-66.5, 32.0, 5.5, 0),
          new THREE.Vector4(0, 0, 0, 0),
          new THREE.Vector4(0, 0, 0, 0),
          new THREE.Vector4(0, 0, 0, 0),
          new THREE.Vector4(0, 0, 0, 0),
          new THREE.Vector4(0, 0, 0, 0),
          new THREE.Vector4(0, 0, 0, 0),
        ],
      },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      uniform float uTime;

      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        float p1 = wp.x * 0.16 + wp.z * 0.08 + uTime * 1.45;
        float p2 = -wp.x * 0.11 + wp.z * 0.19 + uTime * 1.15;
        wp.y += sin(p1) * 0.10 + cos(p2) * 0.08;
        float dhdx = cos(p1) * 0.016 + sin(p2) * 0.009;
        float dhdz = cos(p1) * 0.008 - sin(p2) * 0.015;
        vWorldPos = wp.xyz;
        vNormal = normalize(vec3(-dhdx, 1.0, -dhdz));
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      uniform float uTime;
      uniform float uIslandHalf;
      uniform sampler2D uWaterMap;
      uniform vec3 uSunDir;
      uniform vec3 uShallow;
      uniform vec3 uMidWater;
      uniform vec3 uDeep;
      uniform vec3 uSkyTint;
      uniform vec3 uHorizon;
      uniform float uBright;
      uniform vec4 uIslets[8];
      uniform sampler2D uCloudTex;
      uniform float uCloudAmt;

      void main() {
        vec2 p = vWorldPos.xz;

        vec4 s1 = texture2D(uWaterMap, p * 0.042 + vec2(uTime * 0.018, uTime * 0.012));
        ${
          lowQuality
            ? 'vec4 s2 = s1;'
            : 'vec4 s2 = texture2D(uWaterMap, p * 0.064 + vec2(-uTime * 0.015, uTime * 0.021));'
        }
        vec4 sCoast = texture2D(uWaterMap, p * 0.022);

        float coastNoise = (sCoast.g - 0.5) * 2.3;
        vec2 q = abs(p) - vec2(uIslandHalf - 4.2);
        float distShore = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 4.2 + coastNoise;

        float cn = coastNoise * 0.45;
        float dIslets = length(p - uIslets[0].xy) - uIslets[0].z;
        dIslets = min(dIslets, length(p - uIslets[1].xy) - uIslets[1].z);
        dIslets = min(dIslets, length(p - uIslets[2].xy) - uIslets[2].z);
        dIslets = min(dIslets, length(p - uIslets[3].xy) - uIslets[3].z);
        dIslets = min(dIslets, length(p - uIslets[4].xy) - uIslets[4].z);
        dIslets = min(dIslets, length(p - uIslets[5].xy) - uIslets[5].z);
        dIslets = min(dIslets, length(p - uIslets[6].xy) - uIslets[6].z);
        dIslets = min(dIslets, length(p - uIslets[7].xy) - uIslets[7].z);
        float dAnyShore = min(distShore, dIslets + cn);

        float shallowT = 1.0 - smoothstep(-0.5, 11.5, dAnyShore);
        float midT = 1.0 - smoothstep(7.0, 38.0, dAnyShore);
        vec3 col = mix(uDeep, uMidWater, midT);
        col = mix(col, uShallow, shallowT);
        col *= uBright;

        if (dAnyShore < 42.0) {
          float caustics = clamp(s1.r * 0.65 + s2.r * 0.5, 0.0, 1.0);
          float causticFade = (1.0 - smoothstep(4.0, 42.0, dAnyShore)) * (0.35 + shallowT * 0.65);
          col += vec3(0.45, 0.88, 0.92) * caustics * 0.25 * causticFade * (0.55 + uBright * 0.45);
        }

        vec3 camDelta = cameraPosition - vWorldPos;
        float camDist = length(camDelta);
        // Calm the ripples far away so the open sea doesn't shimmer into noisy streaks
        vec2 slope = (s1.ba + s2.ba - 1.0) * 0.22 * (1.0 - 0.6 * smoothstep(30.0, 120.0, camDist));
        vec3 N = normalize(vNormal + vec3(slope.x, 0.0, slope.y));
        vec3 V = camDelta / max(camDist, 0.001);
        vec3 H = normalize(uSunDir + V);

        float nv = 1.0 - max(dot(N, V), 0.0);
        float fresnel = nv * nv * nv;
        col = mix(col, uSkyTint, clamp(fresnel * 0.44, 0.0, 0.46));

        float nh = max(dot(N, H), 0.0);
        float sp2 = nh * nh;
        float sp4 = sp2 * sp2;
        float sp8 = sp4 * sp4;
        float sp16 = sp8 * sp8;
        float spec = sp16 * sp16 * sp16;
        vec3 specCol = mix(vec3(0.68, 0.86, 1.0), vec3(1.0, 0.96, 0.88), clamp(uBright, 0.0, 1.0));
        col += specCol * spec * 0.68 * (1.0 - smoothstep(35.0, 118.0, camDist));

        if (dAnyShore < 6.0 && dAnyShore > -1.1) {
          float waveLap = sin(uTime * 2.1 + sCoast.g * 5.2) * 0.42;
          float foamEdge = 1.0 - smoothstep(0.0, 1.35, abs(dAnyShore - 0.65 - waveLap));
          float foamInner = 1.0 - smoothstep(-0.4, 0.95, dAnyShore);
          float foamOuter = 1.0 - smoothstep(0.0, 0.72, abs(dAnyShore - 2.85 - waveLap * 1.15));
          float foamTex = smoothstep(0.32, 0.72, (s1.g + s2.g) * 0.5);
          float foamMask = clamp(foamInner * 0.78 + foamEdge * (0.45 + 0.55 * foamTex) + foamOuter * foamTex * 0.48, 0.0, 0.92);
          vec3 foamColor = mix(vec3(0.55, 0.72, 0.95), vec3(0.99, 0.98, 0.96), clamp(uBright, 0.35, 1.0));
          col = mix(col, foamColor, foamMask);
        }

        if (uCloudAmt > 0.001) {
          float cloudSh = smoothstep(0.5, 0.76, texture2D(uCloudTex, (p - uTime * vec2(1.1, 0.62)) * 0.0112).r);
          col *= 1.0 - cloudSh * uCloudAmt * 0.55;
        }

        float fogFactor = smoothstep(135.0, 295.0, camDist);
        col = mix(col, uHorizon, fogFactor);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

// =========================================================================
// 3. DYNAMIC SKY DOME (DAY / SUNSET / STARRY NIGHT + MOON) & INSTANCED CLOUDS
// =========================================================================
export function createDynamicSkySystem(scene, sunDir) {
  const skyGeo = new THREE.SphereGeometry(320, 28, 18);
  const skyUniforms = {
    uTopColor: { value: new THREE.Color('#3b82f6') },
    uMidColor: { value: new THREE.Color('#93c5fd') },
    uHorizonColor: { value: new THREE.Color('#f4c49c') },
    uSunDir: { value: sunDir.clone().normalize() },
    uSunStrength: { value: 1.0 },
    uTime: { value: 0 },
    uNightAmt: { value: 0.0 },
  };
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: skyUniforms,
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      varying vec3 vWorldDir;
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunDir;
      uniform float uSunStrength;
      uniform float uTime;
      uniform float uNightAmt;
      void main() {
        vec3 d = normalize(vWorldDir);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.32, h));
        col = mix(col, uTopColor, smoothstep(0.28, 0.85, h));

        // Subtle high-altitude sunlit cirrus wisps by day/sunset
        float cirrus = 0.5 + 0.5 * sin(d.x * 7.5 + d.z * 4.2 + uTime * 0.04) * cos(d.z * 9.0 - d.x * 3.5);
        col += vec3(1.0, 0.96, 0.90) * smoothstep(0.58, 0.95, cirrus) * smoothstep(0.08, 0.45, h) * 0.06 * uSunStrength;

        // Shimmering Cyber-Night Northern Aurora Borealis curtains (zero extra draw calls!)
        if (uNightAmt > 0.05) {
          float band = exp(-pow((h - 0.30) * 5.2, 2.0)) * smoothstep(0.2, -0.55, d.z);
          float curtain = 0.5 + 0.5 * sin(d.x * 11.0 + uTime * 0.55 + sin(d.z * 6.0) * 1.6) * cos(d.x * 19.0 - uTime * 0.38);
          vec3 aurCol = mix(vec3(0.06, 0.92, 0.64), vec3(0.56, 0.28, 0.98), smoothstep(0.18, 0.48, h));
          col += aurCol * band * (0.25 + 0.75 * curtain) * 0.42 * uNightAmt;
        }

        float sunAmt = max(dot(d, uSunDir), 0.0);
        col += vec3(1.0, 0.86, 0.62) * pow(sunAmt, 12.0) * 0.48 * uSunStrength;
        col += vec3(1.0, 0.97, 0.88) * smoothstep(0.9955, 0.9992, sunAmt) * 0.9 * uSunStrength;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyDome);

  // Twinkling Starfield Sphere for Cyber-Night & Dusk (Single GPU Points Draw Call!)
  const starCount = 320;
  const starPos = new Float32Array(starCount * 3);
  const starSeed = new Float32Array(starCount);
  const rand = rng(707);
  for (let i = 0; i < starCount; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(0.16 + rand() * 0.82);
    const r = 275;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    starSeed[i] = rand() * 6.28;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('aSeed', new THREE.BufferAttribute(starSeed, 1));
  const starMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: { value: 0 }, uOpacity: { value: 0.12 } },
    vertexShader: `
      attribute float aSeed;
      uniform float uTime;
      varying float vTwinkle;
      void main() {
        vTwinkle = 0.55 + 0.45 * sin(uTime * 2.4 + aSeed);
        gl_PointSize = 2.5 + vTwinkle * 2.4;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      varying float vTwinkle;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        float a = smoothstep(0.5, 0.08, d) * vTwinkle * uOpacity;
        gl_FragColor = vec4(0.92, 0.96, 1.0, a);
      }
    `,
  });
  const starField = new THREE.Points(starGeo, starMat);
  scene.add(starField);

  // Cratered Pearlescent Full Moon + Soft Atmospheric Moon Halo visible in Cyber-Night Mode
  const lunarTex = canvasTex(128, 64, (ctx, w, h) => {
    ctx.fillStyle = '#eef2ff';
    ctx.fillRect(0, 0, w, h);
    const mr = rng(404);
    for (let i = 0; i < 18; i++) {
      const cx = mr() * w;
      const cy = 10 + mr() * (h - 20);
      const cr = 4 + mr() * 11;
      ctx.fillStyle = i < 6 ? 'rgba(148, 163, 184, 0.36)' : 'rgba(100, 116, 139, 0.22)';
      ctx.beginPath();
      ctx.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  const moonMesh = new THREE.Group();
  const moonCore = new THREE.Mesh(
    new THREE.SphereGeometry(8.8, 20, 14),
    new THREE.MeshBasicMaterial({ map: lunarTex, color: '#f8fafc' }),
  );
  const moonHalo = new THREE.Mesh(
    new THREE.SphereGeometry(14.2, 18, 12),
    new THREE.MeshBasicMaterial({
      color: '#93c5fd',
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  moonMesh.add(moonCore, moonHalo);
  moonMesh.position.set(-104, 98, -155);
  moonMesh.visible = false;
  scene.add(moonMesh);

  return { skyDome, skyUniforms, starMat, starField, moonMesh };
}

// Soft painterly cumulus: sunlit crowns, tinted bellies, warm glow on the sun side & a bright rim
const CLOUD_LOOKS = {
  day: { top: '#ffffff', base: '#bccde6', sun: '#fff2d6', rim: '#ffffff', glow: 0.3, rimAmt: 0.24, bright: 1.5 },
  sunset: { top: '#fff1de', base: '#dc9ea6', sun: '#ffc78c', rim: '#ffe1c0', glow: 0.45, rimAmt: 0.32, bright: 1.45 },
  night: { top: '#454b8c', base: '#1c1f47', sun: '#000000', rim: '#8291ec', glow: 0, rimAmt: 0.3, bright: 0.85 },
};

export function addDriftingClouds(scene, sunDir = new THREE.Vector3(24, 34, 18), lowQuality = false) {
  // Round puff with a flattened belly, so every cloud sits on one flat base like real cumulus
  const puffGeo = new THREE.IcosahedronGeometry(1, lowQuality ? 1 : 2);
  const pos = puffGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    if (pos.getY(i) < 0) pos.setY(i, pos.getY(i) * 0.42);
  }
  pos.needsUpdate = true; // (normals stay round, which keeps the shading soft)

  const cloudMat = new THREE.ShaderMaterial({
    fog: true,
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        uTop: { value: new THREE.Color() },
        uBase: { value: new THREE.Color() },
        uSunTint: { value: new THREE.Color() },
        uRim: { value: new THREE.Color() },
        uGlow: { value: 0 },
        uRimAmt: { value: 0 },
        uBright: { value: 1 },
        uSunDir: { value: sunDir.clone().normalize() },
      },
    ]),
    vertexShader: `
      varying vec3 vN;
      varying vec3 vView;
      #include <fog_pars_vertex>
      void main() {
        mat4 m = modelMatrix;
        #ifdef USE_INSTANCING
          m = modelMatrix * instanceMatrix;
        #endif
        vN = transpose(inverse(mat3(m))) * normal;
        vec4 wp = m * vec4(position, 1.0);
        vView = cameraPosition - wp.xyz;
        vec4 mvPosition = viewMatrix * wp;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: `
      uniform vec3 uTop;
      uniform vec3 uBase;
      uniform vec3 uSunTint;
      uniform vec3 uRim;
      uniform float uGlow;
      uniform float uRimAmt;
      uniform float uBright;
      uniform vec3 uSunDir;
      varying vec3 vN;
      varying vec3 vView;
      #include <fog_pars_fragment>
      void main() {
        vec3 n = normalize(vN);
        vec3 col = mix(uBase, uTop, smoothstep(-0.6, 0.8, n.y)) * uBright;
        float sun = max(dot(n, uSunDir), 0.0);
        col += uSunTint * (sun * sun * uGlow);
        float rim = 1.0 - max(dot(n, normalize(vView)), 0.0);
        col += uRim * (rim * rim * rim * uRimAmt);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
  });

  const rand = rng(314);
  const transforms = [];
  const dummy = new THREE.Object3D();

  for (let i = 0; i < 14; i++) {
    const ang = (i / 14) * Math.PI * 2 + rand() * 0.35;
    const rad = 82 + rand() * 72;
    const cx = Math.cos(ang) * rad;
    const cy = 28 + rand() * 15;
    const cz = Math.sin(ang) * rad;
    const rotY = rand() * Math.PI * 2;
    const cosR = Math.cos(rotY);
    const sinR = Math.sin(rotY);
    const size = 0.85 + rand() * 0.5;
    const len = 3 + Math.floor(rand() * 3);

    // A tall crown in the middle with shoulders tapering to both ends...
    const puffs = [];
    for (let p = 0; p < len; p++) {
      const t = p / (len - 1) - 0.5;
      const s = (2.1 + (1 - Math.abs(t) * 1.6) * 1.9) * size * (0.85 + rand() * 0.3);
      puffs.push([t * len * 2.6 * size, s, (rand() - 0.5) * 1.6 * size]);
    }
    // ...plus a few smaller puffs filling out the front & back
    const extra = 2 + Math.floor(rand() * 2);
    for (let p = 0; p < extra; p++) {
      const s = (1.5 + rand() * 1.2) * size;
      puffs.push([(rand() - 0.5) * len * 2.2 * size, s, (rand() > 0.5 ? 1 : -1) * (1.6 + rand() * 0.8) * size]);
    }

    for (const [lx, s, lz] of puffs) {
      const sy = s * 0.78;
      dummy.position.set(cx + lx * cosR - lz * sinR, cy + 0.42 * sy, cz + lx * sinR + lz * cosR);
      dummy.rotation.set(0, rotY + (rand() - 0.5) * 0.6, 0);
      dummy.scale.set(s * 1.2, sy, s);
      dummy.updateMatrix();
      transforms.push(dummy.matrix.clone());
    }
  }

  const cloudMesh = new THREE.InstancedMesh(puffGeo, cloudMat, transforms.length);
  transforms.forEach((mat, i) => cloudMesh.setMatrixAt(i, mat));
  cloudMesh.instanceMatrix.needsUpdate = true;
  cloudMesh.frustumCulled = false;

  const cloudRing = new THREE.Group();
  cloudRing.add(cloudMesh);
  scene.add(cloudRing);

  function setCloudLook(timeKey) {
    const l = CLOUD_LOOKS[timeKey] || CLOUD_LOOKS.sunset;
    const u = cloudMat.uniforms;
    u.uTop.value.set(l.top);
    u.uBase.value.set(l.base);
    u.uSunTint.value.set(l.sun);
    u.uRim.value.set(l.rim);
    u.uGlow.value = l.glow;
    u.uRimAmt.value = l.rimAmt;
    u.uBright.value = l.bright;
  }
  setCloudLook('sunset');

  return { cloudRing, cloudMat, setCloudLook };
}

// =========================================================================
// 4. INSTANCED COASTAL CLIFFS, ARCHED PALMS, ISLETS, PIER & BOBBING SAILBOAT
// =========================================================================
export function addCoastalDioramaDetails(scene, islandHalf, addStaticCollider, lowQuality = false) {
  const rand = rng(512);
  const dummy = new THREE.Object3D();
  const colorTmp = new THREE.Color();

  const rockGeo = new THREE.DodecahedronGeometry(1, 0);
  const rockMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  const rockPalette = ['#c87c52', '#b46a45', '#d89d6f', '#9c7c66'];
  const rockData = [];

  const rockCountPerSide = 16;
  for (let side = 0; side < 4; side++) {
    for (let i = 0; i < rockCountPerSide; i++) {
      const t = -islandHalf + 3.0 + (i / (rockCountPerSide - 1)) * (islandHalf * 2 - 6);
      const jitter = (rand() - 0.5) * 2.2;
      let rx;
      let rz;
      if (side === 0) {
        rx = t + jitter;
        rz = -islandHalf - 0.85 - rand() * 1.4;
      } else if (side === 1) {
        rx = t + jitter;
        rz = islandHalf + 0.85 + rand() * 1.4;
      } else if (side === 2) {
        rx = -islandHalf - 0.85 - rand() * 1.4;
        rz = t + jitter;
      } else {
        if (Math.abs(t - 21.0) < 5.5) continue;
        rx = islandHalf + 0.85 + rand() * 1.4;
        rz = t + jitter;
      }
      const sx = 1.4 + rand() * 2.1;
      const sy = 0.7 + rand() * 1.15;
      const sz = 1.3 + rand() * 1.8;
      dummy.position.set(rx, -0.58 + sy * 0.25, rz);
      dummy.rotation.set(rand() * 0.5, rand() * Math.PI, rand() * 0.5);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      rockData.push({ mat: dummy.matrix.clone(), hex: rockPalette[i % rockPalette.length] });
    }
  }

  const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, rockData.length);
  rockInst.receiveShadow = true;
  rockData.forEach((d, i) => {
    rockInst.setMatrixAt(i, d.mat);
    rockInst.setColorAt(i, colorTmp.set(d.hex));
  });
  rockInst.instanceMatrix.needsUpdate = true;
  if (rockInst.instanceColor) rockInst.instanceColor.needsUpdate = true;
  scene.add(rockInst);

  const palmSpots = [
    [-50.5, -49.0, 1.25, 0.8, true],
    [49.8, -46.5, 1.3, 2.4, true],
    [50.2, 46.5, 1.25, -2.2, true],
    [-49.8, 46.8, 1.3, -0.7, true],
    [50.6, 29.0, 1.15, 3.0, true],
    [-50.5, 24.5, 1.12, 0.3, true],
    [28.5, -49.5, 1.18, 1.7, true],
    [-20.5, 49.2, 1.15, -1.4, true],
    [24.5, 49.0, 1.16, -2.6, true],
    [-50.4, -18.5, 1.14, 0.6, true],
    [70.3, -33.5, 1.12, 0.5, false],
    [-66.0, 32.5, 1.1, 0.5, false],
  ];

  const trunkMats = [];
  const frondMats = [];
  const nutMats = [];
  const parentObj = new THREE.Object3D();
  const childObj = new THREE.Object3D();
  const frondPivot = new THREE.Object3D();
  parentObj.add(childObj);

  palmSpots.forEach(([px, pz, scale, leanAngle, addCollider]) => {
    parentObj.position.set(px, 0, pz);
    parentObj.rotation.set(0, leanAngle, 0);
    parentObj.scale.setScalar(scale);
    parentObj.updateMatrixWorld(true);

    let curY = 0;
    let curX = 0;
    for (let s = 0; s < 5; s++) {
      const segH = 0.72;
      const taper = 1 - s * 0.11;
      childObj.position.set(curX + s * 0.09, curY + segH * 0.48, 0);
      childObj.rotation.set(0, 0, -0.09 * (s + 1));
      childObj.scale.set(taper, 1, taper);
      childObj.updateMatrixWorld(true);
      trunkMats.push(childObj.matrixWorld.clone());
      curX += Math.sin(0.09 * (s + 1)) * segH * 0.6;
      curY += segH * 0.92;
    }

    const crownX = curX + 0.34;
    const crownY = curY + 0.08;
    for (let c = 0; c < 3; c++) {
      const ca = (c / 3) * Math.PI * 2;
      childObj.position.set(crownX + Math.cos(ca) * 0.16, crownY - 0.14, Math.sin(ca) * 0.16);
      childObj.rotation.set(0, 0, 0);
      childObj.scale.setScalar(1);
      childObj.updateMatrixWorld(true);
      nutMats.push(childObj.matrixWorld.clone());
    }

    parentObj.add(frondPivot);
    frondPivot.position.set(crownX, crownY, 0);
    const frondChild = new THREE.Object3D();
    frondPivot.add(frondChild);
    for (let f = 0; f < 6; f++) {
      frondPivot.rotation.set(0, (f / 6) * Math.PI * 2 + 0.25, 0);
      frondPivot.updateMatrixWorld(true);

      frondChild.position.set(0.72, 0.14, 0);
      frondChild.rotation.set(0, 0, 0.2);
      frondChild.scale.set(1.45, 0.07, 0.56);
      frondChild.updateMatrixWorld(true);
      frondMats.push(frondChild.matrixWorld.clone());

      frondChild.position.set(1.86, 0.04, 0);
      frondChild.rotation.set(0, 0, -0.42);
      frondChild.scale.set(1.16, 0.06, 0.4);
      frondChild.updateMatrixWorld(true);
      frondMats.push(frondChild.matrixWorld.clone());
    }
    parentObj.remove(frondPivot);

    if (addCollider) addStaticCollider(px, pz, 0.55 * scale);
  });

  const palmTrunkInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.17, 0.2, 0.72, 6),
    new THREE.MeshLambertMaterial({ color: '#9b6b43' }),
    trunkMats.length,
  );
  palmTrunkInst.castShadow = !lowQuality;
  trunkMats.forEach((m, i) => palmTrunkInst.setMatrixAt(i, m));
  palmTrunkInst.instanceMatrix.needsUpdate = true;

  const palmFrondMat = new THREE.MeshLambertMaterial({ color: '#4d9b52' });
  const palmFrondInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), palmFrondMat, frondMats.length);
  palmFrondInst.castShadow = !lowQuality;
  frondMats.forEach((m, i) => palmFrondInst.setMatrixAt(i, m));
  palmFrondInst.instanceMatrix.needsUpdate = true;

  const palmNutInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.14, 6, 6),
    new THREE.MeshLambertMaterial({ color: '#5c381e' }),
    nutMats.length,
  );
  nutMats.forEach((m, i) => palmNutInst.setMatrixAt(i, m));
  palmNutInst.instanceMatrix.needsUpdate = true;

  scene.add(palmTrunkInst, palmFrondInst, palmNutInst);

  const isletGrassMat = new THREE.MeshLambertMaterial({ color: '#7eb560' });
  const isletSandMat = new THREE.MeshLambertMaterial({ color: '#ebd0a2' });

  let lighthouseBeamPivot = null;
  let lighthouseBeamMat = null;

  function addOceanIslet(ix, iz, radius, hasLighthouse = false) {
    const ig = new THREE.Group();
    ig.position.set(ix, -0.65, iz);

    const sandBase = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.88, radius * 1.12, 0.85, 12), isletSandMat);
    sandBase.position.y = 0.2;
    ig.add(sandBase);

    const grassCap = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.72, radius * 0.86, 0.45, 10), isletGrassMat);
    grassCap.position.y = 0.72;
    ig.add(grassCap);

    if (hasLighthouse) {
      const whiteM = new THREE.MeshLambertMaterial({ color: '#fffaf4' });
      const redM = new THREE.MeshLambertMaterial({ color: '#dc2626' });
      const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.05, 1.6, 10), whiteM);
      b1.position.y = 1.65;
      const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.75, 1.1, 10), redM);
      b2.position.y = 2.95;
      const b3 = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.62, 1.0, 10), whiteM);
      b3.position.y = 3.95;
      const lantern = new THREE.Mesh(
        new THREE.CylinderGeometry(0.46, 0.46, 0.65, 10),
        new THREE.MeshBasicMaterial({ color: '#fef08a' }),
      );
      lantern.position.y = 4.78;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.75, 10), redM);
      cap.position.y = 5.45;

      // Rotating Twin-Cone Volumetric Lighthouse Sweep Beam (zero GPU lights!)
      const lhTex = canvasTex(64, 128, (ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, 'rgba(254, 249, 195, 0.82)');
        g.addColorStop(0.32, 'rgba(254, 240, 138, 0.36)');
        g.addColorStop(0.75, 'rgba(254, 240, 138, 0.08)');
        g.addColorStop(1, 'rgba(254, 240, 138, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      });
      lighthouseBeamPivot = new THREE.Group();
      lighthouseBeamPivot.position.y = 4.78;
      lighthouseBeamMat = new THREE.MeshBasicMaterial({
        map: lhTex,
        color: '#fef08a',
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const beamConeGeo = new THREE.ConeGeometry(1.9, 17.5, 12, 1, true);
      const beamA = new THREE.Mesh(beamConeGeo, lighthouseBeamMat);
      beamA.rotation.z = Math.PI / 2;
      beamA.position.x = 9.05;
      const beamB = new THREE.Mesh(beamConeGeo, lighthouseBeamMat);
      beamB.rotation.z = -Math.PI / 2;
      beamB.position.x = -9.05;
      lighthouseBeamPivot.add(beamA, beamB);

      ig.add(b1, b2, b3, lantern, cap, lighthouseBeamPivot);
    }
    scene.add(ig);
  }
  addOceanIslet(68.5, -34.0, 5.6, true);
  addOceanIslet(-66.5, 32.0, 5.0, false);

  const pierGroup = new THREE.Group();
  pierGroup.position.set(islandHalf, 0, 21.0);
  const timberMat = new THREE.MeshLambertMaterial({ map: createWoodPlankTexture('#a46c43', '#7c4b29') });
  const darkPostMat = new THREE.MeshLambertMaterial({ color: '#6b4226' });

  const deck = new THREE.Mesh(new RoundedBoxGeometry(8.4, 0.22, 3.2, 2, 0.04), timberMat);
  deck.position.set(4.1, -0.06, 0);
  deck.receiveShadow = true;
  pierGroup.add(deck);

  const pilingGeo = new THREE.CylinderGeometry(0.14, 0.16, 2.2, 8);
  const pilingInst = new THREE.InstancedMesh(pilingGeo, darkPostMat, 6);
  let pi = 0;
  for (const px of [1.2, 4.2, 7.6]) {
    for (const pz of [-1.32, 1.32]) {
      dummy.position.set(px, -0.42, pz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      pilingInst.setMatrixAt(pi++, dummy.matrix);
    }
  }
  pilingInst.instanceMatrix.needsUpdate = true;
  pierGroup.add(pilingInst);

  const lPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.1, 6), darkPostMat);
  lPost.position.set(7.6, 1.0, -1.32);
  const lBulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), new THREE.MeshBasicMaterial({ color: '#fef08a' }));
  lBulb.position.set(7.6, 2.12, -1.32);
  pierGroup.add(lPost, lBulb);
  scene.add(pierGroup);

  const boat = new THREE.Group();
  boat.position.set(islandHalf + 11.0, -0.45, 26.5);
  boat.rotation.y = -0.55;
  const hull = new THREE.Mesh(new RoundedBoxGeometry(1.75, 0.65, 3.6, 2, 0.22), new THREE.MeshLambertMaterial({ color: '#fffaf4' }));
  hull.position.y = 0.15;
  const stripe = new THREE.Mesh(new RoundedBoxGeometry(1.82, 0.16, 3.45, 2, 0.06), new THREE.MeshLambertMaterial({ color: '#2563eb' }));
  stripe.position.y = 0.28;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 3.8, 6), darkPostMat);
  mast.position.set(0, 2.15, 0.1);
  const sailShape = new THREE.Shape();
  sailShape.moveTo(0, 0);
  sailShape.lineTo(0, 3.1);
  sailShape.quadraticCurveTo(1.25, 1.8, 1.65, 0.1);
  sailShape.closePath();
  const mainSail = new THREE.Mesh(
    new THREE.ShapeGeometry(sailShape),
    new THREE.MeshLambertMaterial({ color: '#fffbf0', side: THREE.DoubleSide }),
  );
  mainSail.position.set(0.08, 0.85, 0.1);
  mainSail.rotation.y = Math.PI * 0.5;
  const pennant = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.55), new THREE.MeshBasicMaterial({ color: '#ef4444' }));
  pennant.position.set(0, 3.92, 0.35);
  boat.add(hull, stripe, mast, mainSail, pennant);
  scene.add(boat);

  return {
    boat,
    palmFrondMat,
    palmFrondInst,
    palmTrunkInst,
    palmNutInst,
    // 12 fronds per palm, in palmSpots order: [x, z, scale, lean, hasCollider]
    palmSpots,
    isletGrassMat,
    isletSandMat,
    rockInst,
    rockData,
    lighthouseBeamPivot,
    lighthouseBeamMat,
  };
}

// =========================================================================
// 5. INSTANCED STREETLAMPS (+ NIGHT HALOS), SEASONAL BUSHES & 4-SEASON WEATHER GPU PARTICLES
// =========================================================================
function createLampHaloTexture() {
  return canvasTex(64, 64, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(254, 240, 138, 0.92)');
    g.addColorStop(0.45, 'rgba(251, 191, 36, 0.42)');
    g.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

// Soft bloom-like glow around a lamp bulb (white-hot core fading to warm amber)
function createLampGlowTexture() {
  return canvasTex(
    64,
    64,
    (ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      g.addColorStop(0, 'rgba(255, 248, 222, 1)');
      g.addColorStop(0.14, 'rgba(255, 222, 150, 0.78)');
      g.addColorStop(0.42, 'rgba(255, 176, 84, 0.24)');
      g.addColorStop(1, 'rgba(255, 150, 60, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    },
    { aniso: 1 },
  );
}

export function addStreetlampsAndFlora(scene, addStaticCollider, lowQuality = false) {
  const dummy = new THREE.Object3D();
  const colorTmp = new THREE.Color();

  const ironMat = new THREE.MeshLambertMaterial({ color: '#27272a' });
  const warmGlassMat = new THREE.MeshBasicMaterial({ color: '#fef08a' });

  const lampCoords = [
    [-5.2, -13.0],
    [6.0, -13.0],
    [-22.2, -29.8],
    [23.0, -29.8],
    [15.5, -3.6],
    [-15.5, -3.6],
    [26.5, 6.8],
    [-25.5, 6.8],
    [-5.2, 18.0],
    [5.6, 18.0],
    [-23.2, -14.8],
  ];

  const poleInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.11, 3.2, 6), ironMat, lampCoords.length);
  poleInst.castShadow = !lowQuality;
  const armInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.56, 0.08, 0.08), ironMat, lampCoords.length);
  const capInst = new THREE.InstancedMesh(new THREE.ConeGeometry(0.22, 0.16, 6), ironMat, lampCoords.length);
  const bulbInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.11, 0.3, 6), warmGlassMat, lampCoords.length);

  // Soft warm streetlamp light pools visible at Dusk/Night (1 draw call, zero PointLights!)
  const lampHaloMat = new THREE.MeshBasicMaterial({
    map: createLampHaloTexture(),
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const lampHaloInst = new THREE.InstancedMesh(new THREE.PlaneGeometry(5.6, 5.6), lampHaloMat, lampCoords.length);
  lampHaloInst.visible = false;

  lampCoords.forEach(([lx, lz], i) => {
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);

    dummy.position.set(lx, 1.6, lz);
    dummy.updateMatrix();
    poleInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(lx + 0.22, 3.15, lz);
    dummy.updateMatrix();
    armInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(lx + 0.45, 3.18, lz);
    dummy.updateMatrix();
    capInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(lx + 0.45, 2.95, lz);
    dummy.updateMatrix();
    bulbInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(lx + 0.45, 0.04, lz);
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.updateMatrix();
    lampHaloInst.setMatrixAt(i, dummy.matrix);

    addStaticCollider(lx, lz, 0.34);
  });
  [poleInst, armInst, capInst, bulbInst, lampHaloInst].forEach((m) => {
    m.instanceMatrix.needsUpdate = true;
    scene.add(m);
  });

  // Glowing bulbs at Dusk/Night: camera-facing soft sprites, all lamps in 1 draw call
  const glowPos = new Float32Array(lampCoords.length * 3);
  lampCoords.forEach(([lx, lz], i) => glowPos.set([lx + 0.45, 2.92, lz], i * 3));
  const glowGeo = new THREE.BufferGeometry();
  glowGeo.setAttribute('position', new THREE.BufferAttribute(glowPos, 3));
  const lampGlow = new THREE.Points(
    glowGeo,
    new THREE.PointsMaterial({
      map: createLampGlowTexture(),
      color: new THREE.Color(1.8, 1.72, 1.6),
      size: 3.2,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  lampGlow.visible = false;
  scene.add(lampGlow);

  // ---- Seasonal Flowering Meadow Bushes (InstancedMesh, recolorable on season change!)
  const bushCoords = [
    [-15.5, 8.2, 1.05],
    [-19.2, -5.8, 1.15],
    [16.2, -7.8, 1.05],
    [17.8, 8.4, 1.18],
    [-24.5, 11.2, 1.1],
    [26.5, -9.5, 1.15],
    [27.5, 12.2, 1.05],
    [-23.5, 31.8, 1.2],
    [22.8, 28.5, 1.12],
    [-5.5, 42.5, 1.0],
    [5.8, 42.5, 1.05],
    [-38.5, -15.2, 1.15],
    [-21.2, -43.5, 1.2],
    [22.5, -43.8, 1.12],
    [35.5, -16.5, 1.1],
    [-34.5, 19.5, 1.15],
    [35.8, 22.5, 1.12],
    [0.5, -46.2, 1.18],
  ];
  const rand = rng(888);

  const puffInst = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.55, 1),
    new THREE.MeshLambertMaterial({ color: '#ffffff' }),
    bushCoords.length * 3,
  );
  puffInst.receiveShadow = true;

  const bloomInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.11, 5, 5),
    new THREE.MeshLambertMaterial({ color: '#ffffff' }),
    bushCoords.length * 4,
  );

  let pi = 0;
  let bi = 0;
  const bushColorIdx = [];
  const bloomColorIdx = [];

  bushCoords.forEach(([bx, bz, sc], idx) => {
    for (let k = 0; k < 3; k++) {
      const s = sc * (k === 1 ? 1.05 : 0.78);
      dummy.position.set(bx + (k - 1) * 0.36 * sc, (0.34 + (k === 1 ? 0.14 : 0)) * sc, bz + (rand() - 0.5) * 0.28 * sc);
      dummy.rotation.set(0, rand() * 3, 0);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      puffInst.setMatrixAt(pi, dummy.matrix);
      bushColorIdx.push((idx + k) % 3);
      pi++;
    }
    for (let f = 0; f < 4; f++) {
      dummy.position.set(bx + (rand() - 0.5) * 0.9 * sc, (0.62 + rand() * 0.25) * sc, bz + (rand() - 0.5) * 0.55 * sc);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      bloomInst.setMatrixAt(bi, dummy.matrix);
      bloomColorIdx.push(idx % 4);
      bi++;
    }
  });
  puffInst.instanceMatrix.needsUpdate = true;
  bloomInst.instanceMatrix.needsUpdate = true;

  function applyBushSeason(preset) {
    bushColorIdx.forEach((ci, i) => puffInst.setColorAt(i, colorTmp.set(preset.bushColors[ci])));
    bloomColorIdx.forEach((ci, i) => bloomInst.setColorAt(i, colorTmp.set(preset.bloomColors[ci])));
    if (puffInst.instanceColor) puffInst.instanceColor.needsUpdate = true;
    if (bloomInst.instanceColor) bloomInst.instanceColor.needsUpdate = true;
  }
  applyBushSeason(SEASON_PRESETS.summer);
  scene.add(puffInst, bloomInst);

  // ---- 4-Season GPU Weather Particle System (ZERO CPU Loop! Motes / Sakura / Leaves / Snow!)
  const weatherCount = lowQuality ? 120 : 240;
  const wPos = new Float32Array(weatherCount * 3);
  const wPhase = new Float32Array(weatherCount);
  const wMix = new Float32Array(weatherCount);
  for (let i = 0; i < weatherCount; i++) {
    wPos[i * 3] = (rand() - 0.5) * 112;
    wPos[i * 3 + 1] = rand() * 16.0;
    wPos[i * 3 + 2] = (rand() - 0.5) * 112;
    wPhase[i] = rand() * Math.PI * 2;
    wMix[i] = rand();
  }
  const weatherGeo = new THREE.BufferGeometry();
  weatherGeo.setAttribute('position', new THREE.BufferAttribute(wPos, 3));
  weatherGeo.setAttribute('aPhase', new THREE.BufferAttribute(wPhase, 1));
  weatherGeo.setAttribute('aMix', new THREE.BufferAttribute(wMix, 1));

  const moteMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uMode: { value: 0 }, // 0=motes, 1=sakura, 2=autumn leaves, 3=snowflakes
      uColorA: { value: new THREE.Color('#fef3c7') },
      uColorB: { value: new THREE.Color('#fde68a') },
    },
    vertexShader: `
      attribute float aPhase;
      attribute float aMix;
      uniform float uTime;
      uniform float uMode;
      varying float vMix;
      varying float vFade;

      void main() {
        vec3 p = position;
        vMix = aMix;
        if (uMode < 0.5) {
          // Summer: gentle floating sunlit motes (hide 2/3 so subtle & classy)
          p.y = 1.2 + mod(p.y, 5.2) + sin(uTime * 1.1 + aPhase) * 0.35;
          p.x += cos(uTime * 0.65 + aPhase) * 0.35;
          vFade = step(0.68, aMix) * 0.78;
        } else {
          // Spring Sakura (1), Autumn Leaves (2), Winter Snow (3): graceful falling wrap!
          float fallSpd = uMode > 2.5 ? 2.15 : (uMode > 1.5 ? 1.85 : 1.35);
          float swayAmt = uMode > 2.5 ? 0.65 : 1.45;
          p.y = mod(p.y - uTime * (fallSpd + aMix * 0.65), 14.0) + 0.35;
          p.x += sin(uTime * (0.9 + aMix * 0.5) + aPhase) * swayAmt;
          p.z += cos(uTime * (0.7 + aMix * 0.4) + aPhase * 1.3) * swayAmt;
          vFade = smoothstep(0.35, 1.5, p.y) * 0.92;
        }
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float baseSz = uMode < 0.5 ? 82.0 : (uMode > 2.5 ? 112.0 : 128.0);
        gl_PointSize = clamp(baseSz / max(-mv.z, 2.0), 2.5, 9.5);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform float uMode;
      varying float vMix;
      varying float vFade;
      void main() {
        if (vFade < 0.02) discard;
        vec2 uv = gl_PointCoord - 0.5;
        // Slightly oval petal/leaf silhouette for Spring & Autumn, crisp soft circle for Snow/Motes
        vec2 shape = (uMode > 0.5 && uMode < 2.5) ? vec2(uv.x * 1.45, uv.y) : uv;
        float d = length(shape);
        if (d > 0.5) discard;
        float a = smoothstep(0.5, 0.14, d) * vFade;
        vec3 col = mix(uColorA, uColorB, vMix);
        gl_FragColor = vec4(col, a);
      }
    `,
  });
  const motes = new THREE.Points(weatherGeo, moteMat);
  motes.frustumCulled = false;
  scene.add(motes);

  // 3 puffs + 4 blooms per bush, in bushCoords order: [x, z, scale]
  return { motes, moteMat, applyBushSeason, lampHaloInst, lampGlow, bushPuffInst: puffInst, bushBloomInst: bloomInst, bushCoords, lampCoords };
}
