// Heavy-Lift Island Orbital Rocket Launch Complex (x=40.5, z=-36.0)
// Split from spaceWorld.js so Outer Space Realm lazy-loads on rocket launch / ?space=1 for fast initial page boot!

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { canvasTex } from './kit.js';

function createRocketHullTexture() {
  return canvasTex(512, 512, (ctx, w, h) => {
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

    ctx.save();
    ctx.translate(cx, cy);
    for (let i = 0; i < 36; i++) {
      ctx.rotate((Math.PI * 2) / 36);
      ctx.fillStyle = i % 2 === 0 ? '#f59e0b' : '#0f172a';
      ctx.fillRect(195, -14, 42, 28);
    }
    ctx.restore();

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
  coreBody.rotation.y = Math.PI * 0.5;
  coreBody.castShadow = true;
  ship.add(coreBody);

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

  for (let w = 0; w < 3; w++) {
    const wy = 6.55 - w * 0.44;
    const wz = w === 0 ? 0.84 : 0.94;
    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.038, 8, 14), darkCarbonMat);
    frame.position.set(0, wy, wz);
    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.14, 12), glassMat);
    glass.position.set(0, wy, wz + 0.025);
    ship.add(frame, glass);
  }

  for (let n = 0; n < 3; n++) {
    const na = (n / 3) * Math.PI * 2;
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.34, 0.56, 12, 1, true), steelNozzleMat);
    bell.position.set(Math.cos(na) * 0.36, 0.24, Math.sin(na) * 0.36);
    ship.add(bell);
  }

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
    const noseStripe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.39, 0.43, 0.38, 16),
      side < 0 ? redAccentMat : cobaltMat,
    );
    noseStripe.position.set(side * 1.48, 4.42, 0);
    const srbBell = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.36, 0.52, 12), darkCarbonMat);
    srbBell.position.set(side * 1.48, 0.18, 0);
    const strutHi = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.18), steelNozzleMat);
    strutHi.position.set(side * 1.12, 3.85, 0);
    const strutLo = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.18), steelNozzleMat);
    strutLo.position.set(side * 1.12, 1.25, 0);
    ship.add(srb, noseStripe, srbBell, strutHi, strutLo);
  }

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

  for (let i = 0; i < 4; i++) {
    const la = (i * Math.PI) / 2 + Math.PI / 4;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.11, 5.4, 6), steelDarkMat);
    mast.position.set(Math.cos(la) * 4.9, 2.7, Math.sin(la) * 4.9);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), blastRingMat);
    tip.position.set(Math.cos(la) * 4.9, 5.45, Math.sin(la) * 4.9);
    padGroup.add(mast, tip);
  }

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
      map: createSignPlankTexture('🚀 STARSHIP · TATA SURYA 3D', '#0f172a', '#38bdf8'),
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
    label: { id: '🚀 Luncurkan Pesawat ke Tata Surya 3D!', en: '🚀 Launch Spaceship to 3D Solar System!' },
    sublabel: {
      id: 'Terbangkan MK-XII Valkyrie melintasi planet-planet mengorbit Matahari',
      en: 'Pilot MK-XII Valkyrie across planets orbiting the Sun',
    },
  });

  const hitMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(1.9, 2.0, 9.2, 8),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.set(0, 4.6, 0);
  rocketObj.root.add(hitMesh);
  [hitMesh, signPlane].forEach((m) => {
    m.userData.pad = pad;
    m.userData.hoverTitle = '🚀 Klik untuk Meluncur ke Tata Surya 3D!';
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
