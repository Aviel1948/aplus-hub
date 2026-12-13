// Stamps the A⁺-Hub print logo and "כל הזכויות שמורות" on every page of a teacher PDF, then renders the
// page images the plan viewer shows. Usage (from the repo root):  node tools/brand-pdf.cjs <dir>/<name>.pdf [--top]
// The unbranded original is kept as <name>.src.pdf (not served), so running it again never stamps twice.
// --top also puts the logo at the top-left corner (lesson plans have room there; boards don't).
// Needs: playwright (chromium), python3 with pypdf, pdftoppm. Prints nothing secret.
const fs = require('fs'), path = require('path'), {execFileSync} = require('child_process');
const {chromium} = require('playwright');
const [file, ...flags] = process.argv.slice(2); const top = flags.includes('--top');
if (!file || !file.endsWith('.pdf') || file.endsWith('.src.pdf')) { console.error('usage: node tools/brand-pdf.cjs <dir>/<name>.pdf [--top]'); process.exit(1); }
const src = file.replace(/\.pdf$/, '.src.pdf');
if (!fs.existsSync(src)) fs.copyFileSync(file, src);
const logo = 'data:image/svg+xml;base64,' + fs.readFileSync(path.join(__dirname, '..', 'brand', 'logo-print.svg')).toString('base64');
const year = new Date().getFullYear();
const html = `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><style>
@page { size: A4; margin: 0; } html, body { margin: 0; background: transparent; }
.pg { position: relative; width: 210mm; height: 297mm; }
.top { position: absolute; top: 7mm; left: 12mm; height: 11mm; }
.foot { position: absolute; bottom: 4mm; left: 0; right: 0; text-align: center; font: 500 7.5pt/1 Heebo, Arial, sans-serif; color: #333; direction: rtl; }
.flogo { position: absolute; bottom: 3mm; left: 12mm; height: 6.5mm; }
</style></head><body><div class="pg">${top ? `<img class="top" src="${logo}">` : ''}
<div class="foot">© ${year} A⁺-Hub – המרכז למתמטיקה ופיזיקה · כל הזכויות שמורות</div><img class="flogo" src="${logo}"></div></body></html>`;
(async () => {
	const b = await chromium.launch(); const p = await b.newPage(); await p.setContent(html, {waitUntil: 'networkidle'});
	const overlay = path.join(require('os').tmpdir(), `brand-${process.pid}.pdf`);
	await p.pdf({path: overlay, width: '210mm', height: '297mm', printBackground: false}); await b.close();
	execFileSync('python3', ['-I', '-c', `
import sys
from pypdf import PdfReader, PdfWriter, Transformation
src, ov, out = sys.argv[1:4]
o = PdfReader(ov).pages[0]; ow, oh = float(o.mediabox.width), float(o.mediabox.height)
w = PdfWriter()
for pg in PdfReader(src).pages:
    pw, ph = float(pg.mediabox.width), float(pg.mediabox.height)
    pg.merge_transformed_page(o, Transformation().scale(pw / ow, ph / oh))
    w.add_page(pg)
w.write(out)
print(len(w.pages))`, src, overlay, file], {stdio: ['ignore', 'inherit', 'inherit']});
	fs.unlinkSync(overlay);
	const base = file.replace(/\.pdf$/, '');
	for (const f of fs.readdirSync(path.dirname(file))) if (f.startsWith(path.basename(base) + '-p-') && f.endsWith('.jpg')) fs.unlinkSync(path.join(path.dirname(file), f));
	execFileSync('pdftoppm', ['-r', '140', '-jpeg', '-jpegopt', 'quality=82', file, base + '-p']);
	console.log('branded', file);
})().catch((e) => { console.error(e.message); process.exit(1); });
