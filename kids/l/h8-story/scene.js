// h8-story: a book trolley in a library. 1 unit = the thickness of one book (3 cm), so a row of books is as long as its number.
// Blue card = x (books we have not counted yet), orange books = a number the story tells, yellow = the total and the result.
import {makeKit, C as COL} from '../../js/kit.js';
const X = COL.blue, KNOWN = COL.orange, BOOKS = [0x7fa8a0, 0x9a8fb0, 0xb9a27c, 0x86a5c0, 0xa98a80], P = 6.4, BH = 4.9;
export async function setup(S) {
	const K = makeKit(S), {THREE} = S, W = {K, S};
	Object.assign(S.sun.shadow.camera, {left: -40, right: 40, top: 40, bottom: -40, far: 120}); S.sun.shadow.camera.updateProjectionMatrix(); S.sun.position.set(-16, 34, 36);
	const start0 = K.start, front0 = K.front; K.start = () => { S.camera.near = 1; start0(); }; K.front = (b, o) => { S.camera.near = 60; return front0(b, o); };
	// The library: a wood floor, a calm wall, tall bookcases and a window far behind.
	W.room = () => { K.start(); K.box([400, 1, 400], K.mat(0xffffff, {map: S.woodTexture('#c8a06c', 10)}), [0, -0.5, 100], {shadow: false}); K.box([400, 1, 900], 0xd6b384, [0, -0.52, 740], {shadow: false}); K.box([400, 160, 1], 0xe9e4d6, [0, 80, -62], {shadow: false}); K.box([400, 3, 1], 0xb08b60, [0, 1.5, -61], {shadow: false});
		for (const x of [-92, -46, 46, 92]) { K.box([34, 64, 8], 0xa57c50, [x, 32, -57], {shadow: false}); for (let s = 0; s < 5; s++) { K.box([31, 10.6, 1], 0x7d5c3b, [x, 7.5 + s * 12.3, -52.8], {shadow: false}); let u = -14.5, i = 0; while (u < 13) { const w = 1.6 + ((i * 7 + s * 5 + Math.abs(x)) % 4) * 0.5, h = 6.5 + ((i * 5 + s * 3) % 4) * 0.9; if ((i + s * 2) % 9 !== 7) K.box([w, h, 1], [0x9fb7b3, 0xb7aec6, 0xcbb994, 0xa9bccd, 0xc2aaa2][(i * 3 + s) % 5], [x + u + w / 2, 2.2 + s * 12.3 + h / 2, -52.2], {shadow: false}); u += w + 0.15; i++; } } }
		K.box([42, 44, 1], 0xffffff, [0, 42, -61], {shadow: false}); K.box([38, 40, 1], new THREE.MeshBasicMaterial({color: 0xcfe6f5}), [0, 42, -60.6], {shadow: false}); K.box([1.4, 40, 1], 0xffffff, [0, 42, -60.2], {shadow: false}); K.box([38, 1.4, 1], 0xffffff, [0, 42, -60.2], {shadow: false}); };
	W.book = (p, c, parent, {flat = false, h = BH} = {}) => { const g = new THREE.Group(); g.position.set(...p); parent.add(g); g.skin = K.box(flat ? [7, 0.94, 5] : [0.94, h, 3.6], c, [0, flat ? 0.5 : h / 2, 0], {parent: g}); K.box(flat ? [0.5, 0.95, 5.02] : [0.95, 0.34, 3.62], 0xf4ead2, [flat ? -2.4 : 0, flat ? 0.5 : h * 0.78, 0], {parent: g, shadow: false}); return g; };
	const row = (n, y, x0, parent, {known = [], z = 0} = {}) => Array.from({length: n}, (_, i) => W.book([x0 + i + 0.5, y, z], i >= n - known ? KNOWN : BOOKS[(i * 3 + Math.round(y)) % 5], parent, {h: BH - ((i * 7 + Math.round(y)) % 4) * 0.28}));
	// A card that hides n books: exactly n units long. Says x until it is opened.
	W.card = (n, x0, y, parent, text = 'x') => { const g = new THREE.Group(); g.position.set(x0 + n / 2, y, 2.3); parent.add(g); g.n = n; g.plate = K.box([n - 0.06, BH + 0.15, 0.25], X, [0, (BH + 0.15) / 2, 0], {parent: g}); g.tag = S.label(K.ltr(text), [0, BH / 2, 0.3], {cls: 'plain big', anchor: g}); g.tag.el.style.cssText += ';color:#fff;font-size:clamp(25px,4vw,42px)'; g.open = async (t) => { g.tag.remove(); await S.anim(0.7, (k) => { g.plate.position.y = (BH + 0.15) / 2 * (1 - k); g.plate.scale.y = Math.max(0.001, 1 - k); }); g.visible = false; if (t) g.num = K.label(t, [parent.position.x + g.position.x, y + BH / 2, 2.8], 'big'); S.sfx('tok'); }; return g; };
	// Trolley: rows from the top shelf down; `known` = orange books at the end of a row.
	W.trolley = (rows, {x = 0, known = []} = {}) => { const g = K.group([x, 0, 0]), n = Math.max(...rows), w = n + 1.2, T = rows.length, steel = K.mat(0x8f9bb0, {metalness: 0.35, roughness: 0.5}); g.w = w; g.x0 = -n / 2; g.ys = rows.map((_, i) => 3.3 + (T - 1 - i) * P); g.top = g.ys[0] + BH + 0.8;
		for (const y of g.ys) K.box([w + 0.6, 0.6, 5], 0xd8b27c, [0, y - 0.3, 0], {parent: g}); for (const s of [-1, 1]) { for (const z of [-2.2, 2.2]) { K.box([0.5, g.top - 1.6, 0.5], steel, [s * (w / 2 + 0.5), 1.6 + (g.top - 1.6) / 2, z], {parent: g}); const q = K.cyl(0.8, 0.5, 0x2b3a5e, [s * (w / 2 + 0.5), 0.8, z], {parent: g}); q.rotation.x = Math.PI / 2; } K.box([0.5, 0.5, 4.9], steel, [s * (w / 2 + 0.5), g.top, 0], {parent: g}); }
		g.rows = rows.map((m, i) => row(m, g.ys[i], g.x0, g, {known: known[i] ?? 0})); g.cards = []; return g; };
	// An open wooden crate on a low bench. Books stand in it, all orange.
	W.crate = (n, x) => { const g = K.group([x, 0, 0]), w = n + 1; g.w = w; K.box([w + 1, 0.7, 7], 0xb98d5b, [0, 3.2, 0], {parent: g}); for (const s of [-1, 1]) K.box([0.8, 2.9, 6], 0x9a7247, [s * (w / 2 - 0.8), 1.45, 0], {parent: g}); const b = g.box = new THREE.Group(); g.add(b); K.box([w, 0.3, 5], 0xd8b27c, [0, 3.75, 0], {parent: b}); K.box([w, 1.7, 0.3], 0xd8b27c, [0, 4.6, 2.4], {parent: b}); K.box([w, 3, 0.3], 0xc79a63, [0, 5.2, -2.4], {parent: b}); for (const s of [-1, 1]) K.box([0.3, 2.4, 5], 0xc79a63, [s * (w / 2), 4.9, 0], {parent: b}); b.books = row(n, 3.9, -n / 2, b, {known: n}); return g; };
	W.scene = (rows, crate, {hide = true} = {}) => { W.room(); const gap = 3, tw = Math.max(...rows) + 2.4, cw = crate ? crate + 2 : 0, all = tw + (crate ? gap + cw : 0); W.t = W.trolley(rows, {x: -all / 2 + tw / 2}); W.c = crate ? W.crate(crate, all / 2 - cw / 2) : null; W.t.cards = hide ? rows.map((n, i) => W.card(n, W.t.x0, W.t.ys[i], W.t)) : []; W.all = all; return W.t; };
	W.cam = ({dir = [0.1, 0.13, 1], up = 4.2, ...o} = {}) => K.fit([[-W.all / 2, 0, -2.5], [W.all / 2, W.t.top + up, 2.5]], {dir, ...o});
	return W;
}
const M = (W, t) => W.K.ltr(t);
export function cover(S, W) { W.scene([11, 11, 11], 15, {hide: false}); W.t.cards = [1, 2].map((i) => W.card(11, W.t.x0, W.t.ys[i], W.t)); W.cam({dir: [-0.35, 0.22, 1], up: 1}); }
async function toEquation(S, W) {
	const {K} = W; W.scene([11, 11, 11], 15); const {t, c} = W; W.cam(); t.cards.forEach((k) => k.tag.hide()); const y = t.top + 2.4, l = K.label('48 ספרים', [0, y, 0], 'y big'), k = K.label('15', [c.position.x, 10.4, 2.6], 'big'); await S.wait(6.2);
	for (const a of t.cards) { a.tag.hide(false); S.sfx('tok'); await S.wait(0.45); } await S.wait(5.6); l.set(M(W, '3x + 15 = 48')); S.sfx('tok'); await S.wait(4.2);
	// The crate leaves; what stays is three equal shelves.
	k.remove(); await S.anim(1.2, (u) => { c.box.position.y = 26 * u; c.box.position.x = 10 * u; }); c.box.visible = false; l.set(M(W, '3x = 33')); S.sfx('tok'); await S.wait(1.9); l.set(M(W, 'x = 11')); for (const a of t.cards) await a.open('11'); await S.wait(1.2); c.box.visible = true; await S.anim(0.9, (u) => { c.box.position.y = 26 * (1 - u); c.box.position.x = 10 * (1 - u); }); K.label('15', [c.position.x, 10.4, 2.6], 'big'); l.set(M(W, '3·11 + 15 = 48')); S.sfx('good');
}
// Two shelves, seen straight on: the lower one is the same x and then the extra books.
const two = (W, a, more) => { const {K} = W; W.room(); const n = a + more; W.all = n + 3; W.t = W.trolley([a, n], {known: [0, more]}); W.t.cards = W.t.ys.map((y) => W.card(a, W.t.x0, y, W.t)); K.front([[-W.all / 2 - 0.4, 0, 0], [W.all / 2 + 0.4, W.t.top + 3.6, 0]], {pad: 0.92}); W.t.more = K.label(`${more}`, [W.t.x0 + a + more / 2, W.t.ys[1] + BH / 2, 2.8], 'big'); W.t.more.el.style.background = '#ffe3c6'; W.sum = K.label(`${a + n} ספרים`, [0, W.t.top + 2, 0], 'y big'); return W.t; };
async function asked(S, W) {
	const t = two(W, 17, 6); t.cards.forEach((k) => k.tag.hide()); await S.wait(6.2); t.cards[0].tag.hide(false); S.sfx('tok'); await S.wait(3.6); t.cards[1].tag.hide(false); S.sfx('tok'); await S.wait(2.2); W.sum.set(M(W, 'x + x + 6 = 40')); await S.wait(1.6); W.sum.set(M(W, 'x = 17')); await t.cards[0].open('17'); await S.wait(3); await t.cards[1].open('17'); W.sum.set(M(W, '17 + 6 = 23')); S.sfx('good'); W.K.dim([t.x0, 1.9, 3], [t.x0 + 23, 1.9, 3], '23', {cls: 'y big', r: 0.12, tick: 0.5});
}
export const teach = [toEquation, asked];
export function notes(S, W) { W.scene([11, 11, 11], 15); W.cam(); W.K.label('48 ספרים', [0, W.t.top + 2.2, 0], 'y big'); W.K.label('15', [W.c.position.x, 10.4, 2.6], 'big'); }
// Three days = three piles of books, one book = one unit high.
const piles = (W) => { const {K, S} = W; W.room(); const H = [14, 28, 8]; K.box([40, 0.8, 9], 0xb98d5b, [0, 2.6, 0]); for (const s of [-1, 1]) K.box([1.2, 2.3, 8], 0x9a7247, [s * 17, 1.1, 0]); W.piles = H.map((h, i) => { const g = K.group([12 - i * 12, 3, 0]); g.books = Array.from({length: h}, (_, j) => W.book([0, j, 0], i === 2 ? KNOWN : BOOKS[(j * 3 + i) % 5], g, {flat: true})); g.wraps = i === 2 ? [] : Array.from({length: i + 1}, (_, k) => { const w = K.box([7.3, 13.9, 5.4], X, [0, 14 * k + 7, 0], {parent: g}); w.tag = S.label(K.ltr('x'), [0, 14 * k + 7, 3], {cls: 'plain big', anchor: g}); w.tag.el.style.cssText += ';color:#fff;font-size:clamp(25px,4vw,42px)'; return w; }); K.label(['יום א׳', 'יום ב׳', 'יום ג׳'][i], [12 - i * 12, 1.4, 4.8]); return g; }); K.label('8', [-12, 12.6, 3], 'big'); K.front([[-17.5, 0, 0], [17.5, 33.5, 0]]); };
export function example(S, W) { piles(W); W.see = 'piles'; }
export function view(S, W, ui, it, key) { W.open = false; if (key === 'example') { example(S, W); return true; } W.see = it.see; if (it.see === 'four') { W.scene([13, 13, 13, 13], 8); W.cam(); W.K.label('8', [W.c.position.x, 10.4, 2.6], 'big'); W.sum = W.K.label('60 ספרים', [0, W.t.top + 2.2, 0], 'y big'); return true; } if (it.see === 'two') { two(W, 13, 8); return true; } return false; }
// Before the answer: the blue cards blink, one after another, to say "all of these are x".
const blink = async (S, W, it) => { if (it.flat || W.open) return; const L = W.see === 'piles' ? W.piles.flatMap((p) => p.wraps) : W.t.cards.map((c) => c.plate); for (const m of L) { m.material.color.set(COL.yellow); await S.wait(0.35); m.material.color.set(X); } };
export function hint(S, W, ui, it) { return blink(S, W, it); } export function wrong(S, W, ui, it) { return blink(S, W, it); }
export async function after(S, W, ui, it) {
	if (it.flat || W.open) return; W.open = true; const {K} = W;
	if (W.see === 'piles') { W.piles.forEach((p, i) => { p.wraps.forEach((w) => { w.tag.remove(); w.visible = false; }); if (i < 2) K.label(`${[14, 28][i]}`, [p.position.x, 3 + [14, 28][i] + 1.9, 3], i ? 'y big' : 'big'); }); return; }
	if (W.see === 'four') { W.sum.set(M(W, '4x + 8 = 60')); return; } await Promise.all(W.t.cards.map((c) => c.open('13'))); W.sum.set(M(W, '13 + 21 = 34'));
}
export function end(S, W) { cover(S, W); }
export function probe(S, W) {
	const {K} = W, r = [], at = (b, ax) => { b.forEach((x) => x.updateWorldMatrix(true, true)); const q = b.map((x) => x.getWorldPosition(new S.THREE.Vector3())[ax]); return +(Math.max(...q) - Math.min(...q) + 1).toFixed(4); }, len = (b) => at(b, 'x'), tall = (b) => at(b, 'y');
	W.scene([11, 11, 11], 15); r.push(['lesson: all books', W.t.rows.flat().length + W.c.box.books.length, 48], ['shelf length', len(W.t.rows[0]), 11], ['crate length', len(W.c.box.books), 15], ['card covers 11', +K.size(W.t.cards[0].plate)[0].toFixed(2), 10.94]);
	two(W, 17, 6); r.push(['teach 2: books', W.t.rows.flat().length, 40], ['upper', len(W.t.rows[0]), 17], ['lower', len(W.t.rows[1]), 23], ['orange extras', W.t.rows[1].filter((b) => b.skin.material.color.getHex() === KNOWN).length, 6], ['cards equal', K.size(W.t.cards[0].plate)[0] - K.size(W.t.cards[1].plate)[0], 0]);
	piles(W); r.push(['day 1', tall(W.piles[0].books), 14], ['day 2', tall(W.piles[1].books), 28], ['day 3', tall(W.piles[2].books), 8], ['three days', W.piles.reduce((a, p) => a + p.books.length, 0), 50]);
	view(S, W, null, {see: 'four'}); r.push(['four shelves and a crate', W.t.rows.flat().length + W.c.box.books.length, 60], ['4 equal shelves', new Set(W.t.rows.map(len)).size, 1]); view(S, W, null, {see: 'two'}); r.push(['two shelves', W.t.rows.flat().length, 34], ['two: lower', len(W.t.rows[1]), 21]); return r;
}
