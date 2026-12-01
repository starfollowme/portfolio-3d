import './style.css';
import { createAsciiStage } from './three/asciiStage.js';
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

const VALID_MODES = ['ascii', 'chrome', 'wireframe'];
const VALID_SHAPES = ['torus', 'mobius', 'icosa'];

let lang = params.get('lang') === 'en' ? 'en' : 'id';
let currentMode = VALID_MODES.includes(params.get('mode')) ? params.get('mode') : 'ascii';
let currentShape = VALID_SHAPES.includes(params.get('shape')) ? params.get('shape') : 'torus';
let currentCat = 'all';

const PIPELINE_META = {
  ascii: {
    label: 'LIVE_ASCII_GLSL',
    spec: 'CELL 10×15PX · GLYPHS 10',
  },
  chrome: {
    label: 'PBR_LIQUID_CHROME',
    spec: 'METAL 1.0 · IRIDESCENCE 0.92',
  },
  wireframe: {
    label: 'BLUEPRINT_WIREFRAME',
    spec: 'EDGES + VERTEX POINTS',
  },
};

const UI_TEXT = {
  id: {
    navWorks: 'WORKS',
    navStack: 'STACK',
    navArchive: 'ARCHIVE [22]',
    navContact: 'CONTACT',
    ctaWorks: '01 / KARYA UNGGULAN',
    ctaArchive: 'INDEX [22] →',
    dragHint: 'DRAG TO ORBIT',
    geometryLabel: 'GEOMETRY',
    sec01Num: '01 // SELECTED WORKS',
    sec01Title: 'Proyek Unggulan Web & Mobile',
    sec01Desc:
      'Enam studi kasus pilihan dari 22 repositori publik — mencakup ekosistem absensi lintas platform, marketplace, web interaktif, dan aplikasi mobile.',
    sec02Num: '02 // CAPABILITIES, BIO & TIMELINE',
    sec02Title: 'Arsitektur, Stack & Rekam Jejak',
    sec02Desc:
      'Fokus membangun perangkat lunak end-to-end dengan disiplin struktur data, REST API bersih, serta antarmuka web & mobile siap produksi.',
    timelineEyebrow: 'CHRONOLOGY // 2024 — 2026',
    sec03Num: '03 // REPOSITORY INDEX [22]',
    sec03Title: 'Katalog Lengkap 22 Repositori GitHub',
    sec03Desc:
      'Filter berdasarkan domain atau cari nama repo & stack. Klik baris mana saja untuk membuka dokumentasi fitur dan arsitekturnya.',
    thDate: 'PERIODE',
    thRepo: 'REPOSITORI',
    thDesc: 'DESKRIPSI',
    thStack: 'STACK',
    thAction: 'AKSI',
    sec04Num: '04 // CONTACT & PRIVATE INBOX',
    sec04Title: 'Mari Bangun Produk Berikutnya Bersama.',
    sec04Desc:
      'Terbuka untuk peluang Full-Stack, Frontend, maupun Mobile Developer (magang, full-time, atau kolaborasi freelance).',
    copyBtn: 'COPY',
    copiedBtn: 'COPIED ✓',
    locLabel: '03 / DOMISILI',
    responseNote: 'Biasanya merespons dalam < 24 jam via Email atau Private Inbox.',
    feedbackTitle: 'Kirim Masukan atau Pesan Privat',
    fbPrivateNote: 'Pesan bersifat privat dan hanya dapat dibaca oleh Muhammad Irham Bachtiar.',
    fbName: 'NAMA',
    fbRole: 'PERAN / INSTANSI (OPSIONAL)',
    fbRating: 'RATING PORTOFOLIO',
    fbMessage: 'PESAN / MASUKAN',
    fbSubmit: 'KIRIM PESAN PRIVAT',
    adminLoginNote: 'Autentikasi akun owner untuk membaca dan mengelola pesan feedback masuk.',
    searchPlaceholder: 'CARI NAMA REPO ATAU STACK...',
    btnDetails: 'ARCHITECTURE DOCS',
    btnDocsShort: 'DOCS',
    btnGithub: 'GITHUB ↗',
    docFeatures: 'Fitur Utama',
    docArch: 'Arsitektur & Stack',
    openGithub: 'BUKA REPOSITORI GITHUB ↗',
    filterAll: 'ALL [22]',
    roleText: 'FULL-STACK WEB & MOBILE ENGINEER',
  },
  en: {
    navWorks: 'WORKS',
    navStack: 'STACK',
    navArchive: 'ARCHIVE [22]',
    navContact: 'CONTACT',
    ctaWorks: '01 / SELECTED WORKS',
    ctaArchive: 'INDEX [22] →',
    dragHint: 'DRAG TO ORBIT',
    geometryLabel: 'GEOMETRY',
    sec01Num: '01 // SELECTED WORKS',
    sec01Title: 'Featured Web & Mobile Builds',
    sec01Desc:
      'Six flagship case studies selected from 22 public repositories — spanning cross-platform attendance, marketplaces, interactive web apps, and mobile clients.',
    sec02Num: '02 // CAPABILITIES, BIO & TIMELINE',
    sec02Title: 'Architecture, Stack & Track Record',
    sec02Desc:
      'Focused on shipping complete systems end-to-end: relational schemas, clean Laravel REST APIs, modern Next.js/TypeScript UIs, and Flutter/Kotlin mobile apps.',
    timelineEyebrow: 'CHRONOLOGY // 2024 — 2026',
    sec03Num: '03 // REPOSITORY INDEX [22]',
    sec03Title: 'Complete 22-Repository GitHub Index',
    sec03Desc:
      'Filter by engineering domain or search by repository name & stack. Click any row to inspect feature notes and architecture.',
    thDate: 'PERIOD',
    thRepo: 'REPOSITORY',
    thDesc: 'DESCRIPTION',
    thStack: 'STACK',
    thAction: 'ACTION',
    sec04Num: '04 // CONTACT & PRIVATE INBOX',
    sec04Title: 'Let’s Build Your Next Product Together.',
    sec04Desc:
      'Open to Full-Stack, Frontend, and Mobile Developer opportunities across internships, full-time roles, and freelance collaborations.',
    copyBtn: 'COPY',
    copiedBtn: 'COPIED ✓',
    locLabel: '03 / LOCATION',
    responseNote: 'Typically responds within 24 hours via Email or Private Inbox.',
    feedbackTitle: 'Send Private Feedback or Inquiry',
    fbPrivateNote: 'Strictly private — readable only by Muhammad Irham Bachtiar.',
    fbName: 'NAME',
    fbRole: 'ROLE / COMPANY (OPTIONAL)',
    fbRating: 'PORTFOLIO RATING',
    fbMessage: 'MESSAGE / FEEDBACK',
    fbSubmit: 'SEND PRIVATE MESSAGE',
    adminLoginNote: 'Authenticate with the owner account to read and manage incoming private feedback.',
    searchPlaceholder: 'SEARCH REPO OR STACK...',
    btnDetails: 'ARCHITECTURE DOCS',
    btnDocsShort: 'DOCS',
    btnGithub: 'GITHUB ↗',
    docFeatures: 'Key Features',
    docArch: 'Architecture & Stack',
    openGithub: 'OPEN GITHUB REPOSITORY ↗',
    filterAll: 'ALL [22]',
    roleText: 'FULL-STACK WEB & MOBILE ENGINEER',
  },
};

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// =========================================================================
// 1. MOUNT LIVE GPU MULTI-MODE SHADER STAGE (ASCII / CHROME / WIREFRAME)
// =========================================================================
const stageCanvas = document.getElementById('shader-stage');
const hudPipelineEl = document.getElementById('hud-pipeline');
const hudTelemetryEl = document.getElementById('hud-telemetry');

let lastFps = 60;

function updateShaderHud(mode, fps = lastFps) {
  const meta = PIPELINE_META[mode] || PIPELINE_META.ascii;
  if (hudPipelineEl) hudPipelineEl.textContent = meta.label;
  if (hudTelemetryEl) hudTelemetryEl.textContent = `${meta.spec} · ${fps} FPS`;

  document.querySelectorAll('[data-render-mode]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.renderMode === mode));
  });
  document.querySelectorAll('[data-shape]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.shape === currentShape));
  });
}

const stage = createAsciiStage(stageCanvas, {
  initialMode: currentMode,
  initialShape: currentShape,
  reducedMotion: REDUCED,
  onTelemetry: ({ fps, mode }) => {
    lastFps = fps;
    updateShaderHud(mode, fps);
  },
});

stage.attachDragZone(document.getElementById('hero-stage-zone'));

function setRenderMode(nextMode, syncUrl = true) {
  if (!VALID_MODES.includes(nextMode)) return;
  currentMode = nextMode;
  stage.setMode(nextMode);
  updateShaderHud(nextMode, lastFps);
  if (syncUrl) {
    const nextUrl = new URL(location.href);
    nextUrl.searchParams.set('mode', nextMode);
    history.replaceState(null, '', nextUrl);
  }
}

function setSculptureShape(nextShape) {
  if (!VALID_SHAPES.includes(nextShape)) return;
  currentShape = nextShape;
  stage.setShape(nextShape);
  updateShaderHud(currentMode, lastFps);
}

document.querySelectorAll('[data-render-mode]').forEach((btn) => {
  btn.addEventListener('click', () => setRenderMode(btn.dataset.renderMode));
});

document.querySelectorAll('[data-shape]').forEach((btn) => {
  btn.addEventListener('click', () => setSculptureShape(btn.dataset.shape));
});

// Scroll parallax & readability attenuation for fixed WebGL canvas
function syncScroll() {
  const heroH = Math.max(window.innerHeight, 600);
  const progress = Math.min(1, Math.max(0, window.scrollY / (heroH * 1.15)));
  stage.setScrollProgress(progress);
}
window.addEventListener('scroll', syncScroll, { passive: true });
syncScroll();
updateShaderHud(currentMode, 60);

// =========================================================================
// 2. RENDER EDITORIAL PORTFOLIO SECTIONS
// =========================================================================
function renderPage() {
  const t = UI_TEXT[lang];
  document.documentElement.lang = lang;

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n;
    if (t[key]) el.textContent = t[key];
  });

  document.getElementById('hero-status').textContent = PROFILE.status[lang].toUpperCase();
  document.getElementById('hero-role').textContent = t.roleText;
  document.getElementById('hero-lead').innerHTML =
    lang === 'id'
      ? 'Merancang sistem aplikasi utuh dari skema database &amp; REST API <strong>Laravel</strong> hingga antarmuka web modern <strong>Next.js / TypeScript</strong> dan aplikasi mobile <strong>Flutter &amp; Kotlin</strong>.'
      : 'Engineering production-ready software end-to-end — from relational schemas &amp; <strong>Laravel</strong> REST APIs to modern <strong>Next.js / TypeScript</strong> web interfaces and <strong>Flutter &amp; Kotlin</strong> mobile apps.';

  document.getElementById('hero-stats').innerHTML = PROFILE.stats
    .map(
      (s) => `
      <div class="metric-cell">
        <strong>${s.value}</strong>
        <span>${s.label[lang]}</span>
      </div>`,
    )
    .join('');

  document.getElementById('about-text').textContent = PROFILE.about[lang];

  // Section 01 — Selected Works (6 Featured Projects)
  const featuredEl = document.getElementById('featured-grid');
  featuredEl.innerHTML = FEATURED_PROJECTS.map((item, idx) => {
    const num = String(idx + 1).padStart(2, '0');
    return `
      <article class="work-card">
        <div class="work-card-bar">
          <div>
            <span class="work-num">${num} /</span>
            <span class="work-repo-slug">${escapeHtml(item.repoName)}</span>
          </div>
          <span class="work-badge">${escapeHtml(item.badge[lang])}</span>
        </div>

        <div class="work-media">
          <img class="work-shot" src="${item.image}" alt="${escapeHtml(item.title[lang])}" loading="lazy" />
          ${
            item.mobileOverlay
              ? `<img class="work-mobile-pip" src="${item.mobileOverlay}" alt="Mobile UI preview" loading="lazy" />`
              : ''
          }
        </div>

        <div class="work-body">
          <h3>${escapeHtml(item.title[lang])}</h3>
          <p class="work-summary">${escapeHtml(item.summary[lang])}</p>
          <ul class="work-highlights">
            ${item.highlights[lang].map((h) => `<li>${escapeHtml(h)}</li>`).join('')}
          </ul>
          <div class="work-tags">
            ${item.stack.map((st) => `<span class="tag-chip">${escapeHtml(st)}</span>`).join('')}
          </div>
          <div class="work-actions">
            <button class="btn-outline btn-sm" type="button" data-open-doc="${escapeHtml(item.repoName)}">${t.btnDetails}</button>
            <a class="inline-mono-link" href="${item.url}" target="_blank" rel="noopener noreferrer">${t.btnGithub}</a>
          </div>
        </div>
      </article>`;
  }).join('');

  featuredEl.querySelectorAll('[data-open-doc]').forEach((btn) => {
    btn.addEventListener('click', () => openProjectModal(btn.dataset.openDoc));
  });

  // Section 02 — 4 Tech Stack Columns
  document.getElementById('skills-grid').innerHTML = SKILL_GROUPS.map((sg, idx) => {
    const num = String(idx + 1).padStart(2, '0');
    return `
      <article class="stack-col">
        <div class="stack-col-head">
          <span class="stack-col-idx">STACK // ${num}</span>
        </div>
        <h3>${escapeHtml(sg.title[lang])}</h3>
        <p>${escapeHtml(sg.desc[lang])}</p>
        <div class="stack-list">
          ${sg.items.map((it) => `<span class="tag-chip">${escapeHtml(it)}</span>`).join('')}
        </div>
      </article>`;
  }).join('');

  // Section 02 — 4 Timeline Rows
  document.getElementById('timeline-list').innerHTML = TIMELINE.map(
    (tm) => `
      <article class="timeline-row">
        <div>
          <span class="tl-period">${escapeHtml(tm.period)}</span>
          <span class="tl-org">${escapeHtml(tm.org)}</span>
        </div>
        <div class="tl-main">
          <h3>${escapeHtml(tm.role[lang])}</h3>
          <p>${escapeHtml(tm.desc[lang])}</p>
        </div>
        <div class="tl-tags">
          ${tm.tags.map((tg) => `<span class="tag-chip">${escapeHtml(tg)}</span>`).join('')}
        </div>
      </article>`,
  ).join('');

  const allFilterBtn = document.querySelector('#archive-filters [data-cat="all"]');
  if (allFilterBtn) allFilterBtn.textContent = t.filterAll;
  document.getElementById('archive-search').placeholder = t.searchPlaceholder;

  renderArchiveTable();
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

  const countEl = document.getElementById('archive-count');
  if (countEl) countEl.textContent = `${rows.length}/${ALL_REPOS.length}`;

  const tbody = document.getElementById('archive-tbody');
  tbody.innerHTML = rows
    .map((r, idx) => {
      const num = String(idx + 1).padStart(2, '0');
      return `
      <tr data-row-repo="${escapeHtml(r.name)}">
        <td class="col-idx">${num}</td>
        <td class="td-date">${escapeHtml(r.date)}</td>
        <td class="td-repo">
          <span>${escapeHtml(r.name)}</span>
          ${r.stars > 0 ? `<span class="star-pill">★ ${r.stars}</span>` : ''}
        </td>
        <td class="td-desc">${escapeHtml(r.desc[lang])}</td>
        <td>
          <div class="td-stack">
            ${r.stack.map((s) => `<span class="tag-chip">${escapeHtml(s)}</span>`).join('')}
          </div>
        </td>
        <td class="td-actions">
          <button class="btn-outline btn-sm" type="button" data-doc-btn="${escapeHtml(r.name)}">${t.btnDocsShort}</button>
          <a class="inline-mono-link" href="${r.url}" target="_blank" rel="noopener noreferrer" data-ext-link="1">${t.btnGithub}</a>
        </td>
      </tr>`;
    })
    .join('');

  tbody.querySelectorAll('tr[data-row-repo]').forEach((tr) => {
    tr.addEventListener('click', (e) => {
      if (e.target.closest('[data-ext-link]')) return;
      openProjectModal(tr.dataset.rowRepo);
    });
  });
}

// Filter & Search Listeners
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

// Language Toggle & Copy Email
document.getElementById('btn-lang').addEventListener('click', () => {
  lang = lang === 'id' ? 'en' : 'id';
  renderPage();
});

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
// 3. PROJECT ARCHITECTURE MODAL
// =========================================================================
const projectModal = document.getElementById('project-modal');

function openProjectModal(repoName) {
  const r = REPO_MAP.get(repoName);
  if (!r) return;
  const t = UI_TEXT[lang];
  document.getElementById('project-modal-meta').textContent = `${r.language.toUpperCase()} // ${r.date.toUpperCase()}`;
  document.getElementById('project-modal-title').textContent = r.name;

  document.getElementById('project-modal-body').innerHTML = `
    <img class="doc-hero-img" src="${r.image}" alt="${escapeHtml(r.name)}" />
    <p style="margin:0;color:var(--ink-soft);font-size:14.5px">${escapeHtml(r.desc[lang])}</p>
    <div class="doc-grid">
      <div class="doc-box">
        <h4>${t.docFeatures}</h4>
        <ul>${r.features[lang].map((f) => `<li>${escapeHtml(f)}</li>`).join('')}</ul>
      </div>
      <div class="doc-box">
        <h4>${t.docArch}</h4>
        <p>${escapeHtml(r.architecture[lang])}</p>
        <div class="work-tags" style="margin-top:14px;margin-bottom:0">
          ${r.stack.map((s) => `<span class="tag-chip">${escapeHtml(s)}</span>`).join('')}
        </div>
      </div>
    </div>
    <div style="display:flex;justify-content:flex-end">
      <a class="btn-solid btn-sm" href="${r.url}" target="_blank" rel="noopener noreferrer">${t.openGithub}</a>
    </div>
  `;
  projectModal.hidden = false;
}

function closeProjectModal() {
  projectModal.hidden = true;
}

document.getElementById('btn-close-project').addEventListener('click', closeProjectModal);
document.getElementById('project-backdrop').addEventListener('click', closeProjectModal);

// =========================================================================
// 4. PRIVATE SUPABASE FEEDBACK FORM (WRITE-ONLY)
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
    lang === 'id' ? '✓ Pesan privat berhasil dikirim ke Irham!' : '✓ Private message delivered!';
});

// =========================================================================
// 5. OWNER ADMIN INBOX MODAL (NEVER PREFILL OR EXPOSE ADMIN EMAIL)
// =========================================================================
const adminModal = document.getElementById('admin-modal');
const adminLoginForm = document.getElementById('admin-login-form');
const adminLoginStatus = document.getElementById('admin-login-status');
const adminInboxView = document.getElementById('admin-inbox-view');
const adminList = document.getElementById('admin-feedback-list');
const adminTotal = document.getElementById('admin-total');
const adminAvg = document.getElementById('admin-avg');

async function loadAdminInbox() {
  adminList.innerHTML = '<p class="mono-muted">Memuat pesan masuk...</p>';
  const { data, error } = await fetchAdminFeedback(100);
  if (error) {
    adminList.innerHTML =
      '<p class="mono-muted" style="color:var(--danger)">Gagal membaca feedback. Pastikan policy Owner Read aktif di Supabase.</p>';
    return;
  }
  adminTotal.textContent = String(data.length);
  const avg = data.length ? (data.reduce((s, r) => s + (r.rating || 5), 0) / data.length).toFixed(1) : '0.0';
  adminAvg.textContent = `${avg} ★`;

  if (!data.length) {
    adminList.innerHTML = '<p class="mono-muted">Belum ada pesan masuk.</p>';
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
              <button class="btn-outline btn-sm" type="button" data-del-fb="${escapeHtml(item.id)}" style="color:var(--danger);border-color:rgba(251,113,133,0.4)">HAPUS</button>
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

if (params.has('admin') || location.pathname.replace(/\/+$/, '').endsWith('/admin')) {
  openAdminModal();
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
  }
});

renderPage();
window.__app = { stage, setRenderMode, setSculptureShape, openProjectModal, ALL_REPOS };
