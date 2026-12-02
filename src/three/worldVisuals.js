// Rich Procedural Shaders, PBR Textures, Sky Dome, Stylized Ocean, Organic Cliffs & Scenic Props
// Elevates the 3D Island Mini-World into a vibrant Mediterranean / Coastal diorama at 60 FPS.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { canvasTex, rng } from './kit.js';

// =========================================================================
// 1. PROCEDURAL PBR TERRAIN, ROAD, MARBLE & BUILDING TEXTURES
// =========================================================================
export function createLushIslandGroundTexture() {
  return canvasTex(
    1024,
    1024,
    (ctx, w, h) => {
      // Base sunlit warm Mediterranean coastal meadow green
      const baseGrad = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.08, w * 0.5, h * 0.5, w * 0.65);
      baseGrad.addColorStop(0, '#96c46e');
      baseGrad.addColorStop(0.55, '#7fb45f');
      baseGrad.addColorStop(0.84, '#73a858');
      baseGrad.addColorStop(0.92, '#d8be8a'); // Soft sandy coastal transition near shore
      baseGrad.addColorStop(1, '#e8cfa0');
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, 0, w, h);

      // Soft organic sunlit grass patches (warm sunlight dapple + deeper emerald shade)
      const rand = rng(108);
      for (let i = 0; i < 240; i++) {
        const x = 65 + rand() * (w - 130);
        const y = 65 + rand() * (h - 130);
        const r = 18 + rand() * 58;
        const g = ctx.createRadialGradient(x, y, 2, x, y, r);
        if (rand() > 0.48) {
          g.addColorStop(0, 'rgba(184, 220, 118, 0.24)');
          g.addColorStop(1, 'rgba(184, 220, 118, 0)');
        } else {
          g.addColorStop(0, 'rgba(84, 138, 68, 0.20)');
          g.addColorStop(1, 'rgba(84, 138, 68, 0)');
        }
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Fine painterly grass blade strokes & wildflower specks
      for (let i = 0; i < 6500; i++) {
        const x = 52 + rand() * (w - 104);
        const y = 52 + rand() * (h - 104);
        const len = 3 + rand() * 6;
        ctx.strokeStyle = rand() > 0.5 ? 'rgba(202, 234, 138, 0.22)' : 'rgba(66, 114, 54, 0.18)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (rand() - 0.5) * 3, y - len);
        ctx.stroke();
      }

      // Warm sandy beach perimeter frame hugging the outer edge of the island
      ctx.strokeStyle = '#e7cc9d';
      ctx.lineWidth = 54;
      ctx.strokeRect(27, 27, w - 54, h - 54);

      // Subtle beach pebbles & sand grain along the perimeter
      for (let i = 0; i < 1600; i++) {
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
        ctx.fillStyle = rand() > 0.5 ? 'rgba(255, 248, 232, 0.32)' : 'rgba(182, 134, 84, 0.24)';
        ctx.beginPath();
        ctx.arc(x, y, 1 + rand() * 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    { aniso: 8 },
  );
}

export function createCobbleRoadTexture() {
  return canvasTex(
    512,
    1024,
    (ctx, w, h) => {
      // Warm travertine stone roadway base
      ctx.fillStyle = '#efe1cb';
      ctx.fillRect(0, 0, w, h);

      // Subtle warm stone tile blocks & mortar seams
      const rand = rng(77);
      const rows = 26;
      const cols = 6;
      const cw = (w - 64) / cols;
      const ch = h / rows;
      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * (cw * 0.45);
        for (let c = -1; c <= cols; c++) {
          const x = 32 + c * cw + offset;
          const y = r * ch;
          const shade = 232 + Math.floor(rand() * 18);
          const warmG = shade - 14;
          const warmB = shade - 34;
          ctx.fillStyle = `rgb(${shade}, ${warmG}, ${warmB})`;
          ctx.fillRect(x + 2, y + 2, cw - 4, ch - 4);
        }
      }

      // Sculpted terracotta stone curbs on left & right edges
      ctx.fillStyle = '#c87246';
      ctx.fillRect(0, 0, 30, h);
      ctx.fillRect(w - 30, 0, 30, h);
      ctx.fillStyle = '#f7e9d4';
      ctx.fillRect(28, 0, 6, h);
      ctx.fillRect(w - 34, 0, 6, h);

      // Curb stone joint notches
      ctx.fillStyle = 'rgba(110, 48, 22, 0.35)';
      for (let y = 0; y < h; y += 64) {
        ctx.fillRect(0, y, 30, 3);
        ctx.fillRect(w - 30, y, 30, 3);
      }

      // Crisp painted ivory center lane dashes
      ctx.fillStyle = 'rgba(255, 252, 245, 0.92)';
      for (let y = 36; y < h - 36; y += 116) {
        ctx.beginPath();
        ctx.roundRect(w / 2 - 7, y, 14, 58, 6);
        ctx.fill();
      }
    },
    { aniso: 8 },
  );
}

export function createCourtStoneTexture() {
  return canvasTex(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#eee0ca';
      ctx.fillRect(0, 0, w, h);
      const rand = rng(91);
      const step = 64;
      for (let y = 0; y < h; y += step) {
        for (let x = 0; x < w; x += step) {
          const v = 234 + Math.floor(rand() * 16);
          ctx.fillStyle = `rgb(${v}, ${v - 13}, ${v - 30})`;
          ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
        }
      }
      // Terracotta decorative stone border
      ctx.strokeStyle = '#cf7a4c';
      ctx.lineWidth = 14;
      ctx.strokeRect(7, 7, w - 14, h - 14);
    },
    { aniso: 8 },
  );
}

export function createMarbleTileTexture() {
  return canvasTex(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#fbf6ee';
      ctx.fillRect(0, 0, w, h);
      const rand = rng(202);
      const step = 64;
      for (let y = 0; y < h; y += step) {
        for (let x = 0; x < w; x += step) {
          const isAlt = ((x / step) + (y / step)) % 2 === 0;
          ctx.fillStyle = isAlt ? '#fdf9f2' : '#f4ebdc';
          ctx.fillRect(x + 1, y + 1, step - 2, step - 2);
          // Delicate golden-tan marble vein
          ctx.strokeStyle = 'rgba(198, 168, 126, 0.18)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(x + rand() * step, y + rand() * step);
          ctx.quadraticCurveTo(x + step * 0.5, y + rand() * step, x + rand() * step, y + step);
          ctx.stroke();
        }
      }
      ctx.strokeStyle = '#d4a13e';
      ctx.lineWidth = 12;
      ctx.strokeRect(12, 12, w - 24, h - 24);
    },
    { repeat: [2, 1.5], aniso: 8 },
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
      // Subtle metal sheen & lock handle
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
      // Warm cozy developer studio interior seen through glass!
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#fef3c7');
      bg.addColorStop(1, '#f59e0b');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Warm hanging pendant light glow
      const lamp = ctx.createRadialGradient(w * 0.5, 42, 8, w * 0.5, 42, 130);
      lamp.addColorStop(0, 'rgba(255, 255, 240, 0.95)');
      lamp.addColorStop(1, 'rgba(255, 240, 180, 0)');
      ctx.fillStyle = lamp;
      ctx.fillRect(0, 0, w, h);

      // Developer desk silhouette + glowing dual code monitors!
      ctx.fillStyle = '#451a03';
      ctx.fillRect(46, h - 54, w - 92, 54);
      // Monitor 1 & 2
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(105, h - 134, 128, 72);
      ctx.fillRect(252, h - 134, 128, 72);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(113, h - 126, 112, 56);
      ctx.fillStyle = '#818cf8';
      ctx.fillRect(260, h - 126, 112, 56);
      // Code lines on monitors
      ctx.fillStyle = '#e0f2fe';
      for (let i = 0; i < 4; i++) {
        ctx.fillRect(122, h - 116 + i * 11, 56 + (i % 2) * 28, 5);
        ctx.fillRect(270, h - 116 + i * 11, 48 + ((i + 1) % 2) * 32, 5);
      }

      // Crisp glass reflection diagonal + mullions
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
// 2. CRYSTAL TURQUOISE STYLIZED OCEAN SHADER (VORONOI CAUSTICS + FRESNEL + FOAM)
//    Zero polka-dot artifacts! Organic multi-directional swells, turquoise lagoon
//    caustic light webs, Fresnel sky reflection, sun glint & lacy coastal foam.
// =========================================================================
export function createCrystalOceanMaterial(islandHalf) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uIslandHalf: { value: islandHalf },
      uSunDir: { value: new THREE.Vector3(24, 34, 18).normalize() },
      uShallow: { value: new THREE.Color('#2dd4bf') }, // Luminous tropical turquoise lagoon
      uMidWater: { value: new THREE.Color('#0ea5e9') }, // Clear sunlit cerulean
      uDeep: { value: new THREE.Color('#035c91') }, // Deep coastal sapphire
      uSkyTint: { value: new THREE.Color('#fde6c4') }, // Golden-hour sky reflection tint
      uHorizon: { value: new THREE.Color('#f4c49c') }, // Seamless atmospheric horizon blend
    },
    vertexShader: `
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      uniform float uTime;

      float waveHeight(vec2 p, float t) {
        float w1 = sin(dot(p, vec2(0.16, 0.08)) + t * 1.45) * 0.10;
        float w2 = cos(dot(p, vec2(-0.11, 0.19)) + t * 1.15) * 0.08;
        float w3 = sin(dot(p, vec2(0.24, -0.21)) - t * 1.75) * 0.045;
        return w1 + w2 + w3;
      }

      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        float h = waveHeight(wp.xz, uTime);
        float eps = 0.6;
        float hx = waveHeight(wp.xz + vec2(eps, 0.0), uTime);
        float hz = waveHeight(wp.xz + vec2(0.0, eps), uTime);
        wp.y += h;
        vWorldPos = wp.xyz;
        vNormal = normalize(vec3((h - hx) / eps, 1.0, (h - hz) / eps));
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      varying vec3 vWorldPos;
      varying vec3 vNormal;
      uniform float uTime;
      uniform float uIslandHalf;
      uniform vec3 uSunDir;
      uniform vec3 uShallow;
      uniform vec3 uMidWater;
      uniform vec3 uDeep;
      uniform vec3 uSkyTint;
      uniform vec3 uHorizon;

      vec2 hash22(vec2 p) {
        p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
        return fract(sin(p) * 43758.5453);
      }

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float amp = 0.5;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 3; i++) {
          v += amp * vnoise(p);
          p = rot * p * 2.03;
          amp *= 0.5;
        }
        return v;
      }

      // True cellular Voronoi edge distance for authentic sunlit water caustic webs!
      float causticPattern(vec2 p, float t) {
        vec2 n = floor(p);
        vec2 f = fract(p);
        float md1 = 8.0;
        float md2 = 8.0;
        for (int j = -1; j <= 1; j++) {
          for (int i = -1; i <= 1; i++) {
            vec2 g = vec2(float(i), float(j));
            vec2 o = hash22(n + g);
            o = 0.5 + 0.42 * sin(t * 0.9 + 6.2831 * o);
            vec2 r = g + o - f;
            float d = dot(r, r);
            if (d < md1) {
              md2 = md1;
              md1 = d;
            } else if (d < md2) {
              md2 = d;
            }
          }
        }
        float edge = sqrt(md2) - sqrt(md1);
        return 1.0 - smoothstep(0.0, 0.19, edge);
      }

      void main() {
        // Organic perturbed signed distance to the sculpted island shoreline
        vec2 p = vWorldPos.xz;
        float coastNoise = (fbm(p * 0.085) - 0.5) * 2.4;
        vec2 q = abs(p) - vec2(uIslandHalf - 4.2);
        float distShore = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 4.2 + coastNoise;

        // Also create natural turquoise shallows around our two satellite ocean islets!
        float dIslet1 = length(p - vec2(47.5, -24.0)) - 5.2;
        float dIslet2 = length(p - vec2(-46.0, 22.0)) - 4.6;
        float dAnyShore = min(distShore, min(dIslet1, dIslet2));

        // Layered turquoise -> cerulean -> deep coastal sapphire gradient
        float shallowT = 1.0 - smoothstep(-0.5, 11.5, dAnyShore);
        float midT = 1.0 - smoothstep(7.0, 38.0, dAnyShore);
        vec3 col = mix(uDeep, uMidWater, midT);
        col = mix(col, uShallow, shallowT);

        // Two drifting caustic web layers shimmering in shallow & mid lagoon
        vec2 warp = vec2(fbm(p * 0.16 + uTime * 0.12), fbm(p * 0.16 - uTime * 0.1));
        float c1 = causticPattern(p * 0.26 + warp * 0.45 + vec2(uTime * 0.18, uTime * 0.11), uTime);
        float c2 = causticPattern(p * 0.38 - warp * 0.35 + vec2(-uTime * 0.14, uTime * 0.16), uTime * 1.1);
        float caustics = clamp((c1 * 0.65 + c2 * 0.45), 0.0, 1.0);
        float causticFade = (1.0 - smoothstep(4.0, 42.0, dAnyShore)) * (0.35 + shallowT * 0.65);
        col += vec3(0.45, 0.88, 0.92) * caustics * 0.24 * causticFade;

        // Micro-ripple normal perturbation for crisp organic sun shimmer & Fresnel
        float n1 = fbm(p * 0.52 + vec2(uTime * 0.32, uTime * 0.18));
        float n2 = fbm(p * 0.52 + vec2(-uTime * 0.24, uTime * 0.29) + 11.7);
        vec3 N = normalize(vNormal + vec3((n1 - 0.5) * 0.26, 0.0, (n2 - 0.5) * 0.26));
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 H = normalize(uSunDir + V);

        // Fresnel golden-sky bounce at grazing view angles
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.4);
        col = mix(col, uSkyTint, clamp(fresnel * 0.46, 0.0, 0.48));

        // Delicate high-frequency sun specular glints on wave crests
        float spec = pow(max(dot(N, H), 0.0), 96.0);
        col += vec3(1.0, 0.96, 0.86) * spec * 0.72 * (1.0 - smoothstep(25.0, 95.0, length(p)));

        // Organic lacy double shoreline surf foam ribbons lapping rhythmically!
        float waveLap = sin(uTime * 2.1 + fbm(p * 0.25) * 5.0) * 0.42;
        float foamEdge = 1.0 - smoothstep(0.0, 1.35, abs(dAnyShore - 0.65 - waveLap));
        float foamInner = 1.0 - smoothstep(-0.4, 0.95, dAnyShore);
        float foamOuter = 1.0 - smoothstep(0.0, 0.72, abs(dAnyShore - 2.85 - waveLap * 1.15));
        float foamNoise = smoothstep(0.32, 0.72, fbm(p * 0.65 - vec2(uTime * 0.25, uTime * 0.15)));
        float foamMask = clamp(foamInner * 0.78 + foamEdge * (0.45 + 0.55 * foamNoise) + foamOuter * foamNoise * 0.48, 0.0, 0.92);
        foamMask *= step(-1.1, dAnyShore);
        col = mix(col, vec3(0.99, 0.98, 0.96), foamMask);

        // Seamless warm atmospheric horizon mist matching Sky Dome
        float fogDist = length(p);
        float fogFactor = smoothstep(74.0, 165.0, fogDist);
        col = mix(col, uHorizon, fogFactor);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

// =========================================================================
// 3. GOLDEN-HOUR SKY DOME + DRIFTING LOW-POLY CLOUDS
// =========================================================================
export function createGoldenSkyDome(sunDir) {
  const skyGeo = new THREE.SphereGeometry(225, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTopColor: { value: new THREE.Color('#3b82f6') },
      uMidColor: { value: new THREE.Color('#93c5fd') },
      uHorizonColor: { value: new THREE.Color('#f4c49c') },
      uSunDir: { value: sunDir.clone().normalize() },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      varying vec3 vWorldDir;
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunDir;
      void main() {
        float h = clamp(vWorldDir.y, 0.0, 1.0);
        vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.32, h));
        col = mix(col, uTopColor, smoothstep(0.28, 0.85, h));
        float sunAmt = max(dot(normalize(vWorldDir), uSunDir), 0.0);
        col += vec3(1.0, 0.86, 0.62) * pow(sunAmt, 14.0) * 0.45;
        col += vec3(1.0, 0.97, 0.88) * smoothstep(0.996, 0.9992, sunAmt) * 0.85;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(skyGeo, skyMat);
}

export function addDriftingClouds(scene) {
  const clouds = [];
  const cloudMat = new THREE.MeshStandardMaterial({
    color: '#fffbf5',
    roughness: 0.95,
    metalness: 0.0,
    emissive: '#ffedd5',
    emissiveIntensity: 0.16,
  });
  const puffGeo = new THREE.IcosahedronGeometry(1, 1);
  const rand = rng(314);

  for (let i = 0; i < 12; i++) {
    const cg = new THREE.Group();
    const puffs = 3 + Math.floor(rand() * 3);
    for (let p = 0; p < puffs; p++) {
      const m = new THREE.Mesh(puffGeo, cloudMat);
      const s = 1.6 + rand() * 1.9;
      m.scale.set(s * 1.35, s * 0.62, s * 0.95);
      m.position.set((p - puffs * 0.5) * 2.1, (rand() - 0.5) * 0.6, (rand() - 0.5) * 1.4);
      cg.add(m);
    }
    const ang = (i / 12) * Math.PI * 2 + rand() * 0.35;
    const rad = 52 + rand() * 58;
    cg.position.set(Math.cos(ang) * rad, 24 + rand() * 12, Math.sin(ang) * rad);
    cg.rotation.y = rand() * Math.PI * 2;
    scene.add(cg);
    clouds.push({ group: cg, speed: 0.35 + rand() * 0.45, baseY: cg.position.y, phase: rand() * 6.28 });
  }
  return clouds;
}

// =========================================================================
// 4. ORGANIC COASTAL CLIFF BOULDERS, PALMS, SATELLITE ISLETS, PIER & SAILBOAT
// =========================================================================
export function addCoastalDioramaDetails(scene, islandHalf, addStaticCollider) {
  const rand = rng(512);
  const cliffRockMats = [
    new THREE.MeshStandardMaterial({ color: '#c87c52', roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: '#b46a45', roughness: 0.9 }),
    new THREE.MeshStandardMaterial({ color: '#d89d6f', roughness: 0.85 }),
    new THREE.MeshStandardMaterial({ color: '#9c7c66', roughness: 0.88 }),
  ];
  const rockGeo = new THREE.DodecahedronGeometry(1, 1);

  // Sculpt organic shoreline rocks hugging all 4 cliffs & corners so the island silhouette feels natural!
  const rockCountPerSide = 11;
  for (let side = 0; side < 4; side++) {
    for (let i = 0; i < rockCountPerSide; i++) {
      const t = -islandHalf + 2.5 + (i / (rockCountPerSide - 1)) * (islandHalf * 2 - 5);
      const jitter = (rand() - 0.5) * 1.8;
      let rx;
      let rz;
      if (side === 0) {
        rx = t + jitter;
        rz = -islandHalf - 0.75 - rand() * 1.2;
      } else if (side === 1) {
        rx = t + jitter;
        rz = islandHalf + 0.75 + rand() * 1.2;
      } else if (side === 2) {
        rx = -islandHalf - 0.75 - rand() * 1.2;
        rz = t + jitter;
      } else {
        // Leave gap on East shoreline around z = 14.5 for the Wooden Pier!
        if (Math.abs(t - 14.5) < 4.5) continue;
        rx = islandHalf + 0.75 + rand() * 1.2;
        rz = t + jitter;
      }
      const m = new THREE.Mesh(rockGeo, cliffRockMats[i % cliffRockMats.length]);
      const sx = 1.4 + rand() * 2.1;
      const sy = 0.7 + rand() * 1.15;
      const sz = 1.3 + rand() * 1.8;
      m.scale.set(sx, sy, sz);
      m.position.set(rx, -0.58 + sy * 0.25, rz);
      m.rotation.set(rand() * 0.5, rand() * Math.PI, rand() * 0.5);
      m.receiveShadow = true;
      scene.add(m);
    }
  }

  // ---- Helper: Curved Stylized Coastal Palm Tree
  const palmTrunkMat = new THREE.MeshStandardMaterial({ color: '#9b6b43', roughness: 0.86 });
  const palmFrondMat = new THREE.MeshStandardMaterial({ color: '#4d9b52', roughness: 0.72, side: THREE.DoubleSide });
  const coconutMat = new THREE.MeshStandardMaterial({ color: '#5c381e', roughness: 0.8 });

  function addPalmTree(x, z, scale = 1.0, leanAngle = 0, addCollider = true) {
    const pg = new THREE.Group();
    pg.position.set(x, 0, z);
    pg.rotation.y = leanAngle;
    pg.scale.setScalar(scale);

    // 5-segment gently arching trunk
    let curY = 0;
    let curX = 0;
    for (let s = 0; s < 5; s++) {
      const segH = 0.72;
      const rBot = 0.2 - s * 0.022;
      const rTop = 0.175 - s * 0.02;
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, segH, 7), palmTrunkMat);
      seg.position.set(curX + s * 0.09, curY + segH * 0.48, 0);
      seg.rotation.z = -0.09 * (s + 1);
      seg.castShadow = true;
      pg.add(seg);
      curX += Math.sin(0.09 * (s + 1)) * segH * 0.6;
      curY += segH * 0.92;
    }

    const crown = new THREE.Group();
    crown.position.set(curX + 0.34, curY + 0.08, 0);
    for (let c = 0; c < 3; c++) {
      const nut = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), coconutMat);
      const ca = (c / 3) * Math.PI * 2;
      nut.position.set(Math.cos(ca) * 0.16, -0.14, Math.sin(ca) * 0.16);
      crown.add(nut);
    }

    for (let f = 0; f < 6; f++) {
      const pivot = new THREE.Group();
      pivot.rotation.y = (f / 6) * Math.PI * 2 + 0.25;
      const frondA = new THREE.Mesh(new RoundedBoxGeometry(1.45, 0.07, 0.56, 2, 0.03), palmFrondMat);
      frondA.position.set(0.72, 0.14, 0);
      frondA.rotation.z = 0.2;
      frondA.castShadow = true;
      const frondB = new THREE.Mesh(new RoundedBoxGeometry(1.1, 0.06, 0.36, 2, 0.02), palmFrondMat);
      frondB.position.set(1.78, -0.14, 0);
      frondB.rotation.z = -0.42;
      frondB.castShadow = true;
      pivot.add(frondA, frondB);
      crown.add(pivot);
    }
    pg.add(crown);
    scene.add(pg);
    if (addCollider) addStaticCollider(x, z, 0.55 * scale);
  }

  // Scenic coastal palms framing the beach corners (clear of all roads & billboards!)
  const palmSpots = [
    [-33.2, -31.8, 1.15, 0.8],
    [32.6, -29.8, 1.2, 2.4],
    [33.0, 29.5, 1.15, -2.2],
    [-32.4, 29.8, 1.2, -0.7],
    [33.4, 19.6, 1.05, 3.0],
    [-33.4, 15.8, 1.0, 0.3],
    [18.8, -32.2, 1.08, 1.7],
    [-12.5, 31.8, 1.05, -1.4],
  ];
  palmSpots.forEach(([px, pz, sc, ang]) => addPalmTree(px, pz, sc, ang, true));

  // ---- Two Charming Satellite Islets in the Turquoise Lagoon
  function addOceanIslet(ix, iz, radius, hasLighthouse = false) {
    const ig = new THREE.Group();
    ig.position.set(ix, -0.65, iz);

    const sandBase = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.88, radius * 1.12, 0.85, 14),
      new THREE.MeshStandardMaterial({ color: '#ebd0a2', roughness: 0.88 }),
    );
    sandBase.position.y = 0.2;
    sandBase.receiveShadow = true;
    ig.add(sandBase);

    const grassCap = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.72, radius * 0.86, 0.45, 12),
      new THREE.MeshStandardMaterial({ color: '#7eb560', roughness: 0.85 }),
    );
    grassCap.position.y = 0.72;
    grassCap.receiveShadow = true;
    ig.add(grassCap);

    if (hasLighthouse) {
      // Cute striped miniature coastal lighthouse!
      const whiteM = new THREE.MeshStandardMaterial({ color: '#fffaf4', roughness: 0.4 });
      const redM = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.42 });
      const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.05, 1.6, 12), whiteM);
      b1.position.y = 1.65;
      const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.75, 1.1, 12), redM);
      b2.position.y = 2.95;
      const b3 = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.62, 1.0, 12), whiteM);
      b3.position.y = 3.95;
      const lantern = new THREE.Mesh(
        new THREE.CylinderGeometry(0.46, 0.46, 0.65, 12),
        new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#fbbf24', emissiveIntensity: 1.6 }),
      );
      lantern.position.y = 4.78;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.75, 12), redM);
      cap.position.y = 5.45;
      ig.add(b1, b2, b3, lantern, cap);
    }

    scene.add(ig);
    addPalmTree(ix + (hasLighthouse ? 1.8 : 0.3), iz + 0.5, 1.0, 0.5, false);
  }
  addOceanIslet(47.5, -24.0, 4.6, true);
  addOceanIslet(-46.0, 22.0, 4.1, false);

  // ---- Wooden Fishing Pier + Warm Pier Lanterns + Gently Bobbing Sailboat (East Shore)
  const pierGroup = new THREE.Group();
  pierGroup.position.set(islandHalf, 0, 14.5);
  const timberMat = new THREE.MeshStandardMaterial({ map: createWoodPlankTexture('#a46c43', '#7c4b29'), roughness: 0.82 });
  const darkPostMat = new THREE.MeshStandardMaterial({ color: '#6b4226', roughness: 0.88 });
  const lanternGlowMat = new THREE.MeshStandardMaterial({
    color: '#fef9c3',
    emissive: '#fbbf24',
    emissiveIntensity: 1.8,
    roughness: 0.2,
  });

  const deck = new THREE.Mesh(new RoundedBoxGeometry(8.4, 0.22, 3.2, 2, 0.04), timberMat);
  deck.position.set(4.1, -0.06, 0);
  deck.castShadow = true;
  deck.receiveShadow = true;
  pierGroup.add(deck);

  for (const px of [1.2, 4.2, 7.6]) {
    for (const pz of [-1.32, 1.32]) {
      const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 2.2, 10), darkPostMat);
      piling.position.set(px, -0.42, pz);
      piling.castShadow = true;
      pierGroup.add(piling);
    }
  }
  // End-of-pier warm lantern post
  const lPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.1, 8), darkPostMat);
  lPost.position.set(7.6, 1.0, -1.32);
  const lBulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), lanternGlowMat);
  lBulb.position.set(7.6, 2.12, -1.32);
  pierGroup.add(lPost, lBulb);
  scene.add(pierGroup);

  // Cute Stylized Bobbing Sailboat moored near the Pier!
  const boat = new THREE.Group();
  boat.position.set(islandHalf + 9.8, -0.45, 19.2);
  boat.rotation.y = -0.55;
  const hullMat = new THREE.MeshStandardMaterial({ color: '#fffaf4', roughness: 0.35 });
  const hullTrimMat = new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.32 });
  const sailMat = new THREE.MeshStandardMaterial({ color: '#fffbf0', roughness: 0.6, side: THREE.DoubleSide });

  const hull = new THREE.Mesh(new RoundedBoxGeometry(1.75, 0.65, 3.6, 3, 0.22), hullMat);
  hull.position.y = 0.15;
  hull.castShadow = true;
  const stripe = new THREE.Mesh(new RoundedBoxGeometry(1.82, 0.16, 3.45, 2, 0.06), hullTrimMat);
  stripe.position.y = 0.28;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 3.8, 8), darkPostMat);
  mast.position.set(0, 2.15, 0.1);
  const sailShape = new THREE.Shape();
  sailShape.moveTo(0, 0);
  sailShape.lineTo(0, 3.1);
  sailShape.quadraticCurveTo(1.25, 1.8, 1.65, 0.1);
  sailShape.closePath();
  const mainSail = new THREE.Mesh(new THREE.ShapeGeometry(sailShape), sailMat);
  mainSail.position.set(0.08, 0.85, 0.1);
  mainSail.rotation.y = Math.PI * 0.5;
  mainSail.castShadow = true;
  const pennant = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.55), new THREE.MeshStandardMaterial({ color: '#ef4444' }));
  pennant.position.set(0, 3.92, 0.35);
  boat.add(hull, stripe, mast, mainSail, pennant);
  scene.add(boat);

  return { boat };
}

// =========================================================================
// 5. COZY AVENUE STREETLAMPS, FLOWER CLUSTERS & FLOATING SUN MOTES
// =========================================================================
export function addStreetlampsAndFlora(scene, addStaticCollider) {
  const ironMat = new THREE.MeshStandardMaterial({ color: '#27272a', roughness: 0.42, metalness: 0.65 });
  const warmGlassMat = new THREE.MeshStandardMaterial({
    color: '#fef9c3',
    emissive: '#fbbf24',
    emissiveIntensity: 1.75,
    roughness: 0.15,
  });

  const lampCoords = [
    [-3.6, -7.2],
    [4.4, -7.2],
    [9.8, -1.6],
    [-9.8, -1.6],
    [-3.6, 10.6],
    [4.0, 10.6],
    [-16.4, -10.8],
  ];

  lampCoords.forEach(([lx, lz]) => {
    const lg = new THREE.Group();
    lg.position.set(lx, 0, lz);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.35, 8), ironMat);
    base.position.y = 0.175;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 3.05, 8), ironMat);
    pole.position.y = 1.7;
    pole.castShadow = true;
    const arm = new THREE.Mesh(new RoundedBoxGeometry(0.55, 0.08, 0.08, 2, 0.02), ironMat);
    arm.position.set(0.22, 3.15, 0);
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.11, 0.32, 6), warmGlassMat);
    lantern.position.set(0.45, 2.95, 0);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.16, 6), ironMat);
    cap.position.set(0.45, 3.18, 0);
    lg.add(base, pole, arm, lantern, cap);
    scene.add(lg);
    addStaticCollider(lx, lz, 0.34);
  });

  // Lush low-poly flowering shrubs scattered naturally across the sunlit meadow!
  const bushMats = [
    new THREE.MeshStandardMaterial({ color: '#5fa052', roughness: 0.8 }),
    new THREE.MeshStandardMaterial({ color: '#72b45c', roughness: 0.8 }),
    new THREE.MeshStandardMaterial({ color: '#4c8b4f', roughness: 0.82 }),
  ];
  const flowerColors = ['#fb7185', '#fbbf24', '#f8fafc', '#c084fc'];
  const flowerMats = flowerColors.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 }));
  const bushGeo = new THREE.IcosahedronGeometry(0.55, 1);
  const bloomGeo = new THREE.SphereGeometry(0.11, 6, 6);

  const bushCoords = [
    [-9.5, 4.2, 0.9],
    [-11.4, -2.5, 1.05],
    [10.8, -5.2, 0.95],
    [11.4, 5.4, 1.1],
    [-16.2, 6.6, 1.0],
    [17.5, -6.5, 1.1],
    [17.8, 7.6, 0.95],
    [-14.5, 18.8, 1.15],
    [12.8, 17.5, 1.05],
    [-3.2, 24.5, 0.9],
    [3.6, 24.5, 0.95],
    [-25.5, -9.2, 1.05],
    [-13.2, -26.5, 1.1],
    [14.2, -26.8, 1.0],
  ];

  const rand = rng(888);
  bushCoords.forEach(([bx, bz, sc], idx) => {
    const bg = new THREE.Group();
    bg.position.set(bx, 0, bz);
    bg.scale.setScalar(sc);
    for (let k = 0; k < 3; k++) {
      const puff = new THREE.Mesh(bushGeo, bushMats[(idx + k) % bushMats.length]);
      puff.position.set((k - 1) * 0.36, 0.34 + (k === 1 ? 0.14 : 0), (rand() - 0.5) * 0.28);
      puff.scale.setScalar(k === 1 ? 1.05 : 0.78);
      puff.castShadow = true;
      puff.receiveShadow = true;
      bg.add(puff);
    }
    // Delicate wildflower blooms on top of each shrub
    const fMat = flowerMats[idx % flowerMats.length];
    for (let f = 0; f < 4; f++) {
      const fl = new THREE.Mesh(bloomGeo, fMat);
      fl.position.set((rand() - 0.5) * 0.9, 0.62 + rand() * 0.25, (rand() - 0.5) * 0.55);
      bg.add(fl);
    }
    scene.add(bg);
  });

  // Gentle Warm Floating Sun Motes / Fireflies over the island
  const moteCount = 65;
  const motePos = new Float32Array(moteCount * 3);
  const motePhases = new Float32Array(moteCount);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = (rand() - 0.5) * 62;
    motePos[i * 3 + 1] = 1.2 + rand() * 5.8;
    motePos[i * 3 + 2] = (rand() - 0.5) * 62;
    motePhases[i] = rand() * Math.PI * 2;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({
    color: '#fef3c7',
    size: 0.24,
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  scene.add(motes);

  return { motes, motePos, motePhases };
}
