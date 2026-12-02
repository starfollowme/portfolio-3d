// Bruno Simon-inspired Drivable 3D Mini-World Island Playground for Muhammad Irham Bachtiar (@starfollowme)
// Upgraded via /3d:
// - Sculpted Terracotta Island + Custom GLSL Stylized Ocean & Shoreline Foam Shader
// - RoomEnvironment PMREM PBR reflections on Cobalt Cyber-Rover, glass windshield & monuments
// - Drag-to-Orbit + Scroll-Wheel Zoom + Click-to-Drive Autopilot Waypoint + Per-Project 3D Warps
// - Giant Physics Soccer Ball + 3D Goal Post with Confetti Celebration + Spinning Windmill
// - Fixed Signpost geometry & clickability, road labels, shortest-angle warp, and sloped ramp physics

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { canvasTex, rng } from './kit.js';

export const ISLAND_HALF = 35.5;
const DRIVE_LIMIT = 33.2;

export const ZONE_WARPS = {
  spawn: { x: 0.4, z: 4.2, heading: 0.18, label: { id: 'Spawn Plaza', en: 'Spawn Plaza' } },
  projects: { x: 0.4, z: -8.6, heading: 0.0, label: { id: 'Galeri Proyek', en: 'Projects Gallery' } },
  memes: { x: -20.95, z: -12.95, heading: 0.36, label: { id: 'Museum Meme +62', en: '+62 Meme Museum' } },
  skills: { x: 21.4, z: 2.0, heading: -Math.PI * 0.48, label: { id: 'Taman Keahlian', en: 'Skills Park' } },
  about: { x: -19.2, z: 2.5, heading: Math.PI * 0.48, label: { id: 'Hub Tentang & SMKN 11', en: 'About & Studio Hub' } },
  archive: { x: -7.6, z: 22.6, heading: Math.PI, label: { id: 'Garasi 22 Repo', en: '22-Repo Garage' } },
  contact: { x: 7.6, z: 22.4, heading: Math.PI, label: { id: 'Kotak Pos & Kontak', en: 'Contact Postbox' } },
};

function shortAngleDist(a0, a1) {
  const max = Math.PI * 2;
  const da = (a1 - a0) % max;
  return ((2 * da) % max) - da;
}

// =========================================================================
// PROCEDURAL 3D GEOMETRIC BLOCK LETTERS ("IRHAM")
// =========================================================================
function createBlockLetterShape(char) {
  const s = new THREE.Shape();
  if (char === 'I') {
    s.moveTo(0, 0);
    s.lineTo(0.68, 0);
    s.lineTo(0.68, 2.28);
    s.lineTo(0, 2.28);
    s.closePath();
    return { shape: s, width: 0.68 };
  }
  if (char === 'R') {
    s.moveTo(0, 0);
    s.lineTo(0.58, 0);
    s.lineTo(0.58, 0.88);
    s.lineTo(0.86, 0.88);
    s.lineTo(1.26, 0);
    s.lineTo(1.9, 0);
    s.lineTo(1.42, 0.98);
    s.lineTo(1.7, 1.2);
    s.lineTo(1.78, 1.62);
    s.lineTo(1.56, 2.1);
    s.lineTo(1.08, 2.28);
    s.lineTo(0, 2.28);
    s.closePath();

    const hole = new THREE.Path();
    hole.moveTo(0.58, 1.32);
    hole.lineTo(0.58, 1.78);
    hole.lineTo(1.02, 1.78);
    hole.lineTo(1.18, 1.66);
    hole.lineTo(1.18, 1.44);
    hole.lineTo(1.02, 1.32);
    hole.closePath();
    s.holes.push(hole);
    return { shape: s, width: 1.9 };
  }
  if (char === 'H') {
    s.moveTo(0, 0);
    s.lineTo(0.58, 0);
    s.lineTo(0.58, 0.88);
    s.lineTo(1.26, 0.88);
    s.lineTo(1.26, 0);
    s.lineTo(1.84, 0);
    s.lineTo(1.84, 2.28);
    s.lineTo(1.26, 2.28);
    s.lineTo(1.26, 1.42);
    s.lineTo(0.58, 1.42);
    s.lineTo(0.58, 2.28);
    s.lineTo(0, 2.28);
    s.closePath();
    return { shape: s, width: 1.84 };
  }
  if (char === 'A') {
    s.moveTo(0, 0);
    s.lineTo(0.6, 0);
    s.lineTo(0.76, 0.52);
    s.lineTo(1.38, 0.52);
    s.lineTo(1.54, 0);
    s.lineTo(2.14, 0);
    s.lineTo(1.38, 2.28);
    s.lineTo(0.76, 2.28);
    s.closePath();

    const hole = new THREE.Path();
    hole.moveTo(0.9, 0.98);
    hole.lineTo(1.07, 1.62);
    hole.lineTo(1.24, 0.98);
    hole.closePath();
    s.holes.push(hole);
    return { shape: s, width: 2.14 };
  }
  // 'M'
  s.moveTo(0, 0);
  s.lineTo(0.56, 0);
  s.lineTo(0.56, 1.32);
  s.lineTo(1.06, 0.52);
  s.lineTo(1.26, 0.52);
  s.lineTo(1.76, 1.32);
  s.lineTo(1.76, 0);
  s.lineTo(2.32, 0);
  s.lineTo(2.32, 2.28);
  s.lineTo(1.76, 2.28);
  s.lineTo(1.16, 1.32);
  s.lineTo(0.56, 2.28);
  s.lineTo(0, 2.28);
  s.closePath();
  return { shape: s, width: 2.32 };
}

// =========================================================================
// HELPER TEXTURES (GROUND, BRICKS, SIGNS, NAMEPLATES, SOCCER BALL)
// =========================================================================
function createClayGroundTexture() {
  return canvasTex(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#f2c197';
      ctx.fillRect(0, 0, w, h);

      const rand = rng(42);
      for (let i = 0; i < 4000; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const r = 0.8 + rand() * 2.2;
        ctx.fillStyle = rand() > 0.5 ? 'rgba(255, 245, 232, 0.15)' : 'rgba(186, 108, 62, 0.11)';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(176, 102, 58, 0.06)';
      ctx.lineWidth = 2;
      for (let p = 0; p < w; p += 128) {
        ctx.beginPath();
        ctx.moveTo(p, 0);
        ctx.lineTo(p, h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, p);
        ctx.lineTo(w, p);
        ctx.stroke();
      }
    },
    { repeat: [18, 18], aniso: 8 },
  );
}

function createRoadStripTexture() {
  return canvasTex(
    512,
    1024,
    (ctx, w, h) => {
      ctx.fillStyle = '#f9dec0';
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#df9a6d';
      ctx.fillRect(0, 0, 24, h);
      ctx.fillRect(w - 24, 0, 24, h);

      ctx.fillStyle = 'rgba(255, 250, 242, 0.88)';
      for (let y = 36; y < h - 36; y += 116) {
        ctx.fillRect(w / 2 - 8, y, 16, 62);
      }
    },
    { aniso: 8 },
  );
}

function createPlazaDecalTexture() {
  return canvasTex(
    1024,
    1024,
    (ctx, w, h) => {
      const cx = w / 2;
      const cy = h / 2;
      ctx.clearRect(0, 0, w, h);

      ctx.fillStyle = '#f9dec0';
      ctx.beginPath();
      ctx.arc(cx, cy, 480, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#dc8e5e';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(cx, cy, 462, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 248, 238, 0.78)';
      ctx.lineWidth = 6;
      ctx.setLineDash([28, 22]);
      ctx.beginPath();
      ctx.arc(cx, cy, 412, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#2563eb';
      const bx = cx - 270;
      const by = cy - 42;
      ctx.beginPath();
      ctx.roundRect(bx, by, 540, 56, 28);
      ctx.fill();

      ctx.fillStyle = '#fffaf4';
      ctx.font = '700 23px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('@STARFOLLOWME · FULL-STACK & MOBILE', cx, by + 29);

      const drawKey = (x, y, kw, label) => {
        ctx.fillStyle = 'rgba(139, 68, 36, 0.14)';
        ctx.beginPath();
        ctx.roundRect(x - kw / 2, y - 24, kw, 48, 12);
        ctx.fill();
        ctx.strokeStyle = 'rgba(139, 68, 36, 0.42)';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = '#7c361a';
        ctx.font = '700 22px "Space Grotesk", system-ui, sans-serif';
        ctx.fillText(label, x, y + 1);
      };

      const ky = cy + 286;
      drawKey(cx - 110, ky - 56, 52, 'W');
      drawKey(cx - 168, ky, 52, 'A');
      drawKey(cx - 110, ky, 52, 'S');
      drawKey(cx - 52, ky, 52, 'D');
      drawKey(cx + 96, ky - 26, 136, 'SHIFT');
      ctx.fillStyle = '#8b4324';
      ctx.font = '700 17px "JetBrains Mono", monospace';
      ctx.fillText('TURBO + CLICK GROUND TO DRIVE', cx + 30, ky + 74);
    },
    { aniso: 8 },
  );
}

function createBrickLabelTexture(label, bgHex, fgHex) {
  return canvasTex(
    256,
    160,
    (ctx, w, h) => {
      ctx.fillStyle = bgHex;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(255,255,255,0.24)';
      ctx.lineWidth = 8;
      ctx.strokeRect(10, 10, w - 20, h - 20);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(14, 14, w - 28, 22);
      ctx.fillStyle = fgHex;
      const fontSize = label.length > 6 ? 34 : label.length > 4 ? 42 : 52;
      ctx.font = `800 ${fontSize}px "Space Grotesk", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, w / 2, h / 2 + 4);
    },
    { aniso: 4 },
  );
}

function createBillboardNameplateTexture(repoName, badge, stack) {
  return canvasTex(
    768,
    160,
    (ctx, w, h) => {
      ctx.fillStyle = '#18181b';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#38bdf8';
      ctx.font = '700 22px "JetBrains Mono", monospace';
      ctx.textBaseline = 'middle';
      ctx.fillText(badge.toUpperCase(), 28, 42);
      ctx.fillStyle = '#fffaf4';
      ctx.font = '800 40px "Space Grotesk", system-ui, sans-serif';
      ctx.fillText(repoName, 28, 98);
      ctx.fillStyle = '#a1a1aa';
      ctx.font = '600 22px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(stack.slice(0, 3).join(' · '), w - 28, 98);
    },
    { aniso: 4 },
  );
}

function createSignPlankTexture(text, bgColor, textColor = '#fffaf4') {
  return canvasTex(
    512,
    128,
    (ctx, w, h) => {
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 6;
      ctx.strokeRect(8, 8, w - 16, h - 16);
      ctx.fillStyle = textColor;
      ctx.font = '800 42px "Space Grotesk", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, w / 2, h / 2 + 2);
    },
    { aniso: 4 },
  );
}

function createPadTexture(title, sub, accent) {
  return canvasTex(
    512,
    256,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(24, 24, 27, 0.78)';
      ctx.beginPath();
      ctx.roundRect(14, 14, w - 28, h - 28, 30);
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 10;
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.font = '700 26px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sub.toUpperCase(), w / 2, 86);
      ctx.fillStyle = '#fffaf4';
      ctx.font = '800 42px "Space Grotesk", system-ui, sans-serif';
      ctx.fillText(title, w / 2, 162);
    },
    { aniso: 4 },
  );
}

function createRampTexture() {
  return canvasTex(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, 34, h);
      ctx.fillRect(w - 34, 0, 34, h);
      ctx.strokeStyle = '#fffbeb';
      ctx.lineWidth = 28;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let y = 110; y < h; y += 130) {
        ctx.beginPath();
        ctx.moveTo(110, y + 48);
        ctx.lineTo(w / 2, y - 28);
        ctx.lineTo(w - 110, y + 48);
        ctx.stroke();
      }
    },
    { aniso: 4 },
  );
}

function createSoccerBallTexture() {
  return canvasTex(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#fffaf4';
    ctx.fillRect(0, 0, w, h);
    const colors = ['#2563eb', '#ef4444', '#10b981', '#f59e0b'];
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(i * (w / 8), 0, w / 16, h);
    }
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, h * 0.44, w, h * 0.12);
  });
}

function createContactShadowTexture() {
  return canvasTex(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 6, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(92, 42, 18, 0.48)');
    g.addColorStop(0.65, 'rgba(92, 42, 18, 0.22)');
    g.addColorStop(1, 'rgba(92, 42, 18, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

// =========================================================================
// CUSTOM GLSL STYLIZED OCEAN & ISLAND FOAM SHADER (/3d Upgrade)
// =========================================================================
function createStylizedOceanMaterial(islandHalf) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uIslandHalf: { value: islandHalf },
      uShallow: { value: new THREE.Color('#38bdf8') },
      uDeep: { value: new THREE.Color('#0284c7') },
      uHorizon: { value: new THREE.Color('#efb082') },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      uniform float uTime;
      void main() {
        vec3 p = position;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        wp.y += sin(wp.x * 0.18 + uTime * 1.6) * 0.08 + cos(wp.z * 0.16 + uTime * 1.3) * 0.08;
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      varying vec3 vWorldPos;
      uniform float uTime;
      uniform float uIslandHalf;
      uniform vec3 uShallow;
      uniform vec3 uDeep;
      uniform vec3 uHorizon;

      void main() {
        // Signed distance to rounded-square island shoreline
        vec2 q = abs(vWorldPos.xz) - vec2(uIslandHalf - 3.5);
        float distShore = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 3.5;

        // Animated water color bands
        float wave = sin(vWorldPos.x * 0.35 + uTime * 2.1) * cos(vWorldPos.z * 0.35 - uTime * 1.7);
        float shallowMask = 1.0 - smoothstep(0.0, 18.0, distShore);
        vec3 col = mix(uDeep, uShallow, shallowMask);

        // Sparkling sun ripples
        float sparkle = smoothstep(0.72, 0.95, sin(vWorldPos.x * 0.9 + uTime * 2.6) * cos(vWorldPos.z * 0.85 + uTime * 2.2));
        col += vec3(0.18, 0.25, 0.28) * sparkle * (1.0 - smoothstep(10.0, 75.0, distShore));

        // Animated double shoreline foam rings hugging the terracotta island!
        float foam1 = 1.0 - smoothstep(0.0, 0.85, abs(distShore - 0.7 - sin(uTime * 2.4 + vWorldPos.x * 0.25) * 0.35));
        float foam2 = (1.0 - smoothstep(0.0, 0.65, abs(distShore - 2.6 - sin(uTime * 2.4 + vWorldPos.z * 0.25) * 0.4))) * 0.55;
        float coast = step(-0.5, distShore);
        col = mix(col, vec3(1.0, 0.98, 0.95), clamp((foam1 + foam2) * coast, 0.0, 0.92));

        // Blend cleanly into warm sunset horizon fog
        float fogDist = length(vWorldPos.xz);
        float fogFactor = smoothstep(62.0, 148.0, fogDist);
        col = mix(col, uHorizon, fogFactor);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

// =========================================================================
// MAIN MINI-WORLD ENGINE FACTORY
// =========================================================================
export function createMiniWorld(
  canvas,
  {
    featuredProjects = [],
    memeGallery = [],
    reducedMotion = false,
    onTelemetry = () => {},
    onPadChange = () => {},
    onTriggerPad = () => {},
    onHoverChange = () => {},
    onSoundEvent = () => {},
    onGoalScored = () => {},
  } = {},
) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const getDpr = () => Math.min(window.devicePixelRatio || 1, 1.75);
  const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);

  const scene = new THREE.Scene();
  const FOG_COLOR = '#efb082';
  scene.background = new THREE.Color(FOG_COLOR);
  scene.fog = new THREE.Fog(FOG_COLOR, 62, 148);

  // Subtle PBR reflections for metallic car paint, chrome rims & glass
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.05);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.38;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(37, 1, 0.5, 260);

  // ---- Golden-Hour Warm Lighting & Car-Centered 2048 Dynamic Shadow Map
  const hemiLight = new THREE.HemisphereLight('#fff6e8', '#cf774c', 1.15);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#fff2db', 2.35);
  sunLight.position.set(24, 34, 18);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 6;
  sunLight.shadow.camera.far = 96;
  const shHalf = 35;
  sunLight.shadow.camera.left = -shHalf;
  sunLight.shadow.camera.right = shHalf;
  sunLight.shadow.camera.top = shHalf;
  sunLight.shadow.camera.bottom = -shHalf;
  sunLight.shadow.bias = -0.00045;
  sunLight.shadow.normalBias = 0.045;
  scene.add(sunLight);
  scene.add(sunLight.target);

  const rimFill = new THREE.DirectionalLight('#bae6fd', 0.5);
  rimFill.position.set(-22, 14, -24);
  scene.add(rimFill);

  // ---- Texture Loader (Real Project Screenshots, Cover-Fit sRGB)
  const texLoader = new THREE.TextureLoader();
  function loadCoverTexture(url, aspectTarget) {
    const tex = texLoader.load(url, (loaded) => {
      const img = loaded.image;
      if (img && img.width && img.height && aspectTarget) {
        const imgAspect = img.width / img.height;
        if (imgAspect > aspectTarget) {
          const s = aspectTarget / imgAspect;
          loaded.repeat.set(s, 1);
          loaded.offset.set((1 - s) * 0.5, 0);
        } else {
          const s = imgAspect / aspectTarget;
          loaded.repeat.set(1, s);
          loaded.offset.set(0, 1 - s);
        }
      }
    });
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    return tex;
  }

  function loadExactTexture(url) {
    const tex = texLoader.load(url);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    return tex;
  }

  // ---- Interactive Registry
  const interactivePads = [];
  const clickableMeshes = [];
  const staticColliders = [];
  const projectWarpMap = new Map();
  const memeWarpMap = new Map();

  function addStaticCollider(x, z, r) {
    staticColliders.push({ x, z, r });
  }

  // =========================================================================
  // 1. SCULPTED TERRACOTTA ISLAND + CUSTOM GLSL STYLIZED OCEAN
  // =========================================================================
  const oceanMat = createStylizedOceanMaterial(ISLAND_HALF);
  const oceanMesh = new THREE.Mesh(new THREE.PlaneGeometry(340, 340, 64, 64), oceanMat);
  oceanMesh.rotation.x = -Math.PI / 2;
  oceanMesh.position.y = -0.62;
  scene.add(oceanMesh);

  // Beveled Terracotta Cliff Island Base
  const cliffSlab = new THREE.Mesh(
    new RoundedBoxGeometry(ISLAND_HALF * 2 + 1.4, 2.2, ISLAND_HALF * 2 + 1.4, 5, 0.7),
    new THREE.MeshStandardMaterial({ color: '#c96f44', roughness: 0.86 }),
  );
  cliffSlab.position.y = -1.16;
  cliffSlab.receiveShadow = true;
  scene.add(cliffSlab);

  const sandRim = new THREE.Mesh(
    new RoundedBoxGeometry(ISLAND_HALF * 2 + 3.0, 0.65, ISLAND_HALF * 2 + 3.0, 5, 0.3),
    new THREE.MeshStandardMaterial({ color: '#f6d8b4', roughness: 0.9 }),
  );
  sandRim.position.y = -0.68;
  scene.add(sandRim);

  // Main Drivable Island Top Surface (also used for Click-to-Drive raycasting!)
  const groundMat = new THREE.MeshStandardMaterial({
    map: createClayGroundTexture(),
    roughness: 0.9,
    metalness: 0.0,
  });
  const groundMesh = new THREE.Mesh(new THREE.PlaneGeometry(ISLAND_HALF * 2, ISLAND_HALF * 2), groundMat);
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.position.y = 0;
  groundMesh.receiveShadow = true;
  scene.add(groundMesh);

  // Click-to-Drive Waypoint Target Ripple Ring
  const waypointGroup = new THREE.Group();
  waypointGroup.visible = false;
  const wpRingMat = new THREE.MeshBasicMaterial({
    color: '#2563eb',
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const wpRing = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.78, 32), wpRingMat);
  wpRing.rotation.x = -Math.PI / 2;
  wpRing.position.y = 0.04;
  const wpPin = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24, 0),
    new THREE.MeshBasicMaterial({ color: '#38bdf8' }),
  );
  wpPin.position.y = 0.75;
  waypointGroup.add(wpRing, wpPin);
  scene.add(waypointGroup);

  // Plaza Roundabout Decal
  const plazaDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(17.4, 17.4),
    new THREE.MeshStandardMaterial({
      map: createPlazaDecalTexture(),
      transparent: true,
      roughness: 0.88,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  plazaDecal.rotation.x = -Math.PI / 2;
  plazaDecal.position.set(0, 0.014, 0.4);
  plazaDecal.receiveShadow = true;
  scene.add(plazaDecal);

  // Cardinal Road Avenues + Always-Upright Crisp Road Label Decals
  const sharedRoadTex = createRoadStripTexture();
  function addRoadStrip(x, z, w, len, rotZ, label, lx, lz) {
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(w, len),
      new THREE.MeshStandardMaterial({
        map: sharedRoadTex,
        roughness: 0.88,
        metalness: 0.0,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    );
    road.rotation.x = -Math.PI / 2;
    road.rotation.z = rotZ;
    road.position.set(x, 0.01, z);
    road.receiveShadow = true;
    scene.add(road);

    if (label) {
      const decal = new THREE.Mesh(
        new THREE.PlaneGeometry(3.4, 0.86),
        new THREE.MeshBasicMaterial({
          map: createSignPlankTexture(label, '#fffaf4', '#9a3412'),
          polygonOffset: true,
          polygonOffsetFactor: -2,
        }),
      );
      decal.rotation.x = -Math.PI / 2;
      decal.position.set(lx, 0.018, lz);
      scene.add(decal);
    }
  }
  addRoadStrip(0.4, -14.8, 5.2, 16.4, 0, 'PROJECTS ↑', 0.4, -7.8);
  addRoadStrip(-14.2, -8.8, 4.2, 15.8, 0.72, 'MEME +62 ↖', -12.6, -7.4);
  addRoadStrip(15.2, 1.4, 4.8, 15.6, Math.PI / 2, 'SKILLS →', 12.2, 1.4);
  addRoadStrip(-14.8, 1.4, 4.8, 15.6, -Math.PI / 2, '← ABOUT', -11.8, 1.4);
  addRoadStrip(0.2, 14.8, 5.0, 14.2, 0, '22 REPOS ↓', 0.2, 11.2);

  const courtMat = new THREE.MeshStandardMaterial({
    color: '#f6d5b2',
    roughness: 0.9,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  function addCourtPad(x, z, w, d) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), courtMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.008, z);
    m.receiveShadow = true;
    scene.add(m);
  }
  addCourtPad(0.4, -17.5, 29, 17);
  addCourtPad(25.5, 2.0, 15, 16);
  addCourtPad(-24.2, 1.8, 14, 14);
  addCourtPad(0, 20.5, 24, 11);

  // =========================================================================
  // 2. SPAWN PLAZA: GIANT 3D "IRHAM" LETTERS, CLICKABLE SIGNPOST & RAMPS
  // =========================================================================
  const letterFrontMat = new THREE.MeshStandardMaterial({ color: '#fffaf4', roughness: 0.34, metalness: 0.05 });
  const letterSideMat = new THREE.MeshStandardMaterial({ color: '#de6b40', roughness: 0.52, metalness: 0.08 });
  const letterAccentSideMat = new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.38, metalness: 0.16 });

  const nameGroup = new THREE.Group();
  const letters = ['I', 'R', 'H', 'A', 'M'];
  const extrudeSettings = {
    depth: 0.62,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.055,
    bevelSegments: 3,
  };
  let cursorX = 0;
  const letterSpacing = 0.28;
  const builtLetters = [];
  for (const ch of letters) {
    const { shape, width } = createBlockLetterShape(ch);
    const geo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
    const sideMat = ch === 'I' ? letterAccentSideMat : letterSideMat;
    const mesh = new THREE.Mesh(geo, [letterFrontMat, sideMat]);
    mesh.position.set(cursorX, 0.06, 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    builtLetters.push(mesh);
    nameGroup.add(mesh);
    cursorX += width + letterSpacing;
  }
  const totalNameW = cursorX - letterSpacing;
  builtLetters.forEach((m) => {
    m.position.x -= totalNameW * 0.5;
  });
  nameGroup.position.set(-0.2, 0, -2.05);
  nameGroup.rotation.y = 0.06;
  scene.add(nameGroup);

  for (let cx = -4.2; cx <= 4.0; cx += 2.05) {
    addStaticCollider(cx, -1.75, 0.95);
  }

  // ---- Clickable Directional Signpost (Planks offset forward so pole NEVER cuts text!)
  const signpost = new THREE.Group();
  signpost.position.set(-6.4, 0, 2.2);
  const woodMat = new THREE.MeshStandardMaterial({ color: '#7c4d32', roughness: 0.85 });
  const postPole = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 4.02, 12), woodMat);
  postPole.position.y = 2.01;
  postPole.castShadow = true;
  postPole.receiveShadow = true;
  signpost.add(postPole);

  const postCap = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), letterFrontMat);
  postCap.position.y = 4.06;
  signpost.add(postCap);

  const postBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.55, 0.26, 12),
    new THREE.MeshStandardMaterial({ color: '#e2c4a8', roughness: 0.85 }),
  );
  postBase.position.y = 0.13;
  postBase.castShadow = true;
  postBase.receiveShadow = true;
  signpost.add(postBase);

  const signSpecs = [
    { text: 'MEME +62 ↖', y: 3.56, rotY: 0.36, color: '#e11d48', warp: 'memes', tip: 'Warp ke Museum Meme +62' },
    { text: 'PROJECTS ↑', y: 3.0, rotY: 0.14, color: '#2563eb', warp: 'projects', tip: 'Warp ke Galeri Proyek' },
    { text: 'SKILLS →', y: 2.44, rotY: -0.2, color: '#10b981', warp: 'skills', tip: 'Warp ke Taman Skills' },
    { text: '← ABOUT', y: 1.88, rotY: 0.28, color: '#f59e0b', warp: 'about', tip: 'Warp ke Studio Tentang' },
    { text: '22 REPOS ↓', y: 1.32, rotY: -0.08, color: '#8b5cf6', warp: 'archive', tip: 'Warp ke Garasi 22 Repo' },
  ];
  signSpecs.forEach((sp) => {
    const holder = new THREE.Group();
    holder.position.y = sp.y;
    holder.rotation.y = sp.rotY;
    const plank = new THREE.Mesh(
      new RoundedBoxGeometry(2.4, 0.48, 0.14, 2, 0.03),
      [
        woodMat,
        woodMat,
        woodMat,
        woodMat,
        new THREE.MeshStandardMaterial({ map: createSignPlankTexture(sp.text, sp.color), roughness: 0.4 }),
        new THREE.MeshStandardMaterial({ map: createSignPlankTexture(sp.text, sp.color), roughness: 0.4 }),
      ],
    );
    // Offset forward (+0.23m) from the wooden pole so text is 100% crisp and unobstructed!
    plank.position.z = 0.23;
    plank.castShadow = true;
    plank.userData.warpZone = sp.warp;
    plank.userData.hoverTitle = sp.tip;
    clickableMeshes.push(plank);
    holder.add(plank);
    signpost.add(holder);
  });
  scene.add(signpost);
  addStaticCollider(-6.4, 2.2, 0.72);

  // ---- Drivable Jump Ramps (Proper side/back blockers + smooth slope angle!)
  const ramps = [];
  function addJumpRamp(rx, rz, rw, rlen, rh) {
    const rObj = { x: rx, z: rz, w: rw, len: rlen, h: rh, slope: Math.atan2(rh, rlen) };
    ramps.push(rObj);

    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(rlen, 0);
    shape.lineTo(rlen, rh);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: rw, bevelEnabled: false });
    geo.rotateY(Math.PI / 2);
    geo.translate(-rw * 0.5, 0, rlen * 0.5);

    const grp = new THREE.Group();
    grp.position.set(rx, 0, rz);
    const body = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.65 }));
    body.castShadow = true;
    body.receiveShadow = true;
    grp.add(body);

    const slopeLen = Math.hypot(rlen, rh);
    const deck = new THREE.Mesh(
      new THREE.PlaneGeometry(rw - 0.06, slopeLen),
      new THREE.MeshStandardMaterial({
        map: createRampTexture(),
        roughness: 0.52,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
    );
    deck.rotation.x = -Math.PI / 2 + rObj.slope;
    deck.position.set(0, rh * 0.5 + 0.02, 0);
    deck.receiveShadow = true;
    grp.add(deck);
    scene.add(grp);
  }
  addJumpRamp(-7.2, -4.6, 3.4, 4.8, 1.05);
  addJumpRamp(12.2, 11.5, 3.4, 4.8, 1.05);

  // =========================================================================
  // 3. MINI SOCCER PLAYGROUND: KICKABLE GIANT BALL + 3D GOAL POST!
  // =========================================================================
  const GOAL = { x: -13.5, z: 13.8, w: 4.8, h: 2.3, d: 1.8 };
  const goalGroup = new THREE.Group();
  goalGroup.position.set(GOAL.x, 0, GOAL.z);
  goalGroup.rotation.y = 0.32; // Angled toward Spawn Plaza!
  const goalPostMat = new THREE.MeshStandardMaterial({ color: '#fffaf4', roughness: 0.25, metalness: 0.2 });
  const netMat = new THREE.MeshBasicMaterial({ color: '#fffaf4', wireframe: true, transparent: true, opacity: 0.38 });

  const leftP = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, GOAL.h, 12), goalPostMat);
  leftP.position.set(-GOAL.w * 0.5, GOAL.h * 0.5, 0);
  leftP.castShadow = true;
  const rightP = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, GOAL.h, 12), goalPostMat);
  rightP.position.set(GOAL.w * 0.5, GOAL.h * 0.5, 0);
  rightP.castShadow = true;
  const crossBar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, GOAL.w + 0.22, 12), goalPostMat);
  crossBar.rotation.z = Math.PI / 2;
  crossBar.position.set(0, GOAL.h, 0);
  crossBar.castShadow = true;
  const netBox = new THREE.Mesh(new THREE.BoxGeometry(GOAL.w - 0.1, GOAL.h - 0.1, GOAL.d, 8, 5, 4), netMat);
  netBox.position.set(0, GOAL.h * 0.5, GOAL.d * 0.5);

  const goalSign = new THREE.Mesh(
    new RoundedBoxGeometry(2.8, 0.55, 0.14, 2, 0.03),
    new THREE.MeshBasicMaterial({ map: createSignPlankTexture('⚽ SCORE A GOAL!', '#10b981', '#fffaf4') }),
  );
  goalSign.position.set(0, GOAL.h + 0.45, 0);
  goalGroup.add(leftP, rightP, crossBar, netBox, goalSign);
  scene.add(goalGroup);

  // Post colliders on left/right goal posts
  const gCos = Math.cos(0.32);
  const gSin = Math.sin(0.32);
  addStaticCollider(GOAL.x - GOAL.w * 0.5 * gCos, GOAL.z + GOAL.w * 0.5 * gSin, 0.45);
  addStaticCollider(GOAL.x + GOAL.w * 0.5 * gCos, GOAL.z - GOAL.w * 0.5 * gSin, 0.45);

  // Giant Kickable Physics Beach/Soccer Ball
  const ballRadius = 0.78;
  const soccerBallMesh = new THREE.Mesh(
    new THREE.SphereGeometry(ballRadius, 24, 18),
    new THREE.MeshStandardMaterial({ map: createSoccerBallTexture(), roughness: 0.3, metalness: 0.08 }),
  );
  soccerBallMesh.castShadow = true;
  soccerBallMesh.receiveShadow = true;
  scene.add(soccerBallMesh);

  const ball = {
    x: -7.8,
    y: ballRadius,
    z: 8.6,
    vx: 0,
    vy: 0,
    vz: 0,
    homeX: -7.8,
    homeZ: 8.6,
    goalCooldown: 0,
  };
  soccerBallMesh.position.set(ball.x, ball.y, ball.z);

  // =========================================================================
  // 4. INTERACTIVE GLOWING FLOOR PADS HELPER
  // =========================================================================
  function createInteractivePad({ id, zone, x, z, w = 3.8, d = 2.1, radius = 2.7, color = '#2563eb', title, sub, type, payload, label, sublabel }) {
    const group = new THREE.Group();
    group.position.set(x, 0.024, z);

    const padMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshBasicMaterial({
        map: createPadTexture(title, sub, color),
        transparent: true,
        depthWrite: false,
      }),
    );
    padMesh.rotation.x = -Math.PI / 2;
    group.add(padMesh);

    const ringMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ringMesh = new THREE.Mesh(new THREE.RingGeometry(radius * 0.72, radius * 0.82, 36), ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.01;
    group.add(ringMesh);

    const beacon = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.22, 0),
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.65,
        roughness: 0.25,
      }),
    );
    beacon.position.set(w * 0.48, 0.85, -d * 0.45);
    beacon.castShadow = true;
    group.add(beacon);

    scene.add(group);

    const padObj = {
      id,
      zone,
      x,
      z,
      radius,
      color,
      type,
      payload,
      label,
      sublabel,
      ringMesh,
      ringMat,
      beacon,
      active: false,
    };
    padMesh.userData.pad = padObj;
    padMesh.userData.hoverTitle = title;
    clickableMeshes.push(padMesh);
    interactivePads.push(padObj);
    return padObj;
  }

  // =========================================================================
  // 5. NORTH ZONE — 6 FEATURED PROJECT 3D SHOWCASE BILLBOARDS
  // =========================================================================
  const billboardSlots = [
    { x: -9.2, z: -11.4, rotY: 0.22, accent: '#2563eb' },
    { x: 0.4, z: -12.4, rotY: 0.06, accent: '#0ea5e9' },
    { x: 10.0, z: -11.4, rotY: -0.16, accent: '#10b981' },
    { x: -9.2, z: -22.8, rotY: 0.2, accent: '#f59e0b' },
    { x: 0.4, z: -23.8, rotY: 0.06, accent: '#8b5cf6' },
    { x: 10.0, z: -22.8, rotY: -0.16, accent: '#ec4899' },
  ];

  const steelMat = new THREE.MeshStandardMaterial({ color: '#27272a', roughness: 0.4, metalness: 0.68 });
  const frameWhiteMat = new THREE.MeshStandardMaterial({ color: '#fffaf4', roughness: 0.32, metalness: 0.08 });
  const footingMat = new THREE.MeshStandardMaterial({ color: '#d6baa0', roughness: 0.85 });

  featuredProjects.slice(0, 6).forEach((proj, idx) => {
    const slot = billboardSlots[idx];
    const boardGroup = new THREE.Group();
    boardGroup.position.set(slot.x, 0, slot.z);
    boardGroup.rotation.y = slot.rotY;

    const bw = 6.1;
    const bh = 3.9;
    const liftY = 1.25;

    for (const lx of [-bw * 0.34, bw * 0.34]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, liftY + 0.4, 12), steelMat);
      leg.position.set(lx, (liftY + 0.4) * 0.5, -0.05);
      leg.castShadow = true;
      boardGroup.add(leg);

      const foot = new THREE.Mesh(new RoundedBoxGeometry(0.75, 0.26, 0.75, 2, 0.05), footingMat);
      foot.position.set(lx, 0.13, -0.05);
      foot.castShadow = true;
      foot.receiveShadow = true;
      boardGroup.add(foot);
    }

    const housing = new THREE.Mesh(new RoundedBoxGeometry(bw, bh, 0.38, 3, 0.08), frameWhiteMat);
    housing.position.set(0, liftY + bh * 0.5, 0);
    housing.castShadow = true;
    housing.receiveShadow = true;
    boardGroup.add(housing);

    const topCap = new THREE.Mesh(
      new RoundedBoxGeometry(bw + 0.08, 0.18, 0.46, 2, 0.05),
      new THREE.MeshStandardMaterial({ color: slot.accent, roughness: 0.35 }),
    );
    topCap.position.set(0, liftY + bh + 0.04, 0.02);
    topCap.castShadow = true;
    boardGroup.add(topCap);

    const screenW = bw - 0.38;
    const screenH = bh - 1.05;
    const screenMat = new THREE.MeshBasicMaterial({
      map: loadCoverTexture(proj.image, screenW / screenH),
      toneMapped: false,
    });
    const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(screenW, screenH), screenMat);
    screenMesh.position.set(0, liftY + bh * 0.5 + 0.34, 0.205);
    boardGroup.add(screenMesh);

    const plateMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(screenW, 0.72),
      new THREE.MeshBasicMaterial({
        map: createBillboardNameplateTexture(proj.repoName, proj.badge.en, proj.stack),
        toneMapped: false,
      }),
    );
    plateMesh.position.set(0, liftY + 0.56, 0.205);
    boardGroup.add(plateMesh);

    for (const fx of [-1.6, 1.6]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.55), steelMat);
      arm.position.set(fx, liftY + bh + 0.18, 0.24);
      boardGroup.add(arm);
      const hood = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.14, 0.26, 2, 0.04), steelMat);
      hood.position.set(fx, liftY + bh + 0.16, 0.52);
      hood.rotation.x = 0.35;
      boardGroup.add(hood);
    }

    scene.add(boardGroup);

    const forward = new THREE.Vector3(0, 0, 3.45).applyAxisAngle(new THREE.Vector3(0, 1, 0), slot.rotY);
    const padX = slot.x + forward.x;
    const padZ = slot.z + forward.z;
    const pad = createInteractivePad({
      id: `proj-${proj.repoName}`,
      zone: 'projects',
      x: padX,
      z: padZ,
      w: 3.6,
      d: 1.75,
      radius: 2.65,
      color: slot.accent,
      title: proj.repoName,
      sub: 'ENTER · INSPECT',
      type: 'project',
      payload: proj.repoName,
      label: proj.title,
      sublabel: { id: 'Buka Dokumentasi Proyek', en: 'Open Project Docs' },
    });

    // Save exact per-project warp coordinates facing the billboard!
    projectWarpMap.set(proj.repoName, {
      x: padX,
      z: padZ,
      heading: slot.rotY,
    });

    screenMesh.userData.pad = pad;
    housing.userData.pad = pad;
    plateMesh.userData.pad = pad;
    screenMesh.userData.hoverGroup = boardGroup;
    housing.userData.hoverGroup = boardGroup;
    plateMesh.userData.hoverGroup = boardGroup;
    screenMesh.userData.hoverTitle = `Buka Proyek: ${proj.repoName}`;
    housing.userData.hoverTitle = `Buka Proyek: ${proj.repoName}`;
    plateMesh.userData.hoverTitle = `Buka Proyek: ${proj.repoName}`;
    clickableMeshes.push(screenMesh, housing, plateMesh);

    const leftPost = new THREE.Vector3(-bw * 0.34, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), slot.rotY);
    const rightPost = new THREE.Vector3(bw * 0.34, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), slot.rotY);
    addStaticCollider(slot.x + leftPost.x, slot.z + leftPost.z, 0.9);
    addStaticCollider(slot.x + rightPost.x, slot.z + rightPost.z, 0.9);
  });

  // =========================================================================
  // 6. EAST ZONE — TECH STACK & SKILLS PARK + SPINNING WINDMILL
  // =========================================================================
  const animatedOrnaments = [];

  const skillsPad = createInteractivePad({
    id: 'zone-skills',
    zone: 'skills',
    x: 21.4,
    z: 2.0,
    w: 4.0,
    d: 2.2,
    radius: 2.9,
    color: '#10b981',
    title: 'TECH STACK',
    sub: 'ENTER · SKILLS',
    type: 'drawer',
    payload: 'skills',
    label: { id: 'Keahlian & Tech Stack', en: 'Tech Stack & Skills' },
    sublabel: { id: 'Lihat 4 Domain Engineering', en: 'Inspect 4 Engineering Domains' },
  });

  const towerConfigs = [
    { x: 26.8, z: -4.2, color: '#38bdf8', name: 'FRONTEND', h: 3.4, kind: 'frontend' },
    { x: 30.2, z: 0.4, color: '#ef4444', name: 'BACKEND', h: 4.1, kind: 'backend' },
    { x: 30.0, z: 5.4, color: '#10b981', name: 'MOBILE', h: 3.7, kind: 'mobile' },
    { x: 25.8, z: 8.4, color: '#8b5cf6', name: 'WORKFLOW', h: 3.2, kind: 'workflow' },
  ];

  towerConfigs.forEach((tc, i) => {
    const tg = new THREE.Group();
    tg.position.set(tc.x, 0, tc.z);

    const plinth = new THREE.Mesh(
      new RoundedBoxGeometry(2.6, 0.46, 2.6, 3, 0.08),
      new THREE.MeshStandardMaterial({ color: '#fff8ef', roughness: 0.5 }),
    );
    plinth.position.y = 0.23;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    tg.add(plinth);

    const colMat = new THREE.MeshStandardMaterial({ color: tc.color, roughness: 0.32, metalness: 0.18 });
    const col = new THREE.Mesh(new RoundedBoxGeometry(1.45, tc.h, 1.45, 3, 0.14), colMat);
    col.position.y = 0.46 + tc.h * 0.5;
    col.castShadow = true;
    col.receiveShadow = true;
    col.userData.pad = skillsPad;
    col.userData.hoverTitle = `Buka Domain: ${tc.name}`;
    clickableMeshes.push(col);
    tg.add(col);

    const topper = new THREE.Group();
    topper.position.y = 0.46 + tc.h + 1.05;
    if (tc.kind === 'frontend') {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.1, 12, 32), colMat);
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), frameWhiteMat);
      ring.castShadow = true;
      topper.add(ring, core);
    } else if (tc.kind === 'backend') {
      for (let s = 0; s < 3; s++) {
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.24, 20), s === 1 ? frameWhiteMat : colMat);
        disc.position.y = (s - 1) * 0.38;
        disc.castShadow = true;
        topper.add(disc);
      }
    } else if (tc.kind === 'mobile') {
      const phone = new THREE.Mesh(new RoundedBoxGeometry(0.75, 1.38, 0.14, 3, 0.06), steelMat);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 1.2), new THREE.MeshBasicMaterial({ color: '#6ee7b7' }));
      scr.position.z = 0.075;
      phone.castShadow = true;
      topper.add(phone, scr);
    } else {
      const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(0.45, 0.13, 48, 8), colMat);
      knot.castShadow = true;
      topper.add(knot);
    }
    tg.add(topper);
    animatedOrnaments.push({ mesh: topper, baseY: topper.position.y, phase: i * 1.4, spin: 0.9 });

    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 0.56),
      new THREE.MeshBasicMaterial({ map: createSignPlankTexture(tc.name, '#18181b', tc.color) }),
    );
    plaque.position.set(0, 1.15, 0.76);
    tg.add(plaque);

    scene.add(tg);
    addStaticCollider(tc.x, tc.z, 1.65);
  });

  // Animated Terracotta Windmill on Scenic North-East Ridge
  const windmill = new THREE.Group();
  windmill.position.set(20.2, 0, -14.5);
  windmill.rotation.y = -0.45;
  const wmTower = new THREE.Mesh(
    new THREE.CylinderGeometry(0.85, 1.45, 5.6, 8),
    new THREE.MeshStandardMaterial({ color: '#fff8ef', roughness: 0.6 }),
  );
  wmTower.position.y = 2.8;
  wmTower.castShadow = true;
  wmTower.receiveShadow = true;
  const wmRoof = new THREE.Mesh(
    new THREE.ConeGeometry(1.12, 1.25, 8),
    new THREE.MeshStandardMaterial({ color: '#de6b40', roughness: 0.55 }),
  );
  wmRoof.position.y = 6.2;
  wmRoof.castShadow = true;
  const wmRotor = new THREE.Group();
  wmRotor.position.set(0, 4.9, 0.96);
  const wmHub = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), steelMat);
  wmRotor.add(wmHub);
  for (let b = 0; b < 4; b++) {
    const bladePivot = new THREE.Group();
    bladePivot.rotation.z = (b * Math.PI) / 2;
    const blade = new THREE.Mesh(
      new RoundedBoxGeometry(0.42, 2.5, 0.08, 2, 0.02),
      new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.45 }),
    );
    blade.position.y = 1.4;
    blade.castShadow = true;
    bladePivot.add(blade);
    wmRotor.add(bladePivot);
  }
  windmill.add(wmTower, wmRoof, wmRotor);
  scene.add(windmill);
  addStaticCollider(20.2, -14.5, 1.65);

  // =========================================================================
  // 7. WEST ZONE — ABOUT & SMKN 11 BANDUNG STUDIO PAVILION
  // =========================================================================
  const aboutPad = createInteractivePad({
    id: 'zone-about',
    zone: 'about',
    x: -19.2,
    z: 2.5,
    w: 4.0,
    d: 2.2,
    radius: 2.9,
    color: '#f59e0b',
    title: 'ABOUT & STORY',
    sub: 'ENTER · BIO',
    type: 'drawer',
    payload: 'about',
    label: { id: 'Tentang Irham & SMKN 11 Bandung', en: 'About Irham & SMKN 11 Bandung' },
    sublabel: { id: 'Profil & Perjalanan Teknis', en: 'Bio & Engineering Timeline' },
  });

  const studioGroup = new THREE.Group();
  studioGroup.position.set(-26.4, 0, 1.2);
  studioGroup.rotation.y = 0.25;

  const studioWalls = new THREE.Mesh(
    new RoundedBoxGeometry(6.2, 3.4, 4.6, 3, 0.14),
    new THREE.MeshStandardMaterial({ color: '#fff8ef', roughness: 0.55 }),
  );
  studioWalls.position.y = 1.7;
  studioWalls.castShadow = true;
  studioWalls.receiveShadow = true;
  studioWalls.userData.pad = aboutPad;
  studioWalls.userData.hoverTitle = 'Buka Profil & SMKN 11 Bandung';
  clickableMeshes.push(studioWalls);
  studioGroup.add(studioWalls);

  const roof = new THREE.Mesh(
    new RoundedBoxGeometry(6.9, 0.42, 5.3, 3, 0.1),
    new THREE.MeshStandardMaterial({ color: '#d96b43', roughness: 0.62 }),
  );
  roof.position.set(0, 3.62, 0);
  roof.rotation.z = -0.07;
  roof.castShadow = true;
  studioGroup.add(roof);

  const studioWin = new THREE.Mesh(
    new RoundedBoxGeometry(2.8, 1.45, 0.12, 2, 0.04),
    new THREE.MeshStandardMaterial({
      color: '#fef08a',
      emissive: '#f59e0b',
      emissiveIntensity: 0.65,
      roughness: 0.2,
    }),
  );
  studioWin.position.set(1.2, 1.75, 2.3);
  studioGroup.add(studioWin);

  const door = new THREE.Mesh(
    new RoundedBoxGeometry(1.1, 2.1, 0.12, 2, 0.04),
    new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.45 }),
  );
  door.position.set(-1.6, 1.05, 2.3);
  studioGroup.add(door);

  const smkSign = new THREE.Mesh(
    new RoundedBoxGeometry(4.8, 0.86, 0.2, 2, 0.05),
    [
      steelMat,
      steelMat,
      steelMat,
      steelMat,
      new THREE.MeshBasicMaterial({ map: createSignPlankTexture('SMKN 11 BANDUNG · RPL', '#18181b', '#fbbf24') }),
      steelMat,
    ],
  );
  smkSign.position.set(0, 4.35, 1.45);
  smkSign.castShadow = true;
  studioGroup.add(smkSign);

  const dishGroup = new THREE.Group();
  dishGroup.position.set(-2.0, 4.1, -1.2);
  const dishStem = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.7, 10), steelMat);
  const dishBowl = new THREE.Mesh(
    new THREE.ConeGeometry(0.65, 0.35, 16, 1, true),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', side: THREE.DoubleSide, roughness: 0.4 }),
  );
  dishBowl.position.set(0.15, 0.45, 0);
  dishBowl.rotation.z = -0.75;
  dishGroup.add(dishStem, dishBowl);
  studioGroup.add(dishGroup);
  animatedOrnaments.push({ mesh: dishGroup, baseY: 4.1, phase: 0, spin: 0.7, noBob: true });

  const ghStand = new THREE.Group();
  ghStand.position.set(4.5, 0, 2.1);
  ghStand.rotation.y = -0.35;
  const ghFrame = new THREE.Mesh(new RoundedBoxGeometry(3.2, 2.15, 0.22, 2, 0.06), frameWhiteMat);
  ghFrame.position.y = 1.65;
  ghFrame.castShadow = true;
  const ghImg = new THREE.Mesh(
    new THREE.PlaneGeometry(2.9, 1.85),
    new THREE.MeshBasicMaterial({ map: loadCoverTexture('./images/projects/ss-starfollowme.png', 2.9 / 1.85), toneMapped: false }),
  );
  ghImg.position.set(0, 1.65, 0.12);
  ghImg.userData.pad = aboutPad;
  ghImg.userData.hoverTitle = 'Buka Profil GitHub @starfollowme';
  clickableMeshes.push(ghImg);
  const ghPost = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.85, 10), steelMat);
  ghPost.position.y = 0.42;
  ghStand.add(ghFrame, ghImg, ghPost);
  studioGroup.add(ghStand);

  scene.add(studioGroup);
  addStaticCollider(-26.4, 1.2, 3.6);

  // =========================================================================
  // 8. SOUTH ZONE — 22-REPO GARAGE & CONTACT POSTBOX
  // =========================================================================
  const archivePad = createInteractivePad({
    id: 'zone-archive',
    zone: 'archive',
    x: -7.6,
    z: 22.6,
    w: 4.0,
    d: 2.1,
    radius: 2.85,
    color: '#8b5cf6',
    title: '22 REPOS',
    sub: 'ENTER · ARCHIVE',
    type: 'drawer',
    payload: 'archive',
    label: { id: 'Arsip Lengkap 22 Repositori', en: 'All 22 GitHub Repositories' },
    sublabel: { id: 'Cari & Filter Katalog GitHub', en: 'Search & Filter Repository Catalog' },
  });

  const garage = new THREE.Group();
  garage.position.set(-7.6, 0, 17.4);

  const gBody = new THREE.Mesh(
    new RoundedBoxGeometry(6.2, 3.3, 4.4, 3, 0.12),
    new THREE.MeshStandardMaterial({ color: '#e8dccb', roughness: 0.6 }),
  );
  gBody.position.y = 1.65;
  gBody.castShadow = true;
  gBody.receiveShadow = true;
  gBody.userData.pad = archivePad;
  gBody.userData.hoverTitle = 'Buka Katalog 22 Repositori';
  clickableMeshes.push(gBody);
  garage.add(gBody);

  const gRoof = new THREE.Mesh(
    new RoundedBoxGeometry(6.7, 0.36, 4.9, 3, 0.08),
    new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.5 }),
  );
  gRoof.position.y = 3.45;
  gRoof.castShadow = true;
  garage.add(gRoof);

  const shutter = new THREE.Mesh(
    new RoundedBoxGeometry(3.8, 2.35, 0.14, 2, 0.03),
    new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.45, metalness: 0.4 }),
  );
  shutter.position.set(0, 1.2, 2.2);
  garage.add(shutter);

  const awning = new THREE.Mesh(
    new RoundedBoxGeometry(4.4, 0.2, 1.0, 2, 0.04),
    new THREE.MeshStandardMaterial({ color: '#8b5cf6', roughness: 0.45 }),
  );
  awning.position.set(0, 2.68, 2.55);
  awning.rotation.x = -0.25;
  awning.castShadow = true;
  garage.add(awning);

  const gSign = new THREE.Mesh(
    new RoundedBoxGeometry(4.2, 0.85, 0.22, 2, 0.05),
    [
      steelMat,
      steelMat,
      steelMat,
      steelMat,
      new THREE.MeshBasicMaterial({ map: createSignPlankTexture('22 REPO GARAGE', '#18181b', '#c4b5fd') }),
      steelMat,
    ],
  );
  gSign.position.set(0, 4.12, 1.5);
  gSign.castShadow = true;
  garage.add(gSign);

  scene.add(garage);
  addStaticCollider(-7.6, 17.4, 3.4);

  const contactPad = createInteractivePad({
    id: 'zone-contact',
    zone: 'contact',
    x: 7.6,
    z: 22.4,
    w: 4.0,
    d: 2.1,
    radius: 2.85,
    color: '#2563eb',
    title: 'CONTACT',
    sub: 'ENTER · MAILBOX',
    type: 'drawer',
    payload: 'contact',
    label: { id: 'Kontak & Pesan Privat', en: 'Contact & Private Feedback' },
    sublabel: { id: 'Email, GitHub & Kotak Pesan Privat', en: 'Direct Email, GitHub & Private Inbox' },
  });

  const postbox = new THREE.Group();
  postbox.position.set(7.6, 0, 17.4);

  const pbPedestal = new THREE.Mesh(
    new RoundedBoxGeometry(2.8, 0.4, 2.8, 3, 0.08),
    new THREE.MeshStandardMaterial({ color: '#fff8ef', roughness: 0.6 }),
  );
  pbPedestal.position.y = 0.2;
  pbPedestal.castShadow = true;
  pbPedestal.receiveShadow = true;
  postbox.add(pbPedestal);

  const pbPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 1.8, 16), steelMat);
  pbPillar.position.y = 1.2;
  pbPillar.castShadow = true;
  postbox.add(pbPillar);

  const cobaltBoxMat = new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.28, metalness: 0.24 });
  const pbMain = new THREE.Mesh(new RoundedBoxGeometry(1.7, 1.3, 2.5, 4, 0.32), cobaltBoxMat);
  pbMain.position.y = 2.65;
  pbMain.castShadow = true;
  pbMain.userData.pad = contactPad;
  pbMain.userData.hoverTitle = 'Buka Kontak & Kirim Feedback Privat';
  clickableMeshes.push(pbMain);
  postbox.add(pbMain);

  const mailSlot = new THREE.Mesh(new RoundedBoxGeometry(1.12, 0.22, 0.14, 2, 0.04), frameWhiteMat);
  mailSlot.position.set(0, 2.8, 1.24);
  postbox.add(mailSlot);

  const flagPivot = new THREE.Group();
  flagPivot.position.set(0.92, 2.55, 0.35);
  const flagRod = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 1.05, 0.1),
    new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.4 }),
  );
  flagRod.position.y = 0.52;
  const flagTip = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.36, 0.52),
    new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.4 }),
  );
  flagTip.position.set(0, 0.92, 0.2);
  flagPivot.add(flagRod, flagTip);
  postbox.add(flagPivot);

  const envMesh = new THREE.Mesh(new RoundedBoxGeometry(1.2, 0.8, 0.12, 2, 0.03), frameWhiteMat);
  envMesh.position.y = 4.3;
  envMesh.castShadow = true;
  postbox.add(envMesh);
  animatedOrnaments.push({ mesh: envMesh, baseY: 4.3, phase: 2.1, spin: 1.15 });

  scene.add(postbox);
  addStaticCollider(7.6, 17.4, 1.85);

  // =========================================================================
  // 8B. NORTH-WEST ZONE — "MUSEUM MEME +62" OPEN-AIR GOLD GALLERY PAVILION
  // =========================================================================
  const museumOriginX = -23.8;
  const museumOriginZ = -20.2;
  const museumRotY = 0.36; // Faces South-East directly toward isometric camera & golden sun!

  const memeMuseumPad = createInteractivePad({
    id: 'zone-memes',
    zone: 'memes',
    x: ZONE_WARPS.memes.x,
    z: ZONE_WARPS.memes.z,
    w: 4.3,
    d: 2.15,
    radius: 3.1,
    color: '#e11d48',
    title: 'MEME +62',
    sub: 'ENTER · MUSEUM HD',
    type: 'meme',
    payload: 'bergizi-hd',
    label: { id: 'Museum Meme +62 (8 Koleksi HD)', en: '+62 Meme Museum (8 HD Exhibits)' },
    sublabel: { id: 'Lihat 8 Meme HD', en: 'View 8 HD Memes' },
  });

  const museumGroup = new THREE.Group();
  museumGroup.position.set(museumOriginX, 0, museumOriginZ);
  museumGroup.rotation.y = museumRotY;

  const marbleMat = new THREE.MeshStandardMaterial({ color: '#fffaf2', roughness: 0.42, metalness: 0.05 });
  const antiqueGoldMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.24, metalness: 0.78 });
  const brightGoldMat = new THREE.MeshStandardMaterial({ color: '#fde047', roughness: 0.2, metalness: 0.84 });
  const velvetRedMat = new THREE.MeshStandardMaterial({ color: '#be123c', roughness: 0.72, metalness: 0.06 });
  const velvetDarkMat = new THREE.MeshStandardMaterial({ color: '#3b0712', roughness: 0.65 });

  // Grand Marble Exhibition Terrace + Gold Trim + Red Velvet Carpet Runner
  const terraceBase = new THREE.Mesh(new RoundedBoxGeometry(20.6, 0.18, 12.6, 3, 0.06), marbleMat);
  terraceBase.position.set(0.3, 0.08, 0.7);
  terraceBase.receiveShadow = true;
  museumGroup.add(terraceBase);

  const carpetRunner = new THREE.Mesh(
    new PlaneGeometryCompat(3.5, 10.8),
    velvetRedMat,
  );
  function PlaneGeometryCompat(w, d) {
    return new THREE.BoxGeometry(w, 0.04, d);
  }
  carpetRunner.position.set(0, 0.18, 1.85);
  carpetRunner.receiveShadow = true;
  museumGroup.add(carpetRunner);

  for (const trimX of [-1.82, 1.82]) {
    const carpetGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.045, 10.8), antiqueGoldMat);
    carpetGoldTrim.position.set(trimX, 0.185, 1.85);
    museumGroup.add(carpetGoldTrim);
  }

  // Classical Museum Marquee Archway Crown above the 3 Hero Masterpieces
  for (const colX of [-5.25, 5.25]) {
    const colBase = new THREE.Mesh(new RoundedBoxGeometry(0.86, 0.42, 0.86, 2, 0.06), marbleMat);
    colBase.position.set(colX, 0.32, -2.15);
    colBase.castShadow = true;
    museumGroup.add(colBase);

    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 4.55, 16), marbleMat);
    pillar.position.set(colX, 2.68, -2.15);
    pillar.castShadow = true;
    museumGroup.add(pillar);

    const goldRing = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 16), antiqueGoldMat);
    goldRing.position.set(colX, 4.92, -2.15);
    museumGroup.add(goldRing);
  }

  const archBeam = new THREE.Mesh(new RoundedBoxGeometry(11.6, 0.4, 0.62, 3, 0.08), marbleMat);
  archBeam.position.set(0, 5.18, -2.15);
  archBeam.castShadow = true;
  museumGroup.add(archBeam);

  const museumMarquee = new THREE.Mesh(
    new RoundedBoxGeometry(7.6, 0.88, 0.26, 2, 0.06),
    [
      antiqueGoldMat,
      antiqueGoldMat,
      antiqueGoldMat,
      antiqueGoldMat,
      new THREE.MeshBasicMaterial({
        map: createSignPlankTexture('★ MUSEUM MEME +62 ★', '#18181b', '#fde047'),
        toneMapped: false,
      }),
      antiqueGoldMat,
    ],
  );
  museumMarquee.position.set(0, 5.76, -1.95);
  museumMarquee.castShadow = true;
  museumMarquee.userData.pad = memeMuseumPad;
  museumMarquee.userData.hoverTitle = 'Buka Galeri Museum Meme +62 (HD)';
  clickableMeshes.push(museumMarquee);
  museumGroup.add(museumMarquee);

  const museumCrown = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), brightGoldMat);
  museumCrown.position.set(0, 6.52, -1.95);
  museumCrown.castShadow = true;
  museumGroup.add(museumCrown);
  animatedOrnaments.push({ mesh: museumCrown, baseY: 6.52, phase: 0.8, spin: 1.5 });

  // Red Velvet Rope Stanchions guarding the 3 Hero Masterpieces
  const stanchionXs = [-4.2, -1.5, 1.5, 4.2];
  stanchionXs.forEach((sx, idx) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.92, 10), antiqueGoldMat);
    post.position.set(sx, 0.62, -0.45);
    post.castShadow = true;
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.08, 12), antiqueGoldMat);
    foot.position.set(sx, 0.2, -0.45);
    const ballTop = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), brightGoldMat);
    ballTop.position.set(sx, 1.12, -0.45);
    museumGroup.add(post, foot, ballTop);

    if (idx < stanchionXs.length - 1) {
      const nextX = stanchionXs[idx + 1];
      const span = nextX - sx;
      const ropeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx, 1.02, -0.45),
        new THREE.Vector3((sx + nextX) * 0.5, 0.78, -0.38),
        new THREE.Vector3(nextX, 1.02, -0.45),
      ]);
      const ropeGeo = new THREE.TubeGeometry(ropeCurve, 14, 0.038, 8, false);
      const ropeMesh = new THREE.Mesh(ropeGeo, velvetRedMat);
      ropeMesh.castShadow = true;
      if (Math.abs(span) > 0.1) museumGroup.add(ropeMesh);
    }
  });

  // Semicircular 8-Slot Museum Layout (3 Hero Pedestal Frames + 5 Flanking Wing Easels — zero overlap!)
  const memeFrameSlots = [
    // 0: Left Hero — Jokowi Cowboy "YARE YARE..."
    { lx: -3.45, lz: -1.65, rotY: 0.2, maxDim: 2.72, hero: true },
    // 1: Center Grand Masterpiece — Restored HD Photo 3 ("Mati dalam keadaan bergizi")
    { lx: 0.0, lz: -2.05, rotY: 0.0, maxDim: 3.22, hero: true },
    // 2: Right Hero — Jokowi Horseback Oil Painting
    { lx: 3.45, lz: -1.65, rotY: -0.2, maxDim: 2.82, hero: true },
    // 3: Left Wing Inner — YNTKTS
    { lx: -6.55, lz: -0.45, rotY: 0.36, maxDim: 2.38, hero: false },
    // 4: Left Wing Outer — Bahlil "SANTAI DULU KANDA..."
    { lx: -8.65, lz: 2.35, rotY: 0.56, maxDim: 2.15, hero: false },
    // 5: Right Wing Inner — Prabowo "HOREEE.. JOGEDIN AJA"
    { lx: 6.15, lz: -0.65, rotY: -0.36, maxDim: 2.38, hero: false },
    // 6: Right Wing Middle — Jokowi "UH KAGET !"
    { lx: 7.95, lz: 1.85, rotY: -0.52, maxDim: 2.12, hero: false },
    // 7: Right Wing Outer — Jokowi "Selamat berjuang! Sukses ...."
    { lx: 9.25, lz: 4.55, rotY: -0.66, maxDim: 2.22, hero: false },
  ];

  const mCos = Math.cos(museumRotY);
  const mSin = Math.sin(museumRotY);
  const toWorldCoords = (lx, lz) => ({
    wx: museumOriginX + lx * mCos + lz * mSin,
    wz: museumOriginZ - lx * mSin + lz * mCos,
  });

  memeGallery.slice(0, 8).forEach((meme, idx) => {
    const slot = memeFrameSlots[idx];
    if (!slot) return;

    const aspect = meme.aspect || 1;
    let artW;
    let artH;
    if (aspect >= 1) {
      artW = slot.maxDim;
      artH = slot.maxDim / aspect;
    } else {
      artH = slot.maxDim;
      artW = slot.maxDim * aspect;
    }

    const holder = new THREE.Group();
    holder.position.set(slot.lx, 0.17, slot.lz);
    holder.rotation.y = slot.rotY;

    const frameBorder = slot.hero ? 0.34 : 0.24;
    const outerW = artW + frameBorder * 2;
    const outerH = artH + frameBorder * 2;
    const liftY = slot.hero ? 1.05 : 0.92;

    if (slot.hero) {
      // Sculpted Marble Pedestal + Brass Risers
      const ped = new THREE.Mesh(
        new RoundedBoxGeometry(Math.max(1.6, outerW * 0.68), 0.68, 0.82, 3, 0.07),
        marbleMat,
      );
      ped.position.y = 0.34;
      ped.castShadow = true;
      ped.receiveShadow = true;
      holder.add(ped);

      for (const rx of [-outerW * 0.24, outerW * 0.24]) {
        const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.5, 10), antiqueGoldMat);
        riser.position.set(rx, 0.85, 0);
        holder.add(riser);
      }
    } else {
      // Sculpted Gallery A-Frame Easel Legs
      for (const lxLeg of [-outerW * 0.32, outerW * 0.32]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, liftY + outerH * 0.85, 8), woodMat);
        leg.position.set(lxLeg, (liftY + outerH * 0.7) * 0.5, -0.08);
        leg.rotation.z = lxLeg < 0 ? -0.05 : 0.05;
        leg.castShadow = true;
        holder.add(leg);
      }
      const backLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, liftY + outerH * 0.72, 8), woodMat);
      backLeg.position.set(0, (liftY + outerH * 0.58) * 0.5, -0.48);
      backLeg.rotation.x = 0.24;
      backLeg.castShadow = true;
      holder.add(backLeg);
    }

    // Outer Ornate Gold Frame + Inner Gold Lip + Crimson Velvet Matboard
    const goldFrame = new THREE.Mesh(
      new RoundedBoxGeometry(outerW, outerH, slot.hero ? 0.26 : 0.18, 3, 0.06),
      antiqueGoldMat,
    );
    goldFrame.position.set(0, liftY + outerH * 0.5, 0);
    goldFrame.castShadow = true;
    goldFrame.receiveShadow = true;
    holder.add(goldFrame);

    const velvetMatBoard = new THREE.Mesh(
      new THREE.BoxGeometry(artW + 0.12, artH + 0.12, 0.05),
      velvetDarkMat,
    );
    velvetMatBoard.position.set(0, liftY + outerH * 0.5, slot.hero ? 0.12 : 0.08);
    holder.add(velvetMatBoard);

    const canvasMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(artW, artH),
      new THREE.MeshBasicMaterial({
        map: loadExactTexture(meme.image),
        toneMapped: false,
      }),
    );
    canvasMesh.position.set(0, liftY + outerH * 0.5, slot.hero ? 0.155 : 0.112);
    holder.add(canvasMesh);

    // Brass Museum Plaque under each frame
    const plaqueW = Math.min(outerW * 0.92, 2.45);
    const plaqueMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(plaqueW, 0.42),
      new THREE.MeshBasicMaterial({
        map: createSignPlankTexture(meme.shortLabel, '#18181b', '#fde047'),
        toneMapped: false,
      }),
    );
    plaqueMesh.position.set(0, liftY - 0.24, slot.hero ? 0.43 : 0.12);
    holder.add(plaqueMesh);

    // Overhead Gallery Lamp on Hero Frames
    if (slot.hero) {
      const lampArm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.48), antiqueGoldMat);
      lampArm.position.set(0, liftY + outerH + 0.12, 0.2);
      const lampHood = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.14, 0.24, 2, 0.04), brightGoldMat);
      lampHood.position.set(0, liftY + outerH + 0.1, 0.45);
      lampHood.rotation.x = 0.35;
      holder.add(lampArm, lampHood);
    }

    const triggerMemePad = {
      type: 'meme',
      payload: meme.id,
      label: meme.title,
    };
    const hoverLabel = `🖼 Klik Lihat HD: ${meme.title.id}`;
    [canvasMesh, goldFrame, plaqueMesh].forEach((m) => {
      m.userData.pad = triggerMemePad;
      m.userData.hoverGroup = holder;
      m.userData.hoverTitle = hoverLabel;
      clickableMeshes.push(m);
    });

    museumGroup.add(holder);

    // Register static collider & per-meme warp coordinates in front of the frame!
    const { wx, wz } = toWorldCoords(slot.lx, slot.lz);
    addStaticCollider(wx, wz, slot.hero ? 1.15 : 0.85);

    const totalRotY = museumRotY + slot.rotY;
    const standDist = slot.hero ? 4.3 : 3.6;
    const warpX = THREE.MathUtils.clamp(wx + Math.sin(totalRotY) * standDist, -DRIVE_LIMIT + 1.5, DRIVE_LIMIT - 1.5);
    const warpZ = THREE.MathUtils.clamp(wz + Math.cos(totalRotY) * standDist, -DRIVE_LIMIT + 1.5, DRIVE_LIMIT - 1.5);
    memeWarpMap.set(meme.id, {
      x: warpX,
      z: warpZ,
      heading: totalRotY,
    });
  });

  scene.add(museumGroup);

  // =========================================================================
  // 9. STYLIZED LOW-POLY TREES, ROCKS & ISLAND SHORELINE BOLLARDS
  // =========================================================================
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#8a583b', roughness: 0.88 });
  const foliagePalette = [
    new THREE.MeshStandardMaterial({ color: '#6ea16e', roughness: 0.78 }),
    new THREE.MeshStandardMaterial({ color: '#84b26b', roughness: 0.78 }),
    new THREE.MeshStandardMaterial({ color: '#538264', roughness: 0.8 }),
    new THREE.MeshStandardMaterial({ color: '#df8b46', roughness: 0.76 }),
  ];

  function addStylizedTree(x, z, scale = 1, style = 0) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.scale.setScalar(scale);

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.35, 8), trunkMat);
    trunk.position.y = 0.67;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    g.add(trunk);

    const mat = foliagePalette[style % foliagePalette.length];
    if (style % 2 === 0) {
      const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.18, 1.75, 7), mat);
      c1.position.y = 1.95;
      c1.castShadow = true;
      c1.receiveShadow = true;
      const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.86, 1.45, 7), mat);
      c2.position.y = 2.95;
      c2.castShadow = true;
      g.add(c1, c2);
    } else {
      const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 1), mat);
      crown.position.y = 2.15;
      crown.scale.set(1.05, 1.15, 1.05);
      crown.castShadow = true;
      crown.receiveShadow = true;
      g.add(crown);
    }
    scene.add(g);
    addStaticCollider(x, z, 0.65 * scale);
  }

  const treeSpots = [
    [-12.2, 5.2, 1.05, 0],
    [-14.2, -3.5, 1.18, 1],
    [-11.8, -6.8, 0.92, 3],
    [13.4, -4.6, 1.1, 0],
    [14.2, 6.2, 1.0, 1],
    [11.8, 8.8, 0.88, 3],
    [-13.6, -12.6, 0.98, 2],
    [-19.5, -28.6, 1.15, 0],
    [-29.2, -26.8, 1.15, 2],
    [16.6, -14.2, 1.15, 1],
    [16.8, -23.5, 1.0, 3],
    [-6.5, -29.8, 1.25, 0],
    [6.8, -29.8, 1.15, 2],
    [22.4, -9.2, 1.1, 1],
    [32.2, -6.4, 1.25, 0],
    [32.5, 7.6, 1.15, 3],
    [22.8, 12.6, 1.0, 2],
    [-28.8, -9.8, 1.1, 3],
    [-31.8, -4.8, 1.25, 0],
    [-31.6, 8.2, 1.1, 1],
    [-21.2, 10.6, 0.95, 2],
    [-19.2, 22.8, 1.15, 0],
    [14.8, 22.8, 1.15, 3],
    [15.8, 15.8, 0.92, 2],
    [0.2, 28.5, 1.2, 0],
  ];
  treeSpots.forEach(([tx, tz, sc, st]) => addStylizedTree(tx, tz, sc, st));

  const rockMat = new THREE.MeshStandardMaterial({ color: '#d8a484', roughness: 0.86 });
  const rockSpots = [
    [-10.2, 6.8, 0.72],
    [12.4, -7.2, 0.65],
    [-18.8, -7.2, 0.75],
    [18.2, 9.2, 0.78],
    [-20.8, 19.4, 0.8],
    [14.6, 18.8, 0.7],
  ];
  rockSpots.forEach(([rx, rz, rs], i) => {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rs, 0), rockMat);
    rock.position.set(rx, rs * 0.48, rz);
    rock.rotation.set(i * 0.7, i * 1.1, 0.2);
    rock.scale.set(1.25, 0.72, 1.05);
    rock.castShadow = true;
    rock.receiveShadow = true;
    scene.add(rock);
    addStaticCollider(rx, rz, rs * 0.95);
  });

  // =========================================================================
  // 10. INTERACTIVE PHYSICS-COLLIDABLE PROPS (12 SKILL BRICKS + 6 CONES)
  // =========================================================================
  const dynamicProps = [];

  const brickDefs = [
    { label: 'NEXT', bg: '#18181b', fg: '#ffffff', col: 0, row: 0 },
    { label: 'TS', bg: '#2563eb', fg: '#ffffff', col: 1, row: 0 },
    { label: 'PHP', bg: '#6366f1', fg: '#ffffff', col: 2, row: 0 },
    { label: 'DART', bg: '#0284c7', fg: '#ffffff', col: 3, row: 0 },
    { label: 'LARAVEL', bg: '#ef4444', fg: '#ffffff', col: 0.5, row: 1 },
    { label: 'FLUTTER', bg: '#0ea5e9', fg: '#ffffff', col: 1.5, row: 1 },
    { label: 'KOTLIN', bg: '#7c3aed', fg: '#ffffff', col: 2.5, row: 1 },
    { label: 'SQL', bg: '#f59e0b', fg: '#18181b', col: 0.5, row: 2 },
    { label: 'REACT', bg: '#06b6d4', fg: '#0f172a', col: 1.5, row: 2 },
    { label: 'TAILWIND', bg: '#14b8a6', fg: '#ffffff', col: 2.5, row: 2 },
    { label: 'GIT', bg: '#ea580c', fg: '#ffffff', col: 1.0, row: 3 },
    { label: 'WEBGL', bg: '#10b981', fg: '#ffffff', col: 2.0, row: 3 },
  ];

  const brickW = 1.24;
  const brickH = 0.72;
  const brickD = 0.72;
  const brickGeo = new RoundedBoxGeometry(brickW, brickH, brickD, 2, 0.06);

  const wallOriginX = 6.9;
  const wallOriginZ = 0.4;
  const wallAngle = -0.32;
  const cosW = Math.cos(wallAngle);
  const sinW = Math.sin(wallAngle);

  brickDefs.forEach((b) => {
    const faceTex = createBrickLabelTexture(b.label, b.bg, b.fg);
    const sideMat = new THREE.MeshStandardMaterial({ color: b.bg, roughness: 0.38, metalness: 0.1 });
    const faceMat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.34, metalness: 0.08 });
    const mesh = new THREE.Mesh(brickGeo, [sideMat, sideMat, sideMat, sideMat, faceMat, faceMat]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    const localX = (b.col - 1.5) * (brickW + 0.08);
    const hx = wallOriginX + localX * cosW;
    const hz = wallOriginZ - localX * sinW;
    const hy = brickH * 0.5 + b.row * (brickH + 0.015);

    mesh.position.set(hx, hy, hz);
    mesh.rotation.y = wallAngle;
    scene.add(mesh);

    dynamicProps.push({
      kind: 'brick',
      mesh,
      x: hx,
      y: hy,
      z: hz,
      vx: 0,
      vy: 0,
      vz: 0,
      rx: 0,
      ry: wallAngle,
      rz: 0,
      wx: 0,
      wy: 0,
      wz: 0,
      radius: 0.62,
      halfH: brickH * 0.5,
      mass: 1.0,
      awake: false,
      homeX: hx,
      homeY: hy,
      homeZ: hz,
      homeRy: wallAngle,
    });
  });

  const coneOrangeMat = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.48 });
  const coneWhiteMat = new THREE.MeshStandardMaterial({ color: '#fffaf4', roughness: 0.38 });
  const coneCoords = [
    [4.2, 4.6],
    [5.15, 5.15],
    [5.15, 4.05],
    [6.1, 5.7],
    [6.1, 4.6],
    [6.1, 3.5],
  ];

  coneCoords.forEach(([cx, cz]) => {
    const cg = new THREE.Group();
    const base = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.09, 0.56, 2, 0.02), coneOrangeMat);
    base.position.y = -0.38;
    base.castShadow = true;
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.78, 14), coneOrangeMat);
    body.position.y = 0.04;
    body.castShadow = true;
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.165, 0.19, 14), coneWhiteMat);
    stripe.position.y = 0.08;
    cg.add(base, body, stripe);

    const hy = 0.42;
    cg.position.set(cx, hy, cz);
    scene.add(cg);

    dynamicProps.push({
      kind: 'cone',
      mesh: cg,
      x: cx,
      y: hy,
      z: cz,
      vx: 0,
      vy: 0,
      vz: 0,
      rx: 0,
      ry: 0,
      rz: 0,
      wx: 0,
      wy: 0,
      wz: 0,
      radius: 0.34,
      halfH: 0.42,
      mass: 0.45,
      awake: false,
      homeX: cx,
      homeY: hy,
      homeZ: cz,
      homeRy: 0,
    });
  });

  function resetDynamicProps() {
    for (const p of dynamicProps) {
      p.x = p.homeX;
      p.y = p.homeY;
      p.z = p.homeZ;
      p.vx = p.vy = p.vz = 0;
      p.rx = 0;
      p.ry = p.homeRy;
      p.rz = 0;
      p.wx = p.wy = p.wz = 0;
      p.awake = false;
      p.mesh.position.set(p.x, p.y, p.z);
      p.mesh.rotation.set(0, p.ry, 0);
    }
    ball.x = ball.homeX;
    ball.y = ballRadius;
    ball.z = ball.homeZ;
    ball.vx = ball.vy = ball.vz = 0;
    soccerBallMesh.position.set(ball.x, ball.y, ball.z);
  }

  // =========================================================================
  // 11. SCULPTED DRIVABLE 3D MINI CYBER-ROVER (PBR CLEARCOAT + HORN PULSE)
  // =========================================================================
  const carRoot = new THREE.Group();
  const chassisGroup = new THREE.Group();
  carRoot.add(chassisGroup);

  const cobaltCarMat = new THREE.MeshPhysicalMaterial({
    color: '#2563eb',
    roughness: 0.22,
    metalness: 0.32,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
  });
  const cobaltDarkMat = new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.3, metalness: 0.28 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: '#1e2433', roughness: 0.42, metalness: 0.62 });
  const rollCageMat = new THREE.MeshStandardMaterial({ color: '#181c26', roughness: 0.48, metalness: 0.45 });
  const windshieldMat = new THREE.MeshPhysicalMaterial({
    color: '#0f172a',
    roughness: 0.06,
    metalness: 0.78,
    clearcoat: 1.0,
  });
  const stripeWhiteMat = new THREE.MeshStandardMaterial({ color: '#fffaf4', roughness: 0.3 });

  const skid = new THREE.Mesh(new RoundedBoxGeometry(1.52, 0.24, 2.74, 3, 0.06), darkMetalMat);
  skid.position.set(0, 0.42, 0);
  skid.castShadow = true;
  chassisGroup.add(skid);

  const bodyMesh = new THREE.Mesh(new RoundedBoxGeometry(1.66, 0.5, 2.66, 4, 0.14), cobaltCarMat);
  bodyMesh.position.set(0, 0.68, 0.02);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  chassisGroup.add(bodyMesh);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 1.2), stripeWhiteMat);
  stripe.position.set(0, 0.935, -0.68);
  chassisGroup.add(stripe);

  const hoodScoop = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.14, 0.65, 2, 0.04), cobaltDarkMat);
  hoodScoop.position.set(0, 0.96, -0.64);
  hoodScoop.castShadow = true;
  chassisGroup.add(hoodScoop);

  const frontBumper = new THREE.Mesh(new RoundedBoxGeometry(1.74, 0.22, 0.22, 2, 0.06), darkMetalMat);
  frontBumper.position.set(0, 0.48, -1.36);
  frontBumper.castShadow = true;
  chassisGroup.add(frontBumper);

  const rearBumper = new THREE.Mesh(new RoundedBoxGeometry(1.74, 0.22, 0.2, 2, 0.06), darkMetalMat);
  rearBumper.position.set(0, 0.48, 1.38);
  rearBumper.castShadow = true;
  chassisGroup.add(rearBumper);

  const cabinBase = new THREE.Mesh(new RoundedBoxGeometry(1.36, 0.46, 1.38, 3, 0.1), darkMetalMat);
  cabinBase.position.set(0, 1.06, 0.16);
  cabinBase.castShadow = true;
  chassisGroup.add(cabinBase);

  const windshield = new THREE.Mesh(new RoundedBoxGeometry(1.24, 0.44, 0.08, 2, 0.02), windshieldMat);
  windshield.position.set(0, 1.15, -0.48);
  windshield.rotation.x = -0.45;
  chassisGroup.add(windshield);

  const cagePosts = [
    [-0.62, 1.24, -0.38, -0.22],
    [0.62, 1.24, -0.38, -0.22],
    [-0.62, 1.26, 0.72, 0.16],
    [0.62, 1.26, 0.72, 0.16],
  ];
  cagePosts.forEach(([px, py, pz, tiltX]) => {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.64, 8), rollCageMat);
    bar.position.set(px, py, pz);
    bar.rotation.x = tiltX;
    bar.castShadow = true;
    chassisGroup.add(bar);
  });

  const roofFrame = new THREE.Mesh(new RoundedBoxGeometry(1.32, 0.09, 1.16, 2, 0.03), rollCageMat);
  roofFrame.position.set(0, 1.52, 0.22);
  roofFrame.castShadow = true;
  chassisGroup.add(roofFrame);

  const crateA = new THREE.Mesh(
    new RoundedBoxGeometry(0.46, 0.28, 0.42, 2, 0.04),
    new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.48 }),
  );
  crateA.position.set(-0.26, 1.7, 0.18);
  crateA.castShadow = true;
  chassisGroup.add(crateA);

  const crateB = new THREE.Mesh(
    new RoundedBoxGeometry(0.42, 0.24, 0.38, 2, 0.04),
    new THREE.MeshStandardMaterial({ color: '#10b981', roughness: 0.48 }),
  );
  crateB.position.set(0.26, 1.68, 0.24);
  crateB.castShadow = true;
  chassisGroup.add(crateB);

  const antennaPivot = new THREE.Group();
  antennaPivot.position.set(-0.56, 1.54, 0.66);
  const antRod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.022, 0.86, 6), steelMat);
  antRod.position.y = 0.43;
  const antTip = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 8, 8),
    new THREE.MeshBasicMaterial({ color: '#fbbf24' }),
  );
  antTip.position.y = 0.88;
  antennaPivot.add(antRod, antTip);
  chassisGroup.add(antennaPivot);

  const headlightMat = new THREE.MeshStandardMaterial({
    color: '#fef9c3',
    emissive: '#fde047',
    emissiveIntensity: 1.8,
    roughness: 0.15,
  });
  for (const hx of [-0.54, 0.54]) {
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.1, 14), headlightMat);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(hx, 0.72, -1.34);
    chassisGroup.add(hl);
  }

  const brakeLightMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    emissive: '#ef4444',
    emissiveIntensity: 0.65,
    roughness: 0.2,
  });
  for (const tx of [-0.54, 0.54]) {
    const tl = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.14, 0.08, 2, 0.03), brakeLightMat);
    tl.position.set(tx, 0.74, 1.35);
    chassisGroup.add(tl);
  }

  // Horn Expanding Sonic Ring above Roof
  const hornRingMat = new THREE.MeshBasicMaterial({
    color: '#fde047',
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
  });
  const hornRing = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.52, 32), hornRingMat);
  hornRing.rotation.x = -Math.PI / 2;
  hornRing.position.set(0, 1.9, 0);
  chassisGroup.add(hornRing);
  let hornAnim = 0;

  const turboFlames = [];
  const outerFlameMat = new THREE.MeshBasicMaterial({ color: '#f97316', transparent: true, opacity: 0.88 });
  const innerFlameMat = new THREE.MeshBasicMaterial({ color: '#7dd3fc', transparent: true, opacity: 0.95 });

  for (const ex of [-0.34, 0.34]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.28, 10), darkMetalMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(ex, 0.38, 1.46);
    chassisGroup.add(pipe);

    const flameGroup = new THREE.Group();
    flameGroup.position.set(ex, 0.38, 1.62);
    const outerCone = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.85, 8), outerFlameMat);
    outerCone.rotation.x = Math.PI / 2;
    outerCone.position.z = 0.42;
    const innerCone = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.52, 8), innerFlameMat);
    innerCone.rotation.x = Math.PI / 2;
    innerCone.position.z = 0.26;
    flameGroup.add(outerCone, innerCone);
    flameGroup.visible = false;
    chassisGroup.add(flameGroup);
    turboFlames.push(flameGroup);
  }

  const tireMat = new THREE.MeshStandardMaterial({ color: '#1b1f29', roughness: 0.82 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.25, metalness: 0.65 });
  const hubMat = new THREE.MeshStandardMaterial({ color: '#3b82f6', roughness: 0.28, metalness: 0.5 });

  const wheelRadius = 0.41;
  const wheels = [];
  const wheelDefs = [
    { x: -0.92, z: -0.84, front: true },
    { x: 0.92, z: -0.84, front: true },
    { x: -0.92, z: 0.86, front: false },
    { x: 0.92, z: 0.86, front: false },
  ];

  wheelDefs.forEach((wd) => {
    const pivot = new THREE.Group();
    pivot.position.set(wd.x, wheelRadius, wd.z);

    const spinGroup = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(wheelRadius, wheelRadius, 0.34, 18), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    spinGroup.add(tire);

    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.36, 12), rimMat);
    rim.rotation.z = Math.PI / 2;
    spinGroup.add(rim);

    const spokeA = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.4), darkMetalMat);
    const spokeB = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.4, 0.06), darkMetalMat);
    spinGroup.add(spokeA, spokeB);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.39, 10), hubMat);
    hub.rotation.z = Math.PI / 2;
    spinGroup.add(hub);

    pivot.add(spinGroup);
    carRoot.add(pivot);
    wheels.push({ pivot, spinGroup, front: wd.front });
  });

  const carContactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 3.8),
    new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      depthWrite: false,
    }),
  );
  carContactShadow.rotation.x = -Math.PI / 2;
  carContactShadow.position.y = 0.026;
  scene.add(carContactShadow);

  scene.add(carRoot);

  // =========================================================================
  // 12. POOLED TIRE DUST, TURBO & CONFETTI PARTICLES
  // =========================================================================
  const MAX_PARTICLES = 96;
  const particleGeo = new THREE.IcosahedronGeometry(0.22, 0);
  const particles = [];
  for (let i = 0; i < MAX_PARTICLES; i++) {
    const mat = new THREE.MeshStandardMaterial({
      color: '#f8e0c4',
      roughness: 0.85,
      transparent: true,
      opacity: 0,
    });
    const m = new THREE.Mesh(particleGeo, mat);
    m.visible = false;
    scene.add(m);
    particles.push({ mesh: m, mat, life: 0, maxLife: 0.6, vx: 0, vy: 0, vz: 0, scale0: 0.4 });
  }
  let particleCursor = 0;

  function spawnParticle(x, y, z, vx, vy, vz, colorHex = '#f8e0c4', scale0 = 0.45, maxLife = 0.55) {
    const p = particles[particleCursor];
    particleCursor = (particleCursor + 1) % MAX_PARTICLES;
    p.mesh.position.set(x, y, z);
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.life = maxLife;
    p.maxLife = maxLife;
    p.scale0 = scale0;
    p.mat.color.set(colorHex);
    p.mat.opacity = 0.82;
    p.mesh.scale.setScalar(scale0);
    p.mesh.visible = true;
  }

  // =========================================================================
  // 13. CAR STATE, ORBIT/ZOOM CAMERA, CLICK-TO-DRIVE & RAYCASTING
  // =========================================================================
  const car = {
    x: ZONE_WARPS.spawn.x,
    y: 0,
    z: ZONE_WARPS.spawn.z,
    vy: 0,
    heading: ZONE_WARPS.spawn.heading,
    speed: 0,
    steer: 0,
    wheelSpin: 0,
    pitch: 0,
    roll: 0,
    landingSquish: 0,
    airborne: false,
    dustTimer: 0,
  };

  const controls = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    boost: false,
    brake: false,
  };

  let paused = false;
  let activePad = null;
  let currentZoneKey = 'spawn';
  let warpAnim = null;
  let autoDriveTarget = null; // { x, z } for Click-to-Drive!

  // User Orbit & Zoom Camera Modifiers
  let camYaw = 0.48; // Default classic Bruno Simon isometric azimuth
  let camPitch = 0.62; // Default isometric elevation
  let camDist = 20.4; // Zoomable distance (12.5 .. 32.0)

  const camPos = new THREE.Vector3();
  const camLook = new THREE.Vector3(car.x, 0.72, car.z - 1.8);

  function computeCameraOffset(dist, yaw, pitch) {
    const horiz = Math.cos(pitch) * dist;
    return {
      ox: Math.sin(yaw) * horiz,
      oy: Math.sin(pitch) * dist,
      oz: Math.cos(yaw) * horiz,
    };
  }
  const initOff = computeCameraOffset(camDist, camYaw, camPitch);
  camPos.set(car.x + initOff.ox, initOff.oy, car.z + initOff.oz);
  camera.position.copy(camPos);
  camera.lookAt(camLook);

  carRoot.position.set(car.x, car.y, car.z);
  carRoot.rotation.y = car.heading;
  carContactShadow.position.set(car.x, 0.026, car.z);

  function setControl(name, isDown) {
    if (name in controls) {
      controls[name] = Boolean(isDown);
      if (isDown && (name === 'forward' || name === 'backward' || name === 'left' || name === 'right')) {
        autoDriveTarget = null;
        waypointGroup.visible = false;
      }
      if (isDown && name === 'boost') onSoundEvent('boost');
    }
  }

  function clearControls() {
    Object.keys(controls).forEach((k) => {
      controls[k] = false;
    });
  }

  function setPaused(val) {
    paused = Boolean(val);
    if (paused) clearControls();
  }

  function honkHorn() {
    car.landingSquish = -0.14; // Cheerful upward hop!
    hornAnim = 1.0;
    onSoundEvent('horn');
  }

  function resetCamera() {
    camYaw = 0.48;
    camPitch = 0.62;
    camDist = 20.4;
  }

  function resetWorld(alsoRebuildProps = true) {
    warpAnim = null;
    autoDriveTarget = null;
    waypointGroup.visible = false;
    car.x = ZONE_WARPS.spawn.x;
    car.y = 0;
    car.z = ZONE_WARPS.spawn.z;
    car.vy = 0;
    car.heading = ZONE_WARPS.spawn.heading;
    car.speed = 0;
    car.steer = 0;
    car.pitch = 0;
    car.roll = 0;
    car.landingSquish = 0.14;
    if (alsoRebuildProps) resetDynamicProps();
    onSoundEvent('reset');
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      spawnParticle(car.x, 0.35, car.z, Math.cos(ang) * 3.2, 1.8, Math.sin(ang) * 3.2, '#93c5fd', 0.55, 0.5);
    }
  }

  function startWarp(tx, tz, th) {
    autoDriveTarget = null;
    waypointGroup.visible = false;
    car.speed = 0;
    car.vy = 0;
    car.y = 0;
    const deltaH = shortAngleDist(car.heading, th);
    warpAnim = {
      t: 0,
      dur: reducedMotion ? 0.05 : 0.58,
      sx: car.x,
      sz: car.z,
      sh: car.heading,
      tx,
      tz,
      th: car.heading + deltaH, // Shortest rotation path — NEVER spins wildly!
    };
    onSoundEvent('warp');
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2;
      spawnParticle(car.x, 0.45, car.z, Math.cos(ang) * 4.2, 2.2, Math.sin(ang) * 4.2, '#60a5fa', 0.6, 0.45);
    }
  }

  function warpToZone(zoneKey, instant = false) {
    const dest = ZONE_WARPS[zoneKey];
    if (!dest) return;
    if (instant) {
      car.x = dest.x;
      car.z = dest.z;
      car.y = 0;
      car.heading = dest.heading;
      const off = computeCameraOffset(camDist, camYaw, camPitch);
      camPos.set(car.x + off.ox, off.oy, car.z + off.oz);
      camLook.set(car.x, 0.75, car.z - 1.6);
      camera.position.copy(camPos);
      camera.lookAt(camLook);
      return;
    }
    startWarp(dest.x, dest.z, dest.heading);
  }

  function warpToProject(repoName) {
    const dest = projectWarpMap.get(repoName);
    if (dest) {
      startWarp(dest.x, dest.z, dest.heading);
    } else {
      warpToZone('projects');
    }
  }

  function warpToMeme(memeId) {
    const dest = memeWarpMap.get(memeId);
    if (dest) {
      startWarp(dest.x, dest.z, dest.heading);
    } else {
      warpToZone('memes');
    }
  }

  function triggerActivePad() {
    if (activePad) onTriggerPad(activePad);
  }

  // ---- Drag-to-Orbit + Scroll-Zoom + Click-able 3D Objects + Click-to-Drive Ground
  const raycaster = new THREE.Raycaster();
  const ptrNdc = new THREE.Vector2();
  let isDraggingOrbit = false;
  let dragMoved = 0;
  let downX = 0;
  let downY = 0;
  let lastPtrX = 0;
  let lastPtrY = 0;
  let hoveredGroup = null;

  function setRayFromClient(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    ptrNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    ptrNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ptrNdc, camera);
  }

  function getInteractiveHit(clientX, clientY) {
    setRayFromClient(clientX, clientY);
    const hits = raycaster.intersectObjects(clickableMeshes, false);
    if (hits.length > 0) return hits[0].object;
    return null;
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (paused || e.button !== 0) return;
    isDraggingOrbit = true;
    dragMoved = 0;
    downX = lastPtrX = e.clientX;
    downY = lastPtrY = e.clientY;
  });

  window.addEventListener(
    'pointermove',
    (e) => {
      if (paused) {
        canvas.style.cursor = 'default';
        onHoverChange(null, e.clientX, e.clientY);
        return;
      }

      if (isDraggingOrbit) {
        const dx = e.clientX - lastPtrX;
        const dy = e.clientY - lastPtrY;
        lastPtrX = e.clientX;
        lastPtrY = e.clientY;
        dragMoved += Math.hypot(dx, dy);
        if (dragMoved > 6) {
          camYaw -= dx * 0.0065;
          camPitch = THREE.MathUtils.clamp(camPitch + dy * 0.005, 0.28, 1.08);
          canvas.style.cursor = 'grabbing';
          onHoverChange(null, e.clientX, e.clientY);
          return;
        }
      }

      const hitObj = getInteractiveHit(e.clientX, e.clientY);
      const nextGroup = hitObj?.userData?.hoverGroup || null;
      if (hoveredGroup && hoveredGroup !== nextGroup) {
        hoveredGroup.scale.setScalar(1);
      }
      hoveredGroup = nextGroup;
      if (hoveredGroup) {
        hoveredGroup.scale.setScalar(1.035);
      }

      if (hitObj) {
        canvas.style.cursor = 'pointer';
        onHoverChange(hitObj.userData?.hoverTitle || hitObj.userData?.pad?.label?.id || 'Klik untuk Buka', e.clientX, e.clientY);
      } else {
        canvas.style.cursor = 'grab';
        onHoverChange(null, e.clientX, e.clientY);
      }
    },
    { passive: true },
  );

  window.addEventListener('pointerup', (e) => {
    if (!isDraggingOrbit) return;
    isDraggingOrbit = false;
    if (paused) return;

    if (Math.hypot(e.clientX - downX, e.clientY - downY) <= 8 && dragMoved <= 10) {
      // 1. Check clickable 3D billboard / signpost / pad / building first
      const hitObj = getInteractiveHit(e.clientX, e.clientY);
      if (hitObj) {
        if (hitObj.userData?.warpZone) {
          warpToZone(hitObj.userData.warpZone);
          return;
        }
        if (hitObj.userData?.pad) {
          onSoundEvent('open');
          onTriggerPad(hitObj.userData.pad);
          return;
        }
      }

      // 2. Otherwise raycast onto the island ground for Click-to-Drive autopilot!
      setRayFromClient(e.clientX, e.clientY);
      const gHits = raycaster.intersectObject(groundMesh, false);
      if (gHits.length > 0) {
        const pt = gHits[0].point;
        const tx = THREE.MathUtils.clamp(pt.x, -DRIVE_LIMIT + 1, DRIVE_LIMIT - 1);
        const tz = THREE.MathUtils.clamp(pt.z, -DRIVE_LIMIT + 1, DRIVE_LIMIT - 1);
        autoDriveTarget = { x: tx, z: tz };
        waypointGroup.position.set(tx, 0.01, tz);
        waypointGroup.visible = true;
        onSoundEvent('clickDrive');
      }
    }
  });

  canvas.addEventListener('dblclick', () => {
    if (!paused) resetCamera();
  });

  canvas.addEventListener(
    'wheel',
    (e) => {
      if (paused) return;
      e.preventDefault();
      camDist = THREE.MathUtils.clamp(camDist + e.deltaY * 0.014, 12.2, 33.0);
    },
    { passive: false },
  );

  function resize() {
    const w = Math.max(window.innerWidth, 320);
    const h = Math.max(window.innerHeight, 320);
    renderer.setPixelRatio(getDpr());
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < 640 ? 46 : 37;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  function computeZoneKey(x, z) {
    if (x < -14.2 && z < -8.5) return 'memes';
    if (z < -6.8) return 'projects';
    if (x > 13.5) return 'skills';
    if (x < -12.8) return 'about';
    if (z > 13.2) return x < 0 ? 'archive' : 'contact';
    return 'spawn';
  }

  // ---- Proper Sloped Ramp Query (Blocks Side/Back Wall Snapping!)
  function evaluateRamps(x, z, prevY) {
    for (const r of ramps) {
      const dx = Math.abs(x - r.x);
      const zMin = r.z - r.len * 0.5;
      const zMax = r.z + r.len * 0.5;
      if (dx <= r.w * 0.52 && z >= zMin && z <= zMax) {
        const t = THREE.MathUtils.clamp((zMax - z) / r.len, 0, 1);
        const h = t * r.h;
        // Only allow driving onto the ramp if the car is already near/above the ramp height (entering from low south end or airborne)!
        if (prevY + 0.36 >= h) {
          return { onRamp: true, h, slope: r.slope, blocked: false, r };
        }
        return { onRamp: false, h: 0, slope: 0, blocked: true, r };
      }
    }
    return { onRamp: false, h: 0, slope: 0, blocked: false, r: null };
  }

  // =========================================================================
  // 14. MAIN SIMULATION & RENDER LOOP (60 FPS)
  // =========================================================================
  let lastTime = performance.now() / 1000;
  let telemetryTimer = 0;
  let frames = 0;
  let rafId = 0;
  let hitSoundCooldown = 0;

  function stepCarPhysics(dt, now) {
    if (warpAnim) {
      warpAnim.t += dt;
      const u = Math.min(1, warpAnim.t / warpAnim.dur);
      const ease = 1 - Math.pow(1 - u, 3);
      car.x = THREE.MathUtils.lerp(warpAnim.sx, warpAnim.tx, ease);
      car.z = THREE.MathUtils.lerp(warpAnim.sz, warpAnim.tz, ease);
      car.y = Math.sin(u * Math.PI) * 1.45;
      car.heading = THREE.MathUtils.lerp(warpAnim.sh, warpAnim.th, ease);
      if (u >= 1) {
        car.y = 0;
        car.landingSquish = 0.16;
        warpAnim = null;
      }
      return;
    }

    let fwd = paused ? 0 : (controls.forward ? 1 : 0) - (controls.backward ? 1 : 0);
    let turnIn = paused ? 0 : (controls.left ? 1 : 0) - (controls.right ? 1 : 0);

    // Click-to-Drive Autopilot Steering when no manual keys are held!
    if (!paused && fwd === 0 && turnIn === 0 && autoDriveTarget) {
      const dx = autoDriveTarget.x - car.x;
      const dz = autoDriveTarget.z - car.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 1.35) {
        autoDriveTarget = null;
        waypointGroup.visible = false;
      } else {
        // Desired heading where (-sin(h), -cos(h)) points along (dx, dz)
        const desiredHeading = Math.atan2(-dx, -dz);
        const diff = shortAngleDist(car.heading, desiredHeading);
        turnIn = THREE.MathUtils.clamp(diff * 1.85, -1, 1);
        fwd = Math.abs(diff) > 1.75 && car.speed < 2 ? 0.55 : dist < 4.0 ? 0.65 : 1.0;
      }
    }

    const boosting = !paused && controls.boost && (fwd > 0 || car.speed > 2);
    const handbraking = !paused && controls.brake;

    const maxSpeed = boosting ? 29.0 : 18.0;
    const accel = boosting ? 36.5 : 22.0;

    let accelFeel = 0;
    if (fwd > 0) {
      car.speed += accel * fwd * dt;
      accelFeel = boosting ? 1.45 : 1.0;
    } else if (fwd < 0) {
      car.speed -= (car.speed > 0.5 ? 29.0 : 14.5) * dt;
      accelFeel = -1.1;
    } else {
      car.speed *= Math.exp(-3.4 * dt);
      if (Math.abs(car.speed) < 0.08) car.speed = 0;
    }

    if (handbraking) {
      car.speed *= Math.exp(-5.8 * dt);
      accelFeel = -1.2;
    }

    car.speed = THREE.MathUtils.clamp(car.speed, -9.5, maxSpeed);

    const targetSteer = turnIn * 0.56;
    car.steer = THREE.MathUtils.lerp(car.steer, targetSteer, 1 - Math.exp(-12 * dt));

    if (Math.abs(car.speed) > 0.15) {
      const dirSign = car.speed >= 0 ? 1 : -1;
      const speedFactor = Math.min(Math.abs(car.speed) / 5.2, 1.0);
      const driftBoost = handbraking ? 1.48 : 1.0;
      car.heading += car.steer * 2.6 * speedFactor * driftBoost * dirSign * dt;
    }

    const dirX = -Math.sin(car.heading);
    const dirZ = -Math.cos(car.heading);
    const prevX = car.x;
    const prevZ = car.z;
    const prevY = car.y;

    car.x += dirX * car.speed * dt;
    car.z += dirZ * car.speed * dt;

    // Island shoreline curb clamp
    if (Math.abs(car.x) > DRIVE_LIMIT) {
      car.x = Math.sign(car.x) * DRIVE_LIMIT;
      car.speed *= -0.28;
    }
    if (Math.abs(car.z) > DRIVE_LIMIT) {
      car.z = Math.sign(car.z) * DRIVE_LIMIT;
      car.speed *= -0.28;
    }

    // Ramp & Jump Physics
    const rampRes = evaluateRamps(car.x, car.z, prevY);
    let activeSlopePitch = 0;
    if (rampRes.blocked) {
      // Hit tall side/back wall of jump ramp — push out cleanly!
      car.x = prevX;
      car.z = prevZ;
      car.speed *= -0.32;
    } else if (car.y <= rampRes.h + 0.08 && car.vy <= 0.2) {
      car.y = rampRes.h;
      if (rampRes.onRamp) {
        activeSlopePitch = rampRes.slope * (-dirZ); // Pitch nose up when driving up slope!
      }
      if (rampRes.h > 0.82 && car.speed > 7.2 && dirZ < -0.45) {
        car.vy = Math.min(car.speed * 0.5, 11.2);
        car.airborne = true;
        onSoundEvent('jump');
      } else {
        if (car.airborne) {
          car.landingSquish = 0.22;
          car.airborne = false;
          onSoundEvent('land');
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            spawnParticle(car.x, 0.2, car.z, Math.cos(a) * 2.4, 1.1, Math.sin(a) * 2.4, '#f5d4b0', 0.48, 0.45);
          }
        }
        car.vy = (car.y - prevY) / Math.max(dt, 0.008);
        if (rampRes.h === 0) car.vy = 0;
      }
    } else {
      car.vy -= 25.5 * dt;
      car.y += car.vy * dt;
      car.airborne = true;
      if (car.y <= rampRes.h) {
        car.y = rampRes.h;
        car.vy = 0;
        car.airborne = false;
        car.landingSquish = 0.24;
        onSoundEvent('land');
      }
    }

    // Static collider pushout
    const carRadius = 1.16;
    for (const sc of staticColliders) {
      const dx = car.x - sc.x;
      const dz = car.z - sc.z;
      const minD = carRadius + sc.r;
      const dSq = dx * dx + dz * dz;
      if (dSq < minD * minD && dSq > 0.0001) {
        const d = Math.sqrt(dSq);
        const nx = dx / d;
        const nz = dz / d;
        car.x = sc.x + nx * minD;
        car.z = sc.z + nz * minD;
        car.speed *= 0.45;
      }
    }

    const targetPitch = activeSlopePitch - accelFeel * 0.068 + (car.airborne ? 0.14 : 0);
    const targetRoll = -car.steer * Math.min(Math.abs(car.speed) / 14, 1.2) * 0.14 * (car.speed >= 0 ? 1 : -1);
    car.pitch = THREE.MathUtils.lerp(car.pitch, targetPitch, 1 - Math.exp(-10 * dt));
    car.roll = THREE.MathUtils.lerp(car.roll, targetRoll, 1 - Math.exp(-10 * dt));
    car.landingSquish = THREE.MathUtils.lerp(car.landingSquish, 0, 1 - Math.exp(-10 * dt));

    const engineBob = Math.sin(now * (Math.abs(car.speed) > 1 ? 26 : 8)) * (Math.abs(car.speed) > 1 ? 0.016 : 0.005);
    chassisGroup.rotation.x = car.pitch;
    chassisGroup.rotation.z = car.roll;
    chassisGroup.position.y = -car.landingSquish + engineBob;

    // Horn sonic ring animation
    if (hornAnim > 0) {
      hornAnim = Math.max(0, hornAnim - dt * 2.2);
      const s = 1 + (1 - hornAnim) * 4.2;
      hornRing.scale.setScalar(s);
      hornRingMat.opacity = hornAnim * 0.85;
    } else {
      hornRingMat.opacity = 0;
    }

    antennaPivot.rotation.x = THREE.MathUtils.lerp(
      antennaPivot.rotation.x,
      THREE.MathUtils.clamp(car.speed * 0.028, -0.35, 0.65),
      1 - Math.exp(-8 * dt),
    );
    antennaPivot.rotation.z = THREE.MathUtils.lerp(antennaPivot.rotation.z, -car.roll * 2.4, 1 - Math.exp(-8 * dt));

    const brakingVisual = fwd < 0 || handbraking;
    brakeLightMat.emissiveIntensity = THREE.MathUtils.lerp(
      brakeLightMat.emissiveIntensity,
      brakingVisual ? 3.4 : 0.65,
      1 - Math.exp(-14 * dt),
    );

    turboFlames.forEach((fg, idx) => {
      fg.visible = boosting;
      if (boosting) {
        const flick = 0.8 + Math.sin(now * 58 + idx * 2.4) * 0.35;
        fg.scale.set(1, 1, flick);
      }
    });

    car.wheelSpin -= (car.speed * dt) / wheelRadius;
    for (const w of wheels) {
      if (w.front) w.pivot.rotation.y = car.steer;
      w.spinGroup.rotation.x = car.wheelSpin;
    }

    car.dustTimer -= dt;
    const kickingDust =
      !car.airborne &&
      ((Math.abs(car.speed) > 4.2 && (boosting || handbraking || Math.abs(turnIn) > 0)) ||
        (fwd > 0 && car.speed > 1.5 && car.speed < 11));
    if (kickingDust && car.dustTimer <= 0) {
      car.dustTimer = boosting ? 0.032 : 0.068;
      const rightX = Math.cos(car.heading);
      const rightZ = -Math.sin(car.heading);
      for (const side of [-0.85, 0.85]) {
        const rx = car.x - dirX * 1.15 + rightX * side;
        const rz = car.z - dirZ * 1.15 + rightZ * side;
        spawnParticle(
          rx,
          0.22,
          rz,
          -dirX * 1.6 + (Math.random() - 0.5) * 1.1,
          0.9 + Math.random() * 0.7,
          -dirZ * 1.6 + (Math.random() - 0.5) * 1.1,
          boosting ? '#fed7aa' : '#f7dec2',
          boosting ? 0.5 : 0.36,
          boosting ? 0.42 : 0.55,
        );
      }
    }
  }

  function stepDynamicPropsAndBall(dt) {
    hitSoundCooldown = Math.max(0, hitSoundCooldown - dt);
    const dirX = -Math.sin(car.heading);
    const dirZ = -Math.cos(car.heading);
    const carVx = dirX * car.speed;
    const carVz = dirZ * car.speed;

    const carSpheres = [
      { x: car.x + dirX * 0.72, z: car.z + dirZ * 0.72, r: 0.96 },
      { x: car.x - dirX * 0.72, z: car.z - dirZ * 0.72, r: 0.96 },
    ];

    // ---- Soccer Ball Physics & Goal Detection!
    ball.goalCooldown = Math.max(0, ball.goalCooldown - dt);
    for (const cs of carSpheres) {
      const bdx = ball.x - cs.x;
      const bdz = ball.z - cs.z;
      const minBD = ballRadius + cs.r;
      const bdSq = bdx * bdx + bdz * bdz;
      if (bdSq < minBD * minBD && Math.abs(ball.y - (car.y + 0.75)) < 1.5) {
        const bd = Math.max(Math.sqrt(bdSq), 0.01);
        const nx = bdx / bd;
        const nz = bdz / bd;
        ball.x = cs.x + nx * (minBD + 0.05);
        ball.z = cs.z + nz * (minBD + 0.05);
        const kick = Math.max(Math.abs(car.speed) * 1.35, 8.5);
        ball.vx = carVx * 0.65 + nx * kick;
        ball.vz = carVz * 0.65 + nz * kick;
        ball.vy = Math.max(ball.vy, 3.2 + Math.abs(car.speed) * 0.22);
        if (hitSoundCooldown <= 0) {
          onSoundEvent('kick');
          hitSoundCooldown = 0.12;
        }
        break;
      }
    }

    ball.vy -= 22 * dt;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.z += ball.vz * dt;
    if (ball.y <= ballRadius) {
      ball.y = ballRadius;
      if (ball.vy < -1.5) ball.vy = -ball.vy * 0.65;
      else ball.vy = 0;
      const drag = Math.exp(-1.25 * dt);
      ball.vx *= drag;
      ball.vz *= drag;
    }
    if (Math.abs(ball.x) > DRIVE_LIMIT) {
      ball.x = Math.sign(ball.x) * DRIVE_LIMIT;
      ball.vx *= -0.75;
    }
    if (Math.abs(ball.z) > DRIVE_LIMIT) {
      ball.z = Math.sign(ball.z) * DRIVE_LIMIT;
      ball.vz *= -0.75;
    }
    soccerBallMesh.position.set(ball.x, ball.y, ball.z);
    soccerBallMesh.rotation.x += (ball.vz * dt) / ballRadius;
    soccerBallMesh.rotation.z -= (ball.vx * dt) / ballRadius;

    // Transform ball into Goal local space to check GOAL!
    const relX = ball.x - GOAL.x;
    const relZ = ball.z - GOAL.z;
    const gx = relX * gCos - relZ * gSin;
    const gz = relX * gSin + relZ * gCos;
    if (
      ball.goalCooldown <= 0 &&
      Math.abs(gx) < GOAL.w * 0.46 &&
      gz > 0.15 &&
      gz < GOAL.d + 0.3 &&
      ball.y < GOAL.h
    ) {
      ball.goalCooldown = 2.5;
      onSoundEvent('goal');
      onGoalScored();
      const confettiColors = ['#2563eb', '#f59e0b', '#10b981', '#ec4899', '#38bdf8'];
      for (let c = 0; c < 26; c++) {
        const ang = (c / 26) * Math.PI * 2;
        const spd = 3.5 + Math.random() * 5.5;
        spawnParticle(
          GOAL.x,
          1.4,
          GOAL.z,
          Math.cos(ang) * spd,
          4.5 + Math.random() * 5.0,
          Math.sin(ang) * spd,
          confettiColors[c % confettiColors.length],
          0.48,
          1.1,
        );
      }
      setTimeout(() => {
        ball.x = ball.homeX;
        ball.y = ballRadius + 2.5;
        ball.z = ball.homeZ;
        ball.vx = ball.vz = 0;
        ball.vy = 0;
      }, 950);
    }

    // ---- Skill Bricks & Cones Physics
    const wakeNearby = (cx, cz, radius) => {
      const rSq = radius * radius;
      for (const q of dynamicProps) {
        if (q.awake) continue;
        const dx = q.x - cx;
        const dz = q.z - cz;
        if (dx * dx + dz * dz < rSq) {
          q.awake = true;
          q.vy += 0.45;
        }
      }
    };

    for (const p of dynamicProps) {
      for (const cs of carSpheres) {
        const dx = p.x - cs.x;
        const dz = p.z - cs.z;
        const minD = p.radius + cs.r;
        const dSq = dx * dx + dz * dz;
        if (dSq < minD * minD && Math.abs(p.y - (car.y + 0.75)) < 1.35) {
          const d = Math.max(Math.sqrt(dSq), 0.01);
          const nx = dx / d;
          const nz = dz / d;
          const overlap = minD - d;
          p.x += nx * (overlap + 0.04);
          p.z += nz * (overlap + 0.04);

          const impactSpeed = Math.max(Math.abs(car.speed), 5.5);
          const mult = p.kind === 'cone' ? 1.45 : 1.1;
          p.vx = carVx * 0.92 + nx * impactSpeed * 0.72 * mult;
          p.vz = carVz * 0.92 + nz * impactSpeed * 0.72 * mult;
          p.vy = Math.max(p.vy, 3.6 + impactSpeed * 0.28);
          p.wx += (Math.random() - 0.5) * 14;
          p.wy += (Math.random() - 0.5) * 14;
          p.wz += (Math.random() - 0.5) * 14;
          p.awake = true;

          wakeNearby(p.x, p.z, 2.8);
          car.speed *= 0.98;
          spawnParticle(p.x, p.y, p.z, nx * 2.5, 2.2, nz * 2.5, '#fff3e0', 0.42, 0.4);
          if (hitSoundCooldown <= 0) {
            onSoundEvent('brick');
            hitSoundCooldown = 0.08;
          }
          break;
        }
      }
    }

    for (let i = 0; i < dynamicProps.length; i++) {
      const a = dynamicProps[i];
      if (!a.awake) continue;
      for (let j = i + 1; j < dynamicProps.length; j++) {
        const b = dynamicProps[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dz = b.z - a.z;
        const minD = a.radius + b.radius;
        const dSq = dx * dx + dy * dy + dz * dz;
        if (dSq < minD * minD && dSq > 0.0001) {
          const d = Math.sqrt(dSq);
          const nx = dx / d;
          const ny = dy / d;
          const nz = dz / d;
          const pen = (minD - d) * 0.5;
          a.x -= nx * pen;
          a.y = Math.max(a.halfH, a.y - ny * pen);
          a.z -= nz * pen;
          b.x += nx * pen;
          b.y = Math.max(b.halfH, b.y + ny * pen);
          b.z += nz * pen;

          if (!b.awake) b.awake = true;
          const rvx = b.vx - a.vx;
          const rvy = b.vy - a.vy;
          const rvz = b.vz - a.vz;
          const velN = rvx * nx + rvy * ny + rvz * nz;
          if (velN < 0) {
            const imp = -1.35 * velN * 0.5;
            a.vx -= nx * imp;
            a.vy -= ny * imp;
            a.vz -= nz * imp;
            b.vx += nx * imp;
            b.vy += ny * imp;
            b.vz += nz * imp;
            b.wx += (Math.random() - 0.5) * 6;
            b.wz += (Math.random() - 0.5) * 6;
          }
        }
      }
    }

    for (const p of dynamicProps) {
      if (!p.awake) continue;
      p.vy -= 26 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;

      p.rx += p.wx * dt;
      p.ry += p.wy * dt;
      p.rz += p.wz * dt;

      if (p.y <= p.halfH) {
        p.y = p.halfH;
        if (p.vy < -1.4) {
          p.vy = -p.vy * 0.42;
          p.wx *= 0.72;
          p.wz *= 0.72;
        } else {
          p.vy = 0;
        }
        const f = Math.exp(-3.6 * dt);
        p.vx *= f;
        p.vz *= f;
        const af = Math.exp(-4.6 * dt);
        p.wx *= af;
        p.wy *= af;
        p.wz *= af;
      }

      if (Math.abs(p.x) > DRIVE_LIMIT) {
        p.x = Math.sign(p.x) * DRIVE_LIMIT;
        p.vx *= -0.5;
      }
      if (Math.abs(p.z) > DRIVE_LIMIT) {
        p.z = Math.sign(p.z) * DRIVE_LIMIT;
        p.vz *= -0.5;
      }

      p.mesh.position.set(p.x, p.y, p.z);
      p.mesh.rotation.set(p.rx, p.ry, p.rz);
    }
  }

  function stepParticles(dt) {
    for (const p of particles) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.mesh.visible = false;
        continue;
      }
      const ratio = p.life / p.maxLife;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.vy -= 2.2 * dt;
      p.mesh.scale.setScalar(p.scale0 * (1.5 - ratio * 0.6));
      p.mat.opacity = ratio * 0.78;
    }
  }

  function tick() {
    rafId = requestAnimationFrame(tick);
    if (document.hidden) return;

    const now = performance.now() / 1000;
    const dt = Math.min(now - lastTime, 0.05);
    lastTime = now;
    oceanMat.uniforms.uTime.value = now;

    stepCarPhysics(dt, now);
    stepDynamicPropsAndBall(dt);
    stepParticles(dt);

    carRoot.position.set(car.x, car.y, car.z);
    carRoot.rotation.y = car.heading;
    carContactShadow.position.set(car.x, 0.026, car.z);
    carContactShadow.rotation.z = -car.heading;
    const shScale = Math.max(0.55, 1 - car.y * 0.14);
    carContactShadow.scale.setScalar(shScale);

    sunLight.position.set(car.x + 24, 34, car.z + 18);
    sunLight.target.position.set(car.x, 0, car.z);
    sunLight.target.updateMatrixWorld();

    // Smooth Orbitable + Zoomable Isometric Follow Camera
    const dirX = -Math.sin(car.heading);
    const dirZ = -Math.cos(car.heading);
    const boosting = !paused && controls.boost && (controls.forward || car.speed > 2);
    const pullback = boosting ? 1.12 : 1.0;
    const lookAhead = THREE.MathUtils.clamp(car.speed * 0.22, -1.6, 4.6);

    const { ox, oy, oz } = computeCameraOffset(camDist * pullback, camYaw, camPitch);
    const desiredCamX = car.x + ox + dirX * lookAhead * 0.35;
    const desiredCamY = oy + car.y * 0.35;
    const desiredCamZ = car.z + oz + dirZ * lookAhead * 0.35;

    const camEase = 1 - Math.exp(-6.2 * dt);
    camPos.x = THREE.MathUtils.lerp(camPos.x, desiredCamX, camEase);
    camPos.y = THREE.MathUtils.lerp(camPos.y, desiredCamY, camEase);
    camPos.z = THREE.MathUtils.lerp(camPos.z, desiredCamZ, camEase);
    camera.position.copy(camPos);

    const desiredLookX = car.x + dirX * lookAhead * 0.55;
    const desiredLookZ = car.z - 1.6 + dirZ * lookAhead * 0.55;
    camLook.x = THREE.MathUtils.lerp(camLook.x, desiredLookX, camEase);
    camLook.y = THREE.MathUtils.lerp(camLook.y, 0.75 + car.y * 0.25, camEase);
    camLook.z = THREE.MathUtils.lerp(camLook.z, desiredLookZ, camEase);
    camera.lookAt(camLook);

    const baseFov = window.innerWidth < 640 ? 46 : 37;
    const targetFov = baseFov + (boosting ? 4.2 : 0);
    if (Math.abs(camera.fov - targetFov) > 0.02) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 1 - Math.exp(-6 * dt));
      camera.updateProjectionMatrix();
    }

    if (waypointGroup.visible) {
      wpRing.scale.setScalar(0.85 + Math.sin(now * 6) * 0.18);
      wpPin.position.y = 0.72 + Math.sin(now * 5) * 0.18;
      wpPin.rotation.y = now * 3;
    }

    let nearestPad = null;
    let nearestDist = Infinity;
    for (const pad of interactivePads) {
      const d = Math.hypot(car.x - pad.x, car.z - pad.z);
      const inside = d < pad.radius;
      if (inside && d < nearestDist) {
        nearestDist = d;
        nearestPad = pad;
      }
      const pulse = 1 + Math.sin(now * 3.4 + pad.x) * (inside ? 0.12 : 0.05);
      pad.ringMesh.scale.setScalar(inside ? 1.12 * pulse : pulse);
      pad.ringMat.opacity = inside ? 0.96 : 0.48 + Math.sin(now * 3 + pad.z) * 0.12;
      pad.beacon.rotation.y = now * (inside ? 3.2 : 1.4);
      pad.beacon.position.y = 0.85 + Math.sin(now * 2.8 + pad.x) * 0.16;
    }

    if (nearestPad !== activePad) {
      activePad = nearestPad;
      if (activePad) onSoundEvent('padEnter');
      onPadChange(activePad);
    }

    if (!reducedMotion) {
      for (const o of animatedOrnaments) {
        o.mesh.rotation.y = now * o.spin + o.phase;
        if (!o.noBob) o.mesh.position.y = o.baseY + Math.sin(now * 2.1 + o.phase) * 0.18;
      }
      flagPivot.rotation.x = Math.sin(now * 2.6) * 0.22;
      wmRotor.rotation.z = -now * 0.95;
    }

    telemetryTimer += dt;
    if (telemetryTimer >= 0.05) {
      telemetryTimer = 0;
      currentZoneKey = computeZoneKey(car.x, car.z);
      onTelemetry({
        kmh: Math.round(Math.abs(car.speed) * 4.2),
        boosting,
        drifting: !paused && controls.brake && Math.abs(car.speed) > 3,
        zone: currentZoneKey,
        x: car.x,
        z: car.z,
        heading: car.heading,
      });
    }

    renderer.render(scene, camera);

    if (++frames === 2) {
      window.__ready = true;
    }
  }

  rafId = requestAnimationFrame(tick);

  return {
    scene,
    camera,
    renderer,
    setControl,
    clearControls,
    setPaused,
    resetWorld,
    resetCamera,
    honkHorn,
    warpToZone,
    warpToProject,
    warpToMeme,
    triggerActivePad,
    dispose() {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      renderer.dispose();
    },
  };
}
