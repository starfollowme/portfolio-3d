// Living-World layer for the mini island.
// - Stylized shading for every lit model: soft sky rim light + cool contact occlusion near the ground
// - Soft contact shadows pooled around everything standing on the ground (baked once at startup)
// - Slow cloud shadows drifting across the island & sea, and gentle colour patches in the lawn
// - Warm streetlamp light pooled on the ground & everything standing near a lamp at dusk / night
// - GPU wind for all plants (trees, palms, bushes, grass, flowers) + per-instance "shake" when bumped
// - Meadow grass tufts & wildflower patches that follow the 4 seasons
// - Butterflies by day, fireflies by night
// - Little villagers that walk, sit, fish, take selfies, wave at the rover and hop out of its way
// - Cozy chimney smoke
// Everything is instanced or shader-driven, so the whole layer only adds a handful of draw calls.

import * as THREE from 'three';
import { canvasTex, rng } from './kit.js';

// =========================================================================
// 0. SHARED UNIFORMS + TIME-OF-DAY LOOKS
// =========================================================================
export const LIFE = {
  time: { value: 0 },
  wind: { value: 1 },
  rimColor: { value: new THREE.Color('#ffcf9c') },
  rimStrength: { value: 0.3 },
  aoColor: { value: new THREE.Color('#5e4a7c') },
  aoStrength: { value: 0.34 },
  // Rover position (x, y, z): grass & flowers bend away from it
  push: { value: new THREE.Vector3(9999, 99, 9999) },
  // Tiling detail noise: R = drifting cloud shadows, G = lawn colour patches, B = fine breakup
  noise: { value: createLifeNoiseTexture() },
  // Baked contact shadows around everything standing on the island (see createGroundAo)
  aoMap: { value: createBlankTexture() },
  aoScale: { value: 1 / 128 },
  groundAo: { value: 0.6 },
  // Share of direct sunlight a passing cloud blocks (0 at night or with reduced motion)
  cloud: { value: 0.5 },
  // Sun direction xz / y: cloud shadows are projected along the sunlight, so they wrap over tall models
  sunXZ: { value: new THREE.Vector2(0.7, 0.53) },
  // Lawn colour patches: lush shade (A) <-> sun-kissed (B) multipliers, per season
  groundA: { value: new THREE.Color(0.84, 0.94, 0.86) },
  groundB: { value: new THREE.Color(1.1, 1.06, 0.88) },
  // Warm streetlamp light baked next to the contact shadows (aoMap .g): strength per time of day
  lamp: { value: 0 },
  lampColor: { value: new THREE.Color('#ffb15c') },
};

const LOOKS = {
  day: { rim: '#fff3d6', rimStrength: 0.24, ao: '#56688c', aoStrength: 0.3, cloud: 0.58, groundAo: 0.55, lamp: 0 },
  sunset: { rim: '#ffc995', rimStrength: 0.3, ao: '#5e4a7c', aoStrength: 0.34, cloud: 0.5, groundAo: 0.6, lamp: 0.3 },
  night: { rim: '#7f9dff', rimStrength: 0.32, ao: '#1b1d45', aoStrength: 0.38, cloud: 0, groundAo: 0.45, lamp: 1.3 },
};

export function setLifeLook(timeKey, { clouds = true } = {}) {
  const l = LOOKS[timeKey] || LOOKS.sunset;
  LIFE.rimColor.value.set(l.rim);
  LIFE.rimStrength.value = l.rimStrength;
  LIFE.aoColor.value.set(l.ao);
  LIFE.aoStrength.value = l.aoStrength;
  LIFE.cloud.value = clouds ? l.cloud : 0;
  LIFE.groundAo.value = l.groundAo;
  LIFE.lamp.value = l.lamp;
}

const GROUND_TINTS = {
  summer: [
    [0.84, 0.94, 0.86],
    [1.1, 1.06, 0.88],
  ],
  spring: [
    [0.88, 0.96, 0.9],
    [1.08, 1.05, 0.93],
  ],
  autumn: [
    [0.9, 0.86, 0.84],
    [1.09, 1.03, 0.88],
  ],
  winter: [
    [0.93, 0.96, 1.03],
    [1.03, 1.03, 1.01],
  ],
};

export function setLifeSeason(seasonKey) {
  const [a, b] = GROUND_TINTS[seasonKey] || GROUND_TINTS.summer;
  LIFE.groundA.value.setRGB(a[0], a[1], a[2]);
  LIFE.groundB.value.setRGB(b[0], b[1], b[2]);
}

function createBlankTexture() {
  const tex = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  tex.needsUpdate = true;
  return tex;
}

// Seamlessly tiling value-noise FBM, one pattern per channel (normalised to the full 0..1 range)
function createLifeNoiseTexture(size = 128) {
  const channels = [
    { seed: 911, base: 5, octaves: 4 },
    { seed: 312, base: 4, octaves: 4 },
    { seed: 57, base: 16, octaves: 3 },
  ];
  const data = new Uint8Array(size * size * 4);
  channels.forEach((c, ci) => {
    const rand = rng(c.seed);
    const layers = [];
    for (let o = 0; o < c.octaves; o++) {
      const period = c.base << o;
      const lattice = new Float32Array(period * period);
      for (let k = 0; k < lattice.length; k++) lattice[k] = rand();
      layers.push({ period, lattice, amp: 0.5 ** o });
    }
    const vals = new Float32Array(size * size);
    let min = Infinity;
    let max = -Infinity;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        let v = 0;
        let norm = 0;
        for (const L of layers) {
          const p = L.period;
          const fx = (x / size) * p;
          const fy = (y / size) * p;
          const x0 = Math.floor(fx);
          const y0 = Math.floor(fy);
          const tx = fx - x0;
          const ty = fy - y0;
          const sx = tx * tx * (3 - 2 * tx);
          const sy = ty * ty * (3 - 2 * ty);
          const i0 = x0 % p;
          const i1 = (x0 + 1) % p;
          const j0 = y0 % p;
          const j1 = (y0 + 1) % p;
          const a = L.lattice[j0 * p + i0];
          const b = L.lattice[j0 * p + i1];
          const d = L.lattice[j1 * p + i0];
          const e = L.lattice[j1 * p + i1];
          v += (a + (b - a) * sx + (d - a) * sy + (a - b - d + e) * sx * sy) * L.amp;
          norm += L.amp;
        }
        v /= norm;
        vals[y * size + x] = v;
        if (v < min) min = v;
        if (v > max) max = v;
      }
    }
    const span = max - min || 1;
    for (let k = 0; k < vals.length; k++) data[k * 4 + ci] = Math.round(((vals[k] - min) / span) * 255);
  });
  for (let k = 0; k < size * size; k++) data[k * 4 + 3] = 255;
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Soft contact shadows on the ground around everything standing on the island, plus the warm
 * light pools of the streetlamps. Stamp them in world metres (x/z), then bake() blurs both once
 * into LIFE.aoMap (R = contact shadow, G = lamp light).
 */
export function createGroundAo({ size = 256, half = 64 } = {}) {
  const grid = new Float32Array(size * size);
  const light = new Float32Array(size * size);
  const cell = (half * 2) / size;
  const span = (a, b) => [Math.max(0, Math.floor((a + half) / cell)), Math.min(size - 1, Math.floor((b + half) / cell))];
  const put = (i, j, v) => {
    const k = j * size + i;
    if (grid[k] < v) grid[k] = v;
  };

  function stampBox(x0, z0, x1, z1, v = 1) {
    const [i0, i1] = span(x0, x1);
    const [j0, j1] = span(z0, z1);
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) put(i, j, v);
    }
  }

  // Soft round footprint (tree canopies, palm bases...)
  function stampDisk(x, z, r, v = 1) {
    const [i0, i1] = span(x - r, x + r);
    const [j0, j1] = span(z - r, z + r);
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const dx = -half + (i + 0.5) * cell - x;
        const dz = -half + (j + 0.5) * cell - z;
        const d2 = (dx * dx + dz * dz) / (r * r);
        if (d2 < 1) put(i, j, v * (1 - d2 * 0.5));
      }
    }
  }

  // Oriented footprints: `inside(x, z)` decides per cell centre inside the given bounds
  function stampWhere(x0, z0, x1, z1, inside) {
    const [i0, i1] = span(x0, x1);
    const [j0, j1] = span(z0, z1);
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        if (inside(-half + (i + 0.5) * cell, -half + (j + 0.5) * cell)) put(i, j, 1);
      }
    }
  }

  // Warm light pool under a lamp head: smooth bell falloff, neighbouring lamps add up
  function stampLight(x, z, r, v = 1) {
    const [i0, i1] = span(x - r, x + r);
    const [j0, j1] = span(z - r, z + r);
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const dx = -half + (i + 0.5) * cell - x;
        const dz = -half + (j + 0.5) * cell - z;
        const d2 = (dx * dx + dz * dz) / (r * r);
        if (d2 < 1) light[j * size + i] += v * (1 - d2) * (1 - d2);
      }
    }
  }

  function bake(sigma = 0.8) {
    const s = sigma / cell;
    const r = Math.ceil(s * 3);
    const w = [];
    let sum = 0;
    for (let k = -r; k <= r; k++) {
      const v = Math.exp(-(k * k) / (2 * s * s));
      w.push(v);
      sum += v;
    }
    for (let k = 0; k < w.length; k++) w[k] /= sum;

    // Separable blur per channel. The outer ring stays 0, so anything sampled beyond the island
    // edge gets neither a contact shadow nor lamp light.
    const tmp = new Float32Array(size * size);
    const out = new Uint8Array(size * size * 2);
    [grid, light].forEach((src, ch) => {
      for (let j = 0; j < size; j++) {
        for (let i = 0; i < size; i++) {
          let acc = 0;
          for (let k = -r; k <= r; k++) {
            const ii = i + k;
            if (ii >= 0 && ii < size) acc += src[j * size + ii] * w[k + r];
          }
          tmp[j * size + i] = acc;
        }
      }
      for (let j = 1; j < size - 1; j++) {
        for (let i = 1; i < size - 1; i++) {
          let acc = 0;
          for (let k = -r; k <= r; k++) {
            const jj = j + k;
            if (jj >= 0 && jj < size) acc += tmp[jj * size + i] * w[k + r];
          }
          out[(j * size + i) * 2 + ch] = Math.round(Math.min(1, acc) * 255);
        }
      }
    });
    const tex = new THREE.DataTexture(out, size, size, THREE.RGFormat, THREE.UnsignedByteType);
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    const old = LIFE.aoMap.value;
    LIFE.aoMap.value = tex;
    LIFE.aoScale.value = 1 / (half * 2);
    if (old) old.dispose();
    return tex;
  }

  return { stampBox, stampDisk, stampWhere, stampLight, bake };
}

// =========================================================================
// 1. MATERIAL PATCHER (stylized shading + wind + shake + color gradients)
// =========================================================================
const VERT_WIND = /* glsl */ `
{
  mat4 lifeM = modelMatrix;
  #ifdef USE_INSTANCING
    lifeM = modelMatrix * instanceMatrix;
  #endif
  vec3 lifeWP = (lifeM * vec4(transformed, 1.0)).xyz;
  float lifeH = max(lifeWP.y - uLifeWindBase, 0.0);
  float lifePh = lifeWP.x * 0.19 + lifeWP.z * 0.13;
  float lifeT = uLifeTime;
  float lifeGust = 0.6 + 0.4 * sin(lifeT * 0.41 + lifeWP.x * 0.035 - lifeWP.z * 0.028);
  vec2 lifeSway = vec2(
    sin(lifeT * 1.32 + lifePh) + 0.35 * sin(lifeT * 2.63 + lifePh * 1.7) + 0.5,
    0.6 * cos(lifeT * 1.05 + lifePh * 1.3) - 0.3
  ) * (uLifeWindAmp * lifeGust * uLifeWind);
  vec3 lifeDisp = vec3(lifeSway.x, 0.0, lifeSway.y) * (lifeH * lifeH);
  lifeDisp += vec3(
    sin(lifeT * 6.1 + lifeWP.y * 3.7 + lifePh * 2.3),
    0.5 * sin(lifeT * 5.3 + lifeWP.x * 2.9),
    cos(lifeT * 6.7 + lifeWP.z * 3.3 + lifePh)
  ) * (uLifeFlutter * min(lifeH, 1.6) * uLifeWind);
  /*LIFE_SHAKE*/
  /*LIFE_PUSH*/
  mat3 lifeL = mat3(lifeM);
  if (abs(determinant(lifeL)) > 1e-8) transformed += inverse(lifeL) * lifeDisp;
}
`;

const SHAKE_CODE = /* glsl */ `
  float lifeK = aLifeShake * min(lifeH, 3.5);
  lifeDisp.xz += vec2(sin(lifeT * 24.0 + lifePh * 3.0), cos(lifeT * 21.0 + lifePh * 2.0)) * (lifeK * 0.12);
  lifeDisp.y -= lifeK * 0.035 * abs(sin(lifeT * 17.0));
`;

const PUSH_CODE = /* glsl */ `
  vec2 lifePd = lifeWP.xz - uLifePush.xz;
  float lifePl = length(lifePd);
  float lifePk = (1.0 - smoothstep(0.7, 2.1, lifePl)) * (1.0 - step(0.8, uLifePush.y));
  lifeDisp.xz += lifePd / max(lifePl, 0.001) * (lifePk * lifeH * 0.85);
  lifeDisp.y -= lifePk * lifeH * 0.5;
`;

const VERT_WORLD = /* glsl */ `
{
  vec4 lifeWw = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    lifeWw = instanceMatrix * lifeWw;
  #endif
  vLifeW = (modelMatrix * lifeWw).xyz;
}
`;

// Shared by every patched surface: drifting cloud shadows + baked ground contact shadows
const SURFACE_PARS = /* glsl */ `
uniform float uLifeTime;
uniform float uLifeCloud;
uniform float uLifeGroundAo;
uniform float uLifeAoScale;
uniform vec2 uLifeSunXZ;
uniform sampler2D uLifeNoise;
uniform sampler2D uLifeAoMap;
uniform float uLifeLamp;
uniform vec3 uLifeLampColor;
float lifeCloudShadow(vec3 wp) {
  vec2 lifeCp = wp.xz - wp.y * uLifeSunXZ - uLifeTime * vec2(1.1, 0.62);
  return smoothstep(0.5, 0.76, texture2D(uLifeNoise, lifeCp * 0.0112).r) * uLifeCloud;
}
// .r = baked contact shadow, .g = streetlamp light pool
vec2 lifeGroundMap(vec3 wp) {
  return texture2D(uLifeAoMap, wp.xz * uLifeAoScale + 0.5).rg;
}
float lifeGroundAo(vec2 gm) {
  return min(1.0, gm.r * 1.6) * uLifeGroundAo;
}
`;

const FRAG_SHADE = /* glsl */ `
{
  // A passing cloud only blocks the direct sunlight (sky light & shade stay as they are)
  outgoingLight -= (reflectedLight.directDiffuse + reflectedLight.directSpecular) * lifeCloudShadow(vLifeW);
  vec3 lifeUpV = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
  float lifeUp = dot(normal, lifeUpV);
  float lifeAo = clamp(vLifeW.y / uLifeAoHeight, 0.0, 1.0);
  lifeAo = lifeAo * lifeAo * (3.0 - 2.0 * lifeAo);
  float lifeAoW = uLifeAoStrength * uLifeAoMul * (1.0 - lifeAo) * (1.0 - smoothstep(0.45, 0.92, lifeUp));
  // Floors & lawns near the ground also pick up the contact shadows of whatever stands around them
  vec2 lifeGm = lifeGroundMap(vLifeW);
  lifeAoW += lifeGroundAo(lifeGm) * uLifeAoMul * smoothstep(0.55, 0.9, lifeUp) * (1.0 - smoothstep(0.1, 0.45, vLifeW.y));
  outgoingLight *= mix(vec3(1.0), uLifeAoColor, min(lifeAoW, 0.85));
  // Warm streetlamp light on grass, benches, villagers & the rover passing by (fades out above the lamp heads)
  outgoingLight += diffuseColor.rgb * uLifeLampColor * (lifeGm.g * uLifeLamp * (1.0 - smoothstep(1.6, 3.8, vLifeW.y)));
  // Soft sky rim on silhouettes (side-facing surfaces only, so flat tops never haze over)
  float lifeFr = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
  float lifeSide = (1.0 - smoothstep(0.5, 0.95, lifeUp)) * smoothstep(-0.95, -0.2, lifeUp);
  float lifeRim = lifeFr * lifeFr * lifeFr * lifeSide;
  outgoingLight += uLifeRimColor * (lifeRim * uLifeRimStrength * uLifeRimMul);
}
`;

// Ground, roads & cliffs: no rim/AO restyle, just cloud shadows + contact shadows
const FRAG_GROUND = /* glsl */ `
{
  outgoingLight -= (reflectedLight.directDiffuse + reflectedLight.directSpecular) * lifeCloudShadow(vLifeW);
  vec2 lifeGm = lifeGroundMap(vLifeW);
  outgoingLight *= mix(vec3(1.0), uLifeAoColor, lifeGroundAo(lifeGm));
  outgoingLight += diffuseColor.rgb * uLifeLampColor * (lifeGm.g * uLifeLamp);
}
`;

// Big soft lush / sun-kissed patches across the lawn so it never reads as one flat colour
const GROUND_VAR = /* glsl */ `
{
  float lifeV = texture2D(uLifeNoise, vLifeW.xz * 0.0168 + vec2(0.31, 0.77)).g;
  float lifeF = texture2D(uLifeNoise, vLifeW.xz * 0.071 + vec2(0.13, 0.41)).b;
  diffuseColor.rgb *= mix(uLifeGroundA, uLifeGroundB, smoothstep(0.22, 0.78, lifeV * 0.78 + lifeF * 0.22));
}
`;

// Crisp world-space paving slabs for the big courtyards: thin anti-aliased seams + a slightly different
// tone per slab, faded out with distance so nothing shimmers. Painted borders (saturated) stay clean.
const GROUND_PAVING = /* glsl */ `
{
  vec2 lifeP = vLifeW.xz / 1.5;
  vec2 lifeCell = floor(lifeP);
  vec2 lifeFw = fwidth(lifeP);
  vec2 lifeEdge = min(fract(lifeP), 1.0 - fract(lifeP));
  vec2 lifeIn = smoothstep(vec2(0.014) - lifeFw, vec2(0.014) + lifeFw, lifeEdge);
  float lifeSeam = 1.0 - lifeIn.x * lifeIn.y;
  float lifeRnd = fract(sin(dot(lifeCell, vec2(12.9898, 78.233))) * 43758.5453);
  float lifeHi = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
  float lifeSat = (lifeHi - min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b))) / max(lifeHi, 0.001);
  float lifeK = (1.0 - smoothstep(0.05, 0.2, max(lifeFw.x, lifeFw.y))) * (1.0 - smoothstep(0.45, 0.6, lifeSat));
  diffuseColor.rgb *= 1.0 + lifeK * ((lifeRnd - 0.5) * 0.08 - lifeSeam * 0.17);
}
`;

function surfaceUniforms() {
  return {
    uLifeTime: LIFE.time,
    uLifeCloud: LIFE.cloud,
    uLifeGroundAo: LIFE.groundAo,
    uLifeAoScale: LIFE.aoScale,
    uLifeSunXZ: LIFE.sunXZ,
    uLifeNoise: LIFE.noise,
    uLifeAoMap: LIFE.aoMap,
    uLifeLamp: LIFE.lamp,
    uLifeLampColor: LIFE.lampColor,
  };
}

const patchedMats = new WeakSet();

/**
 * Patch a lit material (Lambert / Standard / Phong) in place.
 * opts.shade    stylized rim light + contact occlusion (default true)
 * opts.wind     { amp, flutter, base } quadratic sway above `base` (world Y) + leaf flutter
 * opts.shake    reads per-instance `aLifeShake` attribute (0..1) for bump wiggles
 * opts.gradient { base, tip } colors mixed by the `aLifeTip` attribute (grass)
 * opts.flower   { stem } colors stem (aLifeTip 0) / petals (1, instance color) / heart (2)
 * opts.upNormals keep normals pointing up on both faces (thin double-sided foliage)
 * opts.push     bend away from the rover (LIFE.push) - grass & flowers
 * opts.ao       contact occlusion on/off (off for vehicles)  opts.rim  rim light multiplier
 */
export function enlivenMaterial(mat, opts = {}) {
  if (!mat || patchedMats.has(mat)) return mat;
  if (!(mat.isMeshLambertMaterial || mat.isMeshStandardMaterial || mat.isMeshPhongMaterial)) return mat;
  patchedMats.add(mat);

  const {
    shade = true,
    wind = null,
    shake = false,
    gradient = null,
    flower = null,
    upNormals = false,
    push = false,
    ao = true,
    rim = 1,
    aoHeight = 1.15,
  } = opts;
  const own = {
    uLifeWindAmp: { value: wind ? wind.amp ?? 0.004 : 0 },
    uLifeWindBase: { value: wind ? wind.base ?? 0 : 0 },
    uLifeFlutter: { value: wind ? wind.flutter ?? 0.01 : 0 },
    uLifeAoHeight: { value: aoHeight },
    uLifeAoMul: { value: ao ? 1 : 0 },
    uLifeRimMul: { value: rim },
    uLifeBase: { value: gradient ? new THREE.Color(gradient.base) : new THREE.Color(1, 1, 1) },
    uLifeTip: { value: gradient ? new THREE.Color(gradient.tip) : new THREE.Color(1, 1, 1) },
    uLifeStem: { value: flower ? new THREE.Color(flower.stem) : new THREE.Color(1, 1, 1) },
  };
  mat.userData.life = own;

  const usesTip = Boolean(gradient || flower);
  const key = `life|${shade ? 'S' : ''}${wind ? 'W' : ''}${shake ? 'K' : ''}${gradient ? 'G' : ''}${flower ? 'F' : ''}${upNormals ? 'U' : ''}${push && wind ? 'P' : ''}`;

  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, own, surfaceUniforms(), {
      uLifeWind: LIFE.wind,
      uLifeRimColor: LIFE.rimColor,
      uLifeRimStrength: LIFE.rimStrength,
      uLifeAoColor: LIFE.aoColor,
      uLifeAoStrength: LIFE.aoStrength,
      uLifePush: LIFE.push,
    });

    let vPars = 'uniform float uLifeTime;\nuniform float uLifeWind;\nuniform float uLifeWindAmp;\nuniform float uLifeWindBase;\nuniform float uLifeFlutter;\nvarying vec3 vLifeW;\n';
    let vBegin = '';
    if (shake) vPars += 'attribute float aLifeShake;\n';
    if (push && wind) vPars += 'uniform vec3 uLifePush;\n';
    if (usesTip) {
      vPars += 'attribute float aLifeTip;\nvarying float vLifeTip;\n';
      vBegin += 'vLifeTip = aLifeTip;\n';
    }
    if (wind) {
      vBegin += VERT_WIND.replace('/*LIFE_SHAKE*/', shake ? SHAKE_CODE : '').replace('/*LIFE_PUSH*/', push ? PUSH_CODE : '');
    }

    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${vPars}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${vBegin}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n${VERT_WORLD}`);

    let fPars = 'varying vec3 vLifeW;\n';
    if (usesTip) fPars += 'varying float vLifeTip;\n';
    if (gradient) fPars += 'uniform vec3 uLifeBase;\nuniform vec3 uLifeTip;\n';
    if (flower) fPars += 'uniform vec3 uLifeStem;\n';
    if (shade) {
      fPars +=
        'uniform vec3 uLifeRimColor;\nuniform float uLifeRimStrength;\nuniform vec3 uLifeAoColor;\nuniform float uLifeAoStrength;\n' +
        'uniform float uLifeAoHeight;\nuniform float uLifeAoMul;\nuniform float uLifeRimMul;\n' +
        SURFACE_PARS;
    }

    let fs = shader.fragmentShader.replace('#include <common>', `#include <common>\n${fPars}`);
    if (gradient) {
      fs = fs.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(uLifeBase, uLifeTip, vLifeTip);');
    }
    if (flower) {
      fs = fs.replace(
        '#include <color_fragment>',
        '#include <color_fragment>\nif (vLifeTip < 0.5) diffuseColor.rgb = uLifeStem;\nelse if (vLifeTip > 1.5) diffuseColor.rgb = vec3(1.0, 0.78, 0.2);',
      );
    }
    if (upNormals) {
      fs = fs.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
    }
    if (shade) {
      fs = fs.replace('#include <opaque_fragment>', `${FRAG_SHADE}\n#include <opaque_fragment>`);
    }
    shader.fragmentShader = fs;
  };
  mat.customProgramCacheKey = () => key;
  mat.needsUpdate = true;
  return mat;
}

/**
 * Light patch for the big flat surfaces (lawn, roads, courts, cliffs): cloud shadows + contact shadows
 * + streetlamp light.
 * opts.variation adds soft lush / sun-kissed colour patches (the main lawn).
 * opts.paving    lays crisp stone slabs in world space (the courtyards).
 */
export function enlivenGround(mat, { variation = false, paving = false } = {}) {
  if (!mat || patchedMats.has(mat)) return mat;
  if (!(mat.isMeshLambertMaterial || mat.isMeshStandardMaterial || mat.isMeshPhongMaterial)) return mat;
  patchedMats.add(mat);
  mat.userData.life = { ground: true };
  const key = `life|ground${variation ? 'V' : ''}${paving ? 'P' : ''}`;

  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, surfaceUniforms(), {
      uLifeAoColor: LIFE.aoColor,
      uLifeGroundA: LIFE.groundA,
      uLifeGroundB: LIFE.groundB,
    });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLifeW;\n')
      .replace('#include <project_vertex>', `#include <project_vertex>\n${VERT_WORLD}`);

    let fPars = `varying vec3 vLifeW;\nuniform vec3 uLifeAoColor;\n${SURFACE_PARS}`;
    if (variation) fPars += 'uniform vec3 uLifeGroundA;\nuniform vec3 uLifeGroundB;\n';
    let fs = shader.fragmentShader.replace('#include <common>', `#include <common>\n${fPars}`);
    if (variation) fs = fs.replace('#include <map_fragment>', `#include <map_fragment>\n${GROUND_VAR}`);
    if (paving) fs = fs.replace('#include <map_fragment>', `#include <map_fragment>\n${GROUND_PAVING}`);
    shader.fragmentShader = fs.replace('#include <opaque_fragment>', `${FRAG_GROUND}\n#include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => key;
  mat.needsUpdate = true;
  return mat;
}

/** Adds a per-instance shake attribute to an InstancedMesh and returns its backing array. */
export function addShakeAttribute(inst) {
  const arr = new Float32Array(inst.count);
  const attr = new THREE.InstancedBufferAttribute(arr, 1);
  attr.setUsage(THREE.DynamicDrawUsage);
  inst.geometry.setAttribute('aLifeShake', attr);
  return attr;
}

/**
 * Keeps bump wiggles alive and decaying. Each target: { x, z, r, attrs: [{ attr, idx: [] }], amt }.
 * Returns hit() / update(dt) helpers.
 */
export function createShakeSystem(targets) {
  const dirty = new Set();
  function poke(t, amount) {
    t.amt = Math.min(1, t.amt + amount);
  }
  function update(dt) {
    for (const t of targets) {
      if (t.amt <= 0 && !t.wasActive) continue;
      t.amt = t.amt > 0.004 ? t.amt * Math.exp(-3.2 * dt) : 0;
      t.wasActive = t.amt > 0;
      for (const a of t.attrs) {
        for (const i of a.idx) a.attr.array[i] = t.amt;
        dirty.add(a.attr);
      }
    }
    if (dirty.size) {
      for (const a of dirty) a.needsUpdate = true;
      dirty.clear();
    }
  }
  return { targets, poke, update };
}

// =========================================================================
// 2. MEADOW: GRASS TUFTS + WILDFLOWER PATCHES (2 DRAW CALLS)
// =========================================================================
const MEADOW_SEASONS = {
  summer: {
    base: '#3d7a30',
    tip: '#a6d46a',
    stem: '#4a8a3c',
    flowers: ['#fffbeb', '#fde047', '#f472b6', '#c084fc', '#ffffff', '#fb923c'],
    flowerShare: 1,
    grassShare: 1,
  },
  spring: {
    base: '#47893a',
    tip: '#bde27e',
    stem: '#56984a',
    flowers: ['#f9a8d4', '#fbcfe8', '#ffffff', '#f472b6', '#e879f9', '#fde68a'],
    flowerShare: 1,
    grassShare: 1,
  },
  autumn: {
    base: '#7a5a26',
    tip: '#dcb259',
    stem: '#7d6a2f',
    flowers: ['#fb923c', '#f59e0b', '#ef4444', '#fde047', '#c2410c'],
    flowerShare: 0.5,
    grassShare: 0.9,
  },
  winter: {
    base: '#9fb8cf',
    tip: '#f4f9ff',
    stem: '#a7bfd2',
    flowers: ['#ffffff', '#e0f2fe'],
    flowerShare: 0,
    grassShare: 0.55,
  },
};

function makeGrassClumpGeometry(rand) {
  const pos = [];
  const tip = [];
  const nrm = [];
  const blades = 7;
  for (let i = 0; i < blades; i++) {
    const a = (i / blades) * Math.PI * 2 + rand() * 0.7;
    const rad = 0.03 + rand() * 0.13;
    const bx = Math.cos(a) * rad;
    const bz = Math.sin(a) * rad;
    const h = 0.26 + rand() * 0.3;
    const w = 0.045 + rand() * 0.03;
    const lean = 0.06 + rand() * 0.14;
    const tx = bx + Math.cos(a) * lean;
    const tz = bz + Math.sin(a) * lean;
    const px = -Math.sin(a) * w;
    const pz = Math.cos(a) * w;
    pos.push(bx - px, 0, bz - pz, bx + px, 0, bz + pz, tx, h, tz);
    tip.push(0, 0, 1);
    nrm.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('aLifeTip', new THREE.Float32BufferAttribute(tip, 1));
  return g;
}

function makeFlowerGeometry() {
  const pos = [];
  const part = [];
  const h = 0.36;
  // Crossed stem blades
  pos.push(-0.016, 0, 0, 0.016, 0, 0, 0, h, 0);
  pos.push(0, 0, -0.016, 0, 0, 0.016, 0, h, 0);
  part.push(0, 0, 0, 0, 0, 0);
  // Small leaf
  pos.push(0, 0.08, 0, 0.09, 0.15, 0.02, 0.01, 0.16, 0);
  part.push(0, 0, 0);
  // 5 diamond petals, slightly cupped
  const petals = 5;
  const R = 0.135;
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * Math.PI * 2;
    const cx = 0;
    const cz = 0;
    const lx = Math.cos(a - 0.42) * R * 0.5;
    const lz = Math.sin(a - 0.42) * R * 0.5;
    const tx = Math.cos(a) * R;
    const tz = Math.sin(a) * R;
    const rx = Math.cos(a + 0.42) * R * 0.5;
    const rz = Math.sin(a + 0.42) * R * 0.5;
    pos.push(cx, h, cz, lx, h + 0.012, lz, tx, h + 0.03, tz);
    pos.push(cx, h, cz, tx, h + 0.03, tz, rx, h + 0.012, rz);
    part.push(1, 1, 1, 1, 1, 1);
  }
  // Golden heart
  const c = 0.042;
  pos.push(-c, h + 0.018, 0, 0, h + 0.022, c, c, h + 0.018, 0);
  pos.push(-c, h + 0.018, 0, c, h + 0.018, 0, 0, h + 0.022, -c);
  part.push(2, 2, 2, 2, 2, 2);

  const nrm = [];
  for (let i = 0; i < pos.length / 3; i++) nrm.push(0, 1, 0);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('aLifeTip', new THREE.Float32BufferAttribute(part, 1));
  return g;
}

export function createMeadow({ scene, isFree, seed = 2027, grassCount = 2600, flowerCount = 480, area = 47.6 }) {
  const rand = rng(seed);
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();

  // Patchy natural density: low-frequency "noise" from a few sines
  const density = (x, z) =>
    0.42 + 0.3 * Math.sin(x * 0.11 + z * 0.07) + 0.22 * Math.sin(-x * 0.063 + z * 0.13 + 1.7) + 0.12 * Math.sin(x * 0.31 - z * 0.27);

  const grassItems = [];
  let tries = 0;
  while (grassItems.length < grassCount && tries < grassCount * 14) {
    tries++;
    const x = (rand() * 2 - 1) * area;
    const z = (rand() * 2 - 1) * area;
    if (rand() > density(x, z)) continue;
    if (!isFree(x, z)) continue;
    grassItems.push([x, z, rand() * Math.PI * 2, 0.7 + rand() * 0.65, 0.75 + rand() * 0.7, rand()]);
  }
  // Shuffle so lowering the instance count thins grass evenly (quality / winter)
  for (let i = grassItems.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [grassItems[i], grassItems[j]] = [grassItems[j], grassItems[i]];
  }

  const grassMat = enlivenMaterial(new THREE.MeshLambertMaterial({ color: '#ffffff', side: THREE.DoubleSide }), {
    shade: false,
    wind: { amp: 0.34, flutter: 0.016, base: 0 },
    push: true,
    gradient: { base: MEADOW_SEASONS.summer.base, tip: MEADOW_SEASONS.summer.tip },
    upNormals: true,
  });
  const grassGeo = makeGrassClumpGeometry(rng(seed + 1));
  const grass = new THREE.InstancedMesh(grassGeo, grassMat, Math.max(1, grassItems.length));
  grassItems.forEach(([x, z, ry, s, sy, v], i) => {
    dummy.position.set(x, 0, z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(s, s * sy, s);
    dummy.updateMatrix();
    grass.setMatrixAt(i, dummy.matrix);
    // Subtle per-tuft variation (multiplies the season gradient)
    col.setRGB(0.86 + v * 0.14, 0.9 + v * 0.1, 0.84 + (1 - v) * 0.12);
    grass.setColorAt(i, col);
  });
  grass.instanceMatrix.needsUpdate = true;
  if (grass.instanceColor) grass.instanceColor.needsUpdate = true;
  grass.receiveShadow = true;
  grass.castShadow = false;
  grass.name = 'meadow-grass';
  grass.computeBoundingSphere();
  scene.add(grass);

  // ---- Wildflower clusters
  const clusters = [];
  let ctries = 0;
  const clusterTarget = Math.max(8, Math.round(flowerCount / 14));
  while (clusters.length < clusterTarget && ctries < 4000) {
    ctries++;
    const x = (rand() * 2 - 1) * (area - 1.5);
    const z = (rand() * 2 - 1) * (area - 1.5);
    if (!isFree(x, z)) continue;
    if (clusters.some(([cx, cz]) => Math.hypot(cx - x, cz - z) < 6)) continue;
    clusters.push([x, z]);
  }
  const flowerItems = [];
  clusters.forEach(([cx, cz], ci) => {
    const n = 10 + Math.floor(rand() * 9);
    const palIdx = Math.floor(rand() * 6);
    for (let k = 0; k < n && flowerItems.length < flowerCount; k++) {
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(rand()) * 1.9;
      const x = cx + Math.cos(a) * r;
      const z = cz + Math.sin(a) * r;
      if (!isFree(x, z)) continue;
      flowerItems.push([x, z, rand() * Math.PI * 2, 0.8 + rand() * 0.55, (palIdx + (rand() < 0.3 ? 1 : 0)) % 6, ci]);
    }
  });
  for (let i = flowerItems.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [flowerItems[i], flowerItems[j]] = [flowerItems[j], flowerItems[i]];
  }

  const flowerMat = enlivenMaterial(new THREE.MeshLambertMaterial({ color: '#ffffff', side: THREE.DoubleSide }), {
    shade: false,
    wind: { amp: 0.42, flutter: 0.012, base: 0 },
    push: true,
    flower: { stem: MEADOW_SEASONS.summer.stem },
    upNormals: true,
  });
  const flowers = new THREE.InstancedMesh(makeFlowerGeometry(), flowerMat, Math.max(1, flowerItems.length));
  flowerItems.forEach(([x, z, ry, s], i) => {
    dummy.position.set(x, 0, z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(s, s * (0.85 + (i % 5) * 0.08), s);
    dummy.updateMatrix();
    flowers.setMatrixAt(i, dummy.matrix);
  });
  flowers.instanceMatrix.needsUpdate = true;
  flowers.receiveShadow = true;
  flowers.castShadow = false;
  flowers.name = 'meadow-flowers';
  flowers.computeBoundingSphere();
  scene.add(flowers);

  let density01 = 1;
  let season = 'summer';

  function applyCounts() {
    const p = MEADOW_SEASONS[season];
    grass.count = Math.max(1, Math.round(grassItems.length * p.grassShare * density01));
    flowers.count = Math.max(0, Math.round(flowerItems.length * p.flowerShare * (0.6 + 0.4 * density01)));
    flowers.visible = flowers.count > 0;
  }

  function setSeason(key) {
    season = key in MEADOW_SEASONS ? key : 'summer';
    const p = MEADOW_SEASONS[season];
    grassMat.userData.life.uLifeBase.value.set(p.base);
    grassMat.userData.life.uLifeTip.value.set(p.tip);
    flowerMat.userData.life.uLifeStem.value.set(p.stem);
    flowerItems.forEach((f, i) => {
      flowers.setColorAt(i, col.set(p.flowers[f[4] % p.flowers.length]));
    });
    if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;
    applyCounts();
  }

  function setDensity(d) {
    density01 = THREE.MathUtils.clamp(d, 0.2, 1);
    applyCounts();
  }

  setSeason('summer');
  return { grass, flowers, clusters, setSeason, setDensity };
}

// =========================================================================
// 3. BUTTERFLIES (DAY) + FIREFLIES (NIGHT)
// =========================================================================
function createWingTexture() {
  return canvasTex(128, 64, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const wing = (flip) => {
      ctx.save();
      if (flip) {
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
      }
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = 'rgba(28, 18, 40, 0.92)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(94, 22, 28, 18, -0.38, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(84, 45, 18, 13, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(28, 18, 40, 0.85)';
      ctx.beginPath();
      ctx.arc(108, 17, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
      ctx.beginPath();
      ctx.arc(108, 17, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    wing(false);
    wing(true);
    ctx.fillStyle = '#21182e';
    ctx.beginPath();
    ctx.ellipse(w / 2, 30, 4, 22, 0, 0, Math.PI * 2);
    ctx.fill();
  });
}

export function createButterflies({ scene, homes, count = 16, seed = 99 }) {
  const rand = rng(seed);
  const geo = new THREE.PlaneGeometry(0.36, 0.18, 2, 1);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: createWingTexture(),
    alphaTest: 0.45,
    side: THREE.DoubleSide,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uLifeTime = LIFE.time;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uLifeTime;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float lifeFlap = 0.3 + 0.95 * sin(uLifeTime * 19.0 + float(gl_InstanceID) * 2.399);
        float lifeAx = abs(transformed.x);
        transformed.y += lifeAx * sin(lifeFlap);
        transformed.x = sign(transformed.x) * lifeAx * cos(lifeFlap);`,
      );
  };
  mat.customProgramCacheKey = () => 'life|butterfly';

  const palette = ['#f97316', '#facc15', '#38bdf8', '#f472b6', '#a78bfa', '#ffffff', '#34d399'];
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.frustumCulled = false;
  mesh.name = 'butterflies';
  const col = new THREE.Color();
  const list = [];
  for (let i = 0; i < count; i++) {
    const home = homes.length ? homes[Math.floor(rand() * homes.length)] : [0, 0];
    mesh.setColorAt(i, col.set(palette[i % palette.length]));
    list.push({
      hx: home[0],
      hz: home[1],
      rx: 0.8 + rand() * 1.6,
      rz: 0.8 + rand() * 1.6,
      alt: 0.55 + rand() * 0.6,
      speed: 0.35 + rand() * 0.35,
      ph: rand() * 20,
      scale: 0.85 + rand() * 0.4,
      x: home[0],
      y: 1,
      z: home[1],
      yaw: 0,
      flee: 0,
    });
  }
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  scene.add(mesh);

  const dummy = new THREE.Object3D();
  dummy.rotation.order = 'YXZ';
  let wanted = count;

  function update(dt, now, ctx) {
    if (!mesh.visible) return;
    for (let i = 0; i < mesh.count; i++) {
      const b = list[i];
      const t = now * b.speed + b.ph;
      let x = b.hx + Math.sin(t) * b.rx + Math.sin(t * 2.3 + b.ph) * 0.35;
      let z = b.hz + Math.cos(t * 0.8) * b.rz + Math.cos(t * 1.9 + b.ph * 1.3) * 0.3;
      let y = b.alt + Math.sin(t * 1.7) * 0.22 + Math.abs(Math.sin(now * 5.2 + b.ph)) * 0.09;
      if (ctx.carActive) {
        const dx = x - ctx.carX;
        const dz = z - ctx.carZ;
        const d = Math.hypot(dx, dz) || 1;
        const target = d < 4.8 ? 1 : 0;
        b.flee += (target - b.flee) * Math.min(1, dt * (target ? 4.5 : 0.7));
        if (b.flee > 0.001) {
          x += (dx / d) * b.flee * 2.8;
          z += (dz / d) * b.flee * 2.8;
          y += b.flee * 1.9;
        }
      }
      const vx = x - b.x;
      const vz = z - b.z;
      if (vx * vx + vz * vz > 1e-7) {
        const want = Math.atan2(-vx, -vz);
        let diff = want - b.yaw;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        b.yaw += diff * Math.min(1, dt * 9);
      }
      b.x = x;
      b.y = y;
      b.z = z;
      dummy.position.set(x, y, z);
      dummy.rotation.set(-0.3, b.yaw, Math.sin(now * 3.1 + b.ph) * 0.2);
      dummy.scale.setScalar(b.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  function setAmount(share) {
    wanted = Math.round(count * THREE.MathUtils.clamp(share, 0, 1));
    mesh.count = wanted;
    mesh.visible = wanted > 0;
  }

  update(0, 0, { carActive: false });
  return { mesh, update, setAmount };
}

export function createFireflies({ scene, spots, count = 90, seed = 31 }) {
  const rand = rng(seed);
  const pos = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const s = spots[Math.floor(rand() * spots.length)] || [0, 0];
    const a = rand() * Math.PI * 2;
    const r = 0.5 + rand() * 3.2;
    pos[i * 3] = s[0] + Math.cos(a) * r;
    pos[i * 3 + 1] = 0.35 + rand() * 2.1;
    pos[i * 3 + 2] = s[1] + Math.sin(a) * r;
    seeds[i] = rand();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: LIFE.time,
      uOpacity: { value: 0 },
      uColor: { value: new THREE.Color('#e4ff6b') },
    },
    vertexShader: /* glsl */ `
      attribute float aSeed;
      uniform float uTime;
      uniform float uOpacity;
      varying float vGlow;
      void main() {
        vec3 p = position;
        float t = uTime * 0.55 + aSeed * 37.0;
        p.x += sin(t * 0.9) * 0.9 + sin(t * 2.3) * 0.22;
        p.z += cos(t * 0.73) * 0.9 + cos(t * 1.9) * 0.22;
        p.y += sin(t * 1.3) * 0.38;
        float blink = pow(max(0.0, sin(uTime * (0.9 + aSeed * 0.9) + aSeed * 61.0)), 5.0);
        vGlow = (0.55 + 0.45 * blink) * uOpacity;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        // Soft glow sprite: ~10-20 px at the usual 15-25 m follow-camera distance
        gl_PointSize = clamp(360.0 / max(-mv.z, 1.5), 4.0, 30.0) * (0.7 + 0.6 * blink);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      varying float vGlow;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        // (reversed smoothstep edges are undefined and return 0 on ANGLE/D3D)
        float halo = 1.0 - smoothstep(0.0, 0.5, d);
        float core = 1.0 - smoothstep(0.06, 0.2, d);
        float a = (halo * 0.7 + core * 0.7) * vGlow;
        if (a < 0.01) discard;
        gl_FragColor = vec4(mix(uColor, vec3(1.0, 1.0, 0.85), core * 0.6) * (0.85 + a * 0.5), min(a, 1.0));
        #include <colorspace_fragment>
      }
    `,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.visible = false;
  points.name = 'fireflies';
  scene.add(points);

  let target = 0;
  function setAmount(a) {
    target = THREE.MathUtils.clamp(a, 0, 1);
    if (target > 0) points.visible = true;
  }
  function update(dt) {
    const u = mat.uniforms.uOpacity;
    u.value += (target - u.value) * Math.min(1, dt * 1.5);
    if (target === 0 && u.value < 0.01) {
      u.value = 0;
      points.visible = false;
    }
  }
  return { points, setAmount, update };
}

// =========================================================================
// 4. VILLAGERS (8 INSTANCED PART MESHES FOR THE WHOLE CROWD)
// =========================================================================
function createBlobShadowTexture() {
  return canvasTex(64, 64, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(20, 14, 30, 0.42)');
    g.addColorStop(0.55, 'rgba(20, 14, 30, 0.2)');
    g.addColorStop(1, 'rgba(20, 14, 30, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

const tmpV = new THREE.Vector3();

function angleLerp(a, b, t) {
  let d = b - a;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  return a + d * t;
}

/**
 * defs: [{ kind: 'walk'|'sit'|'fish'|'watch'|'selfie', path?, x?, y?, z?, yaw?, shirt, pants, skin, hair, hat?, speed? }]
 */
export function createVillagers({ scene, defs }) {
  const N = defs.length;
  const legGeo = new THREE.CapsuleGeometry(0.075, 0.2, 2, 7);
  legGeo.translate(0, -0.17, 0);
  const bodyGeo = new THREE.CapsuleGeometry(0.17, 0.2, 3, 10);
  const armGeo = new THREE.CapsuleGeometry(0.052, 0.22, 2, 6);
  armGeo.translate(0, -0.15, 0);
  const headGeo = new THREE.SphereGeometry(0.21, 14, 10);
  const hairGeo = new THREE.SphereGeometry(0.226, 14, 7, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const eyeGeo = new THREE.SphereGeometry(0.036, 6, 4);
  const hatGeo = new THREE.ConeGeometry(0.42, 0.2, 14);
  const propGeo = new THREE.BoxGeometry(1, 1, 1);
  const shadowGeo = new THREE.PlaneGeometry(0.95, 0.95);
  shadowGeo.rotateX(-Math.PI / 2);

  const lambert = () => enlivenMaterial(new THREE.MeshLambertMaterial({ color: '#ffffff' }), { aoHeight: 0.9 });
  const mk = (geo, mat, n, name) => {
    const m = new THREE.InstancedMesh(geo, mat, n);
    m.frustumCulled = false;
    m.castShadow = false;
    m.receiveShadow = true;
    m.name = name;
    scene.add(m);
    return m;
  };
  const legs = mk(legGeo, lambert(), N * 2, 'villager-legs');
  const bodies = mk(bodyGeo, lambert(), N, 'villager-bodies');
  const arms = mk(armGeo, lambert(), N * 2, 'villager-arms');
  const heads = mk(headGeo, lambert(), N, 'villager-heads');
  const hairs = mk(hairGeo, lambert(), N, 'villager-hair');
  const hats = mk(hatGeo, lambert(), N, 'villager-hats');
  const eyes = mk(eyeGeo, new THREE.MeshBasicMaterial({ color: '#1c1326' }), N * 2, 'villager-eyes');
  const props = mk(propGeo, lambert(), N * 3, 'villager-props');
  const shadowMat = new THREE.MeshBasicMaterial({
    map: createBlobShadowTexture(),
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
  });
  const shadows = mk(shadowGeo, shadowMat, N, 'villager-shadows');
  shadows.receiveShadow = false;

  const col = new THREE.Color();
  const zero = new THREE.Matrix4().makeScale(0, 0, 0);

  // Reusable rig (one Object3D hierarchy posed per villager each frame)
  const rig = new THREE.Object3D();
  rig.rotation.order = 'YXZ';
  const body = new THREE.Object3D();
  const head = new THREE.Object3D();
  head.rotation.order = 'YXZ';
  const hair = new THREE.Object3D();
  const hat = new THREE.Object3D();
  const eyeL = new THREE.Object3D();
  const eyeR = new THREE.Object3D();
  const legL = new THREE.Object3D();
  const legR = new THREE.Object3D();
  const armL = new THREE.Object3D();
  const armR = new THREE.Object3D();
  armL.rotation.order = 'ZXY';
  armR.rotation.order = 'ZXY';
  const phone = new THREE.Object3D(); // selfie phone, held in the right hand
  const rod = new THREE.Object3D(); // fishing rod (rig space)
  const line = new THREE.Object3D(); // fishing line
  const bobber = new THREE.Object3D(); // red float
  rig.add(body, head, legL, legR, armL, armR, rod, line, bobber);
  head.add(hair, hat, eyeL, eyeR);
  armR.add(phone);
  phone.position.set(0, -0.34, 0.05);
  phone.rotation.set(0.35, 0, 0);
  hair.position.set(0, 0.015, -0.012);
  hair.rotation.x = -0.32;
  hat.position.set(0, 0.235, -0.01);
  eyeL.position.set(-0.074, 0.03, 0.186);
  eyeR.position.set(0.074, 0.03, 0.186);
  legL.position.set(-0.09, 0.36, 0);
  legR.position.set(0.09, 0.36, 0);
  body.position.set(0, 0.6, 0);
  head.position.set(0, 1.05, 0);
  armL.position.set(-0.215, 0.8, 0);
  armR.position.set(0.215, 0.8, 0);

  const villagers = defs.map((d, i) => {
    legs.setColorAt(i * 2, col.set(d.pants));
    legs.setColorAt(i * 2 + 1, col.set(d.pants));
    bodies.setColorAt(i, col.set(d.shirt));
    arms.setColorAt(i * 2, col.set(d.sleeves || d.skin));
    arms.setColorAt(i * 2 + 1, col.set(d.sleeves || d.skin));
    heads.setColorAt(i, col.set(d.skin));
    hairs.setColorAt(i, col.set(d.hair));
    hats.setColorAt(i, col.set(d.hat || '#e8c27a'));
    props.setColorAt(i * 3, col.set(d.kind === 'fish' ? '#8a5a2b' : '#f43f5e'));
    props.setColorAt(i * 3 + 1, col.set('#e2e8f0'));
    props.setColorAt(i * 3 + 2, col.set('#ef4444'));
    const start = d.path ? d.path[0] : [d.x, d.z];
    return {
      d,
      i,
      x: start[0],
      z: start[1],
      y: d.y || 0,
      yaw: d.yaw ?? 0,
      pathIdx: d.path ? 1 % d.path.length : 0,
      pause: 0,
      walkPhase: i * 1.3,
      moveBlend: 0,
      hop: 0,
      vy: 0,
      wave: 0,
      cheer: 0,
      blink: 2 + i * 0.7,
      lookT: i * 2.1,
      look: 0,
      homeX: start[0],
      homeZ: start[1],
      seed: i * 12.9898,
    };
  });
  [legs, bodies, arms, heads, hairs, hats, props].forEach((m) => {
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });

  function place(inst, idx, obj) {
    inst.setMatrixAt(idx, obj.matrixWorld);
  }

  let hornPulse = 0;
  function onHorn() {
    hornPulse = 1;
  }

  function update(dt, now, ctx) {
    const reduced = Boolean(ctx.reducedMotion);
    hornPulse = Math.max(0, hornPulse - dt * 0.6);

    for (const v of villagers) {
      const d = v.d;
      const kind = d.kind;
      const seated = kind === 'sit' || kind === 'fish';

      // ---- Awareness of the rover (wave, cheer, dodge)
      let carD = Infinity;
      let toCarYaw = v.yaw;
      if (ctx.carActive) {
        const dx = ctx.carX - v.x;
        const dz = ctx.carZ - v.z;
        carD = Math.hypot(dx, dz);
        toCarYaw = Math.atan2(dx, dz);
      }
      const excited = !reduced && ctx.carActive && ((carD < 7.5 && Math.abs(ctx.carSpeed) > 2.2) || (hornPulse > 0 && carD < 14));
      const cheering = !reduced && ctx.carActive && ctx.carAirborne && carD < 16;
      v.wave += ((excited && !cheering ? 1 : 0) - v.wave) * Math.min(1, dt * 5);
      v.cheer += ((cheering ? 1 : 0) - v.cheer) * Math.min(1, dt * 6);

      if (!seated && ctx.carActive && carD < 1.95) {
        // Hop out of the rover's way!
        const nx = (v.x - ctx.carX) / (carD || 1);
        const nz = (v.z - ctx.carZ) / (carD || 1);
        v.x = ctx.carX + nx * 1.95;
        v.z = ctx.carZ + nz * 1.95;
        if (v.hop <= 0.001 && !reduced) v.vy = 3.4;
      } else if (!reduced && seated && ctx.carActive && carD < 3.2 && v.hop <= 0.001 && Math.abs(ctx.carSpeed) > 1) {
        v.vy = 2.2; // startled little jump on the bench
      }
      if (cheering && v.hop <= 0.001 && Math.sin(now * 6 + v.seed) > 0.6) v.vy = 2.6;

      // ---- Hop physics
      if (v.vy !== 0 || v.hop > 0) {
        v.vy -= 11.5 * dt;
        v.hop += v.vy * dt;
        if (v.hop <= 0) {
          v.hop = 0;
          v.vy = 0;
        }
      }

      // ---- Locomotion
      let moving = false;
      if (kind === 'walk' && d.path && !reduced) {
        if (v.pause > 0) {
          v.pause -= dt;
        } else if (v.wave < 0.5) {
          const target = d.path[v.pathIdx];
          const dx = target[0] - v.x;
          const dz = target[1] - v.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.25) {
            v.pathIdx = (v.pathIdx + 1) % d.path.length;
            if (target[2]) v.pause = target[2] * (0.7 + ((Math.sin(v.seed + now) + 1) * 0.3));
          } else {
            const spd = (d.speed || 1.1) * Math.min(1, dist * 2);
            v.x += (dx / dist) * spd * dt;
            v.z += (dz / dist) * spd * dt;
            v.yaw = angleLerp(v.yaw, Math.atan2(dx, dz), Math.min(1, dt * 7));
            moving = true;
          }
        }
      } else if (!seated && (kind === 'watch' || kind === 'selfie')) {
        // Drift gently back home after dodging the rover
        const dx = v.homeX - v.x;
        const dz = v.homeZ - v.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.3 && v.hop <= 0.001) {
          const spd = 1.0;
          v.x += (dx / dist) * spd * dt;
          v.z += (dz / dist) * spd * dt;
          v.yaw = angleLerp(v.yaw, Math.atan2(dx, dz), Math.min(1, dt * 7));
          moving = true;
        } else if (v.wave < 0.3) {
          v.yaw = angleLerp(v.yaw, d.yaw ?? 0, Math.min(1, dt * 3));
        }
      }
      if ((v.wave > 0.3 || v.cheer > 0.3) && !seated) {
        v.yaw = angleLerp(v.yaw, toCarYaw, Math.min(1, dt * 6));
      }
      v.moveBlend += ((moving ? 1 : 0) - v.moveBlend) * Math.min(1, dt * 8);
      if (moving) v.walkPhase += dt * (d.speed || 1.1) * 7.2;

      // ---- Idle life: blinking + looking around
      v.blink -= dt;
      let blinkScale = 1;
      if (v.blink < 0) {
        blinkScale = 0.12;
        if (v.blink < -0.12) v.blink = 2.2 + ((Math.sin(v.seed * 3.1 + now) + 1) * 1.6);
      }
      v.lookT -= dt;
      if (v.lookT < 0) {
        v.lookT = 1.6 + ((Math.sin(v.seed + now * 0.37) + 1) * 1.7);
        v.lookTarget = Math.sin(now * 1.7 + v.seed) * 0.75;
      }
      const lookWant = v.wave > 0.3 ? 0 : moving ? 0 : v.lookTarget || 0;
      v.look += (lookWant - v.look) * Math.min(1, dt * 2.5);

      // ---- Pose the rig
      const wp = v.walkPhase;
      const mb = v.moveBlend;
      const swing = Math.sin(wp) * 0.62 * mb;
      const bob = Math.abs(Math.sin(wp)) * 0.045 * mb;
      const breathe = Math.sin(now * 2.1 + v.seed) * 0.012;
      const airborne = v.hop > 0.001;

      let baseY = v.y;
      rig.position.set(v.x, baseY + v.hop + bob, v.z);
      rig.rotation.set(0, v.yaw, Math.sin(wp) * 0.035 * mb);
      rig.scale.setScalar(d.scale || 1);
      body.rotation.set(0.05 * mb, 0, 0);
      body.scale.set(1.12, 1 + breathe, 0.92);
      head.rotation.set(Math.sin(now * 1.3 + v.seed) * 0.04 - 0.05 * v.cheer, v.look, Math.sin(now * 0.9 + v.seed) * 0.05);
      eyeL.scale.set(1, blinkScale, 1);
      eyeR.scale.set(1, blinkScale, 1);
      legL.rotation.set(swing, 0, 0);
      legR.rotation.set(-swing, 0, 0);
      armL.rotation.set(-swing * 0.85, 0, -0.12);
      armR.rotation.set(swing * 0.85, 0, 0.12);
      phone.scale.setScalar(0.0001);
      rod.scale.setScalar(0.0001);
      line.scale.setScalar(0.0001);
      bobber.scale.setScalar(0.0001);
      let heldProp = phone;

      if (airborne) {
        legL.rotation.x = -0.35;
        legR.rotation.x = 0.2;
      }

      if (kind === 'sit') {
        rig.position.y = baseY - 0.3 + v.hop;
        legL.rotation.x = -1.32 + Math.sin(now * 2.6 + v.seed) * 0.14;
        legR.rotation.x = -1.32 - Math.sin(now * 2.6 + v.seed) * 0.14;
        armL.rotation.set(-0.35, 0, -0.18);
        armR.rotation.set(-0.35, 0, 0.18);
        body.rotation.x = -0.06;
      } else if (kind === 'fish') {
        rig.position.y = baseY - 0.3 + v.hop;
        legL.rotation.x = -0.42 + Math.sin(now * 1.9 + v.seed) * 0.22;
        legR.rotation.x = -0.42 - Math.sin(now * 1.9 + v.seed) * 0.22;
        // Every ~20s a fish bites: the rod tugs and the float dips
        const bite = Math.sin(now * 0.31 + v.seed) > 0.93;
        const tug = Math.sin(now * 0.8) * 0.04 + (bite ? Math.sin(now * 14) * 0.07 : 0);
        armL.rotation.set(-1.0 + tug, 0, 0.42);
        armR.rotation.set(-1.0 + tug, 0, -0.42);
        const handY = 0.6;
        const handZ = 0.34;
        const rodLen = 2.3;
        const rodAng = 0.98 - tug * 2.2;
        const dY = Math.cos(rodAng);
        const dZ = Math.sin(rodAng);
        rod.position.set(0, handY + dY * rodLen * 0.5, handZ + dZ * rodLen * 0.5);
        rod.rotation.set(rodAng, 0, 0);
        rod.scale.set(0.04, rodLen, 0.04);
        const tipY = handY + dY * rodLen;
        const tipZ = handZ + dZ * rodLen;
        const waterRel = (ctx.waterY ?? -0.66) - (baseY - 0.3);
        const floatY = waterRel + 0.04 + Math.sin(now * 2.2 + v.seed) * 0.03 - (bite ? 0.09 : 0);
        line.position.set(0, (tipY + floatY) * 0.5, tipZ);
        line.rotation.set(0, 0, 0);
        line.scale.set(0.012, Math.max(0.01, tipY - floatY), 0.012);
        bobber.position.set(0, floatY, tipZ);
        bobber.rotation.set(0.6, 0.6, 0);
        bobber.scale.setScalar(0.09);
        heldProp = rod;
      } else if (kind === 'selfie') {
        // Phone held high in front, posing for a photo with the IRHAM letters
        armR.rotation.set(-2.5 + Math.sin(now * 1.4) * 0.05, 0, 0.3);
        armL.rotation.set(0, 0, -0.35 - Math.max(0, Math.sin(now * 0.7 + v.seed)) * 1.9);
        phone.scale.set(0.12, 0.2, 0.025);
        head.rotation.z += 0.12;
      } else if (kind === 'watch') {
        armL.rotation.set(0.1, 0, -0.1);
        armR.rotation.set(-0.4 * (0.5 + 0.5 * Math.sin(now * 0.6 + v.seed)), 0, 0.15);
        head.rotation.x -= 0.12;
      }

      // Wave at the rover (right arm up) / cheer (both arms up)
      if (v.wave > 0.01 && kind !== 'fish') {
        const w = v.wave;
        armR.rotation.x = THREE.MathUtils.lerp(armR.rotation.x, -0.25, w);
        armR.rotation.z = THREE.MathUtils.lerp(armR.rotation.z, 2.55 + Math.sin(now * 11) * 0.38, w);
        if (kind === 'selfie') phone.scale.multiplyScalar(Math.max(0.0001, 1 - w));
      }
      if (v.cheer > 0.01) {
        const c = v.cheer;
        armL.rotation.z = THREE.MathUtils.lerp(armL.rotation.z, -2.7 - Math.sin(now * 9) * 0.2, c);
        armR.rotation.z = THREE.MathUtils.lerp(armR.rotation.z, 2.7 + Math.sin(now * 9) * 0.2, c);
        armL.rotation.x *= 1 - c;
        armR.rotation.x *= 1 - c;
      }

      rig.updateMatrixWorld(true);
      const i = v.i;
      place(legs, i * 2, legL);
      place(legs, i * 2 + 1, legR);
      place(bodies, i, body);
      place(arms, i * 2, armL);
      place(arms, i * 2 + 1, armR);
      place(heads, i, head);
      place(hairs, i, hair);
      place(hats, i, hat);
      place(eyes, i * 2, eyeL);
      place(eyes, i * 2 + 1, eyeR);
      place(props, i * 3, heldProp);
      place(props, i * 3 + 1, line);
      place(props, i * 3 + 2, bobber);
      if (!d.hat) hats.setMatrixAt(i, zero);

      tmpV.set(v.x, baseY + 0.025, v.z);
      rig.position.copy(tmpV);
      rig.rotation.set(0, 0, 0);
      const shS = Math.max(0.45, 1 - v.hop * 0.9) * (d.scale || 1) * (seated ? 0.8 : 1);
      rig.scale.set(shS, 1, shS);
      rig.updateMatrix();
      shadows.setMatrixAt(i, rig.matrix);
    }
    [legs, bodies, arms, heads, hairs, hats, eyes, props, shadows].forEach((m) => {
      m.instanceMatrix.needsUpdate = true;
    });
  }

  update(0, 0, { carActive: false });
  return { update, onHorn, villagers };
}

// =========================================================================
// 5. CHIMNEY SMOKE (1 DRAW CALL)
// =========================================================================
export function createChimneySmoke({ scene, x, y, z, count = 10 }) {
  const mat = enlivenMaterial(
    new THREE.MeshLambertMaterial({ color: '#f1f5f9', emissive: '#ffffff', emissiveIntensity: 0.12 }),
    { aoHeight: 0.01 },
  );
  const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.3, 1), mat, count);
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.name = 'chimney-smoke';
  scene.add(mesh);
  const dummy = new THREE.Object3D();
  // Per-puff jitter so the plume billows irregularly instead of rising like a string of pearls
  const jitter = Array.from({ length: count }, (_, i) => {
    const h = Math.sin(i * 12.9898 + 4.1) * 43758.5453;
    return h - Math.floor(h);
  });
  function update(dt, now) {
    for (let i = 0; i < count; i++) {
      const j = jitter[i];
      const t = (now * 0.17 + i / count + j * 0.07) % 1;
      const env = Math.pow(Math.sin(t * Math.PI), 0.6);
      dummy.position.set(
        x + t * 2.7 + Math.sin(t * 5.0 + i * 1.7) * 0.26,
        y + t * 3.7 + j * 0.12,
        z - t * 1.45 + Math.cos(t * 4.0 + i) * 0.22,
      );
      dummy.rotation.set(t * 2.0 + i, t * 3.0 + j * 6.0, 0);
      dummy.scale.setScalar(Math.max(0.0001, env * (0.3 + t * 1.2) * (0.78 + j * 0.5)));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
  function setNight(isNight) {
    mat.color.set(isNight ? '#8b93b8' : '#f1f5f9');
    mat.emissiveIntensity = isNight ? 0.05 : 0.12;
  }
  update(0, 0);
  return { mesh, update, setNight };
}
