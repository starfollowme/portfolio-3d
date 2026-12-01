// Real-Time Multi-Mode GPU Shader Stage for Ide 5 (theme/ascii-shader-lab)
// 3 Live 60 FPS Render Modes:
//   1. 'ascii'     — Offscreen WebGLRenderTarget -> Fullscreen Quad GLSL Glyph Atlas ASCII Post-Shader
//   2. 'chrome'    — High-gloss Liquid Chrome / Iridescent PBR Metal with Custom Studio Softbox RoomEnvironment
//   3. 'wireframe' — Blueprint Architectural Technical Wireframe + Glowing Vertex Points + Calibration Reticle
// 3 Switchable Mathematical Sculptures: 'torus' | 'mobius' | 'icosa'

import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const GLYPH_RAMP = ' .:-=+*#%@';
const CHAR_COUNT = GLYPH_RAMP.length;

/**
 * Pre-renders a razor-sharp monospace glyph strip onto an offscreen CanvasTexture.
 * Re-draws automatically once webfont JetBrains Mono finishes loading.
 */
function createGlyphAtlas() {
  const cellW = 64;
  const cellH = 96;
  const canvas = document.createElement('canvas');
  canvas.width = cellW * CHAR_COUNT;
  canvas.height = cellH;
  const ctx = canvas.getContext('2d');

  const draw = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 66px "JetBrains Mono", "Consolas", "SFMono-Regular", monospace';
    for (let i = 0; i < CHAR_COUNT; i++) {
      const ch = GLYPH_RAMP[i];
      if (ch === ' ') continue;
      ctx.fillText(ch, i * cellW + cellW * 0.5, cellH * 0.53);
    }
  };

  draw();

  const tex = new THREE.CanvasTexture(canvas);
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      draw();
      tex.needsUpdate = true;
    });
  }

  return tex;
}

/**
 * Builds a sharp glowing radial dot sprite for Wireframe Vertex Points.
 */
function createPointSpriteTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(244, 248, 255, 1)');
  g.addColorStop(0.28, 'rgba(74, 222, 128, 0.92)');
  g.addColorStop(0.58, 'rgba(34, 211, 238, 0.35)');
  g.addColorStop(1, 'rgba(34, 211, 238, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a watertight volumetric Twisted Mobius Ribbon geometry (3 half-twists)
 * with outward smooth normals that catches dramatic studio highlights in both ASCII & Chrome modes.
 */
function createMobiusRibbonGeometry(majorR = 1.52, halfWidth = 0.56, halfThick = 0.14, uSegs = 200, vSegs = 28) {
  const positions = [];
  const indices = [];

  for (let i = 0; i <= uSegs; i++) {
    const u = (i / uSegs) * Math.PI * 2;
    const twist = 1.5 * u; // 3 half-twists -> sculptural trefoil mobius symmetry
    const cu = Math.cos(u);
    const su = Math.sin(u);
    const ct = Math.cos(twist);
    const st = Math.sin(twist);

    // Slight organic undulation in Y so the silhouette has sculptural depth
    const cy = Math.sin(u * 3.0) * 0.16;

    // Local frame: radial R, vertical U_y
    const rx = cu;
    const rz = su;

    for (let j = 0; j <= vSegs; j++) {
      const v = (j / vSegs) * Math.PI * 2;
      // Super-elliptical ribbon cross-section (flat blade with crisp beveled edges)
      const cv = Math.cos(v);
      const sv = Math.sin(v);
      const localW = Math.sign(cv) * Math.pow(Math.abs(cv), 0.72) * halfWidth;
      const localT = Math.sign(sv) * Math.pow(Math.abs(sv), 0.72) * halfThick;

      // Rotate cross-section by twist in the (radial, Y) plane
      const dr = localW * ct - localT * st;
      const dy = localW * st + localT * ct;

      const r = majorR + dr;
      positions.push(r * rx, cy + dy, r * rz);
    }
  }

  const stride = vSegs + 1;
  for (let i = 0; i < uSegs; i++) {
    for (let j = 0; j < vSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds an enhanced RoomEnvironment with dark studio walls and HDR cyan / ice-white / acid-mint
 * softbox strips for museum-grade high-contrast Liquid Chrome reflections.
 */
function createStudioEnvironment(renderer) {
  const envScene = new RoomEnvironment();

  // Deepen RoomEnvironment's diffuse box walls into dark obsidian studio panels
  // so chrome reflections have razor-sharp liquid-mercury contrast instead of flat gray!
  envScene.traverse((obj) => {
    if (obj.isMesh && obj.material && obj.material.isMeshStandardMaterial) {
      obj.material.color.set('#141923');
      obj.material.roughness = 0.85;
    }
  });

  const addSoftbox = (rgb, w, h, pos, rot) => {
    const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    mat.color.setRGB(rgb[0], rgb[1], rgb[2]);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.position.set(...pos);
    mesh.rotation.set(...rot);
    envScene.add(mesh);
  };

  // High-dynamic-range studio softbox light panels
  addSoftbox([4.2, 4.5, 5.0], 14, 3.6, [0, 10.5, 4.5], [Math.PI / 2.2, 0, 0]);
  addSoftbox([2.8, 3.6, 4.4], 4.2, 13, [10.5, 2.5, 4.5], [0, -Math.PI / 2.3, 0]);
  addSoftbox([0.5, 3.8, 4.6], 3.8, 12.5, [-10.5, 0.5, 3.5], [0, Math.PI / 2.2, 0]); // Electric cyan strip
  addSoftbox([0.8, 3.5, 1.9], 9.0, 2.0, [-2.5, 8.5, -8.5], [Math.PI / 3.2, 0.25, 0]); // Acid-mint edge
  addSoftbox([1.4, 2.4, 3.6], 11, 2.2, [3.0, -5.5, 6.0], [-Math.PI / 2.8, 0, 0]);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(envScene, 0.032);
  pmrem.dispose();
  envScene.dispose();
  return envRT;
}

const ASCII_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const ASCII_FRAG = /* glsl */ `
precision highp float;

uniform sampler2D uSceneTex;
uniform sampler2D uGlyphAtlas;
uniform vec2 uResolution;
uniform vec2 uCellSize;
uniform vec2 uMouse;
uniform float uTime;
uniform float uCharCount;
uniform float uScrollDim;
uniform vec2 uSculptureCenter;

varying vec2 vUv;

void main() {
  vec2 fragCoord = gl_FragCoord.xy;
  vec2 cellPx = uCellSize;
  vec2 cellIdx = floor(fragCoord / cellPx);
  vec2 localUV = fract(fragCoord / cellPx);
  vec2 sampleUV = (cellIdx + 0.5) * cellPx / uResolution;

  // Base Obsidian Ink background (#07080a)
  vec3 bg = vec3(0.0275, 0.0314, 0.0392);

  float aspect = uResolution.x / max(uResolution.y, 1.0);

  // Subtle ambient phosphor aura centered behind the 3D sculpture
  vec2 dCenter = (sampleUV - uSculptureCenter) * vec2(aspect, 1.0);
  float aura = exp(-dot(dCenter, dCenter) * 4.2);
  bg += vec3(0.012, 0.046, 0.062) * aura * uScrollDim;

  // Cursor spotlight proximity
  vec2 dMouse = (sampleUV - uMouse) * vec2(aspect, 1.0);
  float cursorSpot = exp(-dot(dMouse, dMouse) * 18.0);

  vec4 src = texture2D(uSceneTex, sampleUV);

  // Safe inner UV inside each glyph tile so neighboring chars never bleed
  vec2 safeLocal = vec2(mix(0.04, 0.96, localUV.x), mix(0.02, 0.98, localUV.y));

  if (src.a < 0.035) {
    // Empty architectural field: subtle Japanese coordinate micro-markers & faint cursor wake
    bool isCross = (mod(cellIdx.x, 8.0) < 0.5) && (mod(cellIdx.y, 5.0) < 0.5);
    bool isDot = (mod(cellIdx.x + 4.0, 8.0) < 0.5) && (mod(cellIdx.y + 2.0, 5.0) < 0.5);

    if (isCross || isDot || cursorSpot > 0.28) {
      float bgChar = isCross ? 5.0 : (cursorSpot > 0.42 ? 2.0 : 1.0); // '+' or ':' or '.'
      vec2 atlasUV = vec2((bgChar + safeLocal.x) / uCharCount, safeLocal.y);
      float mask = texture2D(uGlyphAtlas, atlasUV).a;
      float alpha = isCross ? 0.13 : (isDot ? 0.075 : cursorSpot * 0.24);
      vec3 markerCol = mix(vec3(0.24, 0.44, 0.55), vec3(0.133, 0.827, 0.933), cursorSpot);
      bg = mix(bg, markerCol, mask * alpha * uScrollDim);
    }

    gl_FragColor = vec4(bg, 1.0);
    return;
  }

  // Compute perceptual luminance of the lit 3D sculpture cell
  float rawLum = dot(src.rgb, vec3(0.299, 0.587, 0.114));
  // Expand dynamic range cleanly so dark folds show . : - and specular ridges ignite # % @
  float lum = smoothstep(0.02, 0.94, pow(clamp(rawLum * 1.16, 0.0, 1.0), 0.86));
  float energy = clamp(lum + cursorSpot * 0.16, 0.10, 0.999);

  // Map energy [0.10 .. 0.999] -> glyph index [1 .. uCharCount-1] (never blank on silhouette)
  float idx = clamp(floor(energy * uCharCount), 1.0, uCharCount - 1.0);

  vec2 atlasUV = vec2((idx + safeLocal.x) / uCharCount, safeLocal.y);
  float glyphAlpha = texture2D(uGlyphAtlas, atlasUV).a;

  // Phosphor Ice-White + Electric Cyan + Acid-Mint depth grading
  vec3 cShadow = vec3(0.145, 0.495, 0.610); // deep slate-cyan
  vec3 cCyan   = vec3(0.133, 0.827, 0.933); // #22d3ee electric cyan
  vec3 cMint   = vec3(0.290, 0.871, 0.502); // #4ade80 acid-mint telemetry
  vec3 cWhite  = vec3(0.957, 0.969, 0.985); // #f4f7fb phosphor ice-white

  vec3 glyphCol = mix(cShadow, cCyan, smoothstep(0.08, 0.48, energy));
  glyphCol = mix(glyphCol, cWhite, smoothstep(0.46, 0.88, energy));

  // Infuse subtle acid-mint edge energy where the green studio kicker light or cursor hits
  float greenBias = clamp((src.g - src.r) * 2.8, 0.0, 1.0);
  glyphCol = mix(glyphCol, cMint, clamp(greenBias * 0.55 + cursorSpot * 0.32, 0.0, 0.72));

  // Subtle horizontal phosphor scanline texture
  float scan = 0.945 + 0.055 * sin(fragCoord.y * 1.5707);

  // Faint luminous cell underglow + razor-sharp foreground glyph
  vec3 cellGlow = bg + glyphCol * (0.095 * energy * energy) * uScrollDim;
  vec3 finalCol = mix(cellGlow, glyphCol * scan * uScrollDim, glyphAlpha);

  gl_FragColor = vec4(finalCol, 1.0);
}
`;

export function createAsciiStage(
  canvas,
  { initialMode = 'ascii', initialShape = 'torus', reducedMotion = false, onTelemetry = null } = {},
) {
  const validModes = ['ascii', 'chrome', 'wireframe'];
  const validShapes = ['torus', 'mobius', 'icosa'];
  let mode = validModes.includes(initialMode) ? initialMode : 'ascii';
  let shape = validShapes.includes(initialShape) ? initialShape : 'torus';

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.setClearColor('#07080a', 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const getDpr = () => Math.min(window.devicePixelRatio || 1, 2);

  // Main 3D Scene
  const scene = new THREE.Scene();
  const envRT = createStudioEnvironment(renderer);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 1.0;

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 80);
  camera.position.set(0, 0.1, 7.15);

  // ---- Studio Lighting Rig (tuned for both ASCII chiaroscuro and Chrome PBR)
  const ambientLight = new THREE.AmbientLight('#b8d4ee', 0.18);
  scene.add(ambientLight);

  const keyLight = new THREE.DirectionalLight('#ffffff', 3.4);
  keyLight.position.set(4.8, 6.2, 5.8);
  scene.add(keyLight);

  const cyanRim = new THREE.DirectionalLight('#22d3ee', 2.1);
  cyanRim.position.set(-5.6, -2.4, 3.2);
  scene.add(cyanRim);

  const mintKicker = new THREE.DirectionalLight('#4ade80', 1.9);
  mintKicker.position.set(0.6, 5.2, -4.8);
  scene.add(mintKicker);

  const backFill = new THREE.PointLight('#38bdf8', 9.0, 18, 1.6);
  backFill.position.set(2.2, -2.4, -3.5);
  scene.add(backFill);

  // ---- Materials per Mode
  const matAsciiCore = new THREE.MeshStandardMaterial({
    color: '#edf6ff',
    roughness: 0.28,
    metalness: 0.32,
    envMapIntensity: 0.45,
  });

  const matAsciiRing = new THREE.MeshStandardMaterial({
    color: '#9eeeff',
    emissive: '#114d60',
    emissiveIntensity: 0.65,
    roughness: 0.3,
    metalness: 0.25,
  });

  const matAsciiSat = new THREE.MeshStandardMaterial({
    color: '#f4fffb',
    emissive: '#1e6b58',
    emissiveIntensity: 0.72,
    roughness: 0.22,
    metalness: 0.25,
  });

  const matChromeCore = new THREE.MeshPhysicalMaterial({
    color: '#f0f5ff',
    metalness: 1.0,
    roughness: 0.065,
    envMapIntensity: 2.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    iridescence: 0.92,
    iridescenceIOR: 1.38,
    iridescenceThicknessRange: [140, 500],
  });

  const matChromeRing = new THREE.MeshPhysicalMaterial({
    color: '#b4c6dc',
    metalness: 0.98,
    roughness: 0.14,
    envMapIntensity: 1.65,
    iridescence: 0.45,
  });

  const matChromeSat = new THREE.MeshPhysicalMaterial({
    color: '#dcf7ff',
    metalness: 1.0,
    roughness: 0.08,
    envMapIntensity: 2.1,
    iridescence: 0.85,
  });

  const matWireOcclusion = new THREE.MeshBasicMaterial({
    color: '#07090d',
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });

  const matWireLines = new THREE.MeshBasicMaterial({
    color: '#22d3ee',
    wireframe: true,
    transparent: true,
    opacity: 0.56,
  });

  const matWireRing = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    wireframe: true,
    transparent: true,
    opacity: 0.45,
  });

  const pointSprite = createPointSpriteTexture();
  const matWirePoints = new THREE.PointsMaterial({
    color: '#4ade80',
    size: 0.055,
    map: pointSprite,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  });

  // ---- Geometries (3 Switchable Mathematical Sculptures)
  const geometries = {
    torus: new THREE.TorusKnotGeometry(1.35, 0.42, 180, 32, 2, 3),
    mobius: createMobiusRibbonGeometry(1.52, 0.56, 0.15, 190, 26),
    icosa: new THREE.IcosahedronGeometry(1.56, 2),
  };

  // Secondary inner crystal for Icosa Core
  const icosaInnerGeo = new THREE.OctahedronGeometry(0.84, 0);

  // ---- Root Rig & Sculpture Assembly
  const rig = new THREE.Group();
  scene.add(rig);

  const sculptureSpin = new THREE.Group();
  rig.add(sculptureSpin);

  const coreMesh = new THREE.Mesh(geometries[shape], matAsciiCore);
  sculptureSpin.add(coreMesh);

  // Wireframe overlay + glowing vertex cloud (active in wireframe mode)
  const coreWireMesh = new THREE.Mesh(geometries[shape], matWireLines);
  coreWireMesh.visible = false;
  sculptureSpin.add(coreWireMesh);

  const corePoints = new THREE.Points(geometries[shape], matWirePoints);
  corePoints.visible = false;
  sculptureSpin.add(corePoints);

  const icosaInnerMesh = new THREE.Mesh(icosaInnerGeo, matChromeCore);
  icosaInnerMesh.visible = shape === 'icosa';
  sculptureSpin.add(icosaInnerMesh);

  // ---- Orbiting Precision Rings
  const ringGroup = new THREE.Group();
  rig.add(ringGroup);

  const ringGeo1 = new THREE.TorusGeometry(2.38, 0.024, 16, 160);
  const ringGeo2 = new THREE.TorusGeometry(2.74, 0.017, 16, 180);

  const ring1 = new THREE.Mesh(ringGeo1, matAsciiRing);
  ring1.rotation.set(Math.PI * 0.34, Math.PI * 0.12, 0);
  ringGroup.add(ring1);

  const ring2 = new THREE.Mesh(ringGeo2, matAsciiRing);
  ring2.rotation.set(-Math.PI * 0.28, Math.PI * 0.42, Math.PI * 0.16);
  ringGroup.add(ring2);

  // Precision hairline blueprint calibration cage (subtle in Chrome, crisp in Wireframe)
  const blueprintGroup = new THREE.Group();
  rig.add(blueprintGroup);
  const tickPts = [];
  const bpR = 2.95;
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const len = i % 6 === 0 ? 0.18 : 0.07;
    tickPts.push(
      Math.cos(a) * bpR, Math.sin(a) * bpR, 0,
      Math.cos(a) * (bpR + len), Math.sin(a) * (bpR + len), 0,
    );
  }
  // Orthogonal axis crosshairs
  const ax = 3.35;
  tickPts.push(-ax, 0, 0, -2.55, 0, 0, 2.55, 0, 0, ax, 0, 0);
  tickPts.push(0, -ax, 0, 0, -2.55, 0, 0, 2.55, 0, 0, ax, 0);
  const bpGeo = new THREE.BufferGeometry();
  bpGeo.setAttribute('position', new THREE.Float32BufferAttribute(tickPts, 3));
  const bpMat = new THREE.LineBasicMaterial({
    color: '#22d3ee',
    transparent: true,
    opacity: 0.34,
  });
  const blueprintLines = new THREE.LineSegments(bpGeo, bpMat);
  blueprintLines.rotation.set(0.18, -0.22, 0);
  blueprintGroup.add(blueprintLines);

  // Subtle ambient background telemetry dust (shown in Chrome & Wireframe modes)
  const starCount = 160;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const r = 3.8 + ((i * 7919) % 100) * 0.055;
    const theta = ((i * 104729) % 360) * (Math.PI / 180);
    const phi = (((i * 224737) % 160) - 80) * (Math.PI / 180);
    starPos[i * 3] = r * Math.cos(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.sin(phi);
    starPos[i * 3 + 2] = r * Math.cos(phi) * Math.sin(theta) - 1.2;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: '#7dd3fc',
    size: 0.036,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const bgStars = new THREE.Points(starGeo, starMat);
  scene.add(bgStars);

  // ---- Floating Polyhedral Satellites
  const satGroup = new THREE.Group();
  rig.add(satGroup);
  const satGeoOct = new THREE.OctahedronGeometry(0.18, 0);
  const satGeoIco = new THREE.IcosahedronGeometry(0.14, 0);
  const satellites = [];
  for (let i = 0; i < 6; i++) {
    const mesh = new THREE.Mesh(i % 2 === 0 ? satGeoOct : satGeoIco, matAsciiSat);
    const orbitR = 2.25 + (i % 3) * 0.32;
    const phase = (i / 6) * Math.PI * 2;
    const tilt = (i % 2 === 0 ? 1 : -1) * (0.42 + (i % 3) * 0.22);
    const speed = 0.28 + (i % 3) * 0.11;
    satGroup.add(mesh);
    satellites.push({ mesh, orbitR, phase, tilt, speed });
  }

  // ---- Offscreen WebGLRenderTarget + Fullscreen ASCII Post-Process Quad
  const glyphAtlas = createGlyphAtlas();
  let rt = new THREE.WebGLRenderTarget(1, 1, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    format: THREE.RGBAFormat,
  });

  const postScene = new THREE.Scene();
  const postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const asciiUniforms = {
    uSceneTex: { value: rt.texture },
    uGlyphAtlas: { value: glyphAtlas },
    uResolution: { value: new THREE.Vector2(1440, 900) },
    uCellSize: { value: new THREE.Vector2(10, 15) },
    uMouse: { value: new THREE.Vector2(0.72, 0.52) },
    uTime: { value: 0 },
    uCharCount: { value: CHAR_COUNT },
    uScrollDim: { value: 1.0 },
    uSculptureCenter: { value: new THREE.Vector2(0.72, 0.5) },
  };

  const postMat = new THREE.ShaderMaterial({
    uniforms: asciiUniforms,
    vertexShader: ASCII_VERT,
    fragmentShader: ASCII_FRAG,
    depthTest: false,
    depthWrite: false,
  });

  const postQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat);
  postScene.add(postQuad);

  // ---- Apply Mode & Shape State
  function applyModeMaterials() {
    const isAscii = mode === 'ascii';
    const isChrome = mode === 'chrome';
    const isWire = mode === 'wireframe';

    if (isAscii) {
      coreMesh.material = matAsciiCore;
      icosaInnerMesh.material = matAsciiSat;
      ring1.material = matAsciiRing;
      ring2.material = matAsciiRing;
      satellites.forEach((s) => (s.mesh.material = matAsciiSat));
      coreWireMesh.visible = false;
      corePoints.visible = false;
      blueprintGroup.visible = false;
      bgStars.visible = false;
      scene.environmentIntensity = 0.45;
      keyLight.intensity = 3.6;
      cyanRim.intensity = 2.2;
      mintKicker.intensity = 2.1;
      ambientLight.intensity = 0.16;
      renderer.toneMappingExposure = 1.12;
    } else if (isChrome) {
      coreMesh.material = matChromeCore;
      icosaInnerMesh.material = matChromeSat;
      ring1.material = matChromeRing;
      ring2.material = matChromeRing;
      satellites.forEach((s) => (s.mesh.material = matChromeSat));
      coreWireMesh.visible = false;
      corePoints.visible = false;
      blueprintGroup.visible = true;
      bpMat.opacity = 0.16;
      bgStars.visible = true;
      starMat.opacity = 0.36;
      scene.environmentIntensity = 1.25;
      keyLight.intensity = 2.8;
      cyanRim.intensity = 2.0;
      mintKicker.intensity = 1.6;
      ambientLight.intensity = 0.25;
      renderer.toneMappingExposure = 1.18;
    } else if (isWire) {
      coreMesh.material = matWireOcclusion;
      icosaInnerMesh.material = matWireLines;
      ring1.material = matWireRing;
      ring2.material = matWireRing;
      satellites.forEach((s) => (s.mesh.material = matWireLines));
      coreWireMesh.visible = true;
      corePoints.visible = true;
      blueprintGroup.visible = true;
      bpMat.opacity = 0.44;
      bgStars.visible = true;
      starMat.opacity = 0.55;
      scene.environmentIntensity = 0.3;
      keyLight.intensity = 1.8;
      cyanRim.intensity = 1.5;
      mintKicker.intensity = 1.2;
      ambientLight.intensity = 0.2;
      renderer.toneMappingExposure = 1.05;
    }
  }

  function applyShapeGeometry() {
    const geo = geometries[shape];
    coreMesh.geometry = geo;
    coreWireMesh.geometry = geo;
    corePoints.geometry = geo;
    icosaInnerMesh.visible = shape === 'icosa';
    // Harmonize visual scale per sculpture
    const s = shape === 'icosa' ? 1.02 : shape === 'mobius' ? 1.04 : 0.96;
    sculptureSpin.scale.setScalar(s);
  }

  // ---- Responsive Layout & Resize Handling
  let width = 1440;
  let height = 900;
  let isDesktop = true;

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    isDesktop = width >= 960;
    const dpr = getDpr();

    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    camera.aspect = width / Math.max(height, 1);
    camera.updateProjectionMatrix();

    const rtW = Math.max(1, Math.floor(width * dpr));
    const rtH = Math.max(1, Math.floor(height * dpr));
    rt.setSize(rtW, rtH);

    asciiUniforms.uResolution.value.set(rtW, rtH);
    // Razor-sharp 10x15 CSS px monospace cells (scaled cleanly by DPR)
    const cssCellW = isDesktop ? 10.0 : 9.0;
    const cssCellH = isDesktop ? 15.0 : 13.5;
    asciiUniforms.uCellSize.value.set(cssCellW * dpr, cssCellH * dpr);

    // Asymmetric Japanese Editorial placement: sculpture breathes cleanly on the right
    if (isDesktop) {
      rig.position.set(1.62, 0.02, 0);
      rig.scale.setScalar(1.0);
      asciiUniforms.uSculptureCenter.value.set(0.71, 0.5);
    } else {
      rig.position.set(0, 0.35, -0.75);
      rig.scale.setScalar(0.8);
      asciiUniforms.uSculptureCenter.value.set(0.5, 0.58);
    }
  }

  // ---- Interactive Cursor Tracking + Direct Drag-to-Orbit
  const pointer = { x: 0.72, y: 0.52, tx: 0.72, ty: 0.52 };
  const drag = { active: false, lastX: 0, lastY: 0, rotX: 0.16, rotY: -0.32, targetX: 0.16, targetY: -0.32 };
  let scrollProgress = 0;

  const onPointerMove = (e) => {
    const nx = e.clientX / Math.max(window.innerWidth, 1);
    const ny = 1.0 - e.clientY / Math.max(window.innerHeight, 1);
    pointer.tx = nx;
    pointer.ty = ny;

    if (drag.active) {
      const dx = e.clientX - drag.lastX;
      const dy = e.clientY - drag.lastY;
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;
      drag.targetY += dx * 0.0085;
      drag.targetX = Math.max(-1.25, Math.min(1.25, drag.targetX + dy * 0.0065));
    }
  };

  const onPointerUp = () => {
    drag.active = false;
  };

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerup', onPointerUp, { passive: true });
  window.addEventListener('pointercancel', onPointerUp, { passive: true });
  window.addEventListener('resize', resize, { passive: true });

  function attachDragZone(el) {
    if (!el) return () => {};
    const onDown = (e) => {
      if (e.target.closest('button, a, input')) return;
      drag.active = true;
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;
      el.classList.add('is-dragging');
    };
    const onEnd = () => el.classList.remove('is-dragging');
    el.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onEnd);
    return () => {
      el.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onEnd);
    };
  }

  // ---- Initial State Setup
  applyShapeGeometry();
  applyModeMaterials();
  resize();

  // ---- Animation Loop (60 FPS, auto-pauses when tab hidden)
  let rafId = 0;
  let lastNow = performance.now();
  let elapsed = 1.35; // Start at a photogenic angle right on frame 1!
  let fpsAccum = 0;
  let fpsFrames = 0;
  let lastTelemetry = 0;
  let disposed = false;

  function renderFrame(dt) {
    if (!reducedMotion) {
      elapsed += dt;
    }

    // Smooth cursor + drag damping
    const k = Math.min(1, dt * 6.5);
    pointer.x += (pointer.tx - pointer.x) * k;
    pointer.y += (pointer.ty - pointer.y) * k;
    drag.rotX += (drag.targetX - drag.rotX) * Math.min(1, dt * 8.0);
    drag.rotY += (drag.targetY - drag.rotY) * Math.min(1, dt * 8.0);

    asciiUniforms.uMouse.value.set(pointer.x, pointer.y);
    asciiUniforms.uTime.value = elapsed;

    // Gentle dimming as user scrolls past the Hero section so editorial content stays crystal clear
    const dimTarget = 1.0 - Math.min(scrollProgress * 1.45, 0.68);
    asciiUniforms.uScrollDim.value = dimTarget;

    // Sculpture pose: graceful continuous spin + pointer tilt + user drag orbit
    const hoverTiltX = (pointer.y - 0.5) * 0.42;
    const hoverTiltY = (pointer.x - 0.5) * 0.55;

    sculptureSpin.rotation.x = drag.rotX + hoverTiltX + Math.sin(elapsed * 0.36) * 0.22;
    sculptureSpin.rotation.y = drag.rotY + hoverTiltY + elapsed * 0.28;
    sculptureSpin.rotation.z = Math.cos(elapsed * 0.24) * 0.14;

    if (shape === 'icosa') {
      icosaInnerMesh.rotation.y = -elapsed * 0.65;
      icosaInnerMesh.rotation.x = elapsed * 0.42;
    }

    // Gyroscopic rings counter-orbit
    ring1.rotation.z = elapsed * 0.22;
    ring1.rotation.x = Math.PI * 0.34 + Math.sin(elapsed * 0.3) * 0.14 + hoverTiltX * 0.35;
    ring2.rotation.z = -elapsed * 0.16;
    ring2.rotation.y = Math.PI * 0.42 + Math.cos(elapsed * 0.25) * 0.15 + hoverTiltY * 0.35;

    blueprintLines.rotation.z = -elapsed * 0.08;

    // Orbiting polyhedral satellites
    for (let i = 0; i < satellites.length; i++) {
      const s = satellites[i];
      const a = s.phase + elapsed * s.speed;
      s.mesh.position.set(
        Math.cos(a) * s.orbitR,
        Math.sin(a) * s.orbitR * Math.sin(s.tilt),
        Math.sin(a) * s.orbitR * Math.cos(s.tilt),
      );
      s.mesh.rotation.x = elapsed * 0.8 + i;
      s.mesh.rotation.y = elapsed * 0.65 + i * 0.7;
    }

    // Subtle vertical breath & scroll parallax
    const baseX = isDesktop ? 1.62 : 0;
    const baseY = isDesktop ? 0.02 : 0.35;
    rig.position.x = baseX + scrollProgress * (isDesktop ? 0.45 : 0);
    rig.position.y = baseY + Math.sin(elapsed * 0.75) * 0.08 - scrollProgress * 0.35;
    rig.position.z = (isDesktop ? 0 : -0.75) - scrollProgress * 1.15;

    // Dim canvas slightly via opacity in direct-render modes (Chrome / Wireframe) on deep scroll
    if (mode === 'ascii') {
      canvas.style.opacity = '1';
      // Pass 1: Render lit 3D scene to transparent offscreen RenderTarget
      renderer.setRenderTarget(rt);
      renderer.setClearColor(0x000000, 0);
      renderer.clear(true, true, true);
      renderer.render(scene, camera);

      // Pass 2: Render Fullscreen ASCII Glyph Post-Shader to screen
      renderer.setRenderTarget(null);
      renderer.setClearColor('#07080a', 1);
      renderer.render(postScene, postCamera);
    } else {
      canvas.style.opacity = String(Math.max(0.28, dimTarget).toFixed(3));
      renderer.setRenderTarget(null);
      renderer.setClearColor('#07080a', 1);
      renderer.clear(true, true, true);
      renderer.render(scene, camera);
    }
  }

  function tick(now) {
    if (disposed) return;
    rafId = requestAnimationFrame(tick);
    if (document.hidden) {
      lastNow = now;
      return;
    }
    const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
    lastNow = now;

    renderFrame(dt);

    if (onTelemetry) {
      fpsAccum += 1 / dt;
      fpsFrames += 1;
      if (now - lastTelemetry > 420) {
        const avgFps = Math.min(120, Math.round(fpsAccum / Math.max(fpsFrames, 1)));
        onTelemetry({
          fps: avgFps,
          mode,
          shape,
          rotDeg: Math.round(((sculptureSpin.rotation.y * 180) / Math.PI) % 360),
        });
        fpsAccum = 0;
        fpsFrames = 0;
        lastTelemetry = now;
      }
    }
  }

  // Render frame 1 synchronously so headless capture & first paint are instant
  renderFrame(0.016);
  rafId = requestAnimationFrame(tick);

  return {
    setMode(nextMode) {
      if (!validModes.includes(nextMode)) return;
      mode = nextMode;
      applyModeMaterials();
      renderFrame(0.001);
    },
    setShape(nextShape) {
      if (!validShapes.includes(nextShape)) return;
      shape = nextShape;
      applyShapeGeometry();
      renderFrame(0.001);
    },
    getMode: () => mode,
    getShape: () => shape,
    setScrollProgress(p) {
      scrollProgress = Math.max(0, Math.min(1, p));
    },
    attachDragZone,
    dispose() {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('resize', resize);
      rt.dispose();
      envRT.dispose();
      glyphAtlas.dispose();
      pointSprite.dispose();
      Object.values(geometries).forEach((g) => g.dispose());
      icosaInnerGeo.dispose();
      ringGeo1.dispose();
      ringGeo2.dispose();
      satGeoOct.dispose();
      satGeoIco.dispose();
      bpGeo.dispose();
      starGeo.dispose();
      postQuad.geometry.dispose();
      postMat.dispose();
      renderer.dispose();
    },
  };
}
