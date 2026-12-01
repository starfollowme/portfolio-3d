import './style.css';
import { createDeskScene } from './three/deskScene.js';
import { createIrhamOS } from './os/irhamOS.js';
import { ALL_REPOS } from './data/portfolio.js';

const params = new URLSearchParams(location.search);
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

const isAdminRoute = params.has('admin') || location.pathname.replace(/\/+$/, '').endsWith('/admin');
const rawMode = (params.get('mode') || '').toLowerCase();

let lang = params.get('lang') === 'en' ? 'en' : 'id';
let currentMode = 'desk';
if (isAdminRoute || rawMode === 'os' || rawMode === 'monitor') currentMode = 'monitor';
else if (rawMode === 'fullscreen' || rawMode === 'full') currentMode = 'fullscreen';
else if (rawMode === 'phone') currentMode = 'phone';

let osRevealTimer = null;

const HUD_TEXT = {
  id: {
    subtitle: 'Full-Stack Web & Mobile Developer · SMKN 11 Bandung',
    launchCta: 'Launch IrhamOS →',
    launchHint: 'Klik monitor 3D atau tekan tombol · 22 Repositori · Terminal Interaktif',
    viewDesk: 'Desk View',
    viewMonitor: 'Focus Monitor (IrhamOS)',
    viewPhone: 'Phone View (Mobile Apps)',
    viewFull: 'Fullscreen OS',
    hoverMonitor: 'Klik Monitor untuk masuk ke IrhamOS →',
    hoverPhone: 'Klik Smartphone untuk lihat Proyek Mobile →',
    hoverLamp: 'Klik Lampu Meja untuk nyalakan / redupkan',
    phoneEyebrow: 'MOBILE ENGINEERING · FLUTTER & KOTLIN',
    phoneTitle: 'Aplikasi Mobile Produksi',
    phoneDesc: 'Pilih proyek mobile di bawah untuk mengganti layar 3D smartphone di charging stand secara live.',
    phoneOpenOs: 'Buka Arsitektur di IrhamOS →',
    phoneBack: '← Desk View',
    lampOn: 'Lamp On',
    lampOff: 'Lamp Dim',
  },
  en: {
    subtitle: 'Full-Stack Web & Mobile Developer · Bandung, ID',
    launchCta: 'Launch IrhamOS →',
    launchHint: 'Click the 3D monitor or button above · 22 Repos · Working CLI Terminal',
    viewDesk: 'Desk View',
    viewMonitor: 'Focus Monitor (IrhamOS)',
    viewPhone: 'Phone View (Mobile Apps)',
    viewFull: 'Fullscreen OS',
    hoverMonitor: 'Click Monitor to boot IrhamOS →',
    hoverPhone: 'Click Smartphone to inspect Mobile Builds →',
    hoverLamp: 'Click Brass Lamp to toggle studio lighting',
    phoneEyebrow: 'MOBILE ENGINEERING · FLUTTER & KOTLIN',
    phoneTitle: 'Cross-Platform Mobile Builds',
    phoneDesc: 'Pick any build below to live-swap the 3D smartphone screen on the aluminum charging stand.',
    phoneOpenOs: 'Inspect Architecture in IrhamOS →',
    phoneBack: '← Desk View',
    lampOn: 'Lamp On',
    lampOff: 'Lamp Dim',
  },
};

const PHONE_SHOWCASE_ITEMS = [
  {
    id: 'absen',
    repoName: 'absen',
    title: 'e-Absen Sebelas (Flutter)',
    stack: 'Flutter · Dart · Laravel REST API',
    image: './images/projects/project-akhir.png',
  },
  {
    id: 'pokedex',
    repoName: 'Pokedex-Flutter',
    title: 'Pokedex Flutter Client',
    stack: 'Flutter · Async HTTP · PokéAPI',
    image: './images/projects/ss-pokedex-flutter.png',
  },
  {
    id: 'kotlin-lms',
    repoName: 'kotlin-lms',
    title: 'Kotlin Native Android LMS',
    stack: 'Kotlin · Android SDK · Modular UI',
    image: './images/projects/og-kotlin-lms.png',
  },
];
let activePhoneId = PHONE_SHOWCASE_ITEMS[0].id;

// DOM Refs
const deskHud = document.getElementById('desk-hud');
const deskCtaWrap = document.getElementById('desk-cta-wrap');
const phoneInspector = document.getElementById('phone-inspector');
const phonePresetsEl = document.getElementById('phone-presets');
const hoverPill = document.getElementById('hud-hover-pill');
const osStage = document.getElementById('os-stage');
const osMount = document.getElementById('irham-os-root');
const lampBtn = document.getElementById('hud-btn-lamp');
const lampLabel = document.getElementById('hud-lamp-label');
const langBtn = document.getElementById('hud-btn-lang');

// =========================================================================
// 1. INITIALIZE 3D COZY DEVELOPER DESK SCENE
// =========================================================================
const deskCanvas = document.getElementById('desk-gl');
const deskScene = createDeskScene(deskCanvas, {
  reducedMotion: REDUCED,
  initialMode: currentMode,
  initialLang: lang,
  onMonitorClick: () => setMode('monitor'),
  onPhoneClick: () => setMode('phone'),
  onHoverChange: (target) => {
    const t = HUD_TEXT[lang];
    if (!target || currentMode === 'monitor' || currentMode === 'fullscreen') {
      hoverPill.hidden = true;
      return;
    }
    hoverPill.hidden = false;
    if (target === 'monitor') hoverPill.textContent = t.hoverMonitor;
    else if (target === 'phone') hoverPill.textContent = t.hoverPhone;
    else if (target === 'lamp') hoverPill.textContent = t.hoverLamp;
  },
});

// =========================================================================
// 2. INITIALIZE REAL WORKING IRHAMOS DESKTOP
// =========================================================================
const irhamOS = createIrhamOS(osMount, {
  initialLang: lang,
  getMode: () => currentMode,
  onExitToDesk: () => setMode('desk'),
  onSwitchToPhone: () => setMode('phone'),
  onToggleFullscreen: () => setMode(currentMode === 'fullscreen' ? 'monitor' : 'fullscreen', { instant: true }),
  onLangChange: (nextLang) => {
    lang = nextLang;
    deskScene.setLanguage(lang);
    syncHudCopy();
  },
});

// =========================================================================
// 3. CAMERA / OS MODE STATE MACHINE
// =========================================================================
function setMode(nextMode, { instant = false } = {}) {
  clearTimeout(osRevealTimer);
  currentMode = nextMode;
  deskScene.setView(nextMode, { instant });

  // Update Camera Dock active state
  document.querySelectorAll('#camera-dock button[data-view]').forEach((btn) => {
    btn.setAttribute('aria-selected', String(btn.dataset.view === nextMode));
  });

  const isOS = nextMode === 'monitor' || nextMode === 'fullscreen';
  if (isOS) {
    hoverPill.hidden = true;
    deskHud.classList.add('is-hidden');
    phoneInspector.hidden = true;
    osStage.dataset.mode = nextMode;

    const revealOS = () => {
      osStage.hidden = false;
      requestAnimationFrame(() => {
        osStage.classList.add('is-visible');
        irhamOS.syncChromeLabels();
        irhamOS.fitDefaultLayout();
      });
    };

    if (instant || REDUCED || !osStage.hidden) {
      revealOS();
    } else {
      // Smoothly let the 3D camera zoom straight toward the monitor bezel before snapping OS crisp
      osRevealTimer = setTimeout(revealOS, 340);
    }
  } else {
    osStage.classList.remove('is-visible');
    const hideDelay = instant || REDUCED ? 0 : 210;
    osRevealTimer = setTimeout(() => {
      if (currentMode === 'desk' || currentMode === 'phone') {
        osStage.hidden = true;
      }
    }, hideDelay);

    deskHud.classList.remove('is-hidden');
    deskCtaWrap.hidden = nextMode !== 'desk';
    phoneInspector.hidden = nextMode !== 'phone';
  }
}

function renderPhonePresets() {
  phonePresetsEl.innerHTML = PHONE_SHOWCASE_ITEMS.map(
    (item) => `
      <button type="button" class="phone-preset-card" data-phone-id="${item.id}" aria-selected="${item.id === activePhoneId}">
        <img src="${item.image}" alt="${item.title}" />
        <div>
          <strong>${item.title}</strong>
          <span>${item.stack}</span>
        </div>
      </button>`,
  ).join('');

  phonePresetsEl.querySelectorAll('[data-phone-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const picked = PHONE_SHOWCASE_ITEMS.find((p) => p.id === btn.dataset.phoneId);
      if (!picked) return;
      activePhoneId = picked.id;
      deskScene.setPhoneScreen(picked.image);
      renderPhonePresets();
    });
  });
}

function syncHudCopy() {
  const t = HUD_TEXT[lang];
  document.documentElement.lang = lang;
  document.getElementById('hud-subtitle').textContent = t.subtitle;
  document.getElementById('cta-launch-text').textContent = t.launchCta;
  document.getElementById('cta-launch-hint').textContent = t.launchHint;
  document.getElementById('phone-eyebrow').textContent = t.phoneEyebrow;
  document.getElementById('phone-title').textContent = t.phoneTitle;
  document.getElementById('phone-desc').textContent = t.phoneDesc;
  document.getElementById('phone-open-os-label').textContent = t.phoneOpenOs;
  document.getElementById('phone-back-label').textContent = t.phoneBack;
  lampLabel.textContent = deskScene.getLampState() ? t.lampOn : t.lampOff;
  langBtn.textContent = lang === 'id' ? 'ID / EN' : 'EN / ID';

  document.querySelectorAll('[data-hud-i18n]').forEach((el) => {
    const key = el.dataset.hudI18n;
    if (t[key]) el.textContent = t[key];
  });
}

// =========================================================================
// 4. EVENT LISTENERS & GLOBAL KEYBOARD SHORTCUTS
// =========================================================================
document.getElementById('btn-launch-os').addEventListener('click', () => setMode('monitor'));

document.querySelectorAll('#camera-dock button[data-view]').forEach((btn) => {
  btn.addEventListener('click', () => setMode(btn.dataset.view));
});

lampBtn.addEventListener('click', () => {
  const isOn = deskScene.toggleLamp();
  lampBtn.classList.toggle('is-lit', isOn);
  lampLabel.textContent = isOn ? HUD_TEXT[lang].lampOn : HUD_TEXT[lang].lampOff;
});

langBtn.addEventListener('click', () => {
  lang = lang === 'id' ? 'en' : 'id';
  deskScene.setLanguage(lang);
  irhamOS.setLanguage(lang);
  syncHudCopy();
});

document.getElementById('hud-btn-admin').addEventListener('click', () => {
  setMode('monitor', { instant: false });
  irhamOS.openApp('admin');
});

document.getElementById('phone-open-os').addEventListener('click', () => {
  const active = PHONE_SHOWCASE_ITEMS.find((p) => p.id === activePhoneId) || PHONE_SHOWCASE_ITEMS[0];
  setMode('monitor', { instant: false });
  irhamOS.inspectRepoInProjects(active.repoName);
});

document.getElementById('phone-back-desk').addEventListener('click', () => setMode('desk'));

document.getElementById('os-backdrop').addEventListener('click', () => {
  if (currentMode === 'monitor') setMode('desk');
});

// Global shortcuts: Ctrl+Shift+A opens Admin Inbox from anywhere; Escape returns to Desk View
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'a') {
    e.preventDefault();
    if (currentMode !== 'monitor' && currentMode !== 'fullscreen') {
      setMode('monitor', { instant: true });
    }
    irhamOS.openApp('admin');
    return;
  }

  if (e.key === 'Escape') {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') {
      document.activeElement.blur();
      return;
    }
    if (currentMode !== 'desk') {
      setMode('desk');
    }
  }
});

// Initial boot sync
renderPhonePresets();
syncHudCopy();
setMode(currentMode, { instant: true });

if (isAdminRoute) {
  irhamOS.openApp('admin');
}

window.__irhamOS = { deskScene, irhamOS, setMode, ALL_REPOS };
