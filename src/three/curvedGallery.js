// Infinite Curved WebGL 3D Project Gallery (Robin Mastromarino / Lusion inspired)
// 6 flagship real project screenshots arranged on a seamless infinite cylindrical 3D arc.
// Custom GLSL vertex liquid-silk velocity bend + RGB chromatic aberration edge shift
// + inertial momentum drag + direct click raycasting + offscreen IntersectionObserver pause.

import * as THREE from 'three';

const CARD_VERTEX_SHADER = /* glsl */ `
  uniform float uVelocity;
  uniform float uWorldX;
  uniform float uFocus;
  uniform float uHover;
  uniform float uTime;

  varying vec2 vUv;
  varying float vCurveX;
  varying float vVel;

  void main() {
    vUv = uv;
    vec3 pos = position;

    // Local cylindrical bow across card surface (paired with mesh world arc for pixel-accurate raycasting)
    float wx = uWorldX + pos.x;
    pos.z -= (pos.x * pos.x) * 0.052;

    // Velocity-driven liquid silk bending & organic ripple
    float vWave = sin(uv.y * 3.14159265);
    float hWave = sin(uv.x * 3.14159265);
    float vel = clamp(uVelocity, -2.4, 2.4);

    pos.x += vWave * vel * 0.42;
    pos.z += sin(uv.x * 3.14159265 + uv.y * 2.1 - vel * 1.4) * abs(vel) * 0.28;
    pos.y += (uv.x - 0.5) * vel * 0.14;

    // Hover lift & subtle studio float
    pos.z += uHover * 0.18 * (0.45 + 0.55 * vWave * hWave);
    pos.y += sin(uTime * 1.25 + uWorldX * 0.42) * 0.022;

    vCurveX = wx;
    vVel = vel;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const CARD_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uImageAspect;
  uniform float uPlaneAspect;
  uniform float uAnchorTop;
  uniform float uVelocity;
  uniform float uFocus;
  uniform float uHover;
  uniform float uTime;
  uniform vec3 uAccent;

  varying vec2 vUv;
  varying float vCurveX;
  varying float vVel;

  float sdRoundedBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
  }

  vec2 coverUv(vec2 uv, float imgAspect, float planeAspect, float anchorTop) {
    vec2 outUv = uv;
    if (imgAspect > planeAspect) {
      float scale = planeAspect / imgAspect;
      outUv.x = (uv.x - 0.5) * scale + 0.5;
    } else {
      float scale = imgAspect / planeAspect;
      outUv.y = mix((uv.y - 0.5) * scale + 0.5, 1.0 - (1.0 - uv.y) * scale, anchorTop);
    }
    return outUv;
  }

  void main() {
    // Anti-aliased rounded corners via SDF
    vec2 aspectPos = (vUv - 0.5) * vec2(uPlaneAspect, 1.0);
    vec2 halfBox = vec2(uPlaneAspect * 0.5, 0.5);
    float dist = sdRoundedBox(aspectPos, halfBox - 0.004, 0.052);
    float alpha = 1.0 - smoothstep(-0.004, 0.004, dist);
    if (alpha < 0.005) discard;

    // Gentle zoom on hover / focus
    float zoom = 1.0 + uHover * 0.04 + uFocus * 0.015;
    vec2 zUv = (vUv - 0.5) / zoom + 0.5;
    vec2 texUv = coverUv(zUv, uImageAspect, uPlaneAspect, uAnchorTop);

    // Real-time RGB Chromatic Aberration proportional to drag velocity + edge distance
    float speed = abs(vVel);
    float edgeFactor = length(vUv - 0.5) * 1.45;
    vec2 shift = vec2(
      vVel * 0.018 + sign(vVel + 0.0001) * speed * edgeFactor * 0.01 + uHover * (vUv.x - 0.5) * 0.004,
      0.0
    );

    float r = texture2D(uMap, clamp(texUv + shift, 0.002, 0.998)).r;
    float g = texture2D(uMap, clamp(texUv, 0.002, 0.998)).g;
    float b = texture2D(uMap, clamp(texUv - shift, 0.002, 0.998)).b;
    vec3 col = vec3(r, g, b);

    // Subtle glass specular diagonal reflection sweep across the curved plane
    float sweep = sin(vCurveX * 0.42 + uTime * 0.32) * 0.35;
    float diag = (vUv.x * 0.72 + vUv.y * 0.28) - (0.5 + sweep);
    float sheen = exp(-diag * diag * 38.0) * (0.08 + uHover * 0.09);
    col += mix(vec3(0.55, 0.94, 1.0), uAccent, 0.45) * sheen;

    // Subtle bottom shadow glaze for editorial contrast
    col *= 1.0 - smoothstep(0.28, 0.0, vUv.y) * 0.22;

    // Atmospheric depth dimming on flanking cards, crisp pop on center card
    float brightness = mix(0.64, 1.03, uFocus);
    col *= brightness + uHover * 0.08;

    // Crisp holographic iridescent border hairline
    float borderMask = smoothstep(-0.02, -0.004, dist) * (1.0 - smoothstep(-0.001, 0.004, dist));
    vec3 holo = mix(
      vec3(0.13, 0.83, 0.93),
      vec3(0.65, 0.55, 0.98),
      clamp(vUv.x * 0.75 + vUv.y * 0.35, 0.0, 1.0)
    );
    holo = mix(holo, uAccent, 0.35);
    float borderStrength = mix(0.32, 0.96, max(uFocus, uHover));
    col = mix(col, holo, borderMask * borderStrength);

    gl_FragColor = vec4(col, alpha);
    #include <colorspace_fragment>
  }
`;

const PROJECT_ACCENTS = [
  '#22d3ee', // absen (cyan)
  '#38bdf8', // jadwal puasa (sky)
  '#34d399', // SMKCoding (emerald)
  '#a78bfa', // market01 (violet)
  '#818cf8', // project-akhir (indigo)
  '#2dd4bf', // kotlin-lms (teal)
];

function wrapMod(n, m) {
  return ((n % m) + m) % m;
}

export function createCurvedGallery(
  canvas,
  projects,
  { reducedMotion = false, onActiveChange = () => {}, onSelectProject = () => {} } = {},
) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const getDpr = () => Math.min(window.devicePixelRatio || 1, 1.75);
  const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 6);

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 45);
  camera.position.set(0, 0.08, 6.25);
  camera.lookAt(0, 0.0, 0);

  const COUNT = projects.length;
  const CARD_W = 3.56;
  const CARD_H = 2.28;
  const PLANE_ASPECT = CARD_W / CARD_H;
  const CARD_STEP = 4.02;
  const TOTAL_WIDTH = COUNT * CARD_STEP;

  const sharedGeo = new THREE.PlaneGeometry(CARD_W, CARD_H, 48, 32);
  const texLoader = new THREE.TextureLoader();

  // ---- Subtle Curved Studio Floor Rail + Ambient Glow Discs ----
  const railPts = [];
  for (let i = -30; i <= 30; i++) {
    const x = i * 0.28;
    railPts.push(new THREE.Vector3(x, -1.44, -(x * x) * 0.044));
  }
  const railCurve = new THREE.CatmullRomCurve3(railPts);
  const railGeo = new THREE.TubeGeometry(railCurve, 72, 0.009, 6, false);
  const railMat = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.32,
  });
  scene.add(new THREE.Mesh(railGeo, railMat));

  // Soft studio ambient dust particles in backdrop
  const pCount = 64;
  const pPos = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount; i++) {
    pPos[i * 3] = (Math.random() - 0.5) * 14;
    pPos[i * 3 + 1] = (Math.random() - 0.5) * 3.8;
    pPos[i * 3 + 2] = -2.2 - Math.random() * 2.5;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({ color: '#7dd3fc', size: 0.032, transparent: true, opacity: 0.42 }),
  );
  scene.add(dust);

  // Soft radial glow texture for subtle under-card studio reflection
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = 128;
  glowCanvas.height = 128;
  const gctx = glowCanvas.getContext('2d');
  const gRad = gctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  gRad.addColorStop(0, 'rgba(255,255,255,0.45)');
  gRad.addColorStop(0.5, 'rgba(255,255,255,0.12)');
  gRad.addColorStop(1, 'transparent');
  gctx.fillStyle = gRad;
  gctx.fillRect(0, 0, 128, 128);
  const glowTex = new THREE.CanvasTexture(glowCanvas);

  // ---- Build 6 Curved Shader Project Cards ----
  const cards = projects.map((proj, index) => {
    const accentHex = PROJECT_ACCENTS[index % PROJECT_ACCENTS.length];
    const accentColor = new THREE.Color(accentHex);

    const mat = new THREE.ShaderMaterial({
      vertexShader: CARD_VERTEX_SHADER,
      fragmentShader: CARD_FRAGMENT_SHADER,
      transparent: true,
      uniforms: {
        uMap: { value: null },
        uImageAspect: { value: PLANE_ASPECT },
        uPlaneAspect: { value: PLANE_ASPECT },
        uAnchorTop: { value: proj.repoName === 'market01' ? 0.5 : 0.92 },
        uVelocity: { value: 0 },
        uWorldX: { value: 0 },
        uFocus: { value: index === 0 ? 1 : 0 },
        uHover: { value: 0 },
        uTime: { value: 0 },
        uAccent: { value: accentColor },
      },
    });

    const tex = texLoader.load(proj.image, (loaded) => {
      if (loaded.image?.width && loaded.image?.height) {
        mat.uniforms.uImageAspect.value = loaded.image.width / loaded.image.height;
      }
    });
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    mat.uniforms.uMap.value = tex;

    const mesh = new THREE.Mesh(sharedGeo, mat);
    mesh.userData.projectIndex = index;
    scene.add(mesh);

    // Subtle colored studio reflection glow beneath each card
    const glowMat = new THREE.MeshBasicMaterial({
      map: glowTex,
      color: accentColor,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const glowPlane = new THREE.Mesh(new THREE.PlaneGeometry(CARD_W * 0.95, 0.85), glowMat);
    glowPlane.rotation.x = -Math.PI * 0.5;
    glowPlane.position.y = -1.43;
    scene.add(glowPlane);

    return {
      index,
      proj,
      mesh,
      mat,
      glowPlane,
      glowMat,
      accentColor,
      hoverTarget: 0,
    };
  });

  // ---- Infinite Scroll + Inertial Momentum State ----
  let scrollPos = 0; // Current world X scroll
  let targetScroll = 0; // Desired world X scroll
  let velocity = 0; // Smoothed drag velocity feeding GLSL bend & RGB split
  let activeIndex = 0;

  let isDragging = false;
  let pointerId = null;
  let startX = 0;
  let startY = 0;
  let lastX = 0;
  let dragDistance = 0;
  let hoveredIndex = -1;

  const raycaster = new THREE.Raycaster();
  const ptrNdc = new THREE.Vector2();
  const cardMeshes = cards.map((c) => c.mesh);

  function updatePtr(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    ptrNdc.x = ((clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
    ptrNdc.y = -((clientY - rect.top) / Math.max(rect.height, 1)) * 2 + 1;
  }

  function raycastCards(clientX, clientY) {
    updatePtr(clientX, clientY);
    raycaster.setFromCamera(ptrNdc, camera);
    const hits = raycaster.intersectObjects(cardMeshes, false);
    return hits.length ? hits[0].object.userData.projectIndex : -1;
  }

  canvas.style.touchAction = 'pan-y';
  canvas.style.cursor = 'grab';

  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    isDragging = true;
    pointerId = e.pointerId;
    startX = e.clientX;
    startY = e.clientY;
    lastX = e.clientX;
    dragDistance = 0;
    canvas.setPointerCapture?.(e.pointerId);
    canvas.style.cursor = 'grabbing';
  });

  canvas.addEventListener('pointermove', (e) => {
    if (isDragging && e.pointerId === pointerId) {
      const dx = e.clientX - lastX;
      const dy = e.clientY - startY;
      lastX = e.clientX;
      dragDistance += Math.abs(dx);

      // Only lock touch scroll once user intentionally drags horizontally
      if (dragDistance > 10 && dragDistance > Math.abs(dy)) {
        canvas.style.touchAction = 'none';
      }

      const sensitivity = 0.0115;
      targetScroll -= dx * sensitivity;
      return;
    }

    const hitIdx = raycastCards(e.clientX, e.clientY);
    hoveredIndex = hitIdx;
    canvas.style.cursor = hitIdx >= 0 ? 'pointer' : 'grab';
  });

  function endDrag(e) {
    if (!isDragging || (e && pointerId !== null && e.pointerId !== pointerId)) return;
    isDragging = false;
    pointerId = null;
    canvas.style.touchAction = 'pan-y';
    canvas.style.cursor = hoveredIndex >= 0 ? 'pointer' : 'grab';

    // Click vs drag detection: direct click on any 3D card opens its full modal!
    if (dragDistance < 8 && e) {
      const hitIdx = raycastCards(e.clientX, e.clientY);
      if (hitIdx >= 0) {
        goTo(hitIdx);
        onSelectProject(projects[hitIdx], hitIdx);
        return;
      }
    }

    // Momentum throw + snap smoothly to nearest card slot
    const projected = targetScroll + velocity * 3.8;
    targetScroll = Math.round(projected / CARD_STEP) * CARD_STEP;
  }

  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('pointerleave', () => {
    if (!isDragging) {
      hoveredIndex = -1;
      canvas.style.cursor = 'grab';
    }
  });

  // Allow horizontal trackpad / shift-wheel scrolling without EVER hijacking vertical page scroll
  let wheelSnapTimer = null;
  canvas.addEventListener(
    'wheel',
    (e) => {
      const horiz = Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.15 ? e.deltaX : e.shiftKey ? e.deltaY : 0;
      if (!horiz) return;
      e.preventDefault();
      targetScroll += horiz * 0.0085;
      clearTimeout(wheelSnapTimer);
      wheelSnapTimer = setTimeout(() => {
        targetScroll = Math.round(targetScroll / CARD_STEP) * CARD_STEP;
      }, 140);
    },
    { passive: false },
  );

  // Shortest-path infinite scroll to target index
  function goTo(idx) {
    const currentSlot = Math.round(targetScroll / CARD_STEP);
    const currentIdx = wrapMod(currentSlot, COUNT);
    let delta = idx - currentIdx;
    if (delta > COUNT * 0.5) delta -= COUNT;
    if (delta < -COUNT * 0.5) delta += COUNT;
    targetScroll = (currentSlot + delta) * CARD_STEP;
  }

  function step(dir) {
    const currentSlot = Math.round(targetScroll / CARD_STEP);
    targetScroll = (currentSlot + dir) * CARD_STEP;
  }

  function resize() {
    const rect = canvas.parentElement?.getBoundingClientRect();
    const w = Math.max(Math.floor(rect?.width || 1200), 300);
    const h = Math.max(Math.floor(rect?.height || 500), 320);
    renderer.setPixelRatio(getDpr());
    renderer.setSize(w, h, false);
    const aspect = w / h;
    camera.aspect = aspect;
    // Adapt camera Z smoothly on narrower screens so center card never clips
    camera.position.z = aspect < 1.85 ? THREE.MathUtils.clamp(6.25 * (1.85 / Math.max(aspect, 0.92)), 6.25, 10.4) : 6.25;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  // Offscreen auto-pause via IntersectionObserver
  let visible = true;
  const io = new IntersectionObserver(
    (entries) => {
      visible = entries[0]?.isIntersecting ?? true;
    },
    { threshold: 0.02 },
  );
  io.observe(canvas);

  let last = performance.now() / 1000;
  let lastNotified = -1;

  function tick() {
    requestAnimationFrame(tick);
    if (document.hidden || !visible) return;

    const now = performance.now() / 1000;
    const dt = Math.min(Math.max(now - last, 0.004), 0.05);
    last = now;

    // Smooth inertial follow
    const prevScroll = scrollPos;
    const lerpFactor = reducedMotion ? 0.35 : 1 - Math.exp(-8.5 * dt);
    scrollPos += (targetScroll - scrollPos) * lerpFactor;

    // Velocity feeds custom GLSL vertex liquid bend & chromatic aberration
    const instantVel = (scrollPos - prevScroll) / Math.max(dt, 0.008);
    velocity = THREE.MathUtils.lerp(velocity, reducedMotion ? 0 : instantVel * 0.16, 1 - Math.exp(-12 * dt));

    // Determine currently centered project
    let bestIdx = 0;
    let bestDist = Infinity;

    for (let i = 0; i < COUNT; i++) {
      const card = cards[i];
      // Infinite seamless wrapping around [-TOTAL_WIDTH/2, +TOTAL_WIDTH/2]
      const rawX = i * CARD_STEP - scrollPos;
      const wrappedX = wrapMod(rawX + TOTAL_WIDTH * 0.5, TOTAL_WIDTH) - TOTAL_WIDTH * 0.5;

      const absX = Math.abs(wrappedX);
      if (absX < bestDist) {
        bestDist = absX;
        bestIdx = i;
      }

      // Smooth focus curve (1.0 at center, tapering toward flanking cards)
      const focus = Math.max(0, 1 - absX / (CARD_STEP * 1.18));
      const smoothFocus = focus * focus * (3 - 2 * focus);

      card.mesh.position.x = wrappedX;
      card.mesh.position.z = -(wrappedX * wrappedX) * 0.044 + smoothFocus * 0.52;
      // Inward yaw matching cylindrical arc tangent so flanking cards curve smoothly toward the viewer
      card.mesh.rotation.y = -wrappedX * 0.082;

      const scale = 0.94 + smoothFocus * 0.11;
      card.mesh.scale.setScalar(scale);

      // Update GLSL uniforms
      const u = card.mat.uniforms;
      u.uWorldX.value = wrappedX;
      u.uVelocity.value = velocity;
      u.uFocus.value = smoothFocus;
      u.uHover.value = THREE.MathUtils.lerp(u.uHover.value, hoveredIndex === i ? 1 : 0, 1 - Math.exp(-10 * dt));
      u.uTime.value = reducedMotion ? 0 : now;

      // Sync under-card reflection aura
      card.glowPlane.position.x = wrappedX;
      card.glowPlane.position.z = -(wrappedX * wrappedX) * 0.044 + smoothFocus * 0.45;
      card.glowMat.opacity = 0.1 + smoothFocus * 0.28 + u.uHover.value * 0.12;
    }

    if (bestIdx !== lastNotified) {
      activeIndex = bestIdx;
      lastNotified = bestIdx;
      onActiveChange(activeIndex);
    }

    // Subtle rail accent tint matching active project
    railMat.color.lerp(cards[activeIndex].accentColor, 0.08);
    if (!reducedMotion) {
      dust.rotation.y = now * 0.015;
    }

    renderer.render(scene, camera);
  }
  requestAnimationFrame(tick);

  return {
    next: () => step(1),
    prev: () => step(-1),
    goTo,
    getActiveIndex: () => activeIndex,
    resize,
    renderer,
    scene,
    camera,
  };
}
