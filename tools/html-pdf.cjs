// Prints teacher documents (HTML → A4 PDF) with Chromium. Usage: node tools/html-pdf.cjs <file.html> [...]
// A board that is taller than its box is shrunk (CSS zoom, never below 60%) so nothing is cut off; the
// zoom used is printed, and anything that still overflows is reported.
const {chromium} = require('playwright'); const path = require('path');
(async () => { const b = await chromium.launch(); const p = await b.newPage();
  for (const f of process.argv.slice(2)) {
    await p.goto('file://' + path.resolve(f), {waitUntil: 'networkidle'});
    const fit = await p.evaluate(() => [...document.querySelectorAll('.board')].map((bd) => {
      const inner = bd.querySelector('.fit'); if (!inner) return 1;
      let z = 1; while (bd.scrollHeight > bd.clientHeight + 2 && z > 0.6) { z -= 0.03; inner.style.zoom = z; }
      return Math.round(z * 100) / 100; }));
    const over = await p.evaluate(() => [...document.querySelectorAll('.board, .page')].map((e, i) => e.scrollHeight > e.clientHeight + 2 && getComputedStyle(e).overflow === 'hidden' ? i : -1).filter((i) => i >= 0));
    await p.pdf({path: f.replace(/\.html$/, '.pdf'), preferCSSPageSize: true, printBackground: true});
    console.log(path.basename(f), 'zoom:', JSON.stringify(fit), 'overflowing:', JSON.stringify(over)); }
  await b.close(); })();
