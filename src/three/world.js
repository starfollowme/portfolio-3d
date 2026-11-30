// 3D Developer Studio & Desk Setup in Bandung (theme/dev-studio)
// Built to real architectural & industrial-design dimensions in metres (1 unit = 1 m):
// - Oak plank floor, woven rug, acoustic walnut slat wall with warm LED backlight,
//   panoramic window overlooking layered Bandung hills & pines
// - Motorized walnut standing desk (1.88m x 0.88m, y = 0.75m)
// - 34" Curved Ultrawide Monitor (Next.js/TS), 27" Portrait IDE Monitor (Web Foundations),
//   Open Aluminum Ultrabook (Flagship Absen + Market), 75% Custom Mechanical Keyboard + Mouse,
//   MagSafe Smartphone Dock + Tablet (Flutter + Kotlin), 4U Glass-Door Home-Lab Server Rack + Bookshelf,
//   Articulated Warm Desk Lamp, Ceramic Coffee Mug with rising steam, Ergonomic Studio Chair, & Wall Frames!
import * as THREE from 'three';
import { U } from './env.js';
import { Kit, canvasTex, lathe, makeDeviceScreenTex, place, rng } from './kit.js';

const DESK_Y = 0.75;
const DESK_W = 1.92;
const DESK_D = 0.88;

export function buildWorld() {
  const group = new THREE.Group();
  const rand = rng(20261201);
  const animated = [];
  const clickables = [];

  // =========================================================================
  // 1. PROCEDURAL STUDIO MATERIALS (Walnut, Oak Floor, Felt, Brushed Aluminum)
  // =========================================================================
  const walnutTex = canvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#4a2e1d';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      const n = Math.floor((rand() - 0.5) * 22);
      ctx.fillStyle = `rgb(${74 + n}, ${46 + Math.floor(n * 0.65)}, ${29 + Math.floor(n * 0.45)})`;
      ctx.fillRect(0, y, w, 2);
    }
    ctx.fillStyle = 'rgba(28, 15, 8, 0.16)';
    for (let i = 0; i < 45; i++) {
      ctx.fillRect(rand() * w, rand() * h, 60 + rand() * 160, 1.5);
    }
  }, { repeat: [2, 1] });

  const oakFloorTex = canvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#6e4f37';
    ctx.fillRect(0, 0, w, h);
    const planks = 8;
    const ph = h / planks;
    for (let r = 0; r < planks; r++) {
      const shade = Math.floor((rand() - 0.5) * 24);
      ctx.fillStyle = `rgb(${108 + shade}, ${78 + Math.floor(shade * 0.7)}, ${54 + Math.floor(shade * 0.5)})`;
      ctx.fillRect(0, r * ph, w, ph - 2);
      ctx.fillStyle = 'rgba(30,18,10,0.35)';
      ctx.fillRect(0, (r + 1) * ph - 2, w, 2);
      const jointX = ((r * 173) % (w - 80)) + 40;
      ctx.fillRect(jointX, r * ph, 2, ph);
    }
  }, { repeat: [5, 5] });

  const rugTex = canvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#1e2433';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 5500; i++) {
      const v = 26 + Math.floor(rand() * 20);
      ctx.fillStyle = `rgb(${v},${v + 4},${v + 12})`;
      ctx.fillRect(rand() * w, rand() * h, 2, 2);
    }
    ctx.strokeStyle = 'rgba(122, 162, 247, 0.22)';
    ctx.lineWidth = 8;
    ctx.strokeRect(12, 12, w - 24, h - 24);
  });

  const walnutMat = new THREE.MeshStandardMaterial({ map: walnutTex, roughness: 0.42, metalness: 0.05 });
  const floorMat = new THREE.MeshStandardMaterial({ map: oakFloorTex, roughness: 0.58, metalness: 0.04 });
  const rugMat = new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.92, metalness: 0.0 });
  const wallMat = new THREE.MeshStandardMaterial({ color: '#1b202c', roughness: 0.85, metalness: 0.02 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#111520', roughness: 0.5, metalness: 0.35 });
  const matteBlack = new THREE.MeshStandardMaterial({ color: '#14171f', roughness: 0.45, metalness: 0.62 });
  const darkFelt = new THREE.MeshStandardMaterial({ color: '#1b202b', roughness: 0.94, metalness: 0.0 });
  const aluminum = new THREE.MeshStandardMaterial({ color: '#b8c2d1', roughness: 0.26, metalness: 0.86 });
  const spaceGray = new THREE.MeshStandardMaterial({ color: '#475163', roughness: 0.28, metalness: 0.82 });
  const ceramicWhite = new THREE.MeshStandardMaterial({ color: '#f1ede6', roughness: 0.22, metalness: 0.04 });
  const plantLeafMat = new THREE.MeshStandardMaterial({ color: '#2f6f4e', roughness: 0.68, metalness: 0.02 });
  const smokedGlass = new THREE.MeshPhysicalMaterial({
    color: '#0d1526',
    roughness: 0.1,
    metalness: 0.1,
    transparent: true,
    opacity: 0.48,
  });

  const warmLedMat = new THREE.MeshStandardMaterial({ color: '#fff2de', emissive: '#ffaa55', emissiveIntensity: 1.8, roughness: 0.2 });
  const cyanLedMat = new THREE.MeshStandardMaterial({ color: '#e0f2fe', emissive: '#38bdf8', emissiveIntensity: 2.0, roughness: 0.2 });
  const purpleLedMat = new THREE.MeshStandardMaterial({ color: '#ede9fe', emissive: '#a78bfa', emissiveIntensity: 1.9, roughness: 0.2 });
  const emeraldLedMat = new THREE.MeshStandardMaterial({ color: '#d1fae5', emissive: '#10b981', emissiveIntensity: 2.0, roughness: 0.2 });

  const makeScreenMat = (tex) =>
    new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.86,
      roughness: 0.18,
      metalness: 0.05,
    });

  // =========================================================================
  // 2. STUDIO ARCHITECTURE + PANORAMIC BANDUNG WINDOW + ACOUSTIC SLATS
  // =========================================================================
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(7.0, 6.5), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  const rug = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.014, 2.25), rugMat);
  rug.position.set(0, 0.007, 0.35);
  rug.receiveShadow = true;
  group.add(rug);

  // Back wall (z = -1.08)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(7.0, 3.6, 0.14), wallMat);
  backWall.position.set(0, 1.8, -1.08);
  backWall.receiveShadow = true;
  group.add(backWall);

  // Baseboard skirting
  const baseboard = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.11, 0.03), trimMat);
  baseboard.position.set(0, 0.055, -1.0);
  group.add(baseboard);

  // Left wall with large Panoramic Window Opening (x = -2.15)
  // Window opening: z from -0.82 to +1.05, y from 0.62 to 2.55
  const leftWallBot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.62, 6.5), wallMat);
  leftWallBot.position.set(-2.15, 0.31, 0.8);
  leftWallBot.receiveShadow = true;
  leftWallBot.castShadow = true;
  group.add(leftWallBot);

  const leftWallTop = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.05, 6.5), wallMat);
  leftWallTop.position.set(-2.15, 3.075, 0.8);
  leftWallTop.castShadow = true;
  group.add(leftWallTop);

  const leftWallBack = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.93, 0.42), wallMat);
  leftWallBack.position.set(-2.15, 1.585, -0.98);
  leftWallBack.castShadow = true;
  group.add(leftWallBack);

  const leftWallFront = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.93, 3.1), wallMat);
  leftWallFront.position.set(-2.15, 1.585, 2.55);
  leftWallFront.castShadow = true;
  group.add(leftWallFront);

  // Black aluminum window frame + mullions (casts authentic window-pane shadows onto desk!)
  const winFrameParts = [
    [0.18, 0.05, 1.96, -2.15, 0.62, 0.12],
    [0.18, 0.05, 1.96, -2.15, 2.55, 0.12],
    [0.18, 1.98, 0.05, -2.15, 1.585, -0.82],
    [0.18, 1.98, 0.05, -2.15, 1.585, 1.02],
    [0.08, 1.98, 0.04, -2.15, 1.585, 0.1], // center vertical mullion
    [0.08, 0.04, 1.9, -2.15, 1.58, 0.1],   // horizontal transom bar
  ];
  winFrameParts.forEach(([sx, sy, sz, px, py, pz]) => {
    const f = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), matteBlack);
    f.position.set(px, py, pz);
    f.castShadow = true;
    group.add(f);
  });

  // Walnut window sill
  const sill = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.035, 1.96), walnutMat);
  sill.position.set(-2.1, 0.63, 0.1);
  sill.receiveShadow = true;
  group.add(sill);

  // Layered Bandung Mountains & Pine Silhouette outside the left window (-X)
  const hillMat1 = new THREE.MeshStandardMaterial({ color: '#243b4a', roughness: 0.95 });
  const hillMat2 = new THREE.MeshStandardMaterial({ color: '#162736', roughness: 0.95 });
  for (let i = 0; i < 7; i++) {
    const hill = new THREE.Mesh(new THREE.ConeGeometry(8 + rand() * 6, 7 + rand() * 5, 7), i % 2 === 0 ? hillMat1 : hillMat2);
    hill.position.set(-26 - (i % 3) * 8, 1.2, -16 + i * 6.2);
    hill.scale.set(1, 1, 1.8);
    group.add(hill);
  }

  // Instanced Kit: Acoustic Walnut Wall Slats + Custom Mechanical Keyboard Keycaps + Exterior Pines
  const kit = new Kit();
  kit.def('slat', new THREE.BoxGeometry(0.036, 2.45, 0.032), walnutMat, { cast: true, receive: true });
  kit.def('keyBase', new THREE.BoxGeometry(0.017, 0.011, 0.017), matteBlack, { cast: false });
  kit.def('keyLight', new THREE.BoxGeometry(0.017, 0.011, 0.017), ceramicWhite, { cast: false });
  kit.def('keyAccent', new THREE.BoxGeometry(0.017, 0.011, 0.017), cyanLedMat, { cast: false });

  // Acoustic walnut slat feature panel behind the desk (x = -1.05 .. +1.05)
  const slatBacking = new THREE.Mesh(new THREE.BoxGeometry(2.22, 2.5, 0.02), trimMat);
  slatBacking.position.set(0, 1.48, -1.0);
  group.add(slatBacking);
  for (let sx = -1.06; sx <= 1.061; sx += 0.062) {
    kit.add('slat', place(sx, 1.48, -0.98));
  }

  // Warm + Cyan LED bias light strips framing the acoustic slat panel
  const topLed = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.022, 0.025), warmLedMat);
  topLed.position.set(0, 2.73, -0.975);
  group.add(topLed);
  const deskBackLed = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.018, 0.02), cyanLedMat);
  deskBackLed.position.set(0, DESK_Y - 0.01, -0.62);
  group.add(deskBackLed);

  // Framed Wall Posters on Back Wall (Left of slats: @starfollowme, Right: Bandung Dev)
  function addWallPoster(x, y, title, sub, accent) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.68, 0.03), matteBlack);
    frame.position.set(x, y, -0.99);
    frame.castShadow = true;
    group.add(frame);

    const pTex = canvasTex(384, 512, (ctx, w, h) => {
      ctx.fillStyle = '#0c1222';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 4;
      ctx.strokeRect(22, 22, w - 44, h - 44);
      // Minimalist geometric art circles
      ctx.fillStyle = accent + '33';
      ctx.beginPath(); ctx.arc(w / 2, 185, 86, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(w / 2, 185, 58, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.font = '800 30px ui-sans-serif, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(title, w / 2, 345);
      ctx.fillStyle = accent;
      ctx.font = '600 17px ui-monospace, monospace';
      ctx.fillText(sub, w / 2, 382);
    });
    const art = new THREE.Mesh(
      new THREE.PlaneGeometry(0.46, 0.62),
      new THREE.MeshStandardMaterial({ map: pTex, roughness: 0.4 }),
    );
    art.position.z = 0.017;
    frame.add(art);
  }
  addWallPoster(-1.52, 1.78, 'STARFOLLOWME', '22 REPOS · 2024–2026', '#38bdf8');

  // =========================================================================
  // 3. MOTORIZED WALNUT STANDING DESK + FELT MAT + KEYBOARD & MOUSE
  // =========================================================================
  const tabletop = new THREE.Mesh(new THREE.BoxGeometry(DESK_W, 0.038, DESK_D), walnutMat);
  tabletop.position.set(0, DESK_Y - 0.019, -0.18);
  tabletop.castShadow = true;
  tabletop.receiveShadow = true;
  group.add(tabletop);

  // Motorized T-Legs
  for (const side of [-1, 1]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.07, DESK_Y - 0.04, 0.07), matteBlack);
    col.position.set(side * 0.78, (DESK_Y - 0.04) * 0.5, -0.18);
    col.castShadow = true;
    group.add(col);

    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.03, 0.68), matteBlack);
    foot.position.set(side * 0.78, 0.015, -0.18);
    foot.castShadow = true;
    group.add(foot);
  }

  // Oversized dark felt desk mat
  const deskMat = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.005, 0.42), darkFelt);
  deskMat.position.set(0, DESK_Y + 0.0025, -0.04);
  deskMat.receiveShadow = true;
  group.add(deskMat);

  // Custom 75% Mechanical Keyboard (anodized aluminum case + instanced keycaps!)
  const kbX = -0.04;
  const kbZ = 0.05;
  const kbCase = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.02, 0.135), spaceGray);
  kbCase.position.set(kbX, DESK_Y + 0.014, kbZ);
  kbCase.rotation.x = 0.06;
  kbCase.castShadow = true;
  group.add(kbCase);

  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 14; col++) {
      // Spacebar skip middle keys on bottom row
      if (row === 4 && col >= 4 && col <= 8) {
        if (col === 6) {
          const sb = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.012, 0.017), cyanLedMat);
          sb.position.set(kbX + (col - 6.5) * 0.021, DESK_Y + 0.026, kbZ + (row - 2) * 0.021);
          group.add(sb);
        }
        continue;
      }
      const isAccent = (row === 0 && col === 0) || (row === 2 && col === 13);
      const isAlpha = row >= 1 && row <= 3 && col >= 1 && col <= 11;
      const part = isAccent ? 'keyAccent' : isAlpha ? 'keyLight' : 'keyBase';
      kit.add(part, place(kbX + (col - 6.5) * 0.021, DESK_Y + 0.026, kbZ + (row - 2) * 0.021));
    }
  }

  // Ergonomic Wireless Mouse
  const mouse = new THREE.Mesh(new THREE.SphereGeometry(0.034, 16, 12), matteBlack);
  mouse.scale.set(0.88, 0.52, 1.45);
  mouse.position.set(0.24, DESK_Y + 0.016, 0.05);
  mouse.castShadow = true;
  group.add(mouse);

  // =========================================================================
  // 4. HERO DEVICES (EACH LINKED TO A CHAPTER & CLICKABLE FOR DOCS!)
  // =========================================================================

  // ---- [CH 03] CENTER: 34" Curved Ultrawide Monitor (Next.js & TypeScript Sprint)
  {
    const armPost = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.44, 14), matteBlack);
    armPost.position.set(0, DESK_Y + 0.22, -0.52);
    armPost.castShadow = true;
    group.add(armPost);

    const uwTex = makeDeviceScreenTex({
      kind: 'ultrawide',
      title: 'Next.js & TS Sprint',
      sub: 'Chapter 03 · 7 Repos',
      accent: '#38bdf8',
      accent2: '#818cf8',
      items: [
        { name: 'project-akhir', tag: 'Capstone ★1' },
        { name: 'tugas8-nextjs', tag: 'Dynamic App' },
        { name: 'nextjs-tugas6', tag: 'Typed UI' },
        { name: 'tugas1 → tugas5', tag: 'App Router' },
      ],
    });

    // Subtle curved monitor arc (radius 1.45m, arc 0.58 rad => ~0.84m wide x 0.37m tall)
    const R = 1.45;
    const theta = 0.58;
    const screenGeo = new THREE.CylinderGeometry(R, R, 0.37, 32, 1, true, Math.PI - theta / 2, theta);
    screenGeo.scale(-1, 1, 1); // flip normals inward toward the viewer (+Z)
    const uwScreen = new THREE.Mesh(screenGeo, makeScreenMat(uwTex));
    uwScreen.position.set(0, DESK_Y + 0.38, -0.34 + R);
    uwScreen.userData.repoName = 'project-akhir';
    clickables.push(uwScreen);
    group.add(uwScreen);

    // Curved back shell behind ultrawide
    const shellGeo = new THREE.CylinderGeometry(R + 0.016, R + 0.016, 0.39, 32, 1, true, Math.PI - theta / 2 - 0.01, theta + 0.02);
    const uwShell = new THREE.Mesh(shellGeo, spaceGray);
    uwShell.position.copy(uwScreen.position);
    uwShell.castShadow = true;
    group.add(uwShell);

    // Monitor Lightbar (ScreenBar) on top edge
    const lightBar = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.44, 12), matteBlack);
    lightBar.rotation.z = Math.PI / 2;
    lightBar.position.set(0, DESK_Y + 0.58, -0.32);
    group.add(lightBar);
    const lightBarGlow = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.008, 0.014), warmLedMat);
    lightBarGlow.position.set(0, DESK_Y + 0.572, -0.31);
    group.add(lightBarGlow);
  }

  // ---- [CH 01] LEFT: 27" Vertical Portrait Monitor + Coffee Mug & Sketchbook (Web Foundations)
  {
    const pGroup = new THREE.Group();
    pGroup.position.set(-0.66, DESK_Y + 0.36, -0.22);
    pGroup.rotation.y = 0.42;

    const pBody = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.58, 0.022), matteBlack);
    pBody.castShadow = true;
    pGroup.add(pBody);

    const pTex = makeDeviceScreenTex({
      kind: 'portrait',
      title: 'Foundations',
      sub: '2024–2025',
      accent: '#f59e0b',
      accent2: '#38bdf8',
      items: [
        { name: 'SMKCoding2024', tag: 'SCSS · Landing Page' },
        { name: 'cms_smkcoding', tag: 'Laravel · CMS' },
        { name: 'jadwal_puasa', tag: 'HTML5 · Countdown' },
        { name: 'profile-react', tag: 'React · First SPA' },
      ],
    });
    const pScr = new THREE.Mesh(new THREE.PlaneGeometry(0.315, 0.55), makeScreenMat(pTex));
    pScr.position.z = 0.013;
    pScr.userData.repoName = 'SMKCoding2024';
    clickables.push(pScr);
    pGroup.add(pScr);
    group.add(pGroup);

    // Ceramic Coffee Mug + Animated Steam Wisps
    const mugX = -0.44, mugZ = 0.12;
    const mugGeo = lathe([[0, 0], [0.042, 0], [0.045, 0.095], [0.039, 0.095], [0.037, 0.012], [0, 0.012]], 20);
    const mug = new THREE.Mesh(mugGeo, ceramicWhite);
    mug.position.set(mugX, DESK_Y, mugZ);
    mug.castShadow = true;
    group.add(mug);

    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.006, 8, 16, Math.PI), ceramicWhite);
    handle.rotation.z = -Math.PI / 2;
    handle.position.set(mugX - 0.042, DESK_Y + 0.05, mugZ);
    group.add(handle);

    const coffee = new THREE.Mesh(
      new THREE.CircleGeometry(0.038, 16),
      new THREE.MeshStandardMaterial({ color: '#2b180c', roughness: 0.15 }),
    );
    coffee.rotation.x = -Math.PI / 2;
    coffee.position.set(mugX, DESK_Y + 0.082, mugZ);
    group.add(coffee);

    // 3 subtle rising steam rings
    const steamWisps = [];
    const steamMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.18, depthWrite: false });
    for (let i = 0; i < 3; i++) {
      const s = new THREE.Mesh(new THREE.RingGeometry(0.008, 0.018, 12), steamMat);
      s.position.set(mugX, DESK_Y + 0.11 + i * 0.04, mugZ);
      group.add(s);
      steamWisps.push({ mesh: s, phase: i * 2.1 });
    }
    animated.push((t) => {
      steamWisps.forEach((w) => {
        const k = ((t * 0.45 + w.phase) % 1);
        w.mesh.position.y = DESK_Y + 0.1 + k * 0.14;
        w.mesh.position.x = mugX + Math.sin(t * 2 + w.phase) * 0.01;
        w.mesh.scale.setScalar(0.7 + k * 1.1);
      });
    });

    // Warm Articulated Architect Desk Lamp cleanly positioned on far-left edge of desk
    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.02, 20), matteBlack);
    lampBase.position.set(-0.86, DESK_Y + 0.01, -0.34);
    group.add(lampBase);
    const arm1 = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.36, 8), matteBlack);
    arm1.position.set(-0.87, DESK_Y + 0.19, -0.34);
    arm1.rotation.z = -0.12;
    group.add(arm1);
    const arm2 = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.28, 8), matteBlack);
    arm2.position.set(-0.82, DESK_Y + 0.41, -0.22);
    arm2.rotation.x = 0.65;
    arm2.rotation.z = -0.35;
    group.add(arm2);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.11, 18, 1, true), matteBlack);
    shade.position.set(-0.77, DESK_Y + 0.45, -0.1);
    shade.rotation.z = 0.35;
    shade.rotation.x = 0.25;
    group.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 12), warmLedMat);
    bulb.position.set(-0.76, DESK_Y + 0.43, -0.1);
    group.add(bulb);
  }

  // ---- [CH 04] RIGHT-FRONT ON DESK: MagSafe Smartphone Dock + Android Tablet (Flutter & Kotlin)
  {
    const dockX = 0.56, dockZ = -0.05;
    const standBase = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.072, 0.012, 20), aluminum);
    standBase.position.set(dockX, DESK_Y + 0.006, dockZ);
    standBase.castShadow = true;
    group.add(standBase);

    const standStem = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.15, 12), aluminum);
    standStem.position.set(dockX, DESK_Y + 0.08, dockZ - 0.01);
    standStem.rotation.x = -0.22;
    group.add(standStem);

    // Docked Flutter / Kotlin Smartphone
    const phoneGroup = new THREE.Group();
    phoneGroup.position.set(dockX, DESK_Y + 0.145, dockZ + 0.012);
    phoneGroup.rotation.set(-0.28, -0.38, 0);

    const phoneChassis = new THREE.Mesh(new THREE.BoxGeometry(0.086, 0.176, 0.01), aluminum);
    phoneChassis.castShadow = true;
    phoneGroup.add(phoneChassis);

    const mobTex = makeDeviceScreenTex({
      kind: 'mobile',
      title: 'Mobile Craft',
      sub: 'Flutter & Kotlin',
      accent: '#10b981',
      accent2: '#a78bfa',
      items: [
        { name: 'Pokedex-Flutter', tag: 'Dart · PokéAPI ★1' },
        { name: 'kotlin-lms', tag: 'Android Native' },
        { name: 'absen-flutter', tag: 'Cross-Platform' },
      ],
    });
    const phoneScr = new THREE.Mesh(new THREE.PlaneGeometry(0.078, 0.166), makeScreenMat(mobTex));
    phoneScr.position.z = 0.006;
    phoneScr.userData.repoName = 'Pokedex-Flutter';
    clickables.push(phoneScr);
    phoneGroup.add(phoneScr);
    group.add(phoneGroup);

    // Angled Android LMS Tablet beside the phone dock
    const tabGroup = new THREE.Group();
    tabGroup.position.set(0.76, DESK_Y + 0.09, -0.18);
    tabGroup.rotation.set(-0.48, -0.45, 0);
    const tabBody = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.17, 0.01), spaceGray);
    tabBody.castShadow = true;
    tabGroup.add(tabBody);
    const tabTex = makeDeviceScreenTex({
      kind: 'laptop',
      title: 'kotlin-lms',
      sub: 'NATIVE ANDROID LMS',
      accent: '#a78bfa',
      accent2: '#38bdf8',
      items: [
        { name: 'kotlin-lms', tag: 'Kotlin SDK' },
        { name: 'Pokedex', tag: 'Flutter UI' },
        { name: 'absen-app', tag: 'REST Sync' },
      ],
    });
    const tabScr = new THREE.Mesh(new THREE.PlaneGeometry(0.224, 0.154), makeScreenMat(tabTex));
    tabScr.position.z = 0.006;
    tabScr.userData.repoName = 'kotlin-lms';
    clickables.push(tabScr);
    tabGroup.add(tabScr);
    group.add(tabGroup);

    // Small ceramic succulent plant on right rear corner of desk
    const pot = new THREE.Mesh(lathe([[0, 0], [0.042, 0], [0.052, 0.075], [0.046, 0.075], [0.042, 0.01]], 16), ceramicWhite);
    pot.position.set(0.82, DESK_Y, -0.44);
    pot.castShadow = true;
    group.add(pot);
    for (let l = 0; l < 7; l++) {
      const a = (l / 7) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.075, 6), plantLeafMat);
      leaf.position.set(0.82 + Math.cos(a) * 0.022, DESK_Y + 0.095, -0.44 + Math.sin(a) * 0.022);
      leaf.rotation.z = -Math.cos(a) * 0.45;
      leaf.rotation.x = Math.sin(a) * 0.45;
      group.add(leaf);
    }
  }

  // ---- [CH 05] LEFT-FRONT / ECOSYSTEM: Open Aluminum Ultrabook (Flagship Absen + Market)
  {
    const lapGroup = new THREE.Group();
    lapGroup.position.set(-0.56, DESK_Y + 0.008, -0.02);
    lapGroup.rotation.y = 0.34;

    const base = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.012, 0.22), aluminum);
    base.castShadow = true;
    lapGroup.add(base);

    const kbdWell = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.11), matteBlack);
    kbdWell.rotation.x = -Math.PI / 2;
    kbdWell.position.set(0, 0.007, -0.02);
    lapGroup.add(kbdWell);

    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.008, -0.108);
    lidPivot.rotation.x = -0.32; // open at comfortable 108 deg

    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.21, 0.008), aluminum);
    lid.position.set(0, 0.105, 0);
    lid.castShadow = true;
    lidPivot.add(lid);

    const lapTex = makeDeviceScreenTex({
      kind: 'laptop',
      title: 'Flagship Suite',
      sub: 'ABSEN + MARKETPLACE · 2026',
      accent: '#38bdf8',
      accent2: '#f472b6',
      items: [
        { name: 'absen', tag: 'Laravel + Flutter' },
        { name: 'market01', tag: 'JS Storefront' },
        { name: 'market', tag: 'PHP Core' },
      ],
    });
    const lapScr = new THREE.Mesh(new THREE.PlaneGeometry(0.302, 0.192), makeScreenMat(lapTex));
    lapScr.position.set(0, 0.105, 0.005);
    lapScr.userData.repoName = 'absen';
    clickables.push(lapScr);
    lidPivot.add(lapScr);

    lapGroup.add(lidPivot);
    group.add(lapGroup);
  }

  // ---- [CH 02] RIGHT STUDIO UNIT: Bookshelf + 4U Glass-Door Home-Lab Server Rack (Laravel Systems)
  {
    const rx = 1.44, rz = -0.58;
    // Steel & walnut studio shelving unit (1.68m tall)
    for (const dx of [-0.32, 0.32]) {
      for (const dz of [-0.22, 0.22]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.028, 1.68, 0.028), matteBlack);
        post.position.set(rx + dx, 0.84, rz + dz);
        post.castShadow = true;
        group.add(post);
      }
    }
    for (const sy of [0.12, 0.68, 1.18, 1.66]) {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.026, 0.48), walnutMat);
      shelf.position.set(rx, sy, rz);
      shelf.castShadow = true;
      shelf.receiveShadow = true;
      group.add(shelf);
    }

    // 4U Home-Lab Laravel Database & API Server Chassis on middle shelf (y = 0.69 .. 1.14)
    const serverBox = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.42, 0.4), matteBlack);
    serverBox.position.set(rx, 0.91, rz);
    serverBox.castShadow = true;
    serverBox.userData.repoName = 'Sistem_penilaian-sekolah';
    clickables.push(serverBox);
    group.add(serverBox);

    const glassDoor = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.38), smokedGlass);
    glassDoor.position.set(rx, 0.91, rz + 0.205);
    group.add(glassDoor);

    // Blinking 1U rack blades inside the server
    const ledStrips = [];
    for (let u = 0; u < 4; u++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.065, 0.02), spaceGray);
      blade.position.set(rx, 0.76 + u * 0.095, rz + 0.19);
      group.add(blade);

      const ledMat = u % 2 === 0 ? cyanLedMat.clone() : emeraldLedMat.clone();
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.014, 0.025), ledMat);
      led.position.set(rx - 0.13, 0.76 + u * 0.095, rz + 0.198);
      group.add(led);
      ledStrips.push({ mat: ledMat, phase: u * 1.7 });
    }

    animated.push((t) => {
      ledStrips.forEach((l) => {
        l.mat.emissiveIntensity = 1.2 + Math.sin(t * 5.0 + l.phase) * 0.85;
      });
    });

    // Hardcover engineering books on upper shelf (y = 1.195)
    const bookColors = ['#3b82f6', '#f59e0b', '#10b981', '#8b5cf6', '#ef4444', '#e2e8f0'];
    bookColors.forEach((hex, idx) => {
      const bh = 0.22 + (idx % 3) * 0.025;
      const book = new THREE.Mesh(
        new THREE.BoxGeometry(0.038, bh, 0.19),
        new THREE.MeshStandardMaterial({ color: hex, roughness: 0.55 }),
      );
      book.position.set(rx - 0.2 + idx * 0.044, 1.193 + bh * 0.5, rz + 0.04);
      book.castShadow = true;
      group.add(book);
    });
  }

  // =========================================================================
  // 5. ERGONOMIC STUDIO CHAIR (Gently breathing/swiveling in foreground)
  // =========================================================================
  {
    const chair = new THREE.Group();
    chair.position.set(0.04, 0, 0.62);
    chair.rotation.y = 2.75; // angled naturally toward the desk

    // 5-star caster base
    const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 0.38, 12), matteBlack);
    piston.position.y = 0.24;
    chair.add(piston);

    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.024, 0.3), aluminum);
      leg.position.set(Math.sin(a) * 0.14, 0.06, Math.cos(a) * 0.14);
      leg.rotation.y = a;
      chair.add(leg);
    }

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.065, 0.46), darkFelt);
    seat.position.y = 0.45;
    seat.castShadow = true;
    chair.add(seat);

    const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.56, 0.045), darkFelt);
    backrest.position.set(0, 0.78, -0.21);
    backrest.rotation.x = -0.1;
    backrest.castShadow = true;
    chair.add(backrest);

    const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.13, 0.045), matteBlack);
    headrest.position.set(0, 1.13, -0.24);
    chair.add(headrest);

    group.add(chair);
    animated.push((t) => {
      chair.rotation.y = 2.75 + Math.sin(t * 0.55) * 0.06;
    });
  }

  // =========================================================================
  // 6. SUBTLE FLOATING SUNBEAM DUST MOTES NEAR WINDOW
  // =========================================================================
  const moteCount = 90;
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = -1.9 + rand() * 2.8;
    motePos[i * 3 + 1] = 0.5 + rand() * 1.9;
    motePos[i * 3 + 2] = -0.8 + rand() * 1.8;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({
    color: '#ffe8c2',
    size: 0.014,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  group.add(motes);

  animated.push((t) => {
    motes.position.y = Math.sin(t * 0.4) * 0.04;
    motes.rotation.y = Math.sin(t * 0.15) * 0.04;
  });

  // Build instanced wall slats & mechanical keyboard keycaps in 4 draw calls!
  kit.build(group);

  return {
    group,
    clickables,
    update(t) {
      for (let i = 0; i < animated.length; i++) animated[i](t);
    },
  };
}
