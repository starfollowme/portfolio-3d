// Neo-Bandung / TokyoNight Cyberpunk 3D City — built with open-3d-skills architecture:
// - Real architectural dimensions in metres, stepped Tokyo skyscraper silhouettes via Kit instancing
// - Zero-extra-light Wet Asphalt Neon Reflection & Rain-Ripple Shader (onBeforeCompile)
// - Architectural Curtain-Wall Glass Shader with organic lit office windows driven by uNight
// - Animated Hover-Traffic Cruisers, Overhead Cyber-Monorail, Catenary Data Cables,
//   Volumetric Streetlamp Cones, Sidewalk Kiosks, Cyber-Torii Portal, and Clickable Holographic Billboards!
import * as THREE from 'three';
import { U } from './env.js';
import { Kit, canvasTex, lathe, makeDisplayTex, place, rng, sweep } from './kit.js';

// ---- Real architectural dimensions (metres)
const ROAD_W = 13.6;
const WALK_W = 8.4;
const ROAD_LEN = 228;
const ROAD_CENTER_Z = -68;

export function buildWorld() {
  const group = new THREE.Group();
  const rand = rng(20261130);
  const animated = [];
  const clickables = []; // 3D billboards clickable via raycaster

  // =========================================================================
  // 1. WET CYBERPUNK ASPHALT + NEON PUDDLE REFLECTION & RAIN RIPPLE SHADER
  // =========================================================================
  const roadColorTex = canvasTex(512, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#0c101b';
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 16000; i++) {
      const v = 13 + Math.floor(rand() * 20);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 7})`;
      ctx.fillRect(rand() * w, rand() * h, 2, 2);
    }

    // Subtle tire wear sheen channels
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    ctx.fillRect(w * 0.21, 0, w * 0.14, h);
    ctx.fillRect(w * 0.65, 0, w * 0.14, h);

    // Crisp side lines
    ctx.fillStyle = 'rgba(125, 211, 252, 0.55)';
    ctx.fillRect(16, 0, 5, h);
    ctx.fillRect(w - 21, 0, 5, h);

    // Center double-dashed Tokyo road markings
    ctx.fillStyle = 'rgba(245, 158, 11, 0.78)';
    for (let y = 24; y < h; y += 128) {
      ctx.fillRect(w * 0.5 - 6, y, 4, 62);
      ctx.fillRect(w * 0.5 + 2, y, 4, 62);
    }

    // Japanese zebra crosswalk near district intersections
    ctx.fillStyle = 'rgba(226, 232, 240, 0.34)';
    for (let x = 42; x < w - 42; x += 44) {
      ctx.fillRect(x, 0, 24, 64);
    }
  }, { repeat: [1, 14] });

  const roadRoughTex = canvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#686868';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 75; i++) {
      const px = rand() * w;
      const py = rand() * h;
      const r = 16 + rand() * 44;
      const g = ctx.createRadialGradient(px, py, 2, px, py, r);
      g.addColorStop(0, '#080808');
      g.addColorStop(1, 'rgba(104,104,104,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }, { srgb: false, repeat: [2, 22] });

  const asphaltMat = new THREE.MeshStandardMaterial({
    map: roadColorTex,
    roughnessMap: roadRoughTex,
    roughness: 0.24,
    metalness: 0.45,
  });
  asphaltMat.customProgramCacheKey = () => 'cyber-wet-road';
  asphaltMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = U.uTime;
    shader.uniforms.uNight = U.uNight;
    shader.vertexShader = `varying vec3 vWorldPos;\n` + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <worldpos_vertex>',
      `#include <worldpos_vertex>
       vWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
    );
    shader.fragmentShader = `uniform float uTime, uNight;\nvarying vec3 vWorldPos;\n` + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
      {
        // Puddle wet factor derived from roughnessFactor (smoother = deeper puddle)
        float puddle = clamp(1.0 - roughnessFactor * 1.45, 0.0, 1.0);
        // Subtle animated rain-ripple distortion
        float rip = sin(vWorldPos.x * 4.5 + uTime * 3.8) * cos(vWorldPos.z * 4.2 - uTime * 3.2) * 0.14;
        // Stretched neon reflections along left (cyan/amber) & right (pink/purple/emerald) curbs
        float leftEdge = exp(-abs(vWorldPos.x + 5.8 + rip) * 0.55);
        float rightEdge = exp(-abs(vWorldPos.x - 5.8 + rip) * 0.55);
        float centerSheen = exp(-abs(vWorldPos.x + rip * 0.8) * 0.22);
        // Longitudinal neon light pools matching overhead arches & billboards
        float poolWave = 0.55 + 0.45 * sin(vWorldPos.z * 0.26 + rip);
        vec3 colL = mix(vec3(0.18, 0.72, 1.0), vec3(0.96, 0.62, 0.12), 0.5 + 0.5 * sin(vWorldPos.z * 0.09));
        vec3 colR = mix(vec3(0.95, 0.36, 0.72), vec3(0.62, 0.45, 1.0), 0.5 + 0.5 * cos(vWorldPos.z * 0.08));
        vec3 refCol = (colL * leftEdge + colR * rightEdge) * 0.82 * poolWave;
        refCol += vec3(0.32, 0.52, 0.96) * centerSheen * 0.22 * (0.6 + 0.4 * cos(vWorldPos.z * 0.28));
        totalEmissiveRadiance += refCol * (0.35 + puddle * 1.15) * (0.45 + 0.55 * uNight);
      }`,
    );
  };

  // =========================================================================
  // 2. ARCHITECTURAL CURTAIN-WALL GLASS SKYSCRAPER MATERIAL (Shader-Patched)
  // =========================================================================
  const facadeTex = canvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#0a0f1e';
    ctx.fillRect(0, 0, w, h);
    // Horizontal concrete spandrel bands + fine dark glass mullions
    const floors = 16;
    const cols = 16;
    const fh = h / floors;
    const cw = w / cols;
    for (let r = 0; r < floors; r++) {
      ctx.fillStyle = '#141c33';
      ctx.fillRect(0, r * fh, w, 5);
      ctx.fillStyle = '#0d1426';
      ctx.fillRect(0, r * fh + 5, w, fh - 5);
    }
    ctx.fillStyle = '#060913';
    for (let c = 0; c < cols; c++) {
      ctx.fillRect(c * cw, 0, 3, h);
    }
  }, { repeat: [1, 2] });

  const bldgGlassMat = new THREE.MeshStandardMaterial({
    color: '#182138',
    map: facadeTex,
    roughness: 0.34,
    metalness: 0.62,
  });
  bldgGlassMat.customProgramCacheKey = () => 'tokyo-office-glass';
  bldgGlassMat.onBeforeCompile = (shader) => {
    shader.uniforms.uNight = U.uNight;
    shader.vertexShader = `varying vec3 vBldgW;\n` + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <worldpos_vertex>',
      `#include <worldpos_vertex>
       vec4 wpB = vec4(transformed, 1.0);
       #ifdef USE_INSTANCING
         wpB = instanceMatrix * wpB;
       #endif
       vBldgW = (modelMatrix * wpB).xyz;`,
    );
    shader.fragmentShader = `uniform float uNight;\nvarying vec3 vBldgW;\n` + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
      {
        // World-space architectural window grid: 1.6m wide panes, 3.2m storey height
        vec2 cell = vec2(floor((vBldgW.x + vBldgW.z) / 1.6), floor(vBldgW.y / 3.2));
        vec2 f = vec2(fract((vBldgW.x + vBldgW.z) / 1.6), fract(vBldgW.y / 3.2));
        // Clean window frame & concrete spandrel margins
        float pane = step(0.14, f.x) * step(f.x, 0.86) * step(0.22, f.y) * step(f.y, 0.82);
        // Organic per-office hash + per-floor occupancy bias
        float floorH = fract(sin(cell.y * 78.233 + floor(vBldgW.z * 0.08) * 19.1) * 43758.5453);
        float roomH = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
        float lit = step(mix(0.45, 0.82, floorH), roomH) * pane * step(2.6, vBldgW.y);
        // Natural Tokyo office palette: mostly warm tungsten & cool fluorescent, rare subtle cyan/violet accent
        vec3 warm = vec3(1.0, 0.78, 0.52);
        vec3 cool = vec3(0.68, 0.84, 1.0);
        vec3 cyber = vec3(0.62, 0.52, 1.0);
        vec3 wCol = roomH > 0.93 ? cyber : (roomH > 0.72 ? cool : warm);
        // Subtle interior blinds gradient inside each lit window
        float shade = 0.55 + 0.45 * (1.0 - f.y);
        totalEmissiveRadiance += wCol * lit * shade * (0.45 + 0.65 * roomH) * (0.28 + 0.72 * uNight);
      }`,
    );
  };

  // ---- Shared Materials
  const sidewalkTex = canvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#151b2e';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 2;
    for (let x = 0; x < w; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 0; y < h; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    // Subtle Japanese yellow tactile paving strip along sidewalk edge
    ctx.fillStyle = 'rgba(234, 179, 8, 0.35)';
    ctx.fillRect(w - 22, 0, 12, h);
  }, { repeat: [2, 34] });

  const sidewalkMat = new THREE.MeshStandardMaterial({ map: sidewalkTex, roughness: 0.48, metalness: 0.22 });
  const darkSteelMat = new THREE.MeshStandardMaterial({ color: '#111728', roughness: 0.38, metalness: 0.78 });
  const brushedAlumMat = new THREE.MeshStandardMaterial({ color: '#3b4866', roughness: 0.32, metalness: 0.85 });
  const obsidianGlass = new THREE.MeshPhysicalMaterial({
    color: '#0b1226',
    roughness: 0.1,
    metalness: 0.28,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.88,
  });

  const neonCyan = new THREE.MeshStandardMaterial({ color: '#e0f2fe', emissive: '#38bdf8', emissiveIntensity: 2.0, roughness: 0.2 });
  const neonPurple = new THREE.MeshStandardMaterial({ color: '#ede9fe', emissive: '#bb9af7', emissiveIntensity: 2.0, roughness: 0.2 });
  const neonPink = new THREE.MeshStandardMaterial({ color: '#fce7f3', emissive: '#f472b6', emissiveIntensity: 2.0, roughness: 0.2 });
  const neonAmber = new THREE.MeshStandardMaterial({ color: '#fef3c7', emissive: '#f59e0b', emissiveIntensity: 1.9, roughness: 0.2 });
  const neonEmerald = new THREE.MeshStandardMaterial({ color: '#d1fae5', emissive: '#10b981', emissiveIntensity: 1.9, roughness: 0.2 });
  const neonRed = new THREE.MeshStandardMaterial({ color: '#ffe4e6', emissive: '#ff2a55', emissiveIntensity: 2.4, roughness: 0.2 });

  // Soft Fresnel + vertical-fade volumetric light cone shader (zero hard edges!)
  const makeConeMat = (hex) =>
    new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color(hex) } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vN;
        varying vec3 vV;
        void main() {
          vUv = uv;
          vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
          vN = normalize(mat3(modelViewMatrix * instanceMatrix) * normal);
          vV = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        varying vec2 vUv;
        varying vec3 vN;
        varying vec3 vV;
        void main() {
          float edge = pow(max(dot(normalize(vN), normalize(vV)), 0.0), 2.0);
          float vert = smoothstep(0.0, 0.85, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
          float alpha = edge * vert * 0.24;
          gl_FragColor = vec4(uColor, alpha);
        }
      `,
    });
  const cyanConeMat = makeConeMat('#38bdf8');
  const pinkConeMat = makeConeMat('#f472b6');

  // Vertical Neon Katakana / Stack Blade Signs
  const makeVerticalNeonTex = (text, sub, accent = '#38bdf8', bg = '#070b18') =>
    canvasTex(160, 640, (ctx, w, h) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 7;
      ctx.strokeRect(10, 10, w - 20, h - 20);
      ctx.fillStyle = accent + '22';
      ctx.fillRect(16, 16, w - 32, 68);
      ctx.fillStyle = accent;
      ctx.font = '700 24px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sub, w / 2, 50);

      ctx.font = '800 50px ui-monospace, SFMono-Regular, monospace';
      const chars = [...text];
      const step = (h - 120) / Math.max(chars.length, 1);
      chars.forEach((ch, idx) => {
        ctx.fillText(ch, w / 2, 102 + step * (idx + 0.5));
      });
    });

  // =========================================================================
  // 3. ROAD, SIDEWALKS, SWEPT KERBS & CITY GROUND
  // =========================================================================
  const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_W, ROAD_LEN), asphaltMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0, ROAD_CENTER_Z);
  road.receiveShadow = true;
  group.add(road);

  const cityFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(480, 480),
    new THREE.MeshStandardMaterial({ color: '#060913', roughness: 0.85, metalness: 0.15 }),
  );
  cityFloor.rotation.x = -Math.PI / 2;
  cityFloor.position.set(0, -0.06, ROAD_CENTER_Z);
  group.add(cityFloor);

  for (const side of [-1, 1]) {
    const walk = new THREE.Mesh(new THREE.BoxGeometry(WALK_W, 0.28, ROAD_LEN), sidewalkMat);
    walk.position.set(side * (ROAD_W * 0.5 + WALK_W * 0.5), 0.14, ROAD_CENTER_Z);
    walk.receiveShadow = true;
    group.add(walk);

    // Swept architectural metallic curb profile
    const kerbPath = [[side * (ROAD_W * 0.5 + 0.04), 46], [side * (ROAD_W * 0.5 + 0.04), -182]];
    const kerb = new THREE.Mesh(
      sweep([[-0.12, 0], [0.12, 0], [0.12, 0.29], [-0.08, 0.29]], kerbPath, { y: 0 }),
      brushedAlumMat,
    );
    group.add(kerb);

    const glowStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.06, ROAD_LEN),
      side < 0 ? neonCyan : neonPink,
    );
    glowStrip.position.set(side * (ROAD_W * 0.5 + 0.02), 0.27, ROAD_CENTER_Z);
    group.add(glowStrip);
  }

  // =========================================================================
  // 4. INSTANCED KIT: STEPPED TOKYO SKYSCRAPERS, STREETLAMPS, KIOSKS, CONES
  // =========================================================================
  const kit = new Kit();
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  unitBox.translate(0, 0.5, 0);

  kit.def('towerGlass', unitBox, bldgGlassMat, { cast: false, receive: false });
  kit.def('towerTrim', unitBox, darkSteelMat, { cast: false, receive: false });
  kit.def('beaconRed', new THREE.SphereGeometry(0.24, 8, 8), neonRed, { cast: false, receive: false });

  // Tapered lathed streetlamp pole + curved top arm
  const poleGeo = lathe([[0.14, 0], [0.12, 0.4], [0.08, 6.2], [0.07, 6.45], [0, 6.45]], 10);
  kit.def('lampPost', poleGeo, darkSteelMat, { cast: false });
  kit.def('lampArm', new THREE.BoxGeometry(1.8, 0.12, 0.18), brushedAlumMat, { cast: false });
  kit.def('lampHeadCyan', new THREE.BoxGeometry(1.1, 0.09, 0.24), neonCyan, { cast: false });
  kit.def('lampHeadPink', new THREE.BoxGeometry(1.1, 0.09, 0.24), neonPink, { cast: false });

  const coneGeo = new THREE.ConeGeometry(2.6, 6.1, 16, 1, true);
  coneGeo.translate(0, -3.05, 0);
  kit.def('coneCyan', coneGeo, cyanConeMat, { cast: false, receive: false });
  kit.def('conePink', coneGeo, pinkConeMat, { cast: false, receive: false });

  // Sidewalk Japanese Cyber-Vending / Kiosk Booths for human scale
  const kioskGeo = new THREE.BoxGeometry(1.4, 2.2, 0.9);
  kioskGeo.translate(0, 1.1, 0);
  kit.def('kioskBody', kioskGeo, darkSteelMat, { cast: false });
  kit.def('kioskGlowC', new THREE.BoxGeometry(1.1, 1.15, 0.08), neonCyan, { cast: false });
  kit.def('kioskGlowP', new THREE.BoxGeometry(1.1, 1.15, 0.08), neonAmber, { cast: false });

  // Populate multi-tiered stepped Tokyo skyscraper canyon
  for (let z = 32; z >= -164; z -= 13) {
    for (const side of [-1, 1]) {
      const w = 7.8 + rand() * 4.2;
      const d = 9.2 + rand() * 3.0;
      const h = 18 + rand() * 26;
      const x = side * (16.8 + w * 0.5 + rand() * 1.4);

      // Architectural podium + main glass shaft + setback crown + rooftop mechanical box + spire
      kit.add('towerTrim', place(x, 0, z, 0, w + 0.5, 3.6, d + 0.5));
      kit.add('towerGlass', place(x, 3.6, z, 0, w, h - 3.6, d));
      kit.add('towerTrim', place(x, h, z, 0, w * 0.72, 2.2, d * 0.72));
      if (h > 30) {
        kit.add('towerTrim', place(x, h + 2.2, z, 0, 0.22, 6.5, 0.22));
        kit.add('beaconRed', place(x, h + 8.8, z));
      }

      // Second dramatic skyline silhouette behind front row
      const w2 = 12 + rand() * 9;
      const h2 = 34 + rand() * 44;
      const x2 = side * (34 + rand() * 18);
      kit.add('towerGlass', place(x2, 0, z - 5, 0, w2, h2, 13));
      kit.add('towerTrim', place(x2, h2, z - 5, 0, w2 * 0.55, 3.5, 7));
      if (h2 > 54) {
        kit.add('towerTrim', place(x2, h2 + 3.5, z - 5, 0, 0.28, 9, 0.28));
        kit.add('beaconRed', place(x2, h2 + 12.6, z - 5));
      }
    }

    // Streetlamps + volumetric light cones along both sidewalks
    kit.add('lampPost', place(-7.6, 0.26, z));
    kit.add('lampArm', place(-6.85, 6.45, z));
    kit.add('lampHeadCyan', place(-6.35, 6.38, z));
    kit.add('coneCyan', place(-6.35, 6.34, z));

    kit.add('lampPost', place(7.6, 0.26, z));
    kit.add('lampArm', place(6.85, 6.45, z));
    kit.add('lampHeadPink', place(6.35, 6.38, z));
    kit.add('conePink', place(6.35, 6.34, z));

    // Sidewalk vending kiosks spaced naturally between districts
    if (Math.abs(z) % 26 === 6) {
      kit.add('kioskBody', place(-12.2, 0.28, z, Math.PI / 2));
      kit.add('kioskGlowC', place(-11.72, 1.55, z, Math.PI / 2));
      kit.add('kioskBody', place(12.2, 0.28, z - 5, -Math.PI / 2));
      kit.add('kioskGlowP', place(11.72, 1.55, z - 5, -Math.PI / 2));
    }
  }

  // =========================================================================
  // 5. CYBER-TORII PROLOGUE GATE (z = 11), OVERHEAD ARCHES & CATENARY CABLES
  // =========================================================================
  {
    const gz = 11;
    // Two angled Torii pillars
    for (const side of [-1, 1]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 9.6, 12), darkSteelMat);
      col.position.set(side * 7.4, 4.8, gz);
      col.rotation.z = side * 0.04;
      group.add(col);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.12, 8.6, 0.12), side < 0 ? neonCyan : neonPink);
      trim.position.set(side * 7.02, 4.7, gz + 0.22);
      group.add(trim);
    }
    // Lower tie beam (nuki) + curved upper lintel (kasagi)
    const nuki = new THREE.Mesh(new THREE.BoxGeometry(16.6, 0.52, 0.56), darkSteelMat);
    nuki.position.set(0, 7.6, gz);
    group.add(nuki);
    const nukiGlow = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.1, 0.62), neonCyan);
    nukiGlow.position.set(0, 7.34, gz);
    group.add(nukiGlow);

    const kasagi = new THREE.Mesh(new THREE.BoxGeometry(18.8, 0.72, 0.92), darkSteelMat);
    kasagi.position.set(0, 9.5, gz);
    group.add(kasagi);
    const kasagiGlow = new THREE.Mesh(new THREE.BoxGeometry(17.8, 0.12, 0.98), neonPurple);
    kasagiGlow.position.set(0, 9.12, gz);
    group.add(kasagiGlow);

    // Central hovering cyber-gyroscope sculpture inside Torii portal
    const gyroGroup = new THREE.Group();
    gyroGroup.position.set(0, 5.2, gz);
    const outerRing = new THREE.Mesh(new THREE.TorusGeometry(2.75, 0.065, 14, 64), neonCyan);
    const midRing = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.055, 12, 56), brushedAlumMat);
    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.045, 12, 48), neonPurple);
    const coreCrystal = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 0), obsidianGlass);
    const coreWire = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.68, 0),
      new THREE.MeshBasicMaterial({ color: '#38bdf8', wireframe: true }),
    );
    gyroGroup.add(outerRing, midRing, innerRing, coreCrystal, coreWire);
    group.add(gyroGroup);

    animated.push((t) => {
      outerRing.rotation.z = t * 0.35;
      midRing.rotation.x = t * 0.45;
      midRing.rotation.y = t * 0.3;
      innerRing.rotation.z = -t * 0.6;
      innerRing.rotation.x = Math.sin(t * 0.8) * 0.45;
      coreCrystal.rotation.y = t * 0.8;
      coreWire.rotation.y = -t * 0.6;
      gyroGroup.position.y = 5.2 + Math.sin(t * 1.4) * 0.18;
    });
  }

  // Overhead steel street arches + sagging Shinjuku data/power cables
  const cableMat = new THREE.LineBasicMaterial({ color: '#1f2c4d', transparent: true, opacity: 0.7 });
  for (let z = -12; z >= -134; z -= 26) {
    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.48, 9.8, 0.62), darkSteelMat);
      leg.position.set(side * 7.6, 4.9, z);
      group.add(leg);
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(15.8, 0.58, 0.68), darkSteelMat);
    beam.position.set(0, 9.7, z);
    group.add(beam);

    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(14.0, 0.1, 0.2),
      Math.abs(z) % 52 === 12 ? neonCyan : neonPurple,
    );
    strip.position.set(0, 9.38, z);
    group.add(strip);

    // Sagging overhead catenary cables crossing street
    for (const hOff of [8.2, 8.7]) {
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(-14, hOff, z + 6),
        new THREE.Vector3(0, hOff - 1.15, z + 6),
        new THREE.Vector3(14, hOff, z + 6),
      );
      const lineGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(14));
      group.add(new THREE.Line(lineGeo, cableMat));
    }
  }

  // =========================================================================
  // 6. ELEVATED SKY-MONORAIL + ANIMATED CYBER HOVER-TRAFFIC CRUISERS
  // =========================================================================
  const railTrack = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.52, ROAD_LEN), darkSteelMat);
  railTrack.position.set(0, 12.8, ROAD_CENTER_Z);
  group.add(railTrack);

  const railGlow = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, ROAD_LEN), neonCyan);
  railGlow.position.set(0, 12.5, ROAD_CENTER_Z);
  group.add(railGlow);

  const train = new THREE.Group();
  for (let c = 0; c < 3; c++) {
    const car = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.48, 7.4), obsidianGlass);
    car.position.set(0, 13.85, c * 8.0);
    train.add(car);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.16, 7.0), neonCyan);
    stripe.position.set(0, 13.7, c * 8.0);
    train.add(stripe);
  }
  group.add(train);

  // 6 Sculpted Aerodynamic Wedge Cyber-Cruisers (shared extruded geometry + glowing thrusters!)
  const carProfile = new THREE.Shape();
  carProfile.moveTo(-2.2, 0.28);
  carProfile.lineTo(-2.15, 0.58);
  carProfile.lineTo(-1.15, 0.78);
  carProfile.lineTo(-0.35, 1.18);
  carProfile.lineTo(0.85, 1.16);
  carProfile.lineTo(1.75, 0.82);
  carProfile.lineTo(2.2, 0.76);
  carProfile.lineTo(2.15, 0.32);
  carProfile.lineTo(1.45, 0.24);
  carProfile.lineTo(-1.6, 0.24);
  carProfile.closePath();

  const carBodyGeo = new THREE.ExtrudeGeometry(carProfile, {
    depth: 1.72,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  carBodyGeo.translate(0, 0, -0.86);
  carBodyGeo.rotateY(Math.PI / 2); // align length along Z axis

  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.24, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelRimGeo = new THREE.TorusGeometry(0.22, 0.03, 8, 16);
  wheelRimGeo.rotateY(Math.PI / 2);

  const cruisers = [];
  for (let i = 0; i < 6; i++) {
    const dir = i % 2 === 0 ? -1 : 1; // -1 moves away (-Z), +1 comes toward (+Z)
    const laneX = dir < 0 ? -3.1 : 3.1;
    const car = new THREE.Group();

    const body = new THREE.Mesh(carBodyGeo, darkSteelMat);
    if (dir > 0) body.rotation.y = Math.PI;
    car.add(body);

    // Tinted glass windshield canopy strip
    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.32, 1.75), obsidianGlass);
    glass.position.set(0, 0.98, dir < 0 ? -0.1 : 0.1);
    car.add(glass);

    // 4 Cyberpunk glowing-rim wheels
    for (const wx of [-0.88, 0.88]) {
      for (const wz of [-1.28, 1.28]) {
        const w = new THREE.Mesh(wheelGeo, darkSteelMat);
        w.position.set(wx, 0.34, wz);
        car.add(w);
        const rim = new THREE.Mesh(wheelRimGeo, dir < 0 ? neonCyan : neonPink);
        rim.position.set(wx + (wx > 0 ? 0.13 : -0.13), 0.34, wz);
        car.add(rim);
      }
    }

    // Sleek full-width cyber headlight & crimson rear light-blade
    const head = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.08, 0.08), neonCyan);
    head.position.set(0, 0.56, dir < 0 ? -2.24 : 2.24);
    car.add(head);

    const tail = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.11, 0.08), neonRed);
    tail.position.set(0, 0.72, dir < 0 ? 2.24 : -2.24);
    car.add(tail);

    const under = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.04, 3.1), dir < 0 ? neonPurple : neonCyan);
    under.position.y = 0.2;
    car.add(under);

    car.position.set(laneX, 0, -150 + i * 32);
    group.add(car);
    cruisers.push({ mesh: car, dir, speed: 15 + (i % 3) * 4.5, offset: i * 36 });
  }

  // High-altitude Blade Runner flying skyline traffic streams (lightweight, shared meshes)
  const skyTraffic = [];
  const flyerGeo = new THREE.BoxGeometry(0.45, 0.18, 2.2);
  for (let i = 0; i < 12; i++) {
    const dir = i % 2 === 0 ? -1 : 1;
    const flyer = new THREE.Mesh(flyerGeo, dir < 0 ? neonCyan : neonPink);
    flyer.position.set((dir < 0 ? -1 : 1) * (10 + (i % 4) * 5), 22 + (i % 5) * 4.5, -160 + i * 18);
    group.add(flyer);
    skyTraffic.push({ mesh: flyer, dir, speed: 24 + (i % 4) * 6, offset: i * 19 });
  }

  animated.push((t) => {
    train.position.z = 38 - ((t * 15) % 218);
    for (const c of cruisers) {
      const span = 210;
      const dist = (t * c.speed + c.offset) % span;
      c.mesh.position.z = c.dir < 0 ? 35 - dist : -175 + dist;
    }
    for (const f of skyTraffic) {
      const dist = (t * f.speed + f.offset) % 230;
      f.mesh.position.z = f.dir < 0 ? 45 - dist : -185 + dist;
    }
  });

  // =========================================================================
  // 7. VERTICAL NEON BLADE SIGNS & CLICKABLE HOLOGRAPHIC DISTRICT BILLBOARDS
  // =========================================================================
  const verticalLabels = [
    { z: 3, side: -1, text: 'BANDUNG', sub: 'IDN', color: '#38bdf8' },
    { z: -9, side: 1, text: 'NEXTJS', sub: 'TSX', color: '#bb9af7' },
    { z: -34, side: -1, text: 'LARAVEL', sub: 'PHP', color: '#f472b6' },
    { z: -61, side: 1, text: 'FLUTTER', sub: 'DART', color: '#38bdf8' },
    { z: -88, side: -1, text: 'KOTLIN', sub: 'APP', color: '#10b981' },
    { z: -116, side: 1, text: 'DEV2026', sub: '22X', color: '#f59e0b' },
  ];
  verticalLabels.forEach((v) => {
    const tex = makeVerticalNeonTex(v.text, v.sub, v.color);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 1.05,
      roughness: 0.85,
    });
    const sign = new THREE.Mesh(new THREE.BoxGeometry(1.55, 6.8, 0.22), mat);
    sign.position.set(v.side * 9.8, 7.6, v.z);
    group.add(sign);
    // Steel mounting bracket connecting sign to building wall
    const arm = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.16, 0.16), darkSteelMat);
    arm.position.set(v.side * 11.7, 8.8, v.z);
    group.add(arm);
  });

  function addNeonBillboard(x, y, z, rotY, width, height, texConfig, accentMat, { grounded = true, repoName = null } = {}) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(width + 0.42, height + 0.42, 0.36), darkSteelMat);
    frame.position.set(x, y, z);
    frame.rotation.y = rotY;
    group.add(frame);

    if (grounded) {
      const legH = Math.max(y - height * 0.5, 0.8);
      for (const sx of [-width * 0.36, width * 0.36]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, legH, 0.28), darkSteelMat);
        leg.position.set(sx, -height * 0.5 - legH * 0.5 - 0.1, 0);
        frame.add(leg);
      }
      const cross = new THREE.Mesh(new THREE.BoxGeometry(width * 0.72, 0.16, 0.22), brushedAlumMat);
      cross.position.set(0, -height * 0.5 - Math.min(legH * 0.5, 1.0), 0);
      frame.add(cross);
    }

    const topBar = new THREE.Mesh(new THREE.BoxGeometry(width * 0.72, 0.08, 0.42), accentMat);
    topBar.position.set(0, height * 0.5 + 0.19, 0);
    frame.add(topBar);

    const botBar = new THREE.Mesh(new THREE.BoxGeometry(width * 0.72, 0.08, 0.42), accentMat);
    botBar.position.set(0, -height * 0.5 - 0.19, 0);
    frame.add(botBar);

    for (const sx of [-1, 1]) {
      const sideTrim = new THREE.Mesh(new THREE.BoxGeometry(0.08, height * 0.34, 0.42), accentMat);
      sideTrim.position.set(sx * (width * 0.5 + 0.19), 0, 0);
      frame.add(sideTrim);
    }

    const tex = makeDisplayTex(texConfig);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.82,
      roughness: 0.92,
      metalness: 0.0,
    });
    // Subtle animated holographic scanline shimmer on billboard screens
    mat.customProgramCacheKey = () => 'holo-billboard';
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = U.uTime;
      shader.fragmentShader = `uniform float uTime;\n` + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        {
          float scan = 0.96 + 0.04 * sin(vMapUv.y * 220.0 - uTime * 5.0);
          float sweepBand = smoothstep(0.96, 1.0, sin(vMapUv.y * 3.14159 - uTime * 0.9));
          totalEmissiveRadiance = totalEmissiveRadiance * scan + vec3(0.06, 0.12, 0.2) * sweepBand;
        }`,
      );
    };

    const face = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
    face.position.z = 0.19;
    if (repoName) {
      face.userData.repoName = repoName;
      clickables.push(face);
    }
    frame.add(face);

    const back = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
    back.position.z = -0.19;
    back.rotation.y = Math.PI;
    frame.add(back);
    return frame;
  }

  // District 01: Arcade Alley — Web Foundations
  addNeonBillboard(-9.2, 4.4, -16, 0.42, 4.8, 5.8, {
    eyebrow: 'CH.01 · 2024–2025',
    title: 'Web Foundations',
    accent: '#f59e0b',
    bg: '#120d1e',
    mode: 'code',
    lines: [
      { name: 'SMKCoding2024', tag: 'SCSS · Landing Page' },
      { name: 'cms_smkcoding', tag: 'Laravel · CMS' },
      { name: 'jadwal_puasa', tag: 'HTML5 · Countdown' },
      { name: 'profile-react', tag: 'React · First SPA' },
    ],
  }, neonAmber, { repoName: 'SMKCoding2024' });

  // District 02: Data Vault Crossing — Academic Systems + 3D Glowing Server Rack Towers
  addNeonBillboard(9.2, 4.6, -44, -0.42, 4.8, 5.8, {
    eyebrow: 'CH.02 · MID–LATE 2025',
    title: 'Civic & School Systems',
    accent: '#f472b6',
    bg: '#150c1f',
    mode: 'web',
    lines: [
      { name: 'Sistem_penilaian', tag: 'Laravel · Grading ★1' },
      { name: 'perpustakaan', tag: 'Laravel · Library' },
      { name: 'laravel-absensi', tag: 'Laravel · Gen 1' },
      { name: 'laravel-absen', tag: 'Laravel · Gen 2' },
    ],
  }, neonPink, { repoName: 'Sistem_penilaian-sekolah' });

  for (let s = 0; s < 3; s++) {
    const rack = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.4, 1.1), darkSteelMat);
    rack.position.set(11.8, 1.98, -40.5 - s * 2.1);
    group.add(rack);
    for (let led = 0; led < 4; led++) {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.1, 0.78),
        (s + led) % 2 === 0 ? neonPink : neonCyan,
      );
      strip.position.set(11.24, 0.9 + led * 0.72, -40.5 - s * 2.1);
      group.add(strip);
    }
  }

  // District 03: Prism Plaza — Next.js & TS Sprint
  {
    const prism = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 2.4, 8.2, 3), obsidianGlass);
    prism.position.set(-10.5, 4.38, -72);
    group.add(prism);

    const prismWire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 2.48, 8.25, 3),
      new THREE.MeshBasicMaterial({ color: '#38bdf8', wireframe: true, transparent: true, opacity: 0.65 }),
    );
    prismWire.position.copy(prism.position);
    group.add(prismWire);

    const cubes = [];
    for (let i = 0; i < 6; i++) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.45), i % 2 === 0 ? neonCyan : neonPurple);
      group.add(c);
      cubes.push(c);
    }
    animated.push((t) => {
      prism.rotation.y = t * 0.4;
      prismWire.rotation.y = t * 0.4;
      cubes.forEach((c, i) => {
        const a = t * 0.75 + (i / 6) * Math.PI * 2;
        c.position.set(-10.5 + Math.cos(a) * 3.1, 4.4 + Math.sin(t * 1.4 + i) * 0.85, -72 + Math.sin(a) * 3.1);
        c.rotation.set(t + i, t * 0.8, 0);
      });
    });

    addNeonBillboard(-8.6, 5.2, -67.5, 0.46, 4.6, 5.5, {
      eyebrow: 'CH.03 · JUL–AUG 2025',
      title: 'Next.js & TS Sprint',
      accent: '#38bdf8',
      bg: '#081326',
      mode: 'code',
      lines: [
        { name: 'project-akhir', tag: 'Next.js Capstone ★1' },
        { name: 'tugas8-nextjs', tag: 'Next.js · Module 8' },
        { name: 'nextjs-tugas6', tag: 'Next.js · Module 6' },
        { name: 'tugas1 → tugas5', tag: 'TypeScript Sprint' },
      ],
    }, neonCyan, { repoName: 'project-akhir' });
  }

  // District 04: Mobile Neon District — Flutter & Kotlin
  {
    const phoneSpecs = [
      { z: -97.5, y: 4.3, title: 'Pokedex-Flutter', sub: 'Dart · PokéAPI ★1', color: '#38bdf8', mat: neonCyan, repo: 'Pokedex-Flutter' },
      { z: -100.5, y: 5.1, title: 'kotlin-lms', sub: 'Kotlin · Native LMS', color: '#bb9af7', mat: neonPurple, repo: 'kotlin-lms' },
      { z: -103.5, y: 4.3, title: 'absen-flutter', sub: 'Flutter · Laravel', color: '#10b981', mat: neonEmerald, repo: 'absen-flutter' },
    ];
    const phones = [];
    phoneSpecs.forEach((spec, i) => {
      const b = addNeonBillboard(9.4 + (i === 1 ? -0.6 : 0.6), spec.y, spec.z, -0.55, 2.3, 4.2, {
        eyebrow: i === 1 ? 'ANDROID' : 'FLUTTER',
        title: spec.title,
        accent: spec.color,
        bg: '#091224',
        mode: 'mobile',
        lines: [
          { name: spec.title, tag: spec.sub },
          { name: 'Mobile App', tag: 'Clean Architecture' },
        ],
      }, spec.mat, { grounded: false, repoName: spec.repo });
      phones.push({ mesh: b, baseY: spec.y, phase: i * 1.9 });
    });
    animated.push((t) => {
      phones.forEach((p) => {
        p.mesh.position.y = p.baseY + Math.sin(t * 1.6 + p.phase) * 0.2;
      });
    });
  }

  // District 05: Citadel Flagship Terminus
  {
    for (const side of [-1, 1]) {
      const mega = new THREE.Mesh(new THREE.BoxGeometry(5.6, 26, 5.6), bldgGlassMat);
      mega.position.set(side * 6.9, 13, -142);
      group.add(mega);

      const crown = new THREE.Mesh(new THREE.BoxGeometry(4.0, 2.8, 4.0), darkSteelMat);
      crown.position.set(side * 6.9, 27.4, -142);
      group.add(crown);

      const neonFin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 26.4, 0.18), side < 0 ? neonCyan : neonPink);
      neonFin.position.set(side * 4.05, 13.2, -139.15);
      group.add(neonFin);
    }

    const skybridge = new THREE.Mesh(new THREE.BoxGeometry(9.4, 2.2, 3.6), obsidianGlass);
    skybridge.position.set(0, 14.0, -142);
    group.add(skybridge);

    const bridgeTrim = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.14, 3.8), neonPurple);
    bridgeTrim.position.set(0, 12.88, -142);
    group.add(bridgeTrim);

    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.4, 0), neonPurple);
    crystal.position.set(0, 18.2, -142);
    group.add(crystal);

    const crystalRing = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.06, 12, 48), neonCyan);
    crystalRing.position.copy(crystal.position);
    group.add(crystalRing);

    animated.push((t) => {
      crystal.rotation.y = t * 0.9;
      crystal.position.y = 18.2 + Math.sin(t * 1.7) * 0.3;
      crystalRing.rotation.x = Math.PI / 2 + Math.sin(t * 0.6) * 0.35;
      crystalRing.rotation.y = t * 0.5;
    });

    addNeonBillboard(0, 6.2, -135, 0, 6.6, 5.4, {
      eyebrow: 'CH.05 · MAY–NOV 2026',
      title: 'Flagship Full-Stack',
      accent: '#bb9af7',
      bg: '#0c0f24',
      mode: 'web',
      lines: [
        { name: 'absen', tag: 'Laravel + Flutter Suite' },
        { name: 'market01', tag: 'Laravel · JS Storefront' },
        { name: 'market', tag: 'PHP · E-Commerce Core' },
        { name: 'starfollowme', tag: '22 Public Repositories' },
      ],
    }, neonPurple, { repoName: 'absen' });
  }

  // =========================================================================
  // 8. ZERO-CPU GPU CYBERPUNK RAIN & FLOATING NEON BOKEH EMBERS
  // =========================================================================
  const rainCount = 260;
  const rainPos = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount; i++) {
    rainPos[i * 3] = (rand() - 0.5) * 40;
    rainPos[i * 3 + 1] = rand() * 24;
    rainPos[i * 3 + 2] = 28 - rand() * 185;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.PointsMaterial({
    color: '#7dd3fc',
    size: 0.13,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  rainMat.customProgramCacheKey = () => 'gpu-rain';
  rainMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = U.uTime;
    shader.vertexShader = `uniform float uTime;\n` + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       transformed.y = mod(transformed.y - uTime * 12.5, 24.0);`,
    );
  };
  group.add(new THREE.Points(rainGeo, rainMat));

  // Subtle neon shimmer
  animated.push((t) => {
    const pulse = 1 + Math.sin(t * 2.1) * 0.06;
    neonCyan.emissiveIntensity = 1.95 * pulse;
    neonPurple.emissiveIntensity = 1.95 * pulse;
    neonPink.emissiveIntensity = 1.9 * pulse;
    neonRed.emissiveIntensity = 1.8 + Math.sin(t * 4.5) * 0.7;
  });

  // Build all instanced geometry in just ~11 draw calls!
  kit.build(group);

  return {
    group,
    clickables,
    update(t) {
      for (let i = 0; i < animated.length; i++) animated[i](t);
    },
  };
}
