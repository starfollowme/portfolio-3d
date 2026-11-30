// Cinematic TokyoNight Cyberpunk Atmosphere:
// Physically-based Sky, dual-band neon horizon night dome, fast 3-octave FBM clouds,
// PMREM sky IBL, and texel-snapped directional shadows.
import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';

export const U = {
  uTime: { value: 0 },
  uWind: { value: 0.55 },
  uNight: { value: 1 },
  uSunDir: { value: new THREE.Vector3(0.4, 0.5, -0.6) },
};

export const PRESETS = {
  cyber: {
    skyEl: -10, el: 34, az: 205, sunI: 0.48, sunC: '#8ab4ff',
    hemiS: '#31447a', hemiG: '#120d24', hemiI: 0.68, envI: 0.52,
    turb: 3.2, ray: 1.1, mie: 0.0045, mieG: 0.82,
    fogC: '#0e132c', fogD: 0.0058, exp: 1.08, night: 0.96,
    cloudLit: '#604596', cloudShade: '#131936', cloudA: 0.58,
  },
  rain: {
    skyEl: -18, el: 44, az: 180, sunI: 0.3, sunC: '#38bdf8',
    hemiS: '#1d375e', hemiG: '#060a16', hemiI: 0.56, envI: 0.42,
    turb: 2.4, ray: 0.7, mie: 0.003, mieG: 0.8,
    fogC: '#071022', fogD: 0.0074, exp: 1.14, night: 1.0,
    cloudLit: '#2b4f78', cloudShade: '#081022', cloudA: 0.68,
  },
  dawn: {
    skyEl: 5.5, el: 10.5, az: 252, sunI: 2.7, sunC: '#ff96b8',
    hemiS: '#c39cf8', hemiG: '#2c1e42', hemiI: 0.62, envI: 0.72,
    turb: 5.4, ray: 2.5, mie: 0.008, mieG: 0.86,
    fogC: '#442854', fogD: 0.0046, exp: 0.88, night: 0.22,
    cloudLit: '#ffabcc', cloudShade: '#543c75', cloudA: 0.66,
  },
};

const NUM = ['skyEl', 'el', 'az', 'sunI', 'hemiI', 'envI', 'turb', 'ray', 'mie', 'mieG', 'fogD', 'exp', 'night', 'cloudA'];
const COL = ['sunC', 'hemiS', 'hemiG', 'fogC', 'cloudLit', 'cloudShade'];

export function dirFrom(el, az) {
  const e = THREE.MathUtils.degToRad(el);
  const a = THREE.MathUtils.degToRad(az);
  return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
}

function cloudLayer(height, size) {
  const g = new THREE.PlaneGeometry(size, size);
  g.rotateX(Math.PI / 2);
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
    uniforms: {
      uTime: U.uTime,
      uWind: U.uWind,
      uLit: { value: new THREE.Color() },
      uShade: { value: new THREE.Color() },
      uA: { value: 0.55 },
      uScale: { value: 8 / size },
    },
    vertexShader: `
      varying vec3 vW;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: `
      uniform float uTime, uWind, uA, uScale;
      uniform vec3 uLit, uShade;
      varying vec3 vW;
      float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(h(i), h(i + vec2(1.0, 0.0)), u.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), u.x), u.y);
      }
      float fbm(vec2 p) {
        float s = 0.0, a = 0.5;
        for (int i = 0; i < 3; i++) { s += a * n(p); p = p * 2.04 + 13.1; a *= 0.5; }
        return s;
      }
      void main() {
        vec2 p = vW.xz * uScale + vec2(uTime * (0.005 + uWind * 0.011), uTime * 0.002);
        float d = fbm(p + vec2(fbm(p * 0.72) * 0.65));
        float c = smoothstep(0.42, 0.74, d);
        float fade = 1.0 - smoothstep(0.12, 0.48, length(vW.xz - cameraPosition.xz) * uScale / 8.0);
        vec3 col = mix(uShade, uLit, clamp(0.36 + (1.0 - c) * 0.58, 0.0, 1.0));
        gl_FragColor = vec4(col, c * fade * uA);
      }
    `,
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.position.y = height;
  mesh.renderOrder = -1;
  mesh.frustumCulled = false;
  return mesh;
}

function nightDome(radius) {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    transparent: true,
    fog: false,
    uniforms: { uNight: U.uNight, uTime: U.uTime },
    vertexShader: `
      varying vec3 vD;
      void main() {
        vD = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uNight, uTime;
      varying vec3 vD;
      float h(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      void main() {
        float y = max(vD.y, 0.0);
        // Deep midnight zenith transitioning into layered TokyoNight indigo & cyber-magenta horizon
        vec3 col = mix(vec3(0.08, 0.1, 0.24), vec3(0.01, 0.015, 0.045), pow(y, 0.45));
        // Distant neon city light pollution glow along the horizon
        float hGlow = pow(1.0 - y, 5.2);
        col += vec3(0.32, 0.11, 0.42) * hGlow * (0.55 + 0.45 * sin(vD.x * 2.2 + 0.6));
        col += vec3(0.06, 0.28, 0.46) * pow(1.0 - y, 6.8) * (0.55 - 0.45 * sin(vD.x * 2.2 + 0.6));
        // Subtle stylized cyberpunk moon halo behind the citadel (-Z horizon)
        vec3 moonDir = normalize(vec3(0.08, 0.24, -0.96));
        float mDot = max(dot(vD, moonDir), 0.0);
        col += vec3(0.68, 0.8, 1.0) * smoothstep(0.9965, 0.9985, mDot) * 1.1;
        col += vec3(0.28, 0.42, 0.78) * pow(mDot, 28.0) * 0.42;
        // Crisp twinkling stars above city haze
        vec3 c = floor(vD * 620.0);
        float twinkle = 0.65 + 0.35 * sin(uTime * 1.9 + h(c + 3.0) * 6.2831);
        col += vec3(0.84, 0.9, 1.0) * step(0.9968, h(c)) * smoothstep(0.1, 0.36, y) * (0.4 + 0.6 * h(c + 1.0)) * twinkle;
        gl_FragColor = vec4(col, uNight);
      }
    `,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 16), m);
  mesh.renderOrder = -2;
  mesh.frustumCulled = false;
  return mesh;
}

export function createEnvironment(renderer, scene, { preset = 'cyber', scale = 150 } = {}) {
  const far = scale * 24;
  const sky = new Sky();
  sky.scale.setScalar(far * 0.95);
  sky.renderOrder = -3;
  sky.frustumCulled = false;
  scene.add(sky);

  const dome = nightDome(far * 0.9);
  scene.add(dome);

  const clouds = cloudLayer(scale * 1.85, far * 1.9);
  scene.add(clouds);

  const sun = new THREE.DirectionalLight(0x8ab4ff, 0.48);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.05;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = scale * 8;
  scene.add(sun, sun.target);

  const hemi = new THREE.HemisphereLight(0x31447a, 0x120d24, 0.68);
  scene.add(hemi);
  scene.fog = new THREE.FogExp2(0x0e132c, 0.0058);

  const envScene = new THREE.Scene();
  const envSky = new Sky();
  envSky.scale.setScalar(far * 0.5);
  envScene.add(envSky);
  const envGround = new THREE.Mesh(
    new THREE.CircleGeometry(far * 0.4, 24),
    new THREE.MeshBasicMaterial({ color: 0x101833 }),
  );
  envGround.rotation.x = -Math.PI / 2;
  envGround.position.y = -2;
  envScene.add(envGround);

  const pmrem = new THREE.PMREMGenerator(renderer);
  let envRT = null;

  const cur = structuredClone(PRESETS[preset] || PRESETS.cyber);
  for (const k of COL) cur[k] = new THREE.Color(cur[k]);
  let from = null;
  let to = null;
  let t0 = 0;
  let dur = 1;
  let envDirty = true;
  let ticks = 0;

  function apply() {
    const sd = dirFrom(cur.skyEl, cur.az);
    for (const s of [sky, envSky]) {
      const u = s.material.uniforms;
      u.turbidity.value = cur.turb;
      u.rayleigh.value = cur.ray;
      u.mieCoefficient.value = cur.mie;
      u.mieDirectionalG.value = cur.mieG;
      u.sunPosition.value.copy(sd);
    }
    U.uSunDir.value.copy(dirFrom(cur.el, cur.az));
    sun.color.copy(cur.sunC);
    sun.intensity = cur.sunI;
    hemi.color.copy(cur.hemiS);
    hemi.groundColor.copy(cur.hemiG);
    hemi.intensity = cur.hemiI;
    scene.fog.color.copy(cur.fogC);
    scene.fog.density = cur.fogD;
    renderer.toneMappingExposure = cur.exp;
    U.uNight.value = cur.night;
    scene.environmentIntensity = cur.envI;
    const cu = clouds.material.uniforms;
    cu.uLit.value.copy(cur.cloudLit);
    cu.uShade.value.copy(cur.cloudShade);
    cu.uA.value = cur.cloudA;
    envGround.material.color.setRGB(0.09, 0.13, 0.25).multiplyScalar(1.25 - cur.night * 0.35);
    sky.visible = cur.night < 0.99;
  }

  function regenEnv() {
    envRT?.dispose();
    envRT = pmrem.fromScene(envScene, 0, 1, far);
    scene.environment = envRT.texture;
  }

  apply();
  regenEnv();

  return {
    sun,
    hemi,
    current: preset,
    set(name, seconds = 1.8) {
      if (!PRESETS[name] || (name === this.current && !to)) return;
      this.current = name;
      from = { ...cur };
      for (const k of COL) from[k] = cur[k].clone();
      to = PRESETS[name];
      t0 = performance.now() / 1000;
      dur = Math.max(seconds, 0.001);
      if (Math.abs(to.az - from.az) > 180) from.az += to.az > from.az ? 360 : -360;
    },
    update(camera, target) {
      if (to) {
        const k = Math.min((performance.now() / 1000 - t0) / dur, 1);
        const e = k * k * (3 - 2 * k);
        for (const n of NUM) cur[n] = THREE.MathUtils.lerp(from[n], to[n], e);
        for (const c of COL) cur[c].copy(from[c]).lerp(new THREE.Color(to[c]), e);
        apply();
        if (++ticks % 6 === 0 || k >= 1) envDirty = true;
        if (k >= 1) to = null;
      }
      if (envDirty) {
        regenEnv();
        envDirty = false;
      }
      const half = THREE.MathUtils.clamp(camera.position.distanceTo(target) * 1.1, 24, 90);
      const sc = sun.shadow.camera;
      if (Math.abs(sc.right - half) > 0.5) {
        sc.left = -half;
        sc.right = half;
        sc.top = half;
        sc.bottom = -half;
        sc.updateProjectionMatrix();
      }
      const texel = (2 * half) / sun.shadow.mapSize.x;
      sun.target.position.set(Math.round(target.x / texel) * texel, 0, Math.round(target.z / texel) * texel);
      sun.position.copy(sun.target.position).addScaledVector(U.uSunDir.value, scale * 3.5);
      sun.target.updateMatrixWorld();
      dome.position.copy(camera.position);
    },
  };
}
