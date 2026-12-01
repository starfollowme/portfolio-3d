// Cosmic Shader & Orbital Worlds (theme/cosmic-orbital)
// Built with /3d (premium-3d-website + scroll-3d-world + custom GLSL shaders):
// - Custom GLSL Iridescent Liquid-Energy Plasma Core (vertex displacement + Fresnel iridescence)
// - Custom GLSL Swirling Gargantua Accretion Disk Shader
// - Custom GLSL Luminous Star-Ribbon Flight Spine
// - Custom GLSL 1,200-particle Cursor-Reactive & Warp-Velocity Starfield
// - 6 Distinct Sculpted 3D Orbital Worlds along one continuous space flight path!
import * as THREE from 'three';
import { U } from './env.js';
import { Kit, place, rng } from './kit.js';

export const WORLD_PODS = [
  { id: 'prologue',   pos: [0, 0, 0],        repo: 'starfollowme' },
  { id: 'foundation', pos: [-16, 3.5, -34],  repo: 'SMKCoding2024' },
  { id: 'systems',    pos: [17, -2.5, -68],  repo: 'Sistem_penilaian-sekolah' },
  { id: 'nextjs',     pos: [-15, 4.5, -102], repo: 'project-akhir' },
  { id: 'mobile',     pos: [16, 2.0, -136],  repo: 'Pokedex-Flutter' },
  { id: 'flagship',   pos: [0, 3.5, -172],   repo: 'absen' },
];

/** Custom GLSL Liquid-Energy Iridescent Plasma Sphere Material */
function makePlasmaMaterial(colorA, colorB, colorRim, amp = 0.22) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: U.uTime,
      uColA: { value: new THREE.Color(colorA) },
      uColB: { value: new THREE.Color(colorB) },
      uRim: { value: new THREE.Color(colorRim) },
      uAmp: { value: amp },
    },
    vertexShader: `
      uniform float uTime, uAmp;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      varying float vWave;

      void main() {
        vec3 p = position;
        float w1 = sin(p.x * 2.3 + uTime * 1.6) * cos(p.y * 2.1 - uTime * 1.3);
        float w2 = sin(p.z * 2.7 + uTime * 2.1) * sin((p.x + p.y) * 1.9 + uTime);
        float disp = (w1 * 0.6 + w2 * 0.4) * uAmp;
        vWave = disp / max(uAmp, 0.001);

        vec3 displaced = p + normal * disp;
        vec4 worldPos = modelMatrix * vec4(displaced, 1.0);
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColA, uColB, uRim;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      varying float vWave;

      void main() {
        float fresnel = pow(1.0 - max(dot(normalize(vNormalW), normalize(vViewDir)), 0.0), 2.6);
        float mixK = smoothstep(-0.85, 0.85, vWave);
        vec3 base = mix(uColA, uColB, mixK);
        // Subtle iridescent veins along wave crests
        float crest = smoothstep(0.35, 0.95, abs(vWave));
        vec3 col = base * (0.75 + 0.55 * crest) + uRim * fresnel * 1.85;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

/** Custom GLSL Swirling Accretion Disk Shader (Interstellar / Singularity Ring) */
function makeAccretionDiskMaterial(innerCol, outerCol) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: U.uTime,
      uInner: { value: new THREE.Color(innerCol) },
      uOuter: { value: new THREE.Color(outerCol) },
    },
    vertexShader: `
      varying vec2 vPos;
      void main() {
        vPos = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uInner, uOuter;
      varying vec2 vPos;
      void main() {
        float r = length(vPos);
        float a = atan(vPos.y, vPos.x);
        // Normalized radius across RingGeometry(2.6 .. 6.8)
        float rn = clamp((r - 2.6) / 4.2, 0.0, 1.0);
        float spiral = sin(a * 6.0 - rn * 16.0 + uTime * 2.8) * 0.5 + 0.5;
        float fine = sin(rn * 42.0 - uTime * 4.2) * 0.5 + 0.5;
        float mask = smoothstep(0.0, 0.14, rn) * smoothstep(1.0, 0.25, rn);
        vec3 col = mix(uInner, uOuter, rn) * (0.55 + 0.65 * spiral) * (0.75 + 0.35 * fine);
        gl_FragColor = vec4(col, mask * 0.85);
      }
    `,
  });
}

export function buildWorld() {
  const group = new THREE.Group();
  const rand = rng(20261202);
  const animated = [];
  const clickables = [];

  // ---- Shared PBR Metallic & Emissive Materials (shared across pods for minimal GPU state switches)
  const darkTitanium = new THREE.MeshStandardMaterial({ color: '#1b2234', roughness: 0.28, metalness: 0.88 });
  const brushedSilver = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.24, metalness: 0.9 });
  const goldAlloy = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.26, metalness: 0.88 });
  const obsidianCrystal = new THREE.MeshPhysicalMaterial({
    color: '#0b132b',
    roughness: 0.08,
    metalness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: 0.88,
  });

  const glowCyan = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
  const glowIndigo = new THREE.MeshBasicMaterial({ color: '#818cf8' });
  const glowViolet = new THREE.MeshBasicMaterial({ color: '#c084fc' });
  const glowAmber = new THREE.MeshBasicMaterial({ color: '#fbbf24' });
  const glowEmerald = new THREE.MeshBasicMaterial({ color: '#34d399' });

  function addClickableHitSphere(pos, radius, repoName) {
    const hit = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 12, 10),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
    );
    hit.position.set(...pos);
    hit.userData.repoName = repoName;
    group.add(hit);
    clickables.push(hit);
  }

  // =========================================================================
  // 1. CONTINUOUS LUMINOUS STAR-RIBBON FLIGHT SPINE (scroll-3d-world)
  // =========================================================================
  const spineCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0, -1.6, 12),
      new THREE.Vector3(0, -2.2, 0),
      new THREE.Vector3(-16, 1.4, -34),
      new THREE.Vector3(17, -4.6, -68),
      new THREE.Vector3(-15, 2.2, -102),
      new THREE.Vector3(16, -0.4, -136),
      new THREE.Vector3(0, 0.5, -172),
    ],
    false,
    'catmullrom',
    0.45,
  );

  const ribbonMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: U.uTime,
      uCol1: U.uSecondary,
      uCol2: U.uAccent,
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
      uniform vec3 uCol1, uCol2;
      varying vec2 vUv;
      void main() {
        float pulse1 = pow(0.5 + 0.5 * sin(vUv.x * 38.0 - uTime * 3.4), 4.0);
        float pulse2 = 0.35 + 0.65 * (0.5 + 0.5 * sin(vUv.x * 12.0 - uTime * 1.4));
        vec3 col = mix(uCol1, uCol2, pulse1);
        float edgeFade = smoothstep(0.0, 0.04, vUv.x) * smoothstep(1.0, 0.96, vUv.x);
        gl_FragColor = vec4(col, (0.16 + 0.58 * pulse1) * pulse2 * edgeFade);
      }
    `,
  });
  const ribbonMesh = new THREE.Mesh(new THREE.TubeGeometry(spineCurve, 220, 0.075, 8, false), ribbonMat);
  group.add(ribbonMesh);

  // =========================================================================
  // 2. INSTANCED ASTEROID / ORBITAL DEBRIS BELT ACROSS ALL SECTORS
  // =========================================================================
  const kit = new Kit();
  kit.def('asteroid', new THREE.DodecahedronGeometry(0.28, 0), darkTitanium, { cast: false, receive: false });
  kit.def('habPod', new THREE.BoxGeometry(1.15, 0.72, 1.65), brushedSilver, { cast: false, receive: false });

  WORLD_PODS.forEach((pod) => {
    const [px, py, pz] = pod.pos;
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + rand() * 0.3;
      const r = 5.4 + rand() * 4.2;
      const s = 0.45 + rand() * 1.15;
      kit.add(
        'asteroid',
        place(px + Math.cos(a) * r, py + (rand() - 0.5) * 3.2, pz + Math.sin(a) * r, rand() * 6, s, s * 0.8, s),
      );
    }
  });

  // =========================================================================
  // WORLD 00: THE GENESIS PLASMA CORE (0, 0, 0) — Prologue
  // =========================================================================
  {
    const pod = new THREE.Group();
    pod.position.set(...WORLD_PODS[0].pos);
    group.add(pod);

    const plasmaCore = new THREE.Mesh(
      new THREE.IcosahedronGeometry(2.35, 5),
      makePlasmaMaterial('#1e1b4b', '#2563eb', '#67e8f9', 0.24),
    );
    pod.add(plasmaCore);

    const r1 = new THREE.Mesh(new THREE.TorusGeometry(3.65, 0.055, 14, 84), brushedSilver);
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(4.25, 0.035, 12, 84), glowCyan);
    const r3 = new THREE.Mesh(new THREE.TorusGeometry(4.95, 0.045, 12, 84), darkTitanium);
    r1.rotation.x = 1.12;
    r2.rotation.set(0.75, 0.52, 0);
    r3.rotation.set(1.42, -0.35, 0);
    pod.add(r1, r2, r3);

    addClickableHitSphere(WORLD_PODS[0].pos, 3.8, 'starfollowme');

    animated.push((t) => {
      plasmaCore.rotation.y = t * 0.22;
      r1.rotation.z = t * 0.35;
      r2.rotation.z = -t * 0.48;
      r2.rotation.x = 0.75 + Math.sin(t * 0.5) * 0.22;
      r3.rotation.y = t * 0.26;
    });
  }

  // =========================================================================
  // WORLD 01: THE AMBER ASTROLABE FORGE (-16, 3.5, -34) — Web Foundations
  // =========================================================================
  {
    const pod = new THREE.Group();
    pod.position.set(...WORLD_PODS[1].pos);
    group.add(pod);

    const geode = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.95, 3),
      makePlasmaMaterial('#451a03', '#d97706', '#fde68a', 0.16),
    );
    pod.add(geode);

    const wireShell = new THREE.Mesh(
      new THREE.IcosahedronGeometry(2.45, 1),
      new THREE.MeshBasicMaterial({ color: '#fbbf24', wireframe: true, transparent: true, opacity: 0.55 }),
    );
    pod.add(wireShell);

    const ringA = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.06, 12, 72), goldAlloy);
    const ringB = new THREE.Mesh(new THREE.TorusGeometry(4.0, 0.035, 12, 72), glowAmber);
    ringA.rotation.x = 0.9;
    ringB.rotation.set(1.3, 0.6, 0);
    pod.add(ringA, ringB);

    // 4 Orbiting Foundation Crystal Shards (SMKCoding2024, CMS, Jadwal Puasa, React)
    const shards = [];
    for (let i = 0; i < 4; i++) {
      const sh = new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 0), i % 2 === 0 ? goldAlloy : glowAmber);
      pod.add(sh);
      shards.push(sh);
    }

    addClickableHitSphere(WORLD_PODS[1].pos, 3.8, 'jadwal_puasa-hitung-mundur');

    animated.push((t) => {
      wireShell.rotation.y = -t * 0.3;
      wireShell.rotation.x = t * 0.18;
      ringA.rotation.z = t * 0.4;
      ringB.rotation.y = -t * 0.35;
      shards.forEach((sh, i) => {
        const a = t * 0.65 + (i / 4) * Math.PI * 2;
        sh.position.set(Math.cos(a) * 4.5, Math.sin(t * 1.4 + i) * 0.8, Math.sin(a) * 4.5);
        sh.rotation.set(t + i, t * 0.8, 0);
      });
    });
  }

  // =========================================================================
  // WORLD 02: ENDURANCE ARCHIVE RING STATION (17, -2.5, -68) — Academic Systems
  // =========================================================================
  {
    const pod = new THREE.Group();
    pod.position.set(...WORLD_PODS[2].pos);
    pod.rotation.set(0.42, -0.38, 0.18);
    group.add(pod);

    const wheel = new THREE.Group();
    pod.add(wheel);

    // Structural outer torus & 6 radial docking spokes
    wheel.add(new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.14, 14, 72), darkTitanium));
    wheel.add(new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.04, 10, 72), glowViolet));

    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const bay = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.58, 1.25), i % 2 === 0 ? brushedSilver : darkTitanium);
      bay.position.set(Math.cos(a) * 4.2, Math.sin(a) * 4.2, 0);
      bay.rotation.z = a;
      wheel.add(bay);

      if (i % 2 === 0) {
        const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.1, 8), darkTitanium);
        spoke.position.set(Math.cos(a) * 2.05, Math.sin(a) * 2.05, 0);
        spoke.rotation.z = a - Math.PI / 2;
        wheel.add(spoke);
      }
    }

    // Central Data Vault Core + Comms Spire
    const hub = new THREE.Mesh(
      new THREE.SphereGeometry(1.15, 24, 24),
      makePlasmaMaterial('#3b0764', '#9333ea', '#f0abfc', 0.1),
    );
    pod.add(hub);
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.18, 5.6, 10), brushedSilver);
    spire.rotation.x = Math.PI / 2;
    pod.add(spire);

    addClickableHitSphere(WORLD_PODS[2].pos, 4.4, 'Sistem_penilaian-sekolah');

    animated.push((t) => {
      wheel.rotation.z = t * 0.38;
    });
  }

  // =========================================================================
  // WORLD 03: THE VERCEL PRISM SINGULARITY (-15, 4.5, -102) — Next.js & TS Sprint
  // =========================================================================
  {
    const pod = new THREE.Group();
    pod.position.set(...WORLD_PODS[3].pos);
    group.add(pod);

    // Sleek triangular obsidian Vercel monolith + glowing cyan edge cage
    const prism = new THREE.Mesh(new THREE.ConeGeometry(2.35, 5.2, 3), obsidianCrystal);
    pod.add(prism);

    const prismWire = new THREE.Mesh(
      new THREE.ConeGeometry(2.42, 5.28, 3),
      new THREE.MeshBasicMaterial({ color: '#38bdf8', wireframe: true }),
    );
    pod.add(prismWire);

    // Swirling Gargantua Accretion Disk around the Prism Singularity!
    const disk = new THREE.Mesh(
      new THREE.RingGeometry(2.6, 6.8, 96, 4),
      makeAccretionDiskMaterial('#38bdf8', '#6366f1'),
    );
    disk.rotation.x = 1.28;
    disk.rotation.y = -0.22;
    pod.add(disk);

    // 7 Orbiting TypeScript Module Cubes (project-akhir + 6 sprint modules)
    const cubes = [];
    for (let i = 0; i < 7; i++) {
      const c = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.46, 0.46),
        i === 0 ? glowCyan : i % 2 === 0 ? glowIndigo : brushedSilver,
      );
      pod.add(c);
      cubes.push(c);
    }

    addClickableHitSphere(WORLD_PODS[3].pos, 4.5, 'project-akhir');

    animated.push((t) => {
      prism.rotation.y = t * 0.35;
      prismWire.rotation.y = t * 0.35;
      prism.position.y = Math.sin(t * 1.4) * 0.22;
      prismWire.position.y = prism.position.y;
      cubes.forEach((c, i) => {
        const a = t * 0.72 + (i / 7) * Math.PI * 2;
        const r = 3.9 + (i % 2) * 0.85;
        c.position.set(Math.cos(a) * r, Math.sin(t * 1.6 + i) * 0.75, Math.sin(a) * r);
        c.rotation.set(t + i, t * 0.9, 0);
      });
    });
  }

  // =========================================================================
  // WORLD 04: TWIN BINARY EXOPLANETS & PROBES (16, 2.0, -136) — Flutter & Kotlin
  // =========================================================================
  {
    const pod = new THREE.Group();
    pod.position.set(...WORLD_PODS[4].pos);
    group.add(pod);

    const binaryPivot = new THREE.Group();
    pod.add(binaryPivot);

    // Planet A: Flutter Cobalt-Emerald World
    const planetFlutter = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.55, 4),
      makePlasmaMaterial('#064e3b', '#0ea5e9', '#6ee7b7', 0.14),
    );
    planetFlutter.position.set(-2.35, 0, 0);
    binaryPivot.add(planetFlutter);

    // Planet B: Kotlin Violet-Amber World
    const planetKotlin = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.25, 4),
      makePlasmaMaterial('#3b0764', '#7c3aed', '#f472b6', 0.12),
    );
    planetKotlin.position.set(2.35, 0, 0);
    binaryPivot.add(planetKotlin);

    // Energy plasma bridge linking both worlds
    const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 8), glowEmerald);
    bridge.rotation.z = Math.PI / 2;
    binaryPivot.add(bridge);

    // 3 Orbiting Sculpted Smartphone Probes with Solar Wings
    const probes = [];
    for (let i = 0; i < 3; i++) {
      const pr = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.22, 0.08), brushedSilver);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 1.08), i === 1 ? glowViolet : glowEmerald);
      scr.position.z = 0.046;
      const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.28, 0.03), darkTitanium);
      wingL.position.x = -0.78;
      const wingR = wingL.clone();
      wingR.position.x = 0.78;
      pr.add(body, scr, wingL, wingR);
      pod.add(pr);
      probes.push(pr);
    }

    addClickableHitSphere(WORLD_PODS[4].pos, 4.4, 'Pokedex-Flutter');

    animated.push((t) => {
      binaryPivot.rotation.y = t * 0.45;
      binaryPivot.rotation.z = Math.sin(t * 0.5) * 0.18;
      probes.forEach((pr, i) => {
        const a = -t * 0.62 + (i / 3) * Math.PI * 2;
        pr.position.set(Math.cos(a) * 4.5, Math.sin(t * 1.3 + i * 2) * 1.1, Math.sin(a) * 4.5);
        pr.lookAt(WORLD_PODS[4].pos[0], WORLD_PODS[4].pos[1], WORLD_PODS[4].pos[2]);
      });
    });
  }

  // =========================================================================
  // WORLD 05: THE DYSON FLAGSHIP CITADEL (0, 3.5, -172) — Absen + Market Suite
  // =========================================================================
  {
    const pod = new THREE.Group();
    pod.position.set(...WORLD_PODS[5].pos);
    group.add(pod);

    const starCore = new THREE.Mesh(
      new THREE.IcosahedronGeometry(2.4, 5),
      makePlasmaMaterial('#311042', '#6366f1', '#fde68a', 0.26),
    );
    pod.add(starCore);

    // 5 Nested Counter-Rotating Dyson Megastructure Rings
    const dysonRings = [];
    const radii = [3.6, 4.3, 5.0, 5.7, 6.4];
    radii.forEach((r, idx) => {
      const mat = idx % 2 === 0 ? darkTitanium : idx === 1 ? glowCyan : glowViolet;
      const tube = idx % 2 === 0 ? 0.11 : 0.045;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 14, 96), mat);
      ring.rotation.set(idx * 0.55, idx * 0.42, 0);
      pod.add(ring);
      dysonRings.push({ mesh: ring, speed: (idx % 2 === 0 ? 1 : -1) * (0.22 + idx * 0.07) });
    });

    addClickableHitSphere(WORLD_PODS[5].pos, 5.5, 'absen');

    animated.push((t) => {
      starCore.rotation.y = t * 0.3;
      dysonRings.forEach((dr, i) => {
        dr.mesh.rotation.x += 0.003 * (i % 2 === 0 ? 1 : -1);
        dr.mesh.rotation.y = t * dr.speed;
      });
    });
  }

  // =========================================================================
  // 3. 1,200 CURSOR-REACTIVE & WARP-VELOCITY COSMIC STARDUST PARTICLES (GLSL)
  // =========================================================================
  const pCount = 1200;
  const pPos = new Float32Array(pCount * 3);
  const pSeed = new Float32Array(pCount);
  for (let i = 0; i < pCount; i++) {
    pPos[i * 3] = (rand() - 0.5) * 74;
    pPos[i * 3 + 1] = (rand() - 0.5) * 42;
    pPos[i * 3 + 2] = 24 - rand() * 218;
    pSeed[i] = rand();
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute('aSeed', new THREE.BufferAttribute(pSeed, 1));

  const dustMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: U.uTime,
      uWarp: U.uWarp,
      uPointer: U.uPointer,
      uColA: U.uSecondary,
      uColB: U.uAccent,
    },
    vertexShader: `
      attribute float aSeed;
      uniform float uTime, uWarp;
      uniform vec3 uPointer;
      varying float vSeed;
      varying float vAlpha;

      void main() {
        vSeed = aSeed;
        vec3 p = position;
        // Gentle orbital swirl
        p.x += sin(uTime * 0.45 + aSeed * 18.0) * 0.55;
        p.y += cos(uTime * 0.38 + aSeed * 14.0) * 0.55;

        // Subtle interactive cursor repulsion in 3D space!
        vec3 diff = p - uPointer;
        float dist = length(diff);
        float push = smoothstep(9.0, 0.0, dist) * 2.4;
        p += normalize(diff + vec3(0.0001)) * push;

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float d = max(-mv.z, 1.0);
        gl_PointSize = clamp((28.0 + uWarp * 34.0) * (0.5 + aSeed) / d, 1.2, 8.5);
        vAlpha = smoothstep(135.0, 12.0, d) * (0.45 + 0.55 * sin(uTime * 2.2 + aSeed * 30.0));
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uColA, uColB;
      varying float vSeed;
      varying float vAlpha;
      void main() {
        float r = length(gl_PointCoord - 0.5);
        float soft = smoothstep(0.5, 0.05, r);
        vec3 col = mix(uColA, uColB, vSeed);
        gl_FragColor = vec4(col, soft * vAlpha);
      }
    `,
  });
  const stardust = new THREE.Points(pGeo, dustMat);
  stardust.frustumCulled = false;
  group.add(stardust);

  // Build instanced asteroids in 1 draw call!
  kit.build(group);

  return {
    group,
    clickables,
    update(t) {
      for (let i = 0; i < animated.length; i++) animated[i](t);
    },
  };
}
