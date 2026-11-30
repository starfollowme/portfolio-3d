// Developer Studio Atmosphere & Window Lighting (theme/dev-studio):
// Three cozy, realistic lighting moods visible through the panoramic Bandung window
// and casting natural directional sun/moon light across the 3D desk setup:
//   - morning : Crisp Bandung highland morning daylight
//   - golden  : Warm golden-hour sunset streaming across the walnut desk
//   - night   : Cozy lofi late-night coding session (warm desk lamp + glowing monitors + starry sky)
import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';

export const U = {
  uTime: { value: 0 },
  uWind: { value: 0.35 },
  uNight: { value: 0 },
  uSunDir: { value: new THREE.Vector3(-0.8, 0.45, -0.35) },
};

// Note: azimuth ~250-265 places the sun outside the left panoramic studio window (-X, slightly -Z)
// so sunlight streams naturally through the window frame right onto the desk!
export const PRESETS = {
  morning: {
    skyEl: 26, el: 28, az: 255, sunI: 2.8, sunC: '#fff6e8',
    hemiS: '#d8e8ff', hemiG: '#5c4d42', hemiI: 0.72, envI: 0.65,
    turb: 2.4, ray: 1.15, mie: 0.0035, mieG: 0.8,
    fogC: '#c9d9eb', fogD: 0.012, exp: 0.82, night: 0.05,
  },
  golden: {
    skyEl: 7, el: 14, az: 258, sunI: 3.4, sunC: '#ffad66',
    hemiS: '#ffd4b2', hemiG: '#473328', hemiI: 0.58, envI: 0.58,
    turb: 4.8, ray: 2.3, mie: 0.0068, mieG: 0.86,
    fogC: '#dfa985', fogD: 0.014, exp: 0.88, night: 0.22,
  },
  night: {
    skyEl: -16, el: 32, az: 250, sunI: 0.22, sunC: '#8eb0ff',
    hemiS: '#253356', hemiG: '#141018', hemiI: 0.42, envI: 0.24,
    turb: 2.0, ray: 0.6, mie: 0.002, mieG: 0.8,
    fogC: '#0b1020', fogD: 0.018, exp: 1.05, night: 1.0,
  },
};

const NUM = ['skyEl', 'el', 'az', 'sunI', 'hemiI', 'envI', 'turb', 'ray', 'mie', 'mieG', 'fogD', 'exp', 'night'];
const COL = ['sunC', 'hemiS', 'hemiG', 'fogC'];

export function dirFrom(el, az) {
  const e = THREE.MathUtils.degToRad(el);
  const a = THREE.MathUtils.degToRad(az);
  return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
}

function nightStarDome(radius) {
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
        vec3 col = mix(vec3(0.06, 0.09, 0.19), vec3(0.01, 0.015, 0.04), pow(y, 0.5));
        col += vec3(0.14, 0.1, 0.2) * pow(1.0 - y, 6.0);
        vec3 c = floor(vD * 520.0);
        float tw = 0.65 + 0.35 * sin(uTime * 1.6 + h(c + 3.0) * 6.2831);
        col += vec3(0.88, 0.92, 1.0) * step(0.9965, h(c)) * smoothstep(0.05, 0.3, y) * tw;
        gl_FragColor = vec4(col, smoothstep(0.35, 1.0, uNight));
      }
    `,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 24, 14), m);
  mesh.renderOrder = -2;
  mesh.frustumCulled = false;
  return mesh;
}

export function createEnvironment(renderer, scene, { preset = 'golden', scale = 40 } = {}) {
  const far = 420;
  const sky = new Sky();
  sky.scale.setScalar(far * 0.95);
  sky.renderOrder = -3;
  sky.frustumCulled = false;
  scene.add(sky);

  const dome = nightStarDome(far * 0.9);
  scene.add(dome);

  // Main directional sun/moon streaming in from the left studio window (-X)
  const sun = new THREE.DirectionalLight(0xffad66, 3.0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.012;
  sun.shadow.camera.near = 0.5;
  sun.shadow.camera.far = 28;
  sun.shadow.camera.left = -3.8;
  sun.shadow.camera.right = 3.8;
  sun.shadow.camera.top = 3.2;
  sun.shadow.camera.bottom = -2.2;
  sun.shadow.camera.updateProjectionMatrix();
  sun.target.position.set(0, 0.8, -0.1);
  scene.add(sun, sun.target);

  const hemi = new THREE.HemisphereLight(0xffd4b2, 0x473328, 0.6);
  scene.add(hemi);

  // Cozy interior warm desk-lamp + LED bias light (automatically brightens in evening/night!)
  const deskLampLight = new THREE.PointLight('#ffb46b', 1.8, 4.2, 1.8);
  deskLampLight.position.set(-0.72, 1.24, -0.18);
  scene.add(deskLampLight);

  const wallLedFill = new THREE.PointLight('#60a5fa', 0.9, 4.5, 2.0);
  wallLedFill.position.set(0.0, 1.55, -0.45);
  scene.add(wallLedFill);

  scene.fog = new THREE.FogExp2(0xdfa985, 0.008);

  const envScene = new THREE.Scene();
  const envSky = new Sky();
  envSky.scale.setScalar(180);
  envScene.add(envSky);
  const envFloor = new THREE.Mesh(
    new THREE.CircleGeometry(80, 24),
    new THREE.MeshBasicMaterial({ color: 0x3b2c22 }),
  );
  envFloor.rotation.x = -Math.PI / 2;
  envFloor.position.y = -1;
  envScene.add(envFloor);

  const pmrem = new THREE.PMREMGenerator(renderer);
  let envRT = null;

  const cur = structuredClone(PRESETS[preset] || PRESETS.golden);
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
    sun.position.copy(sun.target.position).addScaledVector(U.uSunDir.value, 9.5);
    sun.target.updateMatrixWorld();

    hemi.color.copy(cur.hemiS);
    hemi.groundColor.copy(cur.hemiG);
    hemi.intensity = cur.hemiI;

    // Warm desk lamp & subtle cool monitor/wall fill carry the room at night
    deskLampLight.intensity = 0.45 + cur.night * 2.6;
    wallLedFill.intensity = 0.25 + cur.night * 1.35;

    scene.fog.color.copy(cur.fogC);
    scene.fog.density = 0.0045; // keep interior crystal-clear while softening far Bandung hills outside window
    renderer.toneMappingExposure = cur.exp;
    U.uNight.value = cur.night;
    scene.environmentIntensity = cur.envI;
    sky.visible = cur.night < 0.96;
  }

  function regenEnv() {
    envRT?.dispose();
    envRT = pmrem.fromScene(envScene, 0, 0.5, 200);
    scene.environment = envRT.texture;
  }

  apply();
  regenEnv();

  void scale;

  return {
    sun,
    hemi,
    current: preset,
    set(name, seconds = 1.6) {
      if (!PRESETS[name] || (name === this.current && !to)) return;
      this.current = name;
      from = { ...cur };
      for (const k of COL) from[k] = cur[k].clone();
      to = PRESETS[name];
      t0 = performance.now() / 1000;
      dur = Math.max(seconds, 0.001);
      if (Math.abs(to.az - from.az) > 180) from.az += to.az > from.az ? 360 : -360;
    },
    update(camera) {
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
      dome.position.copy(camera.position);
    },
  };
}
