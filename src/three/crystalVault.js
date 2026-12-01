// =========================================================================
// BRUTALIST CRYSTAL ARTIFACT VAULT — 3D Exhibition Stage (Three.js 0.169)
// Inspired by Awwwards SOTY 2024 (igloo.inc + unseen.co)
// Cold monochromatic glacial slate vault, volumetric spotlight, procedural
// architectural plinth, 350 crystalline ice-dust motes, and 6 sculpted
// refractive crystal artifacts with dynamic exploding wireframe cages.
// =========================================================================

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { canvasTex, rng } from './kit.js';

const VAULT_BG = '#080b10';
const DEFAULT_CAM_POS = new THREE.Vector3(0.0, 1.05, 6.45);
const DEFAULT_TARGET = new THREE.Vector3(0.0, 0.12, 0.0);

// -------------------------------------------------------------------------
// Procedural Frost Micro-Striation Texture (for ice roughness & bump)
// -------------------------------------------------------------------------
function createFrostTexture() {
  const rand = rng(202603);
  return canvasTex(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#242424';
      ctx.fillRect(0, 0, w, h);

      // Subtle cloudy frost patches
      for (let i = 0; i < 140; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const r = 18 + rand() * 72;
        const g = ctx.createRadialGradient(x, y, 2, x, y, r);
        const v = Math.floor(38 + rand() * 58);
        g.addColorStop(0, `rgba(${v},${v},${v},0.34)`);
        g.addColorStop(1, 'rgba(30,30,30,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }

      // Crystalline fracture hairlines
      ctx.lineCap = 'round';
      for (let i = 0; i < 180; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const angle = rand() * Math.PI * 2;
        const len = 14 + rand() * 88;
        const lum = Math.floor(70 + rand() * 140);
        ctx.strokeStyle = `rgba(${lum},${lum},${lum},${0.08 + rand() * 0.22})`;
        ctx.lineWidth = 0.6 + rand() * 1.6;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
        ctx.stroke();
      }
    },
    { srgb: false, repeat: [2, 2], aniso: 4 },
  );
}

// -------------------------------------------------------------------------
// Custom GLSL Shaders (Backdrop, Volumetric Beam, Floor Grid, Fresnel, Core, Dust)
// -------------------------------------------------------------------------
function createBackdropMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uAccent: { value: new THREE.Color('#7dd3fc') },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vDir;
      uniform float uTime;
      uniform vec3 uAccent;
      void main() {
        float h = clamp(vDir.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 abyss = vec3(0.025, 0.036, 0.056);
        vec3 slate = vec3(0.052, 0.078, 0.116);
        vec3 zenith = vec3(0.035, 0.052, 0.082);
        vec3 col = mix(abyss, slate, smoothstep(0.28, 0.54, h));
        col = mix(col, zenith, smoothstep(0.58, 0.95, h));

        // Subtle glacial skylight halo behind the vault stage
        float halo = exp(-pow((vDir.y - 0.12) * 3.8, 2.0)) * (0.45 + 0.55 * max(0.0, -vDir.z));
        float wave = 0.5 + 0.5 * sin(vDir.x * 4.5 + uTime * 0.18);
        col += mix(vec3(0.11, 0.2, 0.3), uAccent * 0.24, wave * 0.35) * halo * 0.32;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

function createVolumetricBeamMaterial(intensity = 1.0) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color('#bae6fd') },
      uIntensity: { value: intensity },
      uExplode: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vViewDirW;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vViewDirW = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vViewDirW;
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uIntensity;
      uniform float uExplode;

      void main() {
        float edgeFade = pow(abs(dot(normalize(vNormalW), normalize(vViewDirW))), 1.85);
        float topFade = smoothstep(1.0, 0.72, vUv.y);
        float bottomFade = smoothstep(0.0, 0.38, vUv.y);
        float heightBoost = mix(0.45, 1.25, vUv.y);
        float streak = 0.82 + 0.18 * sin(vUv.x * 18.8495 + uTime * 0.24 + vUv.y * 2.5);
        float alpha = edgeFade * topFade * bottomFade * heightBoost * streak * uIntensity * (0.11 + uExplode * 0.045);
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
}

function createFloorGridMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uAccent: { value: new THREE.Color('#7dd3fc') },
      uExplode: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vWorldPos;
      uniform float uTime;
      uniform vec3 uAccent;
      uniform float uExplode;

      float gridLine(vec2 p, float stepSize, float width) {
        vec2 coord = p / stepSize;
        vec2 grid = abs(fract(coord - 0.5) - 0.5) / max(fwidth(coord), vec2(0.0005));
        float line = min(grid.x, grid.y);
        return 1.0 - smoothstep(0.0, width, line);
      }

      void main() {
        vec2 p = vWorldPos.xz;
        float dist = length(p);

        float major = gridLine(p, 2.0, 1.35);
        float minor = gridLine(p, 0.5, 1.05);

        // Concentric museum measurement rings
        float ring1 = 1.0 - smoothstep(0.0, 0.028, abs(dist - 2.65));
        float ring2 = 1.0 - smoothstep(0.0, 0.022, abs(dist - 4.35));
        float ring3 = 1.0 - smoothstep(0.0, 0.022, abs(dist - 6.8));

        // Crosshairs on major intersections
        vec2 cell = abs(fract(p / 2.0 - 0.5) - 0.5);
        float crossX = step(cell.x, 0.012) * step(cell.y, 0.055);
        float crossY = step(cell.y, 0.012) * step(cell.x, 0.055);
        float crossMark = max(crossX, crossY);

        // Subtle glacial caustic light pool beneath the artifact
        float ripple = 0.5 + 0.5 * sin(dist * 3.8 - uTime * 1.45);
        float caustic = exp(-dist * dist * 0.14) * (0.42 + 0.22 * ripple + uExplode * 0.28);

        float radialFade = 1.0 - smoothstep(3.5, 17.5, dist);
        float innerMask = smoothstep(1.75, 2.2, dist);

        vec3 gridCol = vec3(0.45, 0.64, 0.82);
        vec3 lineLight = gridCol * (major * 0.24 + minor * 0.075 + crossMark * 0.22) * innerMask;
        lineLight += mix(gridCol, uAccent, 0.55) * (ring1 * 0.38 + ring2 * 0.2 + ring3 * 0.12);
        lineLight += mix(vec3(0.76, 0.93, 1.0), uAccent, 0.45) * caustic * 0.34;

        float alpha = clamp((major * 0.34 + minor * 0.12 + ring1 * 0.5 + ring2 * 0.25 + ring3 * 0.15 + caustic * 0.48) * radialFade, 0.0, 0.92);
        gl_FragColor = vec4(lineLight, alpha);
      }
    `,
  });
}

function createFresnelShellMaterial(accentHex) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color('#d8f4ff') },
      uAccent: { value: new THREE.Color(accentHex) },
      uHover: { value: 0 },
      uExplode: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalW;
      varying vec3 vViewDirW;
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vViewDirW = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vNormalW;
      varying vec3 vViewDirW;
      varying vec3 vWorldPos;
      uniform float uTime;
      uniform vec3 uColor;
      uniform vec3 uAccent;
      uniform float uHover;
      uniform float uExplode;

      void main() {
        vec3 N = normalize(vNormalW);
        vec3 V = normalize(vViewDirW);
        float ndotv = clamp(dot(N, V), 0.0, 1.0);
        float fresnel = pow(1.0 - ndotv, 2.35);

        // Glacial frost sheen sweeping across crystal facets
        float sweep = smoothstep(0.65, 1.0, sin(vWorldPos.y * 4.4 - uTime * 1.35 + vWorldPos.x * 1.8) * 0.5 + 0.5);
        // Subtle specular top glint
        float topGlint = pow(max(dot(N, normalize(vec3(0.3, 0.92, 0.4))), 0.0), 5.0);

        float boost = 1.0 + uHover * 0.48 + uExplode * 0.55;
        vec3 col = mix(uAccent, uColor, fresnel * 0.72 + topGlint * 0.28);
        float alpha = clamp((fresnel * 0.62 + sweep * 0.14 + topGlint * 0.16) * boost, 0.0, 0.88);

        gl_FragColor = vec4(col * (1.05 + uExplode * 0.25), alpha);
      }
    `,
  });
}

function createCoreMaterial(accentHex) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uAccent: { value: new THREE.Color(accentHex) },
      uExplode: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalW;
      varying vec3 vViewDirW;
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vViewDirW = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vNormalW;
      varying vec3 vViewDirW;
      varying vec3 vLocalPos;
      uniform float uTime;
      uniform vec3 uAccent;
      uniform float uExplode;

      void main() {
        float ndotv = clamp(abs(dot(normalize(vNormalW), normalize(vViewDirW))), 0.0, 1.0);
        float pulse = 0.88 + 0.12 * sin(uTime * 2.2 + vLocalPos.y * 5.0);
        vec3 deepIce = uAccent * 0.55;
        vec3 hotIce = vec3(0.92, 0.98, 1.0);
        vec3 col = mix(hotIce, deepIce, pow(ndotv, 0.75)) * pulse * (1.35 + uExplode * 0.55);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

function createIceDust(count = 350) {
  const rand = rng(90421);
  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const scales = new Float32Array(count);
  const speeds = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const angle = rand() * Math.PI * 2;
    const radius = 0.65 + Math.pow(rand(), 0.72) * 6.8;
    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = -1.75 + rand() * 6.2;
    positions[i * 3 + 2] = Math.sin(angle) * radius;
    phases[i] = rand() * Math.PI * 2;
    scales[i] = 0.55 + rand() * 1.45;
    speeds[i] = 0.14 + rand() * 0.36;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uAccent: { value: new THREE.Color('#bae6fd') },
      uExplode: { value: 0 },
    },
    vertexShader: /* glsl */ `
      attribute float aPhase;
      attribute float aScale;
      attribute float aSpeed;
      varying float vTwinkle;
      varying float vFade;
      uniform float uTime;
      uniform float uPixelRatio;
      uniform float uExplode;

      void main() {
        vec3 p = position;
        float t = uTime * aSpeed + aPhase;
        // Slow upward thermal drift wrapped cleanly in exhibition column
        p.y = mod(p.y + 1.75 + uTime * (0.08 + aSpeed * 0.14), 6.2) - 1.75;
        float swirl = uTime * 0.055 * (0.5 + aSpeed);
        float c = cos(swirl);
        float s = sin(swirl);
        vec2 rxz = mat2(c, -s, s, c) * p.xz;
        p.xz = rxz * (1.0 + uExplode * 0.08);
        p.x += sin(t * 1.4) * 0.12;
        p.z += cos(t * 1.1) * 0.12;

        vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mvPos;
        gl_PointSize = clamp((19.0 * aScale * uPixelRatio) / max(-mvPos.z, 1.0), 1.5, 13.0);

        vTwinkle = 0.45 + 0.55 * sin(uTime * (1.8 + aSpeed * 2.4) + aPhase * 3.0);
        vFade = smoothstep(-1.75, -0.7, p.y) * smoothstep(4.45, 3.0, p.y);
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vTwinkle;
      varying float vFade;
      uniform vec3 uAccent;
      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv);
        if (d > 0.5) discard;
        // Faceted 4-point crystalline sparkle + soft icy core
        float diamond = max(0.0, 1.0 - (abs(uv.x) + abs(uv.y)) * 2.4);
        float star = pow(max(0.0, 1.0 - abs(uv.x) * 8.0) * max(0.0, 1.0 - abs(uv.y) * 2.2), 1.5)
                   + pow(max(0.0, 1.0 - abs(uv.y) * 8.0) * max(0.0, 1.0 - abs(uv.x) * 2.2), 1.5);
        float glow = exp(-d * d * 18.0);
        float alpha = clamp((diamond * 0.65 + star * 0.45 + glow * 0.55) * vTwinkle * vFade * 0.78, 0.0, 0.92);
        vec3 col = mix(uAccent, vec3(0.95, 0.99, 1.0), 0.6);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, mat };
}

// -------------------------------------------------------------------------
// Helper: Build Paired Crystal Element (Ice Mesh + Fresnel Glaze + Exploding Cage)
// -------------------------------------------------------------------------
function createArtifactBuilder(frostTex, accentHex) {
  const group = new THREE.Group();
  const parts = [];
  const cages = [];
  const rings = [];
  const shards = [];
  const fresnelMats = [];
  let vertexCount = 0;
  let edgeCount = 0;

  const coreMat = createCoreMaterial(accentHex);

  const wireMat = new THREE.LineBasicMaterial({
    color: new THREE.Color('#c7eeff').lerp(new THREE.Color(accentHex), 0.25),
    transparent: true,
    opacity: 0.46,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const accentWireMat = new THREE.LineBasicMaterial({
    color: new THREE.Color('#e0f7ff'),
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const sharedFresnelMat = createFresnelShellMaterial(accentHex);
  fresnelMats.push(sharedFresnelMat);

  const iceMatCache = new Map();
  function makeIceMat(flatShading = true, tintBias = 0.14) {
    const key = `${flatShading ? 'f' : 's'}_${tintBias.toFixed(2)}`;
    if (iceMatCache.has(key)) return iceMatCache.get(key);
    const mat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#e2f2ff').lerp(new THREE.Color(accentHex), tintBias),
      transmission: 0.86,
      opacity: 1.0,
      transparent: true,
      ior: 1.45,
      thickness: 1.38,
      roughness: 0.12,
      metalness: 0.04,
      iridescence: 0.65,
      iridescenceIOR: 1.34,
      iridescenceThicknessRange: [130, 460],
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      attenuationColor: new THREE.Color('#67e8f9').lerp(new THREE.Color(accentHex), 0.3),
      attenuationDistance: 2.2,
      envMapIntensity: 1.65,
      roughnessMap: frostTex,
      bumpMap: frostTex,
      bumpScale: 0.016,
      flatShading,
    });
    iceMatCache.set(key, mat);
    return mat;
  }

  function addCrystalPart(
    geometry,
    {
      pos = [0, 0, 0],
      rot = [0, 0, 0],
      scale = [1, 1, 1],
      explodeDir = [0, 0.25, 0],
      explodeDist = 0.55,
      explodeRot = [0.22, 0.3, 0.15],
      cageScale = 1.045,
      cageExplodeScale = 1.24,
      cageExplodeExtra = 0.32,
      edgeThreshold = 14,
      flatShading = true,
      withCage = true,
      withFresnel = true,
      tintBias = 0.14,
    } = {},
  ) {
    vertexCount += geometry.attributes.position.count;

    const holder = new THREE.Group();
    holder.position.set(...pos);
    holder.rotation.set(...rot);
    holder.scale.set(...scale);

    const mesh = new THREE.Mesh(geometry, makeIceMat(flatShading, tintBias));
    mesh.userData.isCrystalHit = true;
    holder.add(mesh);

    if (withFresnel) {
      const glaze = new THREE.Mesh(geometry, sharedFresnelMat);
      glaze.scale.setScalar(1.01);
      holder.add(glaze);
    }

    group.add(holder);

    const dir = new THREE.Vector3(...explodeDir);
    if (dir.lengthSq() > 0.0001) dir.normalize();

    parts.push({
      obj: holder,
      basePos: new THREE.Vector3(...pos),
      baseRot: new THREE.Euler(...rot),
      baseScale: new THREE.Vector3(...scale),
      explodeDir: dir,
      explodeDist,
      explodeRot: new THREE.Vector3(...explodeRot),
    });

    if (withCage) {
      const eGeo = new THREE.EdgesGeometry(geometry, edgeThreshold);
      edgeCount += Math.floor(eGeo.attributes.position.count / 2);
      const cage = new THREE.LineSegments(eGeo, wireMat);
      cage.position.set(...pos);
      cage.rotation.set(...rot);
      cage.scale.set(scale[0] * cageScale, scale[1] * cageScale, scale[2] * cageScale);
      group.add(cage);

      cages.push({
        obj: cage,
        basePos: new THREE.Vector3(...pos),
        baseRot: new THREE.Euler(...rot),
        baseScale: new THREE.Vector3(scale[0] * cageScale, scale[1] * cageScale, scale[2] * cageScale),
        explodeDir: dir.clone(),
        explodeDist: explodeDist + cageExplodeExtra,
        explodeScale: cageExplodeScale,
        explodeRot: new THREE.Vector3(explodeRot[0] * 1.15, explodeRot[1] * 1.2, explodeRot[2] * 1.15),
      });
    }

    return holder;
  }

  function addCorePart(geometry, { pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], spinSpeed = 0.6 } = {}) {
    vertexCount += geometry.attributes.position.count;
    const mesh = new THREE.Mesh(geometry, coreMat);
    mesh.position.set(...pos);
    mesh.rotation.set(...rot);
    mesh.scale.set(...scale);
    mesh.userData.isCrystalHit = true;
    group.add(mesh);

    const eGeo = new THREE.EdgesGeometry(geometry, 12);
    edgeCount += Math.floor(eGeo.attributes.position.count / 2);
    const wire = new THREE.LineSegments(eGeo, accentWireMat);
    wire.scale.setScalar(1.08);
    mesh.add(wire);

    rings.push({
      obj: mesh,
      basePos: new THREE.Vector3(...pos),
      baseRot: new THREE.Euler(...rot),
      axis: new THREE.Vector3(0.25, 1.0, 0.18).normalize(),
      speed: spinSpeed,
      explodeScale: 1.16,
      explodeY: 0,
    });
    return mesh;
  }

  function addTelemetryRing(
    radius,
    {
      segments = 96,
      dashed = false,
      pos = [0, 0, 0],
      rot = [0, 0, 0],
      speed = 0.35,
      axis = [0, 1, 0],
      ticks = 12,
      explodeScale = 1.24,
      explodeY = 0,
      bright = false,
    } = {},
  ) {
    const pts = [];
    for (let i = 0; i < segments; i++) {
      if (dashed && i % 3 === 2) continue;
      const a0 = (i / segments) * Math.PI * 2;
      const a1 = ((i + 1) / segments) * Math.PI * 2;
      pts.push(Math.cos(a0) * radius, 0, Math.sin(a0) * radius);
      pts.push(Math.cos(a1) * radius, 0, Math.sin(a1) * radius);
    }
    for (let t = 0; t < ticks; t++) {
      const a = (t / ticks) * Math.PI * 2;
      const rIn = radius - 0.065;
      const rOut = radius + 0.065;
      pts.push(Math.cos(a) * rIn, 0, Math.sin(a) * rIn);
      pts.push(Math.cos(a) * rOut, 0, Math.sin(a) * rOut);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    edgeCount += pts.length / 6;

    const line = new THREE.LineSegments(geo, bright ? accentWireMat : wireMat);
    line.position.set(...pos);
    line.rotation.set(...rot);
    group.add(line);

    rings.push({
      obj: line,
      basePos: new THREE.Vector3(...pos),
      baseRot: new THREE.Euler(...rot),
      axis: new THREE.Vector3(...axis).normalize(),
      speed,
      explodeScale,
      explodeY,
    });
    return line;
  }

  function addFloatingShards(count = 12, radiusMin = 1.15, radiusMax = 1.65, seed = 41) {
    const rand = rng(seed);
    const shardGeo = new THREE.OctahedronGeometry(0.062, 0);
    const shardEdge = new THREE.EdgesGeometry(shardGeo, 10);
    const shardMat = makeIceMat(true, 0.2);

    for (let i = 0; i < count; i++) {
      const theta = (i / count) * Math.PI * 2 + rand() * 0.45;
      const phi = (rand() - 0.5) * 1.35;
      const r = radiusMin + rand() * (radiusMax - radiusMin);
      const bx = Math.cos(theta) * Math.cos(phi) * r;
      const by = Math.sin(phi) * r * 0.85;
      const bz = Math.sin(theta) * Math.cos(phi) * r;

      const sHolder = new THREE.Group();
      const sMesh = new THREE.Mesh(shardGeo, shardMat);
      const sWire = new THREE.LineSegments(shardEdge, accentWireMat);
      sWire.scale.setScalar(1.22);
      sHolder.add(sMesh, sWire);

      const s = 0.65 + rand() * 0.85;
      sHolder.scale.set(s * 0.72, s * 1.45, s * 0.72);
      sHolder.position.set(bx, by, bz);
      sHolder.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
      group.add(sHolder);

      vertexCount += shardGeo.attributes.position.count;
      edgeCount += Math.floor(shardEdge.attributes.position.count / 2);

      shards.push({
        obj: sHolder,
        basePos: new THREE.Vector3(bx, by, bz),
        dir: new THREE.Vector3(bx, by, bz).normalize(),
        explodeDist: 0.65 + rand() * 0.65,
        phase: rand() * Math.PI * 2,
        speed: 0.45 + rand() * 0.75,
      });
    }
  }

  return {
    group,
    parts,
    cages,
    rings,
    shards,
    coreMat,
    wireMat,
    accentWireMat,
    fresnelMats,
    addCrystalPart,
    addCorePart,
    addTelemetryRing,
    addFloatingShards,
    build(codename) {
      return {
        codename,
        accentHex,
        group,
        parts,
        cages,
        rings,
        shards,
        coreMat,
        wireMat,
        accentWireMat,
        fresnelMats,
        vertexCount,
        edgeCount,
      };
    },
  };
}

// -------------------------------------------------------------------------
// 6 Distinct Sculpted 3D Crystalline Project Artifacts
// -------------------------------------------------------------------------

// 01 · absen — Twin interlocking monolithic frosted-ice prisms + glowing core + orbiting wireframe ring
function buildArtifactAbsen(frostTex) {
  const b = createArtifactBuilder(frostTex, '#7dd3fc');

  // Monolith A (Backend Laravel slab)
  b.addCrystalPart(new RoundedBoxGeometry(0.84, 2.18, 0.56, 4, 0.075), {
    pos: [-0.36, 0.1, 0.14],
    rot: [0.08, 0.34, 0.17],
    explodeDir: [-0.88, 0.24, 0.42],
    explodeDist: 0.72,
    explodeRot: [-0.18, -0.35, 0.22],
    cageScale: 1.055,
    cageExplodeScale: 1.24,
    edgeThreshold: 12,
    flatShading: false,
  });

  // Monolith B (Mobile Flutter slab)
  b.addCrystalPart(new RoundedBoxGeometry(0.66, 1.88, 0.4, 4, 0.068), {
    pos: [0.42, -0.06, -0.16],
    rot: [-0.11, -0.38, -0.19],
    explodeDir: [0.88, -0.18, -0.44],
    explodeDist: 0.72,
    explodeRot: [0.22, 0.38, -0.24],
    cageScale: 1.06,
    cageExplodeScale: 1.26,
    edgeThreshold: 12,
    flatShading: false,
  });

  // Interlocking horizontal crystalline bridge prism
  b.addCrystalPart(new THREE.OctahedronGeometry(0.46, 0), {
    pos: [0.02, 0.04, 0.02],
    scale: [1.35, 0.55, 0.85],
    explodeDir: [0, 0.95, 0.25],
    explodeDist: 0.48,
    cageScale: 1.12,
    cageExplodeScale: 1.38,
    flatShading: true,
  });

  // Radiant sync core at intersection
  b.addCorePart(new THREE.OctahedronGeometry(0.32, 0), {
    pos: [0.02, 0.04, 0.02],
    spinSpeed: 0.85,
  });

  // Dual orbiting wireframe rings (Backend <-> Mobile sync loop)
  b.addTelemetryRing(1.58, {
    rot: [0.42, 0.18, -0.32],
    speed: 0.38,
    ticks: 16,
    explodeScale: 1.28,
    bright: true,
  });
  b.addTelemetryRing(1.86, {
    dashed: true,
    rot: [-0.52, -0.25, 0.44],
    speed: -0.26,
    ticks: 8,
    explodeScale: 1.36,
  });

  b.addFloatingShards(12, 1.18, 1.72, 101);
  return b.build('PRISM_SYNC // 01');
}

// 02 · jadwal_puasa — Sculpted crystalline crescent-torus + faceted icosahedral star crystal core
function buildArtifactPuasa(frostTex) {
  const b = createArtifactBuilder(frostTex, '#a5f3fc');

  // Sculpted faceted crescent built from tapered crystalline segments sweeping 230 degrees
  const segCount = 11;
  const startAngle = -Math.PI * 0.68;
  const endAngle = Math.PI * 0.68;
  const arcRadius = 1.08;

  for (let i = 0; i < segCount; i++) {
    const t = i / (segCount - 1);
    const angle = startAngle + (endAngle - startAngle) * t;
    // Taper thickness sharply toward crescent horns
    const taper = Math.sin(t * Math.PI);
    const thick = 0.11 + Math.pow(taper, 0.72) * 0.24;
    const len = 0.22 + taper * 0.16;

    const x = Math.cos(angle) * arcRadius - 0.18;
    const y = Math.sin(angle) * arcRadius;

    const segGeo = new THREE.CylinderGeometry(thick * 0.88, thick, len * 1.48, 6);
    b.addCrystalPart(segGeo, {
      pos: [x, y, 0],
      rot: [0, 0, angle],
      explodeDir: [Math.cos(angle), Math.sin(angle), (i % 2 === 0 ? 1 : -1) * 0.25],
      explodeDist: 0.48 + taper * 0.34,
      explodeRot: [0.18, 0.24, (t - 0.5) * 0.5],
      cageScale: 1.07,
      cageExplodeScale: 1.24,
      cageExplodeExtra: 0.22,
      flatShading: true,
    });
  }

  // Faceted icosahedral crystal star core cradled by the crescent
  b.addCrystalPart(new THREE.IcosahedronGeometry(0.56, 0), {
    pos: [0.24, 0.04, 0.02],
    explodeDir: [0.85, 0.18, 0.32],
    explodeDist: 0.45,
    explodeRot: [0.45, 0.55, 0.25],
    cageScale: 1.14,
    cageExplodeScale: 1.42,
    flatShading: true,
    tintBias: 0.22,
  });

  // Luminous stellated dual-tetrahedron star inside the icosahedron
  b.addCorePart(new THREE.TetrahedronGeometry(0.36, 0), {
    pos: [0.24, 0.04, 0.02],
    spinSpeed: 0.9,
  });
  b.addCorePart(new THREE.TetrahedronGeometry(0.36, 0), {
    pos: [0.24, 0.04, 0.02],
    rot: [Math.PI, 0, Math.PI / 3],
    spinSpeed: -0.9,
  });

  // Celestial astrolabe rings
  b.addTelemetryRing(1.66, {
    rot: [Math.PI * 0.46, 0.16, 0.22],
    speed: 0.3,
    ticks: 24,
    explodeScale: 1.26,
    bright: true,
  });
  b.addTelemetryRing(1.94, {
    dashed: true,
    rot: [0.22, -0.35, -0.42],
    speed: -0.22,
    ticks: 12,
    explodeScale: 1.35,
  });

  b.addFloatingShards(14, 1.25, 1.82, 202);
  return b.build('LUNAR_STAR // 02');
}

// 03 · SMKCoding2024 — Tiered architectural octahedron tower encased in wireframe scaffolding
function buildArtifactSmkCoding(frostTex) {
  const b = createArtifactBuilder(frostTex, '#99f6e4');

  // Tier 1 (Base foundation octahedron)
  b.addCrystalPart(new THREE.OctahedronGeometry(0.92, 0), {
    pos: [0, -0.66, 0],
    scale: [1.08, 0.68, 1.08],
    explodeDir: [0, -1, 0],
    explodeDist: 0.52,
    explodeRot: [0, 0.42, 0],
    cageScale: 1.06,
    cageExplodeScale: 1.26,
    flatShading: true,
  });

  // Tier 2 (Central sculptural octahedron rotated 45 deg)
  b.addCrystalPart(new THREE.OctahedronGeometry(0.76, 0), {
    pos: [0, 0.08, 0],
    rot: [0, Math.PI / 4, 0],
    scale: [0.95, 0.95, 0.95],
    explodeDir: [0, 0.12, 0],
    explodeDist: 0.16,
    explodeRot: [0, -0.65, 0],
    cageScale: 1.08,
    cageExplodeScale: 1.32,
    flatShading: true,
  });

  // Tier 3 (Upper crown spire)
  b.addCrystalPart(new THREE.OctahedronGeometry(0.56, 0), {
    pos: [0, 0.88, 0],
    scale: [0.78, 1.26, 0.78],
    explodeDir: [0, 1, 0],
    explodeDist: 0.68,
    explodeRot: [0, 0.55, 0],
    cageScale: 1.08,
    cageExplodeScale: 1.34,
    flatShading: true,
  });

  // Glowing vertical central spine core
  b.addCorePart(new THREE.CylinderGeometry(0.11, 0.16, 2.05, 6), {
    pos: [0, 0.06, 0],
    spinSpeed: 0.45,
  });

  // Brutalist outer architectural wireframe scaffolding (4 corner columns + 3 framed floor plates)
  const scafBoxGeo = new THREE.BoxGeometry(1.58, 2.38, 1.58);
  const scafEdges = new THREE.EdgesGeometry(scafBoxGeo, 10);
  const scafOuter = new THREE.LineSegments(scafEdges, b.accentWireMat);
  scafOuter.position.set(0, 0.08, 0);
  b.group.add(scafOuter);
  b.cages.push({
    obj: scafOuter,
    basePos: new THREE.Vector3(0, 0.08, 0),
    baseRot: new THREE.Euler(0, 0, 0),
    baseScale: new THREE.Vector3(1, 1, 1),
    explodeDir: new THREE.Vector3(0, 0.1, 0),
    explodeDist: 0.12,
    explodeScale: 1.36,
    explodeRot: new THREE.Vector3(0, 0.35, 0),
  });

  // 4 Detachable architectural corner scaffolding struts
  const strutGeo = new THREE.BoxGeometry(0.065, 2.48, 0.065);
  const corners = [
    [-0.86, -0.86],
    [0.86, -0.86],
    [0.86, 0.86],
    [-0.86, 0.86],
  ];
  for (const [cx, cz] of corners) {
    b.addCrystalPart(strutGeo, {
      pos: [cx, 0.08, cz],
      explodeDir: [cx, 0.08, cz],
      explodeDist: 0.68,
      explodeRot: [0, 0.15, 0],
      cageScale: 1.15,
      cageExplodeScale: 1.3,
      withFresnel: false,
      flatShading: true,
    });
  }

  // Horizontal structural datum rings
  b.addTelemetryRing(1.42, { pos: [0, -0.78, 0], speed: 0.25, ticks: 16, explodeScale: 1.34, explodeY: -0.35 });
  b.addTelemetryRing(1.24, { pos: [0, 0.84, 0], speed: -0.32, ticks: 12, explodeScale: 1.34, explodeY: 0.42, bright: true });

  b.addFloatingShards(10, 1.32, 1.78, 303);
  return b.build('SPIRE_SCAFFOLD // 03');
}

// 04 · market01 — Floating modular 3x3x3 Rubik-like crystalline cube cluster that breathes & explodes!
function buildArtifactMarket(frostTex) {
  const b = createArtifactBuilder(frostTex, '#bae6fd');

  const cubeGeo = new RoundedBoxGeometry(0.46, 0.46, 0.46, 3, 0.055);
  const spacing = 0.54;

  for (let ix = -1; ix <= 1; ix++) {
    for (let iy = -1; iy <= 1; iy++) {
      for (let iz = -1; iz <= 1; iz++) {
        // Center cube is the glowing crystalline marketplace core
        if (ix === 0 && iy === 0 && iz === 0) {
          b.addCorePart(new THREE.OctahedronGeometry(0.36, 0), {
            pos: [0, 0, 0],
            spinSpeed: 1.15,
          });
          continue;
        }

        const radial = new THREE.Vector3(ix, iy, iz);
        const isCorner = Math.abs(ix) + Math.abs(iy) + Math.abs(iz) === 3;
        const isFace = Math.abs(ix) + Math.abs(iy) + Math.abs(iz) === 1;

        b.addCrystalPart(cubeGeo, {
          pos: [ix * spacing, iy * spacing, iz * spacing],
          explodeDir: [radial.x, radial.y, radial.z],
          explodeDist: isCorner ? 0.96 : isFace ? 0.62 : 0.78,
          explodeRot: [iy * 0.42, ix * 0.48, iz * 0.36],
          cageScale: 1.055,
          cageExplodeScale: 1.22,
          cageExplodeExtra: isCorner ? 0.24 : 0.16,
          edgeThreshold: 18,
          flatShading: false,
          withFresnel: isCorner || isFace,
          tintBias: isCorner ? 0.22 : 0.12,
        });
      }
    }
  }

  // Outer skeletal bounding telemetry cube cage
  const boundGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.92, 1.92, 1.92), 10);
  const boundCage = new THREE.LineSegments(boundGeo, b.accentWireMat);
  b.group.add(boundCage);
  b.cages.push({
    obj: boundCage,
    basePos: new THREE.Vector3(0, 0, 0),
    baseRot: new THREE.Euler(0, 0, 0),
    baseScale: new THREE.Vector3(1, 1, 1),
    explodeDir: new THREE.Vector3(0, 0, 0),
    explodeDist: 0,
    explodeScale: 1.56,
    explodeRot: new THREE.Vector3(0.22, 0.35, -0.15),
  });

  b.addTelemetryRing(1.88, {
    dashed: true,
    rot: [0.32, 0.15, -0.24],
    speed: 0.28,
    ticks: 16,
    explodeScale: 1.38,
    bright: true,
  });

  b.addFloatingShards(12, 1.48, 1.95, 404);
  return b.build('CUBE_MATRIX_27 // 04');
}

// 05 · project-akhir — Iconic inverted crystalline Vercel-style pyramid over concentric etched telemetry rings
function buildArtifactProjectAkhir(frostTex) {
  const b = createArtifactBuilder(frostTex, '#c4b5fd');

  // Primary inverted triangular crystal pyramid (apex pointing down!)
  const mainPyGeo = new THREE.ConeGeometry(1.18, 2.02, 3, 1);
  b.addCrystalPart(mainPyGeo, {
    pos: [0, 0.36, 0],
    rot: [Math.PI, Math.PI / 6, 0],
    explodeDir: [0, 0.85, 0],
    explodeDist: 0.42,
    explodeRot: [0, 0.42, 0],
    cageScale: 1.055,
    cageExplodeScale: 1.32,
    cageExplodeExtra: 0.24,
    flatShading: true,
    tintBias: 0.2,
  });

  // 3 Floating detached triangular crystalline fins orbiting the inverted pyramid's faces
  const finGeo = new THREE.ConeGeometry(0.46, 0.96, 3, 1);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
    const r = 0.82;
    b.addCrystalPart(finGeo, {
      pos: [Math.cos(a) * r, 0.56, Math.sin(a) * r],
      rot: [Math.PI, -a, 0.16],
      scale: [0.65, 0.95, 0.65],
      explodeDir: [Math.cos(a), 0.36, Math.sin(a)],
      explodeDist: 0.82,
      explodeRot: [0.28, 0.45, -0.22],
      cageScale: 1.09,
      cageExplodeScale: 1.28,
      flatShading: true,
    });
  }

  // Luminous inverted delta prism heart
  b.addCorePart(new THREE.ConeGeometry(0.5, 0.95, 3, 1), {
    pos: [0, 0.42, 0],
    rot: [Math.PI, Math.PI / 6, 0],
    spinSpeed: -0.75,
  });

  // 3 Concentric etched telemetry rings directly beneath the inverted apex
  b.addTelemetryRing(0.86, {
    pos: [0, -0.82, 0],
    speed: 0.55,
    ticks: 12,
    explodeScale: 1.32,
    explodeY: -0.18,
    bright: true,
  });
  b.addTelemetryRing(1.36, {
    pos: [0, -1.04, 0],
    dashed: true,
    speed: -0.36,
    ticks: 24,
    explodeScale: 1.36,
    explodeY: -0.32,
  });
  b.addTelemetryRing(1.86, {
    pos: [0, -1.24, 0],
    speed: 0.22,
    ticks: 36,
    explodeScale: 1.4,
    explodeY: -0.44,
    bright: true,
  });

  b.addFloatingShards(12, 1.18, 1.74, 505);
  return b.build('DELTA_APEX // 05');
}

// 06 · kotlin-lms — Dual orbiting crystalline dodecahedron + sleek mobile monolith slab
function buildArtifactKotlinLms(frostTex) {
  const b = createArtifactBuilder(frostTex, '#93c5fd');

  // Left: Sculpted crystalline dodecahedron
  b.addCrystalPart(new THREE.DodecahedronGeometry(0.78, 0), {
    pos: [-0.62, 0.14, 0.14],
    rot: [0.22, 0.34, 0.12],
    explodeDir: [-0.88, 0.32, 0.34],
    explodeDist: 0.76,
    explodeRot: [0.42, 0.58, -0.25],
    cageScale: 1.08,
    cageExplodeScale: 1.32,
    flatShading: true,
    tintBias: 0.2,
  });

  // Radiant inner core inside the dodecahedron
  b.addCorePart(new THREE.IcosahedronGeometry(0.34, 0), {
    pos: [-0.62, 0.14, 0.14],
    spinSpeed: 1.0,
  });

  // Right: Sleek crystalline mobile monolith slab
  b.addCrystalPart(new RoundedBoxGeometry(0.76, 1.62, 0.16, 4, 0.055), {
    pos: [0.76, -0.02, -0.14],
    rot: [-0.08, -0.36, -0.08],
    explodeDir: [0.88, -0.18, -0.34],
    explodeDist: 0.78,
    explodeRot: [-0.18, -0.42, 0.2],
    cageScale: 1.06,
    cageExplodeScale: 1.28,
    edgeThreshold: 14,
    flatShading: false,
  });

  // Etched crystalline display inset floating cleanly in front of the mobile monolith
  b.addCrystalPart(new RoundedBoxGeometry(0.62, 1.38, 0.04, 2, 0.02), {
    pos: [0.74, -0.02, -0.02],
    rot: [-0.08, -0.36, -0.08],
    explodeDir: [0.92, -0.06, 0.45],
    explodeDist: 1.05,
    explodeRot: [-0.12, -0.32, 0.16],
    cageScale: 1.04,
    cageExplodeScale: 1.18,
    withFresnel: true,
    flatShading: false,
  });

  // Angular Kotlin-inspired crystalline orbital chevron bridging the pair
  b.addCrystalPart(new THREE.OctahedronGeometry(0.34, 0), {
    pos: [0.06, 0.72, 0.24],
    scale: [1.4, 0.42, 0.65],
    rot: [0.2, 0.4, -0.38],
    explodeDir: [0.1, 0.95, 0.32],
    explodeDist: 0.64,
    flatShading: true,
  });

  // Twin linked orbital wireframe rings
  b.addTelemetryRing(1.66, {
    rot: [0.56, 0.24, -0.28],
    speed: 0.34,
    ticks: 18,
    explodeScale: 1.3,
    bright: true,
  });
  b.addTelemetryRing(1.94, {
    dashed: true,
    rot: [-0.44, -0.18, 0.38],
    speed: -0.24,
    ticks: 10,
    explodeScale: 1.36,
  });

  b.addFloatingShards(12, 1.24, 1.82, 606);
  return b.build('DUAL_ORBIT // 06');
}

// -------------------------------------------------------------------------
// Floating 3D Glass Spatial Preview Plate (real project screenshot in 3D space)
// -------------------------------------------------------------------------
function createSpatialGlassPlate(renderer) {
  const plateGroup = new THREE.Group();
  // Positioned cleanly flanking back-right so center crystal remains 100% unobstructed
  plateGroup.position.set(2.28, 0.38, -1.45);
  plateGroup.rotation.set(0.04, -0.52, 0.02);

  const w = 1.62;
  const h = 1.0;

  // Translucent dark obsidian glass backing
  const glassBackMat = new THREE.MeshPhysicalMaterial({
    color: '#0e1726',
    roughness: 0.15,
    metalness: 0.15,
    transmission: 0.45,
    transparent: true,
    opacity: 0.72,
    clearcoat: 1.0,
  });
  const glassSlab = new THREE.Mesh(new RoundedBoxGeometry(w + 0.1, h + 0.1, 0.036, 2, 0.014), glassBackMat);
  plateGroup.add(glassSlab);

  // Real screenshot plane (subtle crisp glass hologram look)
  const screenMat = new THREE.MeshBasicMaterial({
    color: '#dff2ff',
    transparent: true,
    opacity: 0.88,
    toneMapped: false,
  });
  const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), screenMat);
  screenMesh.position.z = 0.022;
  plateGroup.add(screenMesh);

  // Crisp glacial wireframe bracket cage around the spatial plate
  const frameGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(w + 0.14, h + 0.14, 0.055), 10);
  const frameMat = new THREE.LineBasicMaterial({
    color: '#93ddff',
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const frameWire = new THREE.LineSegments(frameGeo, frameMat);
  plateGroup.add(frameWire);

  // Texture loader cache with cover-fit UV cropping
  const loader = new THREE.TextureLoader();
  const texCache = new Map();
  const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
  const aspect = w / h;

  function setImage(url) {
    if (!url) return;
    if (texCache.has(url)) {
      screenMat.map = texCache.get(url);
      screenMat.needsUpdate = true;
      return;
    }
    const tex = loader.load(url, (loaded) => {
      const img = loaded.image;
      if (img && img.width && img.height) {
        const imgAspect = img.width / img.height;
        if (imgAspect > aspect) {
          const s = aspect / imgAspect;
          loaded.repeat.set(s, 1);
          loaded.offset.set((1 - s) * 0.5, 0);
        } else {
          const s = imgAspect / aspect;
          loaded.repeat.set(1, s);
          loaded.offset.set(0, 1 - s);
        }
      }
    });
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    texCache.set(url, tex);
    screenMat.map = tex;
    screenMat.needsUpdate = true;
  }

  return { group: plateGroup, frameWire, frameMat, setImage };
}

// -------------------------------------------------------------------------
// Main Vault Stage Factory
// -------------------------------------------------------------------------
export function createCrystalVault(
  canvas,
  projects,
  { initialIndex = 0, initialExploded = false, reducedMotion = false } = {},
) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.setClearColor(VAULT_BG, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const getDpr = () => Math.min(window.devicePixelRatio || 1, 2);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(VAULT_BG);
  scene.fog = new THREE.FogExp2(VAULT_BG, 0.048);

  // Studio IBL environment for razor-sharp ice crystal reflections
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 1.38;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 80);
  camera.position.copy(DEFAULT_CAM_POS);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.055;
  controls.enablePan = false;
  controls.enableZoom = true;
  controls.zoomSpeed = 0.55;
  controls.minDistance = 4.3;
  controls.maxDistance = 8.6;
  controls.minPolarAngle = Math.PI * 0.22;
  controls.maxPolarAngle = Math.PI * 0.62;
  controls.target.copy(DEFAULT_TARGET);
  controls.update();

  // ---- Post-Processing Composer (Subtle Glacial Bloom + Tone Mapping)
  const w0 = Math.max(window.innerWidth, 320);
  const h0 = Math.max(window.innerHeight, 240);
  const rt = new THREE.WebGLRenderTarget(w0, h0, {
    type: THREE.HalfFloatType,
    samples: renderer.capabilities.isWebGL2 ? 2 : 0,
  });
  const composer = new EffectComposer(renderer, rt);
  const renderPass = new RenderPass(scene, camera);
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(w0, h0), 0.34, 0.55, 0.72);
  const outputPass = new OutputPass();
  composer.addPass(renderPass);
  composer.addPass(bloomPass);
  composer.addPass(outputPass);

  // ---- Arctic Atmospheric Backdrop Dome
  const backdropMat = createBackdropMaterial();
  const backdropDome = new THREE.Mesh(new THREE.SphereGeometry(34, 32, 24), backdropMat);
  scene.add(backdropDome);

  // ---- Exhibition 4-Point Cold Glacial Lighting
  const ambientLight = new THREE.HemisphereLight('#b8d8f8', '#090e17', 0.55);
  scene.add(ambientLight);

  const overheadSpot = new THREE.SpotLight('#eaf6ff', 38, 18, Math.PI * 0.28, 0.72, 1.35);
  overheadSpot.position.set(0.1, 6.4, 0.6);
  overheadSpot.target.position.set(0, -0.4, 0);
  scene.add(overheadSpot, overheadSpot.target);

  const keyLight = new THREE.DirectionalLight('#f0f8ff', 2.4);
  keyLight.position.set(4.5, 6.5, 5.0);
  scene.add(keyLight);

  const cyanRimLight = new THREE.DirectionalLight('#67e8f9', 2.2);
  cyanRimLight.position.set(-5.2, 2.8, -4.4);
  scene.add(cyanRimLight);

  const accentPoint = new THREE.PointLight('#7dd3fc', 7.5, 11, 1.6);
  accentPoint.position.set(0, -1.25, 0.4);
  scene.add(accentPoint);

  // ---- Cold Volumetric Spotlight Cone (Outer Mist + Inner Focus Core)
  const outerBeamMat = createVolumetricBeamMaterial(1.0);
  const outerBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 3.35, 8.6, 48, 1, true), outerBeamMat);
  outerBeam.position.set(0, 2.35, 0);
  scene.add(outerBeam);

  const innerBeamMat = createVolumetricBeamMaterial(0.78);
  const innerBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 1.48, 8.4, 32, 1, true), innerBeamMat);
  innerBeam.position.set(0, 2.32, 0);
  scene.add(innerBeam);

  // Subtle overhead architectural emitter slit ring
  const emitterMat = new THREE.MeshBasicMaterial({ color: '#e0f7ff' });
  const emitterRing = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.016, 10, 48), emitterMat);
  emitterRing.rotation.x = Math.PI / 2;
  emitterRing.position.set(0, 6.45, 0);
  scene.add(emitterRing);

  // ---- Procedural Architectural Grid Floor & Monolithic Plinth
  const floorMat = createFloorGridMaterial();
  const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(46, 46), floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.y = -1.96;
  scene.add(floorMesh);

  const plinthGroup = new THREE.Group();
  plinthGroup.position.set(0, -1.96, 0);
  scene.add(plinthGroup);

  const plinthMat = new THREE.MeshStandardMaterial({
    color: '#0c121b',
    metalness: 0.84,
    roughness: 0.28,
  });
  const plinthEdgeMat = new THREE.LineBasicMaterial({
    color: '#6b8eb3',
    transparent: true,
    opacity: 0.48,
  });

  // Lower octagonal monolithic tier
  const baseGeo = new THREE.CylinderGeometry(2.02, 2.28, 0.2, 8);
  const baseMesh = new THREE.Mesh(baseGeo, plinthMat);
  baseMesh.position.y = 0.1;
  baseMesh.rotation.y = Math.PI / 8;
  const baseWire = new THREE.LineSegments(new THREE.EdgesGeometry(baseGeo, 15), plinthEdgeMat);
  baseMesh.add(baseWire);
  plinthGroup.add(baseMesh);

  // Upper precision deck
  const deckGeo = new THREE.CylinderGeometry(1.52, 1.72, 0.12, 8);
  const deckMesh = new THREE.Mesh(deckGeo, plinthMat);
  deckMesh.position.y = 0.26;
  deckMesh.rotation.y = Math.PI / 8;
  const deckWire = new THREE.LineSegments(new THREE.EdgesGeometry(deckGeo, 15), plinthEdgeMat);
  deckMesh.add(deckWire);
  plinthGroup.add(deckMesh);

  // Recessed ice-cyan perimeter light channel
  const plinthHaloMat = new THREE.MeshBasicMaterial({
    color: '#7dd3fc',
    transparent: true,
    opacity: 0.85,
  });
  const plinthHalo = new THREE.Mesh(new THREE.TorusGeometry(1.61, 0.011, 8, 64), plinthHaloMat);
  plinthHalo.rotation.x = Math.PI / 2;
  plinthHalo.position.y = 0.325;
  plinthGroup.add(plinthHalo);

  // 4 Brutalist cardinal calibration stanchions around plinth
  const stanchionGeo = new THREE.BoxGeometry(0.05, 0.18, 0.24);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const st = new THREE.Mesh(stanchionGeo, plinthMat);
    st.position.set(Math.cos(a) * 2.18, 0.14, Math.sin(a) * 2.18);
    st.rotation.y = -a + Math.PI / 2;
    st.add(new THREE.LineSegments(new THREE.EdgesGeometry(stanchionGeo, 12), plinthEdgeMat));
    plinthGroup.add(st);
  }

  // Slow rotating outer plinth calibration ticks
  const plinthTickPts = [];
  const tickR = 2.48;
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const len = i % 6 === 0 ? 0.14 : 0.05;
    plinthTickPts.push(Math.cos(a) * tickR, 0.04, Math.sin(a) * tickR);
    plinthTickPts.push(Math.cos(a) * (tickR + len), 0.04, Math.sin(a) * (tickR + len));
  }
  const plinthTickGeo = new THREE.BufferGeometry();
  plinthTickGeo.setAttribute('position', new THREE.Float32BufferAttribute(plinthTickPts, 3));
  const plinthTicks = new THREE.LineSegments(
    plinthTickGeo,
    new THREE.LineBasicMaterial({ color: '#7dd3fc', transparent: true, opacity: 0.35 }),
  );
  plinthGroup.add(plinthTicks);

  // ---- 350 Crystalline Ice-Dust Motes
  const iceDust = createIceDust(350);
  scene.add(iceDust.points);

  // ---- Spatial Glass Screenshot Preview Plate
  const spatialPlate = createSpatialGlassPlate(renderer);
  scene.add(spatialPlate.group);

  // ---- Build All 6 Sculpted Crystal Artifacts
  const frostTex = createFrostTexture();
  const artifactRoot = new THREE.Group();
  artifactRoot.position.set(0, 0.18, 0);
  scene.add(artifactRoot);

  const artifacts = [
    buildArtifactAbsen(frostTex),
    buildArtifactPuasa(frostTex),
    buildArtifactSmkCoding(frostTex),
    buildArtifactMarket(frostTex),
    buildArtifactProjectAkhir(frostTex),
    buildArtifactKotlinLms(frostTex),
  ];

  artifacts.forEach((art, idx) => {
    art.group.visible = idx === initialIndex;
    artifactRoot.add(art.group);
  });

  // ---- State & Animation Drivers
  let activeIndex = Math.max(0, Math.min(artifacts.length - 1, initialIndex));
  let outgoingIndex = -1;
  let morphTimer = 1.0; // 0 -> 1 during artifact exchange burst
  let manualExploded = Boolean(initialExploded);
  let hoverActive = false;
  let explodeProgress = manualExploded ? 1.0 : 0.0;
  let hoverProgress = 0.0;
  let targetAccent = new THREE.Color(artifacts[activeIndex].accentHex);
  let currentAccent = targetAccent.clone();

  let resetAnim = 0;
  const resetStartPos = new THREE.Vector3();
  const resetStartTarget = new THREE.Vector3();

  // Set initial spatial screenshot
  if (projects[activeIndex]?.image) {
    spatialPlate.setImage(projects[activeIndex].image);
  }

  // ---- Listeners & Raycasting for Hover-Explode + Parallax
  const stateListeners = new Set();
  function emitState() {
    const t = getTelemetry();
    stateListeners.forEach((cb) => cb(t));
  }

  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2(-99, -99);
  let ptrX = 0;
  let ptrY = 0;
  let isDragging = false;
  let pointerInsideCanvas = false;

  controls.addEventListener('start', () => {
    isDragging = true;
    resetAnim = 0;
    canvas.style.cursor = 'grabbing';
  });
  controls.addEventListener('end', () => {
    isDragging = false;
    canvas.style.cursor = hoverActive ? 'grab' : 'default';
  });

  function onPointerMove(e) {
    const rect = canvas.getBoundingClientRect();
    ptrX = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
    ptrY = ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1;
    pointerNDC.set(ptrX, -ptrY);

    // Only raycast when hovering directly over the canvas (not over floating HUD panels or drawers)
    pointerInsideCanvas = e.target === canvas;
  }

  function onPointerLeave() {
    pointerInsideCanvas = false;
    if (hoverActive) {
      hoverActive = false;
      canvas.style.cursor = 'default';
      emitState();
    }
  }

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  canvas.addEventListener('pointerleave', onPointerLeave);
  canvas.addEventListener('dblclick', () => resetView());

  // ---- Apply Explode & Breathing Transforms to an Artifact
  function updateArtifactTransforms(art, now, explodeVal, hoverVal, isMain) {
    const breathe = reducedMotion ? 0 : Math.sin(now * 1.45) * 0.035;

    // Update shader uniforms
    art.coreMat.uniforms.uTime.value = now;
    art.coreMat.uniforms.uExplode.value = explodeVal;
    for (let i = 0; i < art.fresnelMats.length; i++) {
      const u = art.fresnelMats[i].uniforms;
      u.uTime.value = now;
      u.uHover.value = hoverVal;
      u.uExplode.value = explodeVal;
    }

    // Dynamic wireframe cage brilliance on hover/explode
    art.wireMat.opacity = 0.38 + hoverVal * 0.25 + explodeVal * 0.44;
    art.accentWireMat.opacity = 0.62 + hoverVal * 0.16 + explodeVal * 0.28;

    // Crystal parts expand smoothly outward along radial vectors
    for (let i = 0; i < art.parts.length; i++) {
      const p = art.parts[i];
      const wave = reducedMotion ? 0 : Math.sin(now * 1.8 + i * 0.55) * 0.024 * (1 + explodeVal * 1.6);
      const dist = p.explodeDist * explodeVal + wave;

      p.obj.position.set(
        p.basePos.x + p.explodeDir.x * dist,
        p.basePos.y + p.explodeDir.y * dist + breathe * 0.4,
        p.basePos.z + p.explodeDir.z * dist,
      );
      p.obj.rotation.set(
        p.baseRot.x + p.explodeRot.x * explodeVal,
        p.baseRot.y + p.explodeRot.y * explodeVal,
        p.baseRot.z + p.explodeRot.z * explodeVal,
      );
    }

    // Wireframe cages expand even further outward for signature Igloo exploded blueprint look
    for (let i = 0; i < art.cages.length; i++) {
      const c = art.cages[i];
      const dist = c.explodeDist * explodeVal;
      const sc = THREE.MathUtils.lerp(1.0, c.explodeScale, explodeVal);

      c.obj.position.set(
        c.basePos.x + c.explodeDir.x * dist,
        c.basePos.y + c.explodeDir.y * dist + breathe * 0.4,
        c.basePos.z + c.explodeDir.z * dist,
      );
      c.obj.rotation.set(
        c.baseRot.x + c.explodeRot.x * explodeVal,
        c.baseRot.y + c.explodeRot.y * explodeVal,
        c.baseRot.z + c.explodeRot.z * explodeVal,
      );
      c.obj.scale.set(c.baseScale.x * sc, c.baseScale.y * sc, c.baseScale.z * sc);
    }

    // Orbiting telemetry rings & luminous inner cores
    for (let i = 0; i < art.rings.length; i++) {
      const r = art.rings[i];
      const sc = THREE.MathUtils.lerp(1.0, r.explodeScale, explodeVal);
      r.obj.scale.setScalar(sc);
      r.obj.position.set(r.basePos.x, r.basePos.y + r.explodeY * explodeVal, r.basePos.z);
      if (!reducedMotion && isMain) {
        r.obj.rotation.set(
          r.baseRot.x + r.axis.x * now * r.speed,
          r.baseRot.y + r.axis.y * now * r.speed,
          r.baseRot.z + r.axis.z * now * r.speed,
        );
      }
    }

    // Floating crystalline splinters drift & burst outward radially
    for (let i = 0; i < art.shards.length; i++) {
      const s = art.shards[i];
      const bob = reducedMotion ? 0 : Math.sin(now * s.speed + s.phase) * 0.08;
      const dist = s.explodeDist * explodeVal;
      s.obj.position.set(
        s.basePos.x + s.dir.x * dist,
        s.basePos.y + s.dir.y * dist + bob,
        s.basePos.z + s.dir.z * dist,
      );
      if (!reducedMotion) {
        s.obj.rotation.x += 0.008 * s.speed;
        s.obj.rotation.y += 0.011 * s.speed;
      }
    }
  }

  // ---- Public API Controls
  function setArtifact(index, { immediate = false } = {}) {
    const next = ((index % artifacts.length) + artifacts.length) % artifacts.length;
    if (next === activeIndex && !immediate) return;

    if (immediate) {
      artifacts.forEach((a, i) => {
        a.group.visible = i === next;
        a.group.scale.setScalar(1);
      });
      activeIndex = next;
      outgoingIndex = -1;
      morphTimer = 1.0;
    } else {
      if (outgoingIndex >= 0 && outgoingIndex !== activeIndex) {
        artifacts[outgoingIndex].group.visible = false;
      }
      outgoingIndex = activeIndex;
      activeIndex = next;
      morphTimer = 0.0;
      artifacts[activeIndex].group.visible = true;
      artifacts[activeIndex].group.scale.setScalar(0.01);
    }

    targetAccent.set(artifacts[activeIndex].accentHex);
    if (projects[activeIndex]?.image) {
      spatialPlate.setImage(projects[activeIndex].image);
    }
    emitState();
  }

  function setExploded(flag, { immediate = false } = {}) {
    manualExploded = Boolean(flag);
    if (immediate) {
      explodeProgress = manualExploded ? 1.0 : 0.0;
    }
    emitState();
  }

  function getExploded() {
    return manualExploded;
  }

  function resetView() {
    resetStartPos.copy(camera.position);
    resetStartTarget.copy(controls.target);
    resetAnim = 0.001;
  }

  function getTelemetry() {
    const art = artifacts[activeIndex];
    const az = Math.round(THREE.MathUtils.radToDeg(controls.getAzimuthalAngle()));
    const el = Math.round(THREE.MathUtils.radToDeg(controls.getPolarAngle()));
    return {
      index: activeIndex,
      codename: art.codename,
      vertices: art.vertexCount,
      edges: art.edgeCount,
      shader: 'GLACIAL_FRESNEL',
      exploded: manualExploded,
      hovered: hoverActive,
      explodeAmount: explodeProgress,
      azimuthDeg: az,
      elevationDeg: el,
    };
  }

  function onStateChange(cb) {
    stateListeners.add(cb);
    return () => stateListeners.delete(cb);
  }

  // ---- Responsive Resize
  function resize() {
    const w = Math.max(window.innerWidth, 320);
    const h = Math.max(window.innerHeight, 240);
    const dpr = getDpr();
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    composer.setPixelRatio(dpr);
    composer.setSize(w, h);
    bloomPass.setSize(w, h);

    camera.aspect = w / h;
    camera.fov = w < 720 ? 46 : w < 1100 ? 40 : 35;
    camera.updateProjectionMatrix();

    iceDust.mat.uniforms.uPixelRatio.value = dpr;
    // Keep spatial glass preview neatly positioned on narrow screens
    spatialPlate.group.visible = w >= 900;
  }
  resize();
  window.addEventListener('resize', resize);

  // Immediately pose & render active artifact so frame 0 (including ?explode=1) is crisp right away
  updateArtifactTransforms(artifacts[activeIndex], 0.4, explodeProgress, 0, true);
  artifacts[activeIndex].group.rotation.y = 0.28;
  composer.render();

  // ---- Main Render Loop
  let rafId = 0;
  let frames = 0;
  let last = performance.now() / 1000;
  let raycastCooldown = 0;

  function tick() {
    rafId = requestAnimationFrame(tick);
    if (document.hidden) return;

    const now = performance.now() / 1000;
    const dt = Math.min(now - last, 0.08);
    last = now;

    // 1. Throttled raycast hover detection on active crystal
    raycastCooldown -= dt;
    if (raycastCooldown <= 0) {
      raycastCooldown = 0.045;
      let nextHover = false;
      if (pointerInsideCanvas && !isDragging) {
        raycaster.setFromCamera(pointerNDC, camera);
        const hits = raycaster.intersectObjects(artifacts[activeIndex].group.children, true);
        nextHover = hits.some((h) => h.object.userData?.isCrystalHit);
      }
      if (nextHover !== hoverActive) {
        hoverActive = nextHover;
        if (!isDragging) canvas.style.cursor = hoverActive ? 'grab' : 'default';
        emitState();
      }
    }

    // 2. Smooth spring interpolation for hover & shell explosion
    const targetExplode = manualExploded ? 1.0 : hoverActive ? 0.52 : 0.0;
    explodeProgress = THREE.MathUtils.lerp(explodeProgress, targetExplode, 1 - Math.exp(-7.5 * dt));
    hoverProgress = THREE.MathUtils.lerp(hoverProgress, hoverActive ? 1.0 : 0.0, 1 - Math.exp(-9.0 * dt));

    // 3. Smooth glacial accent tint transitions
    currentAccent.lerp(targetAccent, 1 - Math.exp(-4.5 * dt));
    accentPoint.color.copy(currentAccent);
    plinthHaloMat.color.copy(currentAccent);
    backdropMat.uniforms.uAccent.value.copy(currentAccent);
    backdropMat.uniforms.uTime.value = now;
    floorMat.uniforms.uAccent.value.copy(currentAccent);
    floorMat.uniforms.uTime.value = now;
    floorMat.uniforms.uExplode.value = explodeProgress;
    outerBeamMat.uniforms.uTime.value = now;
    outerBeamMat.uniforms.uExplode.value = explodeProgress;
    innerBeamMat.uniforms.uTime.value = now;
    innerBeamMat.uniforms.uExplode.value = explodeProgress;
    iceDust.mat.uniforms.uTime.value = now;
    iceDust.mat.uniforms.uAccent.value.copy(currentAccent);
    iceDust.mat.uniforms.uExplode.value = explodeProgress;

    // 4. Artifact morph/exchange burst transition
    if (morphTimer < 1.0) {
      morphTimer = Math.min(1.0, morphTimer + dt * 2.15);
      // Outgoing shrinks + spins + flashes explode
      if (outgoingIndex >= 0) {
        const outT = Math.min(1.0, morphTimer * 2.2);
        const outEase = 1 - Math.pow(outT, 2.2);
        const outArt = artifacts[outgoingIndex];
        outArt.group.scale.setScalar(Math.max(0.001, outEase));
        outArt.group.rotation.y += dt * 4.8;
        updateArtifactTransforms(outArt, now, Math.max(explodeProgress, outT * 1.1), 0, false);
        if (outT >= 1.0) {
          outArt.group.visible = false;
          outgoingIndex = -1;
        }
      }

      // Incoming materializes with cinematic scale overshoot & spin deceleration
      const inRaw = Math.max(0, (morphTimer - 0.14) / 0.86);
      // Slight architectural spring settle
      const c1 = 1.45;
      const c3 = c1 + 1;
      const inScale = inRaw === 0 ? 0.001 : Math.max(0.001, 1 + c3 * Math.pow(inRaw - 1, 3) + c1 * Math.pow(inRaw - 1, 2));
      const inArt = artifacts[activeIndex];
      inArt.group.scale.setScalar(inScale);
      inArt.group.rotation.y = (1 - inRaw) * -1.85 + now * 0.24;
    } else if (!reducedMotion) {
      artifacts[activeIndex].group.scale.setScalar(1.0);
      artifacts[activeIndex].group.rotation.y += dt * (0.24 + hoverProgress * 0.18);
    }

    // 5. Update active artifact transforms + subtle vertical levitation & mouse parallax
    const activeArt = artifacts[activeIndex];
    updateArtifactTransforms(activeArt, now, explodeProgress, hoverProgress, true);

    if (!reducedMotion) {
      artifactRoot.position.y = 0.18 + Math.sin(now * 1.25) * 0.085;
      artifactRoot.rotation.x = THREE.MathUtils.lerp(artifactRoot.rotation.x, ptrY * 0.065, 0.06);
      artifactRoot.rotation.z = THREE.MathUtils.lerp(artifactRoot.rotation.z, -ptrX * 0.055, 0.06);

      plinthTicks.rotation.y = now * 0.075;

      // Subtle floating motion for spatial glass preview plate
      spatialPlate.group.position.y = 0.38 + Math.sin(now * 1.05 + 1.2) * 0.055;
      spatialPlate.group.position.x = 2.28 + explodeProgress * 0.28;
      spatialPlate.frameWire.scale.setScalar(1.0 + explodeProgress * 0.05);
      spatialPlate.frameMat.opacity = 0.45 + explodeProgress * 0.35;
    }

    // 6. Smooth camera reset animation if triggered
    if (resetAnim > 0) {
      resetAnim = Math.min(1.0, resetAnim + dt * 2.4);
      const ease = 1 - Math.pow(1 - resetAnim, 3);
      camera.position.lerpVectors(resetStartPos, DEFAULT_CAM_POS, ease);
      controls.target.lerpVectors(resetStartTarget, DEFAULT_TARGET, ease);
      if (resetAnim >= 1.0) resetAnim = 0;
    }

    controls.update();
    composer.render();

    if (++frames === 3) {
      window.__ready = true;
    }
  }
  rafId = requestAnimationFrame(tick);

  function dispose() {
    cancelAnimationFrame(rafId);
    window.removeEventListener('resize', resize);
    window.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerleave', onPointerLeave);
    controls.dispose();
    composer.dispose();
    rt.dispose();
    envRT.dispose();
    renderer.dispose();
  }

  return {
    setArtifact,
    setExploded,
    getExploded,
    resetView,
    getTelemetry,
    onStateChange,
    resize,
    dispose,
    renderer,
    scene,
    camera,
  };
}
