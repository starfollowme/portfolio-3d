import './style.css';
import { createLanyardStage } from './three/lanyard.js';
import { createCurvedGallery } from './three/curvedGallery.js';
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
let activeProjectIdx = 0;
let currentCat = 'all';

const UI_TEXT = {
  id: {
    navProjects: 'Galeri 3D',
    navSkills: 'Keahlian',
    navJourney: 'Perjalanan',
    navArchive: 'Arsip (22)',
    navContact: 'Kontak',
    navHire: 'Hubungi Saya',
    ctaFeatured: 'Jelajahi Galeri 3D',
    ctaArchive: '22 Repositori →',
    lanyardBadge: '3D PHYSICS LANYARD · HOLOGRAPHIC PASS',
    lanyardFlip: 'Balik',
    lanyardHint: 'Tarik & Ayunkan ID Card 3D',
    lanyardReset: 'Reset',
    sec01Eyebrow: '01 / GALERI 3D WEBGL KURVA INFINITE',
    sec01Title: 'Proyek Unggulan Web & Mobile',
    sec01Sub:
      'Geser kanvas 3D melengkung di bawah atau klik langsung kartu proyek mana saja untuk membedah fitur & arsitektur dari 6 karya unggulan.',
    galleryHint: 'Drag Horizontal · Klik Kartu 3D',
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
    btnFocus3d: 'Fokus 3D ↑',
    btnGithub: 'GitHub ↗',
    docFeatures: 'Fitur Utama',
    docArch: 'Arsitektur & Stack',
    openGithub: 'Buka Repositori GitHub ↗',
    filterAll: 'Semua (22)',
  },
  en: {
    navProjects: '3D Gallery',
    navSkills: 'Skills',
    navJourney: 'Journey',
    navArchive: 'Archive (22)',
    navContact: 'Contact',
    navHire: 'Contact Me',
    ctaFeatured: 'Explore 3D Gallery',
    ctaArchive: '22 Repositories →',
    lanyardBadge: '3D PHYSICS LANYARD · HOLOGRAPHIC PASS',
    lanyardFlip: 'Flip',
    lanyardHint: 'Drag & Swing 3D ID Card',
    lanyardReset: 'Reset',
    sec01Eyebrow: '01 / INFINITE CURVED WEBGL 3D GALLERY',
    sec01Title: 'Featured Web & Mobile Builds',
    sec01Sub:
      'Drag the curved WebGL 3D canvas below or click any floating card directly to inspect features and architecture across 6 flagship builds.',
    galleryHint: 'Drag Horizontal · Click 3D Card',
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
    btnFocus3d: 'Focus 3D ↑',
    btnGithub: 'GitHub ↗',
    docFeatures: 'Key Features',
    docArch: 'Architecture & Stack',
    openGithub: 'Open GitHub Repository ↗',
    filterAll: 'All (22)',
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
// 1. MOUNT 3D VERLET PHYSICS LANYARD HERO STAGE
// =========================================================================
const lanyardCanvas = document.getElementById('lanyard-gl');
const lanyard = createLanyardStage(lanyardCanvas, PROFILE, {
  reducedMotion: REDUCED,
});

document.getElementById('btn-lanyard-reset').addEventListener('click', () => lanyard.reset());
document.getElementById('btn-lanyard-flip').addEventListener('click', () => lanyard.flip());

// =========================================================================
// 2. MOUNT INFINITE CURVED WEBGL 3D PROJECT GALLERY + ACTIVE SPOTLIGHT
// =========================================================================
const galleryCanvas = document.getElementById('gallery-gl');
const gallery = createCurvedGallery(galleryCanvas, FEATURED_PROJECTS, {
  reducedMotion: REDUCED,
  onActiveChange: (idx) => {
    activeProjectIdx = idx;
    renderGallerySpotlight();
    syncCompactGridHighlight();
  },
  onSelectProject: (proj) => {
    openProjectModal(proj.repoName);
  },
});

document.getElementById('btn-gal-prev').addEventListener('click', () => gallery.prev());
document.getElementById('btn-gal-next').addEventListener('click', () => gallery.next());

function renderGalleryDots() {
  const dotsEl = document.getElementById('gallery-dots');
  dotsEl.innerHTML = FEATURED_PROJECTS.map(
    (p, idx) =>
      `<button type="button" role="tab" data-gal-idx="${idx}" aria-selected="${idx === activeProjectIdx}" aria-label="${escapeHtml(p.title[lang])}"></button>`,
  ).join('');
  dotsEl.querySelectorAll('[data-gal-idx]').forEach((btn) => {
    btn.addEventListener('click', () => gallery.goTo(Number(btn.dataset.galIdx)));
  });
}

function renderGallerySpotlight() {
  const t = UI_TEXT[lang];
  const item = FEATURED_PROJECTS[activeProjectIdx] || FEATURED_PROJECTS[0];

  document.getElementById('gallery-counter').textContent = `0${activeProjectIdx + 1} / 0${FEATURED_PROJECTS.length}`;
  document.getElementById('gallery-active-badge').textContent = item.badge[lang];

  document.querySelectorAll('#gallery-dots button').forEach((b) => {
    b.setAttribute('aria-selected', String(Number(b.dataset.galIdx) === activeProjectIdx));
  });

  const spotlightEl = document.getElementById('gallery-spotlight');
  spotlightEl.innerHTML = `
    <div>
      <div class="spotlight-meta">
        <span class="chip chip-holo">${item.badge[lang]}</span>
        <span class="muted-mono">${item.repoName}</span>
      </div>
      <h3 class="spotlight-title">${item.title[lang]}</h3>
      <p class="spotlight-desc">${item.summary[lang]}</p>
      <div class="spotlight-stack">
        ${item.stack.map((st) => `<span class="chip">${st}</span>`).join('')}
      </div>
    </div>
    <div class="spotlight-actions">
      <button class="btn-primary" type="button" data-spot-doc="${item.repoName}">${t.btnDetails}</button>
      <a class="btn-secondary" href="${item.url}" target="_blank" rel="noopener noreferrer">${t.btnGithub}</a>
    </div>
  `;

  spotlightEl.querySelector('[data-spot-doc]')?.addEventListener('click', () => {
    openProjectModal(item.repoName);
  });
}

function syncCompactGridHighlight() {
  document.querySelectorAll('#featured-grid .mini-case-card').forEach((el) => {
    el.classList.toggle('is-active', Number(el.dataset.cardIdx) === activeProjectIdx);
  });
}

// =========================================================================
// 3. RENDER PORTFOLIO SECTIONS (HERO, COMPACT GRID, BENTO, TIMELINE, TABLE)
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

  // Compact Synced 6-Card Grid beneath Spotlight Bar
  const featuredEl = document.getElementById('featured-grid');
  featuredEl.innerHTML = FEATURED_PROJECTS.map(
    (item, idx) => `
      <article class="mini-case-card${idx === activeProjectIdx ? ' is-active' : ''}" data-card-idx="${idx}">
        <div class="mini-case-thumb">
          <img src="${item.image}" alt="${escapeHtml(item.title[lang])}" loading="lazy" />
          <span class="mini-case-idx">0${idx + 1}</span>
        </div>
        <div class="mini-case-body">
          <h3>${item.title[lang]}</h3>
          <p>${item.summary[lang]}</p>
          <div class="mini-case-foot">
            <span class="muted-mono">${item.repoName}</span>
            <div style="display:flex;gap:6px">
              <button class="btn-ghost btn-sm" type="button" data-focus-idx="${idx}">${t.btnFocus3d}</button>
              <button class="btn-secondary btn-sm" type="button" data-open-doc="${item.repoName}">${t.btnDetails}</button>
            </div>
          </div>
        </div>
      </article>`,
  ).join('');

  featuredEl.querySelectorAll('.mini-case-card').forEach((cardEl) => {
    cardEl.addEventListener('click', (e) => {
      if (e.target.closest('button, a')) return;
      gallery.goTo(Number(cardEl.dataset.cardIdx));
    });
  });
  featuredEl.querySelectorAll('[data-focus-idx]').forEach((b) => {
    b.addEventListener('click', () => {
      gallery.goTo(Number(b.dataset.focusIdx));
      document.getElementById('projects')?.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth' });
    });
  });
  featuredEl.querySelectorAll('[data-open-doc]').forEach((b) => {
    b.addEventListener('click', () => openProjectModal(b.dataset.openDoc));
  });

  // Bento Skill Groups
  document.getElementById('skills-bento-items').innerHTML = SKILL_GROUPS.map(
    (sg) => `
      <article class="bento-card skill-card">
        <div class="skill-card-head">
          <span class="skill-icon" aria-hidden="true">${SKILL_ICONS[sg.icon] || ''}</span>
          <h3>${sg.title[lang]}</h3>
        </div>
        <p>${sg.desc[lang]}</p>
        <div class="skill-tags">
          ${sg.items.map((it) => `<span class="chip">${it}</span>`).join('')}
        </div>
      </article>`,
  ).join('');

  // Timeline
  document.getElementById('timeline-list').innerHTML = TIMELINE.map(
    (tm) => `
      <article class="timeline-card">
        <div class="timeline-meta">
          <span class="timeline-period">${tm.period}</span>
          <span class="timeline-org">${tm.org}</span>
        </div>
        <h3>${tm.role[lang]}</h3>
        <p>${tm.desc[lang]}</p>
        <div class="skill-tags">
          ${tm.tags.map((tg) => `<span class="chip">${tg}</span>`).join('')}
        </div>
      </article>`,
  ).join('');

  const allFilterBtn = document.querySelector('#archive-filters [data-cat="all"]');
  if (allFilterBtn) allFilterBtn.textContent = t.filterAll;
  document.getElementById('archive-search').placeholder = t.searchPlaceholder;

  renderGalleryDots();
  renderGallerySpotlight();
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

  const tbody = document.getElementById('archive-tbody');
  tbody.innerHTML = rows
    .map(
      (r) => `
      <tr data-row-repo="${r.name}">
        <td class="td-date">${r.date}</td>
        <td class="td-repo">
          <strong>${r.name}</strong>
          ${r.stars > 0 ? `<span class="chip" style="margin-left:6px">★ ${r.stars}</span>` : ''}
        </td>
        <td class="td-desc">${r.desc[lang]}</td>
        <td>
          <div class="td-stack">
            ${r.stack.map((s) => `<span class="chip">${s}</span>`).join('')}
          </div>
        </td>
        <td class="td-actions">
          <button class="btn-ghost btn-sm" type="button" data-doc-btn="${r.name}">${t.btnDetails}</button>
          <a class="btn-secondary btn-sm" href="${r.url}" target="_blank" rel="noopener noreferrer" data-ext-link="1">GitHub ↗</a>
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
// 4. PROJECT DOCUMENTATION MODAL
// =========================================================================
const projectModal = document.getElementById('project-modal');

function openProjectModal(repoName) {
  const r = REPO_MAP.get(repoName);
  if (!r) return;
  const t = UI_TEXT[lang];
  document.getElementById('project-modal-meta').textContent = `${r.language.toUpperCase()} · ${r.date.toUpperCase()}`;
  document.getElementById('project-modal-title').textContent = r.name;

  document.getElementById('project-modal-body').innerHTML = `
    <img class="doc-hero-img" src="${r.image}" alt="${escapeHtml(r.name)}" />
    <p style="margin:0;color:var(--ink-soft);font-size:15px">${r.desc[lang]}</p>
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
}

function closeProjectModal() {
  projectModal.hidden = true;
}

document.getElementById('btn-close-project').addEventListener('click', closeProjectModal);
document.getElementById('project-backdrop').addEventListener('click', closeProjectModal);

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
// 6. PRIVATE OWNER ADMIN INBOX (NO EMAIL EXPOSED)
// =========================================================================
const adminModal = document.getElementById('admin-modal');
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
      '<p class="muted-note" style="color:#fda4af">Gagal membaca feedback. Pastikan policy Owner Read aktif di Supabase.</p>';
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
              <button class="btn-ghost btn-sm" type="button" data-del-fb="${item.id}" style="color:#fda4af">Hapus</button>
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
window.__app = { lanyard, gallery, openProjectModal, ALL_REPOS };
