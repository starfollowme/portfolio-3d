// 3D Rocket Launch Complex + Full Explorable 60 FPS Outer Space Realm for @starfollowme
// Separate THREE.Scene for Space so Earth has 0 space overhead and Space runs at ~45 draw calls / 60 FPS!

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { canvasTex, rng } from './kit.js';

// =========================================================================
// 1. PROCEDURAL PLANET & SPACE TEXTURES (ZERO EXTERNAL ASSETS!)
// =========================================================================
function createEarthTexture() {
  return canvasTex(512, 256, (ctx, w, h) => {
    const sea = ctx.createLinearGradient(0, 0, 0, h);
    sea.addColorStop(0, '#bae6fd');
    sea.addColorStop(0.11, '#0284c7');
    sea.addColorStop(0.5, '#0369a1');
    sea.addColorStop(0.89, '#0284c7');
    sea.addColorStop(1, '#e0f2fe');
    ctx.fillStyle = sea;
    ctx.fillRect(0, 0, w, h);

    // Stylized continents
    const rand = rng(303);
    ctx.fillStyle = '#22c55e';
    const blobs = [
      [110, 112, 46, 32],
      [148, 138, 34, 24],
      [256, 98, 62, 34],
      [308, 128, 52, 28],
      [392, 148, 44, 24],
      [428, 108, 36, 22],
      [62, 152, 28, 22],
    ];
    blobs.forEach(([bx, by, rx, ry]) => {
      ctx.beginPath();
      ctx.ellipse(bx, by, rx, ry, (rand() - 0.5) * 0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.ellipse(bx + 5, by - 4, rx * 0.65, ry * 0.55, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#22c55e';
    });

    // Swirling atmospheric clouds
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    for (let i = 0; i < 24; i++) {
      ctx.beginPath();
      ctx.ellipse(rand() * w, 34 + rand() * (h - 68), 22 + rand() * 44, 5 + rand() * 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function createSaturnTexture() {
  return canvasTex(256, 128, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#c084fc');
    g.addColorStop(0.18, '#fbbf24');
    g.addColorStop(0.36, '#fde68a');
    g.addColorStop(0.52, '#f59e0b');
    g.addColorStop(0.7, '#fcd34d');
    g.addColorStop(0.86, '#a855f7');
    g.addColorStop(1, '#7c3aed');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    for (let y = 10; y < h; y += 16) {
      ctx.fillRect(0, y, w, 4);
    }
  });
}

function createMarsTexture() {
  return canvasTex(256, 128, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#fca5a5');
    g.addColorStop(0.25, '#dc2626');
    g.addColorStop(0.65, '#b91c1c');
    g.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const rand = rng(404);
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(254, 202, 202, 0.22)' : 'rgba(69, 10, 10, 0.28)';
      ctx.beginPath();
      ctx.arc(rand() * w, rand() * h, 4 + rand() * 14, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function createSaturnRingTexture() {
  return canvasTex(256, 32, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, 'rgba(56, 189, 248, 0)');
    g.addColorStop(0.18, 'rgba(253, 224, 71, 0.72)');
    g.addColorStop(0.42, 'rgba(168, 85, 247, 0.45)');
    g.addColorStop(0.55, 'rgba(0, 0, 0, 0)');
    g.addColorStop(0.68, 'rgba(56, 189, 248, 0.78)');
    g.addColorStop(0.88, 'rgba(236, 72, 153, 0.58)');
    g.addColorStop(1, 'rgba(236, 72, 153, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

// =========================================================================
// 2. REUSABLE SCULPTED 3D STARSHIP / CYBER ROCKET BUILDER
// =========================================================================
export function buildStarshipRocket({ registerRgb = null, horizontal = false } = {}) {
  const root = new THREE.Group();
  const ship = new THREE.Group();
  if (horizontal) {
    // Nose (+Y in upright rocket) rotates to -Z forward flight axis in Outer Space!
    ship.rotation.x = -Math.PI / 2;
  }

  const hullMat = new THREE.MeshLambertMaterial({ color: '#f8fafc' });
  const cobaltMat = new THREE.MeshLambertMaterial({ color: '#2563eb' });
  const redFinMat = new THREE.MeshLambertMaterial({ color: '#ef4444' });
  const darkMetal = new THREE.MeshLambertMaterial({ color: '#1e293b' });
  const glassMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', toneMapped: false });

  const rgbBandMat = new THREE.MeshBasicMaterial({ color: '#00f5ff', toneMapped: false });
  if (registerRgb) registerRgb(rgbBandMat, 0.12, 0.22, 0.96, 0.62);

  // Main sleek booster fuselage
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 1.04, 4.9, 14), hullMat);
  body.position.y = 3.15;
  ship.add(body);

  // Upper payload ring + glowing RGB telemetry collar
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.36, 14), cobaltMat);
  collar.position.y = 5.45;
  const rgbRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.085, 8, 22), rgbBandMat);
  rgbRing.rotation.x = Math.PI / 2;
  rgbRing.position.y = 4.65;
  const rgbRingLow = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.075, 8, 22), rgbBandMat);
  rgbRingLow.rotation.x = Math.PI / 2;
  rgbRingLow.position.y = 1.65;
  ship.add(collar, rgbRing, rgbRingLow);

  // Nosecone + silver probe spire
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.88, 2.35, 14), redFinMat);
  nose.position.y = 6.78;
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.09, 0.95, 8), darkMetal);
  spire.position.y = 8.28;
  ship.add(nose, spire);

  // Glowing Astronaut Cockpit Porthole
  const portFrame = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.07, 8, 16), darkMetal);
  portFrame.position.set(0, 4.05, 0.89);
  const portGlass = new THREE.Mesh(new THREE.CircleGeometry(0.32, 14), glassMat);
  portGlass.position.set(0, 4.05, 0.93);
  ship.add(portFrame, portGlass);

  // 4 Swept Aerodynamic Booster Fins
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

  // Engine Bell Assembly
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.68, 0.65, 14), darkMetal);
  skirt.position.y = 0.45;
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.56, 0.48, 12), darkMetal);
  nozzle.position.y = 0.05;
  ship.add(skirt, nozzle);

  // Animated Plasma Exhaust Plume (blasts dynamically during liftoff & space flight!)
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
  flameGroup.visible = horizontal; // Idle off on ground pad; active in flight!
  ship.add(flameGroup);

  root.add(ship);
  return { root, ship, flameGroup, outerFlame, innerFlame };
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

  // Two-tier octagonal launch deck
  const base1 = new THREE.Mesh(new THREE.CylinderGeometry(5.3, 5.8, 0.24, 8), concreteMat);
  base1.position.y = 0.12;
  base1.receiveShadow = true;
  const base2 = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.2, 0.22, 8), deckMat);
  base2.position.y = 0.34;
  base2.receiveShadow = true;

  // Glowing RGB Blast Ring around the launch pad
  const blastRingMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', toneMapped: false });
  registerRgb(blastRingMat, 0.22, 0.16, 0.96, 0.6);
  const blastRing = new THREE.Mesh(new THREE.TorusGeometry(3.55, 0.1, 8, 32), blastRingMat);
  blastRing.rotation.x = Math.PI / 2;
  blastRing.position.y = 0.46;

  // Tall Launch Gantry Tower + Umbilical Arm + Blinking Aviation Beacon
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

  // Launchpad Signpost positioned neatly beside the deck so it never blocks the rocket booster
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

  // Sculpted Hero 3D Rocket standing on the launch deck (independent root so it launches skyward!)
  const rocketObj = buildStarshipRocket({ registerRgb, horizontal: false });
  const homePos = new THREE.Vector3(x, 0.45, z);
  rocketObj.root.position.copy(homePos);
  scene.add(rocketObj.root);

  // Interactive Launch Pad cleanly centered on the open south approach deck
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
    label: { id: '🚀 Luncurkan Roket ke Luar Angkasa!', en: '🚀 Launch Rocket to Outer Space!' },
    sublabel: { id: 'Terbang & jelajahi 5 planet galaksi', en: 'Blast off & explore 5 cosmic planets' },
  });

  // Make the rocket click-targetable via a lightweight hit cylinder + the signboard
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
// 4. FULL EXPLORABLE 60 FPS OUTER SPACE REALM (SEPARATE THREE.Scene!)
// =========================================================================
export function createSpaceRealm({ registerRgb, createSignPlankTexture, isMobileGpu = false }) {
  const spaceScene = new THREE.Scene();
  spaceScene.background = new THREE.Color('#030510');
  spaceScene.fog = new THREE.FogExp2('#040718', 0.0024);

  // Crisp Cosmic Lighting (Sun Key + Deep Nebula Rim Fill — zero heavy shadow passes needed!)
  const spaceHemi = new THREE.HemisphereLight('#93c5fd', '#312e81', 0.95);
  const spaceSunLight = new THREE.DirectionalLight('#fffbeb', 2.4);
  spaceSunLight.position.set(0, 28, -140);
  const spaceRimLight = new THREE.DirectionalLight('#a855f7', 0.85);
  spaceRimLight.position.set(60, -20, 80);
  spaceScene.add(spaceHemi, spaceSunLight, spaceRimLight);

  // ---- Custom GLSL Deep Cosmic Nebula Sky Dome (1 Draw Call!)
  const nebulaDome = new THREE.Mesh(
    new THREE.SphereGeometry(340, 24, 16),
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
        void main() {
          float y = vDir.y;
          float band = exp(-abs(y + sin(vDir.x * 3.0) * 0.22) * 4.5);
          float swirl = 0.5 + 0.5 * sin(vDir.x * 5.0 + vDir.z * 4.0 + uTime * 0.08);
          vec3 deep = vec3(0.015, 0.022, 0.075);
          vec3 nebulaA = vec3(0.14, 0.06, 0.32);
          vec3 nebulaB = vec3(0.03, 0.22, 0.36);
          vec3 col = deep + mix(nebulaA, nebulaB, swirl) * band * 0.72;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    }),
  );
  spaceScene.add(nebulaDome);

  // ---- 850 Twinkling Multi-Color 3D Stars (1 GPU Points Draw Call!)
  const starCount = isMobileGpu ? 460 : 850;
  const sPos = new Float32Array(starCount * 3);
  const sCol = new Float32Array(starCount * 3);
  const sSeed = new Float32Array(starCount);
  const rand = rng(9091);
  const starPalette = [
    new THREE.Color('#ffffff'),
    new THREE.Color('#bae6fd'),
    new THREE.Color('#fde68a'),
    new THREE.Color('#e9d5ff'),
    new THREE.Color('#f9a8d4'),
  ];
  for (let i = 0; i < starCount; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(2 * rand() - 1);
    const r = 165 + rand() * 145;
    sPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    sPos[i * 3 + 1] = r * Math.cos(phi);
    sPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    const c = starPalette[i % starPalette.length];
    sCol[i * 3] = c.r;
    sCol[i * 3 + 1] = c.g;
    sCol[i * 3 + 2] = c.b;
    sSeed[i] = rand() * 6.28;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(sCol, 3));
  starGeo.setAttribute('aSeed', new THREE.BufferAttribute(sSeed, 1));
  const spaceStarMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexColors: true,
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      attribute float aSeed;
      uniform float uTime;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vColor = color;
        vTwinkle = 0.55 + 0.45 * sin(uTime * 2.6 + aSeed);
        gl_PointSize = 2.0 + vTwinkle * 2.8;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        float a = smoothstep(0.5, 0.08, d) * vTwinkle;
        gl_FragColor = vec4(vColor, a);
      }
    `,
  });
  const spaceStars = new THREE.Points(starGeo, spaceStarMat);
  spaceScene.add(spaceStars);

  // ---- Distant Blazing Sun + Twin Additive Corona Halos
  const sunGroup = new THREE.Group();
  sunGroup.position.set(0, 26, -185);
  const sunCore = new THREE.Mesh(
    new THREE.SphereGeometry(13, 20, 16),
    new THREE.MeshBasicMaterial({ color: '#fef08a', toneMapped: false }),
  );
  const sunHalo1 = new THREE.Mesh(
    new THREE.SphereGeometry(18, 16, 12),
    new THREE.MeshBasicMaterial({ color: '#fb923c', transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  const sunHalo2 = new THREE.Mesh(
    new THREE.SphereGeometry(25, 16, 12),
    new THREE.MeshBasicMaterial({ color: '#f59e0b', transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  sunGroup.add(sunCore, sunHalo1, sunHalo2);
  spaceScene.add(sunGroup);

  // ---- 85 Orbiting Low-Poly Asteroids (1 InstancedMesh Draw Call!)
  const asteroidCount = isMobileGpu ? 52 : 85;
  const asteroidInst = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(1, 0),
    new THREE.MeshLambertMaterial({ color: '#64748b', flatShading: true }),
    asteroidCount,
  );
  const aDummy = new THREE.Object3D();
  for (let i = 0; i < asteroidCount; i++) {
    const ang = (i / asteroidCount) * Math.PI * 2 + rand() * 0.25;
    const rad = 84 + rand() * 38;
    const ay = (rand() - 0.5) * 28;
    const sc = 0.65 + rand() * 1.9;
    aDummy.position.set(Math.cos(ang) * rad, ay, Math.sin(ang) * rad);
    aDummy.rotation.set(rand() * 3, rand() * 3, rand() * 3);
    aDummy.scale.set(sc * (0.8 + rand() * 0.5), sc * (0.7 + rand() * 0.4), sc);
    aDummy.updateMatrix();
    asteroidInst.setMatrixAt(i, aDummy.matrix);
  }
  asteroidInst.instanceMatrix.needsUpdate = true;
  spaceScene.add(asteroidInst);

  // ---- 5 Explorable 3D Space Planets & Orbital Stations!
  const spaceLandmarks = [];
  const spaceAnims = [];
  const labelGeo = new THREE.PlaneGeometry(14, 3.0);

  function addSpaceLabel(parent, yOff, text, bg, fg = '#ffffff') {
    const mesh = new THREE.Mesh(
      labelGeo,
      new THREE.MeshBasicMaterial({
        map: createSignPlankTexture(text, bg, fg),
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    );
    mesh.position.y = yOff;
    parent.add(mesh);
    spaceAnims.push({ kind: 'billboard', mesh });
  }

  // 1. 🌍 Planet Bumi (Pulau 3D Irham — Fly here to land back on the island!)
  {
    const g = new THREE.Group();
    g.position.set(0, -2, 46);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(10.5, 24, 18), new THREE.MeshLambertMaterial({ map: createEarthTexture() }));
    const atmo = new THREE.Mesh(
      new THREE.SphereGeometry(11.6, 20, 14),
      new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    const dockRing = new THREE.Mesh(
      new THREE.TorusGeometry(13.2, 0.22, 8, 36),
      new THREE.MeshBasicMaterial({ color: '#34d399', toneMapped: false }),
    );
    dockRing.rotation.x = Math.PI / 2;
    g.add(globe, atmo, dockRing);
    addSpaceLabel(g, 14.5, '🌍 BUMI · PULAU 3D IRHAM', '#0369a1', '#ecfeff');
    spaceScene.add(g);
    spaceAnims.push({ kind: 'spinY', mesh: globe, speed: 0.16 });
    spaceLandmarks.push({
      id: 'earth',
      icon: '🌍',
      x: 0,
      z: 46,
      r: 13.5,
      visited: true,
      name: { id: 'Planet Bumi (Pulau 3D)', en: 'Planet Earth (3D Island)' },
      pad: {
        id: 'space-earth',
        type: 'landEarth',
        payload: 'earth',
        color: '#10b981',
        label: { id: '🌍 Mendarat Kembali ke Pulau 3D', en: '🌍 Land Back on 3D Island' },
        sublabel: { id: 'Kembali mengemudi mobil & perahu', en: 'Return to Cyber-Rover & Boat' },
      },
    });
  }

  // 2. 🪐 Saturnus Tech Stack
  {
    const g = new THREE.Group();
    g.position.set(34, 4, -30);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(8.6, 22, 16), new THREE.MeshLambertMaterial({ map: createSaturnTexture() }));
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(11.4, 18.8, 36),
      new THREE.MeshBasicMaterial({ map: createSaturnRingTexture(), transparent: true, side: THREE.DoubleSide, depthWrite: false }),
    );
    ring.rotation.set(Math.PI / 2 - 0.35, 0.2, 0);
    g.add(globe, ring);
    addSpaceLabel(g, 13.2, '🪐 SATURNUS TECH STACK', '#7c3aed', '#fef08a');
    spaceScene.add(g);
    spaceAnims.push({ kind: 'spinY', mesh: globe, speed: 0.22 });
    spaceLandmarks.push({
      id: 'saturn',
      icon: '🪐',
      x: 34,
      z: -30,
      r: 15.0,
      visited: false,
      name: { id: 'Saturnus Tech Stack', en: 'Saturn Tech Stack' },
      pad: {
        id: 'space-saturn',
        type: 'drawer',
        payload: 'skills',
        color: '#f59e0b',
        label: { id: '🪐 Saturnus Tech Stack', en: '🪐 Saturn Tech Stack' },
        sublabel: { id: 'Buka Keahlian Full-Stack & 3D', en: 'Open Full-Stack & 3D Skills' },
      },
    });
  }

  // 3. 🔴 Mars 24 Repositori
  {
    const g = new THREE.Group();
    g.position.set(-36, 3, -34);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(7.2, 20, 14), new THREE.MeshLambertMaterial({ map: createMarsTexture() }));
    const moonOrbit = new THREE.Group();
    const moon = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 0), new THREE.MeshLambertMaterial({ color: '#cbd5e1', flatShading: true }));
    moon.position.set(10.8, 1.5, 0);
    moonOrbit.add(moon);
    g.add(globe, moonOrbit);
    addSpaceLabel(g, 11.2, '🔴 MARS · 24 REPO GITHUB', '#b91c1c', '#fef2f2');
    spaceScene.add(g);
    spaceAnims.push({ kind: 'spinY', mesh: globe, speed: 0.25 });
    spaceAnims.push({ kind: 'spinY', mesh: moonOrbit, speed: 0.6 });
    spaceLandmarks.push({
      id: 'mars',
      icon: '🔴',
      x: -36,
      z: -34,
      r: 12.0,
      visited: false,
      name: { id: 'Planet Mars 24 Repo', en: 'Mars 24-Repo Planet' },
      pad: {
        id: 'space-mars',
        type: 'drawer',
        payload: 'archive',
        color: '#ef4444',
        label: { id: '🔴 Mars · Katalog 24 Repositori', en: '🔴 Mars · 24 GitHub Repos' },
        sublabel: { id: 'Buka Arsip Lengkap GitHub', en: 'Open Full GitHub Catalog' },
      },
    });
  }

  // 4. 🛰 Stasiun Orbit IRHAM-11 (SMKN 11 Space Lab)
  {
    const g = new THREE.Group();
    g.position.set(42, 4, 20);
    const stationSpin = new THREE.Group();
    const metalMat = new THREE.MeshLambertMaterial({ color: '#e2e8f0' });
    const panelMat = new THREE.MeshLambertMaterial({ color: '#1d4ed8' });
    const coreCyl = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 8.8, 12), metalMat);
    coreCyl.rotation.z = Math.PI / 2;
    const hub = new THREE.Mesh(new THREE.SphereGeometry(2.1, 14, 10), metalMat);
    const cupola = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 8), new THREE.MeshBasicMaterial({ color: '#38bdf8', toneMapped: false }));
    cupola.position.y = 1.65;
    const panelGeo = new THREE.BoxGeometry(2.8, 0.12, 8.5);
    for (const sx of [-3.6, 3.6]) {
      const wing = new THREE.Mesh(panelGeo, panelMat);
      wing.position.set(sx, 0, 0);
      stationSpin.add(wing);
    }
    stationSpin.add(coreCyl, hub, cupola);
    g.add(stationSpin);
    addSpaceLabel(g, 7.6, '🛰 STASIUN ORBIT IRHAM-11', '#1e40af', '#bae6fd');
    spaceScene.add(g);
    spaceAnims.push({ kind: 'spinY', mesh: stationSpin, speed: 0.35 });
    spaceLandmarks.push({
      id: 'station',
      icon: '🛰',
      x: 42,
      z: 20,
      r: 10.5,
      visited: false,
      name: { id: 'Stasiun Orbit IRHAM-11', en: 'IRHAM-11 Space Station' },
      pad: {
        id: 'space-station',
        type: 'drawer',
        payload: 'about',
        color: '#38bdf8',
        label: { id: '🛰 Stasiun Orbit SMKN 11', en: '🛰 SMKN 11 Orbital Lab' },
        sublabel: { id: 'Buka Profil & Perjalanan Irham', en: 'Open Profile & Journey' },
      },
    });
  }

  // 5. 🔮 Nebula Kristal SNBT 3D
  {
    const g = new THREE.Group();
    g.position.set(-42, 4, 18);
    const portalOuter = new THREE.Mesh(
      new THREE.TorusGeometry(6.2, 0.28, 10, 32),
      new THREE.MeshBasicMaterial({ color: '#22d3ee', toneMapped: false }),
    );
    const portalInner = new THREE.Mesh(
      new THREE.TorusGeometry(4.4, 0.16, 8, 28),
      new THREE.MeshBasicMaterial({ color: '#a855f7', toneMapped: false }),
    );
    const orbitGrp = new THREE.Group();
    const cGeo = new THREE.OctahedronGeometry(0.95, 0);
    const cols = ['#22d3ee', '#3b82f6', '#10b981', '#fbbf24', '#a855f7', '#f97316', '#f472b6'];
    cols.forEach((hex, idx) => {
      const a = (idx / 7) * Math.PI * 2;
      const c = new THREE.Mesh(cGeo, new THREE.MeshBasicMaterial({ color: hex, toneMapped: false }));
      c.scale.set(1, 1.8, 1);
      c.position.set(Math.cos(a) * 6.8, Math.sin(a * 2) * 1.4, Math.sin(a) * 6.8);
      orbitGrp.add(c);
    });
    const centerC = new THREE.Mesh(cGeo, new THREE.MeshBasicMaterial({ color: '#67e8f9', toneMapped: false }));
    centerC.scale.set(2.2, 3.6, 2.2);
    g.add(portalOuter, portalInner, orbitGrp, centerC);
    addSpaceLabel(g, 10.6, '🔮 NEBULA RUANG SNBT 3D', '#0e7490', '#ecfeff');
    spaceScene.add(g);
    spaceAnims.push({ kind: 'spinY', mesh: portalOuter, speed: 0.4 });
    spaceAnims.push({ kind: 'spinZ', mesh: portalInner, speed: -0.55 });
    spaceAnims.push({ kind: 'spinY', mesh: orbitGrp, speed: 0.45 });
    spaceLandmarks.push({
      id: 'nebula-snbt',
      icon: '🔮',
      x: -42,
      z: 18,
      r: 11.5,
      visited: false,
      name: { id: 'Nebula RuangSNBT 3D', en: 'RuangSNBT 3D Nebula' },
      pad: {
        id: 'space-snbt',
        type: 'project',
        payload: 'latihan-snbt-3d',
        color: '#06b6d4',
        label: { id: '🔮 Nebula RuangSNBT 3D', en: '🔮 RuangSNBT 3D Nebula' },
        sublabel: { id: 'Buka Proyek 4.375 Soal & 7 Kristal', en: 'Open 3D SNBT App & Live Demo' },
      },
    });
  }

  // ---- Drivable Player Starship Rocket in Space!
  const spaceShip = buildStarshipRocket({ registerRgb, horizontal: true });
  spaceShip.root.scale.setScalar(0.86);
  spaceScene.add(spaceShip.root);

  // ---- Lightweight Space Ion Thruster Particle Pool (48 spheres = 1 InstancedMesh Draw Call!)
  const MAX_ION = 48;
  const ionInst = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.28, 0),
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
    ions.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.65, sc: 0.7 });
  }
  ionInst.instanceMatrix.needsUpdate = true;
  if (ionInst.instanceColor) ionInst.instanceColor.needsUpdate = true;
  let ionCursor = 0;

  function spawnIon(x, y, z, vx, vy, vz, hex = '#38bdf8', sc = 0.7) {
    const p = ions[ionCursor];
    ionCursor = (ionCursor + 1) % MAX_ION;
    p.x = x;
    p.y = y;
    p.z = z;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.life = 0.65;
    p.maxLife = 0.65;
    p.sc = sc;
    ionInst.setColorAt(ionCursor === 0 ? MAX_ION - 1 : ionCursor - 1, ionCol.set(hex));
    if (ionInst.instanceColor) ionInst.instanceColor.needsUpdate = true;
  }

  function stepSpaceVisuals(dt, now, camera, camPos, boosting, speed) {
    nebulaDome.material.uniforms.uTime.value = now;
    spaceStarMat.uniforms.uTime.value = now;
    nebulaDome.position.copy(camPos);
    spaceStars.position.copy(camPos);
    asteroidInst.rotation.y = now * 0.035;
    sunHalo1.scale.setScalar(1 + Math.sin(now * 2.4) * 0.06);
    sunHalo2.scale.setScalar(1 + Math.cos(now * 1.7) * 0.08);

    // Thruster flame intensity tracks speed & turbo!
    const flameLen = boosting ? 1.75 + Math.sin(now * 34) * 0.25 : 0.65 + Math.min(0.65, Math.abs(speed) * 0.03) + Math.sin(now * 22) * 0.1;
    spaceShip.flameGroup.scale.set(boosting ? 1.25 : 0.9, flameLen, boosting ? 1.25 : 0.9);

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
    spawnIon,
    stepSpaceVisuals,
  };
}
