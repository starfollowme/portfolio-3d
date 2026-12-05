// 3D Rocket Launch Complex + AAA 60 FPS Outer Space Galaxy & Cyber Starfighter for @starfollowme
// Separate THREE.Scene for Space so Earth has 0 space overhead and Space renders at ~40 draw calls / 60 FPS!

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { canvasTex, rng } from './kit.js';

// =========================================================================
// 1. PROCEDURAL HIGH-DETAIL PLANET, SOLAR & SPACE TEXTURES (ZERO EXTERNAL ASSETS)
// =========================================================================
function createEarthTexture() {
  return canvasTex(512, 256, (ctx, w, h) => {
    const sea = ctx.createLinearGradient(0, 0, 0, h);
    sea.addColorStop(0, '#e0f2fe');
    sea.addColorStop(0.09, '#0ea5e9');
    sea.addColorStop(0.35, '#0284c7');
    sea.addColorStop(0.65, '#0369a1');
    sea.addColorStop(0.91, '#0284c7');
    sea.addColorStop(1, '#f0f9ff');
    ctx.fillStyle = sea;
    ctx.fillRect(0, 0, w, h);

    const rand = rng(303);
    // Rich layered stylized continents + sandy coastlines
    const blobs = [
      [105, 108, 48, 30],
      [146, 144, 34, 26],
      [248, 92, 66, 36],
      [304, 130, 56, 30],
      [392, 146, 46, 26],
      [428, 104, 38, 22],
      [62, 152, 28, 20],
      [356, 174, 24, 14], // Nusantara archipelago touch!
    ];
    blobs.forEach(([bx, by, rx, ry]) => {
      const rot = (rand() - 0.5) * 0.55;
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.ellipse(bx, by, rx * 1.07, ry * 1.07, rot, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#16a34a';
      ctx.beginPath();
      ctx.ellipse(bx, by, rx, ry, rot, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.ellipse(bx + 4, by - 4, rx * 0.62, ry * 0.52, rot + 0.15, 0, Math.PI * 2);
      ctx.fill();
    });

    // Crisp swirling atmospheric cloud bands
    ctx.fillStyle = 'rgba(255, 255, 255, 0.46)';
    for (let i = 0; i < 34; i++) {
      ctx.beginPath();
      ctx.ellipse(rand() * w, 28 + rand() * (h - 56), 18 + rand() * 48, 3.5 + rand() * 7, (rand() - 0.5) * 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function createSaturnTexture() {
  return canvasTex(512, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#6d28d9');
    g.addColorStop(0.14, '#c084fc');
    g.addColorStop(0.28, '#f59e0b');
    g.addColorStop(0.42, '#fde68a');
    g.addColorStop(0.54, '#d97706');
    g.addColorStop(0.68, '#fcd34d');
    g.addColorStop(0.82, '#9333ea');
    g.addColorStop(1, '#4c1d95');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Gas-giant storm bands & glowing oval cyclone
    for (let y = 10; y < h; y += 11) {
      ctx.fillStyle = y % 22 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.1)';
      ctx.fillRect(0, y, w, 4);
    }
    ctx.fillStyle = 'rgba(254, 240, 138, 0.45)';
    ctx.beginPath();
    ctx.ellipse(w * 0.34, h * 0.58, 36, 14, -0.06, 0, Math.PI * 2);
    ctx.fill();
  });
}

function createMarsTexture() {
  return canvasTex(512, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#fef2f2');
    g.addColorStop(0.08, '#fca5a5');
    g.addColorStop(0.22, '#ea580c');
    g.addColorStop(0.55, '#dc2626');
    g.addColorStop(0.84, '#991b1b');
    g.addColorStop(0.94, '#fed7aa');
    g.addColorStop(1, '#ffffff');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    const rand = rng(404);
    // Volcanic highlands & deep craters
    for (let i = 0; i < 42; i++) {
      const cx = rand() * w;
      const cy = 24 + rand() * (h - 48);
      const cr = 5 + rand() * 18;
      ctx.fillStyle = i % 2 ? 'rgba(254, 215, 170, 0.22)' : 'rgba(69, 10, 10, 0.32)';
      ctx.beginPath();
      ctx.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(254, 202, 202, 0.16)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  });
}

function createSaturnRingTexture() {
  return canvasTex(512, 32, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, 'rgba(56, 189, 248, 0)');
    g.addColorStop(0.08, 'rgba(253, 224, 71, 0.35)');
    g.addColorStop(0.22, 'rgba(253, 224, 71, 0.85)');
    g.addColorStop(0.38, 'rgba(249, 115, 22, 0.65)');
    g.addColorStop(0.48, 'rgba(168, 85, 247, 0.45)');
    g.addColorStop(0.54, 'rgba(0, 0, 0, 0)'); // Cassini division gap!
    g.addColorStop(0.61, 'rgba(56, 189, 248, 0.88)');
    g.addColorStop(0.76, 'rgba(168, 85, 247, 0.72)');
    g.addColorStop(0.9, 'rgba(236, 72, 153, 0.52)');
    g.addColorStop(1, 'rgba(236, 72, 153, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

function createSolarPanelTexture() {
  return canvasTex(128, 256, (ctx, w, h) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1d4ed8';
    for (let y = 6; y < h - 6; y += 22) {
      for (let x = 6; x < w - 6; x += 28) {
        ctx.fillRect(x, y, 24, 18);
      }
    }
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.45)';
    ctx.lineWidth = 1.5;
    for (let y = 6; y < h; y += 22) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  });
}

// Reusable GLSL Fresnel Atmosphere Rim-Glow Shader (adds crisp AAA glowing planetary limbs!)
function createFresnelAtmoMaterial(colorHex, intensity = 1.25, power = 2.6) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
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
        float ndv = clamp(dot(normalize(vNormal), normalize(vViewPos)), 0.0, 1.0);
        float rim = pow(1.0 - ndv, uPower) * uIntensity;
        gl_FragColor = vec4(uColor * rim, rim);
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
// 2B. SLEEK SCULPTED 3D CYBER STARFIGHTER SPACESHIP (FOR OUTER SPACE FLIGHT!)
// Nose points cleanly along -Z, designed specifically for 3rd-person chase-cam!
// =========================================================================
export function buildCyberSpaceship({ registerRgb = null } = {}) {
  const root = new THREE.Group();
  const craft = new THREE.Group();

  const hullWhite = new THREE.MeshStandardMaterial({ color: '#f1f5f9', metalness: 0.42, roughness: 0.24 });
  const hullCobalt = new THREE.MeshStandardMaterial({ color: '#2563eb', metalness: 0.52, roughness: 0.22 });
  const hullDark = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.65, roughness: 0.34 });
  const accentRed = new THREE.MeshStandardMaterial({ color: '#f43f5e', metalness: 0.38, roughness: 0.28 });
  const canopyMat = new THREE.MeshStandardMaterial({
    color: '#0ea5e9',
    emissive: '#0284c7',
    emissiveIntensity: 0.55,
    metalness: 0.85,
    roughness: 0.08,
  });

  const rgbStripMat = new THREE.MeshBasicMaterial({ color: '#00f5ff', toneMapped: false });
  if (registerRgb) registerRgb(rgbStripMat, 0.14, 0.22, 0.98, 0.62);

  // ---- Main Sleek Fuselage Body (tapered cyber-interceptor hull)
  const coreBody = new THREE.Mesh(new RoundedBoxGeometry(1.55, 0.62, 3.6, 3, 0.18), hullWhite);
  coreBody.position.set(0, 0.02, 0.15);
  craft.add(coreBody);

  // Sculpted sharp forward nose cone (4-sided chamfered dart nose along -Z!)
  const noseCone = new THREE.Mesh(new THREE.ConeGeometry(0.76, 2.85, 4), hullWhite);
  noseCone.rotation.x = -Math.PI / 2;
  noseCone.rotation.y = Math.PI / 4;
  noseCone.scale.set(1.02, 1.0, 0.42);
  noseCone.position.set(0, -0.02, -3.05);
  craft.add(noseCone);

  // Racing Cobalt Dorsal Spine & Intake Shoulder Fairings
  const spine = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.26, 3.1, 2, 0.08), hullCobalt);
  spine.position.set(0, 0.36, 0.42);
  craft.add(spine);

  for (const sx of [-0.95, 0.95]) {
    const intake = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.44, 2.35, 2, 0.1), hullDark);
    intake.position.set(sx, 0.0, 0.55);
    const intakeLip = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.08), rgbStripMat);
    intakeLip.position.set(sx, 0.0, -0.63);
    craft.add(intake, intakeLip);
  }

  // ---- Glowing Iridescent Bubble Cockpit Canopy + Inner Pilot Visor Glow
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.62, 18, 12), canopyMat);
  canopy.scale.set(0.86, 0.56, 1.85);
  canopy.position.set(0, 0.42, -0.82);
  const canopyFrame = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.045, 8, 20), hullDark);
  canopyFrame.rotation.x = Math.PI / 2 - 0.16;
  canopyFrame.scale.set(0.88, 1.82, 1);
  canopyFrame.position.set(0, 0.34, -0.82);
  craft.add(canopy, canopyFrame);

  // ---- Wide Aggressive Swept-Back Delta Wings (Left & Right!)
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0.45);
  wingShape.lineTo(3.35, 1.45);
  wingShape.lineTo(3.55, 0.85);
  wingShape.lineTo(0.85, -1.25);
  wingShape.lineTo(0, -1.35);
  wingShape.closePath();
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.14, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 });
  wingGeo.rotateX(Math.PI / 2);

  for (const side of [-1, 1]) {
    const wGrp = new THREE.Group();
    const wing = new THREE.Mesh(wingGeo, hullWhite);
    wing.scale.x = side;
    wing.position.set(side * 0.72, 0.02, 0.28);
    wGrp.add(wing);

    // Cobalt armor panel stripe across mid-wing
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.18, 0.42), hullCobalt);
    stripe.position.set(side * 2.15, 0.04, 0.65);
    stripe.rotation.y = side * -0.42;
    wGrp.add(stripe);

    // RGB glowing neon energy strip along leading wing edge
    const neonEdge = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.08, 0.12), rgbStripMat);
    neonEdge.position.set(side * 2.25, 0.06, 0.15);
    neonEdge.rotation.y = side * -0.58;
    wGrp.add(neonEdge);

    // Angled Wingtip Stabilizer Fin + Wingtip Laser Cannon Pod + Nav Light
    const tipFin = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.82, 1.25, 2, 0.03), accentRed);
    tipFin.position.set(side * 4.18, 0.12, 1.15);
    tipFin.rotation.z = side * -0.26;
    const blaster = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 1.55, 8), hullDark);
    blaster.rotation.x = Math.PI / 2;
    blaster.position.set(side * 4.2, -0.02, 0.42);
    const navGlow = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 8),
      new THREE.MeshBasicMaterial({ color: side < 0 ? '#f43f5e' : '#22d3ee', toneMapped: false }),
    );
    navGlow.position.set(side * 4.2, -0.02, -0.36);
    wGrp.add(tipFin, blaster, navGlow);

    craft.add(wGrp);
  }

  // ---- Twin Cantilevered V-Tail Vertical Stabilizers (Iconic rear silhouette!)
  const tailShape = new THREE.Shape();
  tailShape.moveTo(0, 0);
  tailShape.lineTo(0.85, 1.25);
  tailShape.lineTo(1.38, 1.25);
  tailShape.lineTo(1.22, 0);
  tailShape.closePath();
  const tailGeo = new THREE.ExtrudeGeometry(tailShape, { depth: 0.09, bevelEnabled: false });
  tailGeo.rotateY(Math.PI / 2);

  for (const side of [-1, 1]) {
    const tail = new THREE.Mesh(tailGeo, hullCobalt);
    tail.position.set(side * 0.72, 0.24, 1.78);
    tail.rotation.z = side * -0.34;
    craft.add(tail);
  }

  // ---- Twin Rear Ion Thruster Engines + Custom Radial-Gradient Plasma Afterburners!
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
        // Cone UV: y=1 is tip (rear end of flame), y=0 is wide base (engine mouth)
        float along = clamp(1.0 - vUv.y, 0.0, 1.0);
        float pulse = 0.86 + 0.14 * sin(uTime * 48.0 + vUv.y * 14.0);
        vec3 baseCol = mix(vec3(0.22, 0.82, 1.0), vec3(0.96, 0.35, 0.88), uBoost * 0.55);
        vec3 coreCol = vec3(0.95, 0.99, 1.0);
        vec3 col = mix(baseCol, coreCol, pow(along, 2.2));
        float alpha = pow(along, 1.35) * pulse * (0.75 + uBoost * 0.25);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const flameGroup = new THREE.Group();
  const thrusterFlames = [];
  for (const side of [-0.52, 0.52]) {
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.65, 14), hullDark);
    housing.rotation.x = Math.PI / 2;
    housing.position.set(side, 0.02, 2.02);
    const glowRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.055, 8, 18), rgbStripMat);
    glowRing.position.set(side, 0.02, 2.34);
    const coreDisk = new THREE.Mesh(
      new THREE.CircleGeometry(0.26, 14),
      new THREE.MeshBasicMaterial({ color: '#e0f2fe', toneMapped: false }),
    );
    coreDisk.position.set(side, 0.02, 2.32);
    craft.add(housing, glowRing, coreDisk);

    // Outer plasma cone pointing straight back (+Z)
    const coneHolder = new THREE.Group();
    coneHolder.position.set(side, 0.02, 2.34);
    const outerCone = new THREE.Mesh(new THREE.ConeGeometry(0.29, 2.6, 14, 1, true), enginePlasmaMat);
    outerCone.rotation.x = Math.PI / 2;
    outerCone.position.z = 1.3;
    const innerCone = new THREE.Mesh(new THREE.ConeGeometry(0.15, 1.65, 10, 1, true), enginePlasmaMat);
    innerCone.rotation.x = Math.PI / 2;
    innerCone.position.z = 0.82;
    coneHolder.add(outerCone, innerCone);
    flameGroup.add(coneHolder);
    thrusterFlames.push(coneHolder);
  }
  craft.add(flameGroup);

  root.add(craft);
  return { root, craft, flameGroup, thrusterFlames, enginePlasmaMat };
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
    sublabel: { id: 'Terbangkan Cyber Starfighter & jelajahi 5 planet', en: 'Pilot the Cyber Starfighter across 5 planets' },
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
// 4. AAA 60 FPS EXPLORABLE OUTER SPACE GALAXY REALM (SEPARATE THREE.Scene!)
// =========================================================================
export function createSpaceRealm({ registerRgb, createSignPlankTexture, isMobileGpu = false }) {
  const spaceScene = new THREE.Scene();
  spaceScene.background = new THREE.Color('#020410');
  spaceScene.fog = new THREE.FogExp2('#030616', 0.0017);

  // Rich 3-Point Cosmic Studio Lighting (Solar Key + Cyan Nebula Fill + Violet Rim Backlight!)
  const spaceHemi = new THREE.HemisphereLight('#bae6fd', '#312e81', 1.15);
  const spaceSunLight = new THREE.DirectionalLight('#fffbeb', 2.65);
  spaceSunLight.position.set(0, 45, -160);
  const spaceRimLight = new THREE.DirectionalLight('#c084fc', 1.25);
  spaceRimLight.position.set(-70, 24, 95);
  const spaceCyanFill = new THREE.DirectionalLight('#38bdf8', 0.85);
  spaceCyanFill.position.set(85, -18, 60);
  spaceScene.add(spaceHemi, spaceSunLight, spaceRimLight, spaceCyanFill);

  // ---- 1. Procedural GLSL Milky Way + Layered Volumetric Nebula Sky Dome (1 Draw Call!)
  const nebulaDome = new THREE.Mesh(
    new THREE.SphereGeometry(380, 28, 18),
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
          float a = 0.55;
          for (int i = 0; i < 4; i++) {
            v += a * noise(p);
            p *= 2.08;
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec3 d = normalize(vDir);
          // Tilted Galactic Milky Way Plane
          float plane = d.y * 0.88 + d.x * 0.36 - d.z * 0.18;
          float band = exp(-abs(plane) * 4.2);
          float n1 = fbm(d * 3.8 + vec3(uTime * 0.008, 0.0, -uTime * 0.006));
          float n2 = fbm(d * 7.2 - vec3(0.0, uTime * 0.01, uTime * 0.007));

          vec3 voidCol = vec3(0.012, 0.018, 0.055);
          vec3 violetCloud = vec3(0.24, 0.08, 0.44);
          vec3 cyanGas = vec3(0.04, 0.30, 0.48);
          vec3 magentaMist = vec3(0.42, 0.08, 0.32);
          vec3 warmCore = vec3(0.55, 0.32, 0.18);

          vec3 col = voidCol;
          col += violetCloud * smoothstep(0.32, 0.85, n1) * (0.28 + band * 0.72);
          col += cyanGas * smoothstep(0.42, 0.88, n2) * band * 0.75;
          col += magentaMist * smoothstep(0.55, 0.92, n1 * n2 * 1.9) * band * 0.85;
          // Bright warm glow toward solar forward horizon (-Z)
          float forwardGlow = pow(max(0.0, dot(d, normalize(vec3(0.0, 0.18, -1.0)))), 5.0);
          col += warmCore * forwardGlow * 0.55;
          // Subtle cosmic dust lane darkening
          col *= 1.0 - smoothstep(0.48, 0.75, n2) * exp(-abs(plane) * 14.0) * 0.38;

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    }),
  );
  spaceScene.add(nebulaDome);

  // ---- 2. 1,600 Multi-Color Twinkling Deep Stars (1 Points Draw Call!)
  const starCount = isMobileGpu ? 780 : 1600;
  const sPos = new Float32Array(starCount * 3);
  const sCol = new Float32Array(starCount * 3);
  const sSeed = new Float32Array(starCount);
  const sSize = new Float32Array(starCount);
  const rand = rng(9091);
  const starPalette = [
    new THREE.Color('#ffffff'),
    new THREE.Color('#bae6fd'),
    new THREE.Color('#fef08a'),
    new THREE.Color('#e9d5ff'),
    new THREE.Color('#f9a8d4'),
    new THREE.Color('#67e8f9'),
  ];
  for (let i = 0; i < starCount; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(2 * rand() - 1);
    const r = 175 + rand() * 175;
    sPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    sPos[i * 3 + 1] = r * Math.cos(phi);
    sPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    const c = starPalette[i % starPalette.length];
    sCol[i * 3] = c.r;
    sCol[i * 3 + 1] = c.g;
    sCol[i * 3 + 2] = c.b;
    sSeed[i] = rand() * 6.28;
    sSize[i] = 1.6 + Math.pow(rand(), 2.4) * 3.8;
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
        vTwinkle = 0.58 + 0.42 * sin(uTime * 2.8 + aSeed);
        gl_PointSize = aSize * (0.85 + vTwinkle * 0.45);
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
        float core = exp(-d * 7.5);
        float halo = smoothstep(0.5, 0.04, d) * 0.55;
        gl_FragColor = vec4(vColor, (core + halo) * vTwinkle);
      }
    `,
  });
  const spaceStars = new THREE.Points(starGeo, spaceStarMat);
  spaceScene.add(spaceStars);

  // ---- 3. Custom GLSL Blazing Plasma Sun + Soft Volumetric Radial Corona (Zero Hard Edges!)
  const sunGroup = new THREE.Group();
  sunGroup.position.set(0, 34, -205);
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
        float n = sin(vPos.x * 0.45 + uTime * 1.4) * cos(vPos.y * 0.45 - uTime) * sin(vPos.z * 0.45 + uTime * 0.8);
        float limb = clamp(dot(normalize(vNormal), normalize(vView)), 0.0, 1.0);
        vec3 hot = vec3(1.0, 0.99, 0.86);
        vec3 mid = vec3(1.0, 0.68, 0.16);
        vec3 edge = vec3(0.95, 0.28, 0.06);
        vec3 col = mix(edge, mix(mid, hot, pow(limb, 0.65) + n * 0.16), pow(limb, 0.35));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const sunCore = new THREE.Mesh(new THREE.SphereGeometry(14.5, 24, 18), sunCoreMat);

  // Soft billboarded radial glow corona with animated solar rays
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
        float rays = 0.84 + 0.16 * sin(ang * 10.0 + uTime * 0.9) * cos(ang * 6.0 - uTime * 0.6);
        float glow = exp(-d * 3.2) * 0.95 + pow(max(0.0, 1.0 - d), 3.2) * 0.45 * rays;
        vec3 col = mix(vec3(0.98, 0.36, 0.08), vec3(1.0, 0.94, 0.65), exp(-d * 2.5));
        gl_FragColor = vec4(col * glow, glow * (1.0 - smoothstep(0.78, 1.0, d)));
      }
    `,
  });
  const sunCorona = new THREE.Mesh(new THREE.PlaneGeometry(88, 88), coronaMat);
  sunGroup.add(sunCore, sunCorona);
  spaceScene.add(sunGroup);

  // ---- 4. 90 Orbiting Low-Poly Metallic Asteroids (1 InstancedMesh Draw Call!)
  const asteroidCount = isMobileGpu ? 52 : 90;
  const asteroidInst = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(1, 0),
    new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.25, roughness: 0.78, flatShading: true }),
    asteroidCount,
  );
  const aDummy = new THREE.Object3D();
  const aCol = new THREE.Color();
  const rockHexes = ['#64748b', '#475569', '#78716c', '#57534e', '#4f46e5'];
  for (let i = 0; i < asteroidCount; i++) {
    const ang = (i / asteroidCount) * Math.PI * 2 + rand() * 0.25;
    const rad = 74 + rand() * 46;
    const ay = (rand() - 0.5) * 32;
    const sc = 0.65 + rand() * 1.95;
    aDummy.position.set(Math.cos(ang) * rad, ay, Math.sin(ang) * rad);
    aDummy.rotation.set(rand() * 3, rand() * 3, rand() * 3);
    aDummy.scale.set(sc * (0.8 + rand() * 0.5), sc * (0.7 + rand() * 0.4), sc);
    aDummy.updateMatrix();
    asteroidInst.setMatrixAt(i, aDummy.matrix);
    asteroidInst.setColorAt(i, aCol.set(rockHexes[i % rockHexes.length]));
  }
  asteroidInst.instanceMatrix.needsUpdate = true;
  if (asteroidInst.instanceColor) asteroidInst.instanceColor.needsUpdate = true;
  spaceScene.add(asteroidInst);

  // ---- 5. 120 3D Hyperspace Speed-Dust & Warp Streaks (1 InstancedMesh Draw Call!)
  const warpCount = isMobileGpu ? 64 : 120;
  const warpInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.08, 0.08, 1.0),
    new THREE.MeshBasicMaterial({ color: '#bae6fd', transparent: true, opacity: 0.68, blending: THREE.AdditiveBlending, depthWrite: false }),
    warpCount,
  );
  warpInst.frustumCulled = false;
  const warpData = [];
  const wDummy = new THREE.Object3D();
  const wCol = new THREE.Color();
  const warpColors = ['#ffffff', '#38bdf8', '#c084fc', '#67e8f9', '#f472b6'];
  for (let i = 0; i < warpCount; i++) {
    const wx = (rand() - 0.5) * 76;
    const wy = (rand() - 0.5) * 34;
    const wz = (rand() - 0.5) * 76;
    warpData.push({ x: wx, y: wy, z: wz, scale: 0.6 + rand() * 1.1 });
    warpInst.setColorAt(i, wCol.set(warpColors[i % warpColors.length]));
  }
  if (warpInst.instanceColor) warpInst.instanceColor.needsUpdate = true;
  spaceScene.add(warpInst);

  // ---- 6. 6 Glowing RGB Space Boost Rings Guiding Flight Paths Between Planets!
  const boostRings = [];
  const boostRingMat = new THREE.MeshBasicMaterial({ color: '#22d3ee', toneMapped: false });
  registerRgb(boostRingMat, 0.16, 0.25, 0.96, 0.6);
  const ringCoords = [
    { x: 18, y: 5, z: -13, ry: -0.58 }, // Spawn -> Saturn
    { x: -19, y: 4.5, z: -15, ry: 0.58 }, // Spawn -> Mars
    { x: 0, y: 5.5, z: -34, ry: 0.14 }, // Grand Star-Gate facing player toward Sun
    { x: 38, y: 4.5, z: -4, ry: 0.12 }, // Saturn -> Station
    { x: -38, y: 4.5, z: -6, ry: -0.12 }, // Mars -> Nebula
    { x: 0, y: 2.8, z: 38, ry: 0 }, // Earth Orbital Return Gate (clear of spawn camera!)
  ];
  const ringTorusGeo = new THREE.TorusGeometry(4.6, 0.14, 8, 32);
  const ringInnerGeo = new THREE.TorusGeometry(3.95, 0.055, 6, 28);
  const ringInnerMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, toneMapped: false });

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

  // ---- 7. 5 Explorable 3D Space Planets & Stations (All Clickable for Autopilot!)
  const spaceLandmarks = [];
  const spaceClickables = [];
  const spaceAnims = [];
  const labelGeo = new THREE.PlaneGeometry(11.4, 2.35);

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
    return mesh;
  }

  function registerSpaceClickable(meshes, landmark) {
    meshes.forEach((m) => {
      m.userData.spaceLandmark = landmark;
      m.userData.hoverTitle = `${landmark.icon} Klik Auto-Terbang ke ${landmark.name.id}`;
      spaceClickables.push(m);
    });
  }

  // 1. 🌍 Planet Bumi (Pulau 3D Irham — Fly here to land back on the island!)
  {
    const g = new THREE.Group();
    g.position.set(0, 1, 52);
    const globe = new THREE.Mesh(
      new THREE.SphereGeometry(10.5, 28, 20),
      new THREE.MeshStandardMaterial({ map: createEarthTexture(), roughness: 0.55, metalness: 0.08 }),
    );
    const atmo = new THREE.Mesh(new THREE.SphereGeometry(11.35, 24, 16), createFresnelAtmoMaterial('#38bdf8', 1.45, 2.4));
    const dockRing = new THREE.Mesh(
      new THREE.TorusGeometry(13.6, 0.24, 8, 42),
      new THREE.MeshBasicMaterial({ color: '#34d399', toneMapped: false }),
    );
    dockRing.rotation.x = Math.PI / 2;
    g.add(globe, atmo, dockRing);
    const lbl = addSpaceLabel(g, 13.8, '🌍 BUMI · PULAU 3D IRHAM', '#0369a1', '#ecfeff');
    spaceScene.add(g);
    spaceAnims.push({ kind: 'spinY', mesh: globe, speed: 0.16 });
    const lm = {
      id: 'earth',
      icon: '🌍',
      x: 0,
      y: 3.5,
      z: 52,
      r: 13.8,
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

  // 2. 🪐 Saturnus Tech Stack
  {
    const g = new THREE.Group();
    g.position.set(36, 4.5, -34);
    const globe = new THREE.Mesh(
      new THREE.SphereGeometry(8.6, 26, 18),
      new THREE.MeshStandardMaterial({ map: createSaturnTexture(), roughness: 0.5, metalness: 0.1 }),
    );
    const atmo = new THREE.Mesh(new THREE.SphereGeometry(9.25, 22, 14), createFresnelAtmoMaterial('#f59e0b', 1.2, 2.7));
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(11.2, 18.8, 48),
      new THREE.MeshBasicMaterial({ map: createSaturnRingTexture(), transparent: true, side: THREE.DoubleSide, depthWrite: false }),
    );
    ring.rotation.set(Math.PI / 2 - 0.34, 0.22, 0);
    g.add(globe, atmo, ring);
    const lbl = addSpaceLabel(g, 12.2, '🪐 SATURNUS TECH STACK', '#7c3aed', '#fef08a');
    spaceScene.add(g);
    spaceAnims.push({ kind: 'spinY', mesh: globe, speed: 0.22 });
    const lm = {
      id: 'saturn',
      icon: '🪐',
      x: 36,
      y: 4.5,
      z: -34,
      r: 15.0,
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

  // 3. 🔴 Mars 24 Repositori
  {
    const g = new THREE.Group();
    g.position.set(-38, 4.0, -38);
    const globe = new THREE.Mesh(
      new THREE.SphereGeometry(7.4, 24, 16),
      new THREE.MeshStandardMaterial({ map: createMarsTexture(), roughness: 0.72, metalness: 0.05 }),
    );
    const atmo = new THREE.Mesh(new THREE.SphereGeometry(8.0, 20, 14), createFresnelAtmoMaterial('#f97316', 1.25, 2.6));
    const moonOrbit = new THREE.Group();
    const moon = new THREE.Mesh(
      new THREE.DodecahedronGeometry(1.25, 0),
      new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.8, flatShading: true }),
    );
    moon.position.set(10.8, 1.5, 0);
    moonOrbit.add(moon);
    g.add(globe, atmo, moonOrbit);
    const lbl = addSpaceLabel(g, 10.6, '🔴 MARS · 24 REPO GITHUB', '#b91c1c', '#fef2f2');
    spaceScene.add(g);
    spaceAnims.push({ kind: 'spinY', mesh: globe, speed: 0.25 });
    spaceAnims.push({ kind: 'spinY', mesh: moonOrbit, speed: 0.62 });
    const lm = {
      id: 'mars',
      icon: '🔴',
      x: -38,
      y: 4.0,
      z: -38,
      r: 12.2,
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

  // 4. 🛰 Stasiun Orbit IRHAM-11 (Upgraded Ringed Orbital Station with Textured Solar Arrays!)
  {
    const g = new THREE.Group();
    g.position.set(46, 4.5, 20);
    const stationSpin = new THREE.Group();
    const metalMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.55, roughness: 0.28 });
    const panelMat = new THREE.MeshStandardMaterial({ map: createSolarPanelTexture(), metalness: 0.6, roughness: 0.2 });
    const coreCyl = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 9.2, 14), metalMat);
    coreCyl.rotation.z = Math.PI / 2;
    const habRing = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.55, 10, 28), metalMat);
    habRing.rotation.x = Math.PI / 2;
    const hub = new THREE.Mesh(new THREE.SphereGeometry(2.2, 16, 12), metalMat);
    const cupola = new THREE.Mesh(new THREE.SphereGeometry(1.25, 12, 10), new THREE.MeshBasicMaterial({ color: '#38bdf8', toneMapped: false }));
    cupola.position.y = 1.65;
    const dockRing = new THREE.Mesh(
      new THREE.TorusGeometry(5.6, 0.14, 8, 32),
      new THREE.MeshBasicMaterial({ color: '#38bdf8', toneMapped: false }),
    );
    dockRing.rotation.x = Math.PI / 2;
    const panelGeo = new THREE.BoxGeometry(3.2, 0.12, 9.6);
    for (const sx of [-4.4, 4.4]) {
      const wing = new THREE.Mesh(panelGeo, panelMat);
      wing.position.set(sx, 0, 0);
      stationSpin.add(wing);
    }
    stationSpin.add(coreCyl, habRing, hub, cupola, dockRing);
    g.add(stationSpin);
    const lbl = addSpaceLabel(g, 7.6, '🛰 STASIUN ORBIT IRHAM-11', '#1e40af', '#bae6fd');
    spaceScene.add(g);
    spaceAnims.push({ kind: 'spinY', mesh: stationSpin, speed: 0.32 });
    const lm = {
      id: 'station',
      icon: '🛰',
      x: 46,
      y: 4.5,
      z: 20,
      r: 11.0,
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
    registerSpaceClickable([hub, habRing, lbl], lm);
  }

  // 5. 🔮 Nebula Kristal SNBT 3D
  {
    const g = new THREE.Group();
    g.position.set(-46, 4.5, 18);
    const portalOuter = new THREE.Mesh(
      new THREE.TorusGeometry(6.6, 0.3, 10, 36),
      new THREE.MeshBasicMaterial({ color: '#22d3ee', toneMapped: false }),
    );
    const portalInner = new THREE.Mesh(
      new THREE.TorusGeometry(4.7, 0.18, 8, 30),
      new THREE.MeshBasicMaterial({ color: '#a855f7', toneMapped: false }),
    );
    const aura = new THREE.Mesh(new THREE.SphereGeometry(7.6, 18, 12), createFresnelAtmoMaterial('#22d3ee', 1.1, 2.2));
    const orbitGrp = new THREE.Group();
    const cGeo = new THREE.OctahedronGeometry(0.95, 0);
    const cols = ['#22d3ee', '#3b82f6', '#10b981', '#fbbf24', '#a855f7', '#f97316', '#f472b6'];
    cols.forEach((hex, idx) => {
      const a = (idx / 7) * Math.PI * 2;
      const c = new THREE.Mesh(cGeo, new THREE.MeshBasicMaterial({ color: hex, toneMapped: false }));
      c.scale.set(1, 1.85, 1);
      c.position.set(Math.cos(a) * 6.8, Math.sin(a * 2) * 1.4, Math.sin(a) * 6.8);
      orbitGrp.add(c);
    });
    const centerC = new THREE.Mesh(cGeo, new THREE.MeshBasicMaterial({ color: '#67e8f9', toneMapped: false }));
    centerC.scale.set(2.3, 3.8, 2.3);
    g.add(portalOuter, portalInner, aura, orbitGrp, centerC);
    const lbl = addSpaceLabel(g, 10.6, '🔮 NEBULA RUANG SNBT 3D', '#0e7490', '#ecfeff');
    spaceScene.add(g);
    spaceAnims.push({ kind: 'spinY', mesh: portalOuter, speed: 0.42 });
    spaceAnims.push({ kind: 'spinZ', mesh: portalInner, speed: -0.58 });
    spaceAnims.push({ kind: 'spinY', mesh: orbitGrp, speed: 0.46 });
    const lm = {
      id: 'nebula-snbt',
      icon: '🔮',
      x: -46,
      y: 4.5,
      z: 18,
      r: 12.0,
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

  // ---- 8. Drivable Player Cyber Starfighter Spaceship!
  const spaceShip = buildCyberSpaceship({ registerRgb });
  spaceShip.root.scale.setScalar(0.95);
  spaceScene.add(spaceShip.root);

  // Subtle holographic autopilot target beacon ring
  const autoBeacon = new THREE.Group();
  const abRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.6, 0.14, 8, 24),
    new THREE.MeshBasicMaterial({ color: '#22d3ee', toneMapped: false }),
  );
  abRing.rotation.x = Math.PI / 2;
  autoBeacon.add(abRing);
  autoBeacon.visible = false;
  spaceScene.add(autoBeacon);

  // ---- 9. Lightweight Space Ion Trail Particle Pool (56 spheres = 1 InstancedMesh Draw Call!)
  const MAX_ION = 56;
  const ionInst = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.24, 0),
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
    ions.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.58, sc: 0.6 });
  }
  ionInst.instanceMatrix.needsUpdate = true;
  if (ionInst.instanceColor) ionInst.instanceColor.needsUpdate = true;
  let ionCursor = 0;

  function spawnIon(x, y, z, vx, vy, vz, hex = '#38bdf8', sc = 0.65) {
    const idx = ionCursor;
    ionCursor = (ionCursor + 1) % MAX_ION;
    const p = ions[idx];
    p.x = x;
    p.y = y;
    p.z = z;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.life = 0.55;
    p.maxLife = 0.55;
    p.sc = sc;
    ionInst.setColorAt(idx, ionCol.set(hex));
    if (ionInst.instanceColor) ionInst.instanceColor.needsUpdate = true;
  }

  function stepSpaceVisuals(dt, now, camera, camPos, shipPos, shipHeading, boosting, speed) {
    nebulaDome.material.uniforms.uTime.value = now;
    spaceStarMat.uniforms.uTime.value = now;
    sunCoreMat.uniforms.uTime.value = now;
    coronaMat.uniforms.uTime.value = now;
    sunCorona.lookAt(camera.position);

    nebulaDome.position.copy(camPos);
    spaceStars.position.copy(camPos);
    asteroidInst.rotation.y = now * 0.028;

    // Update Starfighter plasma afterburners smoothly
    spaceShip.enginePlasmaMat.uniforms.uTime.value = now;
    spaceShip.enginePlasmaMat.uniforms.uBoost.value = boosting ? 1.0 : 0.0;
    const spdNorm = Math.min(1, Math.abs(speed) / 38);
    const flameZ = boosting ? 1.85 + Math.sin(now * 44) * 0.25 : 0.55 + spdNorm * 0.72 + Math.sin(now * 28) * 0.08;
    const flameXY = boosting ? 1.28 : 0.85 + spdNorm * 0.18;
    for (let i = 0; i < spaceShip.thrusterFlames.length; i++) {
      spaceShip.thrusterFlames[i].scale.set(flameXY, flameXY, flameZ);
    }

    // Animate 3D Hyperspace Warp Streaks wrapping cleanly around the starfighter!
    const dirX = -Math.sin(shipHeading);
    const dirZ = -Math.cos(shipHeading);
    const streakLen = boosting ? 4.8 : 0.45 + spdNorm * 1.9;
    const streakFlow = (boosting ? 56 : 8 + Math.abs(speed) * 0.95) * dt;
    warpInst.material.opacity = boosting ? 0.9 : 0.34 + spdNorm * 0.36;
    for (let i = 0; i < warpCount; i++) {
      const w = warpData[i];
      w.x -= dirX * streakFlow;
      w.z -= dirZ * streakFlow;
      // Wrap inside a 76m cubic volume centered around the starfighter
      if (w.x - shipPos.x > 38) w.x -= 76;
      else if (w.x - shipPos.x < -38) w.x += 76;
      if (w.z - shipPos.z > 38) w.z -= 76;
      else if (w.z - shipPos.z < -38) w.z += 76;
      if (w.y - shipPos.y > 17) w.y -= 34;
      else if (w.y - shipPos.y < -17) w.y += 34;

      wDummy.position.set(w.x, w.y, w.z);
      wDummy.rotation.set(0, shipHeading, 0);
      wDummy.scale.set(w.scale, w.scale, streakLen * w.scale);
      wDummy.updateMatrix();
      warpInst.setMatrixAt(i, wDummy.matrix);
    }
    warpInst.instanceMatrix.needsUpdate = true;

    // Pulse Boost Rings gently
    for (let i = 0; i < boostRings.length; i++) {
      const br = boostRings[i];
      br.cooldown = Math.max(0, br.cooldown - dt);
      const s = 1 + Math.sin(now * 3.2 + br.phase) * 0.05;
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
    stepSpaceVisuals,
  };
}
