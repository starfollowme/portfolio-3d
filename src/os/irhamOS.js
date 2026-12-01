// Real Working Desktop Operating System: IrhamOS 2.6
// Draggable, focusable, closeable/minimizable/maximizable windows with 5 full apps:
// Projects.app (6 Featured + 22 Repos + Architecture Docs), Terminal.app (real CLI),
// About.app (Bio + Bento Stack + Timeline), Feedback.app (Write-Only Supabase), Admin.app (Owner Inbox).

import {
  ALL_REPOS,
  FEATURED_PROJECTS,
  PROFILE,
  SKILL_GROUPS,
  TIMELINE,
} from '../data/portfolio.js';
import {
  adminSignIn,
  adminSignOut,
  deleteAdminFeedback,
  fetchAdminFeedback,
  getAdminSession,
  isSupabaseConfigured,
  submitFeedback,
} from '../lib/supabase.js';

const REPO_MAP = new Map(ALL_REPOS.map((r) => [r.name, r]));

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const OS_COPY = {
  id: {
    deskBtn: 'Desk 3D',
    fullscreenBtn: 'Layar Penuh',
    framedBtn: 'Frame Monitor',
    featuredTab: 'Unggulan (6)',
    allReposTab: 'Semua 22 Repo',
    searchPlaceholder: 'Cari repo, bahasa, atau stack...',
    filterAll: 'Semua (22)',
    inspectBtn: 'Arsitektur',
    githubBtn: 'GitHub ↗',
    backProjects: '← Kembali ke Proyek',
    docFeatures: 'Fitur Utama',
    docArch: 'Arsitektur & Stack',
    openGithub: 'Buka di GitHub ↗',
    aboutOverview: 'Profil & Stack',
    aboutTimeline: 'Perjalanan',
    copyEmail: 'Salin Email',
    copied: 'Tersalin ✓',
    fbTitle: 'Kirim Pesan atau Masukan Privat',
    fbPrivacy: 'Pesan bersifat privat (write-only) dan hanya bisa dibaca oleh Muhammad Irham Bachtiar.',
    fbName: 'Nama',
    fbNamePh: 'Nama kamu...',
    fbRole: 'Peran / Instansi (Opsional)',
    fbRolePh: 'HRD, Tech Lead, Teman...',
    fbRating: 'Rating Portofolio',
    fbMessage: 'Pesan / Masukan',
    fbMessagePh: 'Tulis kesan, masukan, atau tawaran kolaborasi...',
    fbSubmit: 'Kirim Pesan Privat',
    fbSending: 'Mengirim...',
    fbSent: '✓ Pesan privat berhasil dikirim ke Irham!',
    fbErr: 'Gagal mengirim pesan. Coba lagi.',
    fbNoCfg: 'Supabase belum terhubung. Aktifkan VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY.',
    adminTitle: 'Owner Admin Inbox',
    adminNote: 'Login menggunakan akun admin untuk membuka & mengelola pesan masuk.',
    adminEmailPh: 'Email admin...',
    adminPassPh: 'Password admin...',
    adminLoginBtn: 'Masuk Inbox',
    adminVerifying: 'Memverifikasi...',
    adminInvalid: 'Email atau password admin tidak valid.',
    adminTotal: 'Total Pesan',
    adminAvg: 'Rata-rata Rating',
    adminEmpty: 'Belum ada pesan masuk.',
    adminRefresh: 'Refresh',
    adminLogout: 'Logout',
    adminDelete: 'Hapus',
    termPlaceholder: 'Ketik perintah (help, neofetch, projects, open absen)...',
    termBootHint: "Ketik 'help' untuk daftar perintah, atau klik chip perintah cepat di atas.",
    phoneShortcut: 'HP 3D',
  },
  en: {
    deskBtn: '3D Desk',
    fullscreenBtn: 'Fullscreen',
    framedBtn: 'Monitor Frame',
    featuredTab: 'Featured (6)',
    allReposTab: 'All 22 Repos',
    searchPlaceholder: 'Search repo, language, or stack...',
    filterAll: 'All (22)',
    inspectBtn: 'Architecture',
    githubBtn: 'GitHub ↗',
    backProjects: '← Back to Projects',
    docFeatures: 'Key Features',
    docArch: 'Architecture & Stack',
    openGithub: 'Open on GitHub ↗',
    aboutOverview: 'Profile & Stack',
    aboutTimeline: 'Timeline',
    copyEmail: 'Copy Email',
    copied: 'Copied ✓',
    fbTitle: 'Send Private Feedback or Inquiry',
    fbPrivacy: 'Strictly private (write-only) — delivered directly to Muhammad Irham Bachtiar.',
    fbName: 'Name',
    fbNamePh: 'Your name...',
    fbRole: 'Role / Company (Optional)',
    fbRolePh: 'Recruiter, Engineer, Friend...',
    fbRating: 'Portfolio Rating',
    fbMessage: 'Message / Feedback',
    fbMessagePh: 'Share thoughts, feedback, or collaboration opportunities...',
    fbSubmit: 'Send Private Message',
    fbSending: 'Sending...',
    fbSent: '✓ Private message sent to Irham!',
    fbErr: 'Failed to send message. Please try again.',
    fbNoCfg: 'Supabase is not configured. Set VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY.',
    adminTitle: 'Owner Admin Inbox',
    adminNote: 'Sign in with your administrator credentials to view & manage private messages.',
    adminEmailPh: 'Admin email...',
    adminPassPh: 'Admin password...',
    adminLoginBtn: 'Sign In',
    adminVerifying: 'Verifying...',
    adminInvalid: 'Invalid administrator credentials.',
    adminTotal: 'Total Messages',
    adminAvg: 'Average Rating',
    adminEmpty: 'No messages received yet.',
    adminRefresh: 'Refresh',
    adminLogout: 'Logout',
    adminDelete: 'Delete',
    termPlaceholder: 'Type command (help, neofetch, projects, open absen)...',
    termBootHint: "Type 'help' for all commands, or click any quick chip above.",
    phoneShortcut: '3D Phone',
  },
};

const APP_META = {
  projects: {
    id: 'projects',
    title: 'Projects.app',
    short: 'Projects',
    accent: '#38bdf8',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
  },
  terminal: {
    id: 'terminal',
    title: 'Terminal.app',
    short: 'Terminal',
    accent: '#f59e0b',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>',
  },
  about: {
    id: 'about',
    title: 'About & Timeline.app',
    short: 'About',
    accent: '#818cf8',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 20c1.6-4 5-6 8-6s6.4 2 8 6"/></svg>',
  },
  feedback: {
    id: 'feedback',
    title: 'Feedback.app',
    short: 'Feedback',
    accent: '#34d399',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
  },
  admin: {
    id: 'admin',
    title: 'Admin.app',
    short: 'Admin',
    accent: '#fb7185',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
  },
};

const SKILL_ICONS = {
  layout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>',
  server: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="7" rx="2"/><rect x="2" y="14" width="20" height="7" rx="2"/><circle cx="6" cy="6.5" r="1"/><circle cx="6" cy="17.5" r="1"/></svg>',
  smartphone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="2" width="14" height="20" rx="2"/><path d="M12 18h.01"/></svg>',
  git: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="6" cy="6" r="3"/><circle cx="18" cy="18" r="3"/><circle cx="18" cy="6" r="3"/><path d="M6 9v12M18 9a9 9 0 0 1-9 9"/></svg>',
};

export function createIrhamOS(mountEl, {
  initialLang = 'id',
  onExitToDesk = () => {},
  onToggleFullscreen = () => {},
  onSwitchToPhone = () => {},
  onLangChange = () => {},
  getMode = () => 'monitor',
} = {}) {
  let lang = initialLang;
  let zTop = 20;
  let focusedApp = 'projects';

  // App-specific internal state
  let projectsTab = 'featured'; // 'featured' | 'repos'
  let projectsCat = 'all';
  let projectsQuery = '';
  let inspectedRepo = null;
  let aboutTab = 'overview'; // 'overview' | 'timeline'
  let fbRating = 5;
  let termHistory = [];
  let termHistIdx = -1;
  let termEntries = [];
  let adminSessionChecked = false;

  // Window state registry
  const windows = {
    projects: { open: true, minimized: false, maximized: false, z: 12, x: 102, y: 16, w: 700, h: 585 },
    terminal: { open: true, minimized: false, maximized: false, z: 14, x: 816, y: 34, w: 460, h: 540 },
    about: { open: false, minimized: false, maximized: false, z: 10, x: 145, y: 28, w: 740, h: 560 },
    feedback: { open: false, minimized: false, maximized: false, z: 10, x: 240, y: 42, w: 580, h: 530 },
    admin: { open: false, minimized: false, maximized: false, z: 10, x: 280, y: 46, w: 540, h: 490 },
  };

  // Build static OS chrome shell once
  mountEl.innerHTML = `
    <div class="os-shell">
      <header class="os-menubar">
        <div class="os-menu-left">
          <span class="os-logo-pill">
            <span class="os-logo-dot" aria-hidden="true"></span>
            <strong>IrhamOS</strong>
            <span class="os-ver">2.6</span>
          </span>
          <span id="os-active-app" class="os-active-app">Projects.app</span>
          <nav class="os-menu-links" aria-label="OS App Shortcuts">
            <button type="button" data-launch="projects">Projects</button>
            <button type="button" data-launch="terminal">Terminal</button>
            <button type="button" data-launch="about">About</button>
            <button type="button" data-launch="feedback">Feedback</button>
          </nav>
        </div>

        <div class="os-menu-right">
          <button id="os-btn-lang" class="os-top-btn" type="button" aria-label="Toggle Language">ID / EN</button>
          <button id="os-btn-desk" class="os-top-btn os-top-btn-accent" type="button">Desk 3D</button>
          <button id="os-btn-fullscreen" class="os-top-btn" type="button">Fullscreen</button>
          <button id="os-btn-admin" class="os-top-btn os-top-lock" type="button" title="Admin Inbox" aria-label="Admin Inbox">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
          </button>
          <span id="os-clock" class="os-clock">--:-- WIB</span>
        </div>
      </header>

      <div id="os-workspace" class="os-workspace">
        <div class="os-wallpaper-grid" aria-hidden="true"></div>
        <div class="os-wallpaper-watermark" aria-hidden="true">
          <span>IrhamOS 2.6</span>
          <small>@starfollowme · Bandung</small>
        </div>

        <aside class="os-desktop-icons" aria-label="Desktop Shortcuts">
          ${Object.values(APP_META)
            .map(
              (app) => `
            <button class="os-desk-icon" type="button" data-launch="${app.id}">
              <span class="os-icon-tile" style="--ic-accent:${app.accent}">${app.icon}</span>
              <span class="os-icon-label">${app.short}</span>
            </button>`,
            )
            .join('')}
        </aside>

        <div id="os-windows" class="os-windows"></div>
      </div>

      <footer class="os-dock-wrap">
        <nav id="os-dock" class="os-dock" aria-label="Application Dock">
          ${Object.values(APP_META)
            .map(
              (app) => `
            <button class="os-dock-item" type="button" data-dock-app="${app.id}" aria-label="${app.title}">
              <span class="os-dock-tooltip">${app.title}</span>
              <span class="os-dock-tile" style="--ic-accent:${app.accent}">${app.icon}</span>
              <span class="os-dock-dot" aria-hidden="true"></span>
            </button>`,
            )
            .join('')}
          <span class="os-dock-sep" aria-hidden="true"></span>
          <button id="os-dock-phone" class="os-dock-item" type="button" aria-label="3D Phone View">
            <span class="os-dock-tooltip" data-os-i18n="phoneShortcut">HP 3D</span>
            <span class="os-dock-tile" style="--ic-accent:#2dd4bf">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="2" width="14" height="20" rx="2"/><path d="M12 18h.01"/></svg>
            </span>
          </button>
          <button id="os-dock-desk" class="os-dock-item" type="button" aria-label="Return to 3D Desk">
            <span class="os-dock-tooltip" data-os-i18n="deskBtn">Desk 3D</span>
            <span class="os-dock-tile" style="--ic-accent:#eab308">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 10h18M5 10v9M19 10v9M8 10V6a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v4"/></svg>
            </span>
          </button>
          <a class="os-dock-item" href="${PROFILE.githubUrl}" target="_blank" rel="noopener noreferrer" aria-label="GitHub @starfollowme">
            <span class="os-dock-tooltip">GitHub ↗</span>
            <span class="os-dock-tile" style="--ic-accent:#94a3b8">
              <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.38-3.88-1.38-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.2 1.77 1.2 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.56-.29-5.25-1.28-5.25-5.7 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.47.11-3.06 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.79 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.77.12 3.06.74.81 1.18 1.84 1.18 3.1 0 4.43-2.7 5.4-5.27 5.68.42.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5z"/></svg>
            </span>
          </a>
        </nav>
      </footer>
    </div>
  `;

  const workspaceEl = mountEl.querySelector('#os-workspace');
  const windowsEl = mountEl.querySelector('#os-windows');
  const activeAppEl = mountEl.querySelector('#os-active-app');
  const clockEl = mountEl.querySelector('#os-clock');
  const btnLang = mountEl.querySelector('#os-btn-lang');
  const btnDesk = mountEl.querySelector('#os-btn-desk');
  const btnFullscreen = mountEl.querySelector('#os-btn-fullscreen');
  const btnAdmin = mountEl.querySelector('#os-btn-admin');

  // =========================================================================
  // LIVE BANDUNG WIB CLOCK
  // =========================================================================
  function updateClock() {
    try {
      const now = new Date();
      const day = new Intl.DateTimeFormat(lang === 'id' ? 'id-ID' : 'en-US', {
        timeZone: 'Asia/Jakarta',
        weekday: 'short',
      }).format(now);
      const hm = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Jakarta',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).format(now);
      clockEl.textContent = `${day} ${hm} WIB`;
    } catch {
      clockEl.textContent = 'Bandung WIB';
    }
  }
  updateClock();
  setInterval(updateClock, 10000);

  // =========================================================================
  // LAYOUT HELPERS (FIT WINDOWS CLEANLY INSIDE MONITOR OR FULLSCREEN)
  // =========================================================================
  function fitDefaultLayout() {
    const rect = workspaceEl.getBoundingClientRect();
    const W = Math.max(rect.width || 1240, 680);
    const H = Math.max(rect.height || 680, 480);
    const dockPad = 76;
    const availH = Math.max(H - dockPad - 24, 380);

    // Side-by-side balanced tiled layout for Projects + Terminal
    const leftOffset = W > 920 ? 104 : 18;
    const gap = 16;
    const rightMargin = 18;
    const totalW = W - leftOffset - rightMargin;

    if (W >= 960) {
      const projW = Math.round(totalW * 0.59);
      const termW = Math.max(360, totalW - projW - gap);
      windows.projects.x = leftOffset;
      windows.projects.y = 14;
      windows.projects.w = projW;
      windows.projects.h = Math.min(availH, 635);

      windows.terminal.x = leftOffset + projW + gap;
      windows.terminal.y = 26;
      windows.terminal.w = termW;
      windows.terminal.h = Math.min(availH - 18, 590);
    } else {
      windows.projects.x = 12;
      windows.projects.y = 12;
      windows.projects.w = W - 24;
      windows.projects.h = Math.min(availH, 520);

      windows.terminal.x = 24;
      windows.terminal.y = 48;
      windows.terminal.w = W - 48;
      windows.terminal.h = Math.min(availH - 40, 460);
    }

    windows.about.x = Math.max(20, Math.round((W - Math.min(760, W - 40)) / 2));
    windows.about.y = 18;
    windows.about.w = Math.min(760, W - 40);
    windows.about.h = Math.min(availH, 600);

    windows.feedback.x = Math.max(20, Math.round((W - Math.min(620, W - 40)) / 2));
    windows.feedback.y = 26;
    windows.feedback.w = Math.min(620, W - 40);
    windows.feedback.h = Math.min(availH, 575);

    windows.admin.x = Math.max(20, Math.round((W - Math.min(560, W - 40)) / 2));
    windows.admin.y = 32;
    windows.admin.w = Math.min(560, W - 40);
    windows.admin.h = Math.min(availH, 520);

    applyWindowGeometries();
  }

  function applyWindowGeometries() {
    const rect = workspaceEl.getBoundingClientRect();
    const maxW = Math.max(rect.width || 1200, 360);
    const maxH = Math.max(rect.height || 660, 360);

    Object.entries(windows).forEach(([id, st]) => {
      const el = windowsEl.querySelector(`[data-win="${id}"]`);
      if (!el) return;
      el.hidden = !st.open || st.minimized;
      el.style.zIndex = String(st.z);
      el.classList.toggle('is-focused', focusedApp === id);
      el.classList.toggle('is-maximized', st.maximized);

      if (st.maximized) {
        el.style.left = '10px';
        el.style.top = '10px';
        el.style.width = `${Math.max(maxW - 20, 320)}px`;
        el.style.height = `${Math.max(maxH - 86, 300)}px`;
      } else {
        const w = Math.min(st.w, maxW - 16);
        const h = Math.min(st.h, maxH - 84);
        const x = Math.min(Math.max(st.x, 8), Math.max(8, maxW - w - 8));
        const y = Math.min(Math.max(st.y, 8), Math.max(8, maxH - 120));
        st.x = x;
        st.y = y;
        el.style.left = `${x}px`;
        el.style.top = `${y}px`;
        el.style.width = `${w}px`;
        el.style.height = `${h}px`;
      }
    });

    // Update Dock indicators
    mountEl.querySelectorAll('[data-dock-app]').forEach((btn) => {
      const id = btn.dataset.dockApp;
      const st = windows[id];
      btn.classList.toggle('is-running', Boolean(st?.open));
      btn.classList.toggle('is-active', Boolean(st?.open && !st?.minimized && focusedApp === id));
    });

    // Update Menu Bar active app label
    const activeMeta = APP_META[focusedApp];
    activeAppEl.textContent = activeMeta && windows[focusedApp]?.open && !windows[focusedApp]?.minimized
      ? activeMeta.title
      : 'Desktop';
  }

  function focusApp(id) {
    if (!windows[id]) return;
    zTop += 1;
    windows[id].z = zTop;
    focusedApp = id;
    applyWindowGeometries();
  }

  function openApp(id) {
    if (!windows[id]) return;
    windows[id].open = true;
    windows[id].minimized = false;
    focusApp(id);
    if (id === 'admin') refreshAdminView();
    if (id === 'terminal') {
      setTimeout(() => windowsEl.querySelector('#term-input')?.focus(), 40);
    }
  }

  function closeApp(id) {
    if (!windows[id]) return;
    windows[id].open = false;
    windows[id].minimized = false;
    // Focus highest remaining visible window
    const next = Object.entries(windows)
      .filter(([, s]) => s.open && !s.minimized)
      .sort((a, b) => b[1].z - a[1].z)[0];
    focusedApp = next ? next[0] : null;
    applyWindowGeometries();
  }

  function toggleMinimizeApp(id) {
    if (!windows[id]) return;
    windows[id].minimized = !windows[id].minimized;
    if (!windows[id].minimized) {
      focusApp(id);
    } else {
      const next = Object.entries(windows)
        .filter(([, s]) => s.open && !s.minimized)
        .sort((a, b) => b[1].z - a[1].z)[0];
      focusedApp = next ? next[0] : null;
      applyWindowGeometries();
    }
  }

  function toggleMaximizeApp(id) {
    if (!windows[id]) return;
    windows[id].maximized = !windows[id].maximized;
    focusApp(id);
  }

  function inspectRepoInProjects(repoName) {
    const repo = REPO_MAP.get(repoName);
    if (!repo) return false;
    inspectedRepo = repo;
    openApp('projects');
    renderProjectsBody();
    return true;
  }

  // =========================================================================
  // CREATE WINDOW SHELLS + DRAGGING ENGINE
  // =========================================================================
  function createWindowFrame(appId) {
    const meta = APP_META[appId];
    const win = document.createElement('section');
    win.className = 'os-window';
    win.dataset.win = appId;
    win.setAttribute('role', 'dialog');
    win.setAttribute('aria-label', meta.title);

    win.innerHTML = `
      <header class="os-win-head" data-drag-handle="${appId}">
        <div class="os-traffic-lights">
          <button class="os-tl os-tl-close" type="button" data-win-close="${appId}" aria-label="Close ${meta.title}"></button>
          <button class="os-tl os-tl-min" type="button" data-win-min="${appId}" aria-label="Minimize ${meta.title}"></button>
          <button class="os-tl os-tl-max" type="button" data-win-max="${appId}" aria-label="Maximize ${meta.title}"></button>
        </div>
        <div class="os-win-title">
          <span class="os-win-ico" style="color:${meta.accent}">${meta.icon}</span>
          <span>${meta.title}</span>
        </div>
        <span class="os-win-spacer" aria-hidden="true"></span>
      </header>
      <div class="os-win-body" data-win-body="${appId}"></div>
    `;

    win.addEventListener('pointerdown', () => focusApp(appId));

    // Title-bar dragging
    const head = win.querySelector('[data-drag-handle]');
    head.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      if (windows[appId].maximized) return;
      e.preventDefault();
      focusApp(appId);
      const startX = e.clientX;
      const startY = e.clientY;
      const origX = windows[appId].x;
      const origY = windows[appId].y;
      head.setPointerCapture?.(e.pointerId);

      const onMove = (ev) => {
        windows[appId].x = origX + (ev.clientX - startX);
        windows[appId].y = origY + (ev.clientY - startY);
        applyWindowGeometries();
      };
      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });

    head.addEventListener('dblclick', (e) => {
      if (e.target.closest('button')) return;
      toggleMaximizeApp(appId);
    });

    win.querySelector('[data-win-close]').addEventListener('click', (e) => {
      e.stopPropagation();
      closeApp(appId);
    });
    win.querySelector('[data-win-min]').addEventListener('click', (e) => {
      e.stopPropagation();
      toggleMinimizeApp(appId);
    });
    win.querySelector('[data-win-max]').addEventListener('click', (e) => {
      e.stopPropagation();
      toggleMaximizeApp(appId);
    });

    windowsEl.appendChild(win);
  }

  Object.keys(APP_META).forEach(createWindowFrame);

  // =========================================================================
  // APP 1: PROJECTS.APP (6 FEATURED CASE STUDIES + 22 REPOS + ARCH DOCS)
  // =========================================================================
  function renderProjectsBody() {
    const body = windowsEl.querySelector('[data-win-body="projects"]');
    const t = OS_COPY[lang];

    if (inspectedRepo) {
      const r = inspectedRepo;
      body.innerHTML = `
        <div class="app-pad">
          <div class="app-subbar">
            <button id="proj-back-btn" class="os-btn-ghost" type="button">${t.backProjects}</button>
            <span class="os-mono-tag">${escapeHtml(r.language.toUpperCase())} · ${escapeHtml(r.date.toUpperCase())}</span>
          </div>

          <div class="doc-detail-hero">
            <img src="${r.image}" alt="${escapeHtml(r.name)}" />
          </div>

          <div class="doc-detail-head">
            <div>
              <h3>${escapeHtml(r.name)}</h3>
              <p>${escapeHtml(r.desc[lang])}</p>
            </div>
            <a class="os-btn-primary" href="${r.url}" target="_blank" rel="noopener noreferrer">${t.openGithub}</a>
          </div>

          <div class="doc-detail-grid">
            <div class="os-panel">
              <h4>${t.docFeatures}</h4>
              <ul class="os-bullet-list">
                ${r.features[lang].map((f) => `<li>${escapeHtml(f)}</li>`).join('')}
              </ul>
            </div>
            <div class="os-panel">
              <h4>${t.docArch}</h4>
              <p class="os-panel-text">${escapeHtml(r.architecture[lang])}</p>
              <div class="os-chip-row">
                ${r.stack.map((s) => `<span class="os-chip">${escapeHtml(s)}</span>`).join('')}
              </div>
            </div>
          </div>
        </div>
      `;
      body.querySelector('#proj-back-btn').addEventListener('click', () => {
        inspectedRepo = null;
        renderProjectsBody();
      });
      return;
    }

    const filteredRepos = ALL_REPOS.filter((r) => {
      const catOk = projectsCat === 'all' || r.category === projectsCat;
      if (!catOk) return false;
      if (!projectsQuery) return true;
      const hay = `${r.name} ${r.language} ${r.stack.join(' ')} ${r.desc[lang]}`.toLowerCase();
      return hay.includes(projectsQuery);
    });

    body.innerHTML = `
      <div class="app-pad">
        <div class="proj-header-bar">
          <div class="os-seg-tabs" role="tablist">
            <button type="button" data-proj-tab="featured" aria-selected="${projectsTab === 'featured'}">${t.featuredTab}</button>
            <button type="button" data-proj-tab="repos" aria-selected="${projectsTab === 'repos'}">${t.allReposTab}</button>
          </div>
          <span class="os-mono-tag">@starfollowme · 22 REPOS</span>
        </div>

        ${
          projectsTab === 'featured'
            ? `
          <div class="os-featured-grid">
            ${FEATURED_PROJECTS.map(
              (item) => `
              <article class="os-case-card">
                <div class="os-case-media">
                  <img class="os-case-img" src="${item.image}" alt="${escapeHtml(item.title[lang])}" loading="lazy" />
                  ${
                    item.mobileOverlay
                      ? `<img class="os-case-pip" src="${item.mobileOverlay}" alt="Mobile UI" loading="lazy" />`
                      : ''
                  }
                  <span class="os-case-badge">${escapeHtml(item.badge[lang])}</span>
                </div>
                <div class="os-case-content">
                  <div class="os-case-top">
                    <h4>${escapeHtml(item.title[lang])}</h4>
                    <span class="os-mono-dim">${escapeHtml(item.repoName)}</span>
                  </div>
                  <p>${escapeHtml(item.summary[lang])}</p>
                  <div class="os-chip-row">
                    ${item.stack.slice(0, 4).map((st) => `<span class="os-chip">${escapeHtml(st)}</span>`).join('')}
                  </div>
                  <div class="os-case-actions">
                    <button class="os-btn-secondary" type="button" data-inspect-repo="${item.repoName}">${t.inspectBtn}</button>
                    <a class="os-btn-ghost" href="${item.url}" target="_blank" rel="noopener noreferrer">${t.githubBtn}</a>
                  </div>
                </div>
              </article>`,
            ).join('')}
          </div>`
            : `
          <div class="repos-toolbar">
            <div class="os-filter-row" role="tablist">
              <button type="button" data-repo-cat="all" aria-selected="${projectsCat === 'all'}">${t.filterAll}</button>
              <button type="button" data-repo-cat="laravel" aria-selected="${projectsCat === 'laravel'}">Laravel / PHP</button>
              <button type="button" data-repo-cat="nextjs" aria-selected="${projectsCat === 'nextjs'}">Next.js / TS</button>
              <button type="button" data-repo-cat="mobile" aria-selected="${projectsCat === 'mobile'}">Flutter / Kotlin</button>
              <button type="button" data-repo-cat="web" aria-selected="${projectsCat === 'web'}">Web / UI</button>
            </div>
            <input id="os-repo-search" class="os-input" type="search" value="${escapeHtml(projectsQuery)}" placeholder="${t.searchPlaceholder}" autocomplete="off" />
          </div>

          <div class="os-repo-list">
            ${filteredRepos
              .map(
                (r) => `
              <div class="os-repo-row" data-inspect-repo="${r.name}">
                <div class="os-repo-main">
                  <div class="os-repo-name-row">
                    <strong>${escapeHtml(r.name)}</strong>
                    <span class="os-mono-dim">${escapeHtml(r.date)}</span>
                    ${r.stars > 0 ? `<span class="os-chip os-chip-amber">★ ${r.stars}</span>` : ''}
                  </div>
                  <p>${escapeHtml(r.desc[lang])}</p>
                  <div class="os-chip-row">
                    ${r.stack.map((s) => `<span class="os-chip">${escapeHtml(s)}</span>`).join('')}
                  </div>
                </div>
                <div class="os-repo-acts">
                  <button class="os-btn-secondary" type="button" data-inspect-repo="${r.name}">${t.inspectBtn}</button>
                  <a class="os-btn-ghost" href="${r.url}" target="_blank" rel="noopener noreferrer" data-ext="1">${t.githubBtn}</a>
                </div>
              </div>`,
              )
              .join('')}
          </div>`
        }
      </div>
    `;

    body.querySelectorAll('[data-proj-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        projectsTab = btn.dataset.projTab;
        renderProjectsBody();
      });
    });

    body.querySelectorAll('[data-repo-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        projectsCat = btn.dataset.repoCat;
        renderProjectsBody();
      });
    });

    const searchInput = body.querySelector('#os-repo-search');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        projectsQuery = e.target.value.trim().toLowerCase();
        renderProjectsBody();
        const fresh = body.querySelector('#os-repo-search');
        if (fresh) {
          fresh.focus();
          fresh.setSelectionRange(fresh.value.length, fresh.value.length);
        }
      });
    }

    body.querySelectorAll('[data-inspect-repo]').forEach((el) => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('[data-ext]')) return;
        e.stopPropagation();
        inspectRepoInProjects(el.dataset.inspectRepo);
      });
    });
  }

  // =========================================================================
  // APP 2: TERMINAL.APP (REAL WORKING INTERACTIVE CLI)
  // =========================================================================
  function buildNeofetchHtml() {
    const ascii = [
      '   ___      __                   ___  ___ ',
      '  |_ _|_ _ | |_  __ _ _ __  ___ / _ \\/ __|',
      "   | || '_|| ' \\/ _` | '  \\|___| (_) \\__ \\",
      '  |___|_||_||_|\\__,_|_|_|_|    \\___/|___/ ',
    ].join('\n');

    return `
      <div class="term-neofetch">
        <pre class="term-ascii">${escapeHtml(ascii)}</pre>
        <div class="term-neo-info">
          <div><span class="tk">USER</span>     Muhammad Irham Bachtiar (<strong>@starfollowme</strong>)</div>
          <div><span class="tk">OS</span>       IrhamOS 2.6 LTS · Bandung WebGL Desk</div>
          <div><span class="tk">EDU</span>      SMKN 11 Bandung · Rekayasa Perangkat Lunak</div>
          <div><span class="tk">REPOS</span>    22 public repositories (6 flagship case studies)</div>
          <div><span class="tk">STACK</span>    Laravel · Next.js · TypeScript · Flutter · Kotlin</div>
          <div><span class="tk">STATUS</span>   <span class="t-green">● ${escapeHtml(PROFILE.status[lang])}</span></div>
          <div class="term-swatches">
            <span style="background:#f59e0b"></span>
            <span style="background:#38bdf8"></span>
            <span style="background:#818cf8"></span>
            <span style="background:#34d399"></span>
            <span style="background:#fb7185"></span>
            <span style="background:#e2e8f0"></span>
          </div>
        </div>
      </div>`;
  }

  function runTerminalCommand(rawCmd, { recordHistory = true } = {}) {
    const cmdStr = rawCmd.trim();
    if (!cmdStr) return;
    if (recordHistory) {
      termHistory.push(cmdStr);
      termHistIdx = termHistory.length;
    }

    const parts = cmdStr.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const arg = parts.slice(1).join(' ').trim();
    let html = '';

    switch (cmd) {
      case 'clear':
      case 'cls':
        termEntries = [];
        renderTerminalOutput();
        return;

      case 'neofetch':
        html = buildNeofetchHtml();
        break;

      case 'help':
        html = `
          <div class="term-block">
            <div class="t-amber">Available IrhamOS CLI Commands:</div>
            <div class="term-kv"><span>neofetch</span> Display @starfollowme system banner &amp; stack</div>
            <div class="term-kv"><span>whoami</span>   Developer bio, education &amp; availability</div>
            <div class="term-kv"><span>skills</span>   List Frontend, Backend, Mobile &amp; Workflow stack</div>
            <div class="term-kv"><span>projects</span> Show 6 flagship Web &amp; Mobile case studies</div>
            <div class="term-kv"><span>repos [q]</span>List all 22 GitHub repos (e.g. <code>repos flutter</code>)</div>
            <div class="term-kv"><span>open &lt;x&gt;</span> Open app or repo doc (<code>open absen</code>, <code>open about</code>, <code>open desk</code>)</div>
            <div class="term-kv"><span>contact</span>  Direct email, GitHub &amp; Bandung timezone</div>
            <div class="term-kv"><span>lang id|en</span>Switch UI language (Indonesian / English)</div>
            <div class="term-kv"><span>clear</span>    Clear terminal buffer</div>
          </div>`;
        break;

      case 'whoami':
        html = `
          <div class="term-block">
            <div><strong class="t-cyan">${PROFILE.name}</strong> (${PROFILE.handle})</div>
            <div class="t-muted">${PROFILE.role[lang]} · ${PROFILE.school} · ${PROFILE.location}</div>
            <p class="term-p">${escapeHtml(PROFILE.about[lang])}</p>
            <div class="t-green">● ${escapeHtml(PROFILE.status[lang])}</div>
          </div>`;
        break;

      case 'skills':
        html = `
          <div class="term-block">
            ${SKILL_GROUPS.map(
              (sg) => `
              <div class="term-skill-line">
                <span class="t-amber">${escapeHtml(sg.title[lang])}:</span>
                <span>${escapeHtml(sg.items.join(' · '))}</span>
              </div>`,
            ).join('')}
          </div>`;
        break;

      case 'projects':
        html = `
          <div class="term-block">
            <div class="t-cyan">Flagship Case Studies (run <code>open &lt;repo&gt;</code> to inspect):</div>
            ${FEATURED_PROJECTS.map(
              (p, i) => `
              <div class="term-list-row">
                <span class="t-amber">0${i + 1}.</span>
                <button type="button" class="term-inline-link" data-term-run="open ${p.repoName}">${escapeHtml(p.repoName)}</button>
                <span class="t-muted">— ${escapeHtml(p.title[lang])}</span>
              </div>`,
            ).join('')}
          </div>`;
        break;

      case 'repos': {
        const q = arg.toLowerCase();
        const list = ALL_REPOS.filter((r) => {
          if (!q) return true;
          return `${r.name} ${r.category} ${r.language} ${r.stack.join(' ')}`.toLowerCase().includes(q);
        });
        html = `
          <div class="term-block">
            <div class="t-cyan">GitHub Repositories (${list.length} / ${ALL_REPOS.length})${q ? ` matching "${escapeHtml(q)}"` : ''}:</div>
            <div class="term-repo-grid">
              ${list
                .map(
                  (r) => `
                <button type="button" class="term-repo-pill" data-term-run="open ${r.name}">
                  <span>${escapeHtml(r.name)}</span>
                  <small>${escapeHtml(r.language)}</small>
                </button>`,
                )
                .join('')}
            </div>
          </div>`;
        break;
      }

      case 'contact':
        html = `
          <div class="term-block">
            <div><span class="tk">EMAIL</span>    <a class="t-cyan" href="mailto:${PROFILE.email}">${PROFILE.email}</a></div>
            <div><span class="tk">GITHUB</span>   <a class="t-cyan" href="${PROFILE.githubUrl}" target="_blank" rel="noopener noreferrer">github.com/starfollowme</a></div>
            <div><span class="tk">LOCATION</span> ${PROFILE.location} (WIB / UTC+7)</div>
            <div class="t-muted">Tip: run <button type="button" class="term-inline-link" data-term-run="open feedback">open feedback</button> to send a private Supabase message.</div>
          </div>`;
        break;

      case 'lang':
        if (arg === 'id' || arg === 'en') {
          setLanguage(arg);
          onLangChange(arg);
          html = `<div class="t-green">✓ Language switched to ${arg.toUpperCase()}.</div>`;
        } else {
          html = `<div class="t-muted">Usage: <code>lang id</code> or <code>lang en</code></div>`;
        }
        break;

      case 'open': {
        const target = arg.toLowerCase();
        if (!target) {
          html = `<div class="t-muted">Usage: <code>open absen</code>, <code>open about</code>, <code>open feedback</code>, <code>open desk</code>, <code>open phone</code></div>`;
          break;
        }
        if (target === 'desk' || target === '3d') {
          onExitToDesk();
          html = `<div class="t-green">→ Returning to 3D Developer Workstation...</div>`;
          break;
        }
        if (target === 'phone' || target === 'mobile') {
          onSwitchToPhone();
          html = `<div class="t-green">→ Focusing 3D Smartphone Showcase...</div>`;
          break;
        }
        if (APP_META[target]) {
          openApp(target);
          html = `<div class="t-green">✓ Launched ${APP_META[target].title}</div>`;
          break;
        }
        const matchRepo =
          REPO_MAP.get(arg) ||
          ALL_REPOS.find((r) => r.name.toLowerCase() === target) ||
          ALL_REPOS.find((r) => r.name.toLowerCase().includes(target));
        if (matchRepo) {
          inspectRepoInProjects(matchRepo.name);
          html = `<div class="t-green">✓ Opened architecture documentation for <strong>${escapeHtml(matchRepo.name)}</strong> in Projects.app</div>`;
        } else {
          html = `<div class="t-rose">Not found: "${escapeHtml(arg)}". Try <code>repos</code> or <code>projects</code>.</div>`;
        }
        break;
      }

      default:
        html = `<div class="t-rose">zsh: command not found: ${escapeHtml(cmd)}. Type <code>help</code>.</div>`;
    }

    termEntries.push({ cmd: cmdStr, html });
    if (termEntries.length > 35) termEntries.shift();
    renderTerminalOutput();
  }

  function renderTerminalOutput() {
    const out = windowsEl.querySelector('#term-output');
    if (!out) return;
    const t = OS_COPY[lang];
    out.innerHTML =
      `<div class="term-welcome">${escapeHtml(t.termBootHint)}</div>` +
      termEntries
        .map(
          (entry) => `
          <div class="term-entry">
            <div class="term-cmd-line">
              <span class="term-prompt">irham@bandung</span>
              <span class="term-tilde">~ %</span>
              <span>${escapeHtml(entry.cmd)}</span>
            </div>
            <div class="term-res">${entry.html}</div>
          </div>`,
        )
        .join('');

    out.querySelectorAll('[data-term-run]').forEach((btn) => {
      btn.addEventListener('click', () => runTerminalCommand(btn.dataset.termRun));
    });
    out.scrollTop = out.scrollHeight;
  }

  function renderTerminalBody() {
    const body = windowsEl.querySelector('[data-win-body="terminal"]');
    const t = OS_COPY[lang];
    const quickCmds = ['neofetch', 'whoami', 'projects', 'skills', 'repos', 'open absen', 'contact', 'clear'];

    body.innerHTML = `
      <div class="term-shell">
        <div class="term-chips">
          ${quickCmds.map((c) => `<button type="button" data-quick-cmd="${c}">${c}</button>`).join('')}
        </div>
        <div id="term-output" class="term-output"></div>
        <form id="term-form" class="term-input-row">
          <span class="term-prompt">irham@bandung</span>
          <span class="term-tilde">~ %</span>
          <input id="term-input" type="text" autocomplete="off" spellcheck="false" placeholder="${escapeHtml(t.termPlaceholder)}" />
        </form>
      </div>
    `;

    const input = body.querySelector('#term-input');
    body.querySelector('#term-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const val = input.value;
      input.value = '';
      runTerminalCommand(val);
    });

    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (termHistory.length && termHistIdx > 0) {
          termHistIdx -= 1;
          input.value = termHistory[termHistIdx];
        }
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (termHistIdx < termHistory.length - 1) {
          termHistIdx += 1;
          input.value = termHistory[termHistIdx];
        } else {
          termHistIdx = termHistory.length;
          input.value = '';
        }
      }
    });

    body.querySelectorAll('[data-quick-cmd]').forEach((btn) => {
      btn.addEventListener('click', () => {
        runTerminalCommand(btn.dataset.quickCmd);
        input.focus();
      });
    });

    body.querySelector('.term-shell').addEventListener('click', (e) => {
      if (!e.target.closest('button, a')) input.focus();
    });

    if (termEntries.length === 0) {
      termEntries.push({ cmd: 'neofetch', html: buildNeofetchHtml() });
    }
    renderTerminalOutput();
  }

  // =========================================================================
  // APP 3: ABOUT & TIMELINE.APP
  // =========================================================================
  function renderAboutBody() {
    const body = windowsEl.querySelector('[data-win-body="about"]');
    const t = OS_COPY[lang];

    body.innerHTML = `
      <div class="app-pad">
        <div class="about-hero-card">
          <div class="about-hero-left">
            <img class="about-avatar" src="${PROFILE.avatarUrl}" alt="${PROFILE.name}" width="62" height="62" />
            <div>
              <span class="os-chip os-chip-cyan">${PROFILE.school}</span>
              <h3>${PROFILE.name}</h3>
              <p class="os-mono-dim">${PROFILE.handle} · ${PROFILE.location}</p>
            </div>
          </div>
          <div class="about-hero-acts">
            <button id="about-copy-email" class="os-btn-secondary" type="button">${t.copyEmail}</button>
            <a class="os-btn-primary" href="${PROFILE.githubUrl}" target="_blank" rel="noopener noreferrer">${t.githubBtn}</a>
          </div>
        </div>

        <div class="about-kpis">
          ${PROFILE.stats
            .map(
              (s) => `
            <div class="os-kpi">
              <strong>${s.value}</strong>
              <span>${s.label[lang]}</span>
            </div>`,
            )
            .join('')}
        </div>

        <div class="os-seg-tabs" style="margin: 14px 0" role="tablist">
          <button type="button" data-about-tab="overview" aria-selected="${aboutTab === 'overview'}">${t.aboutOverview}</button>
          <button type="button" data-about-tab="timeline" aria-selected="${aboutTab === 'timeline'}">${t.aboutTimeline}</button>
        </div>

        ${
          aboutTab === 'overview'
            ? `
          <div class="about-overview-grid">
            <div class="os-panel">
              <p class="os-panel-text">${escapeHtml(PROFILE.about[lang])}</p>
              <div class="os-arch-flow">
                <div><strong>01 · Database</strong><span>MySQL · Supabase RLS</span></div>
                <span>→</span>
                <div><strong>02 · Backend</strong><span>Laravel · REST API</span></div>
                <span>→</span>
                <div><strong>03 · Clients</strong><span>Next.js · Flutter · Kotlin</span></div>
              </div>
            </div>
            <div class="os-panel about-gh-box">
              <img src="./images/projects/ss-starfollowme.png" alt="GitHub @starfollowme" loading="lazy" />
            </div>
          </div>

          <div class="os-skills-grid">
            ${SKILL_GROUPS.map(
              (sg) => `
              <article class="os-panel">
                <div class="os-skill-head">
                  <span class="os-skill-ico">${SKILL_ICONS[sg.icon] || ''}</span>
                  <h4>${escapeHtml(sg.title[lang])}</h4>
                </div>
                <p class="os-panel-sub">${escapeHtml(sg.desc[lang])}</p>
                <div class="os-chip-row">
                  ${sg.items.map((it) => `<span class="os-chip">${escapeHtml(it)}</span>`).join('')}
                </div>
              </article>`,
            ).join('')}
          </div>`
            : `
          <div class="os-timeline-list">
            ${TIMELINE.map(
              (tm) => `
              <article class="os-panel os-timeline-item">
                <div class="os-timeline-meta">
                  <span class="os-chip os-chip-amber">${escapeHtml(tm.period)}</span>
                  <span class="os-mono-dim">${escapeHtml(tm.org)}</span>
                </div>
                <h4>${escapeHtml(tm.role[lang])}</h4>
                <p class="os-panel-text">${escapeHtml(tm.desc[lang])}</p>
                <div class="os-chip-row">
                  ${tm.tags.map((tg) => `<span class="os-chip">${escapeHtml(tg)}</span>`).join('')}
                </div>
              </article>`,
            ).join('')}
          </div>`
        }
      </div>
    `;

    body.querySelectorAll('[data-about-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        aboutTab = btn.dataset.aboutTab;
        renderAboutBody();
      });
    });

    body.querySelector('#about-copy-email')?.addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      try {
        await navigator.clipboard.writeText(PROFILE.email);
        btn.textContent = t.copied;
        setTimeout(() => {
          btn.textContent = t.copyEmail;
        }, 1800);
      } catch {
        location.href = `mailto:${PROFILE.email}`;
      }
    });
  }

  // =========================================================================
  // APP 4: FEEDBACK.APP (WRITE-ONLY PRIVATE SUPABASE FORM)
  // =========================================================================
  function renderFeedbackBody() {
    const body = windowsEl.querySelector('[data-win-body="feedback"]');
    const t = OS_COPY[lang];

    body.innerHTML = `
      <div class="app-pad">
        <div class="os-panel fb-header-card">
          <h3>${t.fbTitle}</h3>
          <p class="fb-privacy-line">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
            <span>${t.fbPrivacy}</span>
          </p>
          <div class="fb-contact-strip">
            <span><strong>Email:</strong> ${PROFILE.email}</span>
            <button id="fb-copy-email" class="os-btn-ghost" type="button">${t.copyEmail}</button>
          </div>
        </div>

        ${!isSupabaseConfigured ? `<div class="os-warn-box">${t.fbNoCfg}</div>` : ''}

        <form id="os-fb-form" class="os-form">
          <div class="os-form-row-2">
            <label class="os-field">
              <span>${t.fbName}</span>
              <input id="os-fb-name" class="os-input" type="text" required minlength="2" maxlength="60" placeholder="${t.fbNamePh}" />
            </label>
            <label class="os-field">
              <span>${t.fbRole}</span>
              <input id="os-fb-role" class="os-input" type="text" maxlength="60" placeholder="${t.fbRolePh}" />
            </label>
          </div>

          <div class="os-field">
            <span>${t.fbRating}</span>
            <div id="os-fb-stars" class="os-stars" role="radiogroup" aria-label="Rating">
              ${[1, 2, 3, 4, 5]
                .map(
                  (n) =>
                    `<button type="button" data-star="${n}" class="${n <= fbRating ? 'is-lit' : ''}" aria-pressed="${n === fbRating}" aria-label="${n} Stars">★</button>`,
                )
                .join('')}
            </div>
          </div>

          <label class="os-field">
            <span>${t.fbMessage}</span>
            <textarea id="os-fb-message" class="os-input" rows="4" required minlength="3" maxlength="500" placeholder="${t.fbMessagePh}"></textarea>
          </label>

          <div class="os-form-foot">
            <span id="os-fb-status" class="os-form-status" role="status"></span>
            <button id="os-fb-submit" class="os-btn-primary" type="submit">${t.fbSubmit}</button>
          </div>
        </form>
      </div>
    `;

    body.querySelector('#fb-copy-email')?.addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      try {
        await navigator.clipboard.writeText(PROFILE.email);
        btn.textContent = t.copied;
        setTimeout(() => {
          btn.textContent = t.copyEmail;
        }, 1800);
      } catch {
        location.href = `mailto:${PROFILE.email}`;
      }
    });

    const starBtns = [...body.querySelectorAll('#os-fb-stars button')];
    const updateStars = (val) => {
      fbRating = val;
      starBtns.forEach((b) => {
        const n = Number(b.dataset.star);
        b.classList.toggle('is-lit', n <= fbRating);
        b.setAttribute('aria-pressed', String(n === fbRating));
      });
    };
    starBtns.forEach((b) => b.addEventListener('click', () => updateStars(Number(b.dataset.star))));

    const form = body.querySelector('#os-fb-form');
    const statusEl = body.querySelector('#os-fb-status');
    const submitBtn = body.querySelector('#os-fb-submit');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      statusEl.classList.remove('is-error');
      if (!isSupabaseConfigured) {
        statusEl.classList.add('is-error');
        statusEl.textContent = t.fbNoCfg;
        return;
      }
      const name = body.querySelector('#os-fb-name').value.trim();
      const role = body.querySelector('#os-fb-role').value.trim();
      const message = body.querySelector('#os-fb-message').value.trim();
      if (name.length < 2 || message.length < 3) return;

      submitBtn.disabled = true;
      statusEl.textContent = t.fbSending;
      const { error } = await submitFeedback({ name, role, rating: fbRating, message });
      submitBtn.disabled = false;

      if (error) {
        statusEl.classList.add('is-error');
        statusEl.textContent = t.fbErr;
        return;
      }
      form.reset();
      updateStars(5);
      statusEl.textContent = t.fbSent;
    });
  }

  // =========================================================================
  // APP 5: ADMIN.APP (PRIVATE OWNER ADMIN INBOX — EMAIL NEVER PREFILLED!)
  // =========================================================================
  function renderAdminShell() {
    const body = windowsEl.querySelector('[data-win-body="admin"]');
    const t = OS_COPY[lang];

    body.innerHTML = `
      <div class="app-pad">
        <div class="os-panel" style="margin-bottom:12px">
          <span class="os-mono-tag">OWNER INBOX · PRIVATE</span>
          <h3 style="margin:4px 0 4px">${t.adminTitle}</h3>
          <p class="os-panel-sub" style="margin:0">${t.adminNote}</p>
        </div>

        <form id="os-admin-login-form" class="os-form">
          <div class="os-form-row-2">
            <label class="os-field">
              <span>Email</span>
              <input id="os-admin-email" class="os-input" type="email" required value="" placeholder="${t.adminEmailPh}" autocomplete="username" />
            </label>
            <label class="os-field">
              <span>Password</span>
              <input id="os-admin-pass" class="os-input" type="password" required value="" placeholder="${t.adminPassPh}" autocomplete="current-password" />
            </label>
          </div>
          <div class="os-form-foot">
            <span id="os-admin-status" class="os-form-status"></span>
            <button class="os-btn-primary" type="submit">${t.adminLoginBtn}</button>
          </div>
        </form>

        <div id="os-admin-inbox" hidden>
          <div class="admin-kpi-bar">
            <div class="os-kpi"><strong id="os-admin-total">0</strong><span>${t.adminTotal}</span></div>
            <div class="os-kpi"><strong id="os-admin-avg">0.0 ★</strong><span>${t.adminAvg}</span></div>
            <div class="admin-bar-acts">
              <button id="os-admin-refresh" class="os-btn-ghost" type="button">${t.adminRefresh}</button>
              <button id="os-admin-logout" class="os-btn-ghost" type="button">${t.adminLogout}</button>
            </div>
          </div>
          <div id="os-admin-list" class="admin-msg-list"></div>
        </div>
      </div>
    `;

    const loginForm = body.querySelector('#os-admin-login-form');
    const loginStatus = body.querySelector('#os-admin-status');
    const inboxView = body.querySelector('#os-admin-inbox');

    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      loginStatus.classList.remove('is-error');
      loginStatus.textContent = OS_COPY[lang].adminVerifying;
      const email = body.querySelector('#os-admin-email').value.trim();
      const pass = body.querySelector('#os-admin-pass').value;
      const { error } = await adminSignIn(email, pass);
      if (error) {
        loginStatus.classList.add('is-error');
        loginStatus.textContent = OS_COPY[lang].adminInvalid;
        return;
      }
      body.querySelector('#os-admin-pass').value = '';
      loginForm.hidden = true;
      inboxView.hidden = false;
      loadAdminMessages();
    });

    body.querySelector('#os-admin-refresh').addEventListener('click', loadAdminMessages);
    body.querySelector('#os-admin-logout').addEventListener('click', async () => {
      await adminSignOut();
      inboxView.hidden = true;
      loginForm.hidden = false;
    });
  }

  async function loadAdminMessages() {
    const body = windowsEl.querySelector('[data-win-body="admin"]');
    const listEl = body?.querySelector('#os-admin-list');
    const totalEl = body?.querySelector('#os-admin-total');
    const avgEl = body?.querySelector('#os-admin-avg');
    if (!listEl) return;

    const t = OS_COPY[lang];
    listEl.innerHTML = `<p class="os-panel-sub">Loading...</p>`;
    const { data, error } = await fetchAdminFeedback(100);
    if (error) {
      listEl.innerHTML = `<p class="os-form-status is-error">Unable to fetch inbox. Verify Supabase Auth &amp; RLS policy.</p>`;
      return;
    }

    totalEl.textContent = String(data.length);
    const avg = data.length ? (data.reduce((s, r) => s + (r.rating || 5), 0) / data.length).toFixed(1) : '0.0';
    avgEl.textContent = `${avg} ★`;

    if (!data.length) {
      listEl.innerHTML = `<p class="os-panel-sub">${t.adminEmpty}</p>`;
      return;
    }

    listEl.innerHTML = data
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
          <article class="os-panel admin-msg-card">
            <div class="admin-msg-head">
              <div>
                <strong>${escapeHtml(item.name)}</strong>
                ${item.role ? `<span class="os-mono-dim"> · ${escapeHtml(item.role)}</span>` : ''}
              </div>
              <div class="admin-msg-right">
                <span class="t-amber">${stars}</span>
                <button class="os-btn-ghost t-rose" type="button" data-del-msg="${item.id}">${t.adminDelete}</button>
              </div>
            </div>
            <p class="os-panel-text" style="margin:6px 0">${escapeHtml(item.message)}</p>
            <div class="os-mono-dim" style="font-size:11px">${dt}</div>
          </article>`;
      })
      .join('');

    listEl.querySelectorAll('[data-del-msg]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        btn.disabled = true;
        await deleteAdminFeedback(btn.dataset.delMsg);
        loadAdminMessages();
      });
    });
  }

  async function refreshAdminView() {
    const body = windowsEl.querySelector('[data-win-body="admin"]');
    const loginForm = body?.querySelector('#os-admin-login-form');
    const inboxView = body?.querySelector('#os-admin-inbox');
    if (!loginForm || !inboxView) return;
    const session = await getAdminSession();
    adminSessionChecked = true;
    if (session) {
      loginForm.hidden = true;
      inboxView.hidden = false;
      loadAdminMessages();
    } else {
      loginForm.hidden = false;
      inboxView.hidden = true;
    }
  }

  // =========================================================================
  // CHROME EVENTS & PUBLIC API
  // =========================================================================
  function syncChromeLabels() {
    const t = OS_COPY[lang];
    btnDesk.textContent = t.deskBtn;
    btnFullscreen.textContent = getMode() === 'fullscreen' ? t.framedBtn : t.fullscreenBtn;
    btnLang.textContent = lang === 'id' ? 'ID / EN' : 'EN / ID';
    mountEl.querySelectorAll('[data-os-i18n]').forEach((el) => {
      const k = el.dataset.osI18n;
      if (t[k]) el.textContent = t[k];
    });
    updateClock();
  }

  function renderAllApps() {
    syncChromeLabels();
    renderProjectsBody();
    renderTerminalBody();
    renderAboutBody();
    renderFeedbackBody();
    renderAdminShell();
    if (adminSessionChecked && windows.admin.open) refreshAdminView();
  }

  function setLanguage(nextLang) {
    lang = nextLang;
    renderAllApps();
  }

  // Menu bar & Desktop icon launchers
  mountEl.querySelectorAll('[data-launch]').forEach((btn) => {
    btn.addEventListener('click', () => openApp(btn.dataset.launch));
  });

  // Dock clicks: open if closed, restore if minimized, focus if unfocused, minimize if focused!
  mountEl.querySelectorAll('[data-dock-app]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.dockApp;
      const st = windows[id];
      if (!st.open || st.minimized) {
        openApp(id);
      } else if (focusedApp === id) {
        toggleMinimizeApp(id);
      } else {
        focusApp(id);
      }
    });
  });

  btnLang.addEventListener('click', () => {
    const next = lang === 'id' ? 'en' : 'id';
    setLanguage(next);
    onLangChange(next);
  });
  btnDesk.addEventListener('click', () => onExitToDesk());
  btnFullscreen.addEventListener('click', () => {
    onToggleFullscreen();
    syncChromeLabels();
    setTimeout(fitDefaultLayout, 40);
  });
  btnAdmin.addEventListener('click', () => openApp('admin'));
  mountEl.querySelector('#os-dock-desk').addEventListener('click', () => onExitToDesk());
  mountEl.querySelector('#os-dock-phone').addEventListener('click', () => onSwitchToPhone());

  window.addEventListener('resize', () => applyWindowGeometries());

  renderAllApps();
  // Defer initial layout pass so mount container has measured dimensions
  requestAnimationFrame(fitDefaultLayout);

  return {
    openApp,
    closeApp,
    focusApp,
    inspectRepoInProjects,
    setLanguage,
    syncChromeLabels,
    fitDefaultLayout,
    runTerminalCommand,
  };
}
