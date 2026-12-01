// Interactive 3D Physics Lanyard Developer ID Card (Vercel Ship inspired)
// Real Verlet rope-chain physics (12 nodes) + 4-sided woven nylon ribbon strap
// + brushed stainless swivel clip + holographic iridescent RoundedBox ID Card.
// Full drag & throw momentum physics + offscreen IntersectionObserver auto-pause.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function createRoundedPlateGeo(w, h, r, segs = 10) {
  const shape = new THREE.Shape();
  const hw = w * 0.5;
  const hh = h * 0.5;
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.absarc(hw - r, -hh + r, r, -Math.PI * 0.5, 0, false);
  shape.lineTo(hw, hh - r);
  shape.absarc(hw - r, hh - r, r, 0, Math.PI * 0.5, false);
  shape.lineTo(-hw + r, hh);
  shape.absarc(-hw + r, hh - r, r, Math.PI * 0.5, Math.PI, false);
  shape.lineTo(-hw, -hh + r);
  shape.absarc(-hw + r, -hh + r, r, Math.PI, Math.PI * 1.5, false);

  const geo = new THREE.ShapeGeometry(shape, segs);
  const pos = geo.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = (pos.getX(i) + hw) / w;
    uv[i * 2 + 1] = (pos.getY(i) + hh) / h;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}

function createWovenStrapTexture(maxAniso) {
  const w = 512;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Deep matte obsidian woven fabric base
  ctx.fillStyle = '#0d1018';
  ctx.fillRect(0, 0, w, h);

  // Diagonal herringbone twill rib pattern
  ctx.lineWidth = 3;
  for (let y = -w; y < h + w; y += 10) {
    ctx.strokeStyle = y % 20 === 0 ? 'rgba(255,255,255,0.048)' : 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w * 0.5, y + w * 0.5);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Subtle horizontal weft micro-lines
  ctx.fillStyle = 'rgba(255,255,255,0.02)';
  for (let y = 0; y < h; y += 6) {
    ctx.fillRect(0, y, w, 1);
  }

  // Edge dark selvedge trim + holographic cyan/violet woven side threads
  ctx.fillStyle = '#07090f';
  ctx.fillRect(0, 0, 34, h);
  ctx.fillRect(w - 34, 0, 34, h);

  const leftGrad = ctx.createLinearGradient(0, 0, 0, h);
  leftGrad.addColorStop(0, '#22d3ee');
  leftGrad.addColorStop(0.5, '#8b5cf6');
  leftGrad.addColorStop(1, '#22d3ee');
  ctx.fillStyle = leftGrad;
  ctx.fillRect(36, 0, 10, h);
  ctx.fillRect(w - 46, 0, 10, h);

  // Subtle dashed stitching lines beside accent stripes
  ctx.fillStyle = 'rgba(226, 232, 240, 0.22)';
  for (let y = 8; y < h; y += 22) {
    ctx.fillRect(58, y, 4, 11);
    ctx.fillRect(w - 62, y, 4, 11);
  }

  // Repeating rotated silkscreen branding down the woven band
  ctx.save();
  ctx.translate(w * 0.5, h * 0.5);
  ctx.rotate(-Math.PI * 0.5);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const phrase = '@STARFOLLOWME   ·   FULL-STACK DEV   ·   ';
  ctx.font = '700 40px "JetBrains Mono", ui-monospace, SFMono-Regular, monospace';

  // Crisp subtle drop shadow
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillText(phrase + phrase, 3, 3);

  const textGrad = ctx.createLinearGradient(-500, 0, 500, 0);
  textGrad.addColorStop(0, '#e2e8f0');
  textGrad.addColorStop(0.35, '#ffffff');
  textGrad.addColorStop(0.55, '#67e8f9');
  textGrad.addColorStop(0.8, '#ffffff');
  textGrad.addColorStop(1, '#c4b5fd');
  ctx.fillStyle = textGrad;
  ctx.fillText(phrase + phrase, 0, 0);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 1.85);
  tex.anisotropy = maxAniso;
  return tex;
}

function createFrontCardCanvas(profile, maxAniso) {
  const w = 1024;
  const h = 1536;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  function draw(avatarImg = null) {
    ctx.clearRect(0, 0, w, h);

    // 1. Deep Vercel-Black carbon backdrop
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#0a0c14');
    bg.addColorStop(0.48, '#101525');
    bg.addColorStop(1, '#080a10');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // 2. Iridescent holographic prism light washes
    const washA = ctx.createRadialGradient(w * 0.85, h * 0.14, 20, w * 0.85, h * 0.14, 620);
    washA.addColorStop(0, 'rgba(34, 211, 238, 0.28)');
    washA.addColorStop(0.45, 'rgba(139, 92, 246, 0.15)');
    washA.addColorStop(1, 'transparent');
    ctx.fillStyle = washA;
    ctx.fillRect(0, 0, w, h);

    const washB = ctx.createRadialGradient(w * 0.15, h * 0.78, 20, w * 0.15, h * 0.78, 560);
    washB.addColorStop(0, 'rgba(139, 92, 246, 0.24)');
    washB.addColorStop(0.5, 'rgba(16, 185, 129, 0.10)');
    washB.addColorStop(1, 'transparent');
    ctx.fillStyle = washB;
    ctx.fillRect(0, 0, w, h);

    // Subtle diagonal foil sheen bands
    ctx.save();
    const foil = ctx.createLinearGradient(0, 260, w, 1180);
    foil.addColorStop(0, 'transparent');
    foil.addColorStop(0.32, 'rgba(56, 189, 248, 0.06)');
    foil.addColorStop(0.44, 'rgba(255, 255, 255, 0.09)');
    foil.addColorStop(0.54, 'rgba(167, 139, 250, 0.08)');
    foil.addColorStop(0.68, 'transparent');
    ctx.fillStyle = foil;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    // 3. Architectural micro-grid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.036)';
    ctx.lineWidth = 1.5;
    for (let x = 64; x < w; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 64; y < h; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // 4. Crisp outer holographic hairline frame + corner brackets
    const borderGrad = ctx.createLinearGradient(0, 0, w, h);
    borderGrad.addColorStop(0, 'rgba(34, 211, 238, 0.65)');
    borderGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.16)');
    borderGrad.addColorStop(1, 'rgba(167, 139, 250, 0.65)');
    drawRoundedRect(ctx, 28, 28, w - 56, h - 56, 36);
    ctx.strokeStyle = borderGrad;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Corner technical ticks
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    const m = 52;
    const L = 26;
    ctx.beginPath();
    ctx.moveTo(m, m + L); ctx.lineTo(m, m); ctx.lineTo(m + L, m);
    ctx.moveTo(w - m - L, m); ctx.lineTo(w - m, m); ctx.lineTo(w - m, m + L);
    ctx.moveTo(m, h - m - L); ctx.lineTo(m, h - m); ctx.lineTo(m + L, h - m);
    ctx.moveTo(w - m - L, h - m); ctx.lineTo(w - m, h - m); ctx.lineTo(w - m, h - m - L);
    ctx.stroke();

    // 5. Recessed slot visual bezel at top center (matches 3D metallic grommet)
    drawRoundedRect(ctx, w * 0.5 - 98, 60, 196, 36, 18);
    ctx.fillStyle = '#040509';
    ctx.fill();
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // 6. Top Metadata Header
    // Vercel-style geometric prism emblem
    ctx.save();
    ctx.translate(82, 166);
    const triGrad = ctx.createLinearGradient(-18, -18, 18, 18);
    triGrad.addColorStop(0, '#38bdf8');
    triGrad.addColorStop(1, '#a78bfa');
    ctx.fillStyle = triGrad;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(20, 16);
    ctx.lineTo(-20, 16);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 24px "JetBrains Mono", ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('DEV PASS · 2026', 118, 167);

    // Emerald verified pill on right
    drawRoundedRect(ctx, w - 278, 144, 214, 46, 23);
    ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.arc(w - 246, 167, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#6ee7b7';
    ctx.font = '700 20px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText('ACTIVE · OPEN', w - 226, 168);

    // Subtle divider under header
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(64, 214, w - 128, 2);

    // 7. Portrait Medallion (Real GitHub Avatar or Crisp Monogram Fallback)
    const cx = w * 0.5;
    const cy = 438;
    const r = 166;

    // Outer glow aura
    const aura = ctx.createRadialGradient(cx, cy, r * 0.78, cx, cy, r + 48);
    aura.addColorStop(0, 'rgba(34, 211, 238, 0.32)');
    aura.addColorStop(0.55, 'rgba(139, 92, 246, 0.18)');
    aura.addColorStop(1, 'transparent');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 48, 0, Math.PI * 2);
    ctx.fill();

    // Precision outer telemetry ring
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.arc(cx, cy, r + 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Holographic avatar ring
    const ringGrad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    ringGrad.addColorStop(0, '#22d3ee');
    ringGrad.addColorStop(0.5, '#a78bfa');
    ringGrad.addColorStop(1, '#34d399');
    ctx.strokeStyle = ringGrad;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
    ctx.stroke();

    // Clipped inner disc
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r - 2, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();

    if (avatarImg) {
      const iw = avatarImg.naturalWidth || avatarImg.width;
      const ih = avatarImg.naturalHeight || avatarImg.height;
      const side = Math.min(iw, ih);
      const sx = (iw - side) * 0.5;
      const sy = (ih - side) * 0.5;
      ctx.drawImage(avatarImg, sx, sy, side, side, cx - r, cy - r, r * 2, r * 2);
      // Subtle specular gloss arc over avatar glass
      const glass = ctx.createLinearGradient(cx - r, cy - r, cx + r * 0.6, cy + r * 0.6);
      glass.addColorStop(0, 'rgba(255,255,255,0.16)');
      glass.addColorStop(0.45, 'transparent');
      glass.addColorStop(1, 'rgba(34,211,238,0.12)');
      ctx.fillStyle = glass;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    } else {
      // Crisp geometric MI monogram fallback
      const discGrad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
      discGrad.addColorStop(0, '#131a30');
      discGrad.addColorStop(0.55, '#1d1538');
      discGrad.addColorStop(1, '#0c1a24');
      ctx.fillStyle = discGrad;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

      // Subtle concentric geometry
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.2)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 114, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy);
      ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r);
      ctx.stroke();

      const monoGrad = ctx.createLinearGradient(cx - 80, cy - 60, cx + 80, cy + 60);
      monoGrad.addColorStop(0, '#ffffff');
      monoGrad.addColorStop(0.55, '#67e8f9');
      monoGrad.addColorStop(1, '#c4b5fd');
      ctx.fillStyle = monoGrad;
      ctx.font = '800 124px "Space Grotesk", ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('MI', cx, cy + 6);
    }
    ctx.restore();

    // 8. Developer Identity Typography
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 62px "Space Grotesk", "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('MUHAMMAD IRHAM', cx, 710);

    const nameGrad = ctx.createLinearGradient(cx - 210, 720, cx + 210, 790);
    nameGrad.addColorStop(0, '#f8fafc');
    nameGrad.addColorStop(0.55, '#bae6fd');
    nameGrad.addColorStop(1, '#ddd6fe');
    ctx.fillStyle = nameGrad;
    ctx.font = '700 64px "Space Grotesk", "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('BACHTIAR', cx, 784);

    // Handle
    ctx.fillStyle = '#38bdf8';
    ctx.font = '600 32px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(profile?.handle || '@starfollowme', cx, 844);

    // Role Pill
    const pillW = 670;
    const pillH = 66;
    drawRoundedRect(ctx, cx - pillW * 0.5, 878, pillW, pillH, 33);
    const pillFill = ctx.createLinearGradient(cx - pillW * 0.5, 878, cx + pillW * 0.5, 944);
    pillFill.addColorStop(0, 'rgba(34, 211, 238, 0.16)');
    pillFill.addColorStop(0.5, 'rgba(139, 92, 246, 0.18)');
    pillFill.addColorStop(1, 'rgba(16, 185, 129, 0.14)');
    ctx.fillStyle = pillFill;
    ctx.fill();
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.45)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 27px "JetBrains Mono", ui-monospace, monospace';
    ctx.textBaseline = 'middle';
    ctx.fillText('FULL-STACK WEB & MOBILE', cx, 912);

    // School & Major
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 25px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText('SMKN 11 BANDUNG  ·  RPL', cx, 992);

    // 9. Core Stack Strip (4 crisp pills)
    const stacks = [
      { label: 'Laravel', dot: '#fb7185' },
      { label: 'Next.js', dot: '#f8fafc' },
      { label: 'Flutter', dot: '#38bdf8' },
      { label: 'Kotlin', dot: '#a78bfa' },
    ];
    const chipW = 204;
    const chipH = 56;
    const gap = 20;
    const totalW = stacks.length * chipW + (stacks.length - 1) * gap;
    let sx = cx - totalW * 0.5;
    const sy = 1044;

    stacks.forEach((st) => {
      drawRoundedRect(ctx, sx, sy, chipW, chipH, 16);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.055)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = st.dot;
      ctx.beginPath();
      ctx.arc(sx + 28, sy + chipH * 0.5, 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '600 24px "JetBrains Mono", ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(st.label, sx + 48, sy + chipH * 0.5 + 1);
      sx += chipW + gap;
    });

    // 10. Holographic Foil Security Ribbon
    const holoGrad = ctx.createLinearGradient(64, 1146, w - 64, 1146);
    holoGrad.addColorStop(0, 'rgba(34, 211, 238, 0.25)');
    holoGrad.addColorStop(0.33, 'rgba(167, 139, 250, 0.32)');
    holoGrad.addColorStop(0.66, 'rgba(52, 211, 153, 0.28)');
    holoGrad.addColorStop(1, 'rgba(56, 189, 248, 0.25)');
    drawRoundedRect(ctx, 64, 1140, w - 128, 56, 14);
    ctx.fillStyle = holoGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 21px "JetBrains Mono", ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('22 PUBLIC REPOSITORIES  ◆  BANDUNG, ID  ◆  VERIFIED', cx, 1169);

    // 11. Scannable Barcode Block
    drawRoundedRect(ctx, 64, 1230, w - 128, 178, 22);
    ctx.fillStyle = 'rgba(4, 6, 12, 0.85)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Deterministic crisp barcode bars
    const barPattern = [
      3, 2, 1, 4, 2, 1, 3, 1, 2, 4, 1, 2, 3, 2, 1, 2, 4, 1, 3, 2,
      1, 3, 2, 4, 1, 2, 1, 3, 2, 2, 4, 1, 2, 3, 1, 4, 2, 1, 2, 3,
      1, 2, 4, 1, 3, 2, 2, 1, 3, 4, 1, 2, 3, 1, 2, 2, 4, 1, 3, 2,
    ];
    let bx = 112;
    const maxBx = w - 112;
    let isBar = true;
    ctx.fillStyle = '#e2e8f0';
    for (let i = 0; i < barPattern.length && bx < maxBx; i++) {
      const bw = barPattern[i] * 5.2;
      if (isBar) {
        ctx.fillRect(bx, 1254, Math.min(bw, maxBx - bx), 106);
      }
      bx += bw + 1.4;
      isBar = !isBar;
    }

    // Barcode serial caption
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 20px "JetBrains Mono", ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('ID-145471861  //  GITHUB.COM/STARFOLLOWME  //  UTC+7', cx, 1386);

    // Footer micro strip
    ctx.fillStyle = 'rgba(148, 163, 184, 0.65)';
    ctx.font = '500 18px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText('HOLOGRAPHIC DEVELOPER CREDENTIAL · DRAG TO INSPECT', cx, 1456);
  }

  // Paint crisp monogram immediately so frame 0 is never blank
  draw(null);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;

  // Attempt CORS-safe GitHub avatar upgrade with guaranteed non-taint check
  if (profile?.avatarUrl) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const probe = document.createElement('canvas');
        probe.width = 2;
        probe.height = 2;
        const pctx = probe.getContext('2d');
        pctx.drawImage(img, 0, 0, 2, 2);
        pctx.getImageData(0, 0, 1, 1); // Validates CORS cleanliness before touching WebGL texture
        draw(img);
        tex.needsUpdate = true;
      } catch {
        // Fallback monogram already rendered cleanly — ignore tainted CORS image
      }
    };
    img.onerror = () => {
      // Fallback monogram remains intact
    };
    img.src = profile.avatarUrl;
  }

  return tex;
}

function createBackCardTexture(profile, maxAniso) {
  const w = 1024;
  const h = 1536;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Deep obsidian matte carbon
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#090b12');
  bg.addColorStop(0.5, '#111526');
  bg.addColorStop(1, '#080a10');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Diagonal holographic foil accent stripe
  const grad = ctx.createLinearGradient(0, 200, w, 1200);
  grad.addColorStop(0, 'transparent');
  grad.addColorStop(0.35, 'rgba(139, 92, 246, 0.16)');
  grad.addColorStop(0.5, 'rgba(34, 211, 238, 0.22)');
  grad.addColorStop(0.65, 'rgba(16, 185, 129, 0.14)');
  grad.addColorStop(1, 'transparent');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Hairline border
  drawRoundedRect(ctx, 28, 28, w - 56, h - 56, 36);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Top slot bezel
  drawRoundedRect(ctx, w * 0.5 - 98, 60, 196, 36, 18);
  ctx.fillStyle = '#040509';
  ctx.fill();
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Header
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 24px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('ENGINEERING CREDENTIALS · BACK', w * 0.5, 168);

  // Geometric emblem
  ctx.save();
  ctx.translate(w * 0.5, 340);
  const g2 = ctx.createLinearGradient(-70, -70, 70, 70);
  g2.addColorStop(0, '#22d3ee');
  g2.addColorStop(1, '#a78bfa');
  ctx.strokeStyle = g2;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, -74);
  ctx.lineTo(82, 62);
  ctx.lineTo(-82, 62);
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 44px "Space Grotesk", system-ui, sans-serif';
  ctx.fillText(profile?.handle || '@starfollowme', w * 0.5, 474);

  // Spec cards
  const specs = [
    ['PUBLIC REPOS', '22 Repositories (2024–2026)'],
    ['FRONTEND', 'Next.js · React · TypeScript'],
    ['BACKEND', 'Laravel · PHP · REST API · MySQL'],
    ['MOBILE', 'Flutter · Dart · Kotlin Android'],
    ['LOCATION', 'Bandung, Jawa Barat (WIB)'],
  ];

  let y = 556;
  specs.forEach(([k, v]) => {
    drawRoundedRect(ctx, 84, y, w - 168, 86, 18);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#38bdf8';
    ctx.font = '700 20px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(k, 114, y + 44);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#f1f5f9';
    ctx.font = '600 23px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(v, w - 114, y + 44);
    y += 104;
  });

  // Procedural stylized QR matrix
  const qrSize = 240;
  const qrX = w * 0.5 - qrSize * 0.5;
  const qrY = 1106;
  drawRoundedRect(ctx, qrX - 18, qrY - 18, qrSize + 36, qrSize + 36, 22);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();

  const cells = 17;
  const cell = qrSize / cells;
  ctx.fillStyle = '#090b12';
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const inTL = r < 5 && c < 5;
      const inTR = r < 5 && c >= cells - 5;
      const inBL = r >= cells - 5 && c < 5;
      let fill = false;
      if (inTL || inTR || inBL) {
        const lr = inBL ? r - (cells - 5) : r;
        const lc = inTR ? c - (cells - 5) : c;
        fill = lr === 0 || lr === 4 || lc === 0 || lc === 4 || (lr === 2 && lc === 2);
      } else {
        const hash = ((r * 37 + c * 91 + r * c * 13) ^ 0x5a) % 11;
        fill = hash < 5;
      }
      if (fill) {
        ctx.fillRect(qrX + c * cell + 1, qrY + r * cell + 1, cell - 1.5, cell - 1.5);
      }
    }
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 22px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('github.com/starfollowme', w * 0.5, 1412);
  ctx.fillStyle = '#64748b';
  ctx.font = '500 20px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(profile?.email || 'irhammuhamad124@gmail.com', w * 0.5, 1454);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createLanyardStage(canvas, profile, { reducedMotion = false } = {}) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const getDpr = () => Math.min(window.devicePixelRatio || 1, 1.85);
  const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);

  const scene = new THREE.Scene();

  // Studio IBL reflections for brushed metal clasp + holographic clearcoat card
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 1.05;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
  camera.position.set(0, 0.02, 7.6);
  camera.lookAt(0, 0.0, 0);

  // ---- Studio 3-Point + Holographic Moving Specular Light ----
  scene.add(new THREE.HemisphereLight('#f0f9ff', '#07080d', 0.75));

  const keyLight = new THREE.DirectionalLight('#ffffff', 2.4);
  keyLight.position.set(3.8, 6.5, 6.2);
  scene.add(keyLight);

  const cyanRim = new THREE.DirectionalLight('#22d3ee', 2.1);
  cyanRim.position.set(-5.2, 2.6, 2.2);
  scene.add(cyanRim);

  const violetRim = new THREE.DirectionalLight('#a78bfa', 2.0);
  violetRim.position.set(5.2, -0.6, 2.4);
  scene.add(violetRim);

  const holoSpot = new THREE.PointLight('#7dd3fc', 4.8, 14, 1.4);
  holoSpot.position.set(1.4, 1.1, 3.6);
  scene.add(holoSpot);

  // ---- Subtle Architectural Studio Backdrop ----
  const backdropRingMat = new THREE.MeshStandardMaterial({
    color: '#262b3d',
    metalness: 0.9,
    roughness: 0.25,
    transparent: true,
    opacity: 0.55,
  });
  const bgRingA = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.011, 12, 96), backdropRingMat);
  bgRingA.position.set(0, -0.22, -1.65);
  bgRingA.rotation.set(0.22, -0.25, 0.12);
  scene.add(bgRingA);

  const bgRingB = new THREE.Mesh(
    new THREE.TorusGeometry(2.58, 0.008, 12, 96),
    new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.2 }),
  );
  bgRingB.position.set(0, -0.22, -1.95);
  bgRingB.rotation.set(-0.28, 0.3, 0);
  scene.add(bgRingB);

  // Subtle ambient studio bokeh dust
  const dustCount = 54;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 6.8;
    dustPos[i * 3 + 1] = (Math.random() - 0.5) * 4.8;
    dustPos[i * 3 + 2] = -0.8 - Math.random() * 2.2;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({ color: '#93c5fd', size: 0.03, transparent: true, opacity: 0.48 }),
  );
  scene.add(dust);

  // ---- Top Anodized Ceiling Anchor Clasp ----
  const ANCHOR_Y = 2.38;
  const anchorPos = new THREE.Vector3(0, ANCHOR_Y, 0);

  const steelMat = new THREE.MeshStandardMaterial({
    color: '#e2e8f0',
    metalness: 0.94,
    roughness: 0.16,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: '#1e2230',
    metalness: 0.88,
    roughness: 0.24,
  });

  const ceilingMount = new THREE.Group();
  ceilingMount.position.set(0, ANCHOR_Y - 0.04, 0);
  const ceilingPlate = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.12, 0.24, 3, 0.03), darkMetalMat);
  ceilingMount.add(ceilingPlate);
  const ceilingBar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.44, 16), steelMat);
  ceilingBar.rotation.z = Math.PI * 0.5;
  ceilingBar.position.y = -0.06;
  ceilingMount.add(ceilingBar);
  scene.add(ceilingMount);

  // =========================================================================
  // 1. VERLET ROPE CHAIN PHYSICS (12 LINKED NODES)
  // =========================================================================
  const NODE_COUNT = 12;
  const SEG_LEN = 0.122; // Total strap ~1.34 units from ceiling mount to metal clasp
  const nodes = [];
  const oldNodes = [];
  const invMass = [];

  for (let i = 0; i < NODE_COUNT; i++) {
    const p = new THREE.Vector3(0, ANCHOR_Y - i * SEG_LEN, 0);
    nodes.push(p);
    oldNodes.push(p.clone());
    invMass.push(i === 0 ? 0 : i === NODE_COUNT - 1 ? 0.32 : 1.0);
  }

  // Give a subtle natural initial pendulum energy on load so the badge immediately feels alive
  if (!reducedMotion) {
    for (let i = 1; i < NODE_COUNT; i++) {
      const f = i / (NODE_COUNT - 1);
      nodes[i].x = Math.sin(f * Math.PI * 0.65) * 0.28;
      oldNodes[i].x = nodes[i].x - 0.012 * f;
      nodes[i].z = f * 0.06;
      oldNodes[i].z = nodes[i].z;
    }
  }

  // =========================================================================
  // 2. 4-SIDED FLAT WOVEN LANYARD RIBBON GEOMETRY (PRE-ALLOCATED BUFFERS)
  // =========================================================================
  const SAMPLES = 32;
  const HALF_W = 0.132;
  const HALF_T = 0.009;
  const VERTS_PER_RING = 8; // 2 vertices per edge for crisp flat-shaded ribbon edges
  const ribbonPositions = new Float32Array((SAMPLES + 1) * VERTS_PER_RING * 3);
  const ribbonUvs = new Float32Array((SAMPLES + 1) * VERTS_PER_RING * 2);
  const ribbonIndices = [];

  for (let i = 0; i <= SAMPLES; i++) {
    const v = 1 - i / SAMPLES;
    const base = i * VERTS_PER_RING * 2;
    // Front face (0,1), Right edge (2,3), Back face (4,5), Left edge (6,7)
    ribbonUvs[base + 0] = 0; ribbonUvs[base + 1] = v;
    ribbonUvs[base + 2] = 1; ribbonUvs[base + 3] = v;
    ribbonUvs[base + 4] = 0.98; ribbonUvs[base + 5] = v;
    ribbonUvs[base + 6] = 1.0; ribbonUvs[base + 7] = v;
    ribbonUvs[base + 8] = 1; ribbonUvs[base + 9] = v;
    ribbonUvs[base + 10] = 0; ribbonUvs[base + 11] = v;
    ribbonUvs[base + 12] = 0.0; ribbonUvs[base + 13] = v;
    ribbonUvs[base + 14] = 0.02; ribbonUvs[base + 15] = v;
  }

  for (let i = 0; i < SAMPLES; i++) {
    const r0 = i * VERTS_PER_RING;
    const r1 = (i + 1) * VERTS_PER_RING;
    // Four quads around circumference: (0,1), (2,3), (4,5), (6,7)
    for (let f = 0; f < 4; f++) {
      const a = r0 + f * 2;
      const b = a + 1;
      const c = r1 + f * 2;
      const d = c + 1;
      ribbonIndices.push(a, c, b, b, c, d);
    }
  }

  const ribbonGeo = new THREE.BufferGeometry();
  ribbonGeo.setAttribute('position', new THREE.BufferAttribute(ribbonPositions, 3));
  ribbonGeo.setAttribute('uv', new THREE.BufferAttribute(ribbonUvs, 2));
  ribbonGeo.setIndex(ribbonIndices);

  const strapTex = createWovenStrapTexture(maxAniso);
  const ribbonMat = new THREE.MeshStandardMaterial({
    map: strapTex,
    roughness: 0.78,
    metalness: 0.08,
  });
  const ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonMat);
  ribbonMesh.frustumCulled = false;
  scene.add(ribbonMesh);

  // =========================================================================
  // 3. METALLIC SILVER LANYARD CLIP + GLOSSY HOLOGRAPHIC 3D ID CARD
  // =========================================================================
  const CARD_W = 1.62;
  const CARD_H = 2.42;
  const CARD_D = 0.056;

  // Clip assembly sits at bottom rope node, aligned to rope tangent
  const clipGroup = new THREE.Group();
  scene.add(clipGroup);

  // Crimp buckle gripping the woven ribbon end
  const crimpMesh = new THREE.Mesh(new RoundedBoxGeometry(0.31, 0.14, 0.068, 3, 0.018), steelMat);
  crimpMesh.position.y = -0.02;
  clipGroup.add(crimpMesh);

  // Two tiny metallic rivets on the crimp
  const rivetGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.078, 12);
  rivetGeo.rotateX(Math.PI * 0.5);
  [-0.085, 0.085].forEach((rx) => {
    const rivet = new THREE.Mesh(rivetGeo, darkMetalMat);
    rivet.position.set(rx, -0.02, 0);
    clipGroup.add(rivet);
  });

  // Swivel stem & collar
  const swivelCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.056, 0.10, 20), steelMat);
  swivelCollar.position.y = -0.13;
  clipGroup.add(swivelCollar);

  // Split ring loop
  const splitRing = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.014, 12, 28), steelMat);
  splitRing.position.y = -0.21;
  clipGroup.add(splitRing);

  // Lobster clasp body + trigger nub hooking straight into card top slot
  const claspBody = new THREE.Mesh(new RoundedBoxGeometry(0.095, 0.17, 0.052, 3, 0.025), steelMat);
  claspBody.position.y = -0.32;
  clipGroup.add(claspBody);

  const claspTrigger = new THREE.Mesh(new RoundedBoxGeometry(0.05, 0.028, 0.026, 2, 0.008), steelMat);
  claspTrigger.position.set(0.062, -0.30, 0);
  claspTrigger.rotation.z = -0.3;
  clipGroup.add(claspTrigger);

  const hookRing = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.015, 12, 24), steelMat);
  hookRing.rotation.y = Math.PI * 0.5;
  hookRing.position.y = -0.405;
  clipGroup.add(hookRing);

  // ---- Card Pivot (hinges realistically right at the lobster hook!) ----
  const cardPivot = new THREE.Group();
  scene.add(cardPivot);

  const cardBodyGroup = new THREE.Group();
  // Shift body down so card top slot sits right at the pivot origin (0, 0, 0)
  const SLOT_OFFSET_Y = CARD_H * 0.5 - 0.125;
  cardBodyGroup.position.y = -SLOT_OFFSET_Y;
  cardPivot.add(cardBodyGroup);

  // Core RoundedBoxGeometry ID Card chassis
  const cardEdgeMat = new THREE.MeshPhysicalMaterial({
    color: '#171c2b',
    metalness: 0.84,
    roughness: 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    iridescence: 0.85,
    iridescenceIOR: 1.45,
    iridescenceThicknessRange: [160, 540],
  });
  const cardCore = new THREE.Mesh(new RoundedBoxGeometry(CARD_W, CARD_H, CARD_D, 5, 0.082), cardEdgeMat);
  cardBodyGroup.add(cardCore);

  // High-DPI Front & Back Holographic Physical Plates
  const frontTex = createFrontCardCanvas(profile, maxAniso);
  const backTex = createBackCardTexture(profile, maxAniso);

  const plateGeo = createRoundedPlateGeo(CARD_W - 0.04, CARD_H - 0.04, 0.066, 10);

  const frontMat = new THREE.MeshPhysicalMaterial({
    map: frontTex,
    emissive: '#ffffff',
    emissiveMap: frontTex,
    emissiveIntensity: 0.18,
    metalness: 0.35,
    roughness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    iridescence: 1.0,
    iridescenceIOR: 1.42,
    iridescenceThicknessRange: [180, 620],
    reflectivity: 0.95,
  });
  const frontPlate = new THREE.Mesh(plateGeo, frontMat);
  frontPlate.position.z = CARD_D * 0.5 + 0.0015;
  cardBodyGroup.add(frontPlate);

  const backMat = new THREE.MeshPhysicalMaterial({
    map: backTex,
    emissive: '#ffffff',
    emissiveMap: backTex,
    emissiveIntensity: 0.16,
    metalness: 0.35,
    roughness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    iridescence: 1.0,
    iridescenceIOR: 1.42,
    iridescenceThicknessRange: [180, 620],
    reflectivity: 0.95,
  });
  const backPlate = new THREE.Mesh(plateGeo, backMat);
  backPlate.rotation.y = Math.PI;
  backPlate.position.z = -CARD_D * 0.5 - 0.0015;
  cardBodyGroup.add(backPlate);

  // Sculpted 3D Metallic Grommet Ring around the top lanyard slot
  const grommetMesh = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.088, CARD_D + 0.014, 3, 0.025), steelMat);
  grommetMesh.position.set(0, SLOT_OFFSET_Y, 0);
  cardBodyGroup.add(grommetMesh);

  const slotCavity = new THREE.Mesh(
    new RoundedBoxGeometry(0.27, 0.046, CARD_D + 0.018, 2, 0.014),
    new THREE.MeshBasicMaterial({ color: '#030408' }),
  );
  slotCavity.position.set(0, SLOT_OFFSET_Y, 0);
  cardBodyGroup.add(slotCavity);

  // Slightly padded invisible hit box for effortless raycast grabbing
  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(CARD_W + 0.28, CARD_H + 0.32, 0.35),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  cardBodyGroup.add(hitMesh);

  // =========================================================================
  // 4. INTERACTIVE DRAG & THROW + FLIP + RESET
  // =========================================================================
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  const dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const dragIntersect = new THREE.Vector3();
  const dragOffset = new THREE.Vector3();
  const dragTarget = new THREE.Vector3();
  const prevDragTarget = new THREE.Vector3();
  const throwVel = new THREE.Vector3();

  let dragging = false;
  let hovering = false;
  let activePointerId = null;
  let hoverPtrX = 0;
  let hoverPtrY = 0;

  // Angular dynamics for natural pendulum swing & 3D spin
  let cardYaw = 0.22; // Flattering initial 3/4 angle so holographic foil & 3D thickness pop immediately
  let cardYawVel = 0;
  let targetBaseYaw = 0.16; // Toggles between 0.16 (front) and Math.PI + 0.16 (back) on Flip
  let cardRollOffset = 0;
  let cardRollVel = 0;
  let cardPitchOffset = 0;
  let cardPitchVel = 0;
  const prevTipVel = new THREE.Vector3();

  function updatePointerNdc(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    pointerNdc.x = ((clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / Math.max(rect.height, 1)) * 2 + 1;
  }

  function testCardHit(clientX, clientY) {
    updatePointerNdc(clientX, clientY);
    raycaster.setFromCamera(pointerNdc, camera);
    return raycaster.intersectObject(hitMesh, false).length > 0;
  }

  canvas.style.touchAction = 'pan-y';

  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (!testCardHit(e.clientX, e.clientY)) return;

    dragging = true;
    activePointerId = e.pointerId;
    canvas.setPointerCapture?.(e.pointerId);
    canvas.style.cursor = 'grabbing';
    canvas.style.touchAction = 'none';

    const tip = nodes[NODE_COUNT - 1];
    dragPlane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 0, 1), tip);
    raycaster.ray.intersectPlane(dragPlane, dragIntersect);
    dragOffset.subVectors(tip, dragIntersect);
    dragTarget.copy(tip);
    prevDragTarget.copy(tip);
    throwVel.set(0, 0, 0);
  });

  canvas.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    hoverPtrX = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
    hoverPtrY = ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1;

    if (dragging && e.pointerId === activePointerId) {
      updatePointerNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);
      if (raycaster.ray.intersectPlane(dragPlane, dragIntersect)) {
        prevDragTarget.copy(dragTarget);
        dragTarget.copy(dragIntersect).add(dragOffset);
        // Keep dragged badge inside comfortable 3D stage envelope
        dragTarget.x = THREE.MathUtils.clamp(dragTarget.x, -2.55, 2.55);
        dragTarget.y = THREE.MathUtils.clamp(dragTarget.y, -0.55, 2.05);
        dragTarget.z = THREE.MathUtils.clamp(
          Math.hypot(dragTarget.x, dragTarget.y - 1.0) * 0.28,
          0,
          0.9,
        );

        const dx = dragTarget.x - prevDragTarget.x;
        const dy = dragTarget.y - prevDragTarget.y;
        throwVel.lerp(new THREE.Vector3(dx * 52, dy * 52, 0), 0.45);
        cardYawVel += dx * 2.4;
      }
      return;
    }

    const hit = testCardHit(e.clientX, e.clientY);
    if (hit !== hovering) {
      hovering = hit;
      canvas.style.cursor = hit ? 'grab' : 'default';
    }
  });

  function releaseDrag(e) {
    if (!dragging || (e && activePointerId !== null && e.pointerId !== activePointerId)) return;
    dragging = false;
    activePointerId = null;
    canvas.style.cursor = hovering ? 'grab' : 'default';
    canvas.style.touchAction = 'pan-y';

    // Impart authentic throw velocity onto the bottom Verlet node
    const clampedThrowX = THREE.MathUtils.clamp(throwVel.x, -9.5, 9.5);
    const clampedThrowY = THREE.MathUtils.clamp(throwVel.y, -7.5, 7.5);
    const tip = nodes[NODE_COUNT - 1];
    oldNodes[NODE_COUNT - 1].set(
      tip.x - clampedThrowX * 0.016,
      tip.y - clampedThrowY * 0.016,
      tip.z - (Math.abs(clampedThrowX) * 0.004),
    );
    cardYawVel = THREE.MathUtils.clamp(cardYawVel + clampedThrowX * 0.45, -10, 10);
  }

  canvas.addEventListener('pointerup', releaseDrag);
  canvas.addEventListener('pointercancel', releaseDrag);
  canvas.addEventListener('pointerleave', () => {
    if (!dragging) {
      hovering = false;
      canvas.style.cursor = 'default';
    }
  });

  function reset() {
    dragging = false;
    targetBaseYaw = 0.16;
    cardYawVel = 3.2;
    cardRollVel = 0;
    cardPitchVel = 0;
    for (let i = 0; i < NODE_COUNT; i++) {
      const f = i / (NODE_COUNT - 1);
      nodes[i].set(Math.sin(f * Math.PI * 0.5) * 0.16, ANCHOR_Y - i * SEG_LEN, 0);
      oldNodes[i].copy(nodes[i]);
    }
    oldNodes[NODE_COUNT - 1].x -= 0.03;
  }

  function flip() {
    targetBaseYaw = targetBaseYaw < Math.PI * 0.5 ? Math.PI + 0.16 : 0.16;
    cardYawVel += 4.2;
  }

  // =========================================================================
  // 5. PHYSICS STEP + RIBBON MESH BUILDER
  // =========================================================================
  const curve = new THREE.CatmullRomCurve3(nodes, false, 'centripetal', 0.5);
  const tmpDelta = new THREE.Vector3();
  const tmpNext = new THREE.Vector3();
  const tmpTipVel = new THREE.Vector3();
  const tmpTipAcc = new THREE.Vector3();
  const tmpTan = new THREE.Vector3();
  const tmpSide = new THREE.Vector3();
  const tmpNorm = new THREE.Vector3();
  const tmpBaseSide = new THREE.Vector3();
  const tmpPt = new THREE.Vector3();
  const ropeDir = new THREE.Vector3();
  const clipQuat = new THREE.Quaternion();
  const downVec = new THREE.Vector3(0, -1, 0);
  const yawQuat = new THREE.Quaternion();
  const yAxis = new THREE.Vector3(0, 1, 0);

  function stepVerlet(dt, now) {
    const substeps = 2;
    const sdt = dt / substeps;
    const sdt2 = sdt * sdt;
    const damping = 0.986;

    for (let s = 0; s < substeps; s++) {
      // Gentle ambient breeze when idle so strap & badge breathe subtly
      const breezeX = !dragging && !reducedMotion ? Math.sin(now * 1.15) * 0.34 + Math.cos(now * 0.62) * 0.18 : 0;
      const breezeZ = !dragging && !reducedMotion ? Math.cos(now * 0.85) * 0.14 : 0;

      for (let i = 1; i < NODE_COUNT; i++) {
        const cur = nodes[i];
        const old = oldNodes[i];
        tmpNext.subVectors(cur, old).multiplyScalar(damping);
        old.copy(cur);
        cur.add(tmpNext);
        cur.x += breezeX * sdt2;
        cur.y += -16.8 * sdt2; // Crisp gravity
        cur.z += breezeZ * sdt2;
      }

      // Distance + Anchor + Drag constraints
      const iterations = 12;
      for (let it = 0; it < iterations; it++) {
        nodes[0].copy(anchorPos);

        if (dragging) {
          nodes[NODE_COUNT - 1].lerp(dragTarget, 0.55);
        }

        for (let i = 0; i < NODE_COUNT - 1; i++) {
          const p1 = nodes[i];
          const p2 = nodes[i + 1];
          tmpDelta.subVectors(p2, p1);
          const dist = tmpDelta.length() || 0.0001;
          const restLen = dragging ? SEG_LEN * 1.08 : SEG_LEN;
          const diff = (dist - restLen) / dist;
          const w1 = invMass[i];
          const w2 = dragging && i + 1 === NODE_COUNT - 1 ? 0.08 : invMass[i + 1];
          const wSum = w1 + w2 || 1;
          const corr1 = (w1 / wSum) * diff;
          const corr2 = (w2 / wSum) * diff;

          p1.addScaledVector(tmpDelta, corr1);
          p2.addScaledVector(tmpDelta, -corr2);
        }
      }
      nodes[0].copy(anchorPos);
    }

    // Compute tip linear acceleration to drive card secondary pendulum lag
    const tip = nodes[NODE_COUNT - 1];
    tmpTipVel.subVectors(tip, oldNodes[NODE_COUNT - 1]).divideScalar(Math.max(sdt, 0.004));
    tmpTipAcc.subVectors(tmpTipVel, prevTipVel);
    prevTipVel.copy(tmpTipVel);

    // Secondary roll & pitch angular spring
    cardRollVel += (-tmpTipAcc.x * 0.08 - cardRollOffset * 26.0 - cardRollVel * 5.2) * dt;
    cardRollOffset = THREE.MathUtils.clamp(cardRollOffset + cardRollVel * dt, -0.68, 0.68);

    cardPitchVel += (tmpTipAcc.z * 0.07 - cardPitchOffset * 24.0 - cardPitchVel * 5.0) * dt;
    cardPitchOffset = THREE.MathUtils.clamp(cardPitchOffset + cardPitchVel * dt, -0.52, 0.52);

    // Yaw spin + soft spring back toward hero 3/4 angle (or flipped back face)
    const hoverTwist = hovering && !dragging ? hoverPtrX * 0.24 : 0;
    const ambientTwist = !dragging && !reducedMotion ? Math.sin(now * 0.8) * 0.08 : 0;
    const desiredYaw = targetBaseYaw + hoverTwist + ambientTwist;
    const yawSpring = dragging ? 4.5 : 8.5;
    const yawDamp = dragging ? 4.2 : 3.2;
    cardYawVel += ((desiredYaw - cardYaw) * yawSpring - cardYawVel * yawDamp) * dt;
    cardYaw += cardYawVel * dt;
  }

  function updateRibbonAndBadge() {
    // 1. Update 4-sided woven ribbon mesh along CatmullRomCurve3
    for (let i = 0; i <= SAMPLES; i++) {
      const t = i / SAMPLES;
      curve.getPoint(t, tmpPt);
      curve.getTangent(t, tmpTan).normalize();

      // Smooth twist from flat top anchor (0 rad) to clip yaw along strap length
      const twist = cardYaw * Math.pow(t, 1.55);
      tmpBaseSide.set(Math.cos(twist), 0, -Math.sin(twist));

      // Orthogonalize side vector against curve tangent (tan × side points toward +Z front)
      tmpSide.copy(tmpBaseSide).addScaledVector(tmpTan, -tmpBaseSide.dot(tmpTan));
      if (tmpSide.lengthSq() < 0.0001) tmpSide.set(1, 0, 0);
      tmpSide.normalize();
      tmpNorm.crossVectors(tmpTan, tmpSide).normalize();

      const sx = tmpSide.x * HALF_W;
      const sy = tmpSide.y * HALF_W;
      const sz = tmpSide.z * HALF_W;
      const nx = tmpNorm.x * HALF_T;
      const ny = tmpNorm.y * HALF_T;
      const nz = tmpNorm.z * HALF_T;

      // 4 corners around ribbon cross-section
      const flx = tmpPt.x - sx + nx, fly = tmpPt.y - sy + ny, flz = tmpPt.z - sz + nz;
      const frx = tmpPt.x + sx + nx, fry = tmpPt.y + sy + ny, frz = tmpPt.z + sz + nz;
      const brx = tmpPt.x + sx - nx, bry = tmpPt.y + sy - ny, brz = tmpPt.z + sz - nz;
      const blx = tmpPt.x - sx - nx, bly = tmpPt.y - sy - ny, blz = tmpPt.z - sz - nz;

      const idx = i * VERTS_PER_RING * 3;
      // Front face (fl, fr)
      ribbonPositions[idx + 0] = flx; ribbonPositions[idx + 1] = fly; ribbonPositions[idx + 2] = flz;
      ribbonPositions[idx + 3] = frx; ribbonPositions[idx + 4] = fry; ribbonPositions[idx + 5] = frz;
      // Right edge (fr, br)
      ribbonPositions[idx + 6] = frx; ribbonPositions[idx + 7] = fry; ribbonPositions[idx + 8] = frz;
      ribbonPositions[idx + 9] = brx; ribbonPositions[idx + 10] = bry; ribbonPositions[idx + 11] = brz;
      // Back face (br, bl)
      ribbonPositions[idx + 12] = brx; ribbonPositions[idx + 13] = bry; ribbonPositions[idx + 14] = brz;
      ribbonPositions[idx + 15] = blx; ribbonPositions[idx + 16] = bly; ribbonPositions[idx + 17] = blz;
      // Left edge (bl, fl)
      ribbonPositions[idx + 18] = blx; ribbonPositions[idx + 19] = bly; ribbonPositions[idx + 20] = blz;
      ribbonPositions[idx + 21] = flx; ribbonPositions[idx + 22] = fly; ribbonPositions[idx + 23] = flz;
    }
    ribbonGeo.attributes.position.needsUpdate = true;
    ribbonGeo.computeVertexNormals();

    // 2. Position metallic swivel clasp at bottom rope node, aligned to rope tangent
    const tip = nodes[NODE_COUNT - 1];
    const prev = nodes[NODE_COUNT - 2];
    ropeDir.subVectors(tip, prev).normalize();

    clipGroup.position.copy(tip);
    clipQuat.setFromUnitVectors(downVec, ropeDir);
    yawQuat.setFromAxisAngle(yAxis, cardYaw);
    clipGroup.quaternion.copy(clipQuat).multiply(yawQuat);

    // 3. Position ID Card Pivot right at the bottom of the lobster clasp hook
    cardPivot.position.copy(tip).addScaledVector(ropeDir, 0.41);

    const ropeRoll = Math.atan2(ropeDir.x, -ropeDir.y);
    const ropePitch = Math.atan2(ropeDir.z, -ropeDir.y);
    cardPivot.rotation.order = 'YXZ';
    cardPivot.rotation.y = cardYaw;
    cardPivot.rotation.z = ropeRoll * 0.85 + cardRollOffset;
    cardPivot.rotation.x = -ropePitch * 0.75 + cardPitchOffset + (hovering && !dragging ? -hoverPtrY * 0.1 : 0);
  }

  // ---- Responsive Resize & Offscreen Auto-Pause ----
  function resize() {
    const rect = canvas.parentElement?.getBoundingClientRect();
    const w = Math.max(Math.floor(rect?.width || 560), 280);
    const h = Math.max(Math.floor(rect?.height || 460), 300);
    renderer.setPixelRatio(getDpr());
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < 440 ? 40 : 34;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  let visible = true;
  const io = new IntersectionObserver(
    (entries) => {
      visible = entries[0]?.isIntersecting ?? true;
    },
    { threshold: 0.02 },
  );
  io.observe(canvas);

  // Initial pose sync before first frame
  updateRibbonAndBadge();

  let last = performance.now() / 1000;
  let frames = 0;

  function tick() {
    requestAnimationFrame(tick);
    if (document.hidden || !visible) return;

    const now = performance.now() / 1000;
    const dt = Math.min(Math.max(now - last, 0.004), 0.033);
    last = now;

    stepVerlet(dt, now);
    updateRibbonAndBadge();

    // Dynamic holographic specular spotlight sweep
    holoSpot.position.x = 1.45 * Math.cos(now * 0.75) - cardYaw * 1.4;
    holoSpot.position.y = 0.8 + 0.65 * Math.sin(now * 0.9);

    if (!reducedMotion) {
      bgRingA.rotation.z = 0.12 + Math.sin(now * 0.45) * 0.08;
      bgRingB.rotation.z = -now * 0.08;
      dust.rotation.y = now * 0.03;
    }

    renderer.render(scene, camera);

    if (++frames === 2) {
      window.__ready = true;
    }
  }
  requestAnimationFrame(tick);

  return { reset, flip, resize, renderer, scene, camera };
}
