// Shared SVG figures for the cards (tablet card + phone). Pure strings, no DOM.

// A box of cubes, drawn in isometric view (for the phone cards): top, front and right faces with the
// cube grid. l = cubes along the length, w = along the width, h = layers.
export function isoBox(l, w, h, {s = 18, fill = ['#F2E6C8', '#E2D2A8', '#CDBA8A'], line = '#8A7A5C'} = {}) {
	const c = Math.cos(Math.PI / 6), sn = 0.5;
	const P = (x, y, z) => [(x - z) * c * s, (x + z) * sn * s - y * s];
	const pts = [];
	const poly = (arr, f) => { arr.forEach((p) => pts.push(p)); return `<path d="M${arr.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}Z" fill="${f}" stroke="${line}" stroke-width="1.6" stroke-linejoin="round"/>`; };
	const seg = (a, b) => `M${a.map((v) => v.toFixed(1)).join(' ')}L${b.map((v) => v.toFixed(1)).join(' ')}`;
	let d = '';
	// faces
	const top = poly([P(0, h, 0), P(l, h, 0), P(l, h, w), P(0, h, w)], fill[0]);
	const front = poly([P(0, 0, w), P(l, 0, w), P(l, h, w), P(0, h, w)], fill[1]);
	const right = poly([P(l, 0, 0), P(l, 0, w), P(l, h, w), P(l, h, 0)], fill[2]);
	for (let i = 1; i < l; i++) d += seg(P(i, h, 0), P(i, h, w)) + seg(P(i, 0, w), P(i, h, w));
	for (let k = 1; k < w; k++) d += seg(P(0, h, k), P(l, h, k)) + seg(P(l, 0, k), P(l, h, k));
	for (let j = 1; j < h; j++) d += seg(P(0, j, w), P(l, j, w)) + seg(P(l, j, 0), P(l, j, w));
	const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
	const x0 = Math.min(...xs) - 4, y0 = Math.min(...ys) - 4, W = Math.max(...xs) - x0 + 4, H = Math.max(...ys) - y0 + 4;
	return `<svg viewBox="${x0.toFixed(0)} ${y0.toFixed(0)} ${W.toFixed(0)} ${H.toFixed(0)}" role="img" aria-label="תיבה ${l} על ${w} על ${h}">${top}${front}${right}<path d="${d}" fill="none" stroke="${line}" stroke-width="1.1"/></svg>`;
}
// A flat grid of squares (rows × columns), for the review question.
export function grid(cols, rows, {s = 22} = {}) {
	let d = '';
	for (let i = 0; i <= cols; i++) d += `M${i * s} 0V${rows * s}`;
	for (let j = 0; j <= rows; j++) d += `M0 ${j * s}H${cols * s}`;
	return `<svg viewBox="-3 -3 ${cols * s + 6} ${rows * s + 6}" role="img" aria-label="מלבן ${cols} על ${rows}"><rect width="${cols * s}" height="${rows * s}" fill="#F2E6C8"/><path d="${d}" stroke="#8A7A5C" stroke-width="1.4" fill="none"/></svg>`;
}
export const two = (a, b, la, lb) => `<svg viewBox="0 0 320 170" role="img"><g transform="translate(6 8) scale(.92)">${a.replace('<svg', '<svg width="150" height="140"')}</g><g transform="translate(166 8) scale(.92)">${b.replace('<svg', '<svg width="150" height="140"')}</g><text x="80" y="165" text-anchor="middle" font-size="16" font-weight="800" fill="#141a3a">${la}</text><text x="240" y="165" text-anchor="middle" font-size="16" font-weight="800" fill="#141a3a">${lb}</text></svg>`;


// A fraction for text that is escaped (cards, buttons, phones): ⅚ where Unicode has it, else ⁴⁄₇.
// Digits and the fraction slash are number characters, so the fraction never flips inside Hebrew.
const VULGAR = {'1/2': '½', '1/3': '⅓', '2/3': '⅔', '1/4': '¼', '3/4': '¾', '1/5': '⅕', '2/5': '⅖', '3/5': '⅗', '4/5': '⅘', '1/6': '⅙', '5/6': '⅚', '1/7': '⅐', '1/8': '⅛', '3/8': '⅜', '5/8': '⅝', '7/8': '⅞', '1/9': '⅑', '1/10': '⅒'};
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹', SUB = '₀₁₂₃₄₅₆₇₈₉';
export const frac = (n, d) => VULGAR[`${n}/${d}`] ?? `${[...String(n)].map((c) => SUP[c]).join('')}⁄${[...String(d)].map((c) => SUB[c]).join('')}`;
// A stacked fraction for HTML that is not escaped (3D labels).
export const fracHtml = (n, d) => `<span class="fr"><b>${n}</b><b>${d}</b></span>`;
