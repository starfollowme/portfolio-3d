// Architectural Timber-Loft Townhouse Maquette (theme/madegood-loft)
// Inspired by "Timber loft, Stoke Newington" & the 3D scroll-build house on madegood.space:
// - Warm London/Bandung handmade brick, limewash plaster, exposed oak rafters, Crittall steel doors,
//   rear garden extension with roof lantern, sunken basement archive, and pitched slate skylights.
// - Smooth scroll-driven cutaway & staged exploded anatomy across Chapters 00..06!
import * as THREE from 'three';
import { canvasTex, lathe, rng } from './kit.js';

const smooth = (t) => t * t * (3 - 2 * t);
const band = (x, a, b) => smooth(THREE.MathUtils.clamp((x - a) / (b - a), 0, 1));

export function buildWorld() {
  const group = new THREE.Group();
  const rand = rng(202509);
  const clickables = [];

  // =========================================================================
  // 1. TACTILE ARCHITECTURAL MATERIALS (Brick, Plaster, Oak, Timber, Slate, Steel)
  // =========================================================================
  const brickTex = canvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#d8d0c2'; // warm lime mortar
    ctx.fillRect(0, 0, w, h);
    const rows = 24;
    const cols = 8;
    const rh = h / rows;
    const cw = w / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const shade = Math.floor((rand() - 0.5) * 28);
        const red = 156 + shade;
        const grn = 86 + Math.floor(shade * 0.65);
        const blu = 62 + Math.floor(shade * 0.45);
        ctx.fillStyle = `rgb(${red},${grn},${blu})`;
        ctx.fillRect(c * cw + off + 2, r * rh + 2, cw - 4, rh - 4);
      }
    }
  }, { repeat: [3, 2] });

  const oakTex = canvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#c8a77b';
    ctx.fillRect(0, 0, w, h);
    const planks = 10;
    const ph = h / planks;
    for (let r = 0; r < planks; r++) {
      const s = Math.floor((rand() - 0.5) * 20);
      ctx.fillStyle = `rgb(${200 + s},${167 + Math.floor(s * 0.8)},${123 + Math.floor(s * 0.6)})`;
      ctx.fillRect(0, r * ph, w, ph - 1.5);
      ctx.fillStyle = 'rgba(90, 62, 32, 0.22)';
      ctx.fillRect(0, (r + 1) * ph - 1.5, w, 1.5);
    }
  }, { repeat: [2, 2] });

  const slateTex = canvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#3a4147';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) {
      const s = Math.floor((rand() - 0.5) * 14);
      ctx.fillStyle = `rgb(${56 + s},${63 + s},${70 + s})`;
      ctx.fillRect(0, y, w, 14);
      ctx.fillStyle = 'rgba(20,24,28,0.45)';
      ctx.fillRect(0, y + 14, w, 2);
    }
  }, { repeat: [3, 3] });

  const brickMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.86, metalness: 0.02 });
  const frontShellBrickMat = brickMat.clone();
  frontShellBrickMat.transparent = true;

  const plasterMat = new THREE.MeshStandardMaterial({ color: '#f5f0e6', roughness: 0.88, metalness: 0.0 });
  const limestoneMat = new THREE.MeshStandardMaterial({ color: '#e3dcd0', roughness: 0.78, metalness: 0.02 });
  const oakFloorMat = new THREE.MeshStandardMaterial({ map: oakTex, roughness: 0.56, metalness: 0.04 });
  const timberBeamMat = new THREE.MeshStandardMaterial({ color: '#8a623a', roughness: 0.64, metalness: 0.04 });
  const cabinetSageMat = new THREE.MeshStandardMaterial({ color: '#7a8478', roughness: 0.62, metalness: 0.05 });
  const crittallMat = new THREE.MeshStandardMaterial({ color: '#252d31', roughness: 0.42, metalness: 0.65 });
  const frontShellCrittallMat = crittallMat.clone();
  frontShellCrittallMat.transparent = true;

  const slateRoofMat = new THREE.MeshStandardMaterial({ map: slateTex, roughness: 0.72, metalness: 0.08, side: THREE.DoubleSide });
  slateRoofMat.transparent = true;

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#dce8f2',
    roughness: 0.08,
    metalness: 0.05,
    transparent: true,
    opacity: 0.36,
  });

  const warmGlowMat = new THREE.MeshStandardMaterial({
    color: '#fff6e5',
    emissive: '#ffcf87',
    emissiveIntensity: 0.65,
    roughness: 0.3,
  });

  const foliageMat = new THREE.MeshStandardMaterial({ color: '#6b7b5c', roughness: 0.85 });

  function box(w, h, d, mat, x, y, z, parent, { cast = true, receive = true } = {}) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = receive;
    parent.add(m);
    return m;
  }

  // Helper: Crittall steel-framed window assembly
  function addCrittallWindow(w, h, x, y, z, rotY, parent, frameMat = crittallMat) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const t = 0.055;
    box(w, t, 0.08, frameMat, 0, h / 2 - t / 2, 0, g, { cast: false });
    box(w, t, 0.08, frameMat, 0, -h / 2 + t / 2, 0, g, { cast: false });
    box(t, h, 0.08, frameMat, -w / 2 + t / 2, 0, 0, g, { cast: false });
    box(t, h, 0.08, frameMat, w / 2 - t / 2, 0, 0, g, { cast: false });
    // Mullions
    box(t * 0.7, h, 0.06, frameMat, 0, 0, 0, g, { cast: false });
    box(w, t * 0.7, 0.06, frameMat, 0, 0, 0, g, { cast: false });
    // Stone sill
    box(w + 0.14, 0.07, 0.16, limestoneMat, 0, -h / 2 - 0.035, 0.03, g);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(w - t * 2, h - t * 2), glassMat);
    g.add(pane);
    parent.add(g);
    return g;
  }

  // House Dimensions
  const W = 5.6;   // X: -2.8 .. +2.8
  const D = 5.0;   // Z: -2.5 .. +2.5
  const H1 = 2.75; // Ground floor ceiling
  const H2 = 5.45; // First floor ceiling / Loft floor

  // =========================================================================
  // LEVEL 0: SITE PLINTH, GARDEN TERRACE & SUNKEN BASEMENT ARCHIVE (Ch 02)
  // =========================================================================
  const siteGroup = new THREE.Group();
  group.add(siteGroup);

  // Subtle architectural maquette base slab (limestone plinth)
  box(7.8, 0.24, 10.6, limestoneMat, 0, -0.12, 0.85, siteGroup);
  // Rear garden lawn / gravel court
  box(6.8, 0.04, 3.6, new THREE.MeshStandardMaterial({ color: '#c9c2b2', roughness: 0.95 }), 0, 0.02, 4.1, siteGroup, { cast: false });

  // Architectural olive/birch tree in rear garden
  {
    const tx = -2.35, tz = 4.85;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 1.65, 8), timberBeamMat);
    trunk.position.set(tx, 0.82, tz);
    trunk.castShadow = true;
    siteGroup.add(trunk);
    for (const [dx, dy, dz, r] of [[0, 1.85, 0, 0.68], [0.38, 1.62, 0.22, 0.48], [-0.34, 1.58, -0.18, 0.46]]) {
      const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), foliageMat);
      crown.position.set(tx + dx, dy, tz + dz);
      crown.castShadow = true;
      siteGroup.add(crown);
    }
  }

  // Slide-out Sunken Basement Archive Tray (Fig. 02 · Laravel Academic Systems)
  const basementGroup = new THREE.Group();
  group.add(basementGroup);
  {
    box(W - 0.3, 0.14, D - 0.3, oakFloorMat, 0, 0.07, 0, basementGroup);
    // Archive bookcases & Laravel ledger stacks inside basement cutaway
    for (let i = -2; i <= 2; i++) {
      const shelf = box(0.75, 1.15, 0.28, timberBeamMat, i * 0.95, 0.65, -0.8, basementGroup);
      if (i === 0) {
        shelf.userData.repoName = 'Sistem_penilaian-sekolah';
        clickables.push(shelf);
      }
      box(0.68, 0.18, 0.22, warmGlowMat, i * 0.95, 0.88, -0.78, basementGroup, { cast: false });
    }
    // Sunken front lightwell steps
    for (let s = 0; s < 4; s++) {
      box(1.4, 0.16, 0.28, limestoneMat, -1.5, 0.08 + s * 0.15, -2.85 - s * 0.28, basementGroup);
    }
  }

  // =========================================================================
  // LEVEL 1: GROUND FLOOR + REAR CRITTALL GLASS EXTENSION (Ch 01 & Ch 05)
  // =========================================================================
  const groundGroup = new THREE.Group();
  group.add(groundGroup);
  {
    // Main ground floor oak slab
    box(W, 0.18, D, oakFloorMat, 0, 0.09, 0, groundGroup);
    // Side brick walls (left & right) + interior limewash lining
    box(0.24, H1, D, brickMat, -W / 2 + 0.12, H1 / 2, 0, groundGroup);
    box(0.24, H1, D, brickMat, W / 2 - 0.12, H1 / 2, 0, groundGroup);
    box(0.04, H1 - 0.2, D - 0.4, plasterMat, -W / 2 + 0.26, H1 / 2, 0, groundGroup, { cast: false });
    box(0.04, H1 - 0.2, D - 0.4, plasterMat, W / 2 - 0.26, H1 / 2, 0, groundGroup, { cast: false });

    // Interior kitchen cabinetry & oak island
    box(2.6, 0.88, 0.62, cabinetSageMat, -1.1, 0.53, -1.65, groundGroup);
    box(2.64, 0.05, 0.66, limestoneMat, -1.1, 0.99, -1.65, groundGroup);
    const island = box(2.1, 0.88, 0.85, oakFloorMat, 0.2, 0.53, 0.35, groundGroup);
    box(2.16, 0.05, 0.9, limestoneMat, 0.2, 0.99, 0.35, groundGroup);
    island.userData.repoName = 'absen';
    clickables.push(island);

    // Rear Crittall Extension (z = +2.5 .. +5.15)
    const extD = 2.65;
    const extZ = D / 2 + extD / 2;
    box(W - 0.4, 0.16, extD, oakFloorMat, 0, 0.08, extZ, groundGroup);
    box(0.22, 2.55, extD, brickMat, -W / 2 + 0.31, 1.275, extZ, groundGroup);
    box(0.22, 2.55, extD, brickMat, W / 2 - 0.31, 1.275, extZ, groundGroup);

    // Full-width Crittall glazed garden doors across rear of extension (z = +5.12)
    for (let p = -1.5; p <= 1.5; p += 1.0) {
      addCrittallWindow(0.96, 2.25, p, 1.24, D / 2 + extD - 0.04, 0, groundGroup);
    }

    // Architect's oak drafting / dining table inside the sunlit extension
    const table = box(1.85, 0.06, 0.92, timberBeamMat, 0, 0.76, extZ + 0.1, groundGroup);
    table.userData.repoName = 'SMKCoding2024';
    clickables.push(table);
    for (const [lx, lz] of [[-0.78, -0.36], [0.78, -0.36], [-0.78, 0.36], [0.78, 0.36]]) {
      box(0.06, 0.72, 0.06, timberBeamMat, lx, 0.38, extZ + 0.1 + lz, groundGroup);
    }
  }

  // Liftable Extension Roof & Glazed Skylight Lantern (opens in Ch 01 & Ch 05/06)
  const extRoofGroup = new THREE.Group();
  group.add(extRoofGroup);
  {
    const extD = 2.65;
    const extZ = D / 2 + extD / 2;
    box(W - 0.32, 0.18, extD + 0.1, limestoneMat, 0, 2.62, extZ, extRoofGroup);
    // Raised Crittall skylight lantern on extension roof
    box(2.8, 0.16, 1.35, crittallMat, 0, 2.78, extZ, extRoofGroup);
    const skyGlass = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.06, 1.24), glassMat);
    skyGlass.position.set(0, 2.88, extZ);
    extRoofGroup.add(skyGlass);
  }

  // =========================================================================
  // LEVEL 2: FIRST FLOOR MOBILE STUDY + FRONT CUTAWAY FACADE (Ch 04)
  // =========================================================================
  const firstFloorGroup = new THREE.Group();
  group.add(firstFloorGroup);
  {
    box(W, 0.18, D, oakFloorMat, 0, H1 + 0.09, 0, firstFloorGroup);
    // Side & Rear brick walls
    box(0.24, H2 - H1, D, brickMat, -W / 2 + 0.12, (H1 + H2) / 2, 0, firstFloorGroup);
    box(0.24, H2 - H1, D, brickMat, W / 2 - 0.12, (H1 + H2) / 2, 0, firstFloorGroup);
    box(W - 0.48, H2 - H1, 0.24, brickMat, 0, (H1 + H2) / 2, D / 2 - 0.12, firstFloorGroup);
    // Interior limewash partition wall + doorway
    box(0.12, H2 - H1 - 0.2, D - 1.4, plasterMat, 0.35, (H1 + H2) / 2, 0.3, firstFloorGroup);

    // Rear sash windows
    addCrittallWindow(1.15, 1.55, -1.25, H1 + 1.45, D / 2 - 0.01, 0, firstFloorGroup);
    addCrittallWindow(1.15, 1.55, 1.35, H1 + 1.45, D / 2 - 0.01, 0, firstFloorGroup);

    // Interior Mobile Design Desk & Shelving (visible when front facade cuts away!)
    const studyDesk = box(1.75, 0.06, 0.75, timberBeamMat, -1.15, H1 + 0.82, -0.65, firstFloorGroup);
    studyDesk.userData.repoName = 'Pokedex-Flutter';
    clickables.push(studyDesk);
    box(0.42, 0.28, 0.04, crittallMat, -1.15, H1 + 1.02, -0.82, firstFloorGroup);
    box(0.38, 0.24, 0.05, warmGlowMat, -1.15, H1 + 1.02, -0.81, firstFloorGroup, { cast: false });

    // Right bedroom/study nook on first floor
    box(1.65, 0.38, 1.95, plasterMat, 1.55, H1 + 0.36, -0.4, firstFloorGroup);
    box(1.55, 0.12, 0.55, cabinetSageMat, 1.55, H1 + 0.6, -1.05, firstFloorGroup);
  }

  // Front Brick Facade Shell (covers Ground + First Floor at z = -D/2; slides & goes X-ray on cutaway!)
  const frontFacadeGroup = new THREE.Group();
  group.add(frontFacadeGroup);
  {
    const fz = -D / 2 + 0.12;
    box(W, H2, 0.24, frontShellBrickMat, 0, H2 / 2, fz, frontFacadeGroup);
    // Stone cornice & string course
    box(W + 0.16, 0.14, 0.34, limestoneMat, 0, H2 + 0.04, fz - 0.02, frontFacadeGroup);
    box(W + 0.1, 0.1, 0.3, limestoneMat, 0, H1, fz - 0.02, frontFacadeGroup);
    // Proportioned front sash windows + panelled entrance door
    addCrittallWindow(1.15, 1.65, -1.35, H1 + 1.4, fz - 0.12, 0, frontFacadeGroup, frontShellCrittallMat);
    addCrittallWindow(1.15, 1.65, 1.35, H1 + 1.4, fz - 0.12, 0, frontFacadeGroup, frontShellCrittallMat);
    addCrittallWindow(1.25, 1.72, 1.25, 1.42, fz - 0.12, 0, frontFacadeGroup, frontShellCrittallMat);
    // Entrance door + stone surround
    box(1.18, 2.22, 0.12, limestoneMat, -1.35, 1.11, fz - 0.1, frontFacadeGroup);
    box(0.92, 2.08, 0.16, frontShellCrittallMat, -1.35, 1.04, fz - 0.12, frontFacadeGroup);
  }

  // =========================================================================
  // LEVEL 3: STOKE NEWINGTON TIMBER LOFT (EXPOSED OAK RAFTERS + REAR DORMER!)
  // =========================================================================
  const loftTimberGroup = new THREE.Group();
  group.add(loftTimberGroup);
  const ROOF_PEAK_Y = H2 + 2.35;
  {
    // Loft oak floor slab
    box(W - 0.16, 0.16, D - 0.16, oakFloorMat, 0, H2 + 0.08, 0, loftTimberGroup);

    // Gable end brick triangles (Left & Right walls supporting the ridge beam)
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-D / 2, 0);
    gableShape.lineTo(D / 2, 0);
    gableShape.lineTo(0, ROOF_PEAK_Y - H2);
    gableShape.closePath();
    const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.22, bevelEnabled: false });
    gableGeo.rotateY(Math.PI / 2);

    const gableL = new THREE.Mesh(gableGeo, brickMat);
    gableL.position.set(-W / 2 + 0.02, H2, 0);
    gableL.castShadow = true;
    gableL.receiveShadow = true;
    loftTimberGroup.add(gableL);

    const gableR = new THREE.Mesh(gableGeo, brickMat);
    gableR.position.set(W / 2 - 0.24, H2, 0);
    gableR.castShadow = true;
    gableR.receiveShadow = true;
    loftTimberGroup.add(gableR);

    // Chimney stack rising above left gable
    box(0.62, 1.15, 0.95, brickMat, -W / 2 + 0.28, ROOF_PEAK_Y + 0.15, -0.45, loftTimberGroup);
    box(0.72, 0.1, 1.05, limestoneMat, -W / 2 + 0.28, ROOF_PEAK_Y + 0.74, -0.45, loftTimberGroup);
    for (const cz of [-0.65, -0.25]) {
      const pot = new THREE.Mesh(lathe([[0, 0], [0.1, 0], [0.085, 0.34], [0.11, 0.38], [0.07, 0.38]], 14), brickMat);
      pot.position.set(-W / 2 + 0.28, ROOF_PEAK_Y + 0.78, cz);
      loftTimberGroup.add(pot);
    }

    // EXPOSED STRUCTURAL DOUGLAS-FIR / OAK RIDGE BEAM & 9 PITCHED RAFTERS ("left on show"!)
    box(W - 0.3, 0.22, 0.16, timberBeamMat, 0, ROOF_PEAK_Y - 0.12, 0, loftTimberGroup);
    const rafterLen = Math.hypot(D / 2, ROOF_PEAK_Y - H2);
    const rafterAngle = Math.atan2(ROOF_PEAK_Y - H2, D / 2);

    for (let i = 0; i < 9; i++) {
      const rx = -2.32 + i * 0.58;
      // Front pitch rafter (-Z)
      const rf = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.16, rafterLen), timberBeamMat);
      rf.position.set(rx, (H2 + ROOF_PEAK_Y) / 2 - 0.04, -D / 4);
      rf.rotation.x = -rafterAngle;
      rf.castShadow = true;
      loftTimberGroup.add(rf);

      // Collar tie beam across upper loft
      if (i % 2 === 1) {
        box(0.08, 0.11, 2.2, timberBeamMat, rx, H2 + 1.52, 0, loftTimberGroup);
      }

      // Rear pitch rafter (+Z, where not opened into rear dormer)
      if (Math.abs(rx) > 1.85) {
        const rr = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.16, rafterLen), timberBeamMat);
        rr.position.set(rx, (H2 + ROOF_PEAK_Y) / 2 - 0.04, D / 4);
        rr.rotation.x = rafterAngle;
        rr.castShadow = true;
        loftTimberGroup.add(rr);
      }
    }

    // Rear Timber- & Zinc-Clad Dormer Volume (+Z side of loft, with low panoramic window!)
    const dormW = 3.55;
    box(dormW, 0.14, 2.15, timberBeamMat, 0, H2 + 2.02, 1.15, loftTimberGroup);
    box(0.16, 1.95, 2.1, plasterMat, -dormW / 2 + 0.08, H2 + 1.02, 1.15, loftTimberGroup);
    box(0.16, 1.95, 2.1, plasterMat, dormW / 2 - 0.08, H2 + 1.02, 1.15, loftTimberGroup);
    addCrittallWindow(3.1, 1.45, 0, H2 + 1.08, 2.18, 0, loftTimberGroup);

    // Interior Stoke Newington Loft Furnishings beneath exposed rafters (Next.js Studio + Bed Nook)
    const loftBed = box(1.55, 0.32, 1.9, plasterMat, -1.05, H2 + 0.32, 0.55, loftTimberGroup);
    box(1.45, 0.14, 0.45, oakFloorMat, -1.05, H2 + 0.52, -0.15, loftTimberGroup);
    const loftDesk = box(1.5, 0.06, 0.68, timberBeamMat, 1.02, H2 + 0.78, 0.85, loftTimberGroup);
    loftDesk.userData.repoName = 'project-akhir';
    loftBed.userData.repoName = 'project-akhir';
    clickables.push(loftDesk);
    // Glowing monitor on loft desk
    box(0.52, 0.32, 0.04, crittallMat, 1.02, H2 + 0.98, 1.02, loftTimberGroup);
    box(0.48, 0.28, 0.05, warmGlowMat, 1.02, H2 + 0.98, 1.01, loftTimberGroup, { cast: false });
  }

  // Liftable Pitched Slate Roof Shells + Framed Skylights (lifts upward to expose the Timber Loft!)
  const pitchedRoofGroup = new THREE.Group();
  group.add(pitchedRoofGroup);
  {
    const rafterLen = Math.hypot(D / 2 + 0.22, ROOF_PEAK_Y - H2 + 0.12);
    const rafterAngle = Math.atan2(ROOF_PEAK_Y - H2, D / 2);

    // Front slate pitch (-Z) with 2 conservation skylights
    const frontSlope = new THREE.Group();
    frontSlope.position.set(0, (H2 + ROOF_PEAK_Y) / 2 + 0.06, -D / 4 - 0.04);
    frontSlope.rotation.x = -rafterAngle;
    box(W + 0.24, 0.09, rafterLen, slateRoofMat, 0, 0, 0, frontSlope);
    for (const sx of [-1.25, 1.25]) {
      box(0.92, 0.13, 1.28, crittallMat, sx, 0.03, 0.1, frontSlope);
      const sg = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.15, 1.16), glassMat);
      sg.position.set(sx, 0.04, 0.1);
      frontSlope.add(sg);
    }
    pitchedRoofGroup.add(frontSlope);

    // Rear slate cheek pitches flanking the dormer
    for (const sx of [-2.32, 2.32]) {
      const cheek = new THREE.Group();
      cheek.position.set(sx, (H2 + ROOF_PEAK_Y) / 2 + 0.06, D / 4 + 0.04);
      cheek.rotation.x = rafterAngle;
      box(1.18, 0.09, rafterLen, slateRoofMat, 0, 0, 0, cheek);
      pitchedRoofGroup.add(cheek);
    }
  }

  // =========================================================================
  // SCROLL-DRIVEN ARCHITECTURAL CUTAWAY & EXPLODED CHOREOGRAPHY
  // chapterPos is a continuous float in [0 .. 6] matching the 7 story chapters:
  //   0: Intact axonometric house
  //   1: Rear extension lantern lifts (+Y)
  //   2: Basement archive tray slides out (-Z)
  //   3: Pitched slate roof lifts (+Y) & turns ghostly to expose the Timber Loft rafters!
  //   4: Front brick facade slides forward & turns ghostly to reveal First-Floor Mobile Study!
  //   5: Connected multi-level cutaway (roof lifted + facade cutaway + extension open)
  //   6: Crisp vertical architectural exploded view!
  // =========================================================================
  function setCutaway(chapterPos) {
    // 1. Extension roof lift (active in Ch 1, Ch 5, Ch 6)
    const extLift =
      Math.max(
        band(chapterPos, 0.35, 0.95) * (1 - band(chapterPos, 1.25, 1.85)),
        band(chapterPos, 4.3, 4.95),
      );
    extRoofGroup.position.y = extLift * 1.35 + band(chapterPos, 5.3, 5.95) * 0.85;

    // 2. Basement slide-out (active in Ch 2 & exploded in Ch 6)
    const baseOut =
      band(chapterPos, 1.35, 1.95) * (1 - band(chapterPos, 2.25, 2.85)) +
      band(chapterPos, 5.3, 5.95) * 0.75;
    basementGroup.position.z = -baseOut * 1.85;

    // 3. Pitched slate roof lift & ghosting (active from Ch 3 onward so Timber Loft beams shine!)
    const roofLift = band(chapterPos, 2.3, 2.95);
    const explodeExtra = band(chapterPos, 5.25, 5.95);
    pitchedRoofGroup.position.y = roofLift * 2.25 + explodeExtra * 1.45;
    slateRoofMat.opacity = THREE.MathUtils.lerp(1.0, 0.22, roofLift * (1 - explodeExtra * 0.5));
    slateRoofMat.depthWrite = slateRoofMat.opacity > 0.85;

    // 4. Front brick facade cutaway (active in Ch 4, Ch 5, Ch 6)
    const frontCut = band(chapterPos, 3.3, 3.92);
    frontFacadeGroup.position.z = -frontCut * 1.65 - explodeExtra * 0.9;
    const fAlpha = THREE.MathUtils.lerp(1.0, 0.14, frontCut);
    frontShellBrickMat.opacity = fAlpha;
    frontShellCrittallMat.opacity = fAlpha;
    frontShellBrickMat.depthWrite = fAlpha > 0.85;
    frontShellCrittallMat.depthWrite = fAlpha > 0.85;

    // 5. Staged floor separation in Ch 06 (Exploded Anatomy)
    firstFloorGroup.position.y = explodeExtra * 0.95;
    loftTimberGroup.position.y = explodeExtra * 1.95;
  }

  return {
    group,
    clickables,
    setCutaway,
    update() {},
  };
}
