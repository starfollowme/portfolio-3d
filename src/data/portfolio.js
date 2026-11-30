// Complete structured story, documentation & visual preview dataset for Muhammad Irham Bachtiar (@starfollowme)
// All 22 public GitHub repositories mapped chronologically into 7 interactive 3D chapters.

export const PROFILE = {
  name: 'Muhammad Irham Bachtiar',
  shortName: 'Irham',
  handle: '@starfollowme',
  location: 'Bandung, Indonesia',
  email: 'irhammuhamad124@gmail.com',
  githubUrl: 'https://github.com/starfollowme',
  avatarUrl: 'https://avatars.githubusercontent.com/u/145471861?v=4',
  role: {
    id: 'Full-Stack Web & Mobile Developer',
    en: 'Full-Stack Web & Mobile Developer',
  },
  tagline: {
    id: 'Mengubah alur kerja nyata menjadi software web & mobile yang bersih dan terukur.',
    en: 'Turning real-world workflows into clean, reliable web & mobile software.',
  },
  about: {
    id: 'Saya Muhammad Irham Bachtiar (@starfollowme), Full-Stack Web & Mobile Developer dari Bandung. Saya fokus membangun aplikasi nyata—mulai dari sistem akademik, absensi lintas platform, e-commerce, hingga web modern Next.js & aplikasi mobile Flutter/Kotlin.',
    en: 'I am Muhammad Irham Bachtiar (@starfollowme), a Full-Stack Web & Mobile Developer based in Bandung, Indonesia. I focus on turning real-world workflows into reliable web & mobile software across Next.js, Laravel, Flutter, and Kotlin.',
  },
  focusAreas: [
    {
      title: { id: 'Web Applications', en: 'Web Applications' },
      desc: {
        id: 'UI modern & full-stack app dengan Next.js, React, TypeScript, dan Laravel.',
        en: 'Modern UIs & full-stack apps with Next.js, React, TypeScript, and Laravel.',
      },
    },
    {
      title: { id: 'Mobile Development', en: 'Mobile Development' },
      desc: {
        id: 'Aplikasi cross-platform Flutter & native Android Kotlin terhubung ke REST API.',
        en: 'Cross-platform Flutter & native Android Kotlin apps backed by REST APIs.',
      },
    },
    {
      title: { id: 'Academic & Business Systems', en: 'Academic & Business Systems' },
      desc: {
        id: 'Sistem absensi, perpustakaan, LMS, penilaian sekolah, dan platform marketplace.',
        en: 'Attendance, digital library, LMS, school grading, and marketplace tools.',
      },
    },
  ],
  stats: {
    repos: 22,
    stacks: 5,
    years: '2024–2026',
  },
  coreStack: ['TypeScript', 'Next.js', 'Laravel', 'Flutter', 'Kotlin', 'React', 'PHP', 'Dart'],
};

const DOC_TEMPLATES = {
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
    image: './images/projects/market-hero.jpg',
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
    image: './images/projects/project-akhir.png',
    features: {
      id: ['Dibangun dengan Next.js App Router & TypeScript end-to-end', 'Antarmuka responsif cepat dan terdeploy live di Vercel Edge', 'Arsitektur komponen modular yang mudah dikembangkan'],
      en: ['Built end-to-end with Next.js App Router and TypeScript', 'Fast responsive UI deployed live on Vercel Edge Network', 'Modular component architecture ready for scaling'],
    },
    architecture: {
      id: 'Next.js + TypeScript dengan server/client components serta deployment otomatis CI/CD Vercel.',
      en: 'Next.js + TypeScript using server/client components with automated Vercel CI/CD deployment.',
    },
  },
  nextjsSprint: {
    image: './images/projects/project-akhir.png',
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
      id: ['Hero SVG adaptif otomatis mengikuti tema Dark/Light GitHub', 'Animasi Pacman contribution graph & statistik real-time via Actions', 'Ringkasan stack & identitas developer `@starfollowme`'],
      en: ['Adaptive hero SVGs matching GitHub Dark/Light mode automatically', 'Automated Pacman contribution graph & live stats via Actions', 'Concise developer identity and stack showcase for `@starfollowme`'],
    },
    architecture: {
      id: 'GitHub Profile README + custom SVG assets + GitHub Actions workflow.',
      en: 'GitHub Profile README + custom SVG assets + GitHub Actions automation.',
    },
  },
};

export const ALL_REPOS = [
  {
    name: 'absen',
    chapter: 'flagship',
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
    name: 'starfollowme',
    chapter: 'epilogue',
    category: 'web',
    language: 'Markdown',
    stack: ['GitHub Profile', 'SVG', 'Automation'],
    date: 'Nov 2026',
    stars: 0,
    url: 'https://github.com/starfollowme/starfollowme',
    desc: {
      id: 'Profil GitHub interaktif dengan hero SVG adaptif tema dan grafik kontribusi otomatis.',
      en: 'Interactive GitHub profile with theme-adaptive hero SVGs and automated contribution visuals.',
    },
    ...DOC_TEMPLATES.profile,
  },
  {
    name: 'kotlin-lms',
    chapter: 'mobile',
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
    chapter: 'flagship',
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
    image: './images/projects/market-store.jpg',
  },
  {
    name: 'market',
    chapter: 'flagship',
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
  },
  {
    name: 'absen-flutter',
    chapter: 'mobile',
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
  },
  {
    name: 'perpustakaan',
    chapter: 'systems',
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
    chapter: 'systems',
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
    chapter: 'systems',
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
    chapter: 'nextjs',
    category: 'nextjs',
    language: 'TypeScript',
    stack: ['Next.js', 'TypeScript', 'Vercel'],
    date: 'Agu 2025',
    stars: 1,
    homepage: 'https://project-akhir-phi.vercel.app',
    url: 'https://github.com/starfollowme/project-akhir',
    desc: {
      id: 'Proyek akhir web modern berbasis Next.js & TypeScript yang live di Vercel.',
      en: 'Capstone modern Next.js & TypeScript web application deployed live on Vercel.',
    },
    ...DOC_TEMPLATES.nextjsCapstone,
  },
  {
    name: 'tugas8-nextjs',
    chapter: 'nextjs',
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
    chapter: 'nextjs',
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
    chapter: 'nextjs',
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
    chapter: 'nextjs',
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
    chapter: 'nextjs',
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
    chapter: 'nextjs',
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
    chapter: 'mobile',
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
    chapter: 'systems',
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
    chapter: 'foundation',
    category: 'web',
    language: 'JavaScript',
    stack: ['React', 'JavaScript', 'CSS'],
    date: 'Feb 2025',
    stars: 0,
    url: 'https://github.com/starfollowme/profile-react',
    desc: {
      id: 'Web profil personal pertama yang dibangun menggunakan komponen React.',
      en: 'First personal profile web application built with React components.',
    },
    ...DOC_TEMPLATES.foundation,
    image: './images/projects/profile-react.png',
  },
  {
    name: 'jadwal_puasa-hitung-mundur',
    chapter: 'foundation',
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
    chapter: 'foundation',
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
    chapter: 'foundation',
    category: 'web',
    language: 'SCSS',
    stack: ['SCSS', 'HTML', 'JavaScript'],
    date: 'Des 2024',
    stars: 0,
    url: 'https://github.com/starfollowme/SMKCoding2024',
    desc: {
      id: 'Titik mula perjalanan: landing page & katalog produk kolaboratif SMK Coding 2024.',
      en: 'Where the journey began: collaborative product landing page for SMK Coding 2024.',
    },
    ...DOC_TEMPLATES.foundation,
  },
];

// Story chapters aligned to 3D devices inside the Bandung Developer Studio (theme/dev-studio)
export const CHAPTERS = [
  {
    id: 'prologue',
    index: '00',
    era: 'BANDUNG STUDIO · 2024—2026',
    light: 'golden',
    title: {
      id: 'Ruang Kerja di Balik 22 Repositori',
      en: 'Inside the Studio Behind 22 Repositories',
    },
    subtitle: {
      id: 'Engineering Desk · Bandung, Indonesia',
      en: 'Engineering Desk · Bandung, Indonesia',
    },
    story: {
      id: 'Selamat datang di ruang kerja 3D saya. Scroll untuk mendekat ke setiap perangkat di meja ini—mulai dari monitor koding pertama, server Laravel, layar Next.js, hingga dock mobile Flutter & Kotlin.',
      en: 'Welcome to my interactive 3D studio in Bandung. Scroll to zoom into each device on the desk—from my web foundations screen and Laravel server rack to the curved Next.js monitor and Flutter/Kotlin mobile dock.',
    },
    cam: { pos: [1.32, 1.48, 2.08], tgt: [-0.12, 1.02, -0.22] },
    repos: [],
  },
  {
    id: 'foundation',
    index: '01',
    era: 'DES 2024 — FEB 2025',
    light: 'morning',
    title: {
      id: 'Bab I · Fondasi Web & Eksperimen Awal',
      en: 'Chapter I · Web Foundations & First Sparks',
    },
    subtitle: {
      id: '27" Portrait IDE Monitor',
      en: '27" Portrait IDE Monitor',
    },
    story: {
      id: 'Di layar vertikal kiri ini semuanya dimulai: merancang layout HTML & SCSS di SMK Coding, membangun CMS pertama, hingga bereksperimen dengan komponen React sambil ditemani secangkir kopi.',
      en: 'On this vertical coding screen everything began: crafting HTML & SCSS layouts at SMK Coding, building my first CMS, and experimenting with early React components over morning coffee.',
    },
    cam: { pos: [-0.14, 1.15, 0.72], tgt: [-0.64, 1.08, -0.2] },
    repos: ['SMKCoding2024', 'cms_smkcoding', 'jadwal_puasa-hitung-mundur', 'profile-react'],
  },
  {
    id: 'systems',
    index: '02',
    era: 'JUN — OKT 2025',
    light: 'morning',
    title: {
      id: 'Bab II · Arsitektur Sistem Akademik',
      en: 'Chapter II · Academic & Civic Systems',
    },
    subtitle: {
      id: '4U Home-Lab Server & Bookshelf',
      en: '4U Home-Lab Server & Bookshelf',
    },
    story: {
      id: 'Rak server & buku teknik di sudut kanan merepresentasikan sistem operasional nyata yang saya bangun dengan Laravel: penilaian sekolah, perpustakaan digital, dan dua generasi aplikasi absensi.',
      en: 'The home-lab server rack and engineering bookshelf represent real-world operational systems built in Laravel: school grading, digital library circulation, and two generations of attendance apps.',
    },
    cam: { pos: [0.56, 1.22, 0.88], tgt: [1.38, 1.0, -0.54] },
    repos: ['Sistem_penilaian-sekolah', 'perpustakaan', 'laravel-absensi', 'laravel-absen'],
  },
  {
    id: 'nextjs',
    index: '03',
    era: 'JUL — AGU 2025',
    light: 'golden',
    title: {
      id: 'Bab III · Sprint TypeScript & Next.js',
      en: 'Chapter III · The Next.js & TypeScript Sprint',
    },
    subtitle: {
      id: '34" Curved Ultrawide · VS Code & Vercel',
      en: '34" Curved Ultrawide · VS Code & Vercel',
    },
    story: {
      id: 'Monitor lengkung utama menjadi pusat sprint intensif 6 modul Next.js + TypeScript dalam sebulan, bermuara pada Project Akhir yang langsung terintegrasi ke pipeline deployment Vercel.',
      en: 'The center curved ultrawide powered an intensive 6-module Next.js & TypeScript sprint in a single month, culminating in Project Akhir shipped with Vercel CI/CD.',
    },
    cam: { pos: [-0.32, 1.15, 0.66], tgt: [0.05, 1.11, -0.28] },
    repos: ['project-akhir', 'tugas8-nextjs', 'nextjs-tugas6', 'tugas5-nextjs', 'tugas4-nextjs', 'next-js-tugas2', 'next_js-tugas1'],
  },
  {
    id: 'mobile',
    index: '04',
    era: 'JUN 2025 — JUL 2026',
    light: 'night',
    title: {
      id: 'Bab IV · Menembus Layar Mobile',
      en: 'Chapter IV · Crossing into Mobile',
    },
    subtitle: {
      id: 'MagSafe Phone Dock & Android Tablet',
      en: 'MagSafe Phone Dock & Android Tablet',
    },
    story: {
      id: 'Beralih ke dock smartphone & tablet di sisi kanan meja: membangun Pokedex Flutter berbasis REST API, aplikasi absensi mobile lintas platform, hingga LMS native Android dengan Kotlin.',
      en: 'Moving to the smartphone dock and tablet stand: crafting a REST-powered Flutter Pokedex, cross-platform mobile attendance, and a native Android LMS in Kotlin.',
    },
    cam: { pos: [0.16, 1.04, 0.56], tgt: [0.64, 0.86, -0.09] },
    repos: ['kotlin-lms', 'absen-flutter', 'Pokedex-Flutter'],
  },
  {
    id: 'flagship',
    index: '05',
    era: 'MEI — NOV 2026',
    light: 'night',
    title: {
      id: 'Bab V · Commerce & Flagship Full-Stack',
      en: 'Chapter V · Commerce & Full-Stack Flagship',
    },
    subtitle: {
      id: 'Aluminum Ultrabook · Full-Stack Suite',
      en: 'Aluminum Ultrabook · Full-Stack Suite',
    },
    story: {
      id: 'Ultrabook di meja menyatukan seluruh pengalaman: platform marketplace multi-iterasi serta ekosistem absensi full-stack Laravel + Flutter terbaru yang saling tersinkronisasi.',
      en: 'The open ultrabook unites every discipline learned: multi-iteration marketplace platforms and the latest Laravel + Flutter full-stack attendance suite.',
    },
    cam: { pos: [-0.92, 1.04, 0.62], tgt: [-0.46, 0.85, -0.05] },
    repos: ['absen', 'market01', 'market'],
  },
  {
    id: 'epilogue',
    index: '06',
    era: 'SELANJUTNYA · BANDUNG & BEYOND',
    light: 'golden',
    title: {
      id: 'Epilog · Mari Bangun Sesuatu Bersama',
      en: 'Epilogue · Let’s Build Together',
    },
    subtitle: {
      id: 'Full Studio View · 22 Proyek',
      en: 'Full Studio View · 22 Projects',
    },
    story: {
      id: 'Klik perangkat mana saja langsung di atas meja 3D, aktifkan mode Explore 3D untuk memutar ruangan, buka arsip 22 proyek, atau kirim pesan kolaborasi untuk proyek berikutnya.',
      en: 'Click any device directly on the 3D desk, switch to Explore 3D to orbit the studio, browse the 22-project archive, or reach out for your next build.',
    },
    cam: { pos: [0.0, 1.56, 2.22], tgt: [0.0, 1.02, -0.22] },
    repos: ['starfollowme'],
  },
];
