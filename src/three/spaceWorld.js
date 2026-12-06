// 3D Heavy-Lift Rocket Launch Complex + AAA 60 FPS Outer Space Galaxy & MK-XII Valkyrie Starfighter
// Separate THREE.Scene for Space so Earth has 0 space overhead and Space renders at ~65 draw calls / 60 FPS!

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { canvasTex, rng } from './kit.js';

// =========================================================================
// 1. DOMAIN-WARPED SPHERICAL FBM, RIDGED NOISE, COSMIC ENVMAP & PLANET MAPS
// =========================================================================
function hash3(x, y, z) {
  const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453123;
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
    freq *= 2.07;
    amp *= 0.5;
  }
  return v;
}

function ridged3(x, y, z, octaves = 3) {
  let v = 0;
  let amp = 0.54;
  let freq = 1.0;
  for (let i = 0; i < octaves; i++) {
    const n = 1.0 - Math.abs(noise3(x * freq, y * freq, z * freq) * 2.0 - 1.0);
    v += amp * n * n;
    freq *= 2.12;
    amp *= 0.48;
  }
  return v;
}

function warpedFbm3(x, y, z, octaves = 4, warp = 0.48) {
  const wx = fbm3(x + 1.7, y + 9.2, z - 3.4, 2) - 0.5;
  const wy = fbm3(x - 5.1, y + 2.8, z + 6.1, 2) - 0.5;
  const wz = fbm3(x + 8.3, y - 4.6, z + 1.9, 2) - 0.5;
  return fbm3(x + wx * warp, y + wy * warp, z + wz * warp, octaves);
}

// Lightweight 64x32 Equirectangular Cosmic IBL Reflection Map (Works on BOTH Desktop & Mobile at ~0 GPU cost!)
function createCosmicEnvTexture() {
  const w = 64;
  const h = 32;
  const data = new Uint8Array(w * h * 4);
  const sunDir = new THREE.Vector3(-0.28, 0.32, -0.9).normalize();
  const dir = new THREE.Vector3();

  for (let y = 0; y < h; y++) {
    const v = (y + 0.5) / h;
    const phi = v * Math.PI;
    const sinP = Math.sin(phi);
    const cosP = Math.cos(phi);
    for (let x = 0; x < w; x++) {
      const u = (x + 0.5) / w;
      const theta = u * Math.PI * 2;
      dir.set(sinP * Math.cos(theta), cosP, sinP * Math.sin(theta));
      const sunDot = Math.max(0, dir.dot(sunDir));
      const band = Math.exp(-Math.abs(dir.y * 0.8 + dir.x * 0.3) * 3.2);
      const sunSpec = Math.pow(sunDot, 14) * 1.35 + Math.pow(sunDot, 3) * 0.35;

      const r = Math.min(255, Math.round((0.08 + band * 0.16 + sunSpec * 1.0) * 255));
      const g = Math.min(255, Math.round((0.14 + band * 0.28 + sunSpec * 0.88) * 255));
      const b = Math.min(255, Math.round((0.28 + band * 0.46 + sunSpec * 0.65) * 255));
      const idx = (y * w + x) * 4;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

// Sculpted Double-Terminated Hexagonal Quartz Crystal Geometry (Real 6-sided crown + prism + pavilion!)
function buildHexCrystalGeometry(radius = 1.0, totalHeight = 3.6, waistRatio = 0.46) {
  const sides = 6;
  const halfH = totalHeight * 0.5;
  const waistH = halfH * waistRatio;
  const positions = [];
  const pushTri = (ax, ay, az, bx, by, bz, cx, cy, cz) => {
    positions.push(ax, ay, az, bx, by, bz, cx, cy, cz);
  };

  for (let i = 0; i < sides; i++) {
    const a0 = (i / sides) * Math.PI * 2;
    const a1 = ((i + 1) / sides) * Math.PI * 2;
    const r0 = radius * (i % 2 === 0 ? 1.0 : 0.92);
    const r1 = radius * ((i + 1) % 2 === 0 ? 1.0 : 0.92);
    const x0 = Math.cos(a0) * r0;
    const z0 = Math.sin(a0) * r0;
    const x1 = Math.cos(a1) * r1;
    const z1 = Math.sin(a1) * r1;

    // Top pyramid crown termination
    pushTri(0, halfH, 0, x1, waistH, z1, x0, waistH, z0);
    // Hexagonal prism body (2 triangles per facet)
    pushTri(x0, waistH, z0, x1, waistH, z1, x1, -waistH, z1);
    pushTri(x0, waistH, z0, x1, -waistH, z1, x0, -waistH, z0);
    // Bottom pyramid pavilion termination
    pushTri(0, -halfH, 0, x0, -waistH, z0, x1, -waistH, z1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

// =========================================================================
// 1B. PURE 3D OBJECT-SPACE GLSL PLANETARY SHADER ENGINE (INFINITE 4K DETAIL,
//     ZERO POLE PINCHING, ZERO CPU TEXTURE LOOP, REAL ATMOSPHERIC SCATTERING!)
// =========================================================================
const PLANET_GLSL_COMMON = `
  float pHash(vec3 p) {
    p = fract(p * vec3(443.8975, 441.4234, 437.1953));
    p += dot(p, p.yzx + 19.19);
    return fract((p.x + p.y) * p.z);
  }

  vec3 pHash3(vec3 p) {
    p = vec3(
      dot(p, vec3(127.1, 311.7, 74.7)),
      dot(p, vec3(269.5, 183.3, 246.1)),
      dot(p, vec3(113.5, 271.9, 124.6))
    );
    return fract(sin(p) * 43758.5453123);
  }

  float pNoise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(pHash(i + vec3(0,0,0)), pHash(i + vec3(1,0,0)), f.x),
          mix(pHash(i + vec3(0,1,0)), pHash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(pHash(i + vec3(0,0,1)), pHash(i + vec3(1,0,1)), f.x),
          mix(pHash(i + vec3(0,1,1)), pHash(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  float pFbm(vec3 p) {
    float v = 0.0;
    float a = 0.52;
    for (int i = 0; i < 4; i++) {
      v += a * pNoise(p);
      p = p * 2.07 + vec3(1.3, -0.9, 0.7);
      a *= 0.5;
    }
    return v;
  }

  float pRidged(vec3 p) {
    float v = 0.0;
    float a = 0.54;
    for (int i = 0; i < 3; i++) {
      float n = 1.0 - abs(pNoise(p) * 2.0 - 1.0);
      v += a * n * n;
      p = p * 2.14 + vec3(-0.7, 1.4, 0.5);
      a *= 0.48;
    }
    return v;
  }

  // Ultra-fast 8-cell 3D Voronoi returning vec2(d1 nearest center, d2 second nearest)
  vec2 pVoronoi8(vec3 p) {
    vec3 b = floor(p - 0.5);
    float d1 = 8.0;
    float d2 = 8.0;
    for (int oz = 0; oz <= 1; oz++) {
      for (int oy = 0; oy <= 1; oy++) {
        for (int ox = 0; ox <= 1; ox++) {
          vec3 o = vec3(float(ox), float(oy), float(oz));
          vec3 cell = b + o;
          vec3 c = cell + 0.5 + (pHash3(cell) - 0.5) * 0.78;
          vec3 diff = p - c;
          float d = sqrt(dot(diff, diff));
          if (d < d1) {
            d2 = d1;
            d1 = d;
          } else if (d < d2) {
            d2 = d;
          }
        }
      }
    }
    return vec2(d1, d2);
  }
`;

const PLANET_VERT_SHADER = `
  varying vec3 vObjPos;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  void main() {
    vObjPos = normalize(position);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

function createEarthPlanetMaterial(sunDir) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uSunDir: { value: sunDir.clone().normalize() },
      uTime: { value: 0 },
    },
    vertexShader: PLANET_VERT_SHADER,
    fragmentShader: `
      uniform vec3 uSunDir;
      uniform float uTime;
      varying vec3 vObjPos;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      ${PLANET_GLSL_COMMON}

      float earthHeight(vec3 p) {
        vec3 q = p * 1.24 + vec3(2.4, -1.1, 3.2);
        vec3 w = vec3(pFbm(q + 1.9), pFbm(q - 3.7), pFbm(q + 5.1)) - 0.5;
        float plate = pFbm(q + w * 1.05);
        float cordillera = pRidged(p * 6.8 + w * 1.5);
        float fine = pFbm(p * 17.5);
        return plate * 0.76 + cordillera * 0.17 + fine * 0.07;
      }

      float cloudDensity(vec3 p, float t) {
        float ang = t * 0.018;
        float ca = cos(ang);
        float sa = sin(ang);
        vec3 cp = vec3(p.x * ca - p.z * sa, p.y, p.x * sa + p.z * ca);
        vec3 w = vec3(pFbm(cp * 2.6 + 4.0), pFbm(cp * 2.6 - 2.0), pFbm(cp * 2.6 + 1.2)) - 0.5;
        float c1 = pFbm(cp * 3.2 + w * 1.15);
        float c2 = pRidged(cp * 8.2 + w * 0.8);
        return smoothstep(0.53, 0.79, c1 * 0.74 + c2 * 0.26);
      }

      void main() {
        vec3 p = normalize(vObjPos);
        vec3 N0 = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float lat = abs(p.y);

        float elev = earthHeight(p);
        float seaLevel = 0.532; // ~71% deep sapphire ocean, ~29% realistic massive continents!
        float landMask = smoothstep(seaLevel - 0.008, seaLevel + 0.010, elev);
        float hLand = clamp((elev - seaLevel) * 4.4, 0.0, 1.0);

        // Analytical 3D mountain normal perturbation on continents
        float eps = 0.006;
        vec3 t1 = normalize(cross(N0, abs(N0.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
        vec3 t2 = cross(N0, t1);
        float dh1 = earthHeight(normalize(p + t1 * eps)) - elev;
        float dh2 = earthHeight(normalize(p + t2 * eps)) - elev;
        vec3 N = normalize(N0 - (t1 * dh1 + t2 * dh2) * (16.0 * landMask));

        // Deep Mariana-Sapphire Ocean -> Narrow Continental Shelf
        float depth = clamp((seaLevel - elev) * 5.8, 0.0, 1.0);
        vec3 abyssCol = vec3(0.010, 0.038, 0.125);
        vec3 openSeaCol = vec3(0.024, 0.108, 0.265);
        vec3 reefCol = vec3(0.045, 0.30, 0.42);
        vec3 oceanCol = mix(openSeaCol, abyssCol, smoothstep(0.12, 0.82, depth));
        oceanCol = mix(reefCol, oceanCol, smoothstep(0.0, 0.09, depth));

        // Photorealistic Satellite Biomes (Boreal/Rainforest, Steppe, Sahara Ochre, Granite, Alpine Snow)
        float moisture = pFbm(p * 3.6 + vec3(7.2, 1.1, -4.4));
        float ridge = pRidged(p * 8.5);
        vec3 forestCol = vec3(0.045, 0.148, 0.062);
        vec3 steppeCol = vec3(0.155, 0.215, 0.088);
        vec3 desertCol = vec3(0.58, 0.44, 0.27);
        vec3 rockCol = vec3(0.24, 0.21, 0.19);
        vec3 snowCol = vec3(0.92, 0.95, 0.98);

        vec3 landCol = mix(forestCol, steppeCol, smoothstep(0.35, 0.68, moisture));
        float desertZone = smoothstep(0.50, 0.66, moisture) * (1.0 - smoothstep(0.10, 0.46, abs(lat - 0.24)));
        landCol = mix(landCol, desertCol, desertZone * 0.92);
        float mtnFactor = clamp(hLand * 0.65 + ridge * 0.42, 0.0, 1.0);
        landCol = mix(landCol, rockCol, smoothstep(0.52, 0.70, mtnFactor));
        landCol = mix(landCol, snowCol, smoothstep(0.74, 0.88, mtnFactor));

        vec3 albedo = mix(oceanCol, landCol, landMask);

        // Polar Ice Caps (Antarctica & Arctic sea-ice pack)
        float fineIce = pFbm(p * 14.0);
        float polarMask = smoothstep(0.82 - (fineIce - 0.5) * 0.12, 0.88 - (fineIce - 0.5) * 0.12, lat);
        albedo = mix(albedo, vec3(0.91, 0.95, 0.99), polarMask);

        // Dual-Layer Cyclone Clouds + Cloud Shadows cast onto surface!
        float clouds = cloudDensity(p, uTime);
        float cloudShadow = cloudDensity(normalize(p + uSunDir * 0.022), uTime);
        albedo *= 1.0 - cloudShadow * 0.48;

        // Day/Night Illumination + Rayleigh Sunset Terminator + Mirror Ocean Sun-Glint!
        float ndl = dot(N, uSunDir);
        float ndlSmooth = dot(N0, uSunDir);
        float dayLight = smoothstep(-0.10, 0.18, ndlSmooth) * (0.14 + max(0.0, ndl) * 1.12);
        float sunsetBand = exp(-pow((ndlSmooth - 0.01) * 7.2, 2.0));
        vec3 sunTint = mix(vec3(1.0, 0.98, 0.95), vec3(1.0, 0.42, 0.16), sunsetBand * 0.72);

        vec3 col = albedo * dayLight * sunTint;

        // Specular Solar Glint strictly on open ocean water!
        vec3 H = normalize(uSunDir + V);
        float oceanMask = (1.0 - landMask) * (1.0 - polarMask) * (1.0 - clouds * 0.88);
        float spec = pow(max(dot(N0, H), 0.0), 84.0) * 0.95 + pow(max(dot(N0, H), 0.0), 18.0) * 0.16;
        col += vec3(1.0, 0.94, 0.80) * spec * oceanMask * smoothstep(-0.02, 0.25, ndlSmooth);

        // sunlit 3D Cloud Tops (tinted warm crimson-gold along sunset terminator!)
        vec3 cloudLit = mix(vec3(0.96, 0.98, 1.0), vec3(1.0, 0.48, 0.22), sunsetBand * 0.82);
        float cloudIllum = smoothstep(-0.14, 0.22, ndlSmooth) * (0.22 + max(0.0, ndlSmooth) * 0.95);
        col = mix(col, cloudLit * cloudIllum, clouds * 0.9);

        // Night-Side Golden Megacity Clusters & Highway Filaments!
        float nightMask = smoothstep(0.08, -0.22, ndlSmooth);
        if (nightMask > 0.01 && landMask > 0.45 && polarMask < 0.2 && lat < 0.70) {
          float urbanHub = smoothstep(0.56, 0.78, pFbm(p * 26.0 + 3.1));
          vec2 vCity = pVoronoi8(p * 22.0);
          float roads = (1.0 - smoothstep(0.01, 0.055, vCity.y - vCity.x)) * smoothstep(0.46, 0.65, pFbm(p * 12.0));
          float sparkle = 0.55 + 0.45 * pHash(floor(p * 190.0));
          float cityGlow = (urbanHub * 1.15 + roads * 0.65) * sparkle * (1.0 - clouds * 0.65);
          col += vec3(1.0, 0.74, 0.30) * cityGlow * nightMask * 1.45;
        }

        // Rayleigh Blue Atmospheric Scattering Limb
        float fres = pow(1.0 - max(dot(N0, V), 0.0), 3.4);
        vec3 atmoCol = mix(vec3(0.18, 0.58, 1.0), vec3(1.0, 0.42, 0.18), sunsetBand * 0.65);
        col += atmoCol * fres * (0.22 + 0.78 * smoothstep(-0.35, 0.35, ndlSmooth));

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

function createSaturnPlanetMaterial(sunDir, planetPos, ringNormal) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uSunDir: { value: sunDir.clone().normalize() },
      uPlanetPos: { value: planetPos.clone() },
      uRingNormal: { value: ringNormal.clone().normalize() },
      uTime: { value: 0 },
    },
    vertexShader: PLANET_VERT_SHADER,
    fragmentShader: `
      uniform vec3 uSunDir;
      uniform vec3 uPlanetPos;
      uniform vec3 uRingNormal;
      uniform float uTime;
      varying vec3 vObjPos;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      ${PLANET_GLSL_COMMON}

      void main() {
        vec3 p = normalize(vObjPos);
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float lat = p.y;

        // Counter-flowing zonal ammonia jet streams!
        float zoneFlow = sin(lat * 22.0) * uTime * 0.035;
        float ca = cos(zoneFlow);
        float sa = sin(zoneFlow);
        vec3 sp = vec3(p.x * ca - p.z * sa, p.y, p.x * sa + p.z * ca);

        float eddy = pFbm(vec3(sp.x * 4.5, lat * 16.0, sp.z * 4.5));
        float fineCurl = pRidged(vec3(sp.x * 9.5, lat * 28.0, sp.z * 9.5));
        float bandCoord = lat * 14.5 + (eddy - 0.5) * 1.35 + (fineCurl - 0.5) * 0.32;

        float b1 = 0.5 + 0.5 * sin(bandCoord * 2.2);
        float b2 = 0.5 + 0.5 * cos(bandCoord * 5.4 + eddy * 2.5);
        float b3 = 0.5 + 0.5 * sin(bandCoord * 11.0);

        vec3 cream = vec3(0.95, 0.89, 0.74);
        vec3 gold = vec3(0.84, 0.68, 0.44);
        vec3 sienna = vec3(0.62, 0.45, 0.29);
        vec3 polarSlate = vec3(0.30, 0.38, 0.52);

        vec3 albedo = mix(sienna, gold, b1);
        albedo = mix(albedo, cream, b2 * 0.62 + b3 * 0.18);

        // Authentic NASA Cassini North-Pole Hexagonal Jet-Stream Vortex!
        float lon = atan(sp.z, sp.x);
        float polarR = length(sp.xz);
        float hexWall = 0.36 + 0.028 * cos(lon * 6.0 + uTime * 0.12);
        float hexRing = exp(-pow((polarR - hexWall) * 28.0, 2.0)) * step(0.7, lat);
        float inHex = smoothstep(hexWall + 0.04, hexWall - 0.06, polarR) * step(0.7, lat);
        albedo = mix(albedo, polarSlate, smoothstep(0.68, 0.95, abs(lat)) * 0.78 + inHex * 0.55);
        albedo = mix(albedo, vec3(0.45, 0.78, 0.92), hexRing * 0.65);

        // Great Equatorial Anticyclonic White Storm Oval
        float storm = exp(-(pow((lat - 0.18) * 11.0, 2.0) + pow((sp.x - 0.68) * 5.2, 2.0))) * step(0.0, sp.z + 0.5);
        albedo = mix(albedo, vec3(0.99, 0.96, 0.90), storm * 0.75);

        // Real-Time Cassini Ring Shadow Cast Across Saturn's Cloud Tops!
        float ringShadow = 1.0;
        vec3 rel = vWorldPos - uPlanetPos;
        float denom = dot(uSunDir, uRingNormal);
        if (abs(denom) > 0.005) {
          float tRay = -dot(rel, uRingNormal) / denom;
          if (tRay > 0.0) {
            vec3 hit = rel + uSunDir * tRay;
            float rHit = length(hit);
            if (rHit > 11.2 && rHit < 22.8) {
              float rt = (rHit - 11.2) / (22.8 - 11.2);
              float cassiniGap = smoothstep(0.59, 0.618, rt) * (1.0 - smoothstep(0.662, 0.692, rt));
              float ringlets = 0.6 + 0.4 * sin(rt * 95.0);
              float dens = (1.0 - cassiniGap * 0.92) * smoothstep(0.0, 0.12, rt) * (1.0 - smoothstep(0.92, 1.0, rt));
              ringShadow = 1.0 - dens * (0.52 + 0.26 * ringlets);
            }
          }
        }

        float ndl = dot(N, uSunDir);
        float diff = smoothstep(-0.14, 0.24, ndl) * (0.12 + max(0.0, ndl) * 1.06);
        // Subtle gas-giant limb darkening + warm golden atmospheric scatter
        float viewDot = max(dot(N, V), 0.0);
        float limbDark = mix(0.68, 1.05, pow(viewDot, 0.42));
        float rim = pow(1.0 - viewDot, 3.8);

        vec3 col = albedo * diff * ringShadow * limbDark;
        col += vec3(0.98, 0.82, 0.48) * rim * 0.34 * smoothstep(-0.25, 0.35, ndl);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

function createMarsPlanetMaterial(sunDir) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uSunDir: { value: sunDir.clone().normalize() },
      uTime: { value: 0 },
    },
    vertexShader: PLANET_VERT_SHADER,
    fragmentShader: `
      uniform vec3 uSunDir;
      uniform float uTime;
      varying vec3 vObjPos;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      ${PLANET_GLSL_COMMON}

      float marsRelief(vec3 p) {
        float warp = pFbm(p * 3.2 + 1.7) - 0.5;
        vec3 wp = p + warp * 0.22;
        // Authentic Martian dichotomy: heavily cratered southern/ancient highlands vs smoother volcanic plains!
        float highlands = smoothstep(0.28, 0.68, pFbm(p * 1.75 - vec3(0.8, 1.4, -2.1)));

        vec2 cBig = pVoronoi8(wp * 3.5);
        float cr1 = (-smoothstep(0.34, 0.05, cBig.x) * 0.24 + exp(-pow((cBig.x - 0.35) * 16.0, 2.0)) * 0.10) * (0.35 + 0.65 * highlands);
        vec2 cMed = pVoronoi8(wp * 8.0 + 4.3);
        float cr2 = (-smoothstep(0.32, 0.06, cMed.x) * 0.13 + exp(-pow((cMed.x - 0.33) * 18.0, 2.0)) * 0.055) * (0.25 + 0.75 * highlands);
        vec2 cSmall = pVoronoi8(p * 18.0 - 2.1);
        float cr3 = -smoothstep(0.30, 0.06, cSmall.x) * 0.045;

        // Valles Marineris Grand Tectonic Rift Chasm
        float rift = exp(-pow((p.y - 0.04 + warp * 0.16) * 14.0, 2.0)) * exp(-pow((p.z - 0.72) * 2.9, 2.0));
        // Olympus Mons Shield Volcano + Summit Caldera
        float dOlym = length(p - normalize(vec3(-0.62, 0.30, 0.72)));
        float olym = pow(max(0.0, 1.0 - dOlym / 0.40), 1.6) * 0.44 - smoothstep(0.08, 0.02, dOlym) * 0.22;

        float base = pFbm(wp * 2.6) * 0.55 + pRidged(p * 6.8) * 0.26 + pFbm(p * 20.0) * 0.12;
        return base + cr1 + cr2 + cr3 + olym - rift * 0.56;
      }

      void main() {
        vec3 p = normalize(vObjPos);
        vec3 N0 = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float lat = abs(p.y);

        float h = marsRelief(p);
        float eps = 0.0055;
        vec3 t1 = normalize(cross(N0, abs(N0.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
        vec3 t2 = cross(N0, t1);
        float dh1 = marsRelief(normalize(p + t1 * eps)) - h;
        float dh2 = marsRelief(normalize(p + t2 * eps)) - h;
        vec3 N = normalize(N0 - (t1 * dh1 + t2 * dh2) * 19.0);

        // Dark Volcanic Syrtis Major Basalt Seas vs Bright Iron-Oxide Ochre Highlands
        float maria = smoothstep(0.48, 0.24, pFbm(p * 2.5 + vec3(1.2, -2.4, 3.1)));
        vec3 basaltDark = vec3(0.18, 0.11, 0.09);
        vec3 rustMid = vec3(0.62, 0.24, 0.12);
        vec3 ochreBright = vec3(0.86, 0.46, 0.24);

        vec3 albedo = mix(rustMid, ochreBright, clamp(h * 0.85 + 0.15, 0.0, 1.0));
        albedo = mix(albedo, basaltDark, maria * 0.72);

        // Spiral-Troughed Polar CO2 & Water-Ice Caps
        float spiral = sin(atan(p.z, p.x) * 4.0 + lat * 28.0) * 0.02;
        float cap = smoothstep(0.87 + spiral, 0.92 + spiral, lat);
        albedo = mix(albedo, vec3(0.95, 0.90, 0.86), cap);

        // Subtle drifting high-altitude golden dust wisps
        float dust = smoothstep(0.60, 0.85, pFbm(p * 4.5 + vec3(uTime * 0.02, 0.0, -uTime * 0.015)));
        albedo = mix(albedo, vec3(0.90, 0.58, 0.34), dust * 0.22);

        float ndl = dot(N, uSunDir);
        float ndl0 = dot(N0, uSunDir);
        float diff = smoothstep(-0.12, 0.15, ndl0) * (0.10 + max(0.0, ndl) * 1.18);
        vec3 col = albedo * diff;

        // Butterscotch-Salmon Rayleigh Martian Dust Limb Scattering
        float fres = pow(1.0 - max(dot(N0, V), 0.0), 3.2);
        col += vec3(0.96, 0.52, 0.26) * fres * 0.42 * smoothstep(-0.3, 0.35, ndl0);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

function createNeptunePlanetMaterial(sunDir) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uSunDir: { value: sunDir.clone().normalize() },
      uTime: { value: 0 },
    },
    vertexShader: PLANET_VERT_SHADER,
    fragmentShader: `
      uniform vec3 uSunDir;
      uniform float uTime;
      varying vec3 vObjPos;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      ${PLANET_GLSL_COMMON}

      void main() {
        vec3 p = normalize(vObjPos);
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float lat = p.y;

        // Supersonic 2,100 km/h Methane-Ice Wind Bands + Streaky Cirrus!
        float flow = uTime * 0.06 * (0.6 + 0.4 * cos(lat * 10.0));
        float ca = cos(flow);
        float sa = sin(flow);
        vec3 np = vec3(p.x * ca - p.z * sa, p.y, p.x * sa + p.z * ca);

        float turb = pFbm(vec3(np.x * 3.8, lat * 15.0, np.z * 3.8));
        float band = 0.5 + 0.5 * sin(lat * 18.0 + turb * 3.2);
        float streaks = smoothstep(0.66, 0.88, pFbm(vec3(np.x * 5.0, lat * 32.0, np.z * 5.0)));

        vec3 deepAbyss = vec3(0.02, 0.09, 0.32);
        vec3 cobaltIce = vec3(0.05, 0.36, 0.82);
        vec3 cyanMethane = vec3(0.10, 0.74, 0.96);
        vec3 albedo = mix(deepAbyss, cobaltIce, band);
        albedo = mix(albedo, cyanMethane, turb * 0.52);

        // Neptune's Great Dark Vortex + Bright White Companion Methane Clouds!
        float dSpot = length(vec2((lat + 0.22) * 4.2, (np.z - 0.75) * 2.4)) * (1.6 - step(0.0, np.x) * 0.6);
        float darkVortex = smoothstep(0.45, 0.12, dSpot);
        float companion = exp(-pow((dSpot - 0.42) * 14.0, 2.0)) * 0.85;
        albedo = mix(albedo, vec3(0.01, 0.04, 0.18), darkVortex * 0.78);
        albedo = mix(albedo, vec3(0.92, 0.98, 1.0), clamp(streaks * 0.58 + companion, 0.0, 0.92));

        float ndl = dot(N, uSunDir);
        float diff = smoothstep(-0.16, 0.24, ndl) * (0.15 + max(0.0, ndl) * 1.08);
        vec3 col = albedo * diff;

        // Night-Side Bioluminescent Diamond-Rain Ionized Storm Veins!
        float nightMask = smoothstep(0.12, -0.25, ndl);
        if (nightMask > 0.01) {
          vec2 vCrack = pVoronoi8(np * 9.5);
          float vein = 1.0 - smoothstep(0.008, 0.055, vCrack.y - vCrack.x);
          float pulse = 0.55 + 0.45 * sin(uTime * 3.2 + vCrack.x * 12.0);
          col += vec3(0.16, 0.88, 1.0) * vein * pulse * nightMask * 0.95;
        }

        float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
        col += vec3(0.18, 0.82, 1.0) * fres * 0.55;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

function createPyrosLavaPlanetMaterial(sunDir) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uSunDir: { value: sunDir.clone().normalize() },
      uTime: { value: 0 },
    },
    vertexShader: PLANET_VERT_SHADER,
    fragmentShader: `
      uniform vec3 uSunDir;
      uniform float uTime;
      varying vec3 vObjPos;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      ${PLANET_GLSL_COMMON}

      void main() {
        vec3 p = normalize(vObjPos);
        vec3 N0 = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);

        // Strong organic domain-warped tectonic plates + active magma oceans vs cooled basalt continents!
        vec3 warp = vec3(pFbm(p * 2.6 + 1.2), pFbm(p * 2.6 - 2.4), pFbm(p * 2.6 + 4.5)) - 0.5;
        float volcanicSea = smoothstep(0.56, 0.76, pFbm(p * 1.65 + warp * 0.8 + vec3(2.1, -1.3, 0.8)));
        float activeProvince = smoothstep(0.26, 0.68, pFbm(p * 2.2 - vec3(1.5, 0.7, -2.8)));

        vec2 vMajor = pVoronoi8(p * 3.6 + warp * 1.45);
        vec2 vMinor = pVoronoi8(p * 8.8 - warp * 1.15);

        float river = (1.0 - smoothstep(0.012, 0.11 * (0.45 + 0.75 * activeProvince), vMajor.y - vMajor.x)) * (0.28 + 0.72 * activeProvince);
        float fissure = (1.0 - smoothstep(0.006, 0.048, vMinor.y - vMinor.x)) * activeProvince * 0.58;
        float lavaMask = clamp(max(volcanicSea * 0.92, max(river, fissure)), 0.0, 1.0);

        float crustRough = pRidged(p * 12.0 + warp * 1.2);
        vec3 N = normalize(N0 + warp * 0.42 * (1.0 - lavaMask));

        vec3 obsidian = mix(vec3(0.038, 0.035, 0.042), vec3(0.19, 0.14, 0.12), crustRough);
        float ndl = dot(N, uSunDir);
        float diff = smoothstep(-0.12, 0.22, ndl) * (0.12 + max(0.0, ndl) * 1.15);
        vec3 crustLit = obsidian * diff;

        // Animated churning molten lava lakes & branching magma rivers
        float magmaFlow = pFbm(p * 15.0 + vec3(uTime * 0.14, -uTime * 0.11, uTime * 0.09));
        float heat = clamp(lavaMask * (0.58 + 0.58 * magmaFlow), 0.0, 1.0);
        vec3 darkRed = vec3(0.55, 0.04, 0.01);
        vec3 lavaOrange = vec3(1.0, 0.36, 0.03);
        vec3 whiteHot = vec3(1.0, 0.94, 0.64);
        vec3 magmaCol = mix(darkRed, lavaOrange, smoothstep(0.14, 0.60, heat));
        magmaCol = mix(magmaCol, whiteHot, smoothstep(0.66, 0.98, heat));

        float edgeHeat = smoothstep(0.22, 0.03, vMajor.y - vMajor.x) * activeProvince * (1.0 - lavaMask);
        vec3 col = mix(crustLit + vec3(0.78, 0.16, 0.02) * edgeHeat * 0.48, magmaCol * 1.32, smoothstep(0.08, 0.44, lavaMask));

        // Scorching Ember & Volcanic Ash Atmosphere Limb
        float fres = pow(1.0 - max(dot(N0, V), 0.0), 3.0);
        col += vec3(1.0, 0.34, 0.06) * fres * 0.56;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

function createLunarVoronoiMaterial(sunDir, tintHex = '#cbd5e1') {
  return new THREE.ShaderMaterial({
    uniforms: {
      uSunDir: { value: sunDir.clone().normalize() },
      uTint: { value: new THREE.Color(tintHex) },
    },
    vertexShader: PLANET_VERT_SHADER,
    fragmentShader: `
      uniform vec3 uSunDir;
      uniform vec3 uTint;
      varying vec3 vObjPos;
      varying vec3 vWorldNormal;
      ${PLANET_GLSL_COMMON}

      float moonH(vec3 p) {
        vec2 c1 = pVoronoi8(p * 4.2);
        vec2 c2 = pVoronoi8(p * 10.5 + 2.7);
        float cr1 = -smoothstep(0.36, 0.05, c1.x) * 0.34 + exp(-pow((c1.x - 0.37) * 16.0, 2.0)) * 0.14;
        float cr2 = -smoothstep(0.34, 0.05, c2.x) * 0.16 + exp(-pow((c2.x - 0.35) * 18.0, 2.0)) * 0.07;
        return pFbm(p * 5.5) * 0.35 + cr1 + cr2;
      }

      void main() {
        vec3 p = normalize(vObjPos);
        vec3 N0 = normalize(vWorldNormal);
        float h = moonH(p);
        float eps = 0.009;
        vec3 t1 = normalize(cross(N0, abs(N0.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
        vec3 t2 = cross(N0, t1);
        float dh1 = moonH(normalize(p + t1 * eps)) - h;
        float dh2 = moonH(normalize(p + t2 * eps)) - h;
        vec3 N = normalize(N0 - (t1 * dh1 + t2 * dh2) * 15.0);

        float maria = smoothstep(0.50, 0.28, pFbm(p * 2.4 + 1.5));
        vec3 col = uTint * mix(0.92, 0.48, maria) * (0.78 + h * 0.45);
        float diff = smoothstep(-0.10, 0.14, dot(N0, uSunDir)) * (0.08 + max(0.0, dot(N, uSunDir)) * 1.15);
        gl_FragColor = vec4(col * diff, 1.0);
      }
    `,
  });
}

// High-Detail Aerospace Stealth Panel-Seam + Hex-Composite + Stencil Livery Texture!
let cachedHullMaps = null;
function createShipHullMaps() {
  if (cachedHullMaps) return cachedHullMaps;
  const albedo = canvasTex(512, 512, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#f4f7fb');
    bg.addColorStop(0.5, '#e2eaf4');
    bg.addColorStop(1, '#cfdbe8');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Fine brushed aerospace titanium micro-grain
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    for (let y = 0; y < h; y += 3) ctx.fillRect(0, y, w, 1);

    // Stealth angular chamfered armor panel seams
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.38)';
    ctx.lineWidth = 2;
    const grid = [56, 128, 216, 304, 392, 456];
    grid.forEach((p) => {
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(w, p);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, h);
      ctx.stroke();
    });

    // Diagonal stealth chine panel cuts
    ctx.beginPath();
    ctx.moveTo(56, 128);
    ctx.lineTo(128, 56);
    ctx.moveTo(392, 128);
    ctx.lineTo(456, 56);
    ctx.moveTo(128, 304);
    ctx.lineTo(216, 392);
    ctx.stroke();

    // Tinted darker composite access bays
    ctx.fillStyle = 'rgba(30, 41, 59, 0.16)';
    ctx.fillRect(58, 130, 68, 84);
    ctx.fillRect(306, 130, 84, 84);
    ctx.fillRect(218, 306, 84, 84);

    // Aerospace intake hazard chevron bar & micro rivets
    ctx.fillStyle = 'rgba(37, 99, 235, 0.26)';
    ctx.fillRect(0, 246, w, 14);
    ctx.fillStyle = 'rgba(245, 158, 11, 0.55)';
    for (let x = 24; x < w; x += 32) {
      ctx.fillRect(x, 264, 14, 4);
    }
    ctx.fillStyle = 'rgba(15, 23, 42, 0.48)';
    for (let x = 16; x < w; x += 24) {
      ctx.fillRect(x, 134, 3, 3);
      ctx.fillRect(x, 386, 3, 3);
    }
  });
  albedo.wrapS = albedo.wrapT = THREE.RepeatWrapping;

  const bump = canvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#9a9a9a';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#262626';
    ctx.lineWidth = 3;
    [56, 128, 216, 304, 392, 456].forEach((p) => {
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(w, p);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, h);
      ctx.stroke();
    });
    ctx.fillStyle = '#bababa';
    ctx.fillRect(60, 132, 64, 80);
    ctx.fillRect(308, 132, 80, 80);
  });
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  cachedHullMaps = { albedo, bump };
  return cachedHullMaps;
}

function createRocketHullTexture() {
  return canvasTex(512, 512, (ctx, w, h) => {
    // Upper pearl-stainless fuselage + black ceramic heat-shield vertical belly tile band!
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#111827');
    g.addColorStop(0.18, '#1e293b');
    g.addColorStop(0.22, '#f8fafc');
    g.addColorStop(0.5, '#ffffff');
    g.addColorStop(0.78, '#e2e8f0');
    g.addColorStop(0.82, '#1e293b');
    g.addColorStop(1, '#111827');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Heat-shield hex/brick tile seams on black thermal belly
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 1;
    for (let y = 0; y < h; y += 16) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w * 0.21, y);
      ctx.moveTo(w * 0.79, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Circumferential weld rings & NASA/SpaceX roll-pattern checker band
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 82, w, 24);
    ctx.fillStyle = '#f8fafc';
    for (let x = 0; x < w; x += 64) ctx.fillRect(x, 82, 32, 24);

    ctx.strokeStyle = 'rgba(51, 65, 85, 0.35)';
    ctx.lineWidth = 2;
    [168, 260, 356, 438].forEach((ry) => {
      ctx.beginPath();
      ctx.moveTo(0, ry);
      ctx.lineTo(w, ry);
      ctx.stroke();
    });

    // Crisp vertical "IRHAM-XI" aerospace livery + Merah-Putih emblem
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(w * 0.44, 126, w * 0.12, 16);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(w * 0.44, 142, w * 0.12, 16);
    ctx.strokeStyle = '#334155';
    ctx.strokeRect(w * 0.44, 126, w * 0.12, 32);

    ctx.save();
    ctx.translate(w * 0.5, 295);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#1e3a8a';
    ctx.font = '800 34px "Space Grotesk", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('STARSHIP · XI', 0, 0);
    ctx.restore();
  });
}

function createLaunchPadDeckTexture() {
  return canvasTex(512, 512, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, w, h);

    // Hazard yellow-black industrial perimeter ring
    ctx.save();
    ctx.translate(cx, cy);
    for (let i = 0; i < 36; i++) {
      ctx.rotate((Math.PI * 2) / 36);
      ctx.fillStyle = i % 2 === 0 ? '#f59e0b' : '#0f172a';
      ctx.fillRect(195, -14, 42, 28);
    }
    ctx.restore();

    // Scorched flame blast pit center + radial steel blast plates
    const pit = ctx.createRadialGradient(cx, cy, 12, cx, cy, 185);
    pit.addColorStop(0, '#090d16');
    pit.addColorStop(0.45, '#1e293b');
    pit.addColorStop(1, '#334155');
    ctx.fillStyle = pit;
    ctx.beginPath();
    ctx.arc(cx, cy, 190, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 152, 0, Math.PI * 2);
    ctx.stroke();
  });
}

function createSolarPanelTexture() {
  return canvasTex(256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#070d1c';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, w - 6, h - 6);
    for (let y = 14; y < h - 14; y += 24) {
      for (let x = 14; x < w - 14; x += 36) {
        const cg = ctx.createLinearGradient(x, y, x + 32, y + 20);
        cg.addColorStop(0, '#1e40af');
        cg.addColorStop(0.5, '#2563eb');
        cg.addColorStop(1, '#0f172a');
        ctx.fillStyle = cg;
        ctx.fillRect(x, y, 31, 19);
        ctx.fillStyle = 'rgba(253, 224, 71, 0.45)';
        ctx.fillRect(x + 15, y, 1.5, 19);
      }
    }
  });
}

function createHologramTagTexture(title, sub, accentHex = '#38bdf8') {
  return canvasTex(512, 116, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, 'rgba(6, 12, 28, 0.86)');
    bg.addColorStop(1, 'rgba(12, 22, 46, 0.78)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(8, 8, w - 16, h - 16, 18);
    ctx.fill();

    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = accentHex;
    ctx.fillRect(18, 22, 6, h - 44);

    // Subtle sci-fi corner HUD tick
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(w - 58, 18, 36, 4);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 29px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 38, 43);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 19px "JetBrains Mono", monospace';
    ctx.fillText(sub, 38, 79);
  });
}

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
        float rim = max(0.0, dot(-normalize(vNormal), normalize(vViewPos)));
        float glow = pow(rim, uPower) * uIntensity;
        gl_FragColor = vec4(uColor * glow, glow);
      }
    `,
  });
}

// =========================================================================
// 2A. HEAVY-LIFT TWO-STAGE ORBITAL STARSHIP + TWIN SOLID ROCKET BOOSTERS!
// =========================================================================
export function buildStarshipRocket({ registerRgb = null } = {}) {
  const root = new THREE.Group();
  const ship = new THREE.Group();

  const rocketTex = createRocketHullTexture();
  const hullMat = new THREE.MeshStandardMaterial({
    map: rocketTex,
    color: '#ffffff',
    metalness: 0.42,
    roughness: 0.26,
  });
  const srbWhiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', metalness: 0.3, roughness: 0.32 });
  const cobaltMat = new THREE.MeshStandardMaterial({ color: '#2563eb', metalness: 0.48, roughness: 0.26 });
  const redAccentMat = new THREE.MeshStandardMaterial({ color: '#dc2626', metalness: 0.38, roughness: 0.28 });
  const darkCarbonMat = new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.72, roughness: 0.34 });
  const steelNozzleMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.85, roughness: 0.28 });
  const glassMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', toneMapped: false });

  const rgbBandMat = new THREE.MeshBasicMaterial({ color: '#00f5ff', toneMapped: false });
  if (registerRgb) registerRgb(rgbBandMat, 0.12, 0.22, 0.96, 0.62);

  // Sculpted LatheGeometry Core Booster + Ogive Upper Starship!
  const corePts = [
    new THREE.Vector2(0.76, 0.45),
    new THREE.Vector2(0.98, 0.75),
    new THREE.Vector2(0.98, 5.25),
    new THREE.Vector2(0.94, 6.45),
    new THREE.Vector2(0.74, 7.55),
    new THREE.Vector2(0.38, 8.35),
    new THREE.Vector2(0.02, 8.85),
  ];
  const coreBody = new THREE.Mesh(new THREE.LatheGeometry(corePts, 24), hullMat);
  // Orient bright pearl-stainless Starship livery & Merah-Putih emblem facing +Z toward the camera!
  coreBody.rotation.y = Math.PI * 0.5;
  coreBody.castShadow = true;
  ship.add(coreBody);

  // Carbon interstage collar + glowing RGB telemetry rings +escape spire
  const interstage = new THREE.Mesh(new THREE.CylinderGeometry(0.99, 0.99, 0.44, 20), darkCarbonMat);
  interstage.position.y = 4.35;
  const rgbRingHi = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.065, 8, 26), rgbBandMat);
  rgbRingHi.rotation.x = Math.PI / 2;
  rgbRingHi.position.y = 5.45;
  const rgbRingLo = new THREE.Mesh(new THREE.TorusGeometry(1.01, 0.065, 8, 26), rgbBandMat);
  rgbRingLo.rotation.x = Math.PI / 2;
  rgbRingLo.position.y = 1.62;
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.08, 0.85, 8), steelNozzleMat);
  spire.position.y = 9.22;
  ship.add(interstage, rgbRingHi, rgbRingLo, spire);

  // 4 Deployable Interstage Waffle Grid-Fins + Upper Forward Aero-Canards + Aft Flaps!
  const gridFinGeo = new THREE.BoxGeometry(0.54, 0.34, 0.07);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const gf = new THREE.Mesh(gridFinGeo, steelNozzleMat);
    gf.position.set(Math.cos(a) * 1.16, 4.38, -Math.sin(a) * 1.16);
    gf.rotation.y = a;
    ship.add(gf);
  }
  for (const side of [-1, 1]) {
    const fwdFlap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.88, 0.08), darkCarbonMat);
    fwdFlap.position.set(side * 0.82, 7.35, 0);
    fwdFlap.rotation.z = side * 0.34;
    const aftFlap = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.48, 0.1), darkCarbonMat);
    aftFlap.position.set(side * 1.12, 1.42, 0);
    aftFlap.rotation.z = side * 0.18;
    ship.add(fwdFlap, aftFlap);
  }

  // Crew Command Porthole Windows (3 vertical illuminated cabin windows)
  for (let w = 0; w < 3; w++) {
    const wy = 6.55 - w * 0.44;
    const wz = w === 0 ? 0.84 : 0.94;
    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.038, 8, 14), darkCarbonMat);
    frame.position.set(0, wy, wz);
    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.14, 12), glassMat);
    glass.position.set(0, wy, wz + 0.025);
    ship.add(frame, glass);
  }

  // 3 Clustered Center Raptor Bell Nozzles
  for (let n = 0; n < 3; n++) {
    const na = (n / 3) * Math.PI * 2;
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.34, 0.56, 12, 1, true), steelNozzleMat);
    bell.position.set(Math.cos(na) * 0.36, 0.24, Math.sin(na) * 0.36);
    ship.add(bell);
  }

  // Twin Side Solid Rocket Boosters (SRBs) with Struts, Stripes & Dedicated Bell Nozzles!
  const srbPts = [
    new THREE.Vector2(0.32, 0.35),
    new THREE.Vector2(0.42, 0.62),
    new THREE.Vector2(0.42, 4.55),
    new THREE.Vector2(0.28, 5.25),
    new THREE.Vector2(0.02, 5.75),
  ];
  const srbGeo = new THREE.LatheGeometry(srbPts, 16);
  for (const side of [-1, 1]) {
    const srb = new THREE.Mesh(srbGeo, srbWhiteMat);
    srb.position.set(side * 1.48, 0, 0);
    srb.castShadow = true;
    const noseStripe = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.43, 0.38, 16), side < 0 ? redAccentMat : cobaltMat);
    noseStripe.position.set(side * 1.48, 4.42, 0);
    const srbBell = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.36, 0.52, 12), darkCarbonMat);
    srbBell.position.set(side * 1.48, 0.18, 0);
    const strutHi = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.18), steelNozzleMat);
    strutHi.position.set(side * 1.12, 3.85, 0);
    const strutLo = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.18), steelNozzleMat);
    strutLo.position.set(side * 1.12, 1.25, 0);
    ship.add(srb, noseStripe, srbBell, strutHi, strutLo);
  }

  // Triple-Plume Volumetric Liftoff Afterburner Exhaust (Core + Twin SRBs!)
  const flameGroup = new THREE.Group();
  flameGroup.position.y = -0.05;
  const outerMat = new THREE.MeshBasicMaterial({
    color: '#fb923c',
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const innerMat = new THREE.MeshBasicMaterial({
    color: '#e0f2fe',
    transparent: true,
    opacity: 0.98,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  [-1.48, 0, 1.48].forEach((fx, idx) => {
    const rScale = idx === 1 ? 1.15 : 0.72;
    const outCone = new THREE.Mesh(new THREE.ConeGeometry(0.68 * rScale, 3.8 * rScale, 14, 1, true), outerMat);
    outCone.rotation.x = Math.PI;
    outCone.position.set(fx, -1.9 * rScale, 0);
    const inCone = new THREE.Mesh(new THREE.ConeGeometry(0.36 * rScale, 2.5 * rScale, 10, 1, true), innerMat);
    inCone.rotation.x = Math.PI;
    inCone.position.set(fx, -1.25 * rScale, 0);
    flameGroup.add(outCone, inCone);
  });
  flameGroup.visible = false;
  ship.add(flameGroup);

  root.add(ship);
  return { root, ship, flameGroup };
}

// =========================================================================
// 2B. AAA SCULPTED CYBER STARFIGHTER ("IRHAM MK-XII VALKYRIE" INTERCEPTOR)
// Blended Stealth Chine Fuselage + Transparent Glass Cockpit with 3D Pilot & Holo-HUD
// + Spinning Intake Fans + Dynamic S-Foil Strike Wings + Gimbaled Vector-Thrust Petals!
// =========================================================================
export function buildCyberSpaceship({ registerRgb = null } = {}) {
  const root = new THREE.Group();
  const craft = new THREE.Group();

  const { albedo: hullTex, bump: hullBump } = createShipHullMaps();

  const titaniumWhite = new THREE.MeshStandardMaterial({
    map: hullTex,
    bumpMap: hullBump,
    bumpScale: 0.04,
    color: '#f4f7fb',
    metalness: 0.58,
    roughness: 0.22,
  });
  const slateArmor = new THREE.MeshStandardMaterial({
    map: hullTex,
    bumpMap: hullBump,
    bumpScale: 0.045,
    color: '#293548',
    metalness: 0.74,
    roughness: 0.26,
  });
  const cobaltTrim = new THREE.MeshStandardMaterial({
    color: '#2563eb',
    metalness: 0.66,
    roughness: 0.18,
  });
  const carbonDark = new THREE.MeshStandardMaterial({
    color: '#0b1120',
    metalness: 0.8,
    roughness: 0.3,
  });
  const titaniumNozzle = new THREE.MeshStandardMaterial({
    color: '#64748b',
    metalness: 0.9,
    roughness: 0.22,
  });
  const accentCrimson = new THREE.MeshStandardMaterial({
    color: '#e11d48',
    metalness: 0.52,
    roughness: 0.2,
  });
  const canopyGlass = new THREE.MeshStandardMaterial({
    color: '#0e7490',
    emissive: '#0284c7',
    emissiveIntensity: 0.32,
    metalness: 0.92,
    roughness: 0.05,
    transparent: true,
    opacity: 0.64,
  });
  const visorGlowMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', toneMapped: false });

  const rgbStripMat = new THREE.MeshBasicMaterial({ color: '#00f5ff', toneMapped: false });
  if (registerRgb) registerRgb(rgbStripMat, 0.14, 0.22, 0.98, 0.62);
  const reactorGlowMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', toneMapped: false });

  // ---- 1. Sculpted Aerodynamic Fuselage + Razor Stealth Nose Chines!
  const fusePts = [
    new THREE.Vector2(0.01, -4.65),
    new THREE.Vector2(0.15, -3.95),
    new THREE.Vector2(0.44, -2.75),
    new THREE.Vector2(0.78, -1.28),
    new THREE.Vector2(0.96, 0.15),
    new THREE.Vector2(1.02, 1.42),
    new THREE.Vector2(0.88, 2.35),
    new THREE.Vector2(0.64, 2.72),
  ];
  const fuseGeo = new THREE.LatheGeometry(fusePts, 28);
  fuseGeo.rotateX(Math.PI / 2);
  fuseGeo.scale(1.16, 0.54, 1.0);
  const fuselage = new THREE.Mesh(fuseGeo, titaniumWhite);
  craft.add(fuselage);

  // Razor-sharp stealth lateral nose chines blending nose into intakes
  const chineShape = new THREE.Shape();
  chineShape.moveTo(0, -4.45);
  chineShape.quadraticCurveTo(0.58, -3.1, 0.95, -0.85);
  chineShape.lineTo(0.32, -0.85);
  chineShape.closePath();
  const chineGeo = new THREE.ExtrudeGeometry(chineShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelSize: 0.02,
    bevelThickness: 0.02,
    bevelSegments: 1,
  });
  chineGeo.rotateX(Math.PI / 2);
  for (const side of [-1, 1]) {
    const chine = new THREE.Mesh(chineGeo, slateArmor);
    chine.scale.x = side;
    chine.position.set(side * 0.18, 0.02, 0);
    craft.add(chine);
  }

  // Forward hypersonic pitot needle, ventral sensor pod & dorsal quantum spine housing
  const pitot = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.048, 0.88, 10), titaniumNozzle);
  pitot.rotation.x = Math.PI / 2;
  pitot.position.set(0, -0.02, -5.02);
  const chinKeel = new THREE.Mesh(new RoundedBoxGeometry(0.72, 0.24, 3.65, 3, 0.08), slateArmor);
  chinKeel.position.set(0, -0.34, 0.18);
  const sensorLens = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), visorGlowMat);
  sensorLens.position.set(0, -0.36, -1.62);

  const dorsalSpine = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.3, 3.05, 3, 0.1), slateArmor);
  dorsalSpine.position.set(0, 0.44, 0.86);
  const cobaltCowl = new THREE.Mesh(new RoundedBoxGeometry(0.88, 0.16, 2.05, 2, 0.05), cobaltTrim);
  cobaltCowl.position.set(0, 0.35, 0.92);
  const dorsalAntenna = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, 0.56), accentCrimson);
  dorsalAntenna.position.set(0, 0.72, 1.75);
  dorsalAntenna.rotation.x = -0.35;
  craft.add(pitot, chinKeel, sensorLens, dorsalSpine, cobaltCowl, dorsalAntenna);

  for (let k = 0; k < 5; k++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.055, 0.14), reactorGlowMat);
    slat.position.set(0, 0.6, 0.06 + k * 0.38);
    craft.add(slat);
  }

  // ---- 2. Transparent Teardrop Fighter Canopy + Full 3D Cyber-Pilot & Holographic HUD!
  const cockpitTub = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.24, 1.95, 2, 0.06), carbonDark);
  cockpitTub.position.set(0, 0.24, -1.06);
  const ejectionSeat = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.48, 0.22, 2, 0.04), slateArmor);
  ejectionSeat.position.set(0, 0.44, -0.66);
  ejectionSeat.rotation.x = -0.22;
  const pilotShoulders = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.22, 0.28, 2, 0.07), carbonDark);
  pilotShoulders.position.set(0, 0.42, -0.86);
  const pilotHelmet = new THREE.Mesh(new THREE.SphereGeometry(0.165, 16, 12), titaniumWhite);
  pilotHelmet.scale.set(0.95, 1.05, 1.12);
  pilotHelmet.position.set(0, 0.61, -0.9);
  const pilotVisor = new THREE.Mesh(
    new THREE.SphereGeometry(0.158, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
    visorGlowMat,
  );
  pilotVisor.rotation.x = -Math.PI * 0.52;
  pilotVisor.position.set(0, 0.62, -0.94);

  const holoHudGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.22),
    new THREE.MeshBasicMaterial({
      color: '#22d3ee',
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  holoHudGlass.position.set(0, 0.54, -1.48);
  holoHudGlass.rotation.x = -0.45;
  craft.add(cockpitTub, ejectionSeat, pilotShoulders, pilotHelmet, pilotVisor, holoHudGlass);

  const canopyCurve = [
    new THREE.Vector2(0.01, -1.52),
    new THREE.Vector2(0.38, -0.98),
    new THREE.Vector2(0.54, -0.25),
    new THREE.Vector2(0.5, 0.48),
    new THREE.Vector2(0.34, 1.08),
    new THREE.Vector2(0.01, 1.42),
  ];
  const canopyGeo = new THREE.LatheGeometry(canopyCurve, 22);
  canopyGeo.rotateX(Math.PI / 2);
  canopyGeo.scale(1.04, 0.8, 1.0);
  const canopyMesh = new THREE.Mesh(canopyGeo, canopyGlass);
  canopyMesh.position.set(0, 0.39, -1.04);

  const canopyArch = new THREE.Mesh(new THREE.TorusGeometry(0.51, 0.042, 8, 22, Math.PI), carbonDark);
  canopyArch.position.set(0, 0.42, -0.94);
  canopyArch.scale.set(1.06, 0.82, 1);
  const fwdBow = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.035, 8, 18, Math.PI), carbonDark);
  fwdBow.position.set(0, 0.39, -1.62);
  fwdBow.rotation.x = -0.36;
  fwdBow.scale.set(1.02, 0.78, 1);
  craft.add(canopyMesh, canopyArch, fwdBow);

  // ---- 3. Twin Supersonic Intake Nacelles + Spinning Turbofan Compressor Blades!
  const intakeFans = [];
  const bladeGeo = new THREE.BoxGeometry(0.44, 0.055, 0.02);
  for (const side of [-1, 1]) {
    const pod = new THREE.Mesh(new RoundedBoxGeometry(0.82, 0.58, 3.35, 3, 0.15), slateArmor);
    pod.position.set(side * 1.12, -0.02, 0.86);
    const podTopPlate = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.15, 2.68, 2, 0.05), titaniumWhite);
    podTopPlate.position.set(side * 1.12, 0.25, 0.88);
    const intakeLip = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.52, 0.22, 2, 0.06), carbonDark);
    intakeLip.position.set(side * 1.12, -0.02, -0.82);
    const intakeRim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.028, 8, 18), rgbStripMat);
    intakeRim.position.set(side * 1.12, -0.02, -0.92);

    const fanGroup = new THREE.Group();
    fanGroup.position.set(side * 1.12, -0.02, -0.88);
    const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.22, 10), visorGlowMat);
    spinner.rotation.x = -Math.PI / 2;
    spinner.position.z = -0.05;
    fanGroup.add(spinner);
    for (let b = 0; b < 4; b++) {
      const blade = new THREE.Mesh(bladeGeo, titaniumNozzle);
      blade.rotation.z = (b * Math.PI) / 4;
      fanGroup.add(blade);
    }
    intakeFans.push(fanGroup);

    // Forward-swept supersonic aero canards
    const canardShape = new THREE.Shape();
    canardShape.moveTo(0, 0);
    canardShape.lineTo(0.96, 0.56);
    canardShape.lineTo(1.04, 0.24);
    canardShape.lineTo(0.16, -0.46);
    canardShape.closePath();
    const canardGeo = new THREE.ExtrudeGeometry(canardShape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelSize: 0.015,
      bevelThickness: 0.015,
      bevelSegments: 1,
    });
    canardGeo.rotateX(Math.PI / 2);
    const canard = new THREE.Mesh(canardGeo, cobaltTrim);
    canard.scale.x = side;
    canard.position.set(side * 0.64, -0.02, -2.12);
    canard.rotation.z = side * -0.14;

    craft.add(pod, podTopPlate, intakeLip, intakeRim, fanGroup, canard);
  }

  // ---- 4. Sculpted Gull-Wings + Variable-Geometry Strike S-Foils + Rotary Plasma Railguns!
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, -1.35);
  wingShape.bezierCurveTo(1.25, -0.88, 2.45, 0.16, 3.85, 1.16);
  wingShape.lineTo(3.62, 1.62);
  wingShape.bezierCurveTo(2.22, 1.22, 1.15, 0.96, 0, 1.02);
  wingShape.closePath();
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.11,
    bevelEnabled: true,
    bevelSize: 0.035,
    bevelThickness: 0.035,
    bevelSegments: 2,
  });
  wingGeo.rotateX(Math.PI / 2);

  const wletShape = new THREE.Shape();
  wletShape.moveTo(0, 0);
  wletShape.lineTo(0.46, 0.82);
  wletShape.lineTo(1.32, 0.96);
  wletShape.lineTo(1.46, 0.06);
  wletShape.closePath();
  const wletGeo = new THREE.ExtrudeGeometry(wletShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelSize: 0.015,
    bevelThickness: 0.015,
    bevelSegments: 1,
  });
  wletGeo.rotateY(Math.PI / 2);

  const sFoils = [];
  const elevons = [];
  const navStrobes = [];
  const muzzleFlashes = [];

  for (const side of [-1, 1]) {
    const wPivot = new THREE.Group();
    wPivot.position.set(side * 1.2, -0.02, 0.56);
    wPivot.rotation.z = side * -0.05;

    const mainWing = new THREE.Mesh(wingGeo, titaniumWhite);
    mainWing.scale.x = side;
    wPivot.add(mainWing);

    // Upper variable-geometry S-Foil Strike Blade + internal glowing plasma radiator core!
    const sFoilPivot = new THREE.Group();
    sFoilPivot.position.set(side * 0.85, 0.06, 0.25);
    const sFoilBlade = new THREE.Mesh(new RoundedBoxGeometry(2.35, 0.08, 0.52, 2, 0.03), cobaltTrim);
    sFoilBlade.position.set(side * 1.15, 0.04, 0.36);
    sFoilBlade.rotation.y = side * -0.52;
    const radiatorCore = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.045, 0.24), rgbStripMat);
    radiatorCore.position.set(side * 1.15, -0.01, 0.36);
    radiatorCore.rotation.y = side * -0.52;
    sFoilPivot.add(sFoilBlade, radiatorCore);
    wPivot.add(sFoilPivot);
    sFoils.push({ group: sFoilPivot, side });

    // Articulated trailing-edge elevon control flap
    const elevon = new THREE.Mesh(new RoundedBoxGeometry(1.45, 0.07, 0.26, 2, 0.02), slateArmor);
    elevon.position.set(side * 1.55, -0.01, 1.18);
    elevon.rotation.y = side * -0.18;
    wPivot.add(elevon);
    elevons.push({ mesh: elevon, side });

    // Wing root strake & energy conduit
    const wingPlate = new THREE.Mesh(new RoundedBoxGeometry(1.75, 0.17, 0.66, 2, 0.04), slateArmor);
    wingPlate.position.set(side * 1.05, 0.01, 0.28);
    wingPlate.rotation.y = side * -0.44;
    const energyLine = new THREE.Mesh(new THREE.BoxGeometry(2.95, 0.065, 0.08), rgbStripMat);
    energyLine.position.set(side * 1.98, 0.05, 0.05);
    energyLine.rotation.y = side * -0.56;
    wPivot.add(wingPlate, energyLine);

    // Scissor upper + lower wingtip stabilizers
    const upperTip = new THREE.Mesh(wletGeo, accentCrimson);
    upperTip.position.set(side * 3.74, 0.02, 1.58);
    upperTip.rotation.z = side * -0.4;
    const lowerTip = new THREE.Mesh(wletGeo, slateArmor);
    lowerTip.position.set(side * 3.7, -0.06, 1.58);
    lowerTip.scale.y = -0.64;
    lowerTip.rotation.z = side * 0.34;

    // Underslung Rotary Quad-Barrel Plasma Railgun Pod + Dynamic Muzzle Flash!
    const gunShroud = new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.22, 1.35, 2, 0.05), slateArmor);
    gunShroud.position.set(side * 3.68, -0.14, 0.92);
    const cannonBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 1.95, 10), carbonDark);
    cannonBarrel.rotation.x = Math.PI / 2;
    cannonBarrel.position.set(side * 3.68, -0.14, 0.42);
    const muzzleColor = side < 0 ? '#22d3ee' : '#f43f5e';
    const muzzleGlow = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 10, 8),
      new THREE.MeshBasicMaterial({
        color: muzzleColor,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    muzzleGlow.position.set(side * 3.68, -0.14, -0.62);
    muzzleGlow.scale.setScalar(0.01);
    muzzleFlashes.push(muzzleGlow);

    // Aviation Wingtip Strobe (Port Crimson / Starboard Emerald-Cyan)
    const strobe = new THREE.Mesh(
      new THREE.SphereGeometry(0.095, 10, 8),
      new THREE.MeshBasicMaterial({ color: side < 0 ? '#ff2d55' : '#10b981', toneMapped: false }),
    );
    strobe.position.set(side * 3.84, 0.08, 0.85);
    navStrobes.push(strobe);

    wPivot.add(upperTip, lowerTip, gunShroud, cannonBarrel, muzzleGlow, strobe);
    craft.add(wPivot);
  }

  // ---- 5. Cantilevered Twin V-Tail Stabilizers + Articulated Rudders!
  const vTailShape = new THREE.Shape();
  vTailShape.moveTo(0, 0);
  vTailShape.lineTo(0.86, 1.48);
  vTailShape.lineTo(1.58, 1.48);
  vTailShape.lineTo(1.36, 0);
  vTailShape.closePath();
  const vTailGeo = new THREE.ExtrudeGeometry(vTailShape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelSize: 0.015,
    bevelThickness: 0.015,
    bevelSegments: 1,
  });
  vTailGeo.rotateY(Math.PI / 2);

  const rudders = [];
  for (const side of [-1, 1]) {
    const tailPivot = new THREE.Group();
    tailPivot.position.set(side * 0.9, 0.22, 2.32);
    tailPivot.rotation.z = side * -0.46;
    const tail = new THREE.Mesh(vTailGeo, slateArmor);
    const tailEdge = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.24, 0.14), cobaltTrim);
    tailEdge.position.set(0, 0.72, -0.44);
    tailEdge.rotation.x = 0.52;
    const tailBeacon = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.34), rgbStripMat);
    tailBeacon.position.set(0, 1.46, -0.35);
    tailPivot.add(tail, tailEdge, tailBeacon);
    craft.add(tailPivot);
    rudders.push({ group: tailPivot, baseZ: side * -0.46, side });
  }

  // ---- 6. Triple Engine Array: Twin Gimbaled Vector-Thrust Petal Nozzles + Central Quantum Ion Core!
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
        float radial = 1.0 - abs(vUv.x - 0.5) * 2.0;
        float mach = 0.74 + 0.26 * sin(along * 28.0 - uTime * 58.0);
        vec3 cruiseCol = vec3(0.12, 0.82, 1.0);
        vec3 hyperCol = vec3(0.92, 0.26, 0.98);
        vec3 baseCol = mix(cruiseCol, hyperCol, uBoost * 0.68);
        vec3 coreCol = vec3(0.98, 0.99, 1.0);
        vec3 col = mix(baseCol, coreCol, pow(along, 1.8) * mach);
        float edgeSoft = smoothstep(0.0, 0.62, radial);
        float alpha = pow(along, 1.45) * mach * (0.78 + uBoost * 0.22) * edgeSoft;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const flameGroup = new THREE.Group();
  const thrusterFlames = [];
  const nozzleGimbals = [];
  const petalGeo = new THREE.BoxGeometry(0.11, 0.045, 0.38);

  for (const side of [-0.78, 0.78]) {
    const gimbal = new THREE.Group();
    gimbal.position.set(side, -0.02, 2.52);

    const outerNoz = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.44, 0.68, 18), titaniumNozzle);
    outerNoz.rotation.x = Math.PI / 2;
    gimbal.add(outerNoz);

    // 8 Sculpted Mechanical Afterburner Nozzle Petals around rim!
    for (let p = 0; p < 8; p++) {
      const pa = (p / 8) * Math.PI * 2;
      const petal = new THREE.Mesh(petalGeo, carbonDark);
      petal.position.set(Math.cos(pa) * 0.31, Math.sin(pa) * 0.31, 0.36);
      petal.rotation.z = pa + Math.PI / 2;
      gimbal.add(petal);
    }

    const ionGlowRing = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.042, 8, 20), rgbStripMat);
    ionGlowRing.position.z = 0.34;
    const chamberCore = new THREE.Mesh(
      new THREE.CircleGeometry(0.24, 16),
      new THREE.MeshBasicMaterial({ color: '#f0f9ff', toneMapped: false }),
    );
    chamberCore.position.z = 0.3;
    gimbal.add(ionGlowRing, chamberCore);

    const plumeHolder = new THREE.Group();
    plumeHolder.position.z = 0.36;
    const outerPlume = new THREE.Mesh(new THREE.ConeGeometry(0.29, 3.35, 16, 1, true), enginePlasmaMat);
    outerPlume.rotation.x = Math.PI / 2;
    outerPlume.position.z = 1.68;
    const innerPlume = new THREE.Mesh(new THREE.ConeGeometry(0.15, 2.15, 12, 1, true), enginePlasmaMat);
    innerPlume.rotation.x = Math.PI / 2;
    innerPlume.position.z = 1.06;
    // Crossed volumetric glow planes eliminate any harsh cone silhouette edge from chase cam!
    const crossPlaneH = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 3.2), enginePlasmaMat);
    crossPlaneH.rotation.x = -Math.PI / 2;
    crossPlaneH.position.z = 1.6;
    plumeHolder.add(outerPlume, innerPlume, crossPlaneH);
    gimbal.add(plumeHolder);

    craft.add(gimbal);
    nozzleGimbals.push(gimbal);
    thrusterFlames.push(plumeHolder);
  }

  // Central Spine Quantum Overdrive Booster Core!
  const centerCoreRing = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.045, 8, 18), titaniumNozzle);
  centerCoreRing.position.set(0, 0.16, 2.74);
  const centerCoreDisc = new THREE.Mesh(new THREE.CircleGeometry(0.17, 14), rgbStripMat);
  centerCoreDisc.position.set(0, 0.16, 2.75);
  const centerPlume = new THREE.Group();
  centerPlume.position.set(0, 0.16, 2.76);
  const cCone = new THREE.Mesh(new THREE.ConeGeometry(0.18, 2.4, 12, 1, true), enginePlasmaMat);
  cCone.rotation.x = Math.PI / 2;
  cCone.position.z = 1.2;
  centerPlume.add(cCone);
  craft.add(centerCoreRing, centerCoreDisc, centerPlume, flameGroup);
  thrusterFlames.push(centerPlume);

  root.add(craft);

  const SHIP_SKINS = {
    cobalt: { hull: '#f4f7fb', armor: '#293548', trim: '#2563eb', wingTip: '#e11d48', canopy: '#0e7490', canopyEm: '#0284c7', visor: '#38bdf8', metal: 0.58, rough: 0.22 },
    stealth: { hull: '#161b26', armor: '#090c14', trim: '#06b6d4', wingTip: '#22d3ee', canopy: '#083344', canopyEm: '#06b6d4', visor: '#22d3ee', metal: 0.48, rough: 0.42 },
    jdm: { hull: '#ffffff', armor: '#1f2937', trim: '#dc2626', wingTip: '#f59e0b', canopy: '#1e1b4b', canopyEm: '#ef4444', visor: '#fbbf24', metal: 0.38, rough: 0.15 },
    sultan: { hull: '#eab308', armor: '#1c1917', trim: '#fef08a', wingTip: '#f97316', canopy: '#451a03', canopyEm: '#f59e0b', visor: '#fef08a', metal: 0.92, rough: 0.14 },
  };

  let muzzleFlashTimer = 0;
  function triggerMuzzleFlash() {
    muzzleFlashTimer = 0.085;
  }

  function updateShipArticulation(dt, now, pitch, steer, boosting) {
    // Spin front intake turbofans faster at hyper-boost!
    const fanRate = boosting ? 28 : 12;
    for (let i = 0; i < intakeFans.length; i++) {
      intakeFans[i].rotation.z += fanRate * dt * (i === 0 ? 1 : -1);
    }

    // Smoothly flare open Variable-Geometry S-Foils during Hyper-Boost!
    const targetFoil = boosting ? 0.22 : 0.02;
    const ease = 1 - Math.exp(-9 * dt);
    for (let i = 0; i < sFoils.length; i++) {
      const sf = sFoils[i];
      sf.group.rotation.z = THREE.MathUtils.lerp(sf.group.rotation.z, sf.side * targetFoil, ease);
    }

    // Articulate trailing-edge elevons & V-tail rudders with real pilot inputs!
    for (let i = 0; i < elevons.length; i++) {
      const el = elevons[i];
      const targetEl = -pitch * 0.45 + steer * el.side * 0.32;
      el.mesh.rotation.x = THREE.MathUtils.lerp(el.mesh.rotation.x, targetEl, ease);
    }
    for (let i = 0; i < rudders.length; i++) {
      const rd = rudders[i];
      rd.group.rotation.y = THREE.MathUtils.lerp(rd.group.rotation.y, steer * 0.22, ease);
    }

    // Gimbal twin vector-thrust exhaust nozzles dynamically with pitch & yaw!
    for (let i = 0; i < nozzleGimbals.length; i++) {
      nozzleGimbals[i].rotation.x = THREE.MathUtils.lerp(nozzleGimbals[i].rotation.x, -pitch * 0.34, ease);
      nozzleGimbals[i].rotation.y = THREE.MathUtils.lerp(nozzleGimbals[i].rotation.y, steer * 0.28, ease);
    }

    // Aviation wingtip strobe double-blink pattern
    const strobePulse = Math.sin(now * 9.5) > 0.55 ? 1.35 : 0.65;
    for (let i = 0; i < navStrobes.length; i++) {
      navStrobes[i].scale.setScalar(strobePulse);
    }

    // Decay railgun muzzle flashes crisply
    if (muzzleFlashTimer > 0) {
      muzzleFlashTimer = Math.max(0, muzzleFlashTimer - dt);
      const ms = (muzzleFlashTimer / 0.085) * 1.45;
      for (let i = 0; i < muzzleFlashes.length; i++) muzzleFlashes[i].scale.setScalar(Math.max(0.01, ms));
    } else {
      for (let i = 0; i < muzzleFlashes.length; i++) muzzleFlashes[i].scale.setScalar(0.01);
    }
  }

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
    visorGlowMat.color.set(sk.visor);
  }

  return {
    root,
    craft,
    flameGroup,
    thrusterFlames,
    enginePlasmaMat,
    applyShipSkin,
    triggerMuzzleFlash,
    updateShipArticulation,
  };
}

// =========================================================================
// 3. HEAVY-LIFT ISLAND ORBITAL LAUNCH COMPLEX (x=40.5, z=-36.0)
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
  const padDeckMat = new THREE.MeshLambertMaterial({ map: createLaunchPadDeckTexture() });
  const gantryRedMat = new THREE.MeshLambertMaterial({ color: '#dc2626' });
  const steelDarkMat = new THREE.MeshLambertMaterial({ color: '#475569' });
  const cryoWhiteMat = new THREE.MeshLambertMaterial({ color: '#f1f5f9' });

  const base1 = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.2, 0.26, 12), concreteMat);
  base1.position.y = 0.13;
  base1.receiveShadow = true;
  const base2 = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.5, 0.24, 16), padDeckMat);
  base2.position.y = 0.36;
  base2.receiveShadow = true;

  const blastRingMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', toneMapped: false });
  registerRgb(blastRingMat, 0.22, 0.16, 0.96, 0.6);
  const blastRing = new THREE.Mesh(new THREE.TorusGeometry(3.85, 0.095, 8, 36), blastRingMat);
  blastRing.rotation.x = Math.PI / 2;
  blastRing.position.y = 0.49;
  padGroup.add(base1, base2, blastRing);

  // 4 Perimeter Lightning Arrestor Towers around the blast deck
  for (let i = 0; i < 4; i++) {
    const la = (i * Math.PI) / 2 + Math.PI / 4;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.11, 5.4, 6), steelDarkMat);
    mast.position.set(Math.cos(la) * 4.9, 2.7, Math.sin(la) * 4.9);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), blastRingMat);
    tip.position.set(Math.cos(la) * 4.9, 5.45, Math.sin(la) * 4.9);
    padGroup.add(mast, tip);
  }

  // Open-Lattice Umbilical Launch Tower (4 corner columns + cross-tiers + twin swing arms!)
  const towerX = -3.75;
  const towerZ = -1.75;
  const towerGrp = new THREE.Group();
  towerGrp.position.set(towerX, 0, towerZ);
  for (const cx of [-0.52, 0.52]) {
    for (const cz of [-0.52, 0.52]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 10.2, 8), gantryRedMat);
      col.position.set(cx, 5.1, cz);
      col.castShadow = true;
      towerGrp.add(col);
    }
  }
  const coreShaft = new THREE.Mesh(new RoundedBoxGeometry(0.62, 9.8, 0.62, 2, 0.04), steelDarkMat);
  coreShaft.position.y = 4.9;
  towerGrp.add(coreShaft);
  for (let ty = 1.6; ty <= 9.6; ty += 1.6) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.12, 1.24), gantryRedMat);
    frame.position.y = ty;
    towerGrp.add(frame);
  }
  const crewArm = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.28, 0.36), steelDarkMat);
  crewArm.position.set(1.65, 6.65, 0.68);
  crewArm.rotation.y = -0.38;
  const fuelArm = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.2, 0.24), gantryRedMat);
  fuelArm.position.set(1.5, 4.35, 0.62);
  fuelArm.rotation.y = -0.38;
  padGroup.add(towerGrp, crewArm, fuelArm);

  // Twin Spherical Cryogenic LOX / Liquid-Methane Propellant Tanks beside Tower
  for (const tzOff of [-3.6, -5.1]) {
    const tank = new THREE.Mesh(new THREE.SphereGeometry(0.72, 14, 10), cryoWhiteMat);
    tank.position.set(towerX - 1.25, 1.05, tzOff);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.74, 0.12, 14), steelDarkMat);
    band.position.set(towerX - 1.25, 1.05, tzOff);
    padGroup.add(tank, band);
  }

  const gantryBeacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.26, 12, 10),
    new THREE.MeshBasicMaterial({ color: '#f43f5e', toneMapped: false }),
  );
  gantryBeacon.position.set(towerX, 10.45, towerZ);

  const signPost = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 3.1, 8), steelDarkMat);
  signPost.position.set(-5.5, 1.55, 2.4);
  const signPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(6.4, 1.28),
    new THREE.MeshBasicMaterial({
      map: createSignPlankTexture('🚀 STARSHIP · LUAR ANGKASA', '#0f172a', '#38bdf8'),
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
  );
  signPlane.position.set(-5.5, 3.4, 2.4);
  signPlane.rotation.y = 0.25;

  padGroup.add(gantryBeacon, signPost, signPlane);
  scene.add(padGroup);

  const rocketObj = buildStarshipRocket({ registerRgb });
  const homePos = new THREE.Vector3(x, 0.45, z);
  rocketObj.root.position.copy(homePos);
  scene.add(rocketObj.root);

  const pad = createInteractivePad({
    id: 'zone-rocket',
    zone: 'rocket',
    x: x - 1.4,
    z: z + 7.4,
    w: 4.5,
    d: 2.4,
    radius: 3.5,
    color: '#ec4899',
    title: 'ROKET 3D',
    sub: 'ENTER · L · SPACE',
    type: 'rocket',
    payload: 'launch',
    label: { id: '🚀 Luncurkan Pesawat ke Luar Angkasa!', en: '🚀 Launch Spaceship to Outer Space!' },
    sublabel: { id: 'Terbangkan MK-XII Valkyrie & jelajahi 6 dunia kosmik', en: 'Pilot the MK-XII Valkyrie across 6 cosmic worlds' },
  });

  const hitMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(1.9, 2.0, 9.2, 8),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.set(0, 4.6, 0);
  rocketObj.root.add(hitMesh);
  [hitMesh, signPlane].forEach((m) => {
    m.userData.pad = pad;
    m.userData.hoverTitle = '🚀 Klik untuk Meluncur ke Luar Angkasa!';
    clickableMeshes.push(m);
  });

  addStaticCollider(x, z, 4.5);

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
  spaceScene.fog = new THREE.FogExp2('#030510', 0.0011);

  // Dedicated Lightweight Cosmic Reflection Map so metallic hulls, gold foil & crystal facets gleam on ALL devices!
  spaceScene.environment = createCosmicEnvTexture();
  spaceScene.environmentIntensity = 0.72;

  // Cinematic Deep-Space 3-Point Lighting
  const spaceHemi = new THREE.HemisphereLight('#7dd3fc', '#1e1b4b', 0.72);
  const spaceSunLight = new THREE.DirectionalLight('#fff8e6', 3.25);
  spaceSunLight.position.set(-58, 46, -205);
  const spaceRimLight = new THREE.DirectionalLight('#818cf8', 1.02);
  spaceRimLight.position.set(-75, 22, 110);
  const spaceCyanFill = new THREE.DirectionalLight('#38bdf8', 0.7);
  spaceCyanFill.position.set(85, -24, 70);
  spaceScene.add(spaceHemi, spaceSunLight, spaceRimLight, spaceCyanFill);

  // ---- 1. Deep-Obsidian Milky Way + Pillars-of-Creation Sky Dome
  const nebulaDome = new THREE.Mesh(
    new THREE.SphereGeometry(400, 30, 20),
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
          float plane = d.y * 0.84 + d.x * 0.40 - d.z * 0.18;
          float band = exp(-abs(plane) * 4.8);
          float n1 = fbm(d * 4.2 + vec3(uTime * 0.004, 0.0, -uTime * 0.003));
          float n2 = fbm(d * 8.8 - vec3(0.0, uTime * 0.005, uTime * 0.004));

          vec3 voidCol = vec3(0.006, 0.010, 0.028);
          vec3 deepBlue = vec3(0.03, 0.12, 0.28);
          vec3 violetDust = vec3(0.18, 0.05, 0.34);
          vec3 cyanFil = vec3(0.03, 0.28, 0.42);
          vec3 roseNeb = vec3(0.32, 0.06, 0.22);
          vec3 goldCore = vec3(0.42, 0.24, 0.11);

          vec3 col = voidCol;
          col += deepBlue * smoothstep(0.30, 0.85, n1) * (0.24 + band * 0.68);
          col += violetDust * smoothstep(0.44, 0.88, n1 * 1.16) * band * 0.65;
          col += cyanFil * smoothstep(0.50, 0.90, n2) * band * 0.58;
          col += roseNeb * smoothstep(0.58, 0.94, n1 * n2 * 1.8) * band * 0.65;
          float sunGlow = pow(max(0.0, dot(d, normalize(vec3(-0.26, 0.22, -0.94)))), 6.0);
          col += goldCore * sunGlow * 0.56;
          col *= 1.0 - smoothstep(0.45, 0.72, n2) * exp(-abs(plane) * 15.0) * 0.58;

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    }),
  );
  spaceScene.add(nebulaDome);

  // ---- 2. 2,400 Crisp Multi-Color Twinkling Deep Stars with Diffraction Spikes (1 Draw Call!)
  const starCount = isMobileGpu ? 1150 : 2400;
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
    sSize[i] = 1.5 + Math.pow(rand(), 2.7) * 4.8;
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
        gl_PointSize = aSize * (0.85 + vTwinkle * 0.44);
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
        float core = exp(-d * 8.2);
        float crossSpike = (exp(-abs(uv.x) * 26.0) + exp(-abs(uv.y) * 26.0)) * exp(-d * 4.2) * 0.25;
        float halo = smoothstep(0.5, 0.04, d) * 0.42;
        gl_FragColor = vec4(vColor, (core + crossSpike + halo) * vTwinkle);
      }
    `,
  });
  const spaceStars = new THREE.Points(starGeo, spaceStarMat);
  spaceScene.add(spaceStars);

  // ---- 3. Blazing Plasma Sun + Solar Prominence Loops + Volumetric Anamorphic Corona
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
        float gran1 = sin(vPos.x * 0.7 + uTime * 1.4) * cos(vPos.y * 0.7 - uTime * 1.1) * sin(vPos.z * 0.7 + uTime);
        float gran2 = cos(vPos.x * 1.6 - uTime * 0.8) * sin(vPos.z * 1.6 + uTime * 1.2) * 0.5;
        float limb = clamp(dot(normalize(vNormal), normalize(vView)), 0.0, 1.0);
        vec3 hot = vec3(1.0, 0.99, 0.92);
        vec3 mid = vec3(1.0, 0.70, 0.20);
        vec3 edge = vec3(0.94, 0.24, 0.04);
        vec3 col = mix(edge, mix(mid, hot, pow(limb, 0.55) + (gran1 + gran2) * 0.14), pow(limb, 0.34));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const sunCore = new THREE.Mesh(new THREE.SphereGeometry(14.5, 28, 20), sunCoreMat);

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
        float rays = 0.8 + 0.2 * sin(ang * 14.0 + uTime * 0.75) * cos(ang * 8.0 - uTime * 0.5);
        float prom = exp(-pow((d - 0.30) * 18.0, 2.0)) * (0.45 + 0.55 * max(0.0, sin(ang * 5.0 - uTime * 1.2)));
        float glow = exp(-d * 3.3) * 1.08 + pow(max(0.0, 1.0 - d), 3.2) * 0.45 * rays + prom * 0.55;
        float anamorphic = exp(-abs(p.y) * 26.0) * exp(-abs(p.x) * 2.0) * 0.44;
        vec3 col = mix(vec3(0.98, 0.36, 0.07), vec3(1.0, 0.96, 0.75), exp(-d * 2.3));
        vec3 flare = vec3(0.55, 0.88, 1.0) * anamorphic;
        float fade = 1.0 - smoothstep(0.74, 1.0, d);
        gl_FragColor = vec4((col * glow + flare) * fade, (glow + anamorphic) * fade);
      }
    `,
  });
  const sunCorona = new THREE.Mesh(new THREE.PlaneGeometry(106, 106), coronaMat);
  sunGroup.add(sunCore, sunCorona);
  spaceScene.add(sunGroup);

  // ---- 4. 95 Sculpted Destructible Craggy Asteroids + Embedded Glowing Ore Crystals!
  const asteroidCount = isMobileGpu ? 56 : 95;
  const rockGeo = new THREE.IcosahedronGeometry(1, 2);
  const aPosAttr = rockGeo.attributes.position;
  for (let i = 0; i < aPosAttr.count; i++) {
    const vx = aPosAttr.getX(i);
    const vy = aPosAttr.getY(i);
    const vz = aPosAttr.getZ(i);
    const crag = 0.74 + warpedFbm3(vx * 2.1 + 4.1, vy * 2.1, vz * 2.1 - 1.9, 3, 0.4) * 0.52;
    aPosAttr.setXYZ(i, vx * crag, vy * crag, vz * crag);
  }
  rockGeo.computeVertexNormals();

  const asteroidInst = new THREE.InstancedMesh(
    rockGeo,
    new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.26, roughness: 0.82, flatShading: true }),
    asteroidCount,
  );
  asteroidInst.frustumCulled = false;

  // Glowing cyan/gold crystal ore clusters embedded on rich asteroids (1 extra InstancedMesh draw call!)
  const oreCrystalInst = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(0.46, 0),
    new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }),
    asteroidCount,
  );
  oreCrystalInst.frustumCulled = false;

  const aDummy = new THREE.Object3D();
  const aCol = new THREE.Color();
  const aZero = new THREE.Matrix4().makeScale(0, 0, 0);
  const rockHexes = ['#64748b', '#52525b', '#78716c', '#6b7280', '#475569'];
  const oreHexes = ['#22d3ee', '#fbbf24', '#c084fc', '#34d399'];
  const asteroidData = [];
  for (let i = 0; i < asteroidCount; i++) {
    const ang = (i / asteroidCount) * Math.PI * 2 + rand() * 0.25;
    const rad = i < 26 ? 31 + rand() * 39 : 70 + rand() * 52;
    const ay = (rand() - 0.5) * 40;
    const sc = 0.88 + rand() * 2.0;
    const sx = sc * (0.78 + rand() * 0.52);
    const sy = sc * (0.68 + rand() * 0.46);
    const sz = sc;
    const hasOre = i % 2 === 0;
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
      hasOre,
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

    if (hasOre) {
      aDummy.scale.set(ad.sc * 0.55, ad.sc * 1.42, ad.sc * 0.55);
      aDummy.updateMatrix();
      oreCrystalInst.setMatrixAt(i, aDummy.matrix);
      oreCrystalInst.setColorAt(i, aCol.set(oreHexes[i % oreHexes.length]));
    } else {
      oreCrystalInst.setMatrixAt(i, aZero);
      oreCrystalInst.setColorAt(i, aCol.set('#22d3ee'));
    }
  }
  asteroidInst.instanceMatrix.needsUpdate = true;
  oreCrystalInst.instanceMatrix.needsUpdate = true;
  if (asteroidInst.instanceColor) asteroidInst.instanceColor.needsUpdate = true;
  if (oreCrystalInst.instanceColor) oreCrystalInst.instanceColor.needsUpdate = true;
  spaceScene.add(asteroidInst, oreCrystalInst);

  // ---- 4B. 2 Sweeping Luminous Comets with Jagged Ice Nucleus & Dual Ion/Dust Tails
  const cometEntries = [];
  const cometConfigs = [
    { rx: 108, rz: 96, yAmp: 24, yOff: 16, speed: 0.14, phase: 0.4, col: '#67e8f9' },
    { rx: 122, rz: 82, yAmp: 20, yOff: -10, speed: -0.11, phase: 3.7, col: '#c084fc' },
  ];
  cometConfigs.forEach((cc) => {
    const cg = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.DodecahedronGeometry(1.05, 1),
      new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }),
    );
    const coma = new THREE.Mesh(
      new THREE.SphereGeometry(2.35, 14, 10),
      new THREE.MeshBasicMaterial({ color: cc.col, transparent: true, opacity: 0.46, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    const ionTail = new THREE.Mesh(
      new THREE.ConeGeometry(1.75, 25, 14, 1, true),
      new THREE.MeshBasicMaterial({ color: cc.col, transparent: true, opacity: 0.38, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    ionTail.rotation.x = Math.PI / 2;
    ionTail.position.z = 12.6;
    const dustTail = new THREE.Mesh(
      new THREE.ConeGeometry(2.8, 17, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: '#fde68a', transparent: true, opacity: 0.18, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    dustTail.rotation.x = Math.PI / 2;
    dustTail.rotation.z = 0.18;
    dustTail.position.set(0.85, 0.2, 8.6);
    cg.add(core, coma, ionTail, dustTail);
    spaceScene.add(cg);
    cometEntries.push({ group: cg, ...cc });
  });

  // ---- 5. 120 3D Hyperspace Speed-Dust & Warp Streaks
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

  // ---- 6. 6 Sculpted Sci-Fi Armored Hyper-Boost Gates (Segmented Pylons + Swirling Warp Membrane!)
  const boostRings = [];
  const boostRingMat = new THREE.MeshBasicMaterial({ color: '#22d3ee', toneMapped: false });
  registerRgb(boostRingMat, 0.16, 0.25, 0.96, 0.6);
  const gateFrameMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.82, roughness: 0.26 });
  const gateFieldMat = new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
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
        if (r > 1.0) discard;
        float wave = 0.5 + 0.5 * sin(r * 18.0 - uTime * 5.5);
        float rim = smoothstep(0.55, 0.98, r) * (1.0 - smoothstep(0.95, 1.0, r));
        float core = (1.0 - r) * 0.12 * wave;
        vec3 col = mix(vec3(0.14, 0.82, 0.98), vec3(0.68, 0.34, 0.98), r);
        gl_FragColor = vec4(col, rim * 0.52 + core);
      }
    `,
  });

  const ringCoords = [
    { x: 18, y: 9.5, z: -14, ry: -0.55 },
    { x: -19, y: -1.5, z: -16, ry: 0.55 },
    { x: 0, y: 12.5, z: -36, ry: 0.08 },
    { x: 40, y: 3.5, z: -4, ry: 0.12 },
    { x: -40, y: 9.0, z: -6, ry: -0.12 },
    { x: 0, y: 2.5, z: 38, ry: 0 },
  ];
  const gateOuterGeo = new THREE.TorusGeometry(4.85, 0.22, 8, 36);
  const gateEmitterGeo = new THREE.TorusGeometry(4.35, 0.1, 8, 36);
  const gatePylonGeo = new THREE.BoxGeometry(0.46, 0.85, 0.62);
  const gateFieldGeo = new THREE.CircleGeometry(4.3, 28);

  ringCoords.forEach((rc, idx) => {
    const rg = new THREE.Group();
    rg.position.set(rc.x, rc.y, rc.z);
    rg.rotation.y = rc.ry;
    const frame = new THREE.Mesh(gateOuterGeo, gateFrameMat);
    const emitter = new THREE.Mesh(gateEmitterGeo, boostRingMat);
    const field = new THREE.Mesh(gateFieldGeo, gateFieldMat);
    rg.add(frame, emitter, field);
    for (let k = 0; k < 6; k++) {
      const ka = (k / 6) * Math.PI * 2;
      const pylon = new THREE.Mesh(gatePylonGeo, gateFrameMat);
      pylon.position.set(Math.cos(ka) * 4.85, Math.sin(ka) * 4.85, 0);
      pylon.rotation.z = ka + Math.PI / 2;
      rg.add(pylon);
    }
    spaceScene.add(rg);
    boostRings.push({ x: rc.x, y: rc.y, z: rc.z, r: 5.2, cooldown: 0, group: rg, phase: idx * 0.9 });
  });

  // ---- 7. 7 RADICALLY DISTINCT ASTROPHYSICAL 3D PLANETS & COSMIC LANDMARKS (PURE 4K GLSL!)
  const spaceLandmarks = [];
  const spaceClickables = [];
  const spaceAnims = [];
  const planetTimeMats = [];
  const sunWorldPos = new THREE.Vector3(-58, 46, -205);
  const sphereSegW = isMobileGpu ? 44 : 64;
  const sphereSegH = isMobileGpu ? 32 : 48;
  const tagGeo = new THREE.PlaneGeometry(10.8, 2.35);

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

  // 1. 🌍 PLANET BUMI (4K NASA Blue-Marble GLSL Shader: 71% Deep Sapphire Ocean, Tectonic Continents, Cloud Shadows, Sunset Terminator, Megacities & Aurora!)
  let earthAuroraMat = null;
  {
    const g = new THREE.Group();
    const pPos = new THREE.Vector3(0, 0, 56);
    g.position.copy(pPos);
    const earthSunDir = sunWorldPos.clone().sub(pPos).normalize();
    const earthMat = createEarthPlanetMaterial(earthSunDir);
    planetTimeMats.push(earthMat);

    const globe = new THREE.Mesh(new THREE.SphereGeometry(11.0, sphereSegW, sphereSegH), earthMat);
    globe.rotation.z = 0.24;

    earthAuroraMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 } },
      vertexShader: `
        varying vec3 vLocal;
        void main() {
          vLocal = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec3 vLocal;
        void main() {
          float lat = abs(vLocal.y);
          float oval = exp(-pow((lat - 0.84) * 17.0, 2.0));
          if (oval < 0.02) discard;
          float ang = atan(vLocal.z, vLocal.x);
          float curtain = 0.5 + 0.5 * sin(ang * 9.0 + uTime * 1.8) * cos(ang * 15.0 - uTime * 1.3);
          vec3 col = mix(vec3(0.08, 0.95, 0.62), vec3(0.58, 0.28, 0.98), smoothstep(0.79, 0.91, lat));
          float a = oval * (0.26 + 0.66 * curtain);
          gl_FragColor = vec4(col * a, a * 0.82);
        }
      `,
    });
    const auroraShell = new THREE.Mesh(new THREE.SphereGeometry(11.42, 32, 24), earthAuroraMat);
    const atmo = new THREE.Mesh(new THREE.SphereGeometry(12.85, 32, 22), createSoftAtmosphereMaterial('#38bdf8', 1.65, 4.4));
    const dockRing = new THREE.Mesh(
      new THREE.TorusGeometry(14.8, 0.14, 8, 56),
      new THREE.MeshBasicMaterial({ color: '#34d399', transparent: true, opacity: 0.78, toneMapped: false }),
    );
    dockRing.rotation.x = Math.PI / 2;

    // 3D Voronoi-Cratered Moon (Luna) + Orbiting Low-Earth Comms Satellite
    const moonPivot = new THREE.Group();
    const luna = new THREE.Mesh(
      new THREE.SphereGeometry(2.55, 32, 24),
      createLunarVoronoiMaterial(earthSunDir, '#cbd5e1'),
    );
    luna.position.set(19.0, 3.8, -6.0);
    moonPivot.add(luna);

    const satPivot = new THREE.Group();
    satPivot.rotation.z = 0.48;
    const satBus = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.45, 0.65),
      new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.88, roughness: 0.2 }),
    );
    satBus.position.set(13.6, 0, 0);
    const satWing = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.42, 2.4),
      new THREE.MeshBasicMaterial({ color: '#38bdf8' }),
    );
    satWing.position.set(13.6, 0, 0);
    satPivot.add(satBus, satWing);

    g.add(globe, auroraShell, atmo, dockRing, moonPivot, satPivot);
    const lbl = addHoloTag(g, 15.1, '🌍 PLANET BUMI', 'Mendarat ke Pulau 3D Irham', '#34d399');
    spaceScene.add(g);
    spaceAnims.push({ kind: 'spinY', mesh: globe, speed: 0.08 });
    spaceAnims.push({ kind: 'spinY', mesh: moonPivot, speed: 0.22 });
    spaceAnims.push({ kind: 'spinY', mesh: satPivot, speed: -0.68 });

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

  // 2. 🪐 SATURNUS TECH STACK (4K Counter-Flowing Gas Giant + Two-Way Ring/Globe Shadows + Polar Hexagon + Titan & Enceladus!)
  {
    const g = new THREE.Group();
    const pPos = new THREE.Vector3(38, 8.5, -38);
    g.position.copy(pPos);
    const satSunDir = sunWorldPos.clone().sub(pPos).normalize();

    const ringTilt = new THREE.Group();
    ringTilt.rotation.set(-0.34, 0.22, 0.14);
    ringTilt.updateMatrixWorld(true);
    const ringWorldNormal = new THREE.Vector3(0, 1, 0).applyEuler(ringTilt.rotation).normalize();

    const satMat = createSaturnPlanetMaterial(satSunDir, pPos, ringWorldNormal);
    planetTimeMats.push(satMat);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(9.2, sphereSegW, sphereSegH), satMat);
    globe.scale.set(1.0, 0.9, 1.0);
    const atmo = new THREE.Mesh(new THREE.SphereGeometry(10.6, 28, 20), createSoftAtmosphereMaterial('#fcd34d', 1.22, 4.5));

    const ringGeo = new THREE.RingGeometry(11.2, 22.8, 96, 1);
    const ringMat = new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      uniforms: {
        uPlanetPos: { value: pPos },
        uSunDir: { value: satSunDir },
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
          float t = clamp((r - 11.2) / (22.8 - 11.2), 0.0, 1.0);
          float fine = 0.62 + 0.38 * sin(t * 125.0) * cos(t * 47.0);
          float med = 0.74 + 0.26 * sin(t * 28.0 + 1.1);
          float cRing = smoothstep(0.0, 0.16, t) * 0.68 + 0.32;
          float cassini = 1.0 - smoothstep(0.59, 0.618, t) * (1.0 - smoothstep(0.662, 0.692, t)) * 0.94;
          float encke = 1.0 - smoothstep(0.855, 0.866, t) * (1.0 - smoothstep(0.878, 0.892, t)) * 0.84;
          float fRing = exp(-pow((t - 0.975) * 65.0, 2.0)) * 0.75;
          float edgeFade = smoothstep(0.0, 0.04, t) * (1.0 - smoothstep(0.93, 0.96, t)) + fRing;

          vec3 innerCol = vec3(0.68, 0.58, 0.48);
          vec3 brightCol = vec3(0.98, 0.90, 0.74);
          vec3 outerCol = vec3(0.68, 0.82, 0.96);
          vec3 col = mix(innerCol, brightCol, smoothstep(0.14, 0.54, t));
          col = mix(col, outerCol, smoothstep(0.68, 0.95, t) * 0.68);

          vec3 rel = vWorldPos - uPlanetPos;
          float proj = dot(rel, uSunDir);
          float perp = length(rel - uSunDir * proj);
          float shadow = proj < 0.0 ? smoothstep(8.1, 9.5, perp) * 0.88 + 0.12 : 1.0;

          float alpha = clamp(edgeFade * cRing * cassini * encke * (0.46 + 0.5 * fine * med), 0.0, 0.95);
          gl_FragColor = vec4(col * shadow, alpha);
        }
      `,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ringTilt.add(ring);

    const satMoons = new THREE.Group();
    const titanGrp = new THREE.Group();
    titanGrp.position.set(24.8, 2.2, 0);
    const titan = new THREE.Mesh(
      new THREE.SphereGeometry(1.62, 20, 16),
      new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.65 }),
    );
    const titanHaze = new THREE.Mesh(
      new THREE.SphereGeometry(2.02, 16, 12),
      createSoftAtmosphereMaterial('#fbbf24', 1.45, 3.3),
    );
    titanGrp.add(titan, titanHaze);

    const encelGrp = new THREE.Group();
    encelGrp.position.set(-19.8, -1.8, 12.2);
    const encel = new THREE.Mesh(
      new THREE.SphereGeometry(0.98, 18, 14),
      createLunarVoronoiMaterial(satSunDir, '#e0f2fe'),
    );
    const cryoPlume = new THREE.Mesh(
      new THREE.ConeGeometry(0.42, 2.1, 10, 1, true),
      new THREE.MeshBasicMaterial({ color: '#bae6fd', transparent: true, opacity: 0.42, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    cryoPlume.position.y = -1.75;
    encelGrp.add(encel, cryoPlume);
    satMoons.add(titanGrp, encelGrp);

    g.add(globe, atmo, ringTilt, satMoons);
    const lbl = addHoloTag(g, 13.8, '🪐 SATURNUS TECH STACK', 'Full-Stack · 3D · Mobile Skills', '#fbbf24');
    spaceScene.add(g);
    spaceAnims.push({ kind: 'spinY', mesh: globe, speed: 0.14 });
    spaceAnims.push({ kind: 'spinY', mesh: satMoons, speed: 0.28 });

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

  // 3. 🔴 MARS · 24 REPO GITHUB (4K 3D-Voronoi Cratered Red Planet + Valles Marineris + Olympus Mons + Phobos & Probe!)
  {
    const g = new THREE.Group();
    const pPos = new THREE.Vector3(-40, -5.5, -40);
    g.position.copy(pPos);
    const marsSunDir = sunWorldPos.clone().sub(pPos).normalize();
    const marsMat = createMarsPlanetMaterial(marsSunDir);
    planetTimeMats.push(marsMat);

    const globe = new THREE.Mesh(new THREE.SphereGeometry(8.4, sphereSegW, sphereSegH), marsMat);
    const atmo = new THREE.Mesh(new THREE.SphereGeometry(9.65, 28, 20), createSoftAtmosphereMaterial('#fb923c', 1.28, 4.3));

    const moonOrbit = new THREE.Group();
    const phobos = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.12, 2),
      createLunarVoronoiMaterial(marsSunDir, '#9a8478'),
    );
    phobos.scale.set(1.3, 0.82, 0.94);
    phobos.position.set(12.4, 2.2, 0);
    const deimos = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.68, 2),
      createLunarVoronoiMaterial(marsSunDir, '#b8a69a'),
    );
    deimos.position.set(-14.6, -2.5, 6.2);

    const probe = new THREE.Group();
    probe.position.set(0, 4.2, 11.0);
    const pBus = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.55, 0.75),
      new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.9, roughness: 0.2 }),
    );
    const pWings = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.05, 0.55),
      new THREE.MeshBasicMaterial({ color: '#38bdf8' }),
    );
    const pDish = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.08, 0.18, 12),
      new THREE.MeshStandardMaterial({ color: '#f8fafc', metalness: 0.4, roughness: 0.3 }),
    );
    pDish.position.y = 0.42;
    probe.add(pBus, pWings, pDish);
    moonOrbit.add(phobos, deimos, probe);

    g.add(globe, atmo, moonOrbit);
    const lbl = addHoloTag(g, 11.8, '🔴 MARS · 24 REPO', 'Katalog Lengkap GitHub @starfollowme', '#f97316');
    spaceScene.add(g);
    spaceAnims.push({ kind: 'spinY', mesh: globe, speed: 0.14 });
    spaceAnims.push({ kind: 'spinY', mesh: moonOrbit, speed: 0.48 });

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

  // 4. 🛰 STASIUN ORBIT IRHAM-11 (Dual Counter-Rotating Centrifuge Rings + Docking Bay + 8 Solar Arrays!)
  {
    const g = new THREE.Group();
    g.position.set(48, -3.5, 22);
    const stationRoot = new THREE.Group();
    stationRoot.rotation.z = 0.14;
    const { albedo: stTex, bump: stBump } = createShipHullMaps();
    const metalMat = new THREE.MeshStandardMaterial({ map: stTex, bumpMap: stBump, bumpScale: 0.035, color: '#e2e8f0', metalness: 0.68, roughness: 0.25 });
    const trussMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.82, roughness: 0.3 });
    const goldFoilMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.9, roughness: 0.2 });
    const radiatorWhiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', metalness: 0.25, roughness: 0.35 });
    const panelMat = new THREE.MeshStandardMaterial({ map: createSolarPanelTexture(), metalness: 0.68, roughness: 0.18 });
    const windowGlow = new THREE.MeshBasicMaterial({ color: '#7dd3fc', toneMapped: false });
    const dockBayGlow = new THREE.MeshBasicMaterial({ color: '#22d3ee', toneMapped: false });

    const spineCyl = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.32, 14.2, 18), metalMat);
    const goldNodeA = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.62, 1.6, 14), goldFoilMat);
    const goldNodeB = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.48, 1.2, 14), goldFoilMat);
    goldNodeB.position.y = 3.2;
    const lowerLab = new THREE.Mesh(new THREE.SphereGeometry(2.15, 20, 14), metalMat);
    lowerLab.position.y = -4.2;

    const dockCollar = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.65, 1.8, 14), trussMat);
    dockCollar.rotation.x = Math.PI / 2;
    dockCollar.position.set(0, 0, -2.1);
    const dockPortal = new THREE.Mesh(new THREE.CircleGeometry(1.15, 16), dockBayGlow);
    dockPortal.rotation.y = Math.PI;
    dockPortal.position.set(0, 0, -3.02);
    const dockGuideRing = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.06, 8, 24), dockBayGlow);
    dockGuideRing.position.set(0, 0, -3.55);

    const upperDeck = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 1.45, 2.2, 16), metalMat);
    upperDeck.position.y = 4.6;
    const cupola = new THREE.Mesh(new THREE.SphereGeometry(1.32, 16, 12), windowGlow);
    cupola.position.y = 5.95;
    const commDish = new THREE.Mesh(new THREE.SphereGeometry(1.85, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.45), metalMat);
    commDish.rotation.x = Math.PI;
    commDish.position.y = -7.6;
    const commBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.26, 6.5, 8, 1, true),
      new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    commBeam.position.y = -10.8;
    stationRoot.add(spineCyl, goldNodeA, goldNodeB, lowerLab, dockCollar, dockPortal, dockGuideRing, upperDeck, cupola, commDish, commBeam);

    const gravRingOuter = new THREE.Group();
    const ringHull = new THREE.Mesh(new THREE.TorusGeometry(6.6, 0.78, 14, 42), metalMat);
    ringHull.rotation.x = Math.PI / 2;
    const ringStrip = new THREE.Mesh(new THREE.TorusGeometry(7.38, 0.085, 6, 42), windowGlow);
    ringStrip.rotation.x = Math.PI / 2;
    gravRingOuter.add(ringHull, ringStrip);
    for (let s = 0; s < 6; s++) {
      const sa = (s / 6) * Math.PI * 2;
      if (s < 3) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 13.0), trussMat);
        spoke.rotation.y = sa;
        gravRingOuter.add(spoke);
      }
      const habPod = new THREE.Mesh(new RoundedBoxGeometry(1.65, 1.25, 2.25, 2, 0.14), s % 2 === 0 ? metalMat : goldFoilMat);
      habPod.position.set(Math.cos(sa) * 6.6, 0, Math.sin(sa) * 6.6);
      habPod.rotation.y = -sa;
      gravRingOuter.add(habPod);
    }

    const gravRingInner = new THREE.Group();
    gravRingInner.position.y = 2.6;
    const innerHull = new THREE.Mesh(new THREE.TorusGeometry(3.85, 0.44, 10, 32), trussMat);
    innerHull.rotation.x = Math.PI / 2;
    const innerWin = new THREE.Mesh(new THREE.TorusGeometry(4.28, 0.06, 6, 32), dockBayGlow);
    innerWin.rotation.x = Math.PI / 2;
    const innerSpoke = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.24, 0.24), trussMat);
    gravRingInner.add(innerHull, innerWin, innerSpoke);
    stationRoot.add(gravRingOuter, gravRingInner);

    const boom = new THREE.Mesh(new THREE.BoxGeometry(24.0, 0.42, 0.42), trussMat);
    stationRoot.add(boom);
    const wingGeo = new THREE.BoxGeometry(2.75, 0.08, 9.4);
    const radGeo = new THREE.BoxGeometry(1.8, 3.2, 0.06);
    [-10.6, -7.4, 7.4, 10.6].forEach((wx) => {
      const topWing = new THREE.Mesh(wingGeo, panelMat);
      topWing.position.set(wx, 0.22, 5.1);
      topWing.rotation.x = 0.24;
      const botWing = new THREE.Mesh(wingGeo, panelMat);
      botWing.position.set(wx, -0.22, -5.1);
      botWing.rotation.x = 0.24;
      stationRoot.add(topWing, botWing);
    });
    [-4.6, 4.6].forEach((rx) => {
      const rad = new THREE.Mesh(radGeo, radiatorWhiteMat);
      rad.position.set(rx, -1.9, 0);
      stationRoot.add(rad);
    });

    g.add(stationRoot);
    const lbl = addHoloTag(g, 10.4, '🛰 STASIUN IRHAM-11', 'Profil · SMKN 11 Bandung · Lab 3D', '#38bdf8');
    spaceScene.add(g);
    spaceAnims.push({ kind: 'spinY', mesh: gravRingOuter, speed: 0.42 });
    spaceAnims.push({ kind: 'spinY', mesh: gravRingInner, speed: -0.64 });
    spaceAnims.push({ kind: 'spinY', mesh: stationRoot, speed: 0.07 });

    const lm = {
      id: 'station',
      icon: '🛰',
      x: 48,
      y: -3.5,
      z: 22,
      r: 12.6,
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

  // 5. ❄️ PLANET NEPTUNUS · SNBT 3D (Supersonic Ringed Azure Ice-Giant + Diamond Lightning + 7 Shepherd Crystal Moonlets!)
  let nebulaVeilMat = null;
  {
    const g = new THREE.Group();
    const pPos = new THREE.Vector3(-48, 15.0, 20);
    g.position.copy(pPos);
    const nepSunDir = sunWorldPos.clone().sub(pPos).normalize();
    const nepMat = createNeptunePlanetMaterial(nepSunDir);
    planetTimeMats.push(nepMat);

    const globe = new THREE.Mesh(new THREE.SphereGeometry(8.5, sphereSegW, sphereSegH), nepMat);
    globe.rotation.z = 0.48; // Dramatic Uranus/Neptune axial tilt!
    const atmo = new THREE.Mesh(new THREE.SphereGeometry(9.85, 28, 20), createSoftAtmosphereMaterial('#22d3ee', 1.55, 4.1));

    // High-Inclination Translucent Gossamer Methane-Ice Rings (68 deg tilt — totally distinct from Saturn!)
    const iceRingMat = new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        varying vec2 vPos;
        void main() {
          vPos = position.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vPos;
        void main() {
          float r = length(vPos);
          float t = clamp((r - 10.6) / (17.2 - 10.6), 0.0, 1.0);
          float arcs = 0.55 + 0.45 * sin(t * 68.0) * cos(t * 21.0);
          float adamsRing = exp(-pow((t - 0.86) * 28.0, 2.0)) * 0.9;
          float leverrier = exp(-pow((t - 0.34) * 22.0, 2.0)) * 0.75;
          float fade = smoothstep(0.0, 0.08, t) * (1.0 - smoothstep(0.92, 1.0, t));
          vec3 col = mix(vec3(0.14, 0.78, 1.0), vec3(0.68, 0.88, 1.0), t);
          float a = fade * (0.16 * arcs + adamsRing * 0.55 + leverrier * 0.42);
          gl_FragColor = vec4(col, a);
        }
      `,
    });
    const iceRing = new THREE.Mesh(new THREE.RingGeometry(10.6, 17.2, 84, 1), iceRingMat);
    iceRing.rotation.set(0.42, 0.35, 0.68);

    // Subtle Star-Nursery Nebula Backdrop Veil behind the Ice Giant
    nebulaVeilMat = new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.DoubleSide,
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
          if (r > 1.0) discard;
          float ang = atan(p.y, p.x);
          float w1 = 0.5 + 0.5 * sin(ang * 3.0 + r * 6.5 - uTime * 0.6);
          float cloud = pow(1.0 - r, 2.2) * (0.35 + 0.65 * w1);
          vec3 col = mix(vec3(0.06, 0.72, 0.98), vec3(0.56, 0.22, 0.96), w1);
          gl_FragColor = vec4(col * 0.65, cloud * 0.28);
        }
      `,
    });
    const veil = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), nebulaVeilMat);
    spaceAnims.push({ kind: 'billboard', mesh: veil });

    // 7 Small Shepherd Diamond-Quartz Moonlets orbiting outside Neptune's rings
    const hexCrystalGeo = buildHexCrystalGeometry(0.42, 1.55, 0.45);
    const orbitGrp = new THREE.Group();
    orbitGrp.rotation.set(0.42, 0.35, 0.68);
    const cols = ['#67e8f9', '#38bdf8', '#a5f3fc', '#818cf8', '#c084fc', '#2dd4bf', '#f472b6'];
    cols.forEach((hex, idx) => {
      const a = (idx / 7) * Math.PI * 2;
      const m = new THREE.Mesh(
        hexCrystalGeo,
        new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.55, metalness: 0.6, roughness: 0.1, flatShading: true }),
      );
      m.position.set(Math.cos(a) * 14.2, Math.sin(a) * 14.2, 0);
      orbitGrp.add(m);
    });

    g.add(veil, globe, atmo, iceRing, orbitGrp);
    const lbl = addHoloTag(g, 12.6, '❄️ NEPTUNUS · SNBT 3D', '4.375 Soal · Raksasa Es Berlian', '#22d3ee');
    spaceScene.add(g);
    spaceAnims.push({ kind: 'spinY', mesh: globe, speed: 0.22 });
    spaceAnims.push({ kind: 'spinZ', mesh: orbitGrp, speed: 0.36 });

    const lm = {
      id: 'nebula-snbt',
      icon: '❄️',
      x: -48,
      y: 15.0,
      z: 20,
      r: 13.5,
      visited: false,
      color: '#22d3ee',
      name: { id: 'Planet Neptunus SNBT 3D', en: 'Neptune Ice-Giant SNBT 3D' },
      pad: {
        id: 'space-snbt',
        type: 'project',
        payload: 'latihan-snbt-3d',
        color: '#06b6d4',
        label: { id: '❄️ Planet Neptunus · RuangSNBT 3D', en: '❄️ Neptune · RuangSNBT 3D' },
        sublabel: { id: 'Buka Proyek 4.375 Soal & Live Demo', en: 'Open 3D SNBT App & Live Demo' },
      },
    };
    spaceLandmarks.push(lm);
    registerSpaceClickable([globe, lbl], lm);
  }

  // 6. 🌋 PLANET VULKANIK PYROS · 8 PROYEK UNGGULAN (Cracked-Obsidian Crust + Flowing Molten Magma Rivers + Ember Ring!)
  {
    const g = new THREE.Group();
    const pPos = new THREE.Vector3(-6, -15.5, -62);
    g.position.copy(pPos);
    const pyrosSunDir = sunWorldPos.clone().sub(pPos).normalize();
    const pyrosMat = createPyrosLavaPlanetMaterial(pyrosSunDir);
    planetTimeMats.push(pyrosMat);

    const globe = new THREE.Mesh(new THREE.SphereGeometry(7.8, sphereSegW, sphereSegH), pyrosMat);
    const atmo = new THREE.Mesh(new THREE.SphereGeometry(9.15, 28, 20), createSoftAtmosphereMaterial('#f97316', 1.65, 3.8));

    // Glowing Volcanic Slag & Molten Cinder Debris Ring!
    const emberRingMat = new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        varying vec2 vPos;
        void main() {
          vPos = position.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vPos;
        void main() {
          float r = length(vPos);
          float t = clamp((r - 9.8) / (15.2 - 9.8), 0.0, 1.0);
          float bands = 0.5 + 0.5 * sin(t * 54.0) * cos(t * 19.0);
          float fade = smoothstep(0.0, 0.12, t) * (1.0 - smoothstep(0.84, 1.0, t));
          vec3 col = mix(vec3(1.0, 0.55, 0.08), vec3(0.75, 0.12, 0.04), t);
          gl_FragColor = vec4(col, fade * bands * 0.58);
        }
      `,
    });
    const emberRing = new THREE.Mesh(new THREE.RingGeometry(9.8, 15.2, 72, 1), emberRingMat);
    emberRing.rotation.set(Math.PI / 2 - 0.28, -0.24, 0.15);

    const cinderOrbit = new THREE.Group();
    const cinderMoon = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.05, 2),
      createLunarVoronoiMaterial(pyrosSunDir, '#57534e'),
    );
    cinderMoon.position.set(12.2, 1.8, 0);
    cinderOrbit.add(cinderMoon);

    g.add(globe, atmo, emberRing, cinderOrbit);
    const lbl = addHoloTag(g, 11.2, '🌋 PLANET PYROS · PROYEK', '8 Proyek Unggulan Full-Stack & Mobile', '#fb923c');
    spaceScene.add(g);
    spaceAnims.push({ kind: 'spinY', mesh: globe, speed: 0.11 });
    spaceAnims.push({ kind: 'spinY', mesh: cinderOrbit, speed: 0.42 });

    const lm = {
      id: 'pyros',
      icon: '🌋',
      x: -6,
      y: -15.5,
      z: -62,
      r: 12.2,
      visited: false,
      color: '#fb923c',
      name: { id: 'Planet Pyros · 8 Proyek', en: 'Pyros Lava Planet · 8 Projects' },
      pad: {
        id: 'space-pyros',
        type: 'drawer',
        payload: 'projects',
        color: '#ea580c',
        label: { id: '🌋 Planet Pyros · 8 Proyek Unggulan', en: '🌋 Pyros · 8 Featured Projects' },
        sublabel: { id: 'Buka Galeri Proyek Full-Stack & Mobile', en: 'Open Full-Stack & Mobile Showcase' },
      },
    };
    spaceLandmarks.push(lm);
    registerSpaceClickable([globe, lbl], lm);
  }

  // 6. 🕳 BLACK HOLE GARGANTUA (Relativistic Doppler Accretion Disk + 3D Warped Lensing + Twin Polar Quasar Jets!)
  let blackHoleDiskMat = null;
  let blackHoleLensMat = null;
  let blackHoleLensMesh = null;
  let blackHoleJetMat = null;
  {
    const g = new THREE.Group();
    g.position.set(0, 16.5, -94);

    const horizon = new THREE.Mesh(
      new THREE.SphereGeometry(6.3, 32, 24),
      new THREE.MeshBasicMaterial({ color: '#000000' }),
    );
    const photonRing = new THREE.Mesh(
      new THREE.SphereGeometry(6.95, 28, 20),
      createSoftAtmosphereMaterial('#fef9c3', 2.65, 5.4),
    );

    // Relativistic Doppler-Beamed Accretion Disk (Approaching side blazes blue-white/gold, receding shifts deep fiery crimson!)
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
          float t = clamp((r - 7.0) / 18.0, 0.0, 1.0);
          float ang = atan(vPos.y, vPos.x);
          float swirl1 = 0.5 + 0.5 * sin(ang * 6.0 - uTime * 3.1 + (1.0 - t) * 16.0);
          float swirl2 = 0.5 + 0.5 * cos(ang * 11.0 - uTime * 4.6 + (1.0 - t) * 28.0);
          float fineRing = 0.72 + 0.28 * sin(t * 52.0 - uTime * 2.0);
          float streak = 0.48 + 0.52 * swirl1 * (0.62 + 0.38 * swirl2) * fineRing;

          // Relativistic Doppler beaming (-X approaching brighter/bluer, +X receding deeper crimson)
          float doppler = clamp(-vPos.x / max(r, 0.01), -1.0, 1.0);
          float beamBoost = 1.0 + doppler * 0.38;

          float innerHot = exp(-t * 4.6);
          float outerFade = smoothstep(0.0, 0.06, t) * (1.0 - smoothstep(0.56, 1.0, t));
          vec3 whiteBlue = vec3(0.92, 0.97, 1.0);
          vec3 goldHot = vec3(1.0, 0.88, 0.62);
          vec3 plasmaOrange = vec3(1.0, 0.44, 0.10);
          vec3 deepCrimson = vec3(0.62, 0.12, 0.46);

          vec3 col = mix(deepCrimson, plasmaOrange, smoothstep(0.96, 0.22, t));
          col = mix(col, mix(goldHot, whiteBlue, max(0.0, doppler) * 0.65), innerHot * 0.96);
          float alpha = outerFade * streak * (0.66 + innerHot * 0.68) * beamBoost;
          gl_FragColor = vec4(col * (1.18 + innerHot * 0.85) * beamBoost, clamp(alpha, 0.0, 1.0));
        }
      `,
    });
    const disk = new THREE.Mesh(new THREE.RingGeometry(7.0, 25.0, 96, 1), blackHoleDiskMat);
    disk.rotation.set(Math.PI / 2 - 0.2, 0, 0.08);

    // Secondary 3D Warped Vertical Accretion Wrap so Gargantua looks volumetric from oblique angles too!
    const warpedDisk = new THREE.Mesh(new THREE.RingGeometry(7.1, 15.8, 72, 1), blackHoleDiskMat);
    warpedDisk.rotation.set(0.18, 0.12, 0);

    // Billboarded Gravitational Einstein Lensing Halo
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
          float ring = exp(-pow((r - 0.40) * 11.0, 2.0));
          float arch = exp(-pow((r - 0.52) * 5.2, 2.0)) * (0.35 + 0.65 * abs(p.y));
          float ang = atan(p.y, p.x);
          float shimmer = 0.82 + 0.18 * sin(ang * 7.0 - uTime * 2.6);
          vec3 col = mix(vec3(0.96, 0.44, 0.12), vec3(1.0, 0.96, 0.78), ring);
          float alpha = (ring * 0.95 + arch * 0.58) * shimmer * smoothstep(0.28, 0.37, r) * (1.0 - smoothstep(0.84, 1.0, r));
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    blackHoleLensMesh = new THREE.Mesh(new THREE.PlaneGeometry(36, 36), blackHoleLensMat);

    // Twin Relativistic Polar Quasar Plasma Jets (North & South Beams!)
    blackHoleJetMat = new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.DoubleSide,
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
          // vUv.y = 1.0 at apex (inside singularity), 0.0 at wide outer jet fade-out!
          float fromCore = vUv.y;
          float radial = 1.0 - abs(vUv.x - 0.5) * 2.0;
          float pulse = 0.76 + 0.24 * sin(vUv.y * 18.0 + uTime * 7.5);
          vec3 col = mix(vec3(0.55, 0.28, 0.98), vec3(0.55, 0.94, 1.0), fromCore);
          float a = pow(fromCore, 2.1) * smoothstep(0.0, 0.28, fromCore) * pulse * 0.48;
          gl_FragColor = vec4(col, a);
        }
      `,
    });
    const jetGeo = new THREE.ConeGeometry(2.6, 24.0, 16, 1, true);
    const northJet = new THREE.Mesh(jetGeo, blackHoleJetMat);
    northJet.position.y = 14.0;
    northJet.rotation.x = Math.PI;
    const southJet = new THREE.Mesh(jetGeo, blackHoleJetMat);
    southJet.position.y = -14.0;

    g.add(horizon, photonRing, disk, warpedDisk, blackHoleLensMesh, northJet, southJet);
    const lbl = addHoloTag(g, 14.8, '🕳 GARGANTUA BLACK HOLE', 'Portal Kontak · CV & Feedback', '#f97316');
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

  // ---- 8. Drivable Player MK-XII Valkyrie Cyber Starfighter!
  const spaceShip = buildCyberSpaceship({ registerRgb });
  spaceShip.root.scale.setScalar(0.92);
  spaceScene.add(spaceShip.root);

  // ---- 8B. 24-Bolt Instanced Wingtip Twin Plasma Laser System + Shockwave Ring!
  const MAX_LASERS = 24;
  const laserInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.15, 0.15, 3.8),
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

  // Expanding Plasma Shockwave Ring on Asteroid Destruction!
  const shockRingMat = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const shockRingMesh = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.05, 28), shockRingMat);
  shockRingMesh.visible = false;
  spaceScene.add(shockRingMesh);
  let shockAnim = 0;

  function fireLasers(shipX, shipY, shipZ, heading, pitch) {
    if (laserCooldown > 0) return false;
    laserCooldown = 0.15;
    spaceShip.triggerMuzzleFlash();
    const cosP = Math.cos(pitch);
    const dx = -Math.sin(heading) * cosP;
    const dy = Math.sin(pitch);
    const dz = -Math.cos(heading) * cosP;
    const rx = Math.cos(heading);
    const rz = -Math.sin(heading);
    const boltSpeed = 176;

    [-3.55, 3.55].forEach((wingOff, idx) => {
      const slot = laserCursor;
      laserCursor = (laserCursor + 1) % MAX_LASERS;
      const b = lasers[slot];
      b.x = shipX + rx * wingOff + dx * 1.5;
      b.y = shipY + dy * 1.5;
      b.z = shipZ + rz * wingOff + dz * 1.5;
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
    new THREE.TorusGeometry(3.0, 0.14, 8, 32),
    new THREE.MeshBasicMaterial({ color: '#22d3ee', toneMapped: false }),
  );
  abRing.rotation.x = Math.PI / 2;
  const abInner = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.7, 0),
    new THREE.MeshBasicMaterial({ color: '#f0f9ff', toneMapped: false }),
  );
  autoBeacon.add(abRing, abInner);
  autoBeacon.visible = false;
  spaceScene.add(autoBeacon);

  // ---- 9. Space Ion Trail & Explosion Particle Pool (68 spheres = 1 InstancedMesh Draw Call!)
  const MAX_ION = 68;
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
    p.life = 0.54;
    p.maxLife = 0.54;
    p.sc = sc;
    ionInst.setColorAt(idx, ionCol.set(hex));
    if (ionInst.instanceColor) ionInst.instanceColor.needsUpdate = true;
  }

  function stepSpaceVisuals(
    dt,
    now,
    camera,
    camPos,
    shipPos,
    shipHeading,
    shipPitch,
    boosting,
    speed,
    onAsteroidDestroyed,
    shipSteer = 0,
  ) {
    nebulaDome.material.uniforms.uTime.value = now;
    spaceStarMat.uniforms.uTime.value = now;
    sunCoreMat.uniforms.uTime.value = now;
    coronaMat.uniforms.uTime.value = now;
    gateFieldMat.uniforms.uTime.value = now;
    sunCorona.lookAt(camera.position);
    for (let i = 0; i < planetTimeMats.length; i++) {
      planetTimeMats[i].uniforms.uTime.value = now;
    }
    if (earthAuroraMat) earthAuroraMat.uniforms.uTime.value = now;
    if (nebulaVeilMat) nebulaVeilMat.uniforms.uTime.value = now;
    if (blackHoleDiskMat) blackHoleDiskMat.uniforms.uTime.value = now;
    if (blackHoleLensMat) blackHoleLensMat.uniforms.uTime.value = now;
    if (blackHoleJetMat) blackHoleJetMat.uniforms.uTime.value = now;
    if (blackHoleLensMesh) blackHoleLensMesh.lookAt(camera.position);

    nebulaDome.position.copy(camPos);
    spaceStars.position.copy(camPos);

    // Articulate MK-XII Valkyrie dynamic flight control surfaces, turbofans & vector nozzles!
    spaceShip.updateShipArticulation(dt, now, shipPitch, shipSteer, boosting);

    // Update Orbiting & Destructible Asteroids + Crystal Ore Clusters
    for (let i = 0; i < asteroidCount; i++) {
      const a = asteroidData[i];
      if (!a.alive) {
        a.respawn -= dt;
        if (a.respawn <= 0) a.alive = true;
        else {
          asteroidInst.setMatrixAt(i, aZero);
          oreCrystalInst.setMatrixAt(i, aZero);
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
      if (a.hasOre) {
        aDummy.scale.set(a.sc * 0.55, a.sc * 1.42, a.sc * 0.55);
        aDummy.updateMatrix();
        oreCrystalInst.setMatrixAt(i, aDummy.matrix);
      }
    }
    asteroidInst.instanceMatrix.needsUpdate = true;
    oreCrystalInst.instanceMatrix.needsUpdate = true;

    // Update 2 Sweeping Luminous Comets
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

    // Update Wingtip Twin Plasma Lasers + Asteroid Shatter Collision + Shockwave Ring!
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
          oreCrystalInst.setMatrixAt(j, aZero);
          asteroidInst.instanceMatrix.needsUpdate = true;
          oreCrystalInst.instanceMatrix.needsUpdate = true;
          b.life = 0;
          laserInst.setMatrixAt(i, lZero);
          hit = true;

          // Trigger expanding volumetric shockwave ring!
          shockRingMesh.position.set(a.x, a.y, a.z);
          shockRingMesh.lookAt(camera.position);
          shockRingMesh.visible = true;
          shockAnim = 1.0;

          const boomCols = ['#fde047', '#f97316', '#ef4444', '#22d3ee', '#ffffff'];
          for (let k = 0; k < 18; k++) {
            const th = Math.random() * Math.PI * 2;
            const ph = Math.acos(2 * Math.random() - 1);
            const spd = 8 + Math.random() * 16;
            spawnIon(
              a.x,
              a.y,
              a.z,
              Math.sin(ph) * Math.cos(th) * spd,
              Math.cos(ph) * spd,
              Math.sin(ph) * Math.sin(th) * spd,
              boomCols[k % boomCols.length],
              0.84 + Math.random() * 0.55,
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

    if (shockAnim > 0) {
      shockAnim = Math.max(0, shockAnim - dt * 2.4);
      if (shockAnim <= 0) {
        shockRingMesh.visible = false;
      } else {
        shockRingMesh.lookAt(camera.position);
        shockRingMesh.scale.setScalar(1.0 + (1.0 - shockAnim) * 8.5);
        shockRingMat.opacity = shockAnim * 0.85;
      }
    }

    // Update Starfighter Mach-diamond plasma afterburners
    spaceShip.enginePlasmaMat.uniforms.uTime.value = now;
    spaceShip.enginePlasmaMat.uniforms.uBoost.value = boosting ? 1.0 : 0.0;
    const spdNorm = Math.min(1, Math.abs(speed) / 40);
    const flameZ = boosting ? 1.95 + Math.sin(now * 48) * 0.25 : 0.55 + spdNorm * 0.82 + Math.sin(now * 28) * 0.08;
    const flameXY = boosting ? 1.26 : 0.86 + spdNorm * 0.16;
    for (let i = 0; i < spaceShip.thrusterFlames.length; i++) {
      spaceShip.thrusterFlames[i].scale.set(flameXY, flameXY, flameZ);
    }

    // Animate 3D Hyperspace Warp Streaks aligned with TRUE 3D flight direction
    const cosP = Math.cos(shipPitch);
    const dirX = -Math.sin(shipHeading) * cosP;
    const dirY = Math.sin(shipPitch);
    const dirZ = -Math.cos(shipHeading) * cosP;
    const streakLen = boosting ? 5.6 : 0.44 + spdNorm * 2.2;
    const streakFlow = (boosting ? 60 : 7 + Math.abs(speed) * 0.95) * dt;
    warpInst.material.opacity = boosting ? 0.9 : 0.28 + spdNorm * 0.36;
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
      autoBeacon.rotation.y = now * 2.6;
      autoBeacon.scale.setScalar(0.95 + Math.sin(now * 6) * 0.14);
    }

    for (let i = 0; i < spaceAnims.length; i++) {
      const a = spaceAnims[i];
      if (a.kind === 'spinY') a.mesh.rotation.y = now * a.speed;
      else if (a.kind === 'spinZ') a.mesh.rotation.z = now * a.speed;
      else if (a.kind === 'spinX') a.mesh.rotation.x = now * a.speed;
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
