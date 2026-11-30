// Procedural geometry & texture toolkit. Adapted from open-3d-skills/threejs-scene.
import * as THREE from 'three';

export function rng(seed = 1) {
  let s = (seed >>> 0) || 1;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

export function canvasTex(w, h, draw, { srgb = true, repeat = null, aniso = 8 } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  t.anisotropy = aniso;
  return t;
}

const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
const _p = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

export function place(x, y, z, angle = 0, sx = 1, sy = 1, sz = 1) {
  _q.setFromAxisAngle(UP, angle);
  return new THREE.Matrix4().compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz));
}

export class Kit {
  constructor() {
    this.parts = new Map();
  }
  def(name, geometry, material, opts = {}) {
    if (!this.parts.has(name)) {
      this.parts.set(name, { geometry, material, mats: [], colors: [], opts });
    }
    return this;
  }
  add(name, matrix, color) {
    const p = this.parts.get(name);
    if (!p) throw new Error('undefined part ' + name);
    p.mats.push(matrix);
    if (color) p.colors.push(color);
  }
  build(group) {
    const meshes = {};
    for (const [name, p] of this.parts) {
      if (!p.mats.length) continue;
      const m = new THREE.InstancedMesh(p.geometry, p.material, p.mats.length);
      p.mats.forEach((mm, i) => m.setMatrixAt(i, mm));
      if (p.colors.length === p.mats.length) p.colors.forEach((c, i) => m.setColorAt(i, c));
      m.castShadow = p.opts.cast !== false;
      m.receiveShadow = p.opts.receive !== false;
      if (p.opts.noAO) m.userData.noAO = true;
      if (p.opts.depth) m.customDepthMaterial = p.opts.depth;
      m.name = name;
      m.computeBoundingSphere();
      group.add(m);
      meshes[name] = m;
    }
    return meshes;
  }
}

export function lathe(points, segs = 24) {
  return new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), segs);
}

export function arc(cx, cz, r, a0, a1, n) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + (a1 - a0) * (i / n);
    pts.push([cx + Math.sin(a) * r, cz + Math.cos(a) * r]);
  }
  return pts;
}

const norm2 = (x, z) => {
  const l = Math.hypot(x, z) || 1;
  return [x / l, z / l];
};

export function sweep(profile, path, { closed = false, y = 0, side = 1, uvScale = 4 } = {}) {
  const n = path.length;
  let s = side;
  if (closed) {
    let a = 0;
    for (let i = 0; i < n; i++) {
      const [x0, z0] = path[i];
      const [x1, z1] = path[(i + 1) % n];
      a += x0 * z1 - x1 * z0;
    }
    s = a > 0 ? -1 : 1;
  }
  const dirs = [];
  for (let i = 0; i < n; i++) {
    const prev = closed ? path[(i - 1 + n) % n] : path[Math.max(i - 1, 0)];
    const next = closed ? path[(i + 1) % n] : path[Math.min(i + 1, n - 1)];
    const cur = path[i];
    const d0 = norm2(cur[0] - prev[0], cur[1] - prev[1]);
    const d1 = norm2(next[0] - cur[0], next[1] - cur[1]);
    const a = (i === 0 && !closed) ? d1 : d0;
    const b = (i === n - 1 && !closed) ? d0 : d1;
    const n0 = [-a[1] * s, a[0] * s];
    const n1 = [-b[1] * s, b[0] * s];
    const m = norm2(n0[0] + n1[0], n0[1] + n1[1]);
    const k = 1 / Math.max(m[0] * n1[0] + m[1] * n1[1], 0.3);
    dirs.push([m[0] * k, m[1] * k]);
  }
  const pos = [];
  const idx = [];
  const rings = closed ? n + 1 : n;
  for (let k = 0; k < profile.length - 1; k++) {
    const base = pos.length / 3;
    for (let r = 0; r < rings; r++) {
      const i = r % n;
      const [px, pz] = path[i];
      const [dx, dz] = dirs[i];
      for (const [o, h] of [profile[k], profile[k + 1]]) {
        pos.push(px + dx * o, y + h, pz + dz * o);
      }
    }
    for (let r = 0; r < rings - 1; r++) {
      const a = base + r * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      if (s > 0) idx.push(a, c, b, b, c, d);
      else idx.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const uv = [];
  for (let i = 0; i < pos.length; i += 3) {
    uv.push((pos[i] + pos[i + 2]) / uvScale, pos[i + 1] / uvScale);
  }
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

/** High-res visual UI mockup billboard texture for 3D cyberpunk street screens */
export function makeDisplayTex({ eyebrow, title, lines = [], accent = '#7aa2f7', bg = '#080d1c', mode = 'web' }) {
  return canvasTex(768, 960, (ctx, w, h) => {
    // Deep cyber gradient background
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, bg);
    grad.addColorStop(1, '#040711');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle radial neon ambient wash
    const rad = ctx.createRadialGradient(w * 0.78, h * 0.16, 20, w * 0.78, h * 0.16, w * 0.75);
    rad.addColorStop(0, accent + '36');
    rad.addColorStop(1, 'transparent');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, w, h);

    // Architectural dot/line grid
    ctx.strokeStyle = 'rgba(255,255,255,0.045)';
    ctx.lineWidth = 1;
    for (let x = 48; x < w; x += 48) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 48; y < h; y += 48) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    // Technical corner HUD brackets
    ctx.strokeStyle = accent;
    ctx.lineWidth = 5;
    const m = 28, L = 42;
    ctx.beginPath();
    ctx.moveTo(m, m + L); ctx.lineTo(m, m); ctx.lineTo(m + L, m);
    ctx.moveTo(w - m - L, m); ctx.lineTo(w - m, m); ctx.lineTo(w - m, m + L);
    ctx.moveTo(m, h - m - L); ctx.lineTo(m, h - m); ctx.lineTo(m + L, h - m);
    ctx.moveTo(w - m - L, h - m); ctx.lineTo(w - m, h - m); ctx.lineTo(w - m, h - m - L);
    ctx.stroke();

    // Eyebrow pill
    ctx.fillStyle = accent + '26';
    ctx.fillRect(54, 62, 340, 38);
    ctx.fillStyle = accent;
    ctx.fillRect(54, 62, 6, 38);
    ctx.font = '700 20px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(eyebrow.toUpperCase(), 74, 88);

    // Big bold display title
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 54px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(title, 54, 170);

    // Visual UI Mockup Frame (center hero visual — replaces redundant text list!)
    const bx = 54, by = 212, bw = w - 108, bh = 420;
    ctx.fillStyle = 'rgba(13, 19, 38, 0.92)';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, bw, bh);

    // Window traffic lights
    ['#f43f5e', '#f59e0b', '#10b981'].forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(bx + 26 + i * 24, by + 24, 7, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(bx + 110, by + 14, bw - 140, 20);

    if (mode === 'mobile') {
      // Twin futuristic phone silhouettes
      for (const ox of [bx + 90, bx + bw - 290]) {
        ctx.fillStyle = '#070b18';
        ctx.fillRect(ox, by + 62, 200, 330);
        ctx.strokeStyle = accent;
        ctx.lineWidth = 3;
        ctx.strokeRect(ox, by + 62, 200, 330);
        ctx.fillStyle = accent + '35';
        ctx.fillRect(ox + 18, by + 92, 164, 92);
        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        ctx.fillRect(ox + 18, by + 202, 76, 76);
        ctx.fillRect(ox + 106, by + 202, 76, 76);
        ctx.fillRect(ox + 18, by + 296, 164, 74);
      }
    } else if (mode === 'code') {
      // Glowing code editor syntax blocks
      const bars = [
        [0, 180, accent], [200, 240, '#e2e8f0'],
        [36, 220, '#bb9af7'], [274, 210, '#94a3b8'],
        [36, 360, '#cbd5e1'],
        [72, 190, accent], [280, 230, '#f472b6'],
        [36, 280, '#94a3b8'],
        [0, 140, '#bb9af7'],
      ];
      let cy = by + 84;
      bars.forEach(([ix, iw, col], idx) => {
        if (idx === 1 || idx === 3 || idx === 6) {
          ctx.fillStyle = col;
          ctx.fillRect(bx + 36 + ix, cy - 34, iw, 14);
        } else {
          ctx.fillStyle = col;
          ctx.fillRect(bx + 36 + ix, cy, iw, 14);
          cy += 34;
        }
      });
      ctx.fillStyle = accent + '24';
      ctx.fillRect(bx + 30, by + bh - 82, bw - 60, 56);
      ctx.fillStyle = accent;
      ctx.font = '600 22px ui-monospace, monospace';
      ctx.fillText('✓ READY · DEPLOYED TO VERCEL', bx + 52, by + bh - 46);
    } else {
      // Modern dashboard + live telemetry wave chart
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      ctx.fillRect(bx + 24, by + 64, 150, 326);
      ctx.fillStyle = accent + '26';
      ctx.fillRect(bx + 196, by + 64, bw - 220, 162);
      // Glowing chart curve
      ctx.strokeStyle = accent;
      ctx.lineWidth = 5;
      ctx.beginPath();
      const pts = [0.75, 0.52, 0.62, 0.34, 0.45, 0.22, 0.28];
      pts.forEach((p, i) => {
        const px = bx + 220 + (i / (pts.length - 1)) * (bw - 268);
        const py = by + 76 + p * 135;
        i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
      });
      ctx.stroke();
      // Bottom metric cards inside mockup
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      ctx.fillRect(bx + 196, by + 246, (bw - 240) / 2, 144);
      ctx.fillRect(bx + 216 + (bw - 240) / 2, by + 246, (bw - 240) / 2, 144);
    }

    // Bottom featured repo pills (clean 2x2 visual tags instead of a wall of text)
    const tags = lines.slice(0, 4);
    tags.forEach((item, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const tx = 54 + col * 340;
      const ty = 668 + row * 94;
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(tx, ty, 320, 76);
      ctx.fillStyle = accent;
      ctx.fillRect(tx, ty, 5, 76);

      ctx.fillStyle = '#f1f5f9';
      ctx.font = '700 22px ui-monospace, monospace';
      ctx.fillText(item.name, tx + 20, ty + 34);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '500 17px ui-sans-serif, sans-serif';
      ctx.fillText(item.tag, tx + 20, ty + 60);
    });

    // Footer bar
    ctx.fillStyle = 'rgba(148,163,184,0.7)';
    ctx.font = '600 18px ui-monospace, monospace';
    ctx.fillText('STARFOLLOWME // BANDUNG', 54, h - 52);
  });
}
