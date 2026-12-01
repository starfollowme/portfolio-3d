import './style.css';
import { createCrystalVault } from './three/crystalVault.js';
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
const FEATURED_BY_REPO = new Map(FEATURED_PROJECTS.map((p, i) => [p.repoName, { item: p, index: i }]));

// Parse initial URL query params (?artifact=1..6 or repoName, ?explode=1, ?lang=en)
function resolveInitialArtifactIndex() {
  const raw = params.get('artifact');
  if (!raw) return 0;
  const asNum = Number(raw);
  if (Number.isFinite(asNum) && asNum >= 1 && asNum <= FEATURED_PROJECTS.length) {
    return Math.floor(asNum) - 1;
  }
  const byName = FEATURED_PROJECTS.findIndex(
    (p) => p.repoName.toLowerCase() === raw.trim().toLowerCase(),
  );
  return byName >= 0 ? byName : 0;
}

let lang = params.get('lang') === 'en' ? 'en' : 'id';
let activeIndex = resolveInitialArtifactIndex();
const initialExploded = params.get('explode') === '1' || params.get('explode') === 'true';
let currentCat = 'all';
let activeDrawer = 'vault'; // 'vault' | 'bio' | 'index' | 'contact' | 'case'

const UI_TEXT = {
  id: {
    navArtifacts: 'ARTIFACTS',
    navBio: 'STACK & BIO',
    navIndex: 'INDEX (22)',
    navContact: 'CONTACT / FEEDBACK',
    enlargePreview: 'LIHAT STUDI KASUS ↗',
    inspectCase: '[ INSPECT CASE STUDY ↗ ]',
    telInput: 'DRAG ORBIT · ← →',
    resetView: '[ RESET ORBIT ]',
    explodeOn: '[ COLLAPSE SHELL ]',
    explodeOff: '[ EXPLODE SHELL ]',
    modeIdle: 'EXPLODE ON HOVER',
    modeHover: 'HOVER EXPANDING',
    modeExploded: 'SHELL EXPLODED',
    bioEyebrow: '02 // PROFIL ENGINEER & ARSITEKTUR',
    bioTitle: 'Muhammad Irham Bachtiar',
    skillsHeading: 'DOMAIN KEAHLIAN // 04 MODUL',
    timelineHeading: 'JEJAK ENGINEERING // 2024—2026',
    indexEyebrow: '03 // ARSIP LENGKAP GITHUB',
    indexTitle: 'Indeks 22 Repositori',
    thDate: 'PERIODE',
    thRepo: 'REPOSITORI',
    thDesc: 'DESKRIPSI',
    thStack: 'STACK',
    thAction: 'AKSI',
    filterAll: 'SEMUA (22)',
    searchPlaceholder: 'Cari repo atau stack...',
    btnInspect: 'INSPECT',
    contactEyebrow: '04 // KANAL LANGSUNG & MASUKAN PRIVAT',
    contactTitle: 'Hubungi & Kirim Pesan',
    contactLead:
      'Terbuka untuk kesempatan magang, posisi Full-Stack / Frontend / Mobile Developer, atau kolaborasi proyek end-to-end. Hubungi langsung lewat kanal berikut:',
    copyBtn: '[ SALIN ]',
    copiedBtn: '[ TERSALIN ✓ ]',
    locLabel: 'DOMISILI',
    feedbackTitle: 'Kirim Masukan atau Pesan Privat',
    fbPrivateNote: 'Pesan kamu bersifat privat dan hanya bisa dibaca oleh Muhammad Irham Bachtiar.',
    fbName: 'NAMA',
    fbRole: 'PERAN / INSTANSI (OPSIONAL)',
    fbRating: 'RATING PORTOFOLIO',
    fbMessage: 'PESAN / MASUKAN',
    fbSubmit: '[ KIRIM PESAN PRIVAT ]',
    docFeatures: 'HIGHLIGHTS & FITUR UTAMA',
    docArch: 'ARSITEKTUR & STACK',
    openGithub: '[ BUKA REPOSITORI GITHUB ↗ ]',
    focusArtifact: '[ TAMPILKAN DI VAULT 3D ]',
    adminLoginNote: 'Autentikasi akun admin diperlukan untuk membaca & mengelola pesan masuk.',
  },
  en: {
    navArtifacts: 'ARTIFACTS',
    navBio: 'STACK & BIO',
    navIndex: 'INDEX (22)',
    navContact: 'CONTACT / FEEDBACK',
    enlargePreview: 'INSPECT CASE STUDY ↗',
    inspectCase: '[ INSPECT CASE STUDY ↗ ]',
    telInput: 'DRAG TO ORBIT · ← →',
    resetView: '[ RESET ORBIT ]',
    explodeOn: '[ COLLAPSE SHELL ]',
    explodeOff: '[ EXPLODE SHELL ]',
    modeIdle: 'EXPLODE ON HOVER',
    modeHover: 'HOVER EXPANDING',
    modeExploded: 'SHELL EXPLODED',
    bioEyebrow: '02 // ENGINEER DOSSIER & ARCHITECTURE',
    bioTitle: 'Muhammad Irham Bachtiar',
    skillsHeading: 'SKILL DOMAINS // 04 MODULES',
    timelineHeading: 'ENGINEERING MILESTONES // 2024—2026',
    indexEyebrow: '03 // COMPLETE GITHUB ARCHIVE',
    indexTitle: 'Repository Index (22)',
    thDate: 'PERIOD',
    thRepo: 'REPOSITORY',
    thDesc: 'DESCRIPTION',
    thStack: 'STACK',
    thAction: 'ACTION',
    filterAll: 'ALL (22)',
    searchPlaceholder: 'Filter repo or stack...',
    btnInspect: 'INSPECT',
    contactEyebrow: '04 // DIRECT CHANNEL & PRIVATE FEEDBACK',
    contactTitle: 'Initiate Transmission',
    contactLead:
      'Available for internships, Full-Stack / Frontend / Mobile engineering roles, and production software builds. Reach out directly below:',
    copyBtn: '[ COPY ]',
    copiedBtn: '[ COPIED ✓ ]',
    locLabel: 'BASE LOCATION',
    feedbackTitle: 'Send Private Feedback',
    fbPrivateNote: 'Your message is strictly private and readable only by Muhammad Irham Bachtiar.',
    fbName: 'NAME',
    fbRole: 'ROLE / ORG (OPTIONAL)',
    fbRating: 'PORTFOLIO RATING',
    fbMessage: 'MESSAGE / FEEDBACK',
    fbSubmit: '[ TRANSMIT MESSAGE ]',
    docFeatures: 'KEY HIGHLIGHTS & FEATURES',
    docArch: 'ARCHITECTURE & STACK',
    openGithub: '[ OPEN GITHUB REPOSITORY ↗ ]',
    focusArtifact: '[ LOAD IN 3D VAULT ]',
    adminLoginNote: 'Owner authentication is required to read and manage private inbox messages.',
  },
};

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

// =========================================================================
// 1. MOUNT PERSISTENT 3D CRYSTAL ARTIFACT VAULT STAGE
// =========================================================================
const vaultCanvas = document.getElementById('vault-gl');
const vault = createCrystalVault(vaultCanvas, FEATURED_PROJECTS, {
  initialIndex: activeIndex,
  initialExploded,
  reducedMotion: REDUCED,
});

// =========================================================================
// 2. HUD SPEC, TELEMETRY & ARTIFACT NAVIGATOR RENDERING
// =========================================================================
const specIdEl = document.getElementById('spec-id');
const specRepoEl = document.getElementById('spec-repo');
const specThumbImg = document.getElementById('spec-thumb-img');
const specBadgeEl = document.getElementById('spec-badge');
const specTitleEl = document.getElementById('spec-title');
const specSummaryEl = document.getElementById('spec-summary');
const specStackEl = document.getElementById('spec-stack');
const specGithubEl = document.getElementById('btn-spec-github');
const navCounterEl = document.getElementById('nav-counter-val');
const navStepBarsEl = document.getElementById('nav-step-bars');

const telCodenameEl = document.getElementById('tel-codename');
const telVerticesEl = document.getElementById('tel-vertices');
const telEdgesEl = document.getElementById('tel-edges');
const telShaderEl = document.getElementById('tel-shader');
const telModeEl = document.getElementById('tel-mode');
const btnExplodeEl = document.getElementById('btn-explode');
const stageCamEl = document.getElementById('stage-cam-readout');
const stageStatusEl = document.getElementById('stage-status-label');

function renderActiveArtifactHUD() {
  const proj = FEATURED_PROJECTS[activeIndex];
  const idxNum = pad2(activeIndex + 1);
  const totalNum = pad2(FEATURED_PROJECTS.length);

  specIdEl.textContent = `ARTIFACT // ${idxNum}`;
  specRepoEl.textContent = proj.repoName;
  specThumbImg.src = proj.image;
  specThumbImg.alt = proj.title[lang];
  specBadgeEl.textContent = proj.badge[lang];
  specTitleEl.textContent = proj.title[lang];
  specSummaryEl.textContent = proj.summary[lang];
  specStackEl.innerHTML = proj.stack
    .slice(0, 5)
    .map((s) => `<span class="mono-chip">${escapeHtml(s)}</span>`)
    .join('');
  specGithubEl.href = proj.url;

  navCounterEl.textContent = `${idxNum} / ${totalNum}`;
  navStepBarsEl.innerHTML = FEATURED_PROJECTS.map(
    (p, i) => `
      <button
        type="button"
        role="tab"
        class="step-bar-btn"
        data-step-idx="${i}"
        aria-selected="${i === activeIndex}"
        title="${pad2(i + 1)} · ${escapeHtml(p.repoName)}"
      >
        <span class="step-bar-num">${pad2(i + 1)}</span>
        <span class="step-bar-track"></span>
      </button>`,
  ).join('');

  navStepBarsEl.querySelectorAll('[data-step-idx]').forEach((btn) => {
    btn.addEventListener('click', () => selectArtifact(Number(btn.dataset.stepIdx)));
  });

  renderTelemetryHUD(vault.getTelemetry());
}

function renderTelemetryHUD(t) {
  const ui = UI_TEXT[lang];
  telCodenameEl.textContent = t.codename;
  telVerticesEl.textContent = `${t.vertices.toLocaleString('en-US')} VTX`;
  telEdgesEl.textContent = `${t.edges.toLocaleString('en-US')} EDG`;
  telShaderEl.textContent = t.shader;

  if (t.exploded) {
    telModeEl.textContent = ui.modeExploded;
    telModeEl.classList.add('is-hot');
    stageStatusEl.textContent = 'VAULT_STAGE // SHELL_EXPLODED';
  } else if (t.hovered) {
    telModeEl.textContent = ui.modeHover;
    telModeEl.classList.add('is-hot');
    stageStatusEl.textContent = 'VAULT_STAGE // INSPECT_HOVER';
  } else {
    telModeEl.textContent = ui.modeIdle;
    telModeEl.classList.remove('is-hot');
    stageStatusEl.textContent = 'VAULT_STAGE // ACTIVE';
  }

  btnExplodeEl.setAttribute('aria-pressed', String(t.exploded));
  btnExplodeEl.textContent = t.exploded ? ui.explodeOn : ui.explodeOff;
  stageCamEl.textContent = `AZ ${t.azimuthDeg}° · EL ${t.elevationDeg}°`;
}

vault.onStateChange((telemetry) => {
  renderTelemetryHUD(telemetry);
});

// Lightweight camera angle telemetry ticker
setInterval(() => {
  if (document.hidden) return;
  const t = vault.getTelemetry();
  stageCamEl.textContent = `AZ ${t.azimuthDeg}° · EL ${t.elevationDeg}°`;
}, 200);

function selectArtifact(nextIdx) {
  const total = FEATURED_PROJECTS.length;
  activeIndex = ((nextIdx % total) + total) % total;
  vault.setArtifact(activeIndex);
  renderActiveArtifactHUD();
}

document.getElementById('btn-prev').addEventListener('click', () => selectArtifact(activeIndex - 1));
document.getElementById('btn-next').addEventListener('click', () => selectArtifact(activeIndex + 1));

btnExplodeEl.addEventListener('click', () => {
  vault.setExploded(!vault.getExploded());
});

document.getElementById('btn-reset-view').addEventListener('click', () => {
  vault.resetView();
});

document.getElementById('btn-inspect-case').addEventListener('click', () => {
  openCaseStudySheet(FEATURED_PROJECTS[activeIndex].repoName);
});

document.getElementById('spec-thumb-btn').addEventListener('click', () => {
  openCaseStudySheet(FEATURED_PROJECTS[activeIndex].repoName);
});

// =========================================================================
// 3. ARCHITECTURAL SLIDE-OVER DRAWERS (ZERO PAGE RELOAD)
// =========================================================================
const drawerScrim = document.getElementById('drawer-scrim');
const drawerEls = {
  case: document.getElementById('drawer-case'),
  bio: document.getElementById('drawer-bio'),
  index: document.getElementById('drawer-index'),
  contact: document.getElementById('drawer-contact'),
};
const navTriggers = [...document.querySelectorAll('.nav-trigger[data-drawer]')];

function setActiveDrawer(name) {
  activeDrawer = name;
  Object.entries(drawerEls).forEach(([key, el]) => {
    el.hidden = key !== name;
  });
  drawerScrim.hidden = name === 'vault';

  navTriggers.forEach((btn) => {
    const isMatch = btn.dataset.drawer === (name === 'case' ? 'vault' : name);
    btn.classList.toggle('is-active', isMatch);
    btn.setAttribute('aria-pressed', String(isMatch));
  });
}

navTriggers.forEach((btn) => {
  btn.addEventListener('click', () => {
    const target = btn.dataset.drawer;
    if (target === activeDrawer && target !== 'vault') {
      setActiveDrawer('vault');
    } else {
      setActiveDrawer(target);
    }
  });
});

document.getElementById('btn-home').addEventListener('click', () => {
  setActiveDrawer('vault');
  vault.resetView();
});

drawerScrim.addEventListener('click', () => setActiveDrawer('vault'));
document.querySelectorAll('[data-close-drawer]').forEach((btn) => {
  btn.addEventListener('click', () => setActiveDrawer('vault'));
});

// ---- Case Study Inspection Sheet (works for both 6 Featured & all 22 Repos)
let currentInspectedRepo = null;

function openCaseStudySheet(repoName) {
  const repo = REPO_MAP.get(repoName);
  const featured = FEATURED_BY_REPO.get(repoName);
  if (!repo && !featured) return;

  currentInspectedRepo = repoName;
  const ui = UI_TEXT[lang];
  const featItem = featured?.item;

  const title = featItem ? featItem.title[lang] : repo.name;
  const meta = repo
    ? `SPECIFICATION // ${repo.language.toUpperCase()} · ${repo.date.toUpperCase()} · ${repo.name}`
    : `SPECIFICATION // ${featItem.repoName}`;
  const imgSrc = featItem?.image || repo.image;
  const mobileOverlay = featItem?.mobileOverlay || '';
  const summary = featItem ? featItem.summary[lang] : repo.desc[lang];
  const highlights = featItem ? featItem.highlights[lang] : repo.features[lang];
  const architecture = repo ? repo.architecture[lang] : summary;
  const stack = featItem ? featItem.stack : repo.stack;
  const url = featItem ? featItem.url : repo.url;

  document.getElementById('case-sheet-meta').textContent = meta;
  document.getElementById('case-sheet-title').textContent = title;

  document.getElementById('case-sheet-body').innerHTML = `
    <div class="case-media-stage">
      <img class="case-hero-img" src="${imgSrc}" alt="${escapeHtml(title)}" />
      ${
        mobileOverlay
          ? `<img class="case-pip-img" src="${mobileOverlay}" alt="Mobile client UI" />`
          : ''
      }
    </div>
    <p class="case-lead-copy">${escapeHtml(summary)}</p>
    <div class="case-spec-grid">
      <div class="spec-box">
        <h4>${ui.docFeatures}</h4>
        <ul>${highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}</ul>
      </div>
      <div class="spec-box">
        <h4>${ui.docArch}</h4>
        <p>${escapeHtml(architecture)}</p>
        <div class="chip-wrap">
          ${stack.map((s) => `<span class="mono-chip mono-chip-ice">${escapeHtml(s)}</span>`).join('')}
        </div>
      </div>
    </div>
    <div class="case-footer-actions">
      ${
        featured
          ? `<button id="btn-case-load3d" class="hud-btn hud-btn-ghost" type="button">${ui.focusArtifact}</button>`
          : ''
      }
      <a class="hud-btn hud-btn-primary" href="${url}" target="_blank" rel="noopener noreferrer">${ui.openGithub}</a>
    </div>
  `;

  const load3dBtn = document.getElementById('btn-case-load3d');
  if (load3dBtn && featured) {
    load3dBtn.addEventListener('click', () => {
      selectArtifact(featured.index);
      setActiveDrawer('vault');
    });
  }

  setActiveDrawer('case');
}

// =========================================================================
// 4. RENDER STATIC DRAWER CONTENT & BILINGUAL SYNC (ID / EN)
// =========================================================================
function renderBioDrawer() {
  document.getElementById('bio-role-line').textContent = `${PROFILE.role[lang]} · ${PROFILE.location}`;
  document.getElementById('bio-status-tag').textContent = PROFILE.status[lang];
  document.getElementById('bio-about-copy').textContent = PROFILE.about[lang];

  document.getElementById('bio-kpi-strip').innerHTML = PROFILE.stats
    .map(
      (s) => `
      <div class="kpi-cell">
        <strong>${escapeHtml(s.value)}</strong>
        <span>${escapeHtml(s.label[lang])}</span>
      </div>`,
    )
    .join('');

  document.getElementById('bio-skills-grid').innerHTML = SKILL_GROUPS.map(
    (sg) => `
      <article class="skill-module">
        <h3>${escapeHtml(sg.title[lang])}</h3>
        <p>${escapeHtml(sg.desc[lang])}</p>
        <div class="chip-wrap">
          ${sg.items.map((it) => `<span class="mono-chip">${escapeHtml(it)}</span>`).join('')}
        </div>
      </article>`,
  ).join('');

  document.getElementById('bio-timeline-list').innerHTML = TIMELINE.map(
    (tm) => `
      <article class="timeline-entry">
        <div class="timeline-top">
          <span class="timeline-period">${escapeHtml(tm.period)}</span>
          <span class="timeline-org">${escapeHtml(tm.org)}</span>
        </div>
        <h3>${escapeHtml(tm.role[lang])}</h3>
        <p>${escapeHtml(tm.desc[lang])}</p>
        <div class="chip-wrap">
          ${tm.tags.map((tg) => `<span class="mono-chip mono-chip-ice">${escapeHtml(tg)}</span>`).join('')}
        </div>
      </article>`,
  ).join('');
}

function renderIndexTable() {
  const ui = UI_TEXT[lang];
  const q = document.getElementById('index-search').value.trim().toLowerCase();

  const rows = ALL_REPOS.filter((r) => {
    const catOk = currentCat === 'all' || r.category === currentCat;
    if (!catOk) return false;
    if (!q) return true;
    const hay = `${r.name} ${r.language} ${r.stack.join(' ')} ${r.desc[lang]}`.toLowerCase();
    return hay.includes(q);
  });

  const tbody = document.getElementById('index-tbody');
  tbody.innerHTML = rows
    .map(
      (r) => `
      <tr data-row-repo="${escapeHtml(r.name)}">
        <td class="td-date">${escapeHtml(r.date)}</td>
        <td class="td-repo">
          <strong>${escapeHtml(r.name)}</strong>
          ${r.stars > 0 ? `<span class="mono-chip mono-chip-ice" style="margin-left:6px">★ ${r.stars}</span>` : ''}
        </td>
        <td class="td-desc">${escapeHtml(r.desc[lang])}</td>
        <td>
          <div class="td-stack">
            ${r.stack.map((s) => `<span class="mono-chip">${escapeHtml(s)}</span>`).join('')}
          </div>
        </td>
        <td class="td-actions">
          <button class="hud-btn hud-btn-ghost hud-btn-xs" type="button" data-open-repo="${escapeHtml(r.name)}">${ui.btnInspect}</button>
          <a class="hud-btn hud-btn-primary hud-btn-xs" href="${r.url}" target="_blank" rel="noopener noreferrer" data-ext-link="1">GH ↗</a>
        </td>
      </tr>`,
    )
    .join('');

  tbody.querySelectorAll('tr[data-row-repo]').forEach((tr) => {
    tr.addEventListener('click', (e) => {
      if (e.target.closest('[data-ext-link]')) return;
      openCaseStudySheet(tr.dataset.rowRepo);
    });
  });
}

function renderAllLanguage() {
  const ui = UI_TEXT[lang];
  document.documentElement.lang = lang;
  document.getElementById('lang-label').textContent = lang.toUpperCase();
  document.getElementById('lang-alt').textContent = lang === 'id' ? 'EN' : 'ID';

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n;
    if (ui[key]) el.textContent = ui[key];
  });

  document.getElementById('contact-lead').textContent = ui.contactLead;
  document.getElementById('index-search').placeholder = ui.searchPlaceholder;
  const allBtn = document.querySelector('#index-filters [data-cat="all"]');
  if (allBtn) allBtn.textContent = ui.filterAll;

  renderActiveArtifactHUD();
  renderBioDrawer();
  renderIndexTable();

  if (activeDrawer === 'case' && currentInspectedRepo) {
    openCaseStudySheet(currentInspectedRepo);
  }
}

document.getElementById('btn-lang').addEventListener('click', () => {
  lang = lang === 'id' ? 'en' : 'id';
  renderAllLanguage();
});

// Index Drawer Filter & Search
document.querySelectorAll('#index-filters button').forEach((btn) => {
  btn.addEventListener('click', () => {
    currentCat = btn.dataset.cat;
    document.querySelectorAll('#index-filters button').forEach((b) => {
      b.setAttribute('aria-selected', String(b === btn));
    });
    renderIndexTable();
  });
});
document.getElementById('index-search').addEventListener('input', renderIndexTable);

// Copy Direct Email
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
// 5. PRIVATE SUPABASE FEEDBACK FORM (WRITE-ONLY)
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
  feedbackStatus.textContent = lang === 'id' ? 'MENGIRIM...' : 'TRANSMITTING...';
  const { error } = await submitFeedback({ name, role, rating: selectedRating, message });
  feedbackSubmitBtn.disabled = false;

  if (error) {
    feedbackStatus.classList.add('is-error');
    feedbackStatus.textContent = lang === 'id' ? 'Gagal mengirim pesan. Coba lagi.' : 'Transmission failed. Retry.';
    return;
  }
  feedbackForm.reset();
  updateStarsUI(5);
  feedbackStatus.textContent =
    lang === 'id' ? '✓ Pesan privat terkirim ke Irham.' : '✓ Private transmission delivered.';
});

// =========================================================================
// 6. PRIVATE OWNER ADMIN INBOX MODAL (NEVER PREFILL OR EXPOSE ADMIN EMAIL)
// =========================================================================
const adminModal = document.getElementById('admin-modal');
const adminLoginForm = document.getElementById('admin-login-form');
const adminEmailInput = document.getElementById('admin-email');
const adminPassInput = document.getElementById('admin-pass');
const adminLoginStatus = document.getElementById('admin-login-status');
const adminInboxView = document.getElementById('admin-inbox-view');
const adminList = document.getElementById('admin-feedback-list');
const adminTotal = document.getElementById('admin-total');
const adminAvg = document.getElementById('admin-avg');

async function loadAdminInbox() {
  adminList.innerHTML = '<p class="admin-note">LOADING INBOX...</p>';
  const { data, error } = await fetchAdminFeedback(100);
  if (error) {
    adminList.innerHTML =
      '<p class="admin-note" style="color:#fb7185">Gagal membaca feedback. Pastikan policy Owner Read aktif di Supabase.</p>';
    return;
  }
  adminTotal.textContent = String(data.length);
  const avg = data.length ? (data.reduce((s, r) => s + (r.rating || 5), 0) / data.length).toFixed(1) : '0.0';
  adminAvg.textContent = `${avg} ★`;

  if (!data.length) {
    adminList.innerHTML = '<p class="admin-note">Belum ada pesan masuk.</p>';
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
        <article class="admin-fb-card">
          <div class="admin-fb-head">
            <div>
              <span class="admin-fb-author">${escapeHtml(item.name)}</span>
              ${item.role ? `<span class="admin-fb-role">· ${escapeHtml(item.role)}</span>` : ''}
            </div>
            <div style="display:flex;align-items:center;gap:10px">
              <span class="admin-fb-stars">${stars}</span>
              <button class="hud-btn hud-btn-ghost hud-btn-xs" type="button" data-del-fb="${escapeHtml(item.id)}" style="color:#fb7185">DEL</button>
            </div>
          </div>
          <p class="admin-fb-msg">${escapeHtml(item.message)}</p>
          <div class="admin-fb-date">${dt}</div>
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
  // Never prefill email or password
  adminEmailInput.value = '';
  adminPassInput.value = '';
  adminModal.hidden = false;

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
}

adminLoginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  adminLoginStatus.classList.remove('is-error');
  adminLoginStatus.textContent = 'AUTHENTICATING...';
  const email = adminEmailInput.value.trim();
  const pass = adminPassInput.value;
  const { error } = await adminSignIn(email, pass);
  if (error) {
    adminLoginStatus.classList.add('is-error');
    adminLoginStatus.textContent = 'Invalid admin credentials.';
    return;
  }
  adminPassInput.value = '';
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
  adminEmailInput.value = '';
  adminPassInput.value = '';
  adminInboxView.hidden = true;
  adminLoginForm.hidden = false;
});

if (params.has('admin') || location.pathname.replace(/\/+$/, '').endsWith('/admin')) {
  openAdminModal();
}

// =========================================================================
// 7. KEYBOARD SHORTCUTS (LEFT/RIGHT ARROWS, CTRL+SHIFT+A, ESCAPE)
// =========================================================================
addEventListener('keydown', (e) => {
  if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'a') {
    e.preventDefault();
    adminModal.hidden ? openAdminModal() : closeAdminModal();
    return;
  }

  if (e.key === 'Escape') {
    if (!adminModal.hidden) closeAdminModal();
    else if (activeDrawer !== 'vault') setActiveDrawer('vault');
    return;
  }

  // Ignore artifact navigation when typing in inputs or when a drawer/modal is open
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || !adminModal.hidden || activeDrawer !== 'vault') {
    return;
  }

  if (e.key === 'ArrowLeft') {
    e.preventDefault();
    selectArtifact(activeIndex - 1);
  } else if (e.key === 'ArrowRight') {
    e.preventDefault();
    selectArtifact(activeIndex + 1);
  }
});

// Initial Render
renderAllLanguage();
window.__app = {
  vault,
  selectArtifact,
  openCaseStudySheet,
  setActiveDrawer,
  ALL_REPOS,
  FEATURED_PROJECTS,
};
