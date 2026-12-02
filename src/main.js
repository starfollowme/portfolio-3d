import './style.css';
import { createMiniWorld, ISLAND_HALF, ZONE_WARPS } from './three/miniWorld.js';
import {
  ALL_REPOS,
  FEATURED_PROJECTS,
  MEME_GALLERY,
  PROFILE,
  SKILL_GROUPS,
  TIMELINE,
} from './data/portfolio.js';
import {
  adminSignIn,
  adminSignOut,
  deleteAdminFeedback,
  fetchAdminFeedback,
  getAdminSession,
  isSupabaseConfigured,
  submitFeedback,
} from './lib/supabase.js';

const params = new URLSearchParams(location.search);
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const REPO_MAP = new Map(ALL_REPOS.map((r) => [r.name, r]));

let lang = params.get('lang') === 'en' ? 'en' : 'id';
let currentCat = 'all';
let currentPad = null;
let activeZoneKey = 'spawn';
let sfxEnabled = true;
let goalsCount = 0;
let goalTimer = 0;

// =========================================================================
// 0. LIGHTWEIGHT PROCEDURAL WEB AUDIO SYNTHESIZER (ZERO EXTERNAL MP3s)
// =========================================================================
let audioCtx = null;
function ensureAudio() {
  if (!sfxEnabled) return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq, endFreq, dur, type = 'sine', gainPeak = 0.08, delay = 0) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (endFreq !== freq) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(endFreq, 20), t0 + dur);
  }
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.linearRampToValueAtTime(gainPeak, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function playSfx(kind) {
  if (!sfxEnabled) return;
  if (kind === 'horn') {
    playTone(440, 445, 0.11, 'triangle', 0.11, 0);
    playTone(554, 560, 0.14, 'triangle', 0.11, 0.12);
  } else if (kind === 'brick') {
    playTone(210 + Math.random() * 90, 85, 0.09, 'triangle', 0.08, 0);
  } else if (kind === 'kick') {
    playTone(150, 55, 0.14, 'sine', 0.12, 0);
  } else if (kind === 'goal') {
    playTone(523.25, 523.25, 0.14, 'triangle', 0.1, 0);
    playTone(659.25, 659.25, 0.14, 'triangle', 0.1, 0.11);
    playTone(783.99, 783.99, 0.28, 'triangle', 0.12, 0.22);
  } else if (kind === 'jump' || kind === 'boost') {
    playTone(180, 480, 0.2, 'sine', 0.06, 0);
  } else if (kind === 'warp') {
    playTone(300, 660, 0.22, 'sine', 0.065, 0);
  } else if (kind === 'padEnter' || kind === 'clickDrive') {
    playTone(620, 740, 0.08, 'sine', 0.045, 0);
  } else if (kind === 'open') {
    playTone(520, 780, 0.11, 'triangle', 0.06, 0);
  } else if (kind === 'reset') {
    playTone(480, 260, 0.16, 'sine', 0.06, 0);
  }
}

const UI_TEXT = {
  id: {
    warpProjects: 'Proyek',
    warpMemes: 'Meme +62',
    warpSkills: 'Skills',
    warpAbout: 'Tentang',
    warpArchive: '22 Repo',
    warpContact: 'Kontak',
    quickModeBtn: 'Mode Cepat',
    feedbackNavBtn: 'Feedback',
    currentZoneLabel: 'ZONA AKTIF',
    keyTurbo: 'Turbo',
    keyHorn: 'Klakson',
    keyDrift: 'Drift',
    keyReset: 'Reset',
    steerEasy: 'Setir: Mudah',
    steerClassic: 'Setir: Klasik',
    joyLabel: 'GESER 360°',
    hudTip: 'WASD/Panah ikut arah layar · 1–6 warp cepat · Klik tanah auto-jalan!',
    btnHornShort: 'BEEP!',
    btnResetShort: 'RESET',
    drawerBadge: 'MODE CEPAT HRD · RINGKASAN LENGKAP',
    backToDrive: 'Kembali Mengemudi',
    ctaDriveWorld: 'Jelajahi Pulau 3D →',
    navProjects: 'Proyek (6)',
    navSkills: 'Keahlian',
    navJourney: 'Perjalanan',
    navArchive: '22 Repo',
    navMemes: 'Meme +62',
    navContact: 'Kontak & Feedback',
    sec01Eyebrow: '01 / STUDI KASUS PILIHAN',
    sec01Title: 'Proyek Unggulan Web & Mobile',
    sec01Sub:
      'Enam karya representatif dari 22 repositori publik — mencakup sistem absensi lintas platform, marketplace, web interaktif, dan aplikasi mobile.',
    sec02Eyebrow: '02 / KEAHLIAN & TENTANG SAYA',
    sec02Title: 'Teknologi & Pendekatan Engineering',
    sec02Sub:
      'Terbiasa mengerjakan alur aplikasi dari hulu ke hilir: perancangan tabel relasional, REST API, hingga UI responsif di browser maupun perangkat mobile.',
    sec03Eyebrow: '03 / REKAM JEJAK',
    sec03Title: 'Pendidikan & Perjalanan Teknis',
    sec03Sub:
      'Perkembangan kronologis dari fondasi web di SMK Coding hingga pengembangan sistem full-stack dan mobile lintas platform.',
    sec04Eyebrow: '04 / KATALOG LENGKAP',
    sec04Title: 'Arsip 22 Repositori GitHub',
    sec04Sub:
      'Klik baris mana saja untuk membuka detail fitur & arsitektur, atau langsung kunjungi source code di GitHub.',
    thDate: 'Periode',
    thRepo: 'Repositori',
    thDesc: 'Deskripsi',
    thStack: 'Stack',
    thAction: 'Aksi',
    sec05Eyebrow: '05 / KONTAK & KOLABORASI',
    contactHeading: 'Mari Bangun Produk Berikutnya Bersama.',
    contactLead:
      'Tertarik merekrut untuk posisi Full-Stack / Frontend / Mobile Developer, magang industri, atau diskusi proyek? Hubungi saya langsung lewat kanal berikut:',
    copyBtn: 'Salin',
    copiedBtn: 'Tersalin ✓',
    locLabel: 'DOMISILI',
    feedbackTitle: 'Kirim Masukan atau Pesan Privat',
    fbPrivateNote: 'Pesan kamu bersifat privat dan hanya bisa dibaca oleh Muhammad Irham Bachtiar.',
    fbName: 'Nama',
    fbRole: 'Peran / Instansi (Opsional)',
    fbRating: 'Rating Portofolio',
    fbMessage: 'Pesan / Masukan',
    fbSubmit: 'Kirim Pesan Privat',
    searchPlaceholder: 'Cari nama repo atau stack...',
    btnDetails: 'Detail Arsitektur',
    btnWarp3d: 'Ke Billboard 3D →',
    btnGithub: 'GitHub ↗',
    docFeatures: 'Fitur Utama',
    docArch: 'Arsitektur & Stack',
    openGithub: 'Buka Repositori GitHub ↗',
    filterAll: 'Semua (22)',
    promptHint: 'Tekan ENTER atau Klik untuk Buka',
    secMemeEyebrow: 'EASTER EGG · POJOK SANTAI DEVELOPER',
    secMemeTitle: 'Museum Meme +62 (Koleksi HD)',
    secMemeSub:
      'Sudut hiburan di Barat-Laut pulau 3D — klik lukisan berbingkai emas di pulau atau pilih di bawah untuk melihat versi HD penuh.',
    btnMemeViewHd: 'Lihat HD',
    btnMemeWarp3d: 'Ke Bingkai 3D →',
  },
  en: {
    warpProjects: 'Projects',
    warpMemes: 'Meme +62',
    warpSkills: 'Skills',
    warpAbout: 'About',
    warpArchive: '22 Repos',
    warpContact: 'Contact',
    quickModeBtn: 'Quick View',
    feedbackNavBtn: 'Feedback',
    currentZoneLabel: 'ACTIVE ZONE',
    keyTurbo: 'Turbo',
    keyHorn: 'Horn',
    keyDrift: 'Drift',
    keyReset: 'Reset',
    steerEasy: 'Steer: Easy',
    steerClassic: 'Steer: Classic',
    joyLabel: 'DRAG 360°',
    hudTip: 'WASD/Arrows follow screen direction · 1–6 quick warp · Click ground to auto-drive!',
    btnHornShort: 'BEEP!',
    btnResetShort: 'RESET',
    drawerBadge: 'RECRUITER QUICK VIEW · FULL DIRECTORY',
    backToDrive: 'Back to Driving',
    ctaDriveWorld: 'Explore 3D Island →',
    navProjects: 'Projects (6)',
    navSkills: 'Skills',
    navJourney: 'Journey',
    navArchive: '22 Repos',
    navMemes: 'Meme +62',
    navContact: 'Contact & Feedback',
    sec01Eyebrow: '01 / SELECTED CASE STUDIES',
    sec01Title: 'Featured Web & Mobile Builds',
    sec01Sub:
      'Six flagship works selected from 22 public repositories — spanning cross-platform attendance, e-commerce marketplaces, interactive web utilities, and mobile apps.',
    sec02Eyebrow: '02 / SKILLS & ABOUT ME',
    sec02Title: 'Tech Stack & Engineering Approach',
    sec02Sub:
      'Experienced across the full application lifecycle: relational schema design, Laravel REST APIs, modern React/Next.js web UIs, and Flutter/Kotlin mobile clients.',
    sec03Eyebrow: '03 / TRACK RECORD',
    sec03Title: 'Education & Engineering Milestones',
    sec03Sub:
      'Chronological progression from foundational web builds in SMK Coding to cross-platform full-stack and mobile engineering.',
    sec04Eyebrow: '04 / COMPLETE DIRECTORY',
    sec04Title: 'All 22 GitHub Repositories',
    sec04Sub: 'Click any row to inspect features & architecture, or jump directly to the source repository on GitHub.',
    thDate: 'Date',
    thRepo: 'Repository',
    thDesc: 'Description',
    thStack: 'Stack',
    thAction: 'Action',
    sec05Eyebrow: '05 / CONTACT & HIRE',
    contactHeading: 'Let’s Build Your Next Product Together.',
    contactLead:
      'Looking for a Full-Stack, Frontend, or Mobile Developer for an internship, full-time role, or freelance build? Reach out directly below:',
    copyBtn: 'Copy',
    copiedBtn: 'Copied ✓',
    locLabel: 'LOCATION',
    feedbackTitle: 'Send Private Feedback or Inquiry',
    fbPrivateNote: 'Your message is strictly private and delivered directly to Muhammad Irham Bachtiar.',
    fbName: 'Name',
    fbRole: 'Role / Company (Optional)',
    fbRating: 'Portfolio Rating',
    fbMessage: 'Message / Feedback',
    fbSubmit: 'Send Private Message',
    searchPlaceholder: 'Search repository or stack...',
    btnDetails: 'Architecture Docs',
    btnWarp3d: 'Warp to 3D →',
    btnGithub: 'GitHub ↗',
    docFeatures: 'Key Features',
    docArch: 'Architecture & Stack',
    openGithub: 'Open GitHub Repository ↗',
    filterAll: 'All (22)',
    promptHint: 'Press ENTER or Click to Open',
    secMemeEyebrow: 'EASTER EGG · DEVELOPER LOUNGE',
    secMemeTitle: '+62 Meme Museum (HD Collection)',
    secMemeSub:
      'Open-air gold-framed meme pavilion on the North-West shore — click any 3D painting in the world or inspect the full HD collection below.',
    btnMemeViewHd: 'Open HD',
    btnMemeWarp3d: 'Warp to 3D Frame →',
  },
};

const SKILL_ICONS = {
  layout:
    '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>',
  server:
    '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="7" rx="2"/><rect x="2" y="14" width="20" height="7" rx="2"/><circle cx="6" cy="6.5" r="1"/><circle cx="6" cy="17.5" r="1"/></svg>',
  smartphone:
    '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="2" width="14" height="20" rx="2"/><path d="M12 18h.01"/></svg>',
  git: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="6" cy="6" r="3"/><circle cx="18" cy="18" r="3"/><circle cx="18" cy="6" r="3"/><path d="M6 9v12M18 9a9 9 0 0 1-9 9"/></svg>',
};

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// =========================================================================
// 1. OVERLAY STATE & PAUSE COORDINATION
// =========================================================================
const quickDrawer = document.getElementById('quick-drawer');
const drawerScroll = document.getElementById('drawer-scroll');
const projectModal = document.getElementById('project-modal');
const memeModal = document.getElementById('meme-modal');
const adminModal = document.getElementById('admin-modal');
const promptBtn = document.getElementById('proximity-prompt');
const promptTitle = document.getElementById('prompt-title');
const promptSub = document.getElementById('prompt-sub');
const hudSpeed = document.getElementById('hud-speed');
const hudZone = document.getElementById('hud-zone');
const hudTurboFill = document.getElementById('hud-turbo-fill');
const mmCar = document.getElementById('mm-car');
const tooltipEl = document.getElementById('world-tooltip');
const goalToast = document.getElementById('goal-toast');
const goalScoreText = document.getElementById('goal-score-text');
const warpButtons = [...document.querySelectorAll('#hud-warps [data-warp]')];

const ZONE_TO_DRAWER = {
  projects: 'qv-projects',
  memes: 'qv-memes',
  skills: 'qv-skills',
  about: 'qv-skills',
  archive: 'qv-archive',
  contact: 'qv-contact',
};

let world = null;
let currentMemeIndex = 1; // Defaults to restored HD Photo 3 ('bergizi-hd')

function isAnyOverlayOpen() {
  return !quickDrawer.hidden || !projectModal.hidden || !memeModal.hidden || !adminModal.hidden;
}

function syncWorldPause() {
  if (world) world.setPaused(isAnyOverlayOpen());
  if (isAnyOverlayOpen()) tooltipEl.hidden = true;
}

function renderPrompt() {
  if (!currentPad || isAnyOverlayOpen()) {
    promptBtn.hidden = true;
    return;
  }
  promptBtn.style.setProperty('--prompt-accent', currentPad.color || '#38bdf8');
  promptTitle.textContent = currentPad.label?.[lang] || currentPad.payload;
  promptSub.textContent = `${UI_TEXT[lang].promptHint} · ${currentPad.sublabel?.[lang] || ''}`;
  promptBtn.hidden = false;
}

function handleTriggerPad(pad) {
  if (!pad) return;
  if (pad.type === 'project') {
    openProjectModal(pad.payload);
  } else if (pad.type === 'meme') {
    openMemeModal(pad.payload);
  } else if (pad.type === 'drawer') {
    openQuickDrawer(ZONE_TO_DRAWER[pad.payload] || 'qv-projects');
  }
}

// =========================================================================
// 2. MOUNT DRIVABLE 3D MINI-WORLD ENGINE
// =========================================================================
const worldCanvas = document.getElementById('world-gl');
world = createMiniWorld(worldCanvas, {
  featuredProjects: FEATURED_PROJECTS,
  memeGallery: MEME_GALLERY,
  reducedMotion: REDUCED,
  onTelemetry({ kmh, boosting, zone, x, z }) {
    hudSpeed.textContent = String(kmh);
    const pct = Math.min(100, Math.round((kmh / (boosting ? 118 : 82)) * 100));
    hudTurboFill.style.width = `${pct}%`;
    activeZoneKey = zone;
    const zInfo = ZONE_WARPS[zone] || ZONE_WARPS.spawn;
    hudZone.textContent = zInfo.label[lang];

    warpButtons.forEach((b) => {
      b.classList.toggle('is-active', b.dataset.warp === zone);
    });

    // Update live car dot on Mini-Map Radar
    if (mmCar) {
      const mx = 50 + (x / ISLAND_HALF) * 42;
      const mz = 50 + (z / ISLAND_HALF) * 42;
      mmCar.style.left = `${ Math.max(8, Math.min(92, mx)) }%`;
      mmCar.style.top = `${ Math.max(8, Math.min(92, mz)) }%`;
    }
  },
  onPadChange(pad) {
    currentPad = pad;
    renderPrompt();
  },
  onTriggerPad: handleTriggerPad,
  onHoverChange(title, clientX, clientY) {
    if (!title || isAnyOverlayOpen()) {
      tooltipEl.hidden = true;
      return;
    }
    tooltipEl.textContent = title;
    tooltipEl.style.left = `${clientX}px`;
    tooltipEl.style.top = `${clientY}px`;
    tooltipEl.hidden = false;
  },
  onSoundEvent: playSfx,
  onGoalScored() {
    goalsCount++;
    goalScoreText.textContent =
      lang === 'id' ? `Tendangan mantap! Skor: ${goalsCount}` : `Great shot! Score: ${goalsCount}`;
    goalToast.hidden = false;
    clearTimeout(goalTimer);
    goalTimer = setTimeout(() => {
      goalToast.hidden = true;
    }, 3200);
  },
});

promptBtn.addEventListener('click', () => handleTriggerPad(currentPad));

// =========================================================================
// 3. KEYBOARD, CLICKABLE KEYCAPS & ON-SCREEN TOUCH PAD CONTROLS
// =========================================================================
const KEY_BINDINGS = {
  KeyW: 'forward',
  ArrowUp: 'forward',
  KeyS: 'backward',
  ArrowDown: 'backward',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  ShiftLeft: 'boost',
  ShiftRight: 'boost',
  Space: 'brake',
};

function setKeyVisual(ctrl, isDown) {
  document.querySelectorAll(`.keycap[data-key="${ctrl}"]`).forEach((el) => {
    el.classList.toggle('is-down', isDown);
  });
  document.querySelectorAll(`.pad-btn[data-ctrl="${ctrl}"]`).forEach((el) => {
    el.classList.toggle('is-down', isDown);
  });
}

function flashActionKey(actionName) {
  const el = document.querySelector(`.keycap[data-action="${actionName}"]`);
  if (!el) return;
  el.classList.add('is-down');
  setTimeout(() => el.classList.remove('is-down'), 180);
}

function isTypingTarget(el) {
  if (!el) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
}

addEventListener('keydown', (e) => {
  if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'a') {
    e.preventDefault();
    adminModal.hidden ? openAdminModal() : closeAdminModal();
    return;
  }

  if (e.key === 'Escape') {
    if (!adminModal.hidden) closeAdminModal();
    else if (!memeModal.hidden) closeMemeModal();
    else if (!projectModal.hidden) closeProjectModal();
    else if (!quickDrawer.hidden) closeQuickDrawer();
    return;
  }

  if (!memeModal.hidden) {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepMeme(-1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepMeme(1);
    }
    return;
  }

  if (isAnyOverlayOpen() || isTypingTarget(document.activeElement)) return;

  if (e.key === 'Enter' && currentPad) {
    e.preventDefault();
    handleTriggerPad(currentPad);
    return;
  }

  if (e.code === 'KeyR') {
    e.preventDefault();
    flashActionKey('reset');
    world.resetWorld(true);
    return;
  }

  if (e.code === 'KeyH') {
    e.preventDefault();
    flashActionKey('horn');
    world.honkHorn();
    return;
  }

  if (e.code === 'KeyC') {
    e.preventDefault();
    flashActionKey('cam');
    world.resetCamera();
    return;
  }

  // Instant 1-6 Number Key Zone Warps for effortless laptop navigation!
  const digitZones = {
    Digit1: 'projects',
    Digit2: 'memes',
    Digit3: 'skills',
    Digit4: 'about',
    Digit5: 'archive',
    Digit6: 'contact',
  };
  if (digitZones[e.code]) {
    e.preventDefault();
    ensureAudio();
    world.warpToZone(digitZones[e.code]);
    return;
  }

  const ctrl = KEY_BINDINGS[e.code];
  if (ctrl) {
    e.preventDefault();
    ensureAudio();
    world.setControl(ctrl, true);
    setKeyVisual(ctrl, true);
  }
});

addEventListener('keyup', (e) => {
  const ctrl = KEY_BINDINGS[e.code];
  if (ctrl) {
    world.setControl(ctrl, false);
    setKeyVisual(ctrl, false);
  }
});

addEventListener('blur', () => {
  world.clearControls();
  ['forward', 'backward', 'left', 'right', 'boost', 'brake'].forEach((k) => setKeyVisual(k, false));
});

// Wire 360° Analog Virtual Joystick (Super smooth 1-thumb mobile & mouse-drag steering!)
const joystickEl = document.getElementById('drive-joystick');
const joystickKnob = document.getElementById('joystick-knob');
if (joystickEl && joystickKnob) {
  let joyPointerId = null;

  const updateJoystick = (clientX, clientY) => {
    const rect = joystickEl.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const maxR = rect.width * 0.34;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    joystickKnob.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    world.setJoystick(dx / maxR, dy / maxR);
  };

  const resetJoystick = () => {
    joyPointerId = null;
    joystickEl.classList.remove('is-active');
    joystickKnob.style.transform = 'translate3d(0, 0, 0)';
    world.setJoystick(0, 0);
  };

  joystickEl.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (isAnyOverlayOpen()) return;
    ensureAudio();
    joyPointerId = e.pointerId;
    joystickEl.setPointerCapture(e.pointerId);
    joystickEl.classList.add('is-active');
    updateJoystick(e.clientX, e.clientY);
  });

  joystickEl.addEventListener('pointermove', (e) => {
    if (e.pointerId !== joyPointerId) return;
    e.preventDefault();
    e.stopPropagation();
    updateJoystick(e.clientX, e.clientY);
  });

  joystickEl.addEventListener('pointerup', (e) => {
    if (e.pointerId === joyPointerId) resetJoystick();
  });
  joystickEl.addEventListener('pointercancel', (e) => {
    if (e.pointerId === joyPointerId) resetJoystick();
  });
  addEventListener('blur', resetJoystick);
}

// Easy vs Classic Laptop Steering Mode Toggle (Easy camera-relative is DEFAULT!)
const steerModeBtn = document.getElementById('btn-steer-mode');
function syncSteerModeLabel() {
  if (!steerModeBtn) return;
  const span = steerModeBtn.querySelector('span');
  const isEasy = world.getDriveMode() === 'easy';
  if (span) {
    span.dataset.i18n = isEasy ? 'steerEasy' : 'steerClassic';
    span.textContent = UI_TEXT[lang][isEasy ? 'steerEasy' : 'steerClassic'];
  }
}
if (steerModeBtn) {
  steerModeBtn.addEventListener('click', () => {
    ensureAudio();
    const next = world.getDriveMode() === 'easy' ? 'classic' : 'easy';
    world.setDriveMode(next);
    syncSteerModeLabel();
    playSfx('padEnter');
  });
}

// Wire BOTH Right Action Buttons (.pad-btn[data-ctrl]) AND Left Clickable Keycaps (.keycap[data-key])!
function bindHoldControl(el, ctrl) {
  const press = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (isAnyOverlayOpen()) return;
    ensureAudio();
    world.setControl(ctrl, true);
    setKeyVisual(ctrl, true);
  };
  const release = () => {
    world.setControl(ctrl, false);
    setKeyVisual(ctrl, false);
  };
  el.addEventListener('pointerdown', press);
  el.addEventListener('pointerup', release);
  el.addEventListener('pointercancel', release);
  el.addEventListener('pointerleave', release);
}

document.querySelectorAll('.pad-btn[data-ctrl]').forEach((btn) => bindHoldControl(btn, btn.dataset.ctrl));
document.querySelectorAll('.keycap[data-key]').forEach((btn) => bindHoldControl(btn, btn.dataset.key));

// Wire instant action keycaps (H = Horn, C = Cam Reset, R = World Reset)
document.querySelectorAll('.keycap[data-action]').forEach((btn) => {
  btn.addEventListener('click', () => {
    ensureAudio();
    const act = btn.dataset.action;
    flashActionKey(act);
    if (act === 'horn') world.honkHorn();
    else if (act === 'cam') world.resetCamera();
    else if (act === 'reset') world.resetWorld(true);
  });
});

document.getElementById('btn-hud-horn').addEventListener('click', () => {
  ensureAudio();
  world.honkHorn();
});

document.getElementById('btn-hud-reset').addEventListener('click', () => {
  ensureAudio();
  world.resetWorld(true);
});

// SFX Toggle Button
const btnSfx = document.getElementById('btn-sfx');
const icoSfxOn = document.getElementById('ico-sfx-on');
const icoSfxOff = document.getElementById('ico-sfx-off');
btnSfx.addEventListener('click', () => {
  sfxEnabled = !sfxEnabled;
  btnSfx.setAttribute('aria-pressed', String(sfxEnabled));
  icoSfxOn.hidden = !sfxEnabled;
  icoSfxOff.hidden = sfxEnabled;
  if (sfxEnabled) playSfx('padEnter');
});

// Top Bar Brand Home, Feedback Direct Button & Smart Zone Warp Pills
document.getElementById('btn-brand-home').addEventListener('click', () => {
  closeQuickDrawer();
  world.warpToZone('spawn');
});

document.getElementById('btn-top-feedback').addEventListener('click', () => {
  openQuickDrawer('qv-contact');
  setTimeout(() => {
    document.getElementById('fb-name')?.focus();
  }, 320);
});

warpButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    ensureAudio();
    const z = btn.dataset.warp;
    const targetSec = ZONE_TO_DRAWER[z] || 'qv-projects';
    if (!quickDrawer.hidden) {
      jumpDrawerSection(targetSec);
    } else if (activeZoneKey === z) {
      // Already parked in this zone — second click immediately opens its full view!
      if (z === 'memes') {
        openMemeModal('bergizi-hd');
      } else {
        openQuickDrawer(targetSec);
      }
    } else {
      world.warpToZone(z);
    }
  });
});

// =========================================================================
// 4. QUICK VIEW (MODE CEPAT HRD) DRAWER
// =========================================================================
function jumpDrawerSection(sectionId) {
  const target = document.getElementById(sectionId);
  if (target) {
    target.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' });
  }
  document.querySelectorAll('#drawer-tabs button').forEach((b) => {
    b.setAttribute('aria-selected', String(b.dataset.jump === sectionId));
  });
}

function openQuickDrawer(sectionId = null) {
  quickDrawer.hidden = false;
  syncWorldPause();
  renderPrompt();
  if (sectionId) {
    requestAnimationFrame(() => jumpDrawerSection(sectionId));
  } else {
    drawerScroll.scrollTop = 0;
  }
}

function closeQuickDrawer() {
  quickDrawer.hidden = true;
  syncWorldPause();
  renderPrompt();
}

document.getElementById('btn-quick-mode').addEventListener('click', () => openQuickDrawer());
document.getElementById('btn-close-drawer').addEventListener('click', closeQuickDrawer);
document.getElementById('drawer-backdrop').addEventListener('click', closeQuickDrawer);
document.getElementById('btn-qv-drive').addEventListener('click', closeQuickDrawer);

document.querySelectorAll('#drawer-tabs button').forEach((btn) => {
  btn.addEventListener('click', () => jumpDrawerSection(btn.dataset.jump));
});

// =========================================================================
// 5. RENDER QUICK VIEW CONTENT (ID / EN SYNCED)
// =========================================================================
function renderPage() {
  const t = UI_TEXT[lang];
  document.documentElement.lang = lang;

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n;
    if (t[key]) el.textContent = t[key];
  });

  document.getElementById('hero-status').textContent = PROFILE.status[lang];
  document.getElementById('hero-role').textContent = PROFILE.role[lang];
  document.getElementById('hero-lead').innerHTML =
    lang === 'id'
      ? 'Merancang sistem aplikasi utuh dari skema database &amp; REST API <strong>Laravel</strong> hingga web modern <strong>Next.js / TypeScript</strong> dan aplikasi mobile <strong>Flutter &amp; Kotlin</strong>.'
      : 'Engineering end-to-end software from relational schemas &amp; <strong>Laravel</strong> REST APIs to modern <strong>Next.js / TypeScript</strong> web UIs and <strong>Flutter &amp; Kotlin</strong> mobile apps.';

  document.getElementById('hero-stats').innerHTML = PROFILE.stats
    .map(
      (s) => `
      <div class="kpi-box">
        <strong>${s.value}</strong>
        <span>${s.label[lang]}</span>
      </div>`,
    )
    .join('');

  document.getElementById('about-text').textContent = PROFILE.about[lang];

  // Featured Case Studies (6 real projects — each warps to its OWN 3D billboard!)
  const featuredEl = document.getElementById('featured-grid');
  featuredEl.innerHTML = FEATURED_PROJECTS.map(
    (item) => `
      <article class="case-card">
        <div class="case-media">
          <img class="case-main-img" src="${item.image}" alt="${escapeHtml(item.title[lang])}" loading="lazy" />
          ${
            item.mobileOverlay
              ? `<img class="case-mobile-pip" src="${item.mobileOverlay}" alt="Mobile UI preview" loading="lazy" />`
              : ''
          }
        </div>
        <div class="case-body">
          <div class="case-badge-row">
            <span class="chip chip-blue">${item.badge[lang]}</span>
            <span class="muted-mono">${item.repoName}</span>
          </div>
          <h4>${item.title[lang]}</h4>
          <p class="case-summary">${item.summary[lang]}</p>
          <ul class="case-highlights">
            ${item.highlights[lang].map((h) => `<li>${h}</li>`).join('')}
          </ul>
          <div class="case-stack">
            ${item.stack.map((st) => `<span class="chip">${st}</span>`).join('')}
          </div>
          <div class="case-actions">
            <button class="btn-primary btn-sm" type="button" data-open-doc="${item.repoName}">${t.btnDetails}</button>
            <button class="btn-outline btn-sm" type="button" data-visit-repo="${item.repoName}">${t.btnWarp3d}</button>
            <a class="btn-outline btn-sm" href="${item.url}" target="_blank" rel="noopener noreferrer">${t.btnGithub}</a>
          </div>
        </div>
      </article>`,
  ).join('');

  featuredEl.querySelectorAll('[data-open-doc]').forEach((b) => {
    b.addEventListener('click', () => openProjectModal(b.dataset.openDoc));
  });
  featuredEl.querySelectorAll('[data-visit-repo]').forEach((b) => {
    b.addEventListener('click', () => {
      closeQuickDrawer();
      world.warpToProject(b.dataset.visitRepo);
    });
  });

  // 4 Skill Domain Cards
  document.getElementById('skills-bento-items').innerHTML = SKILL_GROUPS.map(
    (sg) => `
      <article class="paper-card skill-card">
        <div class="skill-card-head">
          <span class="skill-icon" aria-hidden="true">${SKILL_ICONS[sg.icon] || ''}</span>
          <h4>${sg.title[lang]}</h4>
        </div>
        <p>${sg.desc[lang]}</p>
        <div class="skill-tags">
          ${sg.items.map((it) => `<span class="chip">${it}</span>`).join('')}
        </div>
      </article>`,
  ).join('');

  // Education & Timeline
  document.getElementById('timeline-list').innerHTML = TIMELINE.map(
    (tm) => `
      <article class="timeline-card">
        <div class="timeline-meta">
          <span class="timeline-period">${tm.period}</span>
          <span class="timeline-org">${tm.org}</span>
        </div>
        <h4>${tm.role[lang]}</h4>
        <p>${tm.desc[lang]}</p>
        <div class="skill-tags">
          ${tm.tags.map((tg) => `<span class="chip">${tg}</span>`).join('')}
        </div>
      </article>`,
  ).join('');

  const allFilterBtn = document.querySelector('#archive-filters [data-cat="all"]');
  if (allFilterBtn) allFilterBtn.textContent = t.filterAll;
  document.getElementById('archive-search').placeholder = t.searchPlaceholder;

  renderArchiveTable();
  renderMemeGallery();
  if (!memeModal.hidden) renderActiveMemeSlide();
  renderPrompt();
}

function renderMemeGallery() {
  const t = UI_TEXT[lang];
  const grid = document.getElementById('meme-qv-grid');
  if (!grid) return;
  grid.innerHTML = MEME_GALLERY.map(
    (m) => `
      <article class="meme-qv-card">
        <div class="meme-qv-media" data-open-meme="${m.id}" title="${escapeHtml(m.title[lang])}">
          <img src="${m.image}" alt="${escapeHtml(m.title[lang])}" loading="lazy" />
        </div>
        <div class="meme-qv-body">
          <span class="chip chip-warm" style="align-self:flex-start">${escapeHtml(m.tag)}</span>
          <h4>${escapeHtml(m.title[lang])}</h4>
          <p>${escapeHtml(m.caption[lang])}</p>
          <div class="meme-qv-actions">
            <button class="btn-primary btn-sm" type="button" data-open-meme="${m.id}">${t.btnMemeViewHd}</button>
            <button class="btn-outline btn-sm" type="button" data-warp-meme="${m.id}">${t.btnMemeWarp3d}</button>
          </div>
        </div>
      </article>`,
  ).join('');

  grid.querySelectorAll('[data-open-meme]').forEach((el) => {
    el.addEventListener('click', () => openMemeModal(el.dataset.openMeme));
  });
  grid.querySelectorAll('[data-warp-meme]').forEach((el) => {
    el.addEventListener('click', () => {
      closeQuickDrawer();
      world.warpToMeme(el.dataset.warpMeme);
    });
  });
}

function renderArchiveTable() {
  const t = UI_TEXT[lang];
  const q = document.getElementById('archive-search').value.trim().toLowerCase();

  const rows = ALL_REPOS.filter((r) => {
    const catOk = currentCat === 'all' || r.category === currentCat;
    if (!catOk) return false;
    if (!q) return true;
    const hay = `${r.name} ${r.language} ${r.stack.join(' ')} ${r.desc[lang]}`.toLowerCase();
    return hay.includes(q);
  });

  const tbody = document.getElementById('archive-tbody');
  tbody.innerHTML = rows
    .map(
      (r) => `
      <tr data-row-repo="${r.name}">
        <td class="td-date">${r.date}</td>
        <td class="td-repo">
          <strong>${r.name}</strong>
          ${r.stars > 0 ? `<span class="chip chip-warm" style="margin-left:5px">★ ${r.stars}</span>` : ''}
        </td>
        <td class="td-desc">${r.desc[lang]}</td>
        <td>
          <div class="td-stack">
            ${r.stack.map((s) => `<span class="chip">${s}</span>`).join('')}
          </div>
        </td>
        <td class="td-actions">
          <button class="btn-outline btn-sm" type="button" data-doc-btn="${r.name}">${t.btnDetails}</button>
          <a class="btn-primary btn-sm" href="${r.url}" target="_blank" rel="noopener noreferrer" data-ext-link="1">GitHub ↗</a>
        </td>
      </tr>`,
    )
    .join('');

  tbody.querySelectorAll('tr[data-row-repo]').forEach((tr) => {
    tr.addEventListener('click', (e) => {
      if (e.target.closest('[data-ext-link]')) return;
      openProjectModal(tr.dataset.rowRepo);
    });
  });
}

document.querySelectorAll('#archive-filters button').forEach((btn) => {
  btn.addEventListener('click', () => {
    currentCat = btn.dataset.cat;
    document.querySelectorAll('#archive-filters button').forEach((b) => {
      b.setAttribute('aria-selected', String(b === btn));
    });
    renderArchiveTable();
  });
});
document.getElementById('archive-search').addEventListener('input', renderArchiveTable);

function toggleLang() {
  lang = lang === 'id' ? 'en' : 'id';
  renderPage();
}
document.getElementById('btn-lang').addEventListener('click', toggleLang);
document.getElementById('btn-drawer-lang').addEventListener('click', toggleLang);

document.getElementById('btn-copy-email').addEventListener('click', async (e) => {
  const btn = e.currentTarget;
  try {
    await navigator.clipboard.writeText(PROFILE.email);
    btn.textContent = UI_TEXT[lang].copiedBtn;
    setTimeout(() => {
      btn.textContent = UI_TEXT[lang].copyBtn;
    }, 1800);
  } catch {
    location.href = `mailto:${PROFILE.email}`;
  }
});

// =========================================================================
// 6. PROJECT DOCUMENTATION MODAL
// =========================================================================
function openProjectModal(repoName) {
  const r = REPO_MAP.get(repoName);
  if (!r) return;
  const t = UI_TEXT[lang];
  document.getElementById('project-modal-meta').textContent = `${r.language.toUpperCase()} · ${r.date.toUpperCase()}`;
  document.getElementById('project-modal-title').textContent = r.name;

  document.getElementById('project-modal-body').innerHTML = `
    <img class="doc-hero-img" src="${r.image}" alt="${escapeHtml(r.name)}" />
    <p style="margin:0;color:var(--ink-soft);font-size:14.5px;line-height:1.6">${r.desc[lang]}</p>
    <div class="doc-grid">
      <div class="doc-box">
        <h4>${t.docFeatures}</h4>
        <ul>${r.features[lang].map((f) => `<li>${f}</li>`).join('')}</ul>
      </div>
      <div class="doc-box">
        <h4>${t.docArch}</h4>
        <p>${r.architecture[lang]}</p>
        <div class="skill-tags" style="margin-top:12px">
          ${r.stack.map((s) => `<span class="chip">${s}</span>`).join('')}
        </div>
      </div>
    </div>
    <div style="display:flex;justify-content:flex-end;gap:10px">
      <a class="btn-primary" href="${r.url}" target="_blank" rel="noopener noreferrer">${t.openGithub}</a>
    </div>
  `;
  projectModal.hidden = false;
  syncWorldPause();
  renderPrompt();
}

function closeProjectModal() {
  projectModal.hidden = true;
  syncWorldPause();
  renderPrompt();
}

document.getElementById('btn-close-project').addEventListener('click', closeProjectModal);
document.getElementById('project-backdrop').addEventListener('click', closeProjectModal);

// =========================================================================
// 6B. MUSEUM MEME +62 FULL-HD EXHIBITION LIGHTBOX MODAL
// =========================================================================
const memeThumbStrip = document.getElementById('meme-thumb-strip');

function renderMemeThumbs() {
  if (!memeThumbStrip) return;
  memeThumbStrip.innerHTML = MEME_GALLERY.map(
    (m, i) => `
      <button
        type="button"
        class="meme-thumb-btn"
        role="tab"
        aria-selected="${i === currentMemeIndex}"
        data-meme-idx="${i}"
        title="${escapeHtml(m.title[lang])}"
      >
        <img src="${m.image}" alt="${escapeHtml(m.shortLabel)}" loading="lazy" />
      </button>`,
  ).join('');
  memeThumbStrip.querySelectorAll('[data-meme-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentMemeIndex = Number(btn.dataset.memeIdx);
      playSfx('padEnter');
      renderActiveMemeSlide();
    });
  });
}

function renderActiveMemeSlide() {
  const m = MEME_GALLERY[currentMemeIndex] || MEME_GALLERY[0];
  if (!m) return;
  document.getElementById('meme-modal-code').textContent = m.code;
  document.getElementById('meme-modal-title').textContent = m.title[lang];
  const imgEl = document.getElementById('meme-modal-img');
  imgEl.src = m.image;
  imgEl.alt = m.title[lang];
  document.getElementById('meme-modal-tag').textContent = m.tag;
  document.getElementById('meme-modal-counter').textContent = `${currentMemeIndex + 1} / ${MEME_GALLERY.length}`;
  document.getElementById('meme-modal-caption').textContent = m.caption[lang];
  renderMemeThumbs();
}

function openMemeModal(idOrIdx = 'bergizi-hd') {
  if (typeof idOrIdx === 'number') {
    currentMemeIndex = ((idOrIdx % MEME_GALLERY.length) + MEME_GALLERY.length) % MEME_GALLERY.length;
  } else {
    const found = MEME_GALLERY.findIndex((m) => m.id === idOrIdx);
    currentMemeIndex = found >= 0 ? found : 1;
  }
  renderActiveMemeSlide();
  memeModal.hidden = false;
  syncWorldPause();
  renderPrompt();
}

function closeMemeModal() {
  memeModal.hidden = true;
  syncWorldPause();
  renderPrompt();
}

function stepMeme(delta) {
  currentMemeIndex = (currentMemeIndex + delta + MEME_GALLERY.length) % MEME_GALLERY.length;
  playSfx('padEnter');
  renderActiveMemeSlide();
}

document.getElementById('btn-close-meme').addEventListener('click', closeMemeModal);
document.getElementById('meme-backdrop').addEventListener('click', closeMemeModal);
document.getElementById('btn-meme-prev').addEventListener('click', () => stepMeme(-1));
document.getElementById('btn-meme-next').addEventListener('click', () => stepMeme(1));
document.getElementById('btn-meme-warp3d').addEventListener('click', () => {
  const m = MEME_GALLERY[currentMemeIndex];
  closeMemeModal();
  closeQuickDrawer();
  if (m) world.warpToMeme(m.id);
});

// =========================================================================
// 7. PRIVATE SUPABASE FEEDBACK FORM (WRITE-ONLY)
// =========================================================================
const feedbackForm = document.getElementById('feedback-form');
const feedbackStatus = document.getElementById('fb-status');
const feedbackWarn = document.getElementById('feedback-config-warn');
const feedbackSubmitBtn = document.getElementById('fb-submit');
const starButtons = [...document.querySelectorAll('#fb-stars button')];
let selectedRating = 5;

function updateStarsUI(val) {
  selectedRating = val;
  starButtons.forEach((b) => {
    const n = Number(b.dataset.star);
    b.classList.toggle('is-lit', n <= selectedRating);
    b.setAttribute('aria-pressed', String(n === selectedRating));
  });
}
starButtons.forEach((b) => b.addEventListener('click', () => updateStarsUI(Number(b.dataset.star))));
updateStarsUI(5);

if (!isSupabaseConfigured) {
  feedbackWarn.hidden = false;
  feedbackWarn.innerHTML =
    '<strong>Supabase belum terhubung.</strong> Pastikan <code>VITE_SUPABASE_URL</code> &amp; <code>VITE_SUPABASE_ANON_KEY</code> aktif.';
}

feedbackForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  feedbackStatus.classList.remove('is-error');
  if (!isSupabaseConfigured) {
    feedbackStatus.classList.add('is-error');
    feedbackStatus.textContent = lang === 'id' ? 'Konfigurasi Supabase belum aktif.' : 'Supabase env not configured.';
    return;
  }
  const name = document.getElementById('fb-name').value.trim();
  const role = document.getElementById('fb-role').value.trim();
  const message = document.getElementById('fb-message').value.trim();
  if (name.length < 2 || message.length < 3) return;

  feedbackSubmitBtn.disabled = true;
  feedbackStatus.textContent = lang === 'id' ? 'Mengirim...' : 'Sending...';
  const { error } = await submitFeedback({ name, role, rating: selectedRating, message });
  feedbackSubmitBtn.disabled = false;

  if (error) {
    feedbackStatus.classList.add('is-error');
    feedbackStatus.textContent = lang === 'id' ? 'Gagal mengirim pesan. Coba lagi.' : 'Failed to send message.';
    return;
  }
  feedbackForm.reset();
  updateStarsUI(5);
  playSfx('goal');
  feedbackStatus.textContent =
    lang === 'id' ? '✓ Pesan privat berhasil dikirim ke Irham!' : '✓ Private message sent!';
});

// =========================================================================
// 8. PRIVATE OWNER ADMIN INBOX (NEVER PREFILL OR EXPOSE ADMIN EMAIL)
// =========================================================================
const adminLoginForm = document.getElementById('admin-login-form');
const adminLoginStatus = document.getElementById('admin-login-status');
const adminInboxView = document.getElementById('admin-inbox-view');
const adminList = document.getElementById('admin-feedback-list');
const adminTotal = document.getElementById('admin-total');
const adminAvg = document.getElementById('admin-avg');

async function loadAdminInbox() {
  adminList.innerHTML = '<p class="muted-note">Memuat pesan masuk...</p>';
  const { data, error } = await fetchAdminFeedback(100);
  if (error) {
    adminList.innerHTML =
      '<p class="muted-note" style="color:var(--danger)">Gagal membaca feedback. Pastikan policy Owner Read aktif di Supabase.</p>';
    return;
  }
  adminTotal.textContent = String(data.length);
  const avg = data.length ? (data.reduce((s, r) => s + (r.rating || 5), 0) / data.length).toFixed(1) : '0.0';
  adminAvg.textContent = `${avg} ★`;

  if (!data.length) {
    adminList.innerHTML = '<p class="muted-note">Belum ada pesan masuk.</p>';
    return;
  }

  adminList.innerHTML = data
    .map((item) => {
      const stars = '★'.repeat(item.rating || 5) + '☆'.repeat(5 - (item.rating || 5));
      const dt = item.created_at
        ? new Date(item.created_at).toLocaleString('id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          })
        : '';
      return `
        <article class="fb-item">
          <div class="fb-item-head">
            <div>
              <span class="fb-author">${escapeHtml(item.name)}</span>
              ${item.role ? `<span class="fb-role">· ${escapeHtml(item.role)}</span>` : ''}
            </div>
            <div style="display:flex;align-items:center;gap:10px">
              <span class="fb-stars-view">${stars}</span>
              <button class="btn-outline btn-sm" type="button" data-del-fb="${item.id}" style="color:var(--danger)">Hapus</button>
            </div>
          </div>
          <p class="fb-msg">${escapeHtml(item.message)}</p>
          <div class="fb-date">${dt}</div>
        </article>`;
    })
    .join('');

  adminList.querySelectorAll('[data-del-fb]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      await deleteAdminFeedback(btn.dataset.delFb);
      loadAdminInbox();
    });
  });
}

async function openAdminModal() {
  adminLoginStatus.textContent = '';
  adminLoginStatus.classList.remove('is-error');
  adminModal.hidden = false;
  syncWorldPause();
  renderPrompt();
  const session = await getAdminSession();
  if (session) {
    adminLoginForm.hidden = true;
    adminInboxView.hidden = false;
    loadAdminInbox();
  } else {
    adminLoginForm.hidden = false;
    adminInboxView.hidden = true;
  }
}

function closeAdminModal() {
  adminModal.hidden = true;
  syncWorldPause();
  renderPrompt();
}

adminLoginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  adminLoginStatus.classList.remove('is-error');
  adminLoginStatus.textContent = 'Memverifikasi...';
  const email = document.getElementById('admin-email').value.trim();
  const pass = document.getElementById('admin-pass').value;
  const { error } = await adminSignIn(email, pass);
  if (error) {
    adminLoginStatus.classList.add('is-error');
    adminLoginStatus.textContent = 'Email atau password admin tidak valid.';
    return;
  }
  document.getElementById('admin-pass').value = '';
  adminLoginForm.hidden = true;
  adminInboxView.hidden = false;
  loadAdminInbox();
});

document.getElementById('btn-admin').addEventListener('click', openAdminModal);
document.getElementById('btn-close-admin').addEventListener('click', closeAdminModal);
document.getElementById('admin-backdrop').addEventListener('click', closeAdminModal);
document.getElementById('btn-admin-refresh').addEventListener('click', loadAdminInbox);
document.getElementById('btn-admin-logout').addEventListener('click', async () => {
  await adminSignOut();
  adminInboxView.hidden = true;
  adminLoginForm.hidden = false;
});

// =========================================================================
// 9. URL QUERY DEEP LINKS (?quick=1, ?zone=..., ?admin, /admin) & INIT
// =========================================================================
renderPage();

if (params.has('zone')) {
  world.warpToZone(params.get('zone'), true);
}

if (params.has('meme')) {
  openMemeModal(params.get('meme'));
}

if (params.get('quick') === '1' || params.has('quick')) {
  openQuickDrawer();
}

if (params.has('admin') || location.pathname.replace(/\/+$/, '').endsWith('/admin')) {
  openAdminModal();
}

window.__app = {
  world,
  openQuickDrawer,
  closeQuickDrawer,
  openProjectModal,
  openMemeModal,
  closeMemeModal,
  ALL_REPOS,
  MEME_GALLERY,
};
