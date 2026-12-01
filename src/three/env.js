// Cosmic Shader & Deep-Space Nebula Environment (theme/cosmic-orbital)
// Custom GLSL domain-warped nebula sky dome + multi-temperature twinkling starfield + PMREM reflections.
// Three presets: supernova (Electric Indigo/Cyan), solar (Interstellar Gold/Crimson), aurora (Emerald/Cyan).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export const U = {
  uTime: { value: 0 },
  uWarp: { value: 0 }, // 0 at rest, rises toward 1 during fast scroll flight!
  uPrimary: { value: new THREE.Color('#6366f1') },
  uSecondary: { value: new THREE.Color('#38bdf8') },
  uAccent: { value: new THREE.Color('#c084fc') },
  uPointer: { value: new THREE.Vector3(0, 0, 0) },
};

export const PRESETS = {
  supernova: {
    bg: '#030510',
    nebulaA: '#1d1b4b',
    nebulaB: '#0c365c',
    primary: '#6366f1',
    secondary: '#38bdf8',
    accent: '#c084fc',
    keyC: '#a5f3fc',
    rimC: '#c084fc',
    hemiS: '#312e81',
    hemiG: '#050816',
    fogC: '#040717',
    exp: 1.08,
  },
  solar: {
    bg: '#080409',
    nebulaA: '#3b1518',
    nebulaB: '#42250b',
    primary: '#f59e0b',
    secondary: '#fb7185',
    accent: '#fde68a',
    keyC: '#fde68a',
    rimC: '#fb7185',
    hemiS: '#78350f',
    hemiG: '#0c060a',
    fogC: '#0c060c',
    exp: 1.06,
  },
  aurora: {
    bg: '#020b0e',
    nebulaA: '#08333a',
    nebulaB: '#161b48',
    primary: '#10b981',
    secondary: '#22d3ee',
    accent: '#818cf8',
    keyC: '#a7f3d0',
    rimC: '#38bdf8',
    hemiS: '#065f46',
    hemiG: '#030912',
    fogC: '#030c14',
    exp: 1.08,
  },
};

const COL_KEYS = ['bg', 'nebulaA', 'nebulaB', 'primary', 'secondary', 'accent', 'keyC', 'rimC', 'hemiS', 'hemiG', 'fogC'];

function createCosmicDome(radius) {
  const uniforms = {
    uTime: U.uTime,
    uBg: { value: new THREE.Color('#030510') },
    uNebA: { value: new THREE.Color('#1d1b4b') },
    uNebB: { value: new THREE.Color('#0c365c') },
    uAccent: U.uAccent,
  };

  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms,
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uBg, uNebA, uNebB, uAccent;
      varying vec3 vDir;

      float hash(vec3 p) {
        return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453123);
      }

      float noise(vec3 p) {
        vec3 i = floor(p);
        vec3 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
          mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
          f.z
        );
      }

      float fbm(vec3 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = p * 2.03 + vec3(7.1, 11.3, 5.7);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vDir);
        // Galactic plane band tilted diagonally across the sky
        float band = exp(-pow((d.y * 0.82 + d.x * 0.42) * 2.6, 2.0));
        vec3 q = d * 2.6 + vec3(uTime * 0.008, -uTime * 0.005, 0.0);
        float n1 = fbm(q);
        float n2 = fbm(q * 1.8 + vec3(n1 * 1.4));

        vec3 col = uBg;
        col += uNebA * smoothstep(0.32, 0.82, n1) * (0.45 + 0.85 * band);
        col += uNebB * smoothstep(0.38, 0.86, n2) * (0.4 + 0.9 * band);
        col += uAccent * pow(smoothstep(0.56, 0.92, n1 * n2 * 1.85), 2.0) * 0.55 * band;

        // Crisp multi-layer starfield
        vec3 cell1 = floor(d * 480.0);
        float s1 = hash(cell1);
        float tw1 = 0.65 + 0.35 * sin(uTime * 2.4 + s1 * 40.0);
        col += mix(vec3(0.75, 0.86, 1.0), vec3(1.0, 0.88, 0.72), hash(cell1 + 4.0)) * step(0.9955, s1) * tw1 * 1.25;

        vec3 cell2 = floor(d * 920.0);
        float s2 = hash(cell2);
        col += vec3(0.72, 0.82, 1.0) * step(0.9972, s2) * 0.65;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 36, 20), mat);
  mesh.renderOrder = -5;
  mesh.frustumCulled = false;
  return { mesh, uniforms };
}

export function createEnvironment(renderer, scene, { preset = 'supernova' } = {}) {
  // Subtle metallic reflections on titanium rings & satellite hulls via RoomEnvironment PMREM
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.05);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.42;
  pmrem.dispose();

  const dome = createCosmicDome(900);
  scene.add(dome.mesh);

  const keyLight = new THREE.DirectionalLight('#a5f3fc', 2.4);
  keyLight.position.set(18, 26, 22);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#c084fc', 1.8);
  rimLight.position.set(-24, -10, -18);
  scene.add(rimLight);

  const hemi = new THREE.HemisphereLight('#312e81', '#050816', 0.85);
  scene.add(hemi);

  scene.fog = new THREE.FogExp2('#040717', 0.0052);

  const cur = {};
  const initP = PRESETS[preset] || PRESETS.supernova;
  for (const k of COL_KEYS) cur[k] = new THREE.Color(initP[k]);
  cur.exp = initP.exp;

  let from = null;
  let to = null;
  let t0 = 0;
  let dur = 1.6;

  function apply() {
    dome.uniforms.uBg.value.copy(cur.bg);
    dome.uniforms.uNebA.value.copy(cur.nebulaA);
    dome.uniforms.uNebB.value.copy(cur.nebulaB);
    U.uPrimary.value.copy(cur.primary);
    U.uSecondary.value.copy(cur.secondary);
    U.uAccent.value.copy(cur.accent);
    keyLight.color.copy(cur.keyC);
    rimLight.color.copy(cur.rimC);
    hemi.color.copy(cur.hemiS);
    hemi.groundColor.copy(cur.hemiG);
    scene.fog.color.copy(cur.fogC);
    renderer.toneMappingExposure = cur.exp;
  }
  apply();

  return {
    current: preset,
    set(name, seconds = 1.6) {
      if (!PRESETS[name] || (name === this.current && !to)) return;
      this.current = name;
      from = { exp: cur.exp };
      for (const k of COL_KEYS) from[k] = cur[k].clone();
      to = PRESETS[name];
      t0 = performance.now() / 1000;
      dur = Math.max(seconds, 0.001);
    },
    update(camera) {
      if (to) {
        const k = Math.min((performance.now() / 1000 - t0) / dur, 1);
        const e = k * k * (3 - 2 * k);
        for (const c of COL_KEYS) cur[c].copy(from[c]).lerp(new THREE.Color(to[c]), e);
        cur.exp = THREE.MathUtils.lerp(from.exp, to.exp, e);
        apply();
        if (k >= 1) to = null;
      }
      dome.mesh.position.copy(camera.position);
    },
  };
}
