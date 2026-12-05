// Structured non-story Developer Portfolio dataset for Muhammad Irham Bachtiar (@starfollowme)
// Authentic screenshots & repository metadata across all 24 public GitHub repositories.

export const PROFILE = {
  name: 'Muhammad Irham Bachtiar',
  shortName: 'Irham',
  handle: '@starfollowme',
  location: 'Bandung, Indonesia',
  school: 'RPL · SMKN 11 Bandung',
  email: 'irhammuhamad124@gmail.com',
  githubUrl: 'https://github.com/starfollowme',
  avatarUrl: 'https://avatars.githubusercontent.com/u/145471861?v=4',
  status: {
    id: 'Tersedia untuk Magang, Kerja & Proyek Freelance',
    en: 'Available for Internships, Full-Time & Freelance',
  },
  role: {
    id: 'Full-Stack Web, Mobile & 3D Developer',
    en: 'Full-Stack Web, Mobile & 3D Developer',
  },
  headline: {
    id: 'Membangun aplikasi web, 3D interaktif & mobile end-to-end yang rapi, cepat, dan siap dipakai.',
    en: 'Building clean, fast, production-ready web, interactive 3D & mobile software end-to-end.',
  },
  about: {
    id: 'Saya Muhammad Irham Bachtiar (@starfollowme), developer dari Bandung dengan latar Rekayasa Perangkat Lunak (SMKN 11 Bandung). Fokus utama saya adalah merancang sistem utuh dari skema database, Firebase/Supabase & REST API Laravel hingga antarmuka web modern Next.js/TypeScript, pengalaman 3D Three.js/WebGL, dan aplikasi mobile Flutter/Kotlin.',
    en: 'I am Muhammad Irham Bachtiar (@starfollowme), a software developer based in Bandung trained in Software Engineering (SMKN 11 Bandung). I build complete systems from relational databases, Firebase/Supabase & Laravel REST APIs to modern Next.js/TypeScript web apps, interactive Three.js/WebGL 3D worlds, and Flutter/Kotlin mobile clients.',
  },
  stats: [
    { value: '24', label: { id: 'Repositori Publik', en: 'Public Repos' } },
    { value: '6+', label: { id: 'Stack Utama', en: 'Core Stacks' } },
    { value: 'Web·3D·App', label: { id: 'Lintas Platform', en: 'Cross-Platform' } },
    { value: '2024–2026', label: { id: 'Aktif Berkarya', en: 'Active Builds' } },
  ],
};

// Presets for the interactive 3D MacBook + Smartphone Hero Stage (100% real screenshots)
export const SHOWCASE_PRESETS = [
  {
    id: 'absen-suite',
    label: { id: '01 · Ekosistem Absensi', en: '01 · Attendance Suite' },
    caption: {
      id: 'Laptop: GitHub @starfollowme · HP: UI e-Absen Sebelas (Laravel + Flutter)',
      en: 'Laptop: @starfollowme Stack · Phone: e-Absen Mobile UI (Laravel + Flutter)',
    },
    laptopImg: './images/projects/ss-starfollowme.png',
    phoneImg: './images/projects/project-akhir.png',
    accent: '#3b82f6',
  },
  {
    id: 'ramadan-web',
    label: { id: '02 · Ramadan Countdown', en: '02 · Ramadan Web App' },
    caption: {
      id: 'Laptop: Aplikasi Jadwal & Countdown Ramadan · HP: Mobile Attendance',
      en: 'Laptop: Live Ramadan Countdown Web App · Phone: Mobile Attendance',
    },
    laptopImg: './images/projects/ui-jadwal-puasa.png',
    phoneImg: './images/projects/project-akhir.png',
    accent: '#38bdf8',
  },
  {
    id: 'smkcoding-store',
    label: { id: '03 · Hairnic Storefront', en: '03 · Hairnic Storefront' },
    caption: {
      id: 'Laptop: Landing Page Produk SMK Coding · HP: Mobile App View',
      en: 'Laptop: SMK Coding Product Storefront · Phone: Mobile App View',
    },
    laptopImg: './images/projects/ss-smkcoding.png',
    phoneImg: './images/projects/project-akhir.png',
    accent: '#10b981',
  },
  {
    id: 'react-blog',
    label: { id: '04 · React Web UI', en: '04 · React Web UI' },
    caption: {
      id: 'Laptop: Komponen Artikel React · HP: e-Absen Mobile Client',
      en: 'Laptop: React Blog Interface · Phone: e-Absen Mobile Client',
    },
    laptopImg: './images/projects/profile-react.png',
    phoneImg: './images/projects/project-akhir.png',
    accent: '#8b5cf6',
  },
];

// 8 Curated Flagship Case Studies shown prominently in Section 2 & 3D North Billboard Court
export const FEATURED_PROJECTS = [
  {
    repoName: 'latihan-snbt-3d',
    presetId: 'absen-suite',
    badge: { id: 'Terbaru · 3D WebGL & AI', en: 'Latest · 3D WebGL & AI' },
    title: { id: 'RuangSNBT 3D — Peta 7 Kristal & 4.375 Soal', en: 'RuangSNBT 3D — Interactive Exam Platform' },
    summary: {
      id: 'Aplikasi PWA latihan UTBK-SNBT dengan peta 3D interaktif 7 kristal subtes (PU, PPU, PBM, LBI, LBE, PK, PM), 4.375 soal terverifikasi, 4.589 kartu hafalan, sinkronisasi Firebase Cloud, serta pipeline OCR + Gemini AI dari Google Drive.',
      en: 'Interactive 3D UTBK-SNBT practice PWA featuring 7 orbiting Three.js subtest crystals, 4,375 verified questions, 4,589 study flashcards, Firebase Cloud sync, and an automated Google Drive PDF OCR + Gemini AI ingestion pipeline.',
    },
    image: './images/projects/og-latihan-snbt-3d.jpg',
    highlights: {
      id: [
        'Peta 3D Three.js modular (7 kristal subtes mengorbit) + unit test lengkap',
        '4.375 soal tryout ber-timer, 4.589 flashcard & sinkronisasi XP di Firebase Cloud',
        'Pipeline otomasi Drive API + pdfjs-dist/Tesseract OCR + Gemini AI enrichment',
      ],
      en: [
        'Modular Three.js 3D crystal hub (7 orbiting subtests) backed by automated unit tests',
        '4,375 timed practice questions, 4,589 flashcards & Firebase Cloud XP sync',
        'Automated Google Drive PDF + Tesseract OCR + Gemini AI question pipeline',
      ],
    },
    stack: ['Three.js', 'JavaScript', 'Firebase', 'Gemini AI', 'OCR', 'PWA'],
    url: 'https://github.com/starfollowme/latihan-snbt-3d',
    demoUrl: 'https://ruangsnbt-eta.vercel.app',
  },
  {
    repoName: 'portfolio-3d',
    presetId: 'absen-suite',
    badge: { id: 'Flagship · 3D Archipelago', en: 'Flagship · 3D Archipelago' },
    title: { id: '3D Mini-World Island & Archipelago Portfolio', en: '3D Mini-World Archipelago Portfolio' },
    summary: {
      id: 'Portofolio 3D interaktif 60 FPS yang bisa dikendarai memakai Cyber-Rover RGB & Speedboat melintasi 6 pulau samudra, 4 musim dinamis, siklus Siang/Senja/Malam Neon, Museum Meme +62, dan feedback privat Supabase.',
      en: '60 FPS drivable 3D island portfolio featuring an RGB Cyber-Rover and speedboat across 6 ocean islands, 4 dynamic seasons, Day/Sunset/Night shaders, +62 Meme Museum, and private Supabase feedback.',
    },
    image: './images/projects/ss-portfolio-3d.jpg',
    highlights: {
      id: [
        'Shader laut kristal Voronoi, 4 musim, siklus Malam Neon & 100+ prop InstancedMesh',
        'Kontrol mudah laptop/HP (joystick 360°, klik tanah auto-jalan) + Speedboat 6 pulau',
        'Mode Cepat HRD, Export CV PDF ATS 1 halaman & sinkronisasi statistik GitHub live',
      ],
      en: [
        'Custom Voronoi crystal ocean shader, 4 seasons, Night Neon & InstancedMesh batching',
        'Effortless desktop/mobile steering (360° joystick, click-to-drive) + 6-island sailboat',
        'Recruiter Quick View, 1-page ATS PDF CV export & live cached GitHub stats sync',
      ],
    },
    stack: ['Three.js', 'WebGL GLSL', 'Vite', 'Supabase', 'Web Audio', 'Vercel'],
    url: 'https://github.com/starfollowme/portfolio-3d',
    demoUrl: 'https://portfolio-3d-swart-beta.vercel.app',
  },
  {
    repoName: 'absen',
    presetId: 'absen-suite',
    badge: { id: 'Flagship · Full-Stack & Mobile', en: 'Flagship · Full-Stack & Mobile' },
    title: { id: 'Ekosistem Absensi Sekolah (Web + Flutter)', en: 'Cross-Platform Attendance Ecosystem' },
    summary: {
      id: 'Sistem kehadiran terintegrasi untuk kebutuhan sekolah (e-Absen Sebelas): server backend Laravel REST API dipadukan dengan aplikasi mobile Flutter untuk check-in/out QR, pengajuan izin/sakit, dan rekap kehadiran otomatis.',
      en: 'Integrated attendance platform pairing a Laravel REST API backend with a Flutter mobile app for QR check-in/out, leave requests, and automated attendance recaps.',
    },
    image: './images/projects/absen-login.png',
    mobileOverlay: './images/projects/project-akhir.png',
    highlights: {
      id: ['Monorepo terpisah rapi antara backend Laravel & mobile Flutter', 'Autentikasi token REST API, status hadir/izin/sakit, & QR presensi', 'Iterasi matang dari laravel-absensi, laravel-absen, dan absen-flutter'],
      en: ['Clean monorepo separating Laravel REST backend and Flutter client', 'Token auth, attendance counters, leave submission, & QR check-in', 'Mature evolution of earlier Laravel & Flutter attendance builds'],
    },
    stack: ['Laravel', 'Flutter', 'Dart', 'PHP', 'REST API', 'MySQL'],
    url: 'https://github.com/starfollowme/absen',
  },
  {
    repoName: 'market01',
    presetId: 'absen-suite',
    badge: { id: 'E-Commerce · Full-Stack', en: 'E-Commerce · Full-Stack' },
    title: { id: 'Platform Marketplace Multi-Iterasi (Market & Market01)', en: 'Full-Stack Marketplace Platform' },
    summary: {
      id: 'Pengembangan sistem e-commerce berbasis Laravel untuk manajemen katalog produk, kategori, stok inventaris, keranjang belanja, hingga pencatatan pesanan pelanggan.',
      en: 'Laravel-powered marketplace platform handling product catalogs, category filtering, stock tracking, shopping cart state, and order workflows.',
    },
    image: './images/projects/market-store.jpg',
    highlights: {
      id: ['Skema database relasional produk, kategori, dan detail transaksi', 'Alur keranjang belanja interaktif di sisi pengguna', 'Dashboard pengelolaan produk & stok berbasis Laravel MVC'],
      en: ['Relational database schema for products, categories, and orders', 'Interactive customer storefront and cart workflows', 'Laravel MVC admin management for inventory and transactions'],
    },
    stack: ['Laravel', 'PHP', 'JavaScript', 'MySQL', 'Blade'],
    url: 'https://github.com/starfollowme/market01',
  },
  {
    repoName: 'project-akhir',
    presetId: 'react-blog',
    badge: { id: 'Frontend Modern · Next.js Sprint', en: 'Modern Web · Next.js Sprint' },
    title: { id: 'Next.js & TypeScript Capstone + React Web Suite', en: 'Next.js & TypeScript Capstone Suite' },
    summary: {
      id: 'Puncak dari 7 repositori sprint intensif Next.js App Router & TypeScript (tugas 1–8 hingga project-akhir) serta antarmuka blog komponen React (profile-react).',
      en: 'Culmination of a 7-repository Next.js App Router & TypeScript sprint alongside component-driven React web interfaces.',
    },
    image: './images/projects/profile-react.png',
    highlights: {
      id: ['Pengetikan komponen ketat dengan TypeScript & Next.js App Router', 'Routing dinamis, nested layouts, dan pola pencarian artikel bersih', 'Deployment otomatis berbasis Git ke jaringan Vercel'],
      en: ['Strict TypeScript component typing on Next.js App Router', 'Dynamic routing, nested layouts, and clean article search UI', 'Git-driven CI/CD deployment pipeline on Vercel'],
    },
    stack: ['Next.js', 'TypeScript', 'React', 'Tailwind CSS', 'Vercel'],
    url: 'https://github.com/starfollowme/project-akhir',
    demoUrl: 'https://project-akhir-phi.vercel.app',
  },
  {
    repoName: 'kotlin-lms',
    presetId: 'absen-suite',
    badge: { id: 'Mobile Engineering · Android & Flutter', en: 'Mobile · Android & Flutter' },
    title: { id: 'Kotlin Native Android LMS & Pokedex Flutter', en: 'Kotlin Android LMS & Flutter Pokedex' },
    summary: {
      id: 'Eksplorasi pengembangan mobile dua jalur: aplikasi Learning Management System (LMS) native Android dengan Kotlin serta katalog visual Pokedex lintas platform menggunakan Flutter & REST API.',
      en: 'Dual-track mobile engineering: a native Android Learning Management System in Kotlin and a REST API-driven Flutter Pokedex client.',
    },
    image: './images/projects/ss-pokedex-flutter.png',
    highlights: {
      id: ['Aplikasi Android native Kotlin untuk modul kelas & materi siswa', 'Konsumsi HTTP REST API asynchronous & parsing JSON di Flutter/Dart', 'Pemisahan layer tampilan UI dan service data secara modular'],
      en: ['Native Kotlin Android app structured around course & module flows', 'Async REST API client and typed JSON serialization in Flutter/Dart', 'Clean separation between UI widgets/views and data services'],
    },
    stack: ['Kotlin', 'Android SDK', 'Flutter', 'Dart', 'REST API'],
    url: 'https://github.com/starfollowme/kotlin-lms',
  },
  {
    repoName: 'jadwal_puasa-hitung-mundur',
    presetId: 'ramadan-web',
    badge: { id: 'Web App · Interactive UI', en: 'Web App · Interactive UI' },
    title: { id: 'Ramadan Fasting Schedule & Live Countdown', en: 'Ramadan Schedule & Live Countdown' },
    summary: {
      id: 'Aplikasi web interaktif penunjuk hitung mundur waktu Ramadan secara real-time dengan pemutar audio latar ambient, kontrol volume, dan antarmuka glassmorphism malam yang ringan tanpa framework berat.',
      en: 'Interactive web utility featuring a real-time Ramadan countdown timer, built-in ambient audio controls, and a lightweight zero-dependency glassmorphism UI.',
    },
    image: './images/projects/ui-jadwal-puasa.png',
    highlights: {
      id: ['Kalkulasi hari, jam, menit, dan detik secara real-time', 'Pemutar musik latar terintegrasi dengan slider volume responsif', 'Zero-dependency HTML5, CSS3, dan Vanilla JavaScript (instan dimuat)'],
      en: ['Real-time days, hours, minutes, and seconds countdown engine', 'Integrated ambient music toggle and volume control', 'Zero-dependency HTML5, CSS3, and Vanilla JS with instant load'],
    },
    stack: ['HTML5', 'CSS3', 'JavaScript', 'Web Audio'],
    url: 'https://github.com/starfollowme/jadwal_puasa-hitung-mundur',
  },
  {
    repoName: 'SMKCoding2024',
    presetId: 'smkcoding-store',
    badge: { id: 'Frontend & CMS · SMK Coding', en: 'Frontend & CMS · SMK Coding' },
    title: { id: 'Hairnic Organic Storefront & Laravel CMS', en: 'Hairnic Storefront & Laravel CMS' },
    summary: {
      id: 'Landing page produk organik responsif dengan arsitektur SCSS modular serta pengembangan sistem manajemen konten (cms_smkcoding) berbasis Laravel dari program intensif SMK Coding.',
      en: 'Responsive product storefront crafted with modular SCSS alongside a companion Laravel Content Management System built during SMK Coding.',
    },
    image: './images/projects/ss-smkcoding.png',
    highlights: {
      id: ['Tipografi produk yang bersih dan layout responsif multi-layar', 'Styling terstruktur menggunakan SCSS variables & partials', 'Terhubung dengan ekosistem latihan CMS Laravel (cms_smkcoding)'],
      en: ['Clean product hierarchy and multi-screen responsive layout', 'Structured styling powered by modular SCSS', 'Paired with a Laravel CMS backend (cms_smkcoding)'],
    },
    stack: ['SCSS', 'HTML5', 'JavaScript', 'Laravel CMS'],
    url: 'https://github.com/starfollowme/SMKCoding2024',
  },
];

export const SKILL_GROUPS = [
  {
    id: 'frontend',
    icon: 'layout',
    title: { id: 'Frontend Web Modern', en: 'Modern Web Frontend' },
    desc: {
      id: 'Antarmuka responsif, cepat, dan terstruktur dengan ekosistem React & TypeScript.',
      en: 'Responsive, accessible interfaces built on the React & TypeScript ecosystem.',
    },
    items: ['Next.js (App Router)', 'React', 'TypeScript', 'JavaScript (ES6+)', 'Tailwind CSS', 'HTML5 & SCSS'],
  },
  {
    id: 'backend',
    icon: 'server',
    title: { id: 'Backend & Database', en: 'Backend & Databases' },
    desc: {
      id: 'Perancangan skema relasional, autentikasi, MVC, dan RESTful API yang rapi.',
      en: 'Relational schema modeling, authentication, MVC apps, and clean REST APIs.',
    },
    items: ['Laravel', 'PHP', 'RESTful API', 'MySQL', 'Firebase & Firestore', 'Supabase (Auth & RLS)'],
  },
  {
    id: 'mobile',
    icon: 'smartphone',
    title: { id: 'Mobile Development', en: 'Mobile Development' },
    desc: {
      id: 'Aplikasi mobile lintas platform maupun native Android yang terhubung ke server.',
      en: 'Cross-platform and native Android apps integrated with live backend APIs.',
    },
    items: ['Flutter', 'Dart', 'Kotlin (Native Android)', 'JSON API Integration', 'PWA & Mobile UI/UX'],
  },
  {
    id: 'workflow',
    icon: 'git',
    title: { id: '3D WebGL, AI & Workflow', en: '3D WebGL, AI & Workflow' },
    desc: {
      id: 'Pengalaman 3D real-time, otomasi AI/OCR, version control Git, dan cloud deployment.',
      en: 'Real-time 3D WebGL scenes, AI/OCR pipelines, Git version control, and cloud CI/CD.',
    },
    items: ['Three.js & GLSL Shaders', 'Gemini AI API', 'Google Drive & OCR', 'Git & GitHub', 'Vercel & Vite'],
  },
];

export const TIMELINE = [
  {
    period: 'Des 2026',
    role: { id: 'Interactive 3D WebGL, Firebase Cloud & AI Pipelines', en: 'Interactive 3D WebGL, Firebase Cloud & AI Pipelines' },
    org: 'RuangSNBT 3D & 3D Island Portfolio · Vercel',
    desc: {
      id: 'Meluncurkan `latihan-snbt-3d` (RuangSNBT: peta 7 kristal 3D Three.js, 4.375 soal, 4.589 flashcard, Firebase Cloud, OCR & Gemini AI) serta `portfolio-3d` (pulau 3D 60 FPS yang bisa dikendarai & berlayar ke 6 pulau).',
      en: 'Shipped `latihan-snbt-3d` (RuangSNBT: 7-crystal 3D map, 4,375 questions, 4,589 flashcards, Firebase Cloud, OCR & Gemini AI) and `portfolio-3d` (drivable 60 FPS 3D island archipelago).',
    },
    tags: ['Three.js', 'Firebase', 'Gemini AI', 'Supabase', 'Vercel'],
  },
  {
    period: 'Mei — Nov 2026',
    role: { id: 'Full-Stack & Cross-Platform Systems', en: 'Full-Stack & Cross-Platform Systems' },
    org: 'Proyek Mandiri & Sekolah · Bandung',
    desc: {
      id: 'Merancang monorepo ekosistem absensi terbaru (`absen` Laravel + Flutter), aplikasi Android native `kotlin-lms`, serta iterasi platform e-commerce `market` dan `market01`.',
      en: 'Engineered the full-stack `absen` monorepo (Laravel + Flutter), native Android `kotlin-lms`, and multi-iteration marketplace builds (`market`, `market01`).',
    },
    tags: ['Laravel', 'Flutter', 'Kotlin', 'MySQL'],
  },
  {
    period: 'Jun — Okt 2025',
    role: { id: 'Sprint Next.js TypeScript & Sistem Akademik', en: 'Next.js TypeScript Sprint & Academic Systems' },
    org: '7 Repo Next.js + 4 Sistem Informasi Laravel',
    desc: {
      id: 'Menuntaskan 6 modul intensif Next.js + TypeScript hingga rilis `project-akhir`, sembari membangun sistem operasional nyata: `perpustakaan`, `Sistem_penilaian-sekolah`, `laravel-absensi`, dan `laravel-absen`.',
      en: 'Completed a 6-module Next.js + TypeScript sprint culminating in `project-akhir`, alongside four Laravel academic systems (`perpustakaan`, school grading, attendance).',
    },
    tags: ['Next.js', 'TypeScript', 'Laravel', 'Blade'],
  },
  {
    period: 'Jun 2025',
    role: { id: 'Eksplorasi Mobile Flutter & REST API', en: 'Mobile Flutter & REST API Exploration' },
    org: 'Pokedex-Flutter',
    desc: {
      id: 'Mulai merambah pengembangan mobile dengan membangun klien katalog visual berbasis Flutter & Dart yang mengonsumsi data real-time dari REST API publik.',
      en: 'Entered cross-platform mobile development by building a Flutter & Dart catalog client consuming live REST API endpoints.',
    },
    tags: ['Flutter', 'Dart', 'REST API'],
  },
  {
    period: 'Des 2024 — Feb 2025',
    role: { id: 'Fondasi Rekayasa Perangkat Lunak & SMK Coding', en: 'Software Engineering Foundations & SMK Coding' },
    org: 'SMKN 11 Bandung (RPL) · SMK Coding',
    desc: {
      id: 'Titik awal perjalanan koding: menyelesaikan landing page `SMKCoding2024` (SCSS), `cms_smkcoding` (Laravel), aplikasi `jadwal_puasa-hitung-mundur`, dan `profile-react`.',
      en: 'Started shipping web software through SMK Coding and RPL studies: `SMKCoding2024`, `cms_smkcoding`, Ramadan Countdown, and `profile-react`.',
    },
    tags: ['HTML/SCSS', 'JavaScript', 'React', 'Laravel'],
  },
];

const DOC_TEMPLATES = {
  snbt3d: {
    image: './images/projects/og-latihan-snbt-3d.jpg',
    features: {
      id: [
        'Peta 3D Three.js interaktif dengan 7 kristal subtes SNBT mengorbit (PU, PPU, PBM, LBI, LBE, PK, PM)',
        '4.375 soal terverifikasi + 4.589 kartu hafalan, Tryout Campuran ber-timer, XP & Firebase Cloud Sync',
        'Pipeline otomasi Google Drive PDF → pdfjs-dist/Tesseract OCR → Gemini AI question enrichment',
      ],
      en: [
        'Interactive Three.js 3D crystal map with 7 orbiting SNBT subtests (PU, PPU, PBM, LBI, LBE, PK, PM)',
        '4,375 verified questions + 4,589 flashcards, timed Mixed Tryouts, XP & Firebase Cloud Sync',
        'Automated Google Drive PDF → pdfjs-dist/Tesseract OCR → Gemini AI enrichment scripts',
      ],
    },
    architecture: {
      id: 'PWA modular (Three.js 3D scene modules + unit test Node) dengan Firebase Auth/Firestore Cloud dan Node.js AI/OCR sync scripts.',
      en: 'Modular PWA (Three.js scene modules + Node test suite) backed by Firebase Auth/Firestore Cloud and Node.js AI/OCR pipelines.',
    },
  },
  portfolio3d: {
    image: './images/projects/ss-portfolio-3d.jpg',
    features: {
      id: [
        'Pulau 3D 108m + 6 pulau samudra dengan Cyber-Rover RGB, Speedboat, 4 musim & siklus Siang/Senja/Malam',
        'Optimasi 60 FPS via custom Voronoi GLSL ocean shader, InstancedMesh batching & smart shadow refresh',
        'Mode Cepat HRD, Export CV PDF ATS 1 halaman, Museum Meme +62 & Feedback Privat Supabase RLS',
      ],
      en: [
        '108m main island + 6 ocean islands with RGB Cyber-Rover, Speedboat, 4 seasons & Day/Sunset/Night cycle',
        '60 FPS optimization via custom Voronoi GLSL ocean shader, InstancedMesh batching & dirty shadow scheduling',
        'Recruiter Quick View, 1-page ATS PDF CV export, +62 Meme Museum & private Supabase RLS feedback',
      ],
    },
    architecture: {
      id: 'Vite + Three.js procedural 3D world + custom GLSL shaders + Web Audio synthesizer + Supabase RLS & GitHub Live API.',
      en: 'Vite + Three.js procedural 3D engine + custom GLSL shaders + Web Audio synth + Supabase RLS & live GitHub API.',
    },
  },
  absen: {
    image: './images/projects/absen-login.png',
    features: {
      id: ['Backend Laravel REST API dengan autentikasi token & manajemen jadwal', 'Aplikasi mobile Flutter untuk check-in/out cepat & riwayat kehadiran', 'Dashboard rekap laporan kehadiran otomatis untuk admin'],
      en: ['Laravel REST API backend with token auth and schedule management', 'Flutter mobile app for fast check-in/out and attendance history', 'Automated attendance recap dashboard for administrators'],
    },
    architecture: {
      id: 'Monorepo terstruktur: backend Laravel (PHP/MySQL) + klien mobile Flutter (Dart) berkomunikasi via JSON REST API.',
      en: 'Structured monorepo: Laravel backend (PHP/MySQL) + Flutter mobile client (Dart) communicating over JSON REST API.',
    },
  },
  market: {
    image: './images/projects/market-store.jpg',
    features: {
      id: ['Katalog produk dinamis dengan kategori & manajemen stok', 'Alur keranjang belanja dan pencatatan transaksi end-to-end', 'Panel admin Laravel untuk pengelolaan produk & pesanan'],
      en: ['Dynamic product catalog with categories and inventory tracking', 'End-to-end shopping cart and order recording workflow', 'Laravel admin panel for managing products and orders'],
    },
    architecture: {
      id: 'Laravel MVC full-stack dengan database relasional dan antarmuka storefront interaktif.',
      en: 'Full-stack Laravel MVC paired with a relational database and interactive storefront UI.',
    },
  },
  nextjsCapstone: {
    image: './images/projects/profile-react.png',
    features: {
      id: ['Dibangun dengan Next.js App Router & TypeScript end-to-end', 'Antarmuka responsif cepat dengan struktur komponen modular', 'Alur deployment terintegrasi dengan Git & Vercel'],
      en: ['Built end-to-end with Next.js App Router and TypeScript', 'Fast responsive UI with modular component architecture', 'Git-integrated deployment workflow targeting Vercel'],
    },
    architecture: {
      id: 'Next.js + TypeScript dengan server/client components serta deployment CI/CD.',
      en: 'Next.js + TypeScript using server/client components with automated CI/CD.',
    },
  },
  nextjsSprint: {
    image: './images/projects/profile-react.png',
    features: {
      id: ['Implementasi routing dinamis & layout bersarang Next.js', 'Pengetikan komponen ketat menggunakan TypeScript', 'Latihan terstruktur data fetching & interaksi UI modern'],
      en: ['Dynamic routing and nested layout implementation in Next.js', 'Strict TypeScript typing across reusable React components', 'Structured practice of modern data fetching and UI state'],
    },
    architecture: {
      id: 'Next.js App Router + TypeScript sebagai bagian dari sprint 6 modul menuju capstone Project Akhir.',
      en: 'Next.js App Router + TypeScript as part of a 6-module sprint leading to the capstone project.',
    },
  },
  pokedex: {
    image: './images/projects/ss-pokedex-flutter.png',
    features: {
      id: ['Integrasi real-time dengan REST PokéAPI untuk katalog Pokémon', 'Kartu visual responsif dengan detail statistik & tipe elemen', 'Navigasi mobile halus 60 FPS menggunakan Flutter & Dart'],
      en: ['Real-time REST PokéAPI integration for live Pokémon cataloging', 'Responsive visual cards displaying stats and elemental types', 'Smooth 60 FPS mobile navigation crafted in Flutter & Dart'],
    },
    architecture: {
      id: 'Flutter (Dart) dengan service layer HTTP asynchronous dan model parsing JSON bersih.',
      en: 'Flutter (Dart) with an async HTTP service layer and clean JSON model serialization.',
    },
  },
  kotlin: {
    image: './images/projects/og-kotlin-lms.png',
    features: {
      id: ['Aplikasi Android native dibangun sepenuhnya dengan Kotlin', 'Alur pembelajaran LMS: daftar materi, kelas, dan progres siswa', 'Struktur kode modular mengikuti standar pengembangan Android'],
      en: ['Native Android application built cleanly in Kotlin', 'LMS learning flows: courses, modules, and student progress', 'Modular code structure following Android best practices'],
    },
    architecture: {
      id: 'Native Android SDK + Kotlin dengan pemisahan layer UI dan data manajemen kelas.',
      en: 'Native Android SDK + Kotlin separating UI activities/fragments from course data layers.',
    },
  },
  library: {
    image: './images/projects/og-perpustakaan.png',
    features: {
      id: ['Pendataan koleksi buku, pengarang, dan kategori digital', 'Pencatatan peminjaman & pengembalian anggota secara terpusat', 'Pencarian cepat dan dashboard status sirkulasi buku'],
      en: ['Digital book cataloging by author, category, and stock', 'Centralized member borrowing and return tracking', 'Fast search and circulation status dashboard'],
    },
    architecture: {
      id: 'Laravel + Blade templating dengan skema migrasi database perpustakaan relasional.',
      en: 'Laravel + Blade templating backed by a relational library schema.',
    },
  },
  grading: {
    image: './images/projects/og-sistem-penilaian.png',
    features: {
      id: ['Input & kalkulasi nilai siswa per mata pelajaran secara otomatis', 'Manajemen data guru, kelas, dan periode akademik', 'Rekap laporan penilaian siap cetak untuk kebutuhan sekolah'],
      en: ['Automated student score entry and subject grade calculations', 'Teacher, classroom, and academic term management', 'Print-ready grade summaries tailored for school workflows'],
    },
    architecture: {
      id: 'Laravel MVC + Blade UI dengan validasi nilai dan relasi tabel akademik terstruktur.',
      en: 'Laravel MVC + Blade UI with grade validation and normalized academic tables.',
    },
  },
  foundation: {
    image: './images/projects/ss-smkcoding.png',
    features: {
      id: ['Fondasi layout responsif modern dengan HTML5, SCSS, & JavaScript', 'Pengelolaan konten dinamis & struktur komponen awal di React/Laravel', 'Kolaborasi proyek tim dengan workflow Git terstruktur'],
      en: ['Responsive layout craft using HTML5, SCSS, and JavaScript', 'Dynamic content management and early React/Laravel components', 'Team collaboration with structured Git workflows'],
    },
    architecture: {
      id: 'Frontend web & CMS fondasi dari era awal SMK Coding 2024–2025.',
      en: 'Foundational web frontend and CMS builds from the 2024–2025 SMK Coding era.',
    },
  },
  puasa: {
    image: './images/projects/ui-jadwal-puasa.png',
    features: {
      id: ['Hitung mundur waktu berbuka & imsak secara real-time', 'Audio latar ambient terintegrasi untuk suasana Ramadan', 'Zero-dependency HTML/CSS/JS super ringan dan instan dibuka'],
      en: ['Real-time countdown timer for Ramadan fasting schedules', 'Integrated ambient audio playback for a warm seasonal feel', 'Zero-dependency vanilla HTML/CSS/JS with instant load'],
    },
    architecture: {
      id: 'Pure HTML5, CSS3, dan Vanilla JavaScript tanpa framework eksternal.',
      en: 'Pure HTML5, CSS3, and Vanilla JavaScript with zero external dependencies.',
    },
  },
  profile: {
    image: './images/projects/ss-starfollowme.png',
    features: {
      id: ['Hero SVG adaptif otomatis mengikuti tema Dark/Light GitHub', 'Animasi contribution graph & statistik real-time via Actions', 'Ringkasan stack & identitas developer `@starfollowme`'],
      en: ['Adaptive hero SVGs matching GitHub Dark/Light mode automatically', 'Automated contribution visuals & live stats via Actions', 'Concise developer identity and stack showcase for `@starfollowme`'],
    },
    architecture: {
      id: 'GitHub Profile README + custom SVG assets + GitHub Actions workflow.',
      en: 'GitHub Profile README + custom SVG assets + GitHub Actions automation.',
    },
  },
};

// Complete catalog of all 24 public repositories
export const ALL_REPOS = [
  {
    name: 'latihan-snbt-3d',
    category: 'web',
    language: 'JavaScript',
    stack: ['Three.js', 'Firebase', 'Gemini AI', 'OCR', 'PWA'],
    date: 'Des 2026',
    stars: 0,
    url: 'https://github.com/starfollowme/latihan-snbt-3d',
    demoUrl: 'https://ruangsnbt-eta.vercel.app',
    desc: {
      id: 'RuangSNBT 3D: PWA latihan UTBK-SNBT dengan peta 7 kristal 3D, 4.375 soal, 4.589 flashcard, Firebase Cloud & OCR Gemini AI.',
      en: 'RuangSNBT 3D: Interactive UTBK-SNBT PWA with 7 orbiting 3D crystals, 4,375 questions, 4,589 flashcards, Firebase Cloud & Gemini AI OCR.',
    },
    ...DOC_TEMPLATES.snbt3d,
  },
  {
    name: 'portfolio-3d',
    category: 'web',
    language: 'JavaScript',
    stack: ['Three.js', 'WebGL', 'Vite', 'Supabase'],
    date: 'Des 2026',
    stars: 0,
    url: 'https://github.com/starfollowme/portfolio-3d',
    demoUrl: 'https://portfolio-3d-swart-beta.vercel.app',
    desc: {
      id: 'Portofolio pulau 3D interaktif 60 FPS dengan Cyber-Rover RGB, Speedboat 6 pulau, 4 musim & Mode Cepat HRD.',
      en: 'Drivable 60 FPS 3D archipelago portfolio with RGB Cyber-Rover, 6-island Speedboat, 4 seasons & Recruiter Quick View.',
    },
    ...DOC_TEMPLATES.portfolio3d,
  },
  {
    name: 'starfollowme',
    category: 'web',
    language: 'Markdown',
    stack: ['GitHub Profile', 'SVG', 'Actions'],
    date: 'Des 2026',
    stars: 0,
    url: 'https://github.com/starfollowme/starfollowme',
    desc: {
      id: 'Profil GitHub interaktif dengan hero SVG adaptif tema dan grafik kontribusi otomatis.',
      en: 'Interactive GitHub profile with theme-adaptive hero SVGs and automated contribution visuals.',
    },
    ...DOC_TEMPLATES.profile,
  },
  {
    name: 'absen',
    category: 'laravel',
    language: 'PHP',
    stack: ['Laravel', 'Flutter', 'REST API'],
    date: 'Nov 2026',
    stars: 0,
    url: 'https://github.com/starfollowme/absen',
    desc: {
      id: 'Ekosistem absensi full-stack terbaru dengan backend Laravel dan aplikasi mobile Flutter.',
      en: 'Latest full-stack attendance ecosystem pairing a Laravel backend with a Flutter mobile client.',
    },
    ...DOC_TEMPLATES.absen,
  },
  {
    name: 'kotlin-lms',
    category: 'mobile',
    language: 'Kotlin',
    stack: ['Kotlin', 'Android'],
    date: 'Jul 2026',
    stars: 0,
    url: 'https://github.com/starfollowme/kotlin-lms',
    desc: {
      id: 'Aplikasi Learning Management System native Android yang dibangun dengan Kotlin.',
      en: 'Native Android Learning Management System application built in Kotlin.',
    },
    ...DOC_TEMPLATES.kotlin,
  },
  {
    name: 'market01',
    category: 'laravel',
    language: 'JavaScript',
    stack: ['Laravel', 'JavaScript', 'E-Commerce'],
    date: 'Jun 2026',
    stars: 0,
    url: 'https://github.com/starfollowme/market01',
    desc: {
      id: 'Iterasi lanjutan platform marketplace dengan antarmuka katalog dan keranjang interaktif.',
      en: 'Next-iteration marketplace platform featuring interactive storefront and catalog flows.',
    },
    ...DOC_TEMPLATES.market,
  },
  {
    name: 'market',
    category: 'laravel',
    language: 'PHP',
    stack: ['Laravel', 'PHP', 'MySQL'],
    date: 'Mei 2026',
    stars: 0,
    url: 'https://github.com/starfollowme/market',
    desc: {
      id: 'Sistem marketplace full-stack berbasis Laravel untuk pengelolaan produk dan transaksi.',
      en: 'Full-stack Laravel marketplace system for product inventory and order management.',
    },
    ...DOC_TEMPLATES.market,
    image: './images/projects/market-hero.jpg',
  },
  {
    name: 'absen-flutter',
    category: 'mobile',
    language: 'Blade',
    stack: ['Flutter', 'Laravel', 'Mobile API'],
    date: 'Feb 2026',
    stars: 0,
    url: 'https://github.com/starfollowme/absen-flutter',
    desc: {
      id: 'Integrasi sistem absensi lintas platform antara aplikasi Flutter dan server Laravel.',
      en: 'Cross-platform attendance integration bridging a Flutter app with a Laravel backend.',
    },
    ...DOC_TEMPLATES.absen,
    image: './images/projects/project-akhir.png',
  },
  {
    name: 'perpustakaan',
    category: 'laravel',
    language: 'Blade',
    stack: ['Laravel', 'Blade', 'CRUD'],
    date: 'Okt 2025',
    stars: 0,
    url: 'https://github.com/starfollowme/perpustakaan',
    desc: {
      id: 'Sistem manajemen perpustakaan digital untuk pendataan buku, anggota, dan sirkulasi.',
      en: 'Digital library management system for cataloging books, members, and circulation.',
    },
    ...DOC_TEMPLATES.library,
  },
  {
    name: 'laravel-absen',
    category: 'laravel',
    language: 'Blade',
    stack: ['Laravel', 'Blade', 'PHP'],
    date: 'Agu 2025',
    stars: 0,
    url: 'https://github.com/starfollowme/laravel-absen',
    desc: {
      id: 'Aplikasi absensi web berbasis Laravel dengan pencatatan kehadiran dan rekap laporan.',
      en: 'Laravel web attendance platform with daily check-in tracking and attendance reports.',
    },
    ...DOC_TEMPLATES.absen,
  },
  {
    name: 'laravel-absensi',
    category: 'laravel',
    language: 'Blade',
    stack: ['Laravel', 'Blade', 'PHP'],
    date: 'Agu 2025',
    stars: 0,
    url: 'https://github.com/starfollowme/laravel-absensi',
    desc: {
      id: 'Fondasi pertama sistem absensi sekolah/instansi menggunakan arsitektur MVC Laravel.',
      en: 'First-generation attendance management system built with Laravel MVC architecture.',
    },
    ...DOC_TEMPLATES.absen,
  },
  {
    name: 'project-akhir',
    category: 'nextjs',
    language: 'TypeScript',
    stack: ['Next.js', 'TypeScript', 'Vercel'],
    date: 'Agu 2025',
    stars: 1,
    url: 'https://github.com/starfollowme/project-akhir',
    demoUrl: 'https://project-akhir-phi.vercel.app',
    desc: {
      id: 'Proyek akhir web modern berbasis Next.js & TypeScript.',
      en: 'Capstone modern Next.js & TypeScript web application.',
    },
    ...DOC_TEMPLATES.nextjsCapstone,
  },
  {
    name: 'tugas8-nextjs',
    category: 'nextjs',
    language: 'TypeScript',
    stack: ['Next.js', 'TypeScript'],
    date: 'Jul 2025',
    stars: 0,
    url: 'https://github.com/starfollowme/tugas8-nextjs',
    desc: {
      id: 'Eksplorasi modul ke-8 Next.js: state management, routing dinamis, dan UI responsif.',
      en: 'Next.js module 8 exploring dynamic routing, state patterns, and responsive UI.',
    },
    ...DOC_TEMPLATES.nextjsSprint,
  },
  {
    name: 'nextjs-tugas6',
    category: 'nextjs',
    language: 'TypeScript',
    stack: ['Next.js', 'TypeScript'],
    date: 'Jul 2025',
    stars: 0,
    url: 'https://github.com/starfollowme/nextjs-tugas6',
    desc: {
      id: 'Latihan terstruktur Next.js modul ke-6 dengan komponen TypeScript reusable.',
      en: 'Structured Next.js module 6 focusing on reusable typed React components.',
    },
    ...DOC_TEMPLATES.nextjsSprint,
  },
  {
    name: 'tugas5-nextjs',
    category: 'nextjs',
    language: 'TypeScript',
    stack: ['Next.js', 'TypeScript'],
    date: 'Jul 2025',
    stars: 0,
    url: 'https://github.com/starfollowme/tugas5-nextjs',
    desc: {
      id: 'Modul ke-5 sprint Next.js: data fetching, layout bertingkat, dan interaksi klien.',
      en: 'Next.js sprint module 5 covering data fetching, nested layouts, and client interactions.',
    },
    ...DOC_TEMPLATES.nextjsSprint,
  },
  {
    name: 'tugas4-nextjs',
    category: 'nextjs',
    language: 'TypeScript',
    stack: ['Next.js', 'TypeScript'],
    date: 'Jul 2025',
    stars: 0,
    url: 'https://github.com/starfollowme/tugas4-nextjs',
    desc: {
      id: 'Modul ke-4 Next.js membangun halaman terstruktur dan navigasi App Router.',
      en: 'Next.js module 4 building structured pages with App Router navigation.',
    },
    ...DOC_TEMPLATES.nextjsSprint,
  },
  {
    name: 'next-js-tugas2',
    category: 'nextjs',
    language: 'TypeScript',
    stack: ['Next.js', 'TypeScript'],
    date: 'Jul 2025',
    stars: 0,
    url: 'https://github.com/starfollowme/next-js-tugas2',
    desc: {
      id: 'Modul ke-2 fondasi komponen React & TypeScript di dalam ekosistem Next.js.',
      en: 'Module 2 practicing typed React components inside the Next.js ecosystem.',
    },
    ...DOC_TEMPLATES.nextjsSprint,
  },
  {
    name: 'next_js-tugas1',
    category: 'nextjs',
    language: 'TypeScript',
    stack: ['Next.js', 'TypeScript'],
    date: 'Jul 2025',
    stars: 0,
    url: 'https://github.com/starfollowme/next_js-tugas1',
    desc: {
      id: 'Langkah awal memasuki TypeScript & Next.js App Router.',
      en: 'First step into TypeScript and the Next.js App Router architecture.',
    },
    ...DOC_TEMPLATES.nextjsSprint,
  },
  {
    name: 'Pokedex-Flutter',
    category: 'mobile',
    language: 'Dart',
    stack: ['Flutter', 'Dart', 'REST API'],
    date: 'Jun 2025',
    stars: 1,
    url: 'https://github.com/starfollowme/Pokedex-Flutter',
    desc: {
      id: 'Aplikasi mobile Pokedex berbasis Flutter dengan integrasi API real-time dan katalog visual.',
      en: 'Flutter Pokedex mobile app powered by REST API integration and clean visual cards.',
    },
    ...DOC_TEMPLATES.pokedex,
  },
  {
    name: 'Sistem_penilaian-sekolah',
    category: 'laravel',
    language: 'Blade',
    stack: ['Laravel', 'Blade', 'Academic'],
    date: 'Jun 2025',
    stars: 1,
    url: 'https://github.com/starfollowme/Sistem_penilaian-sekolah',
    desc: {
      id: 'Sistem penilaian akademik sekolah untuk pengelolaan nilai siswa, mata pelajaran, dan rapor.',
      en: 'School grading and academic assessment system for managing scores, subjects, and report cards.',
    },
    ...DOC_TEMPLATES.grading,
  },
  {
    name: 'profile-react',
    category: 'web',
    language: 'JavaScript',
    stack: ['React', 'JavaScript', 'CSS'],
    date: 'Feb 2025',
    stars: 0,
    url: 'https://github.com/starfollowme/profile-react',
    desc: {
      id: 'Web profil & antarmuka blog pertama yang dibangun menggunakan komponen React.',
      en: 'First personal profile & article web application built with React components.',
    },
    ...DOC_TEMPLATES.foundation,
    image: './images/projects/profile-react.png',
  },
  {
    name: 'jadwal_puasa-hitung-mundur',
    category: 'web',
    language: 'HTML',
    stack: ['HTML5', 'CSS3', 'JavaScript'],
    date: 'Feb 2025',
    stars: 0,
    url: 'https://github.com/starfollowme/jadwal_puasa-hitung-mundur',
    desc: {
      id: 'Aplikasi web hitung mundur & jadwal puasa Ramadan lengkap dengan audio latar.',
      en: 'Interactive Ramadan fasting schedule & live countdown web app with ambient audio.',
    },
    ...DOC_TEMPLATES.puasa,
  },
  {
    name: 'cms_smkcoding',
    category: 'laravel',
    language: 'CSS',
    stack: ['Laravel', 'CMS', 'CSS'],
    date: 'Feb 2025',
    stars: 0,
    url: 'https://github.com/starfollowme/cms_smkcoding',
    desc: {
      id: 'Content Management System berbasis Laravel dari program SMK Coding.',
      en: 'Laravel-powered Content Management System developed during SMK Coding.',
    },
    ...DOC_TEMPLATES.foundation,
  },
  {
    name: 'SMKCoding2024',
    category: 'web',
    language: 'SCSS',
    stack: ['SCSS', 'HTML', 'JavaScript'],
    date: 'Des 2024',
    stars: 0,
    url: 'https://github.com/starfollowme/SMKCoding2024',
    desc: {
      id: 'Titik mula perjalanan: landing page produk kolaboratif SMK Coding 2024.',
      en: 'Where the journey began: collaborative product landing page for SMK Coding 2024.',
    },
    ...DOC_TEMPLATES.foundation,
  },
];

// Curated "+62 Meme Museum" Easter-Egg Exhibition inside the 3D Island Playground
export const MEME_GALLERY = [
  {
    id: 'yare-yare',
    code: 'KOLEKSI #01 · COWBOY EDITION',
    shortLabel: 'YARE YARE...',
    image: './images/memes/meme-1-yare-yare.jpg',
    aspect: 1024 / 1014,
    hero: true,
    title: {
      id: 'Yare Yare... Cowboy Mawarnya Satu',
      en: 'Yare Yare... Rose Cowboy Edition',
    },
    caption: {
      id: 'POV ketika bug di production tiba-tiba sembuh sendiri pas di-share screen ke Tech Lead: "Yare yare... padahal tadi error 500."',
      en: 'POV when a critical production bug magically disappears the exact second you share your screen with the Tech Lead: "Yare yare..."',
    },
    tag: 'JoJo × +62 Classic',
  },
  {
    id: 'bergizi-hd',
    code: 'KOLEKSI #02 · ULTRA-HD REMASTER',
    shortLabel: 'MATI BERGIZI',
    image: './images/memes/meme-3-bergizi-hd.jpg',
    aspect: 896 / 1200,
    hero: true,
    title: {
      id: 'Petuah Bijak Keadaan Bergizi (HD Remaster)',
      en: 'Words of Wisdom: Nutritionally Blessed (HD Remaster)',
    },
    caption: {
      id: '“Barang siapa yang begadang fix bug sampai subuh lalu ketiduran di depan VS Code, maka sesungguhnya ia tidur dalam keadaan commit bersih.” (Foto ke-3 versi HD jernih!)',
      en: 'Restored crystal-clear HD edition of the legendary satirical quote card — peak Indonesian WhatsApp & TikTok wisdom.',
    },
    tag: 'Quote Bijak +62 · HD',
  },
  {
    id: 'lukisan-kuda',
    code: 'KOLEKSI #03 · LUKISAN KLASIK ABAD 19',
    shortLabel: 'PANGLIMA KUDA',
    image: './images/memes/meme-2-lukisan-kuda.jpg',
    aspect: 1024 / 901,
    hero: true,
    title: {
      id: 'Panglima Kuda Putih Menembus Pegunungan',
      en: 'White-Turbaned Cavalry Commander Oil Painting',
    },
    caption: {
      id: 'Potret khidmat developer yang berani jalankan `git push --force origin main` di hari Jumat pukul 16:59 WIB tanpa gemetar sedikit pun.',
      en: 'Solemn 19th-century oil portrait of a developer pushing straight to `main` on Friday at 4:59 PM without flinching.',
    },
    tag: 'Mahakarya Kanvas',
  },
  {
    id: 'yntkts',
    code: 'KOLEKSI #04 · ARSIP LEGENDA',
    shortLabel: 'YNTKTS',
    image: './images/memes/meme-4-yntkts.jpg',
    aspect: 996 / 560,
    hero: false,
    title: {
      id: 'Ya Ndak Tau Kok Tanya Saya (YNTKTS)',
      en: 'Ya Ndak Tau Kok Tanya Saya (YNTKTS)',
    },
    caption: {
      id: 'Jawaban paling jujur sedunia saat ditanya kenapa kode sendiri 6 bulan lalu pakai angka ajaib `setTimeout(..., 337)`.',
      en: 'The most honest answer on earth when asked why your own code from 6 months ago has a magic `setTimeout(..., 337)`.',
    },
    tag: 'Reaksi Wajib Dev',
  },
  {
    id: 'santai-kanda',
    code: 'KOLEKSI #05 · MODE TENANG',
    shortLabel: 'SANTAI KANDA',
    image: './images/memes/meme-5-bahlil.jpg',
    aspect: 948 / 996,
    hero: false,
    title: {
      id: 'Santai Dulu Kanda... Server Aman!',
      en: 'Relax First Bro... Server Is Fine!',
    },
    caption: {
      id: 'Ketika CPU database tembus 99% pas demo aplikasi di depan penguji, tapi wajah tetap tenang meyakinkan: "Santai dulu kanda, itu fitur warm-up."',
      en: 'When database CPU hits 99% during a live demo in front of examiners, yet you stay effortlessly composed.',
    },
    tag: 'Tipis-Tipis Saja',
  },
  {
    id: 'jogedin-aja',
    code: 'KOLEKSI #06 · SELEBRASI DEPLOY',
    shortLabel: 'JOGEDIN AJA',
    image: './images/memes/meme-6-jogedin.jpg',
    aspect: 612 / 996,
    hero: false,
    title: {
      id: 'Horeee.. Jogedin Aja!',
      en: 'Hooray.. Just Dance It Off!',
    },
    caption: {
      id: 'Selebrasi otomatis satu ruangan begitu `npm run build` hijau tanpa satu pun error TypeScript setelah 4 jam debugging.',
      en: 'Mandatory victory dance the moment `npm run build` turns green with zero TypeScript errors after 4 hours of debugging.',
    },
    tag: 'Build Sukses ✓',
  },
  {
    id: 'uh-kaget',
    code: 'KOLEKSI #07 · PANIK DETIK KE-0.1',
    shortLabel: 'UH KAGET !',
    image: './images/memes/meme-7-uh-kaget.jpg',
    aspect: 996 / 996,
    hero: false,
    title: {
      id: 'Uh Kaget ! (Lupa Klausa WHERE)',
      en: 'Whoa Startled! (Forgot the WHERE Clause)',
    },
    caption: {
      id: 'Detik-detik jantung copot pas sadar baru saja mengetik `DELETE FROM users;` di terminal database dan lupa nulis `WHERE id = ...`.',
      en: 'That heart-stopping microsecond right after running `DELETE FROM users;` and realizing you forgot the `WHERE` clause.',
    },
    tag: 'SQL Horror Story',
  },
  {
    id: 'selamat-berjuang',
    code: 'KOLEKSI #08 · PENUTUP PENUH SEMANGAT',
    shortLabel: 'SUKSES !',
    image: './images/memes/meme-8-sukses.jpg',
    aspect: 562 / 996,
    hero: false,
    title: {
      id: 'Selamat Berjuang! Sukses ....',
      en: 'Good Luck & Great Success!',
    },
    caption: {
      id: 'Pesan penyemangat buat sesama pejuang koding yang lagi nugas malam ini — semoga semua PR langsung di-approve tanpa revisi!',
      en: 'Warm encouragement to every fellow developer shipping code tonight — may all your pull requests be approved on the first review!',
    },
    tag: 'Penyemangat Ngoding',
  },
];

