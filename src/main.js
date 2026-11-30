// Architectural 3D Story & Case-Study Portfolio Engine (theme/madegood-loft)
// Modeled directly on madegood.space & /projects/stoke-newington-loft/:
// - Pinned 3D Timber-Loft Townhouse on warm #f6f2eb plaster stage that opens/lifts on scroll
// - Editorial Newsreader + Schibsted Grotesk chapters with framed prints
// - Inline searchable 22-repository Library + Stoke-Newington-style Case Study Sheet
// - Preserved Private Supabase Feedback + Owner Admin Inbox (/admin)
import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createEnvironment, U } from './three/env.js';
import { buildWorld } from './three/world.js';
import { ALL_REPOS, CHAPTERS, PROFILE } from './data/portfolio.js';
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
let exploreMode = false;
let autoLight = !params.has('light');
let activeChapterIdx = 0;

const UI_TEXT = {
  id: {
    navStory: 'Cerita 3D',
    navLibrary: 'Pustaka',
    aboutBtn: 'Profil',
    feedbackBtn: 'Feedback',
    heroHeadline: 'Sistem web & mobile full-stack, dirancang bersih dengan struktur yang tampak jelas.',
    heroCue: 'Scroll untuk membuka rumah studio ↓',
    exploreBtn: 'Putar Model 3D',
    exploreActive: 'Mode Cerita',
    exploreHint: 'Drag untuk memutar · Scroll untuk zoom · Klik ruang untuk detail proyek',
    backStory: 'Kembali ke cerita',
    archiveTitle: 'Pustaka 22 Repositori',
    searchPlaceholder: 'Cari proyek atau stack (Next.js, Laravel, Flutter, Kotlin...)',
    feedbackTitle: 'Kirim Feedback Privat',
    fbPrivateNote: 'Pesan kamu bersifat privat dan hanya dibaca langsung oleh Muhammad Irham Bachtiar.',
    fbName: 'Nama',
    fbRole: 'Peran / Instansi',
    fbRating: 'Rating Portofolio',
    fbMessage: 'Pesan / Masukan',
    fbSubmit: 'Kirim Feedback',
    underHood: 'Di balik struktur kode',
    docArch: 'Arsitektur & Stack',
    openGithub: 'Buka Repositori GitHub ↗',
    openLive: 'Buka Live Demo ↗',
    nextProject: 'Proyek berikutnya →',
  },
  en: {
    navStory: 'Story',
    navLibrary: 'Library',
    aboutBtn: 'About',
    feedbackBtn: 'Feedback',
    heroHeadline: 'Full-stack web & mobile systems, built with clean structure left on show.',
    heroCue: 'Scroll to open the studio house ↓',
    exploreBtn: 'Orbit 3D model',
    exploreActive: 'Story mode',
    exploreHint: 'Drag to orbit · Scroll to zoom · Click a room to inspect project',
    backStory: 'Return to story',
    archiveTitle: 'Project Library',
    searchPlaceholder: "Describe what you're after (Next.js, Laravel, Flutter, Kotlin...)",
    feedbackTitle: 'Send Private Feedback',
    fbPrivateNote: 'Your note is private and read directly by Muhammad Irham Bachtiar.',
    fbName: 'Name',
    fbRole: 'Role / Organization',
    fbRating: 'Portfolio Rating',
    fbMessage: 'Message / Feedback',
    fbSubmit: 'Send Feedback',
    underHood: 'Under the roof & code',
    docArch: 'Architecture & Stack',
    openGithub: 'Open GitHub Repository ↗',
    openLive: 'Open Live Deployment ↗',
    nextProject: 'Next project →',
  },
};

// =========================================================================
// 1. SEAMLESS PLASTER 3D RENDERER & CAMERA
// =========================================================================
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.25, 180);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.maxPolarAngle = 1.5;
controls.minDistance = 5.5;
controls.maxDistance = 28;
controls.enabled = false;

function fitFov(aspect, base = 34, baseAspect = 16 / 9) {
  if (aspect >= baseAspect) return base;
  const h = Math.tan(THREE.MathUtils.degToRad(base) / 2) * baseAspect;
  return Math.min(THREE.MathUtils.radToDeg(2 * Math.atan(h / aspect)), 62);
}

function resize() {
  const rect = canvas.parentElement.getBoundingClientRect();
  const w = Math.max(rect.width, 1);
  const h = Math.max(rect.height, 1);
  camera.aspect = w / h;
  camera.fov = fitFov(camera.aspect);
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setSize(w, h, false);
}
addEventListener('resize', resize);

const env = createEnvironment(renderer, scene, { preset: params.get('light') || 'daylight' });
const world = buildWorld();
scene.add(world.group);
resize();

const posCurve = new THREE.CatmullRomCurve3(
  CHAPTERS.map((c) => new THREE.Vector3(...c.cam.pos)),
  false,
  'catmullrom',
  0.45,
);
const tgtCurve = new THREE.CatmullRomCurve3(
  CHAPTERS.map((c) => new THREE.Vector3(...c.cam.tgt)),
  false,
  'catmullrom',
  0.45,
);

camera.position.set(...CHAPTERS[0].cam.pos);
controls.target.set(...CHAPTERS[0].cam.tgt);
camera.lookAt(controls.target);

const buildSection = document.getElementById('build-section');
let smoothBuildT = 0;
const _camPos = new THREE.Vector3();
const _camTgt = new THREE.Vector3();

function computeBuildProgress() {
  const rect = buildSection.getBoundingClientRect();
  const total = Math.max(buildSection.offsetHeight - innerHeight, 1);
  return THREE.MathUtils.clamp(-rect.top / total, 0, 1);
}

// =========================================================================
// 2. EDITORIAL CHAPTERS, INLINE LIBRARY & CASE-STUDY SHEET
// =========================================================================
const storyEl = document.getElementById('story-scroll');
const archiveGrid = document.getElementById('archive-grid');
const archiveSearch = document.getElementById('archive-search');
let currentCat = 'all';

function renderStoryAndLibrary() {
  const t = UI_TEXT[lang];

  storyEl.innerHTML = CHAPTERS.map((ch, idx) => {
    const lead = REPO_MAP.get(ch.leadRepo);
    const repoButtons = ch.repos
      .slice(0, 4)
      .map((name) => REPO_MAP.get(name))
      .filter(Boolean)
      .map(
        (r) => `
        <button class="chapter__repo-btn" type="button" data-open-project="${r.name}">
          <span>${r.name}</span>
          <small>${r.language} →</small>
        </button>`,
      )
      .join('');

    const extra = ch.repos.length > 4 ? ch.repos.length - 4 : 0;

    return `
      <li class="chapter" data-chapter-idx="${idx}">
        <div class="chapter__card">
          <p class="label label--muted">${ch.era}</p>
          ${idx > 0 ? `<span class="chapter__numeral">${ch.index}</span>` : '<div style="height:10px"></div>'}
          <h2 class="chapter__title">${ch.title[lang]}</h2>
          <p class="chapter__summary">${ch.story[lang]}</p>
          <p class="label label--muted">${ch.subtitle[lang]}</p>
          ${repoButtons ? `<div class="chapter__repos">${repoButtons}</div>` : ''}
          ${
            extra > 0
              ? `<a href="#library-section" class="nav-link-btn" style="display:inline-block;margin-top:12px" data-filter-jump="nextjs">+${extra} Next.js repositories in Library ↓</a>`
              : ''
          }
        </div>
        ${
          lead && idx > 0
            ? `
          <button class="chapter__print" type="button" data-open-project="${lead.name}" aria-label="Open ${lead.name} case study">
            <img src="${lead.image}" alt="${lead.name}" loading="lazy" />
            <span>${lead.name} →</span>
          </button>`
            : '<div></div>'
        }
      </li>`;
  }).join('');

  storyEl.querySelectorAll('[data-open-project]').forEach((btn) => {
    btn.addEventListener('click', () => openProjectModal(btn.dataset.openProject));
  });
  storyEl.querySelectorAll('[data-filter-jump]').forEach((a) => {
    a.addEventListener('click', () => {
      currentCat = a.dataset.filterJump;
      syncFilterTabs();
      renderLibraryGrid();
    });
  });

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n;
    if (key === 'exploreBtn') {
      el.textContent = exploreMode ? t.exploreActive : t.exploreBtn;
    } else if (t[key]) {
      el.textContent = t[key];
    }
  });
  archiveSearch.placeholder = t.searchPlaceholder;
  document.documentElement.lang = lang;
  renderLibraryGrid();
}

function syncFilterTabs() {
  document.querySelectorAll('#archive-filters button').forEach((b) => {
    b.setAttribute('aria-selected', String(b.dataset.cat === currentCat));
  });
}

function renderLibraryGrid() {
  const q = archiveSearch.value.trim().toLowerCase();
  const filtered = ALL_REPOS.filter((r) => {
    const catOk = currentCat === 'all' || r.category === currentCat;
    const text = `${r.name} ${r.language} ${r.stack.join(' ')} ${r.desc.id} ${r.desc.en}`.toLowerCase();
    return catOk && (!q || text.includes(q));
  });

  archiveGrid.innerHTML = filtered
    .map(
      (r) => `
      <button class="library-card" type="button" data-open-project="${r.name}">
        <div class="library-card__frame">
          <img src="${r.image}" alt="${r.name}" loading="lazy" />
        </div>
        <div>
          <p class="label label--muted">${r.language} · ${r.date}${r.stars ? ` · ★ ${r.stars}` : ''}</p>
          <h3 class="library-card__title">${r.name}</h3>
          <p class="library-card__desc">${r.desc[lang]}</p>
        </div>
      </button>`,
    )
    .join('');

  archiveGrid.querySelectorAll('[data-open-project]').forEach((btn) => {
    btn.addEventListener('click', () => openProjectModal(btn.dataset.openProject));
  });
}

document.querySelectorAll('#archive-filters button').forEach((b) => {
  b.addEventListener('click', () => {
    currentCat = b.dataset.cat;
    syncFilterTabs();
    renderLibraryGrid();
  });
});
archiveSearch.addEventListener('input', renderLibraryGrid);

// =========================================================================
// 3. STOKE-NEWINGTON-LOFT PROJECT CASE-STUDY SHEET
// =========================================================================
const projectModal = document.getElementById('project-modal');
const projectCrumb = document.getElementById('project-modal-crumb');
const projectBody = document.getElementById('project-modal-body');

function openProjectModal(repoName) {
  const idx = ALL_REPOS.findIndex((x) => x.name === repoName);
  if (idx < 0) return;
  const r = ALL_REPOS[idx];
  const nextRepo = ALL_REPOS[(idx + 1) % ALL_REPOS.length];
  const t = UI_TEXT[lang];

  projectCrumb.textContent = r.name;
  projectBody.innerHTML = `
    <p class="label label--muted">${r.stack.join(' · ')}</p>
    <h2 id="project-modal-title" class="case-title">${r.name}</h2>
    <p class="case-summary">${r.desc[lang]}</p>

    <div class="case-hero-frame">
      <img src="${r.image}" alt="${r.name} screenshot" />
    </div>

    <div class="facts-strip">
      <div><span class="label label--muted">Location</span><strong>Bandung</strong></div>
      <div><span class="label label--muted">Primary Language</span><strong>${r.language}</strong></div>
      <div><span class="label label--muted">Stack</span><strong>${r.stack.slice(0, 3).join(', ')}</strong></div>
      <div><span class="label label--muted">Completed</span><strong>${r.date}</strong></div>
    </div>

    <div class="case-split">
      <div>
        <h3>${t.underHood}</h3>
        <ul class="case-list">
          ${r.features[lang].map((f) => `<li>${f}</li>`).join('')}
        </ul>
      </div>
      <div>
        <h3>${t.docArch}</h3>
        <p class="muted-copy">${r.architecture[lang]}</p>
      </div>
    </div>

    <div class="case-actions">
      <div style="display:flex;flex-wrap:wrap;gap:10px">
        <a class="solid-btn" href="${r.url}" target="_blank" rel="noopener noreferrer">${t.openGithub}</a>
        ${r.homepage ? `<a class="outline-btn" href="${r.homepage}" target="_blank" rel="noopener noreferrer">${t.openLive}</a>` : ''}
      </div>
      <button class="outline-btn" type="button" id="btn-next-case">${t.nextProject} (${nextRepo.name})</button>
    </div>
  `;

  document.getElementById('btn-next-case').addEventListener('click', () => {
    openProjectModal(nextRepo.name);
    projectBody.scrollTop = 0;
  });

  projectModal.hidden = false;
  document.body.classList.add('modal-open');
}

function closeProjectModal() {
  projectModal.hidden = true;
  document.body.classList.remove('modal-open');
}
document.getElementById('btn-close-project').addEventListener('click', closeProjectModal);
document.getElementById('project-backdrop').addEventListener('click', closeProjectModal);

// ---- About Sheet
const aboutModal = document.getElementById('about-modal');
const aboutBody = document.getElementById('about-modal-body');

function openAboutModal() {
  aboutBody.innerHTML = `
    <div class="about-hero">
      <img class="about-avatar" src="${PROFILE.avatarUrl}" alt="${PROFILE.name}" />
      <div>
        <p class="label label--muted">${PROFILE.handle} · ${PROFILE.location}</p>
        <p class="muted-copy" style="margin:8px 0 0">${PROFILE.about[lang]}</p>
      </div>
    </div>
    <div class="facts-strip">
      ${PROFILE.focusAreas
        .map((f) => `<div><span class="label label--muted">${f.title[lang]}</span><strong style="font-size:15px">${f.desc[lang]}</strong></div>`)
        .join('')}
    </div>
    <div class="stats-img-grid">
      <img src="https://github-readme-stats.vercel.app/api?username=starfollowme&show_icons=true&count_private=true&bg_color=fcfaf6&title_color=252d31&text_color=566168&icon_color=9a4a32&border_color=ded6c6" alt="GitHub Stats" loading="lazy" />
      <img src="https://github-readme-stats.vercel.app/api/top-langs/?username=starfollowme&layout=compact&langs_count=8&bg_color=fcfaf6&title_color=252d31&text_color=566168&border_color=ded6c6" alt="Top Languages" loading="lazy" />
    </div>
  `;
  aboutModal.hidden = false;
  document.body.classList.add('modal-open');
}
function closeAboutModal() {
  aboutModal.hidden = true;
  document.body.classList.remove('modal-open');
}
document.getElementById('btn-about').addEventListener('click', openAboutModal);
document.getElementById('btn-close-about').addEventListener('click', closeAboutModal);
document.getElementById('about-backdrop').addEventListener('click', closeAboutModal);

// ---- Private Supabase Feedback Sheet
const feedbackModal = document.getElementById('feedback-modal');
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

function openFeedbackModal() {
  feedbackStatus.textContent = '';
  feedbackStatus.classList.remove('is-error');
  feedbackWarn.hidden = isSupabaseConfigured;
  if (!isSupabaseConfigured) {
    feedbackWarn.innerHTML = 'Tambahkan <code>VITE_SUPABASE_URL</code> & <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> di Vercel Environment Variables.';
  }
  feedbackModal.hidden = false;
  document.body.classList.add('modal-open');
}
function closeFeedbackModal() {
  feedbackModal.hidden = true;
  document.body.classList.remove('modal-open');
}

feedbackForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  feedbackStatus.classList.remove('is-error');
  if (!isSupabaseConfigured) return;
  const name = document.getElementById('fb-name').value.trim();
  const role = document.getElementById('fb-role').value.trim();
  const message = document.getElementById('fb-message').value.trim();
  if (name.length < 2 || message.length < 3) return;

  feedbackSubmitBtn.disabled = true;
  feedbackStatus.textContent = lang === 'id' ? 'Mengirim…' : 'Sending…';
  const { error } = await submitFeedback({ name, role, rating: selectedRating, message });
  feedbackSubmitBtn.disabled = false;

  if (error) {
    feedbackStatus.classList.add('is-error');
    feedbackStatus.textContent = lang === 'id' ? 'Gagal mengirim.' : 'Failed to send.';
    return;
  }
  feedbackForm.reset();
  updateStarsUI(5);
  feedbackStatus.textContent = lang === 'id' ? '✓ Feedback privat terkirim!' : '✓ Private feedback sent!';
});

document.getElementById('btn-feedback').addEventListener('click', openFeedbackModal);
document.getElementById('btn-footer-feedback').addEventListener('click', openFeedbackModal);
document.getElementById('btn-close-feedback').addEventListener('click', closeFeedbackModal);
document.getElementById('feedback-backdrop').addEventListener('click', closeFeedbackModal);

// ---- Private Owner Admin Inbox (/admin)
const adminModal = document.getElementById('admin-modal');
const adminLoginForm = document.getElementById('admin-login-form');
const adminLoginStatus = document.getElementById('admin-login-status');
const adminInboxView = document.getElementById('admin-inbox-view');
const adminList = document.getElementById('admin-feedback-list');
const adminTotal = document.getElementById('admin-total');
const adminAvg = document.getElementById('admin-avg');

function escapeHtml(str) {
  return String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

async function loadAdminInbox() {
  adminList.innerHTML = '<p class="muted-copy">Memuat inbox…</p>';
  const { data, error } = await fetchAdminFeedback(100);
  if (error) {
    adminList.innerHTML = '<p class="muted-copy" style="color:#b91c1c">Gagal membaca feedback. Pastikan policy Owner Read sudah dijalankan di Supabase.</p>';
    return;
  }
  adminTotal.textContent = String(data.length);
  const avg = data.length ? (data.reduce((s, r) => s + (r.rating || 5), 0) / data.length).toFixed(1) : '0.0';
  adminAvg.textContent = `${avg} ★`;
  if (!data.length) {
    adminList.innerHTML = '<p class="muted-copy">Belum ada feedback masuk.</p>';
    return;
  }
  adminList.innerHTML = data
    .map((item) => {
      const stars = '★'.repeat(item.rating || 5) + '☆'.repeat(5 - (item.rating || 5));
      const dt = item.created_at ? new Date(item.created_at).toLocaleString('id-ID') : '';
      return `
        <article class="fb-item">
          <div class="fb-item-head">
            <div><strong>${escapeHtml(item.name)}</strong> ${item.role ? `<span class="label label--muted">· ${escapeHtml(item.role)}</span>` : ''}</div>
            <div style="display:flex;align-items:center;gap:10px">
              <span style="color:var(--brick-600)">${stars}</span>
              <button class="outline-btn" type="button" data-del-fb="${item.id}" style="padding:4px 9px;font-size:11px">Hapus</button>
            </div>
          </div>
          <p style="margin:0 0 6px">${escapeHtml(item.message)}</p>
          <span class="label label--muted">${dt}</span>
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
  adminModal.hidden = false;
  document.body.classList.add('modal-open');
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
  document.body.classList.remove('modal-open');
}

adminLoginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  adminLoginStatus.classList.remove('is-error');
  adminLoginStatus.textContent = 'Masuk…';
  const email = document.getElementById('admin-email').value.trim();
  const pass = document.getElementById('admin-pass').value;
  const { error } = await adminSignIn(email, pass);
  if (error) {
    adminLoginStatus.classList.add('is-error');
    adminLoginStatus.textContent = 'Email / password salah.';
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

// ---- Stage Controls (Lighting, Orbit 3D, Language, Raycast Picking)
const btnExplore = document.getElementById('btn-explore');
const exploreBanner = document.getElementById('explore-banner');

function toggleExplore(force) {
  exploreMode = typeof force === 'boolean' ? force : !exploreMode;
  document.body.classList.toggle('explore-mode', exploreMode);
  controls.enabled = exploreMode;
  if (exploreMode) controls.target.set(0, 3.2, 0.5);
  btnExplore.setAttribute('aria-pressed', String(exploreMode));
  exploreBanner.hidden = !exploreMode;
  const lbl = btnExplore.querySelector('[data-i18n="exploreBtn"]');
  if (lbl) lbl.textContent = exploreMode ? UI_TEXT[lang].exploreActive : UI_TEXT[lang].exploreBtn;
}
btnExplore.addEventListener('click', () => toggleExplore());
document.getElementById('btn-exit-explore').addEventListener('click', () => toggleExplore(false));

document.getElementById('btn-lang').addEventListener('click', () => {
  lang = lang === 'id' ? 'en' : 'id';
  renderStoryAndLibrary();
});

const lightButtons = [...document.querySelectorAll('[data-light]')];
const autoLightBtn = document.getElementById('btn-auto-light');
function syncLightButtons() {
  lightButtons.forEach((b) => b.setAttribute('aria-pressed', String(!autoLight && b.dataset.light === env.current)));
  autoLightBtn.setAttribute('aria-pressed', String(autoLight));
}
lightButtons.forEach((b) => {
  b.addEventListener('click', () => {
    autoLight = false;
    env.set(b.dataset.light, 1.2);
    syncLightButtons();
  });
});
autoLightBtn.addEventListener('click', () => {
  autoLight = true;
  env.set(CHAPTERS[activeChapterIdx].light, 1.2);
  syncLightButtons();
});

addEventListener('keydown', (e) => {
  if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'a') {
    e.preventDefault();
    adminModal.hidden ? openAdminModal() : closeAdminModal();
    return;
  }
  if (e.key === 'Escape') {
    if (!adminModal.hidden) closeAdminModal();
    else if (!feedbackModal.hidden) closeFeedbackModal();
    else if (!projectModal.hidden) closeProjectModal();
    else if (!aboutModal.hidden) closeAboutModal();
  }
});

// Raycast picking on rooms inside the 3D house
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
const tipEl = document.getElementById('billboard-tip');
let hoveredRepo = null;

canvas.addEventListener('pointermove', (e) => {
  const rect = canvas.getBoundingClientRect();
  pointerNDC.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObjects(world.clickables, false);
  if (hits.length > 0) {
    hoveredRepo = hits[0].object.userData.repoName;
    canvas.style.cursor = 'pointer';
    tipEl.textContent = `${hoveredRepo} →`;
    tipEl.style.left = `${e.clientX}px`;
    tipEl.style.top = `${e.clientY}px`;
    tipEl.hidden = false;
  } else if (hoveredRepo) {
    hoveredRepo = null;
    canvas.style.cursor = '';
    tipEl.hidden = true;
  }
});
canvas.addEventListener('click', () => {
  if (hoveredRepo) {
    openProjectModal(hoveredRepo);
    tipEl.hidden = true;
  }
});

renderStoryAndLibrary();
syncLightButtons();

window.__app = { scene, camera, controls, renderer, env, world, CHAPTERS, ALL_REPOS };

// =========================================================================
// 4. 60 FPS FRAME LOOP
// =========================================================================
let frames = 0;
let last = performance.now() / 1000;

function frame() {
  requestAnimationFrame(frame);
  if (document.hidden) return;

  const now = performance.now() / 1000;
  const dt = Math.min(now - last, 0.1);
  last = now;
  U.uTime.value = now;

  if (!exploreMode) {
    const rawT = computeBuildProgress();
    const damp = REDUCED ? 1 : 1 - Math.exp(-6.5 * dt);
    smoothBuildT = THREE.MathUtils.lerp(smoothBuildT, rawT, damp);

    posCurve.getPoint(smoothBuildT, _camPos);
    tgtCurve.getPoint(smoothBuildT, _camTgt);
    camera.position.copy(_camPos);
    controls.target.copy(_camTgt);
    camera.lookAt(controls.target);

    const chapterFloat = smoothBuildT * (CHAPTERS.length - 1);
    world.setCutaway(chapterFloat);

    const idx = Math.round(chapterFloat);
    if (idx !== activeChapterIdx) {
      activeChapterIdx = idx;
      if (autoLight) env.set(CHAPTERS[idx].light, 1.4);
    }
  } else {
    controls.update();
  }

  env.update();
  renderer.render(scene, camera);

  if (++frames === 3) {
    document.getElementById('loader').classList.add('done');
    window.__ready = true;
  }
}

requestAnimationFrame(frame);
