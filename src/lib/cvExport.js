// 1-Click Printable ATS-Friendly 1-Page PDF Resume Generator for HRD / Recruiters
// Uses a hidden sandboxed print iframe so it NEVER gets blocked by browser popup blockers!

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function openPrintableCV({ profile, featuredProjects, skillGroups, timeline, lang = 'id', liveStats = null }) {
  const isId = lang === 'id';
  const repoCount = liveStats?.publicRepos || 22;
  const starBadge = liveStats?.totalStars ? ` · ${liveStats.totalStars} GitHub Stars` : '';

  const html = `<!doctype html>
<html lang="${isId ? 'id' : 'en'}">
<head>
  <meta charset="utf-8" />
  <title>CV — ${esc(profile.name)} (${esc(profile.handle)})</title>
  <style>
    @page { size: A4; margin: 13mm 15mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Arial, sans-serif;
      color: #0f172a;
      line-height: 1.44;
      font-size: 10.5pt;
      background: #ffffff;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      border-bottom: 2.5px solid #2563eb;
      padding-bottom: 10px;
      margin-bottom: 14px;
    }
    h1 { margin: 0; font-size: 20pt; letter-spacing: -0.02em; color: #0f172a; }
    .role { margin: 2px 0 0; font-size: 11.5pt; font-weight: 700; color: #2563eb; }
    .contact { text-align: right; font-size: 9.2pt; color: #334155; line-height: 1.5; }
    .contact a { color: #2563eb; text-decoration: none; font-weight: 600; }
    h2 {
      margin: 14px 0 6px;
      font-size: 10.5pt;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #1e40af;
      border-bottom: 1px solid #cbd5e1;
      padding-bottom: 3px;
    }
    p { margin: 0 0 6px; color: #334155; }
    .skills-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 6px 16px;
      margin-top: 4px;
    }
    .skill-row { font-size: 9.6pt; }
    .skill-row strong { color: #0f172a; }
    .item { margin-bottom: 9px; page-break-inside: avoid; }
    .item-head {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 8px;
    }
    .item-head strong { font-size: 10.3pt; color: #0f172a; }
    .meta { font-size: 8.8pt; color: #64748b; font-family: Consolas, monospace; }
    .stack { font-size: 8.8pt; color: #2563eb; font-weight: 600; margin: 1px 0 3px; }
    ul { margin: 3px 0 0; padding-left: 16px; }
    li { margin-bottom: 2px; font-size: 9.5pt; color: #334155; }
    .footer-note {
      margin-top: 14px;
      padding-top: 8px;
      border-top: 1px dashed #cbd5e1;
      font-size: 8.5pt;
      color: #64748b;
      display: flex;
      justify-content: space-between;
    }
  </style>
</head>
<body>
  <header class="header">
    <div>
      <h1>${esc(profile.name)}</h1>
      <div class="role">${esc(profile.role[lang])} · ${esc(profile.school)}</div>
    </div>
    <div class="contact">
      <div>${esc(profile.location)}</div>
      <div><a href="mailto:${esc(profile.email)}">${esc(profile.email)}</a></div>
      <div>github.com/starfollowme (${repoCount} Repos${esc(starBadge)})</div>
      <div>portfolio-3d-swart-beta.vercel.app</div>
    </div>
  </header>

  <section>
    <h2>${isId ? 'Ringkasan Profil' : 'Professional Summary'}</h2>
    <p>${esc(profile.about[lang])}</p>
  </section>

  <section>
    <h2>${isId ? 'Keahlian Teknis' : 'Technical Skills'}</h2>
    <div class="skills-grid">
      ${skillGroups
        .map(
          (sg) =>
            `<div class="skill-row"><strong>${esc(sg.title[lang])}:</strong> ${esc(sg.items.join(', '))}</div>`,
        )
        .join('')}
    </div>
  </section>

  <section>
    <h2>${isId ? 'Proyek Unggulan (Terpilih dari ' + repoCount + ' Repositori Publik)' : 'Selected Engineering Projects (' + repoCount + ' Public Repos)'}</h2>
    ${featuredProjects
      .slice(0, 5)
      .map(
        (p) => `
      <div class="item">
        <div class="item-head">
          <strong>${esc(p.title[lang])}</strong>
          <span class="meta">github.com/starfollowme/${esc(p.repoName)}</span>
        </div>
        <div class="stack">${esc(p.stack.join(' · '))}</div>
        <ul>
          ${p.highlights[lang].slice(0, 2).map((h) => `<li>${esc(h)}</li>`).join('')}
        </ul>
      </div>`,
      )
      .join('')}
  </section>

  <section>
    <h2>${isId ? 'Pendidikan & Pengalaman Teknis' : 'Education & Technical Journey'}</h2>
    ${timeline
      .map(
        (tm) => `
      <div class="item">
        <div class="item-head">
          <strong>${esc(tm.role[lang])} — ${esc(tm.org)}</strong>
          <span class="meta">${esc(tm.period)}</span>
        </div>
        <p style="font-size:9.5pt;margin-top:2px">${esc(tm.desc[lang])}</p>
      </div>`,
      )
      .join('')}
  </section>

  <footer class="footer-note">
    <span>${isId ? 'Status: ' + profile.status.id : 'Status: ' + profile.status.en}</span>
    <span>${isId ? 'Portofolio 3D Interaktif: portfolio-3d-swart-beta.vercel.app' : 'Interactive 3D Portfolio: portfolio-3d-swart-beta.vercel.app'}</span>
  </footer>
</body>
</html>`;

  const old = document.getElementById('cv-print-frame');
  if (old) old.remove();

  const iframe = document.createElement('iframe');
  iframe.id = 'cv-print-frame';
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow.document;
  doc.open();
  doc.write(html);
  doc.close();

  setTimeout(() => {
    try {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    } catch {
      const blob = new Blob([html], { type: 'text/html' });
      window.open(URL.createObjectURL(blob), '_blank', 'noopener');
    }
    setTimeout(() => iframe.remove(), 30000);
  }, 150);
}
