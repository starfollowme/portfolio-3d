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
import {
  isBgmEnabled,
  isSfxEnabled,
  playSfx,
  setSfxEnabled,
  toggleBgm,
  unlockAudio,
  updateEngineSound,
} from './lib/audio.js';
import { fetchLiveGitHubStats, formatRelativeDate } from './lib/github.js';
import { openPrintableCV } from './lib/cvExport.js';

const params = new URLSearchParams(location.search);
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const REPO_MAP = new Map(ALL_REPOS.map((r) => [r.name, r]));

let lang = params.get('lang') === 'en' ? 'en' : 'id';
let currentCat = 'all';
let currentPad = null;
let activeZoneKey = 'spawn';
let goalsCount = 0;
let goalTimer = 0;
let achieveTimer = 0;
let starsCollected = 0;
let photoModeActive = false;
let liveGithubStats = null;
const visitedZones = new Set();

const ensureAudio = unlockAudio;

const UI_TEXT = {
  id: {
    warpProjects: 'Proyek',
    warpMemes: 'Meme +62',
    warpSkills: 'Skills',
    warpAbout: 'Tentang',
    warpArchive: '24 Repo',
    warpContact: 'Kontak',
    warpBoat: '⛵ Perahu',
    warpRocket: '🚀 Roket',
    warpBackEarth: '🌍 Pulau',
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
    hudTip: 'WASD/Panah ikut arah layar · 1–6 warp · B perahu · L roket luar angkasa!',
    btnHornShort: 'BEEP!',
    btnResetShort: 'RESET',
    drawerBadge: 'MODE CEPAT HRD · RINGKASAN LENGKAP',
    backToDrive: 'Kembali Mengemudi',
    ctaDriveWorld: 'Jelajahi Pulau 3D →',
    navProjects: 'Proyek (8)',
    navSkills: 'Keahlian',
    navJourney: 'Perjalanan',
    navArchive: '24 Repo',
    navMemes: 'Meme +62',
    navContact: 'Kontak & Feedback',
    sec01Eyebrow: '01 / STUDI KASUS PILIHAN',
    sec01Title: 'Proyek Unggulan Web, 3D & Mobile',
    sec01Sub:
      'Delapan karya unggulan dari 24 repositori publik — termasuk RuangSNBT 3D, Portofolio Pulau 3D, sistem absensi lintas platform, marketplace, dan aplikasi mobile.',
    sec02Eyebrow: '02 / KEAHLIAN & TENTANG SAYA',
    sec02Title: 'Teknologi & Pendekatan Engineering',
    sec02Sub:
      'Terbiasa mengerjakan alur aplikasi dari hulu ke hilir: perancangan tabel relasional, REST API, hingga UI responsif di browser maupun perangkat mobile.',
    sec03Eyebrow: '03 / REKAM JEJAK',
    sec03Title: 'Pendidikan & Perjalanan Teknis',
    sec03Sub:
      'Perkembangan kronologis dari fondasi web di SMK Coding hingga pengembangan sistem full-stack dan mobile lintas platform.',
    sec04Eyebrow: '04 / KATALOG LENGKAP',
    sec04Title: 'Arsip 24 Repositori GitHub',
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
    btnLiveDemo: 'Live Demo ↗',
    docFeatures: 'Fitur Utama',
    docArch: 'Arsitektur & Stack',
    openGithub: 'Buka Repositori GitHub ↗',
    openLiveDemo: 'Buka Live Demo ↗',
    filterAll: 'Semua (24)',
    promptHint: 'Tekan ENTER atau Klik untuk Buka',
    promptHintMobile: 'Ketuk untuk Buka',
    secMemeEyebrow: 'EASTER EGG · POJOK SANTAI DEVELOPER',
    secMemeTitle: 'Museum Meme +62 (Koleksi HD)',
    secMemeSub:
      'Sudut hiburan di Barat-Laut pulau 3D — klik lukisan berbingkai emas di pulau atau pilih di bawah untuk melihat versi HD penuh.',
    btnMemeViewHd: 'Lihat HD',
    btnMemeWarp3d: 'Ke Bingkai 3D →',
    studioBtn: 'Musim',
    studioTitle: 'Musim & Studio 3D',
    studioSub: 'Ganti musim, siang/malam, skin mobil & grafis',
    secTimeLabel: 'WAKTU & PENCAHAYAAN',
    secSeasonLabel: 'GANTI MUSIM BEBAS',
    secSkinLabel: 'SKIN CYBER-ROVER',
    secRgbLabel: 'POLA NEON RGB',
    secPerfLabel: 'GRAFIS & KONTROL',
    deskMouseHint: '🖱 Drag Putar · Scroll Zoom · Klik Tanah Auto-Jalan',
    deskBoatBtn: 'Perahu (B)',
    deskRocketBtn: 'Roket (L)',
    deskEarthBtn: 'Pulau (L)',
    deskPhotoBtn: 'Foto (P)',
    photoModeBtn: 'Mode Foto 360°',
    photoSnapBtn: 'Simpan PNG',
    photoExitBtn: 'Keluar (ESC)',
    secAchLabel: 'MISI & LENCANA PULAU',
    downloadCvBtn: 'Download CV (PDF)',
    cvChannelLabel: 'RESUME & BAGIKAN',
    cvChannelTitle: 'CV ATS 1 Halaman & Link Portofolio',
    copyLinkBtn: 'Salin Link',
  },
  en: {
    warpProjects: 'Projects',
    warpMemes: 'Meme +62',
    warpSkills: 'Skills',
    warpAbout: 'About',
    warpArchive: '24 Repos',
    warpContact: 'Contact',
    warpBoat: '⛵ Boat',
    warpRocket: '🚀 Rocket',
    warpBackEarth: '🌍 Island',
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
    hudTip: 'WASD/Arrows follow screen · 1–6 warp · B boat · L launch rocket to space!',
    btnHornShort: 'BEEP!',
    btnResetShort: 'RESET',
    drawerBadge: 'RECRUITER QUICK VIEW · FULL DIRECTORY',
    backToDrive: 'Back to Driving',
    ctaDriveWorld: 'Explore 3D Island →',
    navProjects: 'Projects (8)',
    navSkills: 'Skills',
    navJourney: 'Journey',
    navArchive: '24 Repos',
    navMemes: 'Meme +62',
    navContact: 'Contact & Feedback',
    sec01Eyebrow: '01 / SELECTED CASE STUDIES',
    sec01Title: 'Featured Web, 3D & Mobile Builds',
    sec01Sub:
      'Eight flagship works selected from 24 public repositories — featuring RuangSNBT 3D, 3D Island Portfolio, cross-platform attendance, marketplaces, and mobile apps.',
    sec02Eyebrow: '02 / SKILLS & ABOUT ME',
    sec02Title: 'Tech Stack & Engineering Approach',
    sec02Sub:
      'Experienced across the full application lifecycle: relational schema design, Laravel REST APIs, modern React/Next.js web UIs, and Flutter/Kotlin mobile clients.',
    sec03Eyebrow: '03 / TRACK RECORD',
    sec03Title: 'Education & Engineering Milestones',
    sec03Sub:
      'Chronological progression from foundational web builds in SMK Coding to cross-platform full-stack and mobile engineering.',
    sec04Eyebrow: '04 / COMPLETE DIRECTORY',
    sec04Title: 'All 24 GitHub Repositories',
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
    btnLiveDemo: 'Live Demo ↗',
    docFeatures: 'Key Features',
    docArch: 'Architecture & Stack',
    openGithub: 'Open GitHub Repository ↗',
    openLiveDemo: 'Open Live Demo ↗',
    filterAll: 'All (24)',
    promptHint: 'Press ENTER or Click to Open',
    promptHintMobile: 'Tap to Open',
    secMemeEyebrow: 'EASTER EGG · DEVELOPER LOUNGE',
    secMemeTitle: '+62 Meme Museum (HD Collection)',
    secMemeSub:
      'Open-air gold-framed meme pavilion on the North-West shore — click any 3D painting in the world or inspect the full HD collection below.',
    btnMemeViewHd: 'Open HD',
    btnMemeWarp3d: 'Warp to 3D Frame →',
    studioBtn: 'Seasons',
    studioTitle: 'Seasons & 3D Studio',
    studioSub: 'Switch seasons, time, car skin & graphics live',
    secTimeLabel: 'TIME & LIGHTING',
    secSeasonLabel: 'FREE 4-SEASON SWITCH',
    secSkinLabel: 'CYBER-ROVER SKIN',
    secRgbLabel: 'RGB NEON PATTERN',
    secPerfLabel: 'GRAPHICS & CONTROLS',
    deskMouseHint: '🖱 Drag Orbit · Scroll Zoom · Click Ground Auto-Drive',
    deskBoatBtn: 'Boat (B)',
    deskRocketBtn: 'Rocket (L)',
    deskEarthBtn: 'Island (L)',
    deskPhotoBtn: 'Photo (P)',
    photoModeBtn: '360° Photo Mode',
    photoSnapBtn: 'Save PNG',
    photoExitBtn: 'Exit (ESC)',
    secAchLabel: 'ISLAND MISSIONS & BADGES',
    downloadCvBtn: 'Download CV (PDF)',
    cvChannelLabel: 'RESUME & SHARE',
    cvChannelTitle: '1-Page ATS Resume & Portfolio Link',
    copyLinkBtn: 'Copy Link',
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
const promptKeyEl = promptBtn?.querySelector('.prompt-key');
const promptTitle = document.getElementById('prompt-title');
const promptSub = document.getElementById('prompt-sub');
const hudSpeed = document.getElementById('hud-speed');
const hudZone = document.getElementById('hud-zone');
const hudTurboFill = document.getElementById('hud-turbo-fill');
const mobSpeed = document.getElementById('mob-speed');
const mobZone = document.getElementById('mob-zone');
const mobTurboFill = document.getElementById('mob-turbo-fill');
const mobDriftLbl = document.getElementById('mob-drift-lbl');
const mmCar = document.getElementById('mm-car');

// Distinct Input-Platform Mode: Mobile Dual-Thumb Gamepad vs Desktop Keyboard+Mouse Cockpit
let inputUiPref = 'auto'; // 'auto' | 'desktop' | 'mobile'
let isMobileUi = false;
function syncInputPlatformUI() {
  const coarse = window.matchMedia('(hover: none) and (pointer: coarse)').matches || window.innerWidth <= 860;
  isMobileUi = inputUiPref === 'mobile' ? true : inputUiPref === 'desktop' ? false : coarse;
  document.body.classList.toggle('is-mobile-ui', isMobileUi);
  document.body.classList.toggle('is-desktop-ui', !isMobileUi);
  document.querySelectorAll('[data-input-ui]').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.inputUi === inputUiPref);
  });
}
syncInputPlatformUI();
window.addEventListener('resize', syncInputPlatformUI, { passive: true });
const tooltipEl = document.getElementById('world-tooltip');
const goalToast = document.getElementById('goal-toast');
const goalScoreText = document.getElementById('goal-score-text');
const achieveToast = document.getElementById('achieve-toast');
const achieveToastIco = document.getElementById('achieve-toast-ico');
const achieveToastTitle = document.getElementById('achieve-toast-title');
const achieveToastSub = document.getElementById('achieve-toast-sub');
const studioBtn = document.getElementById('btn-world-studio');
const studioPopover = document.getElementById('world-studio-popover');
const hudSeasonIco = document.getElementById('hud-season-ico');
const hudStarCount = document.getElementById('hud-star-count');
const photoModeBar = document.getElementById('photo-mode-bar');
const shutterFlash = document.getElementById('shutter-flash');
const spaceWarpOverlay = document.getElementById('space-warp-overlay');
const warpEmblemEl = document.getElementById('warp-emblem');
const warpTitleEl = document.getElementById('warp-title');
const warpSubEl = document.getElementById('warp-sub');
const warpBarFillEl = document.getElementById('warp-bar-fill');
const topRocketLabel = document.getElementById('top-rocket-label');
const deskRocketIco = document.getElementById('desk-rocket-ico');
const deskRocketLbl = document.getElementById('desk-rocket-lbl');
const mobRocketBtn = document.getElementById('btn-mob-rocket');
const warpButtons = [...document.querySelectorAll('#hud-warps [data-warp]')];

// =========================================================================
// 1B. ACHIEVEMENTS & MINI-GAME PROGRESS ENGINE (6 UNLOCKABLE BADGES)
// =========================================================================
const ACHIEVEMENTS = [
  {
    id: 'striker',
    ico: '⚽',
    title: { id: 'Striker SMKN 11', en: 'SMKN 11 Striker' },
    desc: { id: 'Cetak 1 gol bola raksasa', en: 'Score 1 giant soccer goal' },
    unlocked: false,
  },
  {
    id: 'stackbreaker',
    ico: '🧱',
    title: { id: 'Penghancur Stack', en: 'Stack Breaker' },
    desc: { id: 'Tabrak menara blok keahlian', en: 'Smash the tech stack brick wall' },
    unlocked: false,
  },
  {
    id: 'memecurator',
    ico: '🖼',
    title: { id: 'Kurator Meme +62', en: '+62 Meme Curator' },
    desc: { id: 'Kunjungi Museum Meme +62', en: 'Visit the +62 Meme Museum' },
    unlocked: false,
  },
  {
    id: 'speedster',
    ico: '⚡',
    title: { id: 'Speed Demon 100+', en: '100+ KM/H Speedster' },
    desc: { id: 'Tembus 100 KM/H pakai Turbo', en: 'Hit 100 KM/H with Turbo boost' },
    unlocked: false,
  },
  {
    id: 'starhunter',
    ico: '⭐',
    title: { id: 'Pemburu 8 Bintang', en: '8-Star Collector' },
    desc: { id: 'Kumpulkan semua 8 bintang emas', en: 'Collect all 8 golden GitHub stars' },
    unlocked: false,
  },
  {
    id: 'explorer',
    ico: '🏆',
    title: { id: 'Jelajah 100% Pulau', en: '100% Island Explorer' },
    desc: { id: 'Kunjungi seluruh 6 zona pulau', en: 'Visit all 6 zones across the island' },
    unlocked: false,
  },
  {
    id: 'sailor',
    ico: '⛵',
    title: { id: 'Penjelajah Samudra', en: 'Ocean Voyager' },
    desc: { id: 'Kunjungi 6 pulau pakai perahu', en: 'Sail to all 6 ocean islands' },
    unlocked: false,
  },
  {
    id: 'astronaut',
    ico: '🚀',
    title: { id: 'Astronot @starfollowme', en: 'Space Explorer' },
    desc: { id: 'Terbang ke luar angkasa pakai roket', en: 'Blast off into outer space via rocket' },
    unlocked: false,
  },
  {
    id: 'spaceace',
    ico: '💥',
    title: { id: 'Space Ace', en: 'Space Ace' },
    desc: { id: 'Hancurkan 5 asteroid pakai laser pesawat', en: 'Blast 5 asteroids using Starfighter lasers' },
    unlocked: false,
  },
];
let islandsFound = 0;
let asteroidsScore = 0;
let spaceModeActive = false;
const compassTargetEl = document.getElementById('compass-target');
const compassScoreEl = document.getElementById('compass-score');
const spaceReticleEl = document.getElementById('space-reticle');
let lastCompassTxt = '';
let reticleHitTimer = 0;

function syncSpaceLabels() {
  const t = UI_TEXT[lang];
  if (topRocketLabel) topRocketLabel.textContent = spaceModeActive ? t.warpBackEarth : t.warpRocket;
  if (deskRocketIco) deskRocketIco.textContent = spaceModeActive ? '🌍' : '🚀';
  if (deskRocketLbl) deskRocketLbl.textContent = spaceModeActive ? t.deskEarthBtn : t.deskRocketBtn;
  if (mobRocketBtn) mobRocketBtn.textContent = spaceModeActive ? '🌍' : '🚀';
  const keyTurboEl = document.getElementById('hud-key-turbo-lbl');
  const keyDriftEl = document.getElementById('hud-key-drift-lbl');
  const keyDiveEl = document.getElementById('hud-key-dive-lbl');
  const deskTipEl = document.getElementById('hud-desk-tip');
  const mouseHintEl = document.getElementById('hud-mouse-hint');
  const mobTurboLbl = document.getElementById('mob-turbo-lbl');
  const mobClimbLbl = document.getElementById('mob-climb-lbl');
  const mobDiveLbl = document.getElementById('mob-dive-lbl');
  if (keyTurboEl) keyTurboEl.textContent = spaceModeActive ? 'Hyper' : t.keyTurbo;
  if (keyDriftEl) keyDriftEl.textContent = spaceModeActive ? (lang === 'id' ? '▲ Naik' : '▲ Climb') : t.keyDrift;
  if (keyDiveEl) keyDiveEl.textContent = lang === 'id' ? '▼ Turun' : '▼ Dive';
  if (mobTurboLbl) mobTurboLbl.textContent = spaceModeActive ? 'HYPER' : 'TURBO';
  if (mobClimbLbl) mobClimbLbl.textContent = lang === 'id' ? 'NAIK' : 'UP';
  if (mobDiveLbl) mobDiveLbl.textContent = lang === 'id' ? 'TURUN' : 'DOWN';
  if (deskTipEl) {
    deskTipEl.textContent = spaceModeActive
      ? lang === 'id'
        ? 'W/S Gas · A/D Belok · SPACE/E Naik · Q/CTRL Turun · V Laser'
        : 'W/S Thrust · A/D Turn · SPACE/E Climb · Q/CTRL Dive · V Laser'
      : t.hudTip;
  }
  const deskFireLbl = document.getElementById('desk-fire-lbl');
  if (deskFireLbl) deskFireLbl.textContent = lang === 'id' ? 'Tembak (V)' : 'Fire (V)';
  if (mouseHintEl) {
    mouseHintEl.textContent = spaceModeActive
      ? lang === 'id'
        ? '🖱 Drag Lihat Pesawat · Scroll Zoom · Klik Planet Auto-Terbang'
        : '🖱 Drag Orbit Ship · Scroll Zoom · Click Planet Auto-Fly'
      : t.deskMouseHint;
  }
}

function showAchievementToast(ico, titleText, subText) {
  if (!achieveToast) return;
  achieveToastIco.textContent = ico;
  achieveToastTitle.textContent = titleText;
  achieveToastSub.textContent = subText;
  achieveToast.hidden = false;
  clearTimeout(achieveTimer);
  achieveTimer = setTimeout(() => {
    achieveToast.hidden = true;
  }, 3400);
}

function renderAchievementsList() {
  const listEl = document.getElementById('studio-ach-list');
  const progEl = document.getElementById('studio-ach-progress');
  if (!listEl) return;
  const doneCount = ACHIEVEMENTS.filter((a) => a.unlocked).length;
  if (progEl) progEl.textContent = `${doneCount} / ${ACHIEVEMENTS.length}`;

  listEl.innerHTML = ACHIEVEMENTS.map((a) => {
    let statusTxt = a.unlocked ? '✓' : '—';
    if (!a.unlocked && a.id === 'starhunter') statusTxt = `${starsCollected}/8`;
    if (!a.unlocked && a.id === 'explorer') statusTxt = `${visitedZones.size}/6`;
    if (!a.unlocked && a.id === 'sailor') statusTxt = `${islandsFound}/6`;
    if (!a.unlocked && a.id === 'spaceace') statusTxt = `${Math.min(5, asteroidsScore)}/5`;
    return `
      <div class="ach-row ${a.unlocked ? 'is-unlocked' : ''}">
        <span class="ach-ico" aria-hidden="true">${a.ico}</span>
        <div class="ach-text">
          <strong>${a.title[lang]}</strong>
          <small>${a.desc[lang]}</small>
        </div>
        <span class="ach-status">${statusTxt}</span>
      </div>`;
  }).join('');
}

function unlockAchievement(id) {
  const item = ACHIEVEMENTS.find((a) => a.id === id);
  if (!item || item.unlocked) return;
  item.unlocked = true;
  playSfx('achievement');
  renderAchievementsList();
  showAchievementToast(
    item.ico,
    lang === 'id' ? 'Lencana Terbuka!' : 'Badge Unlocked!',
    item.title[lang],
  );
}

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
  if (promptKeyEl) promptKeyEl.textContent = isMobileUi ? 'TAP' : 'ENTER';
  promptTitle.textContent = currentPad.label?.[lang] || currentPad.payload;
  const hint = isMobileUi ? UI_TEXT[lang].promptHintMobile : UI_TEXT[lang].promptHint;
  promptSub.textContent = `${hint} · ${currentPad.sublabel?.[lang] || ''}`;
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
  } else if (pad.type === 'boat') {
    world.boardBoat();
  } else if (pad.type === 'disembark') {
    world.leaveBoat();
  } else if (pad.type === 'rocket') {
    world.launchRocket();
  } else if (pad.type === 'landEarth') {
    world.landOnEarth(false);
  } else if (pad.type === 'solarSlingshot') {
    world.triggerSolarSlingshot();
    showAchievementToast(
      '☀️',
      lang === 'id' ? 'Slingshot Gravitasi Matahari!' : 'Solar Gravity-Assist Slingshot!',
      lang === 'id' ? 'Hyper-Mach boost aktif melintasi Tata Surya!' : 'Hyper-Mach boost engaged across the Solar System!',
    );
  }
}

const bootLoaderEl = document.getElementById('boot-loader');
function dismissBootLoader() {
  if (bootLoaderEl && !bootLoaderEl.classList.contains('is-done')) {
    bootLoaderEl.classList.add('is-done');
  }
}

const spaceRadarDots = new Map();
document.querySelectorAll('[data-planet-dot]').forEach((el) => {
  spaceRadarDots.set(el.dataset.planetDot, el);
});
const orbitSpeedBtn = document.getElementById('btn-orbit-speed');
function syncOrbitSpeedLabel(spd) {
  if (!orbitSpeedBtn) return;
  const v = typeof spd === 'number' ? spd : world?.getOrbitSpeed?.() ?? 1;
  orbitSpeedBtn.classList.toggle('is-fast', v > 1);
  orbitSpeedBtn.classList.toggle('is-paused', v === 0);
  if (v === 0) orbitSpeedBtn.textContent = lang === 'id' ? '⏸ Orbit' : '⏸ Paused';
  else if (v > 1) orbitSpeedBtn.textContent = `⏩ ${v}×`;
  else orbitSpeedBtn.textContent = '⏱ 1×';
}
orbitSpeedBtn?.addEventListener('click', (e) => {
  e.stopPropagation();
  ensureAudio();
  const next = world.cycleOrbitSpeed();
  syncOrbitSpeedLabel(next);
  playSfx('padEnter');
});

const isAdminDeepLink = params.has('admin') || location.pathname.replace(/\/+$/, '').endsWith('/admin');
if (isAdminDeepLink) {
  // Show Admin modal immediately on /admin so user doesn't wait for 3D scene compilation!
  dismissBootLoader();
  adminModal.hidden = false;
}

// =========================================================================
// 2. MOUNT DRIVABLE 3D MINI-WORLD ENGINE
// =========================================================================
// Cached telemetry values so HUD NEVER triggers needless DOM writes or CSS layout reflows!
let lastHudKmh = -1;
let lastHudPct = -1;
let lastHudZoneTxt = '';
let lastMmX = -999;
let lastMmZ = -999;
let lastOrbitSpeedVal = -1;

const worldCanvas = document.getElementById('world-gl');
world = createMiniWorld(worldCanvas, {
  featuredProjects: FEATURED_PROJECTS,
  memeGallery: MEME_GALLERY,
  reducedMotion: REDUCED,
  onReady: dismissBootLoader,
  onTelemetry({ kmh, boosting, zone, island, altitude, asteroids, compass, planets, radarSpan, orbitSpeed, x, z, heading }) {
    if (zone === 'space' && typeof orbitSpeed === 'number' && orbitSpeed !== lastOrbitSpeedVal) {
      lastOrbitSpeedVal = orbitSpeed;
      syncOrbitSpeedLabel(orbitSpeed);
    }
    const pct = Math.min(100, Math.round((kmh / (zone === 'space' ? 380 : boosting ? 118 : 82)) * 100));
    activeZoneKey = zone;
    const altStr = typeof altitude === 'number' ? ` · ALT ${altitude >= 0 ? '+' : ''}${altitude}m` : '';
    const zoneTxt =
      zone === 'space'
        ? `🌌 ${island ? island[lang] : lang === 'id' ? 'Orbit Luar Angkasa' : 'Outer Space Orbit'}${altStr}`
        : zone === 'ocean'
          ? `🌊 ${island ? island[lang] : lang === 'id' ? 'Samudra Lepas' : 'Open Sea'}`
          : (ZONE_WARPS[zone] || ZONE_WARPS.spawn).label[lang];

    if (kmh !== lastHudKmh) {
      lastHudKmh = kmh;
      const kmhStr = String(kmh);
      if (isMobileUi) {
        if (mobSpeed) mobSpeed.textContent = kmhStr;
      } else {
        hudSpeed.textContent = kmhStr;
      }
    }
    if (pct !== lastHudPct) {
      lastHudPct = pct;
      const scaleVal = `scaleX(${(pct / 100).toFixed(3)})`;
      if (isMobileUi) {
        if (mobTurboFill) mobTurboFill.style.transform = scaleVal;
      } else {
        hudTurboFill.style.transform = scaleVal;
      }
    }
    if (zoneTxt !== lastHudZoneTxt) {
      lastHudZoneTxt = zoneTxt;
      if (isMobileUi) {
        if (mobZone) mobZone.textContent = zoneTxt;
      } else {
        hudZone.textContent = zoneTxt;
      }
      warpButtons.forEach((b) => {
        const isActive =
          b.dataset.warp === zone ||
          (b.dataset.warp === 'dock' && zone === 'ocean') ||
          (b.dataset.warp === 'rocket' && zone === 'space');
        b.classList.toggle('is-active', isActive);
      });
    }

    // Live Outer Space Planet Distance Compass & Asteroid Scoreboard
    if (zone === 'space' && compass && compassTargetEl) {
      const vertArrow = compass.dy > 4 ? ' ▲' : compass.dy < -4 ? ' ▼' : '';
      const cleanName = compass.name[lang].replace(/^Planet\s+/i, '');
      const shortName = cleanName.startsWith('Black Hole') ? 'Black Hole' : cleanName.split(' ')[0];
      const cTxt = `${compass.auto ? '🎯 ' : ''}${compass.icon} ${shortName} · ${compass.dist}m${vertArrow}`;
      if (cTxt !== lastCompassTxt) {
        lastCompassTxt = cTxt;
        compassTargetEl.textContent = cTxt;
      }
      if (compassScoreEl && typeof asteroids === 'number') {
        compassScoreEl.textContent = `💥 ${asteroids}`;
      }
    }

    // Smooth RPM-tracked Web Audio engine purr (auto-switches to futuristic Sci-Fi Ion Turbine in Space!)
    updateEngineSound(kmh, !isAnyOverlayOpen() && !photoModeActive, zone === 'space' ? 'space' : 'car');

    // Track visited exploration zones for Achievements
    if (zone && zone !== 'spawn' && zone !== 'ocean' && zone !== 'dock' && zone !== 'rocket' && zone !== 'space' && !visitedZones.has(zone)) {
      visitedZones.add(zone);
      if (zone === 'memes') unlockAchievement('memecurator');
      if (visitedZones.size >= 6) unlockAchievement('explorer');
      else renderAchievementsList();
    }

    // GPU-composited translate3d Mini-Map Radar update (with live rotating Starfighter & Orbiting Planets around the Sun!)
    if (!isMobileUi && mmCar) {
      const span = zone === 'space' ? (radarSpan || 232) : zone === 'ocean' ? 168 : ISLAND_HALF;
      const mx = Math.round(Math.max(4, Math.min(50, 24.5 + (x / span) * 23)));
      const mz = Math.round(Math.max(4, Math.min(50, 24.5 + (z / span) * 23)));
      const deg = zone === 'space' ? Math.round((-(heading || 0) * 180) / Math.PI) : 0;
      if (mx !== lastMmX || mz !== lastMmZ || zone === 'space') {
        lastMmX = mx;
        lastMmZ = mz;
        mmCar.style.transform =
          zone === 'space' ? `translate3d(${mx}px, ${mz}px, 0) rotate(${deg}deg)` : `translate3d(${mx}px, ${mz}px, 0)`;
      }
      if (zone === 'space' && planets) {
        for (let i = 0; i < planets.length; i++) {
          const pl = planets[i];
          const dot = spaceRadarDots.get(pl.id);
          if (!dot) continue;
          const px = Math.max(4, Math.min(51, 27.5 + (pl.x / span) * 23));
          const py = Math.max(4, Math.min(51, 27.5 + (pl.z / span) * 23));
          dot.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -50%)`;
        }
      }
    }
  },
  onPadChange(pad) {
    currentPad = pad;
    renderPrompt();
  },
  onTriggerPad: handleTriggerPad,
  onHoverChange(title, clientX, clientY) {
    if (!title || isAnyOverlayOpen() || photoModeActive) {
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
    unlockAchievement('striker');
    goalScoreText.textContent =
      lang === 'id' ? `Tendangan mantap! Skor: ${goalsCount}` : `Great shot! Score: ${goalsCount}`;
    goalToast.hidden = false;
    clearTimeout(goalTimer);
    goalTimer = setTimeout(() => {
      goalToast.hidden = true;
    }, 3200);
  },
  onStarCollected({ count, total }) {
    starsCollected = count;
    if (hudStarCount) hudStarCount.textContent = `★ ${count}/${total}`;
    renderAchievementsList();
    if (count >= total) {
      unlockAchievement('starhunter');
    } else {
      showAchievementToast(
        '⭐',
        lang === 'id' ? `Bintang GitHub ${count}/${total}!` : `GitHub Star ${count}/${total}!`,
        lang === 'id' ? 'Kumpulkan semua 8 bintang di pulau' : 'Collect all 8 golden stars across the island',
      );
    }
  },
  onBrickHit() {
    unlockAchievement('stackbreaker');
  },
  onSpeedPeak() {
    unlockAchievement('speedster');
  },
  onIslandVisited({ name, icon, count, total }) {
    islandsFound = count;
    renderAchievementsList();
    if (count >= total) {
      unlockAchievement('sailor');
    } else {
      showAchievementToast(
        icon,
        lang === 'id' ? `${name.id} ditemukan! (${count}/${total})` : `${name.en} discovered! (${count}/${total})`,
        lang === 'id' ? 'Terus berlayar ke pulau berikutnya ⛵' : 'Keep sailing to the next island ⛵',
      );
    }
  },
  onVehicleChange(mode) {
    document.body.classList.toggle('is-boat-mode', mode === 'boat');
    spaceModeActive = mode === 'space';
    document.body.classList.toggle('is-space-mode', spaceModeActive);
    syncSpaceLabels();
    if (mobDriftLbl) {
      mobDriftLbl.textContent = mode === 'boat' || mode === 'space' ? (lang === 'id' ? 'REM' : 'BRAKE') : 'DRIFT';
    }
    if (mode === 'boat') {
      showAchievementToast(
        '⛵',
        lang === 'id' ? 'Mode Speedboat!' : 'Speedboat Mode!',
        lang === 'id'
          ? 'Jelajahi 6 pulau · SHIFT turbo · B / ENTER di dermaga untuk turun'
          : 'Explore 6 islands · SHIFT turbo · B / ENTER at dock to disembark',
      );
    } else if (mode === 'space') {
      unlockAchievement('astronaut');
    }
  },
  onSpaceStateChange({ state, mode }) {
    if (!spaceWarpOverlay) return;
    if (state === 'launching') {
      setStudioOpen(false);
      showAchievementToast(
        '🚀',
        lang === 'id' ? '3... 2... 1... MELUNCUR!' : '3... 2... 1... LIFTOFF!',
        lang === 'id' ? 'Menuju Orbit Luar Angkasa @starfollowme...' : 'Heading into Outer Space Orbit...',
      );
    } else if (state === 'loading') {
      const toEarth = mode === 'toEarth';
      if (warpEmblemEl) warpEmblemEl.textContent = toEarth ? '🌍' : '🚀';
      if (warpTitleEl) {
        warpTitleEl.textContent = toEarth
          ? lang === 'id'
            ? 'MENDARAT KEMBALI KE PULAU 3D...'
            : 'RE-ENTERING 3D ISLAND ATMOSPHERE...'
          : lang === 'id'
            ? 'MEMASUKI ORBIT LUAR ANGKASA...'
            : 'ENTERING OUTER SPACE ORBIT...';
      }
      if (warpSubEl) {
        warpSubEl.textContent = toEarth
          ? lang === 'id'
            ? 'Menyiapkan Landasan Roket & Cyber-Rover...'
            : 'Preparing Rocket Launchpad & Cyber-Rover...'
          : lang === 'id'
            ? 'Memuat Tata Surya 3D @starfollowme · Matahari, 6 Planet Mengorbit & Sabuk Asteroid'
            : 'Loading 3D Solar System · Central Sun, 6 Orbiting Planets & Asteroid Belt';
      }
      if (warpBarFillEl) {
        warpBarFillEl.style.animation = 'none';
        void warpBarFillEl.offsetWidth;
        warpBarFillEl.style.animation = '';
      }
      spaceWarpOverlay.hidden = false;
    } else if (state === 'space' || state === 'earth') {
      spaceWarpOverlay.hidden = true;
      lastHudZoneTxt = '';
    }
  },
  onSpaceLandmarkVisited({ name, icon, count, total }) {
    showAchievementToast(
      icon,
      lang === 'id' ? `${name.id} ditemukan! (${count}/${total})` : `${name.en} discovered! (${count}/${total})`,
      lang === 'id' ? 'Dekati planet & tekan ENTER/TAP untuk membuka' : 'Approach planet & press ENTER/TAP to inspect',
    );
  },
  onAsteroidHit({ count }) {
    asteroidsScore = count;
    if (compassScoreEl) compassScoreEl.textContent = `💥 ${count}`;
    if (spaceReticleEl) {
      spaceReticleEl.classList.add('is-hit');
      clearTimeout(reticleHitTimer);
      reticleHitTimer = setTimeout(() => spaceReticleEl.classList.remove('is-hit'), 200);
    }
    renderAchievementsList();
    if (count === 5) {
      unlockAchievement('spaceace');
    } else if (count === 1 || count % 5 === 0) {
      showAchievementToast(
        '💥',
        lang === 'id' ? `Asteroid Hancur! (${count})` : `Asteroid Blasted! (${count})`,
        lang === 'id' ? 'Hancurkan 5 asteroid untuk buka lencana Space Ace!' : 'Blast 5 asteroids to unlock Space Ace badge!',
      );
    }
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
  KeyE: 'climb',
  PageUp: 'climb',
  KeyQ: 'dive',
  KeyF: 'dive',
  ControlLeft: 'dive',
  ControlRight: 'dive',
  PageDown: 'dive',
  KeyX: 'hoverStop',
  KeyV: 'fire',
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
    if (photoModeActive) setPhotoModeUI(false);
    else if (studioPopover && !studioPopover.hidden) setStudioOpen(false);
    else if (!adminModal.hidden) closeAdminModal();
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

  if (e.code === 'KeyP') {
    e.preventDefault();
    setPhotoModeUI(!photoModeActive);
    return;
  }

  if (e.code === 'KeyB' && !photoModeActive) {
    e.preventDefault();
    unlockAudio();
    world.toggleBoat();
    return;
  }

  if (e.code === 'KeyL' && !photoModeActive) {
    e.preventDefault();
    unlockAudio();
    world.toggleSpace();
    return;
  }

  if (e.code === 'KeyO' && spaceModeActive && !photoModeActive) {
    e.preventDefault();
    ensureAudio();
    const next = world.cycleOrbitSpeed();
    syncOrbitSpeedLabel(next);
    playSfx('padEnter');
    showAchievementToast(
      next > 1 ? '⏩' : next === 0 ? '⏸' : '⏱',
      next > 1
        ? lang === 'id'
          ? `Orbit Time-Lapse (${next}×)`
          : `Orbit Time-Lapse (${next}×)`
        : next === 0
          ? lang === 'id'
            ? 'Orbit Planet Dijeda'
            : 'Planetary Orbits Paused'
          : lang === 'id'
            ? 'Kecepatan Orbit Normal (1×)'
            : 'Normal Orbital Speed (1×)',
      lang === 'id' ? 'Tekan O atau klik tombol Orbit untuk mengubah' : 'Press O or click Orbit button to cycle speed',
    );
    return;
  }

  if (photoModeActive) return;

  // Instant 1-6 Number Key Zone Warps for effortless laptop navigation!
  const digitZones = {
    Digit1: 'projects',
    Digit2: 'memes',
    Digit3: 'skills',
    Digit4: 'about',
    Digit5: 'archive',
    Digit6: 'contact',
    Digit7: 'dock',
  };
  if (digitZones[e.code]) {
    e.preventDefault();
    ensureAudio();
    world.warpToZone(digitZones[e.code]);
    return;
  }

  if (e.metaKey || (e.ctrlKey && e.code !== 'ControlLeft' && e.code !== 'ControlRight')) return;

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
  ['forward', 'backward', 'left', 'right', 'boost', 'brake', 'climb', 'dive', 'hoverStop', 'fire'].forEach((k) => setKeyVisual(k, false));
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

document.getElementById('btn-hud-horn')?.addEventListener('click', () => {
  ensureAudio();
  world.honkHorn();
});

document.getElementById('btn-hud-reset')?.addEventListener('click', () => {
  ensureAudio();
  world.resetWorld(true);
});

document.getElementById('btn-mob-boat')?.addEventListener('click', () => {
  ensureAudio();
  world.toggleBoat();
});

document.getElementById('btn-mob-rocket')?.addEventListener('click', () => {
  ensureAudio();
  world.toggleSpace();
});

document.getElementById('btn-desk-rocket')?.addEventListener('click', () => {
  ensureAudio();
  world.toggleSpace();
});

// Wire Space Planet Quick Auto-Fly Pills (Saturn, Mars, Station, Nebula SNBT)
document.querySelectorAll('.space-only-pill[data-space-fly]').forEach((btn) => {
  btn.addEventListener('click', () => {
    ensureAudio();
    const id = btn.dataset.spaceFly;
    if (id && world?.flyToSpaceLandmark) {
      world.flyToSpaceLandmark(id);
      const lbl = btn.textContent.trim();
      showAchievementToast(
        '🛸',
        lang === 'id' ? `Auto-Pilot: ${lbl}` : `Autopilot: ${lbl}`,
        lang === 'id' ? 'Pesawat terbang otomatis · Geser WASD/Stick untuk kendali manual' : 'Engaging Starfighter autopilot · Steer anytime to override',
      );
    }
  });
});

document.getElementById('btn-desk-boat')?.addEventListener('click', () => {
  ensureAudio();
  world.toggleBoat();
});

document.getElementById('btn-desk-photo')?.addEventListener('click', () => {
  ensureAudio();
  playSfx('open');
  setPhotoModeUI(true);
});

document.getElementById('btn-desk-reset')?.addEventListener('click', () => {
  ensureAudio();
  world.resetWorld(true);
});

// SFX Toggle Button
const btnSfx = document.getElementById('btn-sfx');
const icoSfxOn = document.getElementById('ico-sfx-on');
const icoSfxOff = document.getElementById('ico-sfx-off');
btnSfx.addEventListener('click', () => {
  const next = !isSfxEnabled();
  setSfxEnabled(next);
  btnSfx.setAttribute('aria-pressed', String(next));
  icoSfxOn.hidden = !next;
  icoSfxOff.hidden = next;
  if (next) playSfx('padEnter');
});

// =========================================================================
// 3B. WORLD STUDIO CUSTOMIZER (4 SEASONS, DAY/NIGHT, CAR SKINS, RGB, BGM, PHOTO MODE)
// =========================================================================
const SEASON_ICONS = { summer: '☀', spring: '🌸', autumn: '🍂', winter: '❄' };
const RGB_CSS_GRADIENTS = {
  rainbow: 'linear-gradient(90deg, #00f5ff, #3b82f6, #a855f7, #ec4899, #f59e0b, #10b981, #00f5ff)',
  cyber: 'linear-gradient(90deg, #00f5ff, #0ea5e9, #8b5cf6, #ec4899, #00f5ff)',
  merahputih: 'linear-gradient(90deg, #ef4444, #dc2626, #ffffff, #f8fafc, #ef4444)',
  off: 'linear-gradient(90deg, #38bdf8, #2563eb, #38bdf8)',
};

function setStudioOpen(open) {
  if (!studioPopover || !studioBtn) return;
  studioPopover.hidden = !open;
  studioBtn.setAttribute('aria-expanded', String(open));
  if (open) renderAchievementsList();
}

function applySeasonSelection(seasonKey, silent = false) {
  world.setSeason(seasonKey);
  const active = world.getSeason();
  if (hudSeasonIco) hudSeasonIco.textContent = SEASON_ICONS[active] || '🎨';
  document.querySelectorAll('[data-season]').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.season === active);
  });
  if (!silent) playSfx('padEnter');
}

function applyTimeSelection(timeKey, silent = false) {
  world.setTimeOfDay(timeKey);
  const active = world.getTimeOfDay();
  document.querySelectorAll('[data-time]').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.time === active);
  });
  if (!silent) playSfx('padEnter');
}

function applySkinSelection(skinKey, silent = false) {
  world.setCarSkin(skinKey);
  const active = world.getCarSkin();
  document.querySelectorAll('[data-skin]').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.skin === active);
  });
  if (!silent) playSfx('padEnter');
}

function applyRgbSelection(rgbKey, silent = false) {
  world.setRgbMode(rgbKey);
  const active = world.getRgbMode();
  document.documentElement.style.setProperty('--rgb-gradient', RGB_CSS_GRADIENTS[active] || RGB_CSS_GRADIENTS.rainbow);
  document.querySelectorAll('[data-rgb]').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.rgb === active);
  });
  if (!silent) playSfx('padEnter');
}

function setPhotoModeUI(active) {
  photoModeActive = Boolean(active);
  if (photoModeActive) {
    setStudioOpen(false);
    tooltipEl.hidden = true;
    promptBtn.hidden = true;
    updateEngineSound(0, false);
  }
  document.body.classList.toggle('is-photo-mode', photoModeActive);
  if (photoModeBar) photoModeBar.hidden = !photoModeActive;
  world.setPhotoMode(photoModeActive);
  if (!photoModeActive) renderPrompt();
}

function capturePhotoPng() {
  ensureAudio();
  playSfx('shutter');
  if (shutterFlash) {
    shutterFlash.classList.add('is-flashing');
    setTimeout(() => shutterFlash.classList.remove('is-flashing'), 140);
  }
  try {
    const dataUrl = world.captureScreenshot();
    const link = document.createElement('a');
    link.download = `irham-3d-island-${world.getSeason()}-${world.getTimeOfDay()}.png`;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    link.remove();
  } catch {
    // Fallback silent if browser blocks programmatic download
  }
}

if (studioBtn) {
  studioBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    ensureAudio();
    setStudioOpen(studioPopover.hidden);
  });
}
document.getElementById('btn-close-studio')?.addEventListener('click', () => setStudioOpen(false));

document.addEventListener('pointerdown', (e) => {
  if (
    studioPopover &&
    !studioPopover.hidden &&
    !studioPopover.contains(e.target) &&
    !studioBtn?.contains(e.target)
  ) {
    setStudioOpen(false);
  }
});

document.querySelectorAll('[data-time]').forEach((btn) => {
  btn.addEventListener('click', () => {
    ensureAudio();
    applyTimeSelection(btn.dataset.time);
  });
});

document.querySelectorAll('[data-season]').forEach((btn) => {
  btn.addEventListener('click', () => {
    ensureAudio();
    applySeasonSelection(btn.dataset.season);
  });
});

document.querySelectorAll('[data-skin]').forEach((btn) => {
  btn.addEventListener('click', () => {
    ensureAudio();
    applySkinSelection(btn.dataset.skin);
  });
});

document.querySelectorAll('[data-rgb]').forEach((btn) => {
  btn.addEventListener('click', () => {
    ensureAudio();
    applyRgbSelection(btn.dataset.rgb);
  });
});

function syncQualityButtons() {
  const q = world.getQuality();
  document.querySelectorAll('[data-quality]').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.quality === q);
  });
}
syncQualityButtons();
document.querySelectorAll('[data-quality]').forEach((btn) => {
  btn.addEventListener('click', () => {
    ensureAudio();
    world.setQuality(btn.dataset.quality);
    syncQualityButtons();
    playSfx('padEnter');
  });
});

document.querySelectorAll('[data-input-ui]').forEach((btn) => {
  btn.addEventListener('click', () => {
    ensureAudio();
    inputUiPref = btn.dataset.inputUi;
    lastHudKmh = -1;
    lastHudPct = -1;
    lastHudZoneTxt = '';
    syncInputPlatformUI();
    playSfx('padEnter');
  });
});

const btnToggleBgm = document.getElementById('btn-toggle-bgm');
const bgmLabelEl = document.getElementById('bgm-label');
if (btnToggleBgm) {
  btnToggleBgm.addEventListener('click', () => {
    const on = toggleBgm();
    btnToggleBgm.setAttribute('aria-pressed', String(on));
    if (bgmLabelEl) bgmLabelEl.textContent = on ? 'BGM Lo-Fi: ON' : 'BGM Lo-Fi: OFF';
  });
}

document.getElementById('btn-enter-photo')?.addEventListener('click', () => {
  ensureAudio();
  playSfx('open');
  setPhotoModeUI(true);
});
document.getElementById('btn-photo-exit')?.addEventListener('click', () => setPhotoModeUI(false));
document.getElementById('btn-photo-snap')?.addEventListener('click', capturePhotoPng);

// Top Bar Brand Home, Feedback Direct Button & Smart Zone Warp Pills
document.getElementById('btn-brand-home').addEventListener('click', () => {
  closeQuickDrawer();
  world.warpToZone('spawn');
});

document.getElementById('btn-top-feedback').addEventListener('click', () => {
  openFeedbackDirectly({ focusInput: true });
});

warpButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    ensureAudio();
    const z = btn.dataset.warp;
    if (z === 'dock') {
      if (!quickDrawer.hidden) closeQuickDrawer();
      world.toggleBoat();
      return;
    }
    if (z === 'rocket') {
      if (!quickDrawer.hidden) closeQuickDrawer();
      world.toggleSpace();
      return;
    }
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
function jumpDrawerSection(sectionId, instant = false) {
  const target = document.getElementById(sectionId);
  if (target && drawerScroll) {
    const top = target.getBoundingClientRect().top - drawerScroll.getBoundingClientRect().top + drawerScroll.scrollTop - 10;
    drawerScroll.scrollTo({ top: Math.max(0, top), behavior: instant || REDUCED ? 'auto' : 'smooth' });
  }
  document.querySelectorAll('#drawer-tabs button').forEach((b) => {
    const active = b.dataset.jump === sectionId;
    b.setAttribute('aria-selected', String(active));
    if (active) b.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  });
}

function openQuickDrawer(sectionId = null) {
  quickDrawer.hidden = false;
  syncWorldPause();
  renderPrompt();
  if (sectionId) {
    jumpDrawerSection(sectionId, true);
    requestAnimationFrame(() => jumpDrawerSection(sectionId, true));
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
function renderHeroStats() {
  const statsData = PROFILE.stats.map((s, idx) => {
    if (idx === 0 && liveGithubStats?.publicRepos) {
      return { ...s, value: String(liveGithubStats.publicRepos) };
    }
    return s;
  });
  document.getElementById('hero-stats').innerHTML = statsData
    .map(
      (s) => `
      <div class="kpi-box">
        <strong>${s.value}</strong>
        <span>${s.label[lang]}</span>
      </div>`,
    )
    .join('');

  const badgeEl = document.getElementById('gh-live-badge');
  if (badgeEl && liveGithubStats?.isLive) {
    const lastPush = formatRelativeDate(liveGithubStats.latestPushAt, lang);
    const repoTxt = liveGithubStats.latestRepoName ? ` · ${escapeHtml(liveGithubStats.latestRepoName)}` : '';
    const pushTxt = lastPush ? ` (${lastPush})` : '';
    badgeEl.innerHTML = `<span class="gh-live-dot" aria-hidden="true"></span><span>GitHub Live · ${liveGithubStats.publicRepos} Repo · ★ ${liveGithubStats.totalStars}${repoTxt}${pushTxt}</span>`;
    badgeEl.hidden = false;
  }
}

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
      ? 'Merancang sistem aplikasi utuh dari skema database, Firebase &amp; REST API <strong>Laravel</strong> hingga web modern <strong>Next.js / Three.js 3D</strong> dan aplikasi mobile <strong>Flutter &amp; Kotlin</strong>.'
      : 'Engineering end-to-end software from relational schemas, Firebase &amp; <strong>Laravel</strong> REST APIs to modern <strong>Next.js / Three.js 3D</strong> web apps and <strong>Flutter &amp; Kotlin</strong> mobile clients.';

  renderHeroStats();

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
            ${item.demoUrl ? `<a class="btn-outline btn-sm" href="${item.demoUrl}" target="_blank" rel="noopener noreferrer">${t.btnLiveDemo}</a>` : ''}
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
  renderAchievementsList();
  syncSpaceLabels();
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
          <img src="${m.image}" alt="${escapeHtml(m.title[lang])}" />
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
          ${r.demoUrl ? `<a class="btn-outline btn-sm" href="${r.demoUrl}" target="_blank" rel="noopener noreferrer" data-ext-link="1">Demo ↗</a>` : ''}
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

// Download ATS-Friendly 1-Page CV (PDF) & Copy Portfolio Link for HRD
function triggerCvDownload() {
  ensureAudio();
  playSfx('open');
  openPrintableCV({
    profile: PROFILE,
    featuredProjects: FEATURED_PROJECTS,
    skillGroups: SKILL_GROUPS,
    timeline: TIMELINE,
    lang,
    liveStats: liveGithubStats,
  });
}
document.getElementById('btn-download-cv')?.addEventListener('click', triggerCvDownload);
document.getElementById('btn-contact-cv')?.addEventListener('click', triggerCvDownload);
document.getElementById('btn-drawer-mob-cv')?.addEventListener('click', triggerCvDownload);

function openFeedbackDirectly({ focusInput = false } = {}) {
  ensureAudio();
  playSfx('open');
  setStudioOpen(false);
  quickDrawer.hidden = false;
  syncWorldPause();
  renderPrompt();
  document.querySelectorAll('#drawer-tabs button').forEach((b) => {
    const active = b.dataset.jump === 'qv-contact';
    b.setAttribute('aria-selected', String(active));
    if (active) b.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  });
  const scrollToFeedback = () => {
    const fbCard = document.querySelector('.feedback-box') || document.getElementById('qv-contact');
    if (fbCard && drawerScroll) {
      const top = fbCard.getBoundingClientRect().top - drawerScroll.getBoundingClientRect().top + drawerScroll.scrollTop - 10;
      drawerScroll.scrollTop = Math.max(0, top);
    }
  };
  scrollToFeedback();
  requestAnimationFrame(() => {
    scrollToFeedback();
    if (focusInput) document.getElementById('fb-name')?.focus({ preventScroll: true });
  });
}
document.getElementById('btn-mob-feedback')?.addEventListener('click', () => openFeedbackDirectly());
document.getElementById('btn-drawer-mob-feedback')?.addEventListener('click', () => openFeedbackDirectly());

document.getElementById('btn-copy-portfolio')?.addEventListener('click', async (e) => {
  const btn = e.currentTarget;
  const shareUrl = 'https://portfolio-3d-swart-beta.vercel.app/';
  try {
    await navigator.clipboard.writeText(shareUrl);
    btn.textContent = UI_TEXT[lang].copiedBtn;
    setTimeout(() => {
      btn.textContent = UI_TEXT[lang].copyLinkBtn;
    }, 1800);
  } catch {
    prompt('Link Portofolio:', shareUrl);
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
    <div style="display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap">
      ${r.demoUrl ? `<a class="btn-outline" href="${r.demoUrl}" target="_blank" rel="noopener noreferrer">${t.openLiveDemo}</a>` : ''}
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
        <img src="${m.image}" alt="${escapeHtml(m.shortLabel)}" />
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
  unlockAchievement('memecurator');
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
  requestAnimationFrame(() => {
    memeThumbStrip?.querySelector('[aria-selected="true"]')?.scrollIntoView({ inline: 'center', block: 'nearest' });
  });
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
// 9. LIVE GITHUB SYNC, URL QUERY DEEP LINKS & INIT
// =========================================================================
renderPage();
renderAchievementsList();

fetchLiveGitHubStats('starfollowme').then((stats) => {
  if (stats) {
    liveGithubStats = stats;
    renderHeroStats();
  }
});

if (params.has('season')) {
  applySeasonSelection(params.get('season'), true);
}

if (params.has('time')) {
  applyTimeSelection(params.get('time'), true);
}

if (params.has('skin')) {
  applySkinSelection(params.get('skin'), true);
}

if (params.has('rgb')) {
  applyRgbSelection(params.get('rgb'), true);
}

if (params.has('zone')) {
  world.warpToZone(params.get('zone'), true);
}

if (params.get('boat') === '1') {
  world.boardBoat();
}

if (params.get('space') === '1') {
  world.enterSpaceInstant();
}

if (params.get('studio') === '1') {
  setStudioOpen(true);
}

if (params.get('photo') === '1') {
  setPhotoModeUI(true);
}

if (params.has('meme')) {
  openMemeModal(params.get('meme'));
}

if (params.get('quick') === '1' || params.has('quick')) {
  openQuickDrawer();
}

if (isAdminDeepLink) {
  openAdminModal();
}
syncOrbitSpeedLabel(1);

window.__app = {
  world,
  openQuickDrawer,
  closeQuickDrawer,
  openProjectModal,
  openMemeModal,
  closeMemeModal,
  applySeasonSelection,
  applyTimeSelection,
  applySkinSelection,
  applyRgbSelection,
  setStudioOpen,
  setPhotoModeUI,
  capturePhotoPng,
  ALL_REPOS,
  MEME_GALLERY,
};
