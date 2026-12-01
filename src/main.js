// Optimized 60 FPS 3D Story Portfolio engine:
// - Lightweight ACESFilmic renderer (capped DPR, 1024 shadows, zero GTAO overhead, half-res bloom).
// - Smooth scroll-scrubbed CatmullRom camera journey + Free Explore mode.
import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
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

// ---- UI State
let lang = params.get('lang') === 'en' ? 'en' : 'id';
let exploreMode = false;
let autoLight = !params.has('light');
let activeChapterIdx = 0;

const UI_TEXT = {
  id: {
    aboutBtn: 'Profil & Stats',
    feedbackBtn: 'Feedback',
    feedbackTitle: 'Kirim Feedback Privat',
    fbPrivateNote: '🔒 Pesan kamu bersifat privat dan hanya bisa dibaca oleh Muhammad Irham Bachtiar.',
    fbName: 'Nama',
    fbRole: 'Peran / Asal (Opsional)',
    fbRating: 'Rating Portofolio 3D',
    fbMessage: 'Pesan / Masukan',
    fbSubmit: 'Kirim Feedback',
    archiveBtn: '22 Proyek',
    exploreBtn: 'Explore 3D',
    exploreActive: 'Story Mode',
    exploreHint: 'Mode Bebas Aktif — Drag untuk orbit, scroll untuk zoom',
    backStory: 'Kembali ke Story',
    archiveTitle: 'Arsip Lengkap 22 Repositori',
    scrollCue: '↓ Scroll untuk mulai perjalanan',
    viewAll: 'Lihat Semua 22 Repo',
    contactMe: 'Hubungi via Email',
    githubProfile: 'Buka GitHub',
    searchPlaceholder: 'Cari repo atau stack...',
    docFeatures: 'Fitur Utama',
    docArch: 'Arsitektur & Stack',
    openGithub: 'Buka Repositori GitHub ↗',
    openLive: 'Buka Live Demo ↗',
    swapHint: 'Tip: Ganti gambar ini kapan saja dengan screenshot asli di public/images/projects/',
  },
  en: {
    aboutBtn: 'Profile & Stats',
    feedbackBtn: 'Feedback',
    feedbackTitle: 'Send Private Feedback',
    fbPrivateNote: '🔒 Your message is private and only visible to Muhammad Irham Bachtiar.',
    fbName: 'Name',
    fbRole: 'Role / Origin (Optional)',
    fbRating: '3D Portfolio Rating',
    fbMessage: 'Message / Feedback',
    fbSubmit: 'Send Feedback',
    archiveBtn: '22 Projects',
    exploreBtn: 'Explore 3D',
    exploreActive: 'Story Mode',
    exploreHint: 'Free Explore Active — Drag to orbit, scroll to zoom',
    backStory: 'Back to Story',
    archiveTitle: 'Complete 22-Repository Archive',
    scrollCue: '↓ Scroll to begin the journey',
    viewAll: 'Browse All 22 Repos',
    contactMe: 'Email Me',
    githubProfile: 'Open GitHub',
    searchPlaceholder: 'Search repo or stack...',
    docFeatures: 'Key Features',
    docArch: 'Architecture & Stack',
    openGithub: 'Open GitHub Repository ↗',
    openLive: 'Open Live Demo ↗',
    swapHint: 'Tip: Replace this preview anytime with your own screenshot in public/images/projects/',
  },
};

// =========================================================================
// 1. FAST 60 FPS THREE.JS RENDERER & LEAN POST-PROCESSING
// =========================================================================
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: false,
  powerPreference: 'high-performance',
  stencil: false,
});
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

// Cap DPR at 1.25 max (huge speedup on HiDPI & zoomed-out viewports)
let pixelRatio = Math.min(devicePixelRatio, 1.25);
renderer.setPixelRatio(pixelRatio);
renderer.setSize(innerWidth, innerHeight, false);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.4, 900);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.minPolarAngle = Math.PI * 0.12;
controls.maxPolarAngle = Math.PI * 0.88;
controls.minDistance = 4;
controls.maxDistance = 240;
controls.enabled = false;

function fitFov(aspect, base = 40, baseAspect = 16 / 9) {
  if (aspect >= baseAspect) return base;
  const h = Math.tan(THREE.MathUtils.degToRad(base) / 2) * baseAspect;
  return Math.min(THREE.MathUtils.radToDeg(2 * Math.atan(h / aspect)), 72);
}
camera.fov = fitFov(camera.aspect);
camera.updateProjectionMatrix();

const firstCam = CHAPTERS[0].cam;
camera.position.set(...firstCam.pos);
controls.target.set(...firstCam.tgt);
controls.update();

const env = createEnvironment(renderer, scene, {
  preset: params.get('light') || CHAPTERS[0].light,
  scale: 150,
});
const world = buildWorld();
scene.add(world.group);

// Lean post stack: RenderPass -> Half-Res UnrealBloomPass -> OutputPass (NO heavy GTAO)
const drawSize = renderer.getDrawingBufferSize(new THREE.Vector2());
const rt = new THREE.WebGLRenderTarget(drawSize.x, drawSize.y, {
  type: THREE.HalfFloatType,
  samples: 2,
});
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));

const bloom = new UnrealBloomPass(
  new THREE.Vector2(Math.floor(drawSize.x * 0.5), Math.floor(drawSize.y * 0.5)),
  0.34,
  0.45,
  0.78,
);
composer.addPass(bloom);
composer.addPass(new OutputPass());

function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.fov = fitFov(camera.aspect);
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(innerWidth, innerHeight, false);
  composer.setPixelRatio(pixelRatio);
  composer.setSize(innerWidth, innerHeight);
  bloom.resolution.set(Math.floor(innerWidth * pixelRatio * 0.5), Math.floor(innerHeight * pixelRatio * 0.5));
}
addEventListener('resize', resize);

// Automatic quality scaling: drops DPR & bloom cleanly if GPU is weak
const TIERS = ['high', 'balanced', 'fast'];
let quality = TIERS.includes(params.get('quality')) ? params.get('quality') : 'high';
function setQuality(q) {
  quality = q;
  pixelRatio = q === 'high' ? Math.min(devicePixelRatio, 1.25) : q === 'balanced' ? 1.0 : 0.8;
  bloom.enabled = q !== 'fast';
  renderer.shadowMap.enabled = q !== 'fast';
  resize();
}
setQuality(quality);

const perf = { sum: 0, n: 0, since: 0 };
function watchFrameTime(dt, now) {
  if (params.has('quality') || dt > 0.25) return;
  perf.sum += dt;
  perf.n++;
  if (now - perf.since > 2.0 && perf.n > 35) {
    if (perf.sum / perf.n > 1 / 42 && quality !== 'fast') {
      setQuality(TIERS[TIERS.indexOf(quality) + 1]);
    }
    perf.sum = 0;
    perf.n = 0;
    perf.since = now;
  }
}

// =========================================================================
// 2. SCROLL-DRIVEN CAMERA SPLINE
// =========================================================================
const posCurve = new THREE.CatmullRomCurve3(
  CHAPTERS.map((c) => new THREE.Vector3(...c.cam.pos)),
  false,
  'catmullrom',
  0.42,
);
const tgtCurve = new THREE.CatmullRomCurve3(
  CHAPTERS.map((c) => new THREE.Vector3(...c.cam.tgt)),
  false,
  'catmullrom',
  0.42,
);

let targetScrollT = 0;
let smoothScrollT = 0;
const _camPos = new THREE.Vector3();
const _camTgt = new THREE.Vector3();

function computeScrollProgress() {
  const maxScroll = Math.max(document.documentElement.scrollHeight - innerHeight, 1);
  return THREE.MathUtils.clamp(scrollY / maxScroll, 0, 1);
}

// =========================================================================
// 3. STORY DOM, RAIL, AND 22-REPO ARCHIVE MODAL
// =========================================================================
const storyEl = document.getElementById('story-scroll');
const railEl = document.getElementById('chapter-rail');

function renderStory() {
  const t = UI_TEXT[lang];
  storyEl.innerHTML = CHAPTERS.map((ch, idx) => {
    const align = idx === CHAPTERS.length - 1 ? 'align-center' : idx % 2 === 0 ? '' : 'align-right';
    const lead = ch.leadRepo ? REPO_MAP.get(ch.leadRepo) : null;
    const repoRows = ch.repos
      .map((name) => REPO_MAP.get(name))
      .filter(Boolean)
      .slice(0, 4)
      .map(
        (r) => `
        <button class="repo-row" type="button" data-open-project="${r.name}" style="width:100%;text-align:left;cursor:pointer;">
          <div class="repo-meta">
            <div class="repo-name">
              <span>${r.name}</span>
              ${r.homepage ? '<span class="live-badge">LIVE</span>' : ''}
              ${r.stars > 0 ? `<span class="live-badge">★ ${r.stars}</span>` : ''}
            </div>
            <p class="repo-desc">${r.desc[lang]}</p>
          </div>
          <span class="lang-badge">${r.language}</span>
        </button>`,
      )
      .join('');

    const extraCount = ch.repos.length > 4 ? ch.repos.length - 4 : 0;

    return `
      <section class="story-section ${align}" id="chapter-${ch.id}" data-chapter-idx="${idx}">
        <article class="story-card">
          ${
            lead && idx > 0 && idx < CHAPTERS.length - 1
              ? `<img class="chapter-lead-thumb" src="${lead.image}" alt="${lead.name}" data-open-project="${lead.name}" loading="lazy" />`
              : ''
          }
          <p class="eyebrow">${ch.era}</p>
          ${idx === 0 ? `<h1>${ch.title[lang]}</h1>` : `<h2>${ch.title[lang]}</h2>`}
          <p class="story-subtitle">${ch.subtitle[lang]}</p>
          <p class="story-body">${ch.story[lang]}</p>
          ${
            idx === 0
              ? `
            <div class="hero-stats">
              <div class="stat-box"><strong>${PROFILE.stats.repos}</strong><span>Repos</span></div>
              <div class="stat-box"><strong>${PROFILE.stats.stacks}+</strong><span>Core Stacks</span></div>
              <div class="stat-box"><strong>${PROFILE.stats.years}</strong><span>Journey</span></div>
            </div>
            <div class="stack-chips">
              ${PROFILE.coreStack.map((s) => `<span class="chip">${s}</span>`).join('')}
            </div>
            <div class="scroll-cue">${t.scrollCue}</div>`
              : ''
          }
          ${repoRows ? `<div class="chapter-repos">${repoRows}</div>` : ''}
          ${
            extraCount > 0
              ? `<div class="cta-row"><button class="pill-btn pill-accent" data-open-archive="nextjs" type="button">+${extraCount} repo Next.js lainnya →</button></div>`
              : ''
          }
          ${
            idx === CHAPTERS.length - 1
              ? `
            <div class="cta-row">
              <button class="cta-btn" data-open-feedback="1" type="button">${t.fbSubmit}</button>
              <button class="cta-btn cta-secondary" data-open-archive="all" type="button">${t.viewAll}</button>
              <a class="cta-btn cta-secondary" href="mailto:${PROFILE.email}">${t.contactMe}</a>
            </div>`
              : ''
          }
        </article>
      </section>
    `;
  }).join('');

  railEl.innerHTML = CHAPTERS.map(
    (ch, idx) =>
      `<button class="rail-dot" type="button" data-jump="${idx}" title="${ch.index} · ${ch.title[lang]}" aria-label="${ch.title[lang]}" aria-current="${idx === activeChapterIdx ? 'step' : 'false'}"></button>`,
  ).join('');

  storyEl.querySelectorAll('[data-open-archive]').forEach((btn) => {
    btn.addEventListener('click', () => openArchive(btn.dataset.openArchive));
  });
  storyEl.querySelectorAll('[data-open-feedback]').forEach((btn) => {
    btn.addEventListener('click', openFeedbackModal);
  });
  storyEl.querySelectorAll('[data-open-project]').forEach((btn) => {
    btn.addEventListener('click', () => openProjectModal(btn.dataset.openProject));
  });
  railEl.querySelectorAll('[data-jump]').forEach((btn) => {
    btn.addEventListener('click', () => jumpToChapter(Number(btn.dataset.jump)));
  });

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n;
    if (key === 'exploreBtn') {
      el.textContent = exploreMode ? t.exploreActive : t.exploreBtn;
    } else if (t[key]) {
      el.textContent = t[key];
    }
  });
  document.getElementById('archive-search').placeholder = t.searchPlaceholder;
  document.documentElement.lang = lang;
  syncActiveChapterUI();
}

function syncActiveChapterUI() {
  document.querySelectorAll('.story-section').forEach((sec) => {
    sec.classList.toggle('is-active', Number(sec.dataset.chapterIdx) === activeChapterIdx);
  });
  railEl.querySelectorAll('.rail-dot').forEach((dot) => {
    dot.setAttribute('aria-current', Number(dot.dataset.jump) === activeChapterIdx ? 'step' : 'false');
  });
}

function jumpToChapter(idx) {
  const clamped = THREE.MathUtils.clamp(idx, 0, CHAPTERS.length - 1);
  if (exploreMode) toggleExplore(false);
  const targetSec = document.querySelector(`[data-chapter-idx="${clamped}"]`);
  if (targetSec) targetSec.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth' });
}

// ---- Archive Modal (all 22 repos)
const archiveModal = document.getElementById('archive-modal');
const archiveGrid = document.getElementById('archive-grid');
const archiveSearch = document.getElementById('archive-search');
let currentCat = 'all';

function renderArchive() {
  const q = archiveSearch.value.trim().toLowerCase();
  const filtered = ALL_REPOS.filter((r) => {
    const catOk = currentCat === 'all' || r.category === currentCat;
    const text = `${r.name} ${r.language} ${r.stack.join(' ')} ${r.desc.id} ${r.desc.en}`.toLowerCase();
    return catOk && (!q || text.includes(q));
  });

  archiveGrid.innerHTML = filtered
    .map(
      (r) => `
      <button class="archive-card" type="button" data-open-project="${r.name}">
        <div>
          <img class="archive-thumb" src="${r.image}" alt="${r.name}" loading="lazy" />
          <div class="archive-card-top" style="margin-top:10px">
            <h3>${r.name}</h3>
            <span class="lang-badge">${r.language}</span>
          </div>
          <p style="margin-top:6px">${r.desc[lang]}</p>
        </div>
        <div class="archive-card-foot">
          <span>${r.stack.slice(0, 3).join(' · ')}</span>
          <span>${r.homepage ? 'LIVE · DOCS ↗' : `${r.date} · DOCS`}</span>
        </div>
      </button>`,
    )
    .join('');

  archiveGrid.querySelectorAll('[data-open-project]').forEach((btn) => {
    btn.addEventListener('click', () => {
      closeArchive();
      openProjectModal(btn.dataset.openProject);
    });
  });
}

// ---- Project Documentation & Visual Preview Modal
const projectModal = document.getElementById('project-modal');
const projectTitle = document.getElementById('project-modal-title');
const projectMeta = document.getElementById('project-modal-meta');
const projectBody = document.getElementById('project-modal-body');

function openProjectModal(repoName) {
  const r = REPO_MAP.get(repoName);
  if (!r) return;
  const t = UI_TEXT[lang];
  projectMeta.textContent = `${r.language.toUpperCase()} · ${r.date.toUpperCase()}${r.stars ? ` · ★ ${r.stars}` : ''}`;
  projectTitle.textContent = r.name;

  projectBody.innerHTML = `
    <img class="project-hero-img" src="${r.image}" alt="${r.name} preview" />
    <p class="story-body" style="margin:0">${r.desc[lang]}</p>
    <div class="stack-chips" style="margin:0">
      ${r.stack.map((s) => `<span class="chip">${s}</span>`).join('')}
    </div>
    <div class="doc-grid">
      <div class="doc-box">
        <h3>${t.docFeatures}</h3>
        <ul class="doc-list">
          ${r.features[lang].map((f) => `<li>${f}</li>`).join('')}
        </ul>
      </div>
      <div class="doc-box">
        <h3>${t.docArch}</h3>
        <p>${r.architecture[lang]}</p>
      </div>
    </div>
    <div class="cta-row" style="margin:0">
      ${r.homepage ? `<a class="cta-btn" href="${r.homepage}" target="_blank" rel="noopener noreferrer">${t.openLive}</a>` : ''}
      <a class="cta-btn ${r.homepage ? 'cta-secondary' : ''}" href="${r.url}" target="_blank" rel="noopener noreferrer">${t.openGithub}</a>
    </div>
    <p style="margin:0;font-size:11.5px;color:var(--muted);font-family:var(--font-mono)">${t.swapHint}</p>
  `;
  projectModal.hidden = false;
}

function closeProjectModal() {
  projectModal.hidden = true;
}

document.getElementById('btn-close-project').addEventListener('click', closeProjectModal);
document.getElementById('project-backdrop').addEventListener('click', closeProjectModal);

// ---- About & GitHub Stats Modal
const aboutModal = document.getElementById('about-modal');
const aboutBody = document.getElementById('about-modal-body');

function openAboutModal() {
  const t = UI_TEXT[lang];
  aboutBody.innerHTML = `
    <div class="about-hero">
      <img class="about-avatar" src="${PROFILE.avatarUrl}" alt="${PROFILE.name}" />
      <div>
        <p class="eyebrow" style="margin-bottom:4px">${PROFILE.handle} · ${PROFILE.location}</p>
        <p class="story-body" style="margin:0">${PROFILE.about[lang]}</p>
      </div>
    </div>
    <div class="focus-grid">
      ${PROFILE.focusAreas
        .map(
          (f) => `
        <div class="doc-box">
          <h3>${f.title[lang]}</h3>
          <p>${f.desc[lang]}</p>
        </div>`,
        )
        .join('')}
    </div>
    <div class="stats-img-grid">
      <img src="https://github-readme-stats.vercel.app/api?username=starfollowme&show_icons=true&count_private=true&theme=tokyonight&hide_border=true" alt="GitHub Stats" loading="lazy" />
      <img src="https://github-readme-stats.vercel.app/api/top-langs/?username=starfollowme&layout=compact&langs_count=8&theme=tokyonight&hide_border=true" alt="Top Languages" loading="lazy" />
    </div>
    <div class="cta-row" style="margin:0">
      <a class="cta-btn" href="mailto:${PROFILE.email}">${t.contactMe}</a>
      <a class="cta-btn cta-secondary" href="${PROFILE.githubUrl}" target="_blank" rel="noopener noreferrer">${t.githubProfile}</a>
    </div>
  `;
  aboutModal.hidden = false;
}

function closeAboutModal() {
  aboutModal.hidden = true;
}

document.getElementById('btn-about').addEventListener('click', openAboutModal);
document.getElementById('btn-close-about').addEventListener('click', closeAboutModal);
document.getElementById('about-backdrop').addEventListener('click', closeAboutModal);

// ---- Private Feedback Modal (Supabase Write-Only)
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
  if (!isSupabaseConfigured) {
    feedbackWarn.hidden = false;
    feedbackWarn.innerHTML =
      lang === 'id'
        ? '<strong>Supabase belum terhubung.</strong> Tambahkan <code>VITE_SUPABASE_URL</code> dan <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> di Vercel Environment Variables.'
        : '<strong>Supabase is not configured yet.</strong> Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> in Vercel Environment Variables.';
  } else {
    feedbackWarn.hidden = true;
  }
  feedbackModal.hidden = false;
}

function closeFeedbackModal() {
  feedbackModal.hidden = true;
}

feedbackForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  feedbackStatus.classList.remove('is-error');
  if (!isSupabaseConfigured) {
    feedbackStatus.classList.add('is-error');
    feedbackStatus.textContent = lang === 'id' ? 'Set env Supabase dulu ya!' : 'Configure Supabase env vars first!';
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
    feedbackStatus.textContent = lang === 'id' ? 'Gagal kirim. Cek RLS / tabel Supabase.' : 'Submit failed. Check Supabase table/RLS.';
    return;
  }
  feedbackForm.reset();
  updateStarsUI(5);
  feedbackStatus.textContent = lang === 'id' ? '✓ Feedback privat berhasil terkirim!' : '✓ Private feedback sent!';
});

document.getElementById('btn-feedback').addEventListener('click', openFeedbackModal);
document.getElementById('btn-close-feedback').addEventListener('click', closeFeedbackModal);
document.getElementById('feedback-backdrop').addEventListener('click', closeFeedbackModal);

// ---- Private Owner Admin Inbox (?admin or Ctrl+Shift+A)
const adminModal = document.getElementById('admin-modal');
const adminLoginForm = document.getElementById('admin-login-form');
const adminLoginStatus = document.getElementById('admin-login-status');
const adminInboxView = document.getElementById('admin-inbox-view');
const adminList = document.getElementById('admin-feedback-list');
const adminTotal = document.getElementById('admin-total');
const adminAvg = document.getElementById('admin-avg');

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function loadAdminInbox() {
  adminList.innerHTML = '<p style="margin:0;font-size:13px;color:var(--muted)">Memuat inbox feedback...</p>';
  const { data, error } = await fetchAdminFeedback(100);
  if (error) {
    adminList.innerHTML = '<p style="margin:0;font-size:13px;color:#fda4af">Gagal membaca feedback. Pastikan sudah menjalankan SQL policy Owner Read di Supabase.</p>';
    return;
  }
  adminTotal.textContent = String(data.length);
  const avg = data.length ? (data.reduce((s, r) => s + (r.rating || 5), 0) / data.length).toFixed(1) : '0.0';
  adminAvg.textContent = `${avg} ★`;

  if (!data.length) {
    adminList.innerHTML = '<p style="margin:0;font-size:13px;color:var(--muted)">Belum ada feedback masuk.</p>';
    return;
  }

  adminList.innerHTML = data
    .map((item) => {
      const stars = '★'.repeat(item.rating || 5) + '☆'.repeat(5 - (item.rating || 5));
      const dt = item.created_at
        ? new Date(item.created_at).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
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
              <button class="pill-btn" type="button" data-del-fb="${item.id}" style="padding:5px 10px;font-size:11px;border-color:rgba(244,63,94,0.45);color:#fda4af">Hapus</button>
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
      btn.textContent = '…';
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
  adminLoginStatus.textContent = 'Masuk...';
  const email = document.getElementById('admin-email').value.trim();
  const pass = document.getElementById('admin-pass').value;
  const { error } = await adminSignIn(email, pass);
  if (error) {
    adminLoginStatus.classList.add('is-error');
    adminLoginStatus.textContent = 'Email / password salah atau user belum dibuat di Supabase Auth.';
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

function openArchive(cat = 'all') {
  currentCat = cat;
  document.querySelectorAll('#archive-filters button').forEach((b) => {
    b.setAttribute('aria-selected', String(b.dataset.cat === currentCat));
  });
  renderArchive();
  archiveModal.hidden = false;
}

function closeArchive() {
  archiveModal.hidden = true;
}

document.getElementById('btn-archive').addEventListener('click', () => openArchive('all'));
document.getElementById('btn-close-archive').addEventListener('click', closeArchive);
document.getElementById('archive-backdrop').addEventListener('click', closeArchive);
document.querySelectorAll('#archive-filters button').forEach((b) => {
  b.addEventListener('click', () => {
    currentCat = b.dataset.cat;
    document.querySelectorAll('#archive-filters button').forEach((x) => {
      x.setAttribute('aria-selected', String(x === b));
    });
    renderArchive();
  });
});
archiveSearch.addEventListener('input', renderArchive);

// ---- Explore Mode Toggle
const btnExplore = document.getElementById('btn-explore');
const exploreBanner = document.getElementById('explore-banner');

function toggleExplore(force) {
  exploreMode = typeof force === 'boolean' ? force : !exploreMode;
  document.body.classList.toggle('explore-mode', exploreMode);
  controls.enabled = exploreMode;
  btnExplore.setAttribute('aria-pressed', String(exploreMode));
  exploreBanner.hidden = !exploreMode;
  const label = btnExplore.querySelector('[data-i18n="exploreBtn"]');
  if (label) label.textContent = exploreMode ? UI_TEXT[lang].exploreActive : UI_TEXT[lang].exploreBtn;
}

btnExplore.addEventListener('click', () => toggleExplore());
document.getElementById('btn-exit-explore').addEventListener('click', () => toggleExplore(false));

// ---- Language Toggle
document.getElementById('btn-lang').addEventListener('click', () => {
  lang = lang === 'id' ? 'en' : 'id';
  renderStory();
  if (!archiveModal.hidden) renderArchive();
});

// ---- Lighting Controls
const lightButtons = [...document.querySelectorAll('[data-light]')];
const autoLightBtn = document.getElementById('btn-auto-light');

function syncLightButtons() {
  lightButtons.forEach((b) => b.setAttribute('aria-pressed', String(!autoLight && b.dataset.light === env.current)));
  autoLightBtn.setAttribute('aria-pressed', String(autoLight));
}

lightButtons.forEach((b) => {
  b.addEventListener('click', () => {
    autoLight = false;
    env.set(b.dataset.light, 1.5);
    syncLightButtons();
  });
});

autoLightBtn.addEventListener('click', () => {
  autoLight = true;
  env.set(CHAPTERS[activeChapterIdx].light, 1.5);
  syncLightButtons();
});

// ---- Keyboard Shortcuts
addEventListener('keydown', (e) => {
  if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'a') {
    e.preventDefault();
    adminModal.hidden ? openAdminModal() : closeAdminModal();
    return;
  }
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
  if (e.key === 'Escape') {
    if (!adminModal.hidden) closeAdminModal();
    else if (!feedbackModal.hidden) closeFeedbackModal();
    else if (!projectModal.hidden) closeProjectModal();
    else if (!aboutModal.hidden) closeAboutModal();
    else if (!archiveModal.hidden) closeArchive();
  }
  if (e.key.toLowerCase() === 'e') toggleExplore();
  if (e.key.toLowerCase() === 'a') archiveModal.hidden ? openArchive('all') : closeArchive();
  const num = Number(e.key);
  if (num >= 1 && num <= CHAPTERS.length) jumpToChapter(num - 1);
});

renderStory();
syncLightButtons();

if (params.has('chapter')) {
  const ci = THREE.MathUtils.clamp(Number(params.get('chapter')) || 0, 0, CHAPTERS.length - 1);
  requestAnimationFrame(() => {
    const el = document.getElementById(`chapter-${CHAPTERS[ci].id}`);
    if (el) window.scrollTo({ top: el.offsetTop, behavior: 'instant' });
    smoothScrollT = computeScrollProgress();
  });
} else if (location.hash.startsWith('#chapter-')) {
  requestAnimationFrame(() => {
    const el = document.querySelector(location.hash);
    if (el) window.scrollTo({ top: el.offsetTop, behavior: 'instant' });
    smoothScrollT = computeScrollProgress();
  });
}

// ---- 3D Cursor Parallax & Clickable 3D Billboards (Raycaster)
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2(99, 99);
let mouseNormX = 0;
let mouseNormY = 0;
let smoothMouseX = 0;
let smoothMouseY = 0;
let hoveredRepo = null;
const billboardTip = document.getElementById('billboard-tip');
const scrollBarEl = document.getElementById('scroll-progress');
const hudSectorEl = document.getElementById('hud-sector');
const hudFpsEl = document.getElementById('hud-fps');

addEventListener('pointermove', (e) => {
  mouseNormX = (e.clientX / innerWidth) * 2 - 1;
  mouseNormY = (e.clientY / innerHeight) * 2 - 1;
  pointerNDC.set(mouseNormX, -mouseNormY);

  // Only raycast against 3D billboards when pointer is over the canvas (not modals/cards)
  const overCanvas = e.target === canvas || e.target.classList.contains('story-section');
  if (!overCanvas || !world.clickables?.length) {
    if (hoveredRepo) {
      hoveredRepo = null;
      billboardTip.hidden = true;
      document.body.style.cursor = '';
    }
    return;
  }

  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObjects(world.clickables, false);
  if (hits.length > 0 && hits[0].distance < 55) {
    const repo = hits[0].object.userData.repoName;
    hoveredRepo = repo;
    document.body.style.cursor = 'pointer';
    billboardTip.textContent = lang === 'id' ? `Buka Dokumentasi: ${repo}` : `Open Docs: ${repo}`;
    billboardTip.style.left = `${e.clientX}px`;
    billboardTip.style.top = `${e.clientY}px`;
    billboardTip.hidden = false;
  } else if (hoveredRepo) {
    hoveredRepo = null;
    billboardTip.hidden = true;
    document.body.style.cursor = '';
  }
}, { passive: true });

addEventListener('click', (e) => {
  if (!hoveredRepo) return;
  const overCanvas = e.target === canvas || e.target.classList.contains('story-section');
  if (overCanvas) {
    openProjectModal(hoveredRepo);
    billboardTip.hidden = true;
  }
});

window.__app = { scene, camera, controls, renderer, env, setQuality, CHAPTERS, ALL_REPOS, jumpToChapter, toggleExplore };

// =========================================================================
// 4. FRAME LOOP (Pauses automatically when tab is hidden)
// =========================================================================
let frames = 0;
let last = performance.now() / 1000;
let fpsAccum = 0;
let fpsFrames = 0;

function frame() {
  requestAnimationFrame(frame);
  if (document.hidden) return;

  const now = performance.now() / 1000;
  const dt = Math.min(now - last, 0.1);
  last = now;
  U.uTime.value = now;

  // Update lightweight live FPS telemetry twice per second
  fpsAccum += dt;
  fpsFrames++;
  if (fpsAccum >= 0.5) {
    const fps = Math.round(fpsFrames / fpsAccum);
    if (hudFpsEl) hudFpsEl.textContent = `${fps} FPS`;
    fpsAccum = 0;
    fpsFrames = 0;
  }

  if (!exploreMode) {
    targetScrollT = computeScrollProgress();
    const damp = REDUCED ? 1 : 1 - Math.exp(-6.2 * dt);
    const prevT = smoothScrollT;
    smoothScrollT = THREE.MathUtils.lerp(smoothScrollT, targetScrollT, damp);
    if (scrollBarEl) scrollBarEl.style.width = `${(smoothScrollT * 100).toFixed(2)}%`;

    // Lusion-style Warp Velocity: gently widens FOV & stretches stardust while flying between planets!
    const vel = Math.min(Math.abs(smoothScrollT - prevT) / Math.max(dt, 0.001) * 2.2, 1.0);
    U.uWarp.value = THREE.MathUtils.lerp(U.uWarp.value, REDUCED ? 0 : vel, 0.14);
    const targetFov = fitFov(camera.aspect, 40 + U.uWarp.value * 7.5);
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov = targetFov;
      camera.updateProjectionMatrix();
    }

    posCurve.getPoint(smoothScrollT, _camPos);
    tgtCurve.getPoint(smoothScrollT, _camTgt);

    if (!REDUCED) {
      const mDamp = 1 - Math.exp(-4.5 * dt);
      smoothMouseX = THREE.MathUtils.lerp(smoothMouseX, mouseNormX, mDamp);
      smoothMouseY = THREE.MathUtils.lerp(smoothMouseY, mouseNormY, mDamp);
      _camPos.x += smoothMouseX * 0.85 + Math.cos(now * 0.4) * 0.12;
      _camPos.y += -smoothMouseY * 0.55 + Math.sin(now * 0.6) * 0.12;
    }

    camera.position.copy(_camPos);
    controls.target.copy(_camTgt);
    camera.lookAt(controls.target);

    // Project 3D cursor point ~14m in front of camera so cosmic stardust reacts around the pointer!
    raycaster.setFromCamera(pointerNDC, camera);
    raycaster.ray.at(14, U.uPointer.value);

    const idx = Math.round(smoothScrollT * (CHAPTERS.length - 1));
    if (idx !== activeChapterIdx) {
      activeChapterIdx = idx;
      syncActiveChapterUI();
      if (hudSectorEl) {
        const ch = CHAPTERS[idx];
        hudSectorEl.textContent = `ORBIT ${ch.index} · ${ch.subtitle.en.toUpperCase()}`;
      }
      if (autoLight) env.set(CHAPTERS[idx].light, 1.6);
    }
  } else {
    U.uWarp.value = THREE.MathUtils.lerp(U.uWarp.value, 0, 0.1);
    controls.update();
  }

  env.update(camera);
  world.update(now);

  bloom.strength = 0.44 + U.uWarp.value * 0.22;
  bloom.threshold = 0.62;

  if (bloom.enabled) {
    composer.render();
  } else {
    renderer.render(scene, camera);
  }
  watchFrameTime(dt, now);

  if (++frames === 3) {
    const loaderEl = document.getElementById('loader');
    loaderEl.classList.add('done');
    setTimeout(() => {
      loaderEl.hidden = true;
    }, 550);
    window.__ready = true;
  }
}

requestAnimationFrame(frame);
