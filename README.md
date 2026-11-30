# Muhammad Irham Bachtiar (`@starfollowme`) — 3D Story Portfolio

Interactive scroll-driven 3D architectural portfolio built with **Three.js** and **Vite**, showcasing all **22 public GitHub repositories** of `@starfollowme` across 7 narrative chapters.

## Highlights

- **3D Archipelago Skyway (Three.js r169):** Physically-based sky & sun, PMREM image-based lighting, animated clouds, starry night dome, soft texel-snapped shadows, GTAO ambient occlusion, and ACESFilmic bloom.
- **Scroll-Driven Story Camera:** Smooth `CatmullRomCurve3` camera glide through 6 custom procedural landmarks representing every era (2024–2026), with automatic lighting mood transitions (`Morning` → `Golden` → `Night`).
- **All 22 Repositories Included:** Every public repo from `github.com/starfollowme` is featured in its story chapter and browsable in the searchable/filterable **22 Proyek** archive drawer.
- **Free Explore 3D Mode & Bilingual (ID / EN):** Unlock `OrbitControls` anytime to explore the archipelago freely, or toggle between Indonesian and English.

## Run Locally

```bash
npm install
npm run dev
```

## Deploy to Vercel

1. Push this folder (`portfolio-3d`) to a new GitHub repository (e.g. `starfollowme/portfolio-3d`).
2. Open [vercel.com/new](https://vercel.com/new), import the repository, and click **Deploy** (Vite + `vercel.json` are already configured).

Or deploy directly via Vercel CLI:

```bash
npx vercel --prod
```
