// Architectural Model Lighting Stage (theme/madegood-loft)
// Inspired by madegood.space & open-3d-skills/exploded-view:
// Seamless warm plaster background (#f6f2eb), RoomEnvironment PMREM reflections,
// soft warm directional sunlight casting crisp architectural shadows onto a ShadowMaterial ground.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export const U = {
  uTime: { value: 0 },
  uCut: { value: 0 },
};

export const PLASTER_BG = '#f6f2eb';

export const PRESETS = {
  daylight: { el: 38, az: 142, sunI: 2.65, sunC: '#fff6e8', hemiS: '#ffffff', hemiG: '#d8cfc0', hemiI: 0.88, envI: 0.55, exp: 0.98, shadowOp: 0.16 },
  lowSun:   { el: 19, az: 222, sunI: 3.05, sunC: '#ffe1bd', hemiS: '#fff3e6', hemiG: '#cbbba6', hemiI: 0.76, envI: 0.48, exp: 0.96, shadowOp: 0.21 },
  dusk:     { el: 28, az: 165, sunI: 1.45, sunC: '#e2ecff', hemiS: '#e4ecfa', hemiG: '#b8b2a6', hemiI: 0.72, envI: 0.42, exp: 0.95, shadowOp: 0.12 },
};

function dirFrom(el, az) {
  const e = THREE.MathUtils.degToRad(el);
  const a = THREE.MathUtils.degToRad(az);
  return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
}

export function createEnvironment(renderer, scene, { preset = 'daylight' } = {}) {
  const bgCol = new THREE.Color(PLASTER_BG);
  scene.background = bgCol;
  renderer.setClearColor(bgCol, 1);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  pmrem.dispose();

  const sun = new THREE.DirectionalLight('#fff6e8', 2.65);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.00035;
  sun.shadow.normalBias = 0.018;
  const d = 10.5;
  sun.shadow.camera.left = -d;
  sun.shadow.camera.right = d;
  sun.shadow.camera.top = d;
  sun.shadow.camera.bottom = -d;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 42;
  sun.shadow.camera.updateProjectionMatrix();
  sun.target.position.set(0, 2.2, 0);
  scene.add(sun, sun.target);

  const hemi = new THREE.HemisphereLight('#ffffff', '#d8cfc0', 0.88);
  scene.add(hemi);

  // Seamless shadow-catching ground plane so the architectural model sits directly on the plaster page
  const shadowMat = new THREE.ShadowMaterial({ color: '#3b332a', opacity: 0.16 });
  shadowMat.depthWrite = false;
  const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = -0.01;
  shadowPlane.receiveShadow = true;
  scene.add(shadowPlane);

  const cur = { ...PRESETS[preset] };
  cur.sunC = new THREE.Color(PRESETS[preset].sunC);
  cur.hemiS = new THREE.Color(PRESETS[preset].hemiS);
  cur.hemiG = new THREE.Color(PRESETS[preset].hemiG);
  let from = null;
  let to = null;
  let t0 = 0;
  let dur = 1.2;

  function apply() {
    const dir = dirFrom(cur.el, cur.az);
    sun.position.copy(sun.target.position).addScaledVector(dir, 18);
    sun.color.copy(cur.sunC);
    sun.intensity = cur.sunI;
    hemi.color.copy(cur.hemiS);
    hemi.groundColor.copy(cur.hemiG);
    hemi.intensity = cur.hemiI;
    scene.environmentIntensity = cur.envI;
    renderer.toneMappingExposure = cur.exp;
    shadowMat.opacity = cur.shadowOp;
  }
  apply();

  return {
    sun,
    hemi,
    current: preset,
    set(name, seconds = 1.4) {
      if (!PRESETS[name] || (name === this.current && !to)) return;
      this.current = name;
      from = {
        ...cur,
        sunC: cur.sunC.clone(),
        hemiS: cur.hemiS.clone(),
        hemiG: cur.hemiG.clone(),
      };
      to = PRESETS[name];
      t0 = performance.now() / 1000;
      dur = Math.max(seconds, 0.001);
    },
    update() {
      if (!to) return;
      const k = Math.min((performance.now() / 1000 - t0) / dur, 1);
      const e = k * k * (3 - 2 * k);
      for (const key of ['el', 'az', 'sunI', 'hemiI', 'envI', 'exp', 'shadowOp']) {
        cur[key] = THREE.MathUtils.lerp(from[key], to[key], e);
      }
      cur.sunC.copy(from.sunC).lerp(new THREE.Color(to.sunC), e);
      cur.hemiS.copy(from.hemiS).lerp(new THREE.Color(to.hemiS), e);
      cur.hemiG.copy(from.hemiG).lerp(new THREE.Color(to.hemiG), e);
      apply();
      if (k >= 1) to = null;
    },
  };
}
