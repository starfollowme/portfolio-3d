import './style.css';
import { createMiniWorld, ZONE_WARPS } from './three/miniWorld.js';
import {
  ALL_REPOS,
  FEATURED_PROJECTS,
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

const UI_TEXT = {
  id: {
    warpProjects: 'Proyek',
    warpSkills: 'Skills',
    warpAbout: 'Tentang',
    warpArchive: '22 Repo',
    warpContact: 'Kontak',
    quickModeBtn: 'Mode Cepat / Daftar Lengkap',
    currentZoneLabel: 'ZONA AKTIF',
    keyTurbo: 'Turbo',
    keyDrift: 'Drift',
    keyReset: 'Reset',
    hudTip: 'Klik billboard 3D langsung atau tabrak blok skill!',
    btnResetShort: 'RESET',
    drawerBadge: 'MODE CEPAT HRD · RINGKASAN LENGKAP',
    backToDrive: 'Kembali Mengemudi',
    ctaDriveWorld: 'Jelajahi Dunia 3D →',
    navProjects: 'Proyek (6)',
    navSkills: 'Keahlian',
    navJourney: 'Perjalanan',
    navArchive: '22 Repo',
    navContact: 'Kontak',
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
    btnWarp3d: 'Lihat di 3D',
    btnGithub: 'GitHub ↗',
    docFeatures: 'Fitur Utama',
    docArch: 'Arsitektur & Stack',
    openGithub: 'Buka Repositori GitHub ↗',
    filterAll: 'Semua (22)',
    promptHint: 'Tekan ENTER atau Klik untuk Buka',
  },
  en: {
    warpProjects: 'Projects',
    warpSkills: 'Skills',
    warpAbout: 'About',
    warpArchive: '22 Repos',
    warpContact: 'Contact',
    quickModeBtn: 'Quick View / Full Portfolio',
    currentZoneLabel: 'ACTIVE ZONE',
    keyTurbo: 'Turbo',
    keyDrift: 'Drift',
    keyReset: 'Reset',
    hudTip: 'Click any 3D billboard directly or smash the skill bricks!',
    btnResetShort: 'RESET',
    drawerBadge: 'RECRUITER QUICK VIEW · FULL DIRECTORY',
    backToDrive: 'Back to Driving',
    ctaDriveWorld: 'Explore 3D World →',
    navProjects: 'Projects (6)',
    navSkills: 'Skills',
    navJourney: 'Journey',
    navArchive: '22 Repos',
    navContact: 'Contact',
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
    btnWarp3d: 'Visit in 3D',
    btnGithub: 'GitHub ↗',
    docFeatures: 'Key Features',
    docArch: 'Architecture & Stack',
    openGithub: 'Open GitHub Repository ↗',
    filterAll: 'All (22)',
    promptHint: 'Press ENTER or Click to Open',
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
const adminModal = document.getElementById('admin-modal');
const promptBtn = document.getElementById('proximity-prompt');
const promptTitle = document.getElementById('prompt-title');
const promptSub = document.getElementById('prompt-sub');
const hudSpeed = document.getElementById('hud-speed');
const hudZone = document.getElementById('hud-zone');
const hudTurboFill = document.getElementById('hud-turbo-fill');
const warpButtons = [...document.querySelectorAll('#hud-warps [data-warp]')];

let world = null;

function isAnyOverlayOpen() {
  return !quickDrawer.hidden || !projectModal.hidden || !adminModal.hidden;
}

function syncWorldPause() {
  if (world) world.setPaused(isAnyOverlayOpen());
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
  } else if (pad.type === 'drawer') {
    const sectionMap = {
      skills: 'qv-skills',
      about: 'qv-skills',
      archive: 'qv-archive',
      contact: 'qv-contact',
    };
    openQuickDrawer(sectionMap[pad.payload] || 'qv-projects');
  }
}

// =========================================================================
// 2. MOUNT DRIVABLE 3D MINI-WORLD ENGINE
// =========================================================================
const worldCanvas = document.getElementById('world-gl');
world = createMiniWorld(worldCanvas, {
  featuredProjects: FEATURED_PROJECTS,
  reducedMotion: REDUCED,
  onTelemetry({ kmh, boosting, zone }) {
    hudSpeed.textContent = String(kmh);
    const pct = Math.min(100, Math.round((kmh / (boosting ? 118 : 82)) * 100));
    hudTurboFill.style.width = `${pct}%`;
    const zInfo = ZONE_WARPS[zone] || ZONE_WARPS.spawn;
    hudZone.textContent = zInfo.label[lang];

    warpButtons.forEach((b) => {
      b.classList.toggle('is-active', b.dataset.warp === zone);
    });
  },
  onPadChange(pad) {
    currentPad = pad;
    renderPrompt();
  },
  onTriggerPad: handleTriggerPad,
});

promptBtn.addEventListener('click', () => handleTriggerPad(currentPad));

// =========================================================================
// 3. KEYBOARD & ON-SCREEN TOUCH DRIVING CONTROLS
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
    else if (!projectModal.hidden) closeProjectModal();
    else if (!quickDrawer.hidden) closeQuickDrawer();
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
    setKeyVisual('reset', true);
    world.resetWorld(true);
    setTimeout(() => setKeyVisual('reset', false), 180);
    return;
  }

  const ctrl = KEY_BINDINGS[e.code];
  if (ctrl) {
    e.preventDefault();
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

// Touch / Pointer D-Pad & Turbo
document.querySelectorAll('.pad-btn[data-ctrl]').forEach((btn) => {
  const ctrl = btn.dataset.ctrl;
  const press = (e) => {
    e.preventDefault();
    if (isAnyOverlayOpen()) return;
    world.setControl(ctrl, true);
    setKeyVisual(ctrl, true);
  };
  const release = () => {
    world.setControl(ctrl, false);
    setKeyVisual(ctrl, false);
  };
  btn.addEventListener('pointerdown', press);
  btn.addEventListener('pointerup', release);
  btn.addEventListener('pointercancel', release);
  btn.addEventListener('pointerleave', release);
});

document.getElementById('btn-hud-reset').addEventListener('click', () => {
  world.resetWorld(true);
});

// Top Bar Warp Pills & Brand Home
document.getElementById('btn-brand-home').addEventListener('click', () => {
  closeQuickDrawer();
  world.warpToZone('spawn');
});

warpButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const z = btn.dataset.warp;
    if (!quickDrawer.hidden) {
      const map = {
        projects: 'qv-projects',
        skills: 'qv-skills',
        about: 'qv-skills',
        archive: 'qv-archive',
        contact: 'qv-contact',
      };
      jumpDrawerSection(map[z] || 'qv-projects');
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

  // Featured Case Studies (6 real projects)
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
            <button class="btn-outline btn-sm" type="button" data-visit-3d="projects">${t.btnWarp3d}</button>
            <a class="btn-outline btn-sm" href="${item.url}" target="_blank" rel="noopener noreferrer">${t.btnGithub}</a>
          </div>
        </div>
      </article>`,
  ).join('');

  featuredEl.querySelectorAll('[data-open-doc]').forEach((b) => {
    b.addEventListener('click', () => openProjectModal(b.dataset.openDoc));
  });
  featuredEl.querySelectorAll('[data-visit-3d]').forEach((b) => {
    b.addEventListener('click', () => {
      closeQuickDrawer();
      world.warpToZone(b.dataset.visit3d);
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
  renderPrompt();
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
// 9. URL QUERY DEEP LINKS (?quick=1, ?admin, /admin) & INIT
// =========================================================================
renderPage();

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
  ALL_REPOS,
};
