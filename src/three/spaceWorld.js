// 3D Rocket Launch Complex + AAA 60 FPS Outer Space Galaxy & Sculpted Cyber Starfighter for @starfollowme
// Separate THREE.Scene for Space so Earth has 0 space overhead and Space renders at ~50 draw calls / 60 FPS!

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { canvasTex, rng } from './kit.js';

// =========================================================================
// 1. FAST SEAMLESS SPHERICAL FBM NOISE & AAA PROCEDURAL PLANET TEXTURES
// =========================================================================
function hash3(x, y, z) {
  let n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function noise3(x, y, z) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fy = y - iy;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const uz = fz * fz * (3 - 2 * fz);

  const n000 = hash3(ix, iy, iz);
  const n100 = hash3(ix + 1, iy, iz);
  const n010 = hash3(ix, iy + 1, iz);
  const n110 = hash3(ix + 1, iy + 1, iz);
  const n001 = hash3(ix, iy, iz + 1);
  const n101 = hash3(ix + 1, iy, iz + 1);
  const n011 = hash3(ix, iy + 1, iz + 1);
  const n111 = hash3(ix + 1, iy + 1, iz + 1);

  const nx00 = n000 + (n100 - n000) * ux;
  const nx10 = n010 + (n110 - n010) * ux;
  const nx01 = n001 + (n101 - n001) * ux;
  const nx11 = n011 + (n111 - n011) * ux;
  const nxy0 = nx00 + (nx10 - nx00) * uy;
  const nxy1 = nx01 + (nx11 - nx01) * uy;
  return nxy0 + (nxy1 - nxy0) * uz;
}

function fbm3(x, y, z, octaves = 4) {
  let v = 0;
  let amp = 0.52;
  let freq = 1.0;
  for (let i = 0; i < octaves; i++) {
    v += amp * noise3(x * freq, y * freq, z * freq);
    freq *= 2.08;
    amp *= 0.5;
  }
  return v;
}

// Helper to build seamless equirectangular albedo + bump + roughness maps in ONE pass!
function buildSphericalMaps(w, h, sampler) {
  const cColor = document.createElement('canvas');
  cColor.width = w;
  cColor.height = h;
  const ctxC = cColor.getContext('2d');
  const imgC = ctxC.createImageData(w, h);

  const cBump = document.createElement('canvas');
  cBump.width = w;
  cBump.height = h;
  const ctxB = cBump.getContext('2d');
  const imgB = ctxB.createImageData(w, h);

  const cRough = document.createElement('canvas');
  cRough.width = w;
  cRough.height = h;
  const ctxR = cRough.getContext('2d');
  const imgR = ctxR.createImageData(w, h);

  const dC = imgC.data;
  const dB = imgB.data;
  const dR = imgR.data;

  for (let y = 0; y < h; y++) {
    const v = (y + 0.5) / h;
    const phi = v * Math.PI;
    const sinPhi = Math.sin(phi);
    const ny = Math.cos(phi);
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const theta = u * Math.PI * 2;
      const nx = sinPhi * Math.cos(theta);
      const nz = sinPhi * Math.sin(theta);

      const res = sampler(nx, ny, nz, u, v);
      const idx = (y * w + x) * 4;
      dC[idx] = res[0];
      dC[idx + 1] = res[1];
      dC[idx + 2] = res[2];
      dC[idx + 3] = 255;

      const bVal = Math.max(0, Math.min(255, Math.round(res[3] * 255)));
      dB[idx] = dB[idx + 1] = dB[idx + 2] = bVal;
      dB[idx + 3] = 255;

      const rVal = Math.max(0, Math.min(255, Math.round(res[4] * 255)));
      dR[idx] = dR[idx + 1] = dR[idx + 2] = rVal;
      dR[idx + 3] = 255;
    }
  }
  ctxC.putImageData(imgC, 0, 0);
  ctxB.putImageData(imgB, 0, 0);
  ctxR.putImageData(imgR, 0, 0);

  const map = new THREE.CanvasTexture(cColor);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.wrapS = THREE.RepeatWrapping;

  const roughnessMap = new THREE.CanvasTexture(cRough);
  roughnessMap.wrapS = THREE.RepeatWrapping;

  return { map, bumpMap, roughnessMap };
}

function createEarthMaps(isMobile) {
  const w = isMobile ? 256 : 512;
  const h = isMobile ? 128 : 256;
  return buildSphericalMaps(w, h, (nx, ny, nz) => {
    const lat = Math.abs(ny);
    const cont = fbm3(nx * 2.25 + 3.1, ny * 2.25 + 1.4, nz * 2.25 - 2.2, 4);
    const detail = fbm3(nx * 7.5 - 1.2, ny * 7.5 + 4.3, nz * 7.5 + 2.8, 3);
    const elev = cont * 0.78 + detail * 0.22;

    // Polar ice caps
    if (lat > 0.84 - (detail - 0.5) * 0.12) {
      return [238, 246, 255, 0.72, 0.62];
    }

    const seaLevel = 0.505;
    if (elev < seaLevel) {
      // Deep sapphire ocean -> turquoise coastal shelf!
      const depth = Math.min(1, (seaLevel - elev) * 5.2);
      const r = Math.round(14 + (1 - depth) * 28);
      const g = Math.round(52 + (1 - depth) * 112);
      const b = Math.round(126 + (1 - depth) * 95);
      return [r, g, b, 0.12, 0.24]; // Glossy specular ocean!
    }

    // Layered land biomes: golden beach -> lush tropical forest -> arid ochre plateau -> snow peaks!
    const hLand = Math.min(1, (elev - seaLevel) * 4.4);
    const arid = fbm3(nx * 4.2 + 8.5, ny * 4.2, nz * 4.2 - 5.1, 3);
    let r, g, b;
    if (hLand < 0.08) {
      r = 212; g = 196; b = 148;
    } else if (hLand > 0.74) {
      r = 226; g = 232; b = 240; // Alpine snow peaks
    } else if (hLand > 0.54) {
      r = 118; g = 104; b = 90; // Rocky highland mountains
    } else if (arid > 0.58 && lat < 0.45) {
      r = 196; g = 160; b = 102; // Sahara / arid desert
    } else {
      const lush = Math.min(1, detail * 1.3);
      r = Math.round(32 + lush * 48);
      g = Math.round(108 + lush * 54);
      b = Math.round(44 + lush * 24);
    }
    return [r, g, b, 0.45 + hLand * 0.55, 0.82]; // Matte textured continents with mountain relief!
  });
}

function createEarthNightLightsTexture(isMobile) {
  const w = isMobile ? 256 : 512;
  const h = isMobile ? 128 : 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(w, h);
  const d = img.data;

  for (let y = 0; y < h; y++) {
    const phi = ((y + 0.5) / h) * Math.PI;
    const sinPhi = Math.sin(phi);
    const ny = Math.cos(phi);
    const lat = Math.abs(ny);
    for (let x = 0; x < w; x++) {
      const theta = (x / w) * Math.PI * 2;
      const nx = sinPhi * Math.cos(theta);
      const nz = sinPhi * Math.sin(theta);
      const idx = (y * w + x) * 4;
      const cont = fbm3(nx * 2.25 + 3.1, ny * 2.25 + 1.4, nz * 2.25 - 2.2, 4);
      const detail = fbm3(nx * 7.5 - 1.2, ny * 7.5 + 4.3, nz * 7.5 + 2.8, 3);
      const elev = cont * 0.78 + detail * 0.22;
      // Cities cluster on low/temperate habitable coastal continents!
      if (elev > 0.515 && elev < 0.67 && lat < 0.72) {
        const urban = fbm3(nx * 26.0 + 2.2, ny * 26.0 - 1.1, nz * 26.0 + 5.7, 3);
        const speck = hash3(x * 0.73, y * 0.91, 4.2);
        const glow = Math.max(0, (urban - 0.56) * 4.2) * (0.45 + speck * 0.85);
        if (glow > 0.06) {
          const b = Math.min(1, glow);
          d[idx] = Math.round(255 * b);
          d[idx + 1] = Math.round(196 * b);
          d[idx + 2] = Math.round(92 * b);
          d[idx + 3] = Math.round(255 * b);
          continue;
        }
      }
      d[idx] = d[idx + 1] = d[idx + 2] = d[idx + 3] = 0;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

function createEarthCloudsTexture(isMobile) {
  const w = isMobile ? 256 : 512;
  const h = isMobile ? 128 : 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(w, h);
  const d = img.data;

  for (let y = 0; y < h; y++) {
    const phi = ((y + 0.5) / h) * Math.PI;
    const sinPhi = Math.sin(phi);
    const ny = Math.cos(phi);
    for (let x = 0; x < w; x++) {
      const theta = (x / w) * Math.PI * 2;
      const nx = sinPhi * Math.cos(theta);
      const nz = sinPhi * Math.sin(theta);
      // Swirling cyclonic shear along longitude
      const swirl = fbm3(nx * 3.4 + ny * 1.8, ny * 4.5, nz * 3.4 - ny * 1.8, 4);
      const alpha = Math.max(0, Math.min(1, (swirl - 0.48) * 3.2));
      const idx = (y * w + x) * 4;
      d[idx] = 248;
      d[idx + 1] = 252;
      d[idx + 2] = 255;
      d[idx + 3] = Math.round(alpha * 225);
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

function createMarsMaps(isMobile) {
  const w = isMobile ? 256 : 512;
  const h = isMobile ? 128 : 256;
  // Deterministic 3D crater centers on the unit sphere
  const rand = rng(7404);
  const craters = [];
  for (let i = 0; i < 38; i++) {
    const th = rand() * Math.PI * 2;
    const ph = Math.acos(2 * rand() - 1);
    craters.push({
      x: Math.sin(ph) * Math.cos(th),
      y: Math.cos(ph),
      z: Math.sin(ph) * Math.sin(th),
      rad: 0.08 + rand() * 0.18,
    });
  }

  return buildSphericalMaps(w, h, (nx, ny, nz) => {
    const lat = Math.abs(ny);
    const macro = fbm3(nx * 2.8 + 1.1, ny * 2.8, nz * 2.8 + 4.2, 4);
    const fine = fbm3(nx * 9.5, ny * 9.5, nz * 9.5, 3);

    // Polar dry-ice cap
    if (lat > 0.9 - (fine - 0.5) * 0.08) {
      return [238, 224, 214, 0.78, 0.72];
    }

    // Impact crater rim & bowl depression
    let craterH = 0;
    for (let i = 0; i < craters.length; i++) {
      const cr = craters[i];
      const dx = nx - cr.x;
      const dy = ny - cr.y;
      const dz = nz - cr.z;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (dist < cr.rad * 1.25) {
        const t = dist / cr.rad;
        if (t < 0.78) craterH -= (1 - (t / 0.78) * (t / 0.78)) * 0.34;
        else if (t < 1.15) craterH += Math.sin(((t - 0.78) / 0.37) * Math.PI) * 0.16;
      }
    }

    // Valles Marineris equatorial canyon scar
    const canyon = Math.exp(-Math.pow((ny - 0.05) * 14, 2)) * Math.exp(-Math.pow((nz - 0.75) * 3.5, 2));
    const hVal = Math.max(0, Math.min(1, macro * 0.65 + fine * 0.35 + craterH - canyon * 0.35));

    // Authentic NASA iron-oxide dusty orange / dark basalt volcanic maria palette
    const r = Math.round(115 + hVal * 116);
    const g = Math.round(48 + hVal * 66);
    const b = Math.round(28 + hVal * 34);
    return [r, g, b, hVal, 0.88];
  });
}

function createSaturnMaps(isMobile) {
  const w = isMobile ? 256 : 512;
  const h = isMobile ? 128 : 256;
  return buildSphericalMaps(w, h, (nx, ny, nz) => {
    const turb = fbm3(nx * 4.5, ny * 12.0, nz * 4.5, 4);
    const bandCoord = ny * 11.5 + (turb - 0.5) * 1.35;
    const wave1 = 0.5 + 0.5 * Math.sin(bandCoord * 2.1);
    const wave2 = 0.5 + 0.5 * Math.cos(bandCoord * 4.8 + turb * 2.4);
    const polar = Math.max(0, (Math.abs(ny) - 0.72) * 3.5);

    // Creamy champagne, warm gold, butterscotch, sienna bands + slate-violet north pole storm!
    let r = Math.round(182 + wave1 * 56 - wave2 * 26 - polar * 72);
    let g = Math.round(146 + wave1 * 52 - wave2 * 28 - polar * 54);
    let b = Math.round(92 + wave1 * 38 - wave2 * 18 + polar * 32);

    // Bright equatorial storm eye
    const eye = Math.exp(-((ny - 0.22) * (ny - 0.22) * 85 + (nx - 0.65) * (nx - 0.65) * 28));
    r = Math.min(255, Math.round(r + eye * 48));
    g = Math.min(255, Math.round(g + eye * 36));
    b = Math.min(255, Math.round(b + eye * 18));

    return [Math.max(40, r), Math.max(36, g), Math.max(32, b), 0.45 + wave2 * 0.2, 0.68];
  });
}

function createMoonMaps() {
  return buildSphericalMaps(128, 64, (nx, ny, nz) => {
    const n = fbm3(nx * 5.2, ny * 5.2, nz * 5.2, 4);
    const v = Math.round(108 + n * 104);
    return [v, v, Math.min(255, v + 6), n, 0.92];
  });
}

// Aerospace Panel-Seam + Carbon Intake + Weathering Hull Texture for the Cyber Starfighter!
function createShipHullMaps() {
  const albedo = canvasTex(512, 512, (ctx, w, h) => {
    // Pearl-titanium gradient base
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#eef2f7');
    bg.addColorStop(0.5, '#dbe4ef');
    bg.addColorStop(1, '#cfd9e6');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle metallic brushed horizontal streaks
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1);

    // Precision aerospace hull panel grid & recessed rivets
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.34)';
    ctx.lineWidth = 2;
    const panels = [64, 144, 256, 368, 448];
    panels.forEach((p) => {
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(w, p);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, h);
      ctx.stroke();
    });

    // Darker titanium armor plates
    ctx.fillStyle = 'rgba(51, 65, 85, 0.14)';
    ctx.fillRect(66, 66, 76, 76);
    ctx.fillRect(258, 146, 108, 108);
    ctx.fillRect(146, 370, 108, 76);

    // Subtle cobalt tech stripes & caution hatches
    ctx.fillStyle = 'rgba(37, 99, 235, 0.22)';
    ctx.fillRect(0, 240, w, 14);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
    for (let x = 20; x < w; x += 48) {
      ctx.fillRect(x, 152, 8, 4);
      ctx.fillRect(x, 376, 8, 4);
    }
  });
  albedo.wrapS = albedo.wrapT = THREE.RepeatWrapping;

  const bump = canvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#999999';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#333333';
    ctx.lineWidth = 3;
    [64, 144, 256, 368, 448].forEach((p) => {
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(w, p);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, h);
      ctx.stroke();
    });
  });
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  return { albedo, bump };
}

function createSolarPanelTexture() {
  return canvasTex(256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#0a1020';
    ctx.fillRect(0, 0, w, h);
    // Gold aluminum truss border
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, w - 6, h - 6);
    // Photovoltaic sapphire cells with silver busbars
    for (let y = 14; y < h - 14; y += 26) {
      for (let x = 14; x < w - 14; x += 36) {
        const cg = ctx.createLinearGradient(x, y, x + 32, y + 22);
        cg.addColorStop(0, '#1e3a8a');
        cg.addColorStop(0.5, '#1d4ed8');
        cg.addColorStop(1, '#0f172a');
        ctx.fillStyle = cg;
        ctx.fillRect(x, y, 31, 21);
        ctx.fillStyle = 'rgba(186, 230, 253, 0.35)';
        ctx.fillRect(x + 15, y, 1.5, 21);
      }
    }
  });
}

// Crisp Sci-Fi Translucent Telemetry Tag for Planets (Sleek glass HUD plate, zero clunky blocks!)
function createHologramTagTexture(title, sub, accentHex = '#38bdf8') {
  return canvasTex(512, 112, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(6, 12, 28, 0.78)';
    ctx.beginPath();
    ctx.roundRect(8, 8, w - 16, h - 16, 16);
    ctx.fill();

    // Subtle crisp border + glowing left indicator bar
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = accentHex;
    ctx.fillRect(18, 22, 6, h - 44);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 30px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 38, 42);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.fillText(sub, 38, 78);
  });
}

// Soft BackSide Volumetric Atmosphere Halo (Smooth NASA-style limb scatter — ZERO hard outer circle seams!)
function createSoftAtmosphereMaterial(colorHex, intensity = 1.35, power = 4.2) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uIntensity: { value: intensity },
      uPower: { value: power },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uIntensity;
      uniform float uPower;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        // On BackSide sphere, normal points inward toward center -> dot(-N, V) peaks softly around planet limb and fades cleanly to 0 at outer edge!
        float rim = max(0.0, dot(-normalize(vNormal), normalize(vViewPos)));
        float glow = pow(rim, uPower) * uIntensity;
        gl_FragColor = vec4(uColor * glow, glow);
      }
    `,
  });
}

// =========================================================================
// 2A. VERTICAL LAUNCHPAD ROCKET (STANDS ON ISLAND & BLASTS OFF INTO ORBIT!)
// =========================================================================
export function buildStarshipRocket({ registerRgb = null } = {}) {
  const root = new THREE.Group();
  const ship = new THREE.Group();

  const hullMat = new THREE.MeshLambertMaterial({ color: '#f8fafc' });
  const cobaltMat = new THREE.MeshLambertMaterial({ color: '#2563eb' });
  const redFinMat = new THREE.MeshLambertMaterial({ color: '#ef4444' });
  const darkMetal = new THREE.MeshLambertMaterial({ color: '#1e293b' });
  const glassMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', toneMapped: false });

  const rgbBandMat = new THREE.MeshBasicMaterial({ color: '#00f5ff', toneMapped: false });
  if (registerRgb) registerRgb(rgbBandMat, 0.12, 0.22, 0.96, 0.62);

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 1.04, 4.9, 14), hullMat);
  body.position.y = 3.15;
  ship.add(body);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.36, 14), cobaltMat);
  collar.position.y = 5.45;
  const rgbRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.085, 8, 22), rgbBandMat);
  rgbRing.rotation.x = Math.PI / 2;
  rgbRing.position.y = 4.65;
  const rgbRingLow = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.075, 8, 22), rgbBandMat);
  rgbRingLow.rotation.x = Math.PI / 2;
  rgbRingLow.position.y = 1.65;
  ship.add(collar, rgbRing, rgbRingLow);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.88, 2.35, 14), redFinMat);
  nose.position.y = 6.78;
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.09, 0.95, 8), darkMetal);
  spire.position.y = 8.28;
  ship.add(nose, spire);

  const portFrame = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.07, 8, 16), darkMetal);
  portFrame.position.set(0, 4.05, 0.89);
  const portGlass = new THREE.Mesh(new THREE.CircleGeometry(0.32, 14), glassMat);
  portGlass.position.set(0, 4.05, 0.93);
  ship.add(portFrame, portGlass);

  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0);
  finShape.lineTo(1.15, -0.55);
  finShape.lineTo(1.15, -1.65);
  finShape.lineTo(0, -1.15);
  finShape.closePath();
  const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.14, bevelEnabled: false });
  finGeo.translate(0, 0, -0.07);
  for (let i = 0; i < 4; i++) {
    const fin = new THREE.Mesh(finGeo, i % 2 === 0 ? redFinMat : cobaltMat);
    fin.position.y = 2.05;
    fin.rotation.y = (i * Math.PI) / 2 + Math.PI / 4;
    fin.position.x = Math.cos(fin.rotation.y) * 0.88;
    fin.position.z = -Math.sin(fin.rotation.y) * 0.88;
    ship.add(fin);
  }

  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.68, 0.65, 14), darkMetal);
  skirt.position.y = 0.45;
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.56, 0.48, 12), darkMetal);
  nozzle.position.y = 0.05;
  ship.add(skirt, nozzle);

  const flameGroup = new THREE.Group();
  flameGroup.position.y = -0.15;
  const outerFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.62, 3.2, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: '#f97316',
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  outerFlame.rotation.x = Math.PI;
  outerFlame.position.y = -1.6;
  const innerFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.34, 2.2, 10, 1, true),
    new THREE.MeshBasicMaterial({
      color: '#67e8f9',
      transparent: true,
      opacity: 0.96,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  innerFlame.rotation.x = Math.PI;
  innerFlame.position.y = -1.1;
  flameGroup.add(outerFlame, innerFlame);
  flameGroup.visible = false;
  ship.add(flameGroup);

  root.add(ship);
  return { root, ship, flameGroup };
}

// =========================================================================
// 2B. AAA SCULPTED SCI-FI INTERCEPTOR SPACESHIP ("IRHAM MK-IX PHANTOM")
// LatheGeometry aerodynamic fuselage + paneled bump-mapped hull + Bezier gull-wings
// + tinted bubble fighter cockpit + vector-thrust Mach-diamond GLSL plasma thrusters!
// =========================================================================
export function buildCyberSpaceship({ registerRgb = null } = {}) {
  const root = new THREE.Group();
  const craft = new THREE.Group();

  const { albedo: hullTex, bump: hullBump } = createShipHullMaps();

  const titaniumWhite = new THREE.MeshStandardMaterial({
    map: hullTex,
    bumpMap: hullBump,
    bumpScale: 0.035,
    color: '#f4f7fb',
    metalness: 0.54,
    roughness: 0.24,
  });
  const slateArmor = new THREE.MeshStandardMaterial({
    map: hullTex,
    bumpMap: hullBump,
    bumpScale: 0.04,
    color: '#334155',
    metalness: 0.72,
    roughness: 0.28,
  });
  const cobaltTrim = new THREE.MeshStandardMaterial({
    color: '#2563eb',
    metalness: 0.62,
    roughness: 0.2,
  });
  const carbonDark = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    metalness: 0.78,
    roughness: 0.34,
  });
  const titaniumNozzle = new THREE.MeshStandardMaterial({
    color: '#475569',
    metalness: 0.88,
    roughness: 0.26,
  });
  const accentCrimson = new THREE.MeshStandardMaterial({
    color: '#e11d48',
    metalness: 0.45,
    roughness: 0.24,
  });
  const canopyGlass = new THREE.MeshStandardMaterial({
    color: '#0c4a6e',
    emissive: '#0284c7',
    emissiveIntensity: 0.42,
    metalness: 0.94,
    roughness: 0.06,
  });

  const rgbStripMat = new THREE.MeshBasicMaterial({ color: '#00f5ff', toneMapped: false });
  if (registerRgb) registerRgb(rgbStripMat, 0.14, 0.22, 0.98, 0.62);
  const reactorGlowMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', toneMapped: false });

  // ---- 1. Sculpted Aerodynamic Fuselage (Smooth LatheGeometry Supersonic Needle Hull!)
  const fusePts = [
    new THREE.Vector2(0.01, -4.35), // Needle sensor probe tip (-Z)
    new THREE.Vector2(0.14, -3.75),
    new THREE.Vector2(0.42, -2.65),
    new THREE.Vector2(0.74, -1.25),
    new THREE.Vector2(0.92, 0.15),
    new THREE.Vector2(0.96, 1.35),
    new THREE.Vector2(0.84, 2.25),
    new THREE.Vector2(0.62, 2.55), // Tapered rear cowling
  ];
  const fuseGeo = new THREE.LatheGeometry(fusePts, 20);
  // Lathe revolves around Y; rotate so tip (-Y) points forward (-Z) and flatten vertically into sleek fighter cross-section!
  fuseGeo.rotateX(Math.PI / 2);
  fuseGeo.scale(1.12, 0.56, 1.0);
  const fuselage = new THREE.Mesh(fuseGeo, titaniumWhite);
  craft.add(fuselage);

  // Sharp forward needle pitot sensor & lower chin armor keel
  const pitot = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.05, 0.72, 8), titaniumNozzle);
  pitot.rotation.x = Math.PI / 2;
  pitot.position.set(0, -0.02, -4.65);
  const chinKeel = new THREE.Mesh(new RoundedBoxGeometry(0.66, 0.24, 3.4, 2, 0.08), slateArmor);
  chinKeel.position.set(0, -0.34, 0.15);
  craft.add(pitot, chinKeel);

  // Armored dorsal spine housing + glowing quantum reactor heat-sink vents!
  const dorsalSpine = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.28, 2.85, 3, 0.09), slateArmor);
  dorsalSpine.position.set(0, 0.44, 0.78);
  const cobaltCowl = new THREE.Mesh(new RoundedBoxGeometry(0.82, 0.16, 1.9, 2, 0.05), cobaltTrim);
  cobaltCowl.position.set(0, 0.35, 0.85);
  craft.add(dorsalSpine, cobaltCowl);

  for (let k = 0; k < 4; k++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.16), reactorGlowMat);
    slat.position.set(0, 0.59, 0.12 + k * 0.42);
    craft.add(slat);
  }

  // ---- 2. Sleek Teardrop Fighter Jet Bubble Canopy + Internal Pilot HUD Arc!
  const canopyCurve = [
    new THREE.Vector2(0.01, -1.45),
    new THREE.Vector2(0.36, -0.95),
    new THREE.Vector2(0.52, -0.25),
    new THREE.Vector2(0.49, 0.45),
    new THREE.Vector2(0.32, 1.05),
    new THREE.Vector2(0.01, 1.38),
  ];
  const canopyGeo = new THREE.LatheGeometry(canopyCurve, 18);
  canopyGeo.rotateX(Math.PI / 2);
  canopyGeo.scale(1.02, 0.76, 1.0);
  const canopyMesh = new THREE.Mesh(canopyGeo, canopyGlass);
  canopyMesh.position.set(0, 0.38, -1.02);

  // Armored cockpit frame arch + subtle glowing visor trim inside
  const canopyArch = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.045, 8, 20, Math.PI), carbonDark);
  canopyArch.position.set(0, 0.42, -0.92);
  canopyArch.scale.set(1.06, 0.8, 1);
  const hudVisor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.22), rgbStripMat);
  hudVisor.position.set(0, 0.44, -1.68);
  craft.add(canopyMesh, canopyArch, hudVisor);

  // ---- 3. Twin Side Jet-Intake Nacelles (Sculpted Side Pods with Recessed Cyan Grilles!)
  for (const side of [-1, 1]) {
    const pod = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.54, 3.15, 3, 0.14), slateArmor);
    pod.position.set(side * 1.08, -0.02, 0.82);
    const podTopPlate = new THREE.Mesh(new RoundedBoxGeometry(0.64, 0.14, 2.55, 2, 0.05), titaniumWhite);
    podTopPlate.position.set(side * 1.08, 0.24, 0.85);
    const intakeCowl = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.36, 0.14), carbonDark);
    intakeCowl.position.set(side * 1.08, -0.02, -0.78);
    const intakeGlow = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.18, 0.06), rgbStripMat);
    intakeGlow.position.set(side * 1.08, -0.02, -0.82);
    // Forward swept supersonic canard fin
    const canardShape = new THREE.Shape();
    canardShape.moveTo(0, 0);
    canardShape.lineTo(0.88, 0.52);
    canardShape.lineTo(0.95, 0.24);
    canardShape.lineTo(0.15, -0.42);
    canardShape.closePath();
    const canardGeo = new THREE.ExtrudeGeometry(canardShape, { depth: 0.06, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 1 });
    canardGeo.rotateX(Math.PI / 2);
    const canard = new THREE.Mesh(canardGeo, cobaltTrim);
    canard.scale.x = side;
    canard.position.set(side * 0.62, -0.02, -2.05);
    canard.rotation.z = side * -0.14;

    craft.add(pod, podTopPlate, intakeCowl, intakeGlow, canard);
  }

  // ---- 4. Sculpted Curved-Bezier Swept Gull-Wings + Split Wingtip Winglets + Twin Rail Cannons!
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, -1.25);
  wingShape.bezierCurveTo(1.2, -0.85, 2.35, 0.15, 3.65, 1.12);
  wingShape.lineTo(3.45, 1.56);
  wingShape.bezierCurveTo(2.15, 1.18, 1.1, 0.92, 0, 0.98);
  wingShape.closePath();
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.11,
    bevelEnabled: true,
    bevelSize: 0.035,
    bevelThickness: 0.035,
    bevelSegments: 2,
  });
  wingGeo.rotateX(Math.PI / 2);

  // Angled split wingtip stabilizer blade (upper + lower scissor winglet!)
  const wletShape = new THREE.Shape();
  wletShape.moveTo(0, 0);
  wletShape.lineTo(0.42, 0.72);
  wletShape.lineTo(1.22, 0.88);
  wletShape.lineTo(1.38, 0.06);
  wletShape.closePath();
  const wletGeo = new THREE.ExtrudeGeometry(wletShape, { depth: 0.06, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 1 });
  wletGeo.rotateY(Math.PI / 2);

  for (const side of [-1, 1]) {
    const wPivot = new THREE.Group();
    wPivot.position.set(side * 1.18, -0.02, 0.55);
    wPivot.rotation.z = side * -0.06; // Subtle fighter anhedral droop!

    const mainWing = new THREE.Mesh(wingGeo, titaniumWhite);
    mainWing.scale.x = side;
    wPivot.add(mainWing);

    // Armored dark-slate wing root strake & cobalt racing chevron
    const wingPlate = new THREE.Mesh(new RoundedBoxGeometry(1.85, 0.17, 0.64, 2, 0.04), slateArmor);
    wingPlate.position.set(side * 1.15, 0.01, 0.32);
    wingPlate.rotation.y = side * -0.44;
    const wingCobalt = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.16, 0.24), cobaltTrim);
    wingCobalt.position.set(side * 1.85, 0.02, 0.52);
    wingCobalt.rotation.y = side * -0.54;
    const energyLine = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.065, 0.08), rgbStripMat);
    energyLine.position.set(side * 1.9, 0.05, 0.06);
    energyLine.rotation.y = side * -0.56;
    wPivot.add(wingPlate, wingCobalt, energyLine);

    // Sleek upper + lower angled wingtip winglets (Star-Citizen / Halo interceptor look!)
    const upperTip = new THREE.Mesh(wletGeo, accentCrimson);
    upperTip.position.set(side * 3.55, 0.02, 1.52);
    upperTip.rotation.z = side * -0.42;
    const lowerTip = new THREE.Mesh(wletGeo, slateArmor);
    lowerTip.position.set(side * 3.52, -0.06, 1.52);
    lowerTip.scale.y = -0.62;
    lowerTip.rotation.z = side * 0.35;

    // Wingtip Twin Rail-Blaster Barrel + Pulsing Strobe Beacon
    const cannonBody = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.085, 1.75, 10), carbonDark);
    cannonBody.rotation.x = Math.PI / 2;
    cannonBody.position.set(side * 3.58, -0.04, 0.62);
    const cannonTip = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 10, 8),
      new THREE.MeshBasicMaterial({ color: side < 0 ? '#f43f5e' : '#22d3ee', toneMapped: false }),
    );
    cannonTip.position.set(side * 3.58, -0.04, -0.28);

    wPivot.add(upperTip, lowerTip, cannonBody, cannonTip);
    craft.add(wPivot);
  }

  // ---- 5. Twin Swept Cantilevered V-Tail Rudders (Iconic Rear Fighter Silhouette!)
  const vTailShape = new THREE.Shape();
  vTailShape.moveTo(0, 0);
  vTailShape.lineTo(0.82, 1.38);
  vTailShape.lineTo(1.52, 1.38);
  vTailShape.lineTo(1.32, 0);
  vTailShape.closePath();
  const vTailGeo = new THREE.ExtrudeGeometry(vTailShape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelSize: 0.015,
    bevelThickness: 0.015,
    bevelSegments: 1,
  });
  vTailGeo.rotateY(Math.PI / 2);

  for (const side of [-1, 1]) {
    const tail = new THREE.Mesh(vTailGeo, slateArmor);
    tail.position.set(side * 0.88, 0.22, 2.25);
    tail.rotation.z = side * -0.46;
    const tailTrim = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.15, 0.14), cobaltTrim);
    tailTrim.position.set(side * 1.24, 0.78, 1.78);
    tailTrim.rotation.z = side * -0.46;
    tailTrim.rotation.x = 0.52;
    craft.add(tail, tailTrim);
  }

  // ---- 6. Twin Vector-Thrust Jet Nozzles + Volumetric Mach-Diamond GLSL Plasma Afterburners!
  const enginePlasmaMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uBoost: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uBoost;
      varying vec2 vUv;
      void main() {
        float along = clamp(1.0 - vUv.y, 0.0, 1.0);
        // Animated supersonic Mach shock diamonds along exhaust core!
        float mach = 0.78 + 0.22 * sin(along * 26.0 - uTime * 55.0);
        vec3 cruiseCol = vec3(0.14, 0.78, 1.0);
        vec3 hyperCol = vec3(0.86, 0.28, 0.96);
        vec3 baseCol = mix(cruiseCol, hyperCol, uBoost * 0.65);
        vec3 coreCol = vec3(0.96, 0.99, 1.0);
        vec3 col = mix(baseCol, coreCol, pow(along, 2.1) * mach);
        float alpha = pow(along, 1.55) * mach * (0.72 + uBoost * 0.28);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const flameGroup = new THREE.Group();
  const thrusterFlames = [];
  for (const side of [-0.74, 0.74]) {
    // Charred metallic outer turbine cowling + inner recessed glowing combustion ring
    const outerNoz = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.72, 16), titaniumNozzle);
    outerNoz.rotation.x = Math.PI / 2;
    outerNoz.position.set(side, -0.02, 2.52);
    const petalRing = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.048, 8, 16), carbonDark);
    petalRing.position.set(side, -0.02, 2.86);
    const ionGlowRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.038, 8, 18), rgbStripMat);
    ionGlowRing.position.set(side, -0.02, 2.82);
    const chamberCore = new THREE.Mesh(
      new THREE.CircleGeometry(0.24, 14),
      new THREE.MeshBasicMaterial({ color: '#e0f2fe', toneMapped: false }),
    );
    chamberCore.position.set(side, -0.02, 2.78);
    craft.add(outerNoz, petalRing, ionGlowRing, chamberCore);

    const plumeHolder = new THREE.Group();
    plumeHolder.position.set(side, -0.02, 2.85);
    const outerPlume = new THREE.Mesh(new THREE.ConeGeometry(0.27, 3.1, 14, 1, true), enginePlasmaMat);
    outerPlume.rotation.x = Math.PI / 2;
    outerPlume.position.z = 1.55;
    const innerPlume = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.9, 10, 1, true), enginePlasmaMat);
    innerPlume.rotation.x = Math.PI / 2;
    innerPlume.position.z = 0.95;
    plumeHolder.add(outerPlume, innerPlume);
    flameGroup.add(plumeHolder);
    thrusterFlames.push(plumeHolder);
  }
  craft.add(flameGroup);

  root.add(craft);

  const SHIP_SKINS = {
    cobalt: { hull: '#f4f7fb', armor: '#334155', trim: '#2563eb', wingTip: '#e11d48', canopy: '#0c4a6e', canopyEm: '#0284c7', metal: 0.54, rough: 0.24 },
    stealth: { hull: '#181c28', armor: '#090b12', trim: '#06b6d4', wingTip: '#22d3ee', canopy: '#083344', canopyEm: '#06b6d4', metal: 0.42, rough: 0.48 },
    jdm: { hull: '#ffffff', armor: '#1f2937', trim: '#dc2626', wingTip: '#f59e0b', canopy: '#1e1b4b', canopyEm: '#ef4444', metal: 0.36, rough: 0.16 },
    sultan: { hull: '#eab308', armor: '#1c1917', trim: '#fef08a', wingTip: '#f97316', canopy: '#451a03', canopyEm: '#f59e0b', metal: 0.9, rough: 0.16 },
  };

  function applyShipSkin(skinKey) {
    const sk = SHIP_SKINS[skinKey] || SHIP_SKINS.cobalt;
    titaniumWhite.color.set(sk.hull);
    titaniumWhite.metalness = sk.metal;
    titaniumWhite.roughness = sk.rough;
    slateArmor.color.set(sk.armor);
    cobaltTrim.color.set(sk.trim);
    accentCrimson.color.set(sk.wingTip);
    canopyGlass.color.set(sk.canopy);
    canopyGlass.emissive.set(sk.canopyEm);
  }

  return { root, craft, flameGroup, thrusterFlames, enginePlasmaMat, applyShipSkin };
}

// =========================================================================
// 3. ISLAND ROCKET LAUNCH COMPLEX (OPEN NORTH-EAST CAPE AT x=40.5, z=-36.0)
// =========================================================================
export function createRocketLaunchpad({
  scene,
  x = 40.5,
  z = -36.0,
  addStaticCollider,
  registerRgb,
  createSignPlankTexture,
  createInteractivePad,
  clickableMeshes,
}) {
  const padGroup = new THREE.Group();
  padGroup.position.set(x, 0, z);

  const concreteMat = new THREE.MeshLambertMaterial({ color: '#334155' });
  const deckMat = new THREE.MeshLambertMaterial({ color: '#1e293b' });
  const gantryRedMat = new THREE.MeshLambertMaterial({ color: '#dc2626' });
  const steelDarkMat = new THREE.MeshLambertMaterial({ color: '#475569' });

  const base1 = new THREE.Mesh(new THREE.CylinderGeometry(5.3, 5.8, 0.24, 8), concreteMat);
  base1.position.y = 0.12;
  base1.receiveShadow = true;
  const base2 = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.2, 0.22, 8), deckMat);
  base2.position.y = 0.34;
  base2.receiveShadow = true;

  const blastRingMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', toneMapped: false });
  registerRgb(blastRingMat, 0.22, 0.16, 0.96, 0.6);
  const blastRing = new THREE.Mesh(new THREE.TorusGeometry(3.55, 0.1, 8, 32), blastRingMat);
  blastRing.rotation.x = Math.PI / 2;
  blastRing.position.y = 0.46;

  const towerX = -3.45;
  const towerZ = -1.6;
  const tower = new THREE.Mesh(new RoundedBoxGeometry(1.15, 9.4, 1.15, 2, 0.06), gantryRedMat);
  tower.position.set(towerX, 4.85, towerZ);
  tower.castShadow = true;
  const gantryArm = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.28, 0.34), steelDarkMat);
  gantryArm.position.set(towerX + 1.55, 6.2, towerZ + 0.6);
  gantryArm.rotation.y = -0.35;
  const gantryBeacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 10, 8),
    new THREE.MeshBasicMaterial({ color: '#f43f5e', toneMapped: false }),
  );
  gantryBeacon.position.set(towerX, 9.85, towerZ);

  const signPost = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 3.1, 8), steelDarkMat);
  signPost.position.set(-5.3, 1.55, 2.3);
  const signPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(6.2, 1.25),
    new THREE.MeshBasicMaterial({
      map: createSignPlankTexture('🚀 ROKET · LUAR ANGKASA', '#0f172a', '#38bdf8'),
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
  );
  signPlane.position.set(-5.3, 3.4, 2.3);
  signPlane.rotation.y = 0.25;

  padGroup.add(base1, base2, blastRing, tower, gantryArm, gantryBeacon, signPost, signPlane);
  scene.add(padGroup);

  const rocketObj = buildStarshipRocket({ registerRgb });
  const homePos = new THREE.Vector3(x, 0.45, z);
  rocketObj.root.position.copy(homePos);
  scene.add(rocketObj.root);

  const pad = createInteractivePad({
    id: 'zone-rocket',
    zone: 'rocket',
    x: x - 1.4,
    z: z + 7.2,
    w: 4.5,
    d: 2.4,
    radius: 3.4,
    color: '#ec4899',
    title: 'ROKET 3D',
    sub: 'ENTER · L · SPACE',
    type: 'rocket',
    payload: 'launch',
    label: { id: '🚀 Luncurkan Pesawat ke Luar Angkasa!', en: '🚀 Launch Spaceship to Outer Space!' },
    sublabel: { id: 'Terbangkan MK-IX Starfighter & jelajahi 5 planet 3D', en: 'Pilot the MK-IX Starfighter across 5 3D planets' },
  });

  const hitMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 1.5, 8.2, 8),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.set(0, 4.3, 0);
  rocketObj.root.add(hitMesh);
  [hitMesh, signPlane].forEach((m) => {
    m.userData.pad = pad;
    m.userData.hoverTitle = '🚀 Klik untuk Meluncur ke Luar Angkasa!';
    clickableMeshes.push(m);
  });

  addStaticCollider(x, z, 4.2);

  return {
    padGroup,
    rocketObj,
    gantryBeacon,
    homePos,
    pad,
  };
}

// =========================================================================
// 4. AAA 60 FPS EXPLORABLE 3D OUTER SPACE GALAXY REALM (SEPARATE THREE.Scene!)
// =========================================================================
export function createSpaceRealm({ registerRgb, isMobileGpu = false }) {
  const spaceScene = new THREE.Scene();
  spaceScene.background = new THREE.Color('#02030a');
  spaceScene.fog = new THREE.FogExp2('#030510', 0.0012);

  // Cinematic Deep-Space 3-Point Lighting (Warm Solar Key + Deep Blue Ambient Fill + Subtle Cosmic Rim!)
  const spaceHemi = new THREE.HemisphereLight('#7dd3fc', '#1e1b4b', 0.68);
  const spaceSunLight = new THREE.DirectionalLight('#fff8e6', 3.1);
  spaceSunLight.position.set(-58, 46, -205);
  const spaceRimLight = new THREE.DirectionalLight('#818cf8', 0.95);
  spaceRimLight.position.set(-75, 22, 110);
  const spaceCyanFill = new THREE.DirectionalLight('#38bdf8', 0.65);
  spaceCyanFill.position.set(85, -24, 70);
  spaceScene.add(spaceHemi, spaceSunLight, spaceRimLight, spaceCyanFill);

  // ---- 1. Cinematic Deep-Obsidian Milky Way Sky Dome (High Contrast — Makes Planets & Starfighter Pop!)
  const nebulaDome = new THREE.Mesh(
    new THREE.SphereGeometry(400, 28, 18),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { uTime: { value: 0 } },
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vDir;
        uniform float uTime;

        float hash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }
        float noise(vec3 x) {
          vec3 i = floor(x);
          vec3 f = fract(x);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
                mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
            mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
                mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
            f.z
          );
        }
        float fbm(vec3 p) {
          float v = 0.0;
          float a = 0.54;
          for (int i = 0; i < 4; i++) {
            v += a * noise(p);
            p *= 2.06;
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec3 d = normalize(vDir);
          float plane = d.y * 0.86 + d.x * 0.38 - d.z * 0.16;
          float band = exp(-abs(plane) * 5.2);
          float n1 = fbm(d * 4.2 + vec3(uTime * 0.005, 0.0, -uTime * 0.004));
          float n2 = fbm(d * 8.4 - vec3(0.0, uTime * 0.006, uTime * 0.005));

          // True deep obsidian cosmos with delicate sapphire/violet/amber Milky Way dust!
          vec3 voidCol = vec3(0.007, 0.011, 0.032);
          vec3 deepBlue = vec3(0.03, 0.11, 0.26);
          vec3 violetDust = vec3(0.16, 0.05, 0.30);
          vec3 cyanFil = vec3(0.03, 0.24, 0.38);
          vec3 goldCore = vec3(0.38, 0.22, 0.10);

          vec3 col = voidCol;
          col += deepBlue * smoothstep(0.32, 0.85, n1) * (0.24 + band * 0.65);
          col += violetDust * smoothstep(0.45, 0.90, n1 * 1.15) * band * 0.62;
          col += cyanFil * smoothstep(0.52, 0.92, n2) * band * 0.55;
          float sunGlow = pow(max(0.0, dot(d, normalize(vec3(0.0, 0.2, -1.0)))), 6.0);
          col += goldCore * sunGlow * 0.52;
          // Dark galactic dust rift across Milky Way centerline
          col *= 1.0 - smoothstep(0.45, 0.72, n2) * exp(-abs(plane) * 16.0) * 0.55;

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    }),
  );
  spaceScene.add(nebulaDome);

  // ---- 2. 2,200 Crisp Multi-Color Twinkling Deep Stars (1 Points Draw Call!)
  const starCount = isMobileGpu ? 1050 : 2200;
  const sPos = new Float32Array(starCount * 3);
  const sCol = new Float32Array(starCount * 3);
  const sSeed = new Float32Array(starCount);
  const sSize = new Float32Array(starCount);
  const rand = rng(9091);
  const starPalette = [
    new THREE.Color('#ffffff'),
    new THREE.Color('#dbeafe'),
    new THREE.Color('#fef3c7'),
    new THREE.Color('#bae6fd'),
    new THREE.Color('#ede9fe'),
    new THREE.Color('#fed7aa'),
  ];
  for (let i = 0; i < starCount; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(2 * rand() - 1);
    const r = 185 + rand() * 185;
    sPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    sPos[i * 3 + 1] = r * Math.cos(phi);
    sPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    const c = starPalette[i % starPalette.length];
    sCol[i * 3] = c.r;
    sCol[i * 3 + 1] = c.g;
    sCol[i * 3 + 2] = c.b;
    sSeed[i] = rand() * 6.28;
    sSize[i] = 1.4 + Math.pow(rand(), 2.8) * 4.2;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(sCol, 3));
  starGeo.setAttribute('aSeed', new THREE.BufferAttribute(sSeed, 1));
  starGeo.setAttribute('aSize', new THREE.BufferAttribute(sSize, 1));
  const spaceStarMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexColors: true,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      attribute float aSeed;
      attribute float aSize;
      uniform float uTime;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vColor = color;
        vTwinkle = 0.62 + 0.38 * sin(uTime * 2.4 + aSeed);
        gl_PointSize = aSize * (0.85 + vTwinkle * 0.42);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv);
        if (d > 0.5) discard;
        float core = exp(-d * 8.5);
        float halo = smoothstep(0.5, 0.04, d) * 0.45;
        gl_FragColor = vec4(vColor, (core + halo) * vTwinkle);
      }
    `,
  });
  const spaceStars = new THREE.Points(starGeo, spaceStarMat);
  spaceScene.add(spaceStars);

  // ---- 3. Custom GLSL Blazing Plasma Sun + Soft Volumetric Solar Corona + Lens Flare Rays
  const sunGroup = new THREE.Group();
  sunGroup.position.set(-58, 46, -205);
  const sunCoreMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      varying vec3 vPos;
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        vPos = position;
        vNormal = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vView = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec3 vPos;
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        float gran = sin(vPos.x * 0.6 + uTime * 1.3) * cos(vPos.y * 0.6 - uTime * 0.9) * sin(vPos.z * 0.6 + uTime);
        float limb = clamp(dot(normalize(vNormal), normalize(vView)), 0.0, 1.0);
        vec3 hot = vec3(1.0, 0.99, 0.90);
        vec3 mid = vec3(1.0, 0.72, 0.22);
        vec3 edge = vec3(0.92, 0.28, 0.05);
        vec3 col = mix(edge, mix(mid, hot, pow(limb, 0.6) + gran * 0.14), pow(limb, 0.35));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const sunCore = new THREE.Mesh(new THREE.SphereGeometry(14.0, 26, 18), sunCoreMat);

  const coronaMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float d = length(p);
        if (d > 1.0) discard;
        float ang = atan(p.y, p.x);
        float rays = 0.82 + 0.18 * sin(ang * 12.0 + uTime * 0.7) * cos(ang * 7.0 - uTime * 0.5);
        float glow = exp(-d * 3.4) * 1.05 + pow(max(0.0, 1.0 - d), 3.4) * 0.42 * rays;
        // Subtle horizontal anamorphic sci-fi lens flare streak!
        float anamorphic = exp(-abs(p.y) * 24.0) * exp(-abs(p.x) * 2.2) * 0.38;
        vec3 col = mix(vec3(0.98, 0.38, 0.08), vec3(1.0, 0.95, 0.72), exp(-d * 2.4));
        vec3 flare = vec3(0.55, 0.85, 1.0) * anamorphic;
        float fade = 1.0 - smoothstep(0.75, 1.0, d);
        gl_FragColor = vec4((col * glow + flare) * fade, (glow + anamorphic) * fade);
      }
    `,
  });
  const sunCorona = new THREE.Mesh(new THREE.PlaneGeometry(98, 98), coronaMat);
  sunGroup.add(sunCore, sunCorona);
  spaceScene.add(sunGroup);

  // ---- 4. 95 Sculpted Destructible Orbiting Rocky Asteroids (1 InstancedMesh Draw Call!)
  const asteroidCount = isMobileGpu ? 56 : 95;
  const asteroidInst = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, 1),
    new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.18, roughness: 0.86, flatShading: true }),
    asteroidCount,
  );
  asteroidInst.frustumCulled = false;
  // Roughen asteroid vertices procedurally so rocks look genuinely jagged & craggy!
  const aPosAttr = asteroidInst.geometry.attributes.position;
  for (let i = 0; i < aPosAttr.count; i++) {
    const vx = aPosAttr.getX(i);
    const vy = aPosAttr.getY(i);
    const vz = aPosAttr.getZ(i);
    const n = 0.76 + fbm3(vx * 2.3 + 4.1, vy * 2.3, vz * 2.3 - 1.9, 2) * 0.48;
    aPosAttr.setXYZ(i, vx * n, vy * n, vz * n);
  }
  asteroidInst.geometry.computeVertexNormals();

  const aDummy = new THREE.Object3D();
  const aCol = new THREE.Color();
  const aZero = new THREE.Matrix4().makeScale(0, 0, 0);
  const rockHexes = ['#64748b', '#52525b', '#78716c', '#57534e', '#475569'];
  const asteroidData = [];
  for (let i = 0; i < asteroidCount; i++) {
    // Mix inner-belt targets (rad 34..72) + outer scenic belt (72..120) so players always have fun targets to blast!
    const ang = (i / asteroidCount) * Math.PI * 2 + rand() * 0.25;
    const rad = i < 24 ? 32 + rand() * 38 : 70 + rand() * 52;
    const ay = (rand() - 0.5) * 40;
    const sc = 0.85 + rand() * 1.95;
    const sx = sc * (0.78 + rand() * 0.5);
    const sy = sc * (0.68 + rand() * 0.45);
    const sz = sc;
    const ad = {
      ang,
      orbitSpeed: 0.015 + rand() * 0.016,
      rad,
      y: ay,
      sc,
      sx,
      sy,
      sz,
      rx: rand() * 3,
      ry: rand() * 3,
      rz: rand() * 3,
      x: Math.cos(ang) * rad,
      z: Math.sin(ang) * rad,
      alive: true,
      respawn: 0,
    };
    asteroidData.push(ad);
    aDummy.position.set(ad.x, ad.y, ad.z);
    aDummy.rotation.set(ad.rx, ad.ry, ad.rz);
    aDummy.scale.set(ad.sx, ad.sy, ad.sz);
    aDummy.updateMatrix();
    asteroidInst.setMatrixAt(i, aDummy.matrix);
    asteroidInst.setColorAt(i, aCol.set(rockHexes[i % rockHexes.length]));
  }
  asteroidInst.instanceMatrix.needsUpdate = true;
  if (asteroidInst.instanceColor) asteroidInst.instanceColor.needsUpdate = true;
  spaceScene.add(asteroidInst);

  // ---- 4B. 2 Sweeping Luminous Comets Gliding Across Deep Space!
  const cometEntries = [];
  const cometConfigs = [
    { rx: 108, rz: 96, yAmp: 24, yOff: 16, speed: 0.14, phase: 0.4, col: '#67e8f9' },
    { rx: 122, rz: 82, yAmp: 20, yOff: -10, speed: -0.11, phase: 3.7, col: '#c084fc' },
  ];
  cometConfigs.forEach((cc) => {
    const cg = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 14, 10),
      new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }),
    );
    const coma = new THREE.Mesh(
      new THREE.SphereGeometry(2.1, 12, 10),
      new THREE.MeshBasicMaterial({ color: cc.col, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    const ionTail = new THREE.Mesh(
      new THREE.ConeGeometry(1.65, 22, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: cc.col, transparent: true, opacity: 0.36, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    ionTail.rotation.x = Math.PI / 2;
    ionTail.position.z = 11.2;
    const dustTail = new THREE.Mesh(
      new THREE.ConeGeometry(2.6, 15, 10, 1, true),
      new THREE.MeshBasicMaterial({ color: '#fde68a', transparent: true, opacity: 0.16, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    dustTail.rotation.x = Math.PI / 2;
    dustTail.rotation.z = 0.18;
    dustTail.position.set(0.8, 0.2, 7.6);
    cg.add(core, coma, ionTail, dustTail);
    spaceScene.add(cg);
    cometEntries.push({ group: cg, ...cc });
  });

  // ---- 5. 120 3D Hyperspace Speed-Dust & Warp Streaks (1 InstancedMesh Draw Call!)
  const warpCount = isMobileGpu ? 64 : 120;
  const warpInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.065, 0.065, 1.0),
    new THREE.MeshBasicMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false }),
    warpCount,
  );
  warpInst.frustumCulled = false;
  const warpData = [];
  const wDummy = new THREE.Object3D();
  const wCol = new THREE.Color();
  const warpColors = ['#ffffff', '#38bdf8', '#c084fc', '#67e8f9', '#f472b6'];
  for (let i = 0; i < warpCount; i++) {
    warpData.push({
      x: (rand() - 0.5) * 80,
      y: (rand() - 0.5) * 44,
      z: (rand() - 0.5) * 80,
      scale: 0.55 + rand() * 1.05,
    });
    warpInst.setColorAt(i, wCol.set(warpColors[i % warpColors.length]));
  }
  if (warpInst.instanceColor) warpInst.instanceColor.needsUpdate = true;
  spaceScene.add(warpInst);

  // ---- 6. 6 Sleek 3D Space Boost Rings Placed at True Varied Altitudes (Encourages 3D Climb & Dive!)
  const boostRings = [];
  const boostRingMat = new THREE.MeshBasicMaterial({ color: '#22d3ee', toneMapped: false });
  registerRgb(boostRingMat, 0.16, 0.25, 0.96, 0.6);
  const ringCoords = [
    { x: 18, y: 9.5, z: -14, ry: -0.55 }, // Climb right toward Saturn!
    { x: -19, y: -1.5, z: -16, ry: 0.55 }, // Dive left toward Mars!
    { x: 0, y: 12.5, z: -36, ry: 0.08 }, // High Solar Star-Gate!
    { x: 40, y: 3.5, z: -4, ry: 0.12 }, // Saturn -> Station
    { x: -40, y: 9.0, z: -6, ry: -0.12 }, // Mars -> Nebula
    { x: 0, y: 2.5, z: 38, ry: 0 }, // Earth Orbital Return Gate
  ];
  const ringTorusGeo = new THREE.TorusGeometry(4.6, 0.13, 8, 36);
  const ringInnerGeo = new THREE.TorusGeometry(4.05, 0.045, 6, 30);
  const ringInnerMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.52, toneMapped: false });

  ringCoords.forEach((rc, idx) => {
    const rg = new THREE.Group();
    rg.position.set(rc.x, rc.y, rc.z);
    rg.rotation.y = rc.ry;
    const outer = new THREE.Mesh(ringTorusGeo, boostRingMat);
    const inner = new THREE.Mesh(ringInnerGeo, ringInnerMat);
    rg.add(outer, inner);
    spaceScene.add(rg);
    boostRings.push({ x: rc.x, y: rc.y, z: rc.z, r: 5.2, cooldown: 0, group: rg, phase: idx * 0.9 });
  });

  // ---- 7. 5 AAA PROCEDURAL 3D PLANETS & ORBITAL LANDMARKS (VARIED 3D ALTITUDES!)
  const spaceLandmarks = [];
  const spaceClickables = [];
  const spaceAnims = [];
  const moonMaps = createMoonMaps();
  const tagGeo = new THREE.PlaneGeometry(10.6, 2.3);

  function addHoloTag(parent, yOff, title, sub, accentHex) {
    const mesh = new THREE.Mesh(
      tagGeo,
      new THREE.MeshBasicMaterial({
        map: createHologramTagTexture(title, sub, accentHex),
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    mesh.position.y = yOff;
    parent.add(mesh);
    spaceAnims.push({ kind: 'billboard', mesh });
    return mesh;
  }

  function registerSpaceClickable(meshes, landmark) {
    meshes.forEach((m) => {
      m.userData.spaceLandmark = landmark;
      m.userData.hoverTitle = `${landmark.icon} Klik Auto-Terbang ke ${landmark.name.id}`;
      spaceClickables.push(m);
    });
  }

  // 1. 🌍 PLANET BUMI (FBM Continents + Specular Oceans + Separate Rotating 3D Cloud Shell + Orbiting Moon!)
  {
    const g = new THREE.Group();
    g.position.set(0, 0, 56);
    const eMaps = createEarthMaps(isMobileGpu);
    const globe = new THREE.Mesh(
      new THREE.SphereGeometry(11.0, 36, 26),
      new THREE.MeshStandardMaterial({
        map: eMaps.map,
        bumpMap: eMaps.bumpMap,
        bumpScale: 0.16,
        roughnessMap: eMaps.roughnessMap,
        roughness: 1.0,
        metalness: 0.08,
      }),
    );
    // Golden City Lights glowing ONLY on the Dark Night Hemisphere of Planet Earth!
    const earthSunDir = new THREE.Vector3(-58, 46, -205).sub(new THREE.Vector3(0, 0, 56)).normalize();
    const nightCityShell = new THREE.Mesh(
      new THREE.SphereGeometry(11.07, 32, 22),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uNightMap: { value: createEarthNightLightsTexture(isMobileGpu) },
          uSunDir: { value: earthSunDir },
        },
        vertexShader: `
          varying vec2 vUv;
          varying vec3 vWorldNormal;
          void main() {
            vUv = uv;
            vWorldNormal = normalize(mat3(modelMatrix) * normal);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform sampler2D uNightMap;
          uniform vec3 uSunDir;
          varying vec2 vUv;
          varying vec3 vWorldNormal;
          void main() {
            float ndl = dot(normalize(vWorldNormal), uSunDir);
            float nightMask = smoothstep(0.18, -0.22, ndl);
            vec4 city = texture2D(uNightMap, vUv);
            gl_FragColor = vec4(city.rgb * 1.65 * nightMask, city.a * nightMask);
          }
        `,
      }),
    );

    const clouds = new THREE.Mesh(
      new THREE.SphereGeometry(11.24, 32, 22),
      new THREE.MeshStandardMaterial({
        map: createEarthCloudsTexture(isMobileGpu),
        transparent: true,
        opacity: 0.88,
        roughness: 0.92,
        depthWrite: false,
      }),
    );
    // Soft BackSide sapphire atmospheric limb scatter (zero hard ring!)
    const atmo = new THREE.Mesh(new THREE.SphereGeometry(12.8, 28, 20), createSoftAtmosphereMaterial('#38bdf8', 1.55, 4.4));
    const dockRing = new THREE.Mesh(
      new THREE.TorusGeometry(14.5, 0.16, 8, 48),
      new THREE.MeshBasicMaterial({ color: '#34d399', transparent: true, opacity: 0.85, toneMapped: false }),
    );
    dockRing.rotation.x = Math.PI / 2;

    // Orbiting 3D Moon (Bulan)
    const moonPivot = new THREE.Group();
    const luna = new THREE.Mesh(
      new THREE.SphereGeometry(2.4, 20, 14),
      new THREE.MeshStandardMaterial({ map: moonMaps.map, bumpMap: moonMaps.bumpMap, bumpScale: 0.18, roughness: 0.92 }),
    );
    luna.position.set(18.5, 3.8, -6.0);
    moonPivot.add(luna);

    g.add(globe, nightCityShell, clouds, atmo, dockRing, moonPivot);
    const lbl = addHoloTag(g, 14.8, '🌍 PLANET BUMI', 'Mendarat ke Pulau 3D Irham', '#34d399');
    spaceScene.add(g);
    spaceAnims.push({ kind: 'spinY', mesh: globe, speed: 0.12 });
    spaceAnims.push({ kind: 'spinY', mesh: nightCityShell, speed: 0.12 });
    spaceAnims.push({ kind: 'spinY', mesh: clouds, speed: 0.17 });
    spaceAnims.push({ kind: 'spinY', mesh: moonPivot, speed: 0.24 });

    const lm = {
      id: 'earth',
      icon: '🌍',
      x: 0,
      y: 2.0,
      z: 56,
      r: 14.5,
      visited: true,
      color: '#34d399',
      name: { id: 'Planet Bumi (Pulau 3D)', en: 'Planet Earth (3D Island)' },
      pad: {
        id: 'space-earth',
        type: 'landEarth',
        payload: 'earth',
        color: '#10b981',
        label: { id: '🌍 Mendarat Kembali ke Pulau 3D', en: '🌍 Land Back on 3D Island' },
        sublabel: { id: 'Kembali mengemudi mobil & perahu', en: 'Return to Cyber-Rover & Boat' },
      },
    };
    spaceLandmarks.push(lm);
    registerSpaceClickable([globe, lbl], lm);
  }

  // 2. 🪐 SATURNUS TECH STACK (NASA Cassini Turbulent Bands + GLSL Shadowed Multi-Ring System + 2 Icy Moons!)
  {
    const g = new THREE.Group();
    g.position.set(38, 8.5, -38);
    const sMaps = createSaturnMaps(isMobileGpu);
    const globe = new THREE.Mesh(
      new THREE.SphereGeometry(9.2, 36, 24),
      new THREE.MeshStandardMaterial({
        map: sMaps.map,
        bumpMap: sMaps.bumpMap,
        bumpScale: 0.05,
        roughness: 0.62,
        metalness: 0.05,
      }),
    );
    globe.scale.set(1.0, 0.92, 1.0); // Authentic oblate gas-giant polar flattening!
    const atmo = new THREE.Mesh(new THREE.SphereGeometry(10.6, 26, 18), createSoftAtmosphereMaterial('#fcd34d', 1.15, 4.6));

    // Procedural High-Detail Cassini Planetary Ring Shader (Dozen crisp ringlets + Cassini & Encke gaps + Planet shadow!)
    const ringGeo = new THREE.RingGeometry(11.6, 22.2, 84, 1);
    const ringMat = new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      uniforms: {
        uPlanetPos: { value: new THREE.Vector3(38, 8.5, -38) },
        uSunDir: { value: new THREE.Vector3(-58, 46, -205).sub(new THREE.Vector3(38, 8.5, -38)).normalize() },
      },
      vertexShader: `
        varying vec3 vLocalPos;
        varying vec3 vWorldPos;
        void main() {
          vLocalPos = position;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uPlanetPos;
        uniform vec3 uSunDir;
        varying vec3 vLocalPos;
        varying vec3 vWorldPos;
        void main() {
          float r = length(vLocalPos.xy);
          float t = clamp((r - 11.6) / (22.2 - 11.6), 0.0, 1.0);
          // Multi-frequency icy dust ringlet density
          float fine = 0.6 + 0.4 * sin(t * 95.0) * cos(t * 37.0);
          float med = 0.72 + 0.28 * sin(t * 24.0 + 1.1);
          // True Cassini Division (t ~ 0.62..0.68) & Encke Gap (t ~ 0.87..0.89)
          float cassini = 1.0 - smoothstep(0.60, 0.625, t) * (1.0 - smoothstep(0.665, 0.695, t)) * 0.92;
          float encke = 1.0 - smoothstep(0.865, 0.875, t) * (1.0 - smoothstep(0.885, 0.898, t)) * 0.82;
          float edgeFade = smoothstep(0.0, 0.08, t) * (1.0 - smoothstep(0.92, 1.0, t));

          vec3 innerCol = vec3(0.74, 0.64, 0.52);
          vec3 brightCol = vec3(0.96, 0.88, 0.72);
          vec3 outerCol = vec3(0.62, 0.78, 0.95);
          vec3 col = mix(innerCol, brightCol, smoothstep(0.12, 0.55, t));
          col = mix(col, outerCol, smoothstep(0.68, 0.96, t) * 0.65);

          // Realistic Planet Shadow cast onto the far side of Saturn's rings!
          vec3 rel = vWorldPos - uPlanetPos;
          float proj = dot(rel, uSunDir);
          float perp = length(rel - uSunDir * proj);
          float shadow = proj < 0.0 ? smoothstep(8.2, 9.6, perp) * 0.85 + 0.15 : 1.0;

          float alpha = edgeFade * cassini * encke * (0.45 + 0.48 * fine * med);
          gl_FragColor = vec4(col * shadow, alpha * 0.92);
        }
      `,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.set(Math.PI / 2 - 0.34, 0.22, 0);

    // 2 Tiny Icy Moons (Titan & Enceladus) orbiting outside the rings
    const satMoons = new THREE.Group();
    const titan = new THREE.Mesh(
      new THREE.SphereGeometry(1.55, 16, 12),
      new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.75 }),
    );
    titan.position.set(24.5, 2.2, 0);
    const encel = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 14, 10),
      new THREE.MeshStandardMaterial({ color: '#e0f2fe', roughness: 0.35 }),
    );
    encel.position.set(-19.5, -1.8, 12.0);
    satMoons.add(titan, encel);

    g.add(globe, atmo, ring, satMoons);
    const lbl = addHoloTag(g, 13.5, '🪐 SATURNUS TECH STACK', 'Full-Stack · 3D · Mobile Skills', '#fbbf24');
    spaceScene.add(g);
    spaceAnims.push({ kind: 'spinY', mesh: globe, speed: 0.18 });
    spaceAnims.push({ kind: 'spinY', mesh: satMoons, speed: 0.32 });

    const lm = {
      id: 'saturn',
      icon: '🪐',
      x: 38,
      y: 8.5,
      z: -38,
      r: 15.8,
      visited: false,
      color: '#fbbf24',
      name: { id: 'Saturnus Tech Stack', en: 'Saturn Tech Stack' },
      pad: {
        id: 'space-saturn',
        type: 'drawer',
        payload: 'skills',
        color: '#f59e0b',
        label: { id: '🪐 Saturnus Tech Stack', en: '🪐 Saturn Tech Stack' },
        sublabel: { id: 'Buka Keahlian Full-Stack & 3D', en: 'Open Full-Stack & 3D Skills' },
      },
    };
    spaceLandmarks.push(lm);
    registerSpaceClickable([globe, lbl], lm);
  }

  // 3. 🔴 MARS · 24 REPO GITHUB (FBM Cratered Red Planet Relief + Canyon + Dusty Scatter + Phobos & Deimos!)
  {
    const g = new THREE.Group();
    g.position.set(-40, -5.5, -40);
    const mMaps = createMarsMaps(isMobileGpu);
    const globe = new THREE.Mesh(
      new THREE.SphereGeometry(8.2, 36, 24),
      new THREE.MeshStandardMaterial({
        map: mMaps.map,
        bumpMap: mMaps.bumpMap,
        bumpScale: 0.24,
        roughness: 0.88,
        metalness: 0.04,
      }),
    );
    const atmo = new THREE.Mesh(new THREE.SphereGeometry(9.45, 24, 16), createSoftAtmosphereMaterial('#fb923c', 1.15, 4.5));

    const moonOrbit = new THREE.Group();
    const phobos = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.15, 1),
      new THREE.MeshStandardMaterial({ map: moonMaps.map, roughness: 0.92, flatShading: true }),
    );
    phobos.scale.set(1.25, 0.85, 0.95);
    phobos.position.set(12.2, 2.2, 0);
    const deimos = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.68, 1),
      new THREE.MeshStandardMaterial({ map: moonMaps.map, roughness: 0.92, flatShading: true }),
    );
    deimos.position.set(-14.5, -2.5, 6.2);
    moonOrbit.add(phobos, deimos);

    g.add(globe, atmo, moonOrbit);
    const lbl = addHoloTag(g, 11.4, '🔴 MARS · 24 REPO', 'Katalog Lengkap GitHub @starfollowme', '#f97316');
    spaceScene.add(g);
    spaceAnims.push({ kind: 'spinY', mesh: globe, speed: 0.2 });
    spaceAnims.push({ kind: 'spinY', mesh: moonOrbit, speed: 0.52 });

    const lm = {
      id: 'mars',
      icon: '🔴',
      x: -40,
      y: -5.5,
      z: -40,
      r: 13.0,
      visited: false,
      color: '#ef4444',
      name: { id: 'Planet Mars 24 Repo', en: 'Mars 24-Repo Planet' },
      pad: {
        id: 'space-mars',
        type: 'drawer',
        payload: 'archive',
        color: '#ef4444',
        label: { id: '🔴 Mars · Katalog 24 Repositori', en: '🔴 Mars · 24 GitHub Repos' },
        sublabel: { id: 'Buka Arsip Lengkap GitHub', en: 'Open Full GitHub Catalog' },
      },
    };
    spaceLandmarks.push(lm);
    registerSpaceClickable([globe, lbl], lm);
  }

  // 4. 🛰 STASIUN ORBIT IRHAM-11 (Detailed Modular Sci-Fi Orbital Citadel with Centrifugal Ring & Solar Wings!)
  {
    const g = new THREE.Group();
    g.position.set(48, -3.5, 22);
    const stationRoot = new THREE.Group();
    const { albedo: stTex, bump: stBump } = createShipHullMaps();
    const metalMat = new THREE.MeshStandardMaterial({ map: stTex, bumpMap: stBump, bumpScale: 0.03, color: '#e2e8f0', metalness: 0.65, roughness: 0.28 });
    const trussMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.78, roughness: 0.34 });
    const goldFoilMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.85, roughness: 0.25 });
    const panelMat = new THREE.MeshStandardMaterial({ map: createSolarPanelTexture(), metalness: 0.62, roughness: 0.2 });
    const windowGlow = new THREE.MeshBasicMaterial({ color: '#7dd3fc', toneMapped: false });

    // Central pressurized command spine + observation cupola + gold thermal docking hub
    const spineCyl = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.3, 12.5, 16), metalMat);
    const goldNode = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.55, 1.8, 12), goldFoilMat);
    const lowerLab = new THREE.Mesh(new THREE.SphereGeometry(2.05, 18, 12), metalMat);
    lowerLab.position.y = -3.8;
    const upperDeck = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.45, 2.2, 14), metalMat);
    upperDeck.position.y = 3.8;
    const cupola = new THREE.Mesh(new THREE.SphereGeometry(1.25, 14, 10), windowGlow);
    cupola.position.y = 5.1;
    const commDish = new THREE.Mesh(new THREE.SphereGeometry(1.6, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.45), metalMat);
    commDish.rotation.x = Math.PI;
    commDish.position.y = -6.8;
    stationRoot.add(spineCyl, goldNode, lowerLab, upperDeck, cupola, commDish);

    // Counter-Rotating Centrifugal Gravity Habitat Ring (4 spokes + 12 modular cabins + glowing windows!)
    const gravRing = new THREE.Group();
    const ringHull = new THREE.Mesh(new THREE.TorusGeometry(6.2, 0.72, 12, 36), metalMat);
    ringHull.rotation.x = Math.PI / 2;
    const ringStrip = new THREE.Mesh(new THREE.TorusGeometry(6.92, 0.08, 6, 36), windowGlow);
    ringStrip.rotation.x = Math.PI / 2;
    gravRing.add(ringHull, ringStrip);
    for (let s = 0; s < 4; s++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 12.2), trussMat);
      spoke.rotation.y = (s * Math.PI) / 4;
      gravRing.add(spoke);
    }
    stationRoot.add(gravRing);

    // Dual Horizontal Truss Booms + 4 Articulated Solar Wing Arrays!
    const boom = new THREE.Mesh(new THREE.BoxGeometry(20.5, 0.36, 0.36), trussMat);
    stationRoot.add(boom);
    const wingGeo = new THREE.BoxGeometry(3.4, 0.08, 8.8);
    [-8.6, -5.0, 5.0, 8.6].forEach((wx) => {
      const wing = new THREE.Mesh(wingGeo, panelMat);
      wing.position.set(wx, 0, 0);
      wing.rotation.x = 0.28;
      stationRoot.add(wing);
    });

    g.add(stationRoot);
    const lbl = addHoloTag(g, 9.5, '🛰 STASIUN IRHAM-11', 'Profil · SMKN 11 Bandung · Lab 3D', '#38bdf8');
    spaceScene.add(g);
    spaceAnims.push({ kind: 'spinY', mesh: gravRing, speed: 0.42 });
    spaceAnims.push({ kind: 'spinY', mesh: stationRoot, speed: 0.08 });

    const lm = {
      id: 'station',
      icon: '🛰',
      x: 48,
      y: -3.5,
      z: 22,
      r: 12.0,
      visited: false,
      color: '#38bdf8',
      name: { id: 'Stasiun Orbit IRHAM-11', en: 'IRHAM-11 Space Station' },
      pad: {
        id: 'space-station',
        type: 'drawer',
        payload: 'about',
        color: '#38bdf8',
        label: { id: '🛰 Stasiun Orbit SMKN 11', en: '🛰 SMKN 11 Orbital Lab' },
        sublabel: { id: 'Buka Profil & Perjalanan Irham', en: 'Open Profile & Journey' },
      },
    };
    spaceLandmarks.push(lm);
    registerSpaceClickable([ringHull, lowerLab, lbl], lm);
  }

  // 5. 🔮 NEBULA KRISTAL RUANG SNBT 3D (Elevated Quantum Crystal Citadel + Swirling Nebula Vortex!)
  {
    const g = new THREE.Group();
    g.position.set(-48, 15.0, 20);
    const portalOuter = new THREE.Mesh(
      new THREE.TorusGeometry(7.2, 0.24, 10, 42),
      new THREE.MeshBasicMaterial({ color: '#22d3ee', toneMapped: false }),
    );
    const portalInner = new THREE.Mesh(
      new THREE.TorusGeometry(5.1, 0.16, 8, 34),
      new THREE.MeshBasicMaterial({ color: '#a855f7', toneMapped: false }),
    );
    const aura = new THREE.Mesh(new THREE.SphereGeometry(9.6, 22, 14), createSoftAtmosphereMaterial('#22d3ee', 1.3, 3.6));

    const orbitGrp = new THREE.Group();
    const cGeo = new THREE.OctahedronGeometry(1.05, 0);
    const cols = ['#22d3ee', '#3b82f6', '#10b981', '#fbbf24', '#a855f7', '#f97316', '#f472b6'];
    cols.forEach((hex, idx) => {
      const a = (idx / 7) * Math.PI * 2;
      const c = new THREE.Mesh(
        cGeo,
        new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.72, metalness: 0.4, roughness: 0.15 }),
      );
      c.scale.set(1, 2.0, 1);
      c.position.set(Math.cos(a) * 7.6, Math.sin(a * 2) * 1.8, Math.sin(a) * 7.6);
      orbitGrp.add(c);
    });
    const centerC = new THREE.Mesh(
      cGeo,
      new THREE.MeshStandardMaterial({ color: '#67e8f9', emissive: '#06b6d4', emissiveIntensity: 0.85, metalness: 0.65, roughness: 0.1 }),
    );
    centerC.scale.set(2.4, 4.2, 2.4);
    g.add(portalOuter, portalInner, aura, orbitGrp, centerC);
    const lbl = addHoloTag(g, 11.4, '🔮 NEBULA SNBT 3D', '4.375 Soal · 7 Kristal Belajar 3D', '#22d3ee');
    spaceScene.add(g);
    spaceAnims.push({ kind: 'spinY', mesh: portalOuter, speed: 0.36 });
    spaceAnims.push({ kind: 'spinZ', mesh: portalInner, speed: -0.52 });
    spaceAnims.push({ kind: 'spinY', mesh: orbitGrp, speed: 0.44 });
    spaceAnims.push({ kind: 'spinY', mesh: centerC, speed: -0.3 });

    const lm = {
      id: 'nebula-snbt',
      icon: '🔮',
      x: -48,
      y: 15.0,
      z: 20,
      r: 12.5,
      visited: false,
      color: '#22d3ee',
      name: { id: 'Nebula RuangSNBT 3D', en: 'RuangSNBT 3D Nebula' },
      pad: {
        id: 'space-snbt',
        type: 'project',
        payload: 'latihan-snbt-3d',
        color: '#06b6d4',
        label: { id: '🔮 Nebula RuangSNBT 3D', en: '🔮 RuangSNBT 3D Nebula' },
        sublabel: { id: 'Buka Proyek 4.375 Soal & 7 Kristal', en: 'Open 3D SNBT App & Live Demo' },
      },
    };
    spaceLandmarks.push(lm);
    registerSpaceClickable([centerC, portalOuter, lbl], lm);
  }

  // 6. 🕳 BLACK HOLE GARGANTUA (Interstellar Relativistic Accretion Disk + Einstein Photon Ring + Gravitational Lensing!)
  let blackHoleDiskMat = null;
  let blackHoleLensMat = null;
  let blackHoleLensMesh = null;
  {
    const g = new THREE.Group();
    g.position.set(0, 16.5, -94);

    // Absolute pitch-black Event Horizon singularity sphere
    const horizon = new THREE.Mesh(
      new THREE.SphereGeometry(6.2, 28, 20),
      new THREE.MeshBasicMaterial({ color: '#000000' }),
    );
    // Razor-sharp glowing Einstein Photon Ring right around event horizon
    const photonRing = new THREE.Mesh(
      new THREE.SphereGeometry(6.85, 24, 16),
      createSoftAtmosphereMaterial('#fef08a', 2.4, 5.2),
    );

    // Swirling Relativistic Plasma Accretion Disk (GLSL Shader!)
    blackHoleDiskMat = new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 } },
      vertexShader: `
        varying vec2 vPos;
        void main() {
          vPos = position.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vPos;
        void main() {
          float r = length(vPos);
          float t = clamp((r - 7.0) / 16.5, 0.0, 1.0);
          float ang = atan(vPos.y, vPos.x);
          // Swirling relativistic plasma spirals (faster near event horizon!)
          float swirl1 = 0.5 + 0.5 * sin(ang * 5.0 - uTime * 2.8 + (1.0 - t) * 14.0);
          float swirl2 = 0.5 + 0.5 * cos(ang * 9.0 - uTime * 4.2 + (1.0 - t) * 24.0);
          float streak = 0.52 + 0.48 * swirl1 * (0.65 + 0.35 * swirl2);
          float innerHot = exp(-t * 4.5);
          float outerFade = smoothstep(0.0, 0.07, t) * (1.0 - smoothstep(0.55, 1.0, t));
          vec3 whiteHot = vec3(1.0, 0.98, 0.88);
          vec3 plasmaOrange = vec3(1.0, 0.48, 0.12);
          vec3 outerViolet = vec3(0.58, 0.16, 0.88);
          vec3 col = mix(outerViolet, plasmaOrange, smoothstep(0.95, 0.2, t));
          col = mix(col, whiteHot, innerHot * 0.95);
          float alpha = outerFade * streak * (0.65 + innerHot * 0.65);
          gl_FragColor = vec4(col * (1.15 + innerHot * 0.8), alpha);
        }
      `,
    });
    const disk = new THREE.Mesh(new THREE.RingGeometry(7.0, 23.5, 84, 1), blackHoleDiskMat);
    disk.rotation.set(Math.PI / 2 - 0.18, 0, 0);

    // Billboarded Gravitational Lensing Arch (Curves plasma light OVER & UNDER the black hole silhouette!)
    blackHoleLensMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 } },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          // Bent light ring hugging outside r ~ 0.36..0.62!
          float ring = exp(-pow((r - 0.44) * 9.5, 2.0));
          float halo = exp(-pow((r - 0.52) * 4.2, 2.0)) * 0.42;
          float ang = atan(p.y, p.x);
          float shimmer = 0.8 + 0.2 * sin(ang * 6.0 - uTime * 2.4);
          vec3 col = mix(vec3(0.95, 0.42, 0.12), vec3(1.0, 0.94, 0.72), ring);
          float alpha = (ring * 0.92 + halo) * shimmer * smoothstep(0.28, 0.38, r) * (1.0 - smoothstep(0.85, 1.0, r));
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    blackHoleLensMesh = new THREE.Mesh(new THREE.PlaneGeometry(34, 34), blackHoleLensMat);

    g.add(horizon, photonRing, disk, blackHoleLensMesh);
    const lbl = addHoloTag(g, 13.8, '🕳 GARGANTUA BLACK HOLE', 'Portal Kontak · CV & Feedback', '#f97316');
    spaceScene.add(g);

    const lm = {
      id: 'blackhole',
      icon: '🕳',
      x: 0,
      y: 16.5,
      z: -94,
      r: 14.5,
      visited: false,
      color: '#f97316',
      name: { id: 'Black Hole Gargantua', en: 'Gargantua Black Hole' },
      pad: {
        id: 'space-blackhole',
        type: 'drawer',
        payload: 'contact',
        color: '#f97316',
        label: { id: '🕳 Portal Gargantua · Kontak & CV', en: '🕳 Gargantua Portal · Contact & CV' },
        sublabel: { id: 'Buka Kontak, Download CV & Feedback', en: 'Open Contact, Download CV & Feedback' },
      },
    };
    spaceLandmarks.push(lm);
    registerSpaceClickable([horizon, lbl], lm);
  }

  // ---- 8. Drivable Player MK-IX Phantom Cyber Starfighter!
  const spaceShip = buildCyberSpaceship({ registerRgb });
  spaceShip.root.scale.setScalar(0.92);
  spaceScene.add(spaceShip.root);

  // ---- 8B. 24-Bolt Instanced Wingtip Twin Plasma Laser System (1 Draw Call!)
  const MAX_LASERS = 24;
  const laserInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.14, 0.14, 3.4),
    new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }),
    MAX_LASERS,
  );
  laserInst.frustumCulled = false;
  spaceScene.add(laserInst);
  const lDummy = new THREE.Object3D();
  const lCol = new THREE.Color();
  const lZero = new THREE.Matrix4().makeScale(0, 0, 0);
  const lasers = [];
  for (let i = 0; i < MAX_LASERS; i++) {
    laserInst.setMatrixAt(i, lZero);
    laserInst.setColorAt(i, lCol.set('#22d3ee'));
    lasers.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, heading: 0, pitch: 0, life: 0 });
  }
  laserInst.instanceMatrix.needsUpdate = true;
  if (laserInst.instanceColor) laserInst.instanceColor.needsUpdate = true;
  let laserCursor = 0;
  let laserCooldown = 0;

  function fireLasers(shipX, shipY, shipZ, heading, pitch) {
    if (laserCooldown > 0) return false;
    laserCooldown = 0.16;
    const cosP = Math.cos(pitch);
    const dx = -Math.sin(heading) * cosP;
    const dy = Math.sin(pitch);
    const dz = -Math.cos(heading) * cosP;
    const rx = Math.cos(heading);
    const rz = -Math.sin(heading);
    const boltSpeed = 168;

    [-3.6, 3.6].forEach((wingOff, idx) => {
      const slot = laserCursor;
      laserCursor = (laserCursor + 1) % MAX_LASERS;
      const b = lasers[slot];
      b.x = shipX + rx * wingOff + dx * 1.4;
      b.y = shipY + dy * 1.4;
      b.z = shipZ + rz * wingOff + dz * 1.4;
      b.vx = dx * boltSpeed;
      b.vy = dy * boltSpeed;
      b.vz = dz * boltSpeed;
      b.heading = heading;
      b.pitch = pitch;
      b.life = 1.45;
      laserInst.setColorAt(slot, lCol.set(idx === 0 ? '#22d3ee' : '#f43f5e'));
    });
    if (laserInst.instanceColor) laserInst.instanceColor.needsUpdate = true;
    return true;
  }

  const autoBeacon = new THREE.Group();
  const abRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.8, 0.14, 8, 28),
    new THREE.MeshBasicMaterial({ color: '#22d3ee', toneMapped: false }),
  );
  abRing.rotation.x = Math.PI / 2;
  autoBeacon.add(abRing);
  autoBeacon.visible = false;
  spaceScene.add(autoBeacon);

  // ---- 9. Lightweight Space Ion Trail Particle Pool (56 spheres = 1 InstancedMesh Draw Call!)
  const MAX_ION = 56;
  const ionInst = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.22, 0),
    new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }),
    MAX_ION,
  );
  ionInst.frustumCulled = false;
  spaceScene.add(ionInst);
  const ionDummy = new THREE.Object3D();
  const ionCol = new THREE.Color();
  const ionZero = new THREE.Matrix4().makeScale(0, 0, 0);
  const ions = [];
  for (let i = 0; i < MAX_ION; i++) {
    ionInst.setMatrixAt(i, ionZero);
    ionInst.setColorAt(i, ionCol.set('#38bdf8'));
    ions.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.55, sc: 0.55 });
  }
  ionInst.instanceMatrix.needsUpdate = true;
  if (ionInst.instanceColor) ionInst.instanceColor.needsUpdate = true;
  let ionCursor = 0;

  function spawnIon(x, y, z, vx, vy, vz, hex = '#38bdf8', sc = 0.58) {
    const idx = ionCursor;
    ionCursor = (ionCursor + 1) % MAX_ION;
    const p = ions[idx];
    p.x = x;
    p.y = y;
    p.z = z;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.life = 0.52;
    p.maxLife = 0.52;
    p.sc = sc;
    ionInst.setColorAt(idx, ionCol.set(hex));
    if (ionInst.instanceColor) ionInst.instanceColor.needsUpdate = true;
  }

  function stepSpaceVisuals(dt, now, camera, camPos, shipPos, shipHeading, shipPitch, boosting, speed, onAsteroidDestroyed) {
    nebulaDome.material.uniforms.uTime.value = now;
    spaceStarMat.uniforms.uTime.value = now;
    sunCoreMat.uniforms.uTime.value = now;
    coronaMat.uniforms.uTime.value = now;
    sunCorona.lookAt(camera.position);
    if (blackHoleDiskMat) blackHoleDiskMat.uniforms.uTime.value = now;
    if (blackHoleLensMat) blackHoleLensMat.uniforms.uTime.value = now;
    if (blackHoleLensMesh) blackHoleLensMesh.lookAt(camera.position);

    nebulaDome.position.copy(camPos);
    spaceStars.position.copy(camPos);

    // Update Orbiting & Destructible Asteroids
    for (let i = 0; i < asteroidCount; i++) {
      const a = asteroidData[i];
      if (!a.alive) {
        a.respawn -= dt;
        if (a.respawn <= 0) a.alive = true;
        else {
          asteroidInst.setMatrixAt(i, aZero);
          continue;
        }
      }
      a.ang += a.orbitSpeed * dt;
      a.x = Math.cos(a.ang) * a.rad;
      a.z = Math.sin(a.ang) * a.rad;
      a.rx += 0.24 * dt;
      a.ry += 0.18 * dt;
      aDummy.position.set(a.x, a.y, a.z);
      aDummy.rotation.set(a.rx, a.ry, a.rz);
      aDummy.scale.set(a.sx, a.sy, a.sz);
      aDummy.updateMatrix();
      asteroidInst.setMatrixAt(i, aDummy.matrix);
    }
    asteroidInst.instanceMatrix.needsUpdate = true;

    // Update 2 Sweeping Luminous Comets!
    for (let i = 0; i < cometEntries.length; i++) {
      const cm = cometEntries[i];
      const t = now * cm.speed + cm.phase;
      const cx = Math.cos(t) * cm.rx;
      const cy = cm.yOff + Math.sin(t * 1.5) * cm.yAmp;
      const cz = Math.sin(t) * cm.rz;
      const nx = Math.cos(t + 0.05) * cm.rx;
      const ny = cm.yOff + Math.sin((t + 0.05) * 1.5) * cm.yAmp;
      const nz = Math.sin(t + 0.05) * cm.rz;
      cm.group.position.set(cx, cy, cz);
      cm.group.lookAt(nx, ny, nz);
    }

    // Update Wingtip Twin Plasma Lasers + Asteroid Shatter Collision!
    laserCooldown = Math.max(0, laserCooldown - dt);
    let laserDirty = false;
    for (let i = 0; i < MAX_LASERS; i++) {
      const b = lasers[i];
      if (b.life <= 0) continue;
      b.life -= dt;
      laserDirty = true;
      if (b.life <= 0) {
        laserInst.setMatrixAt(i, lZero);
        continue;
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;

      // Check collision against all alive destructible asteroids!
      let hit = false;
      for (let j = 0; j < asteroidCount; j++) {
        const a = asteroidData[j];
        if (!a.alive) continue;
        const ddx = b.x - a.x;
        const ddy = b.y - a.y;
        const ddz = b.z - a.z;
        const hitR = a.sc * 1.55 + 1.65;
        if (ddx * ddx + ddy * ddy + ddz * ddz < hitR * hitR) {
          a.alive = false;
          a.respawn = 14.0;
          asteroidInst.setMatrixAt(j, aZero);
          asteroidInst.instanceMatrix.needsUpdate = true;
          b.life = 0;
          laserInst.setMatrixAt(i, lZero);
          hit = true;
          const boomCols = ['#fde047', '#f97316', '#ef4444', '#38bdf8', '#ffffff'];
          for (let k = 0; k < 14; k++) {
            const th = Math.random() * Math.PI * 2;
            const ph = Math.acos(2 * Math.random() - 1);
            const spd = 7 + Math.random() * 14;
            spawnIon(
              a.x,
              a.y,
              a.z,
              Math.sin(ph) * Math.cos(th) * spd,
              Math.cos(ph) * spd,
              Math.sin(ph) * Math.sin(th) * spd,
              boomCols[k % boomCols.length],
              0.78 + Math.random() * 0.5,
            );
          }
          if (onAsteroidDestroyed) onAsteroidDestroyed({ x: a.x, y: a.y, z: a.z });
          break;
        }
      }
      if (hit) continue;

      lDummy.position.set(b.x, b.y, b.z);
      lDummy.rotation.set(b.pitch, b.heading, 0, 'YXZ');
      lDummy.scale.set(1, 1, 1);
      lDummy.updateMatrix();
      laserInst.setMatrixAt(i, lDummy.matrix);
    }
    if (laserDirty) laserInst.instanceMatrix.needsUpdate = true;

    // Update Starfighter Mach-diamond plasma afterburners
    spaceShip.enginePlasmaMat.uniforms.uTime.value = now;
    spaceShip.enginePlasmaMat.uniforms.uBoost.value = boosting ? 1.0 : 0.0;
    const spdNorm = Math.min(1, Math.abs(speed) / 40);
    const flameZ = boosting ? 1.85 + Math.sin(now * 46) * 0.24 : 0.52 + spdNorm * 0.78 + Math.sin(now * 28) * 0.08;
    const flameXY = boosting ? 1.24 : 0.84 + spdNorm * 0.16;
    for (let i = 0; i < spaceShip.thrusterFlames.length; i++) {
      spaceShip.thrusterFlames[i].scale.set(flameXY, flameXY, flameZ);
    }

    // Animate 3D Hyperspace Warp Streaks aligned with TRUE 3D flight direction (heading + pitch)!
    const cosP = Math.cos(shipPitch);
    const dirX = -Math.sin(shipHeading) * cosP;
    const dirY = Math.sin(shipPitch);
    const dirZ = -Math.cos(shipHeading) * cosP;
    const streakLen = boosting ? 5.2 : 0.42 + spdNorm * 2.1;
    const streakFlow = (boosting ? 58 : 7 + Math.abs(speed) * 0.95) * dt;
    warpInst.material.opacity = boosting ? 0.88 : 0.28 + spdNorm * 0.34;
    for (let i = 0; i < warpCount; i++) {
      const w = warpData[i];
      w.x -= dirX * streakFlow;
      w.y -= dirY * streakFlow;
      w.z -= dirZ * streakFlow;
      if (w.x - shipPos.x > 40) w.x -= 80;
      else if (w.x - shipPos.x < -40) w.x += 80;
      if (w.z - shipPos.z > 40) w.z -= 80;
      else if (w.z - shipPos.z < -40) w.z += 80;
      if (w.y - shipPos.y > 22) w.y -= 44;
      else if (w.y - shipPos.y < -22) w.y += 44;

      wDummy.position.set(w.x, w.y, w.z);
      wDummy.rotation.set(shipPitch, shipHeading, 0, 'YXZ');
      wDummy.scale.set(w.scale, w.scale, streakLen * w.scale);
      wDummy.updateMatrix();
      warpInst.setMatrixAt(i, wDummy.matrix);
    }
    warpInst.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < boostRings.length; i++) {
      const br = boostRings[i];
      br.cooldown = Math.max(0, br.cooldown - dt);
      const s = 1 + Math.sin(now * 3.0 + br.phase) * 0.04;
      br.group.scale.setScalar(s);
    }

    if (autoBeacon.visible) {
      autoBeacon.rotation.y = now * 2.4;
      autoBeacon.scale.setScalar(0.95 + Math.sin(now * 6) * 0.14);
    }

    for (let i = 0; i < spaceAnims.length; i++) {
      const a = spaceAnims[i];
      if (a.kind === 'spinY') a.mesh.rotation.y = now * a.speed;
      else if (a.kind === 'spinZ') a.mesh.rotation.z = now * a.speed;
      else if (a.kind === 'billboard') a.mesh.lookAt(camera.position);
    }

    let dirty = false;
    for (let i = 0; i < MAX_ION; i++) {
      const p = ions[i];
      if (p.life <= 0) continue;
      p.life -= dt;
      dirty = true;
      if (p.life <= 0) {
        ionInst.setMatrixAt(i, ionZero);
        continue;
      }
      const r = p.life / p.maxLife;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      ionDummy.position.set(p.x, p.y, p.z);
      ionDummy.scale.setScalar(p.sc * r);
      ionDummy.updateMatrix();
      ionInst.setMatrixAt(i, ionDummy.matrix);
    }
    if (dirty) ionInst.instanceMatrix.needsUpdate = true;
  }

  return {
    spaceScene,
    spaceShip,
    spaceLandmarks,
    spaceClickables,
    boostRings,
    autoBeacon,
    spawnIon,
    fireLasers,
    stepSpaceVisuals,
  };
}
