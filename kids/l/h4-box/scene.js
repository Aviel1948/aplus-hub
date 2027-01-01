// h4-box: wooden cubes in a packing room. 1 unit = 1 cm. Cube (i, j, k): i along the length, j = w−1 is the front row, k = layer.
import {makeKit, C as COL} from '../../js/kit.js';
const LAY = [0xf08a3c, 0xffc64a, 0xf7e2b0, 0xf08a3c, 0xffc64a, 0xf7e2b0], BLUE = [0x3f8be0, 0x79b4f2, 0xbcd9f8, 0x3f8be0];
export async function setup(S) {
	const K = makeKit(S), {THREE} = S, W = {K};
	W.stack = ([l, w, h], {at = [0, 0, 0], colors = LAY, only = null} = {}) => {
		const g = K.group(at); g.cubes = []; g.dims = [l, w, h];
		for (let k = 0; k < h; k++) for (let j = 0; j < w; j++) for (let i = 0; i < l; i++) { if (only && !only(i, j, k)) continue; const c = K.mesh(K.roundGeo(0.97, 0.97, 0.97, 0.07), K.mat(colors[k % colors.length], {transparent: true}), [i - l / 2 + 0.5, k + 0.5, j - w / 2 + 0.5], {parent: g}); c.ijk = [i, j, k]; c.seen = i === l - 1 || j === w - 1 || k === h - 1; g.cubes.push(c); }
		return g;
	};
	W.room = () => { K.start(); K.box([90, 0.6, 46], K.mat(0xffffff, {map: S.woodTexture('#d9b98b', 4)}), [0, -0.3, -6]); K.box([260, 60, 0.5], 0xdfeaf2, [0, 15, -24], {shadow: false});
		// A shelf of cartons far behind, for the feel of a packing room.
		for (const y of [0, 5.4, 10.8]) { K.box([44, 0.35, 5], COL.wood, [-12, y + 0.2, -20]); [[-30, 4, 3.4], [-24.5, 5, 4.2], [-18, 3.4, 2.8], [-12, 5.4, 3.8], [-5, 4, 4.4], [2, 4.6, 3]].forEach(([x, w, h], i) => K.box([w, h, 3.4], [0xc79a63, 0xd6ae7c, 0xb98a55][(i + y) % 3 | 0], [x + y / 4, y + 0.4 + h / 2, -20])); } };
	// Open carton walls, see-through at the front and right.
	W.carton = ([l, w, h]) => { const g = K.group(), m = K.mat(COL.card, {side: THREE.DoubleSide}), t = 0.08; K.box([l + 0.3, h, t], m, [0, h / 2, -w / 2 - 0.12], {parent: g}); K.box([t, h, w + 0.3], m, [-l / 2 - 0.12, h / 2, 0], {parent: g}); K.box([l + 0.3, h, t], K.glass(COL.card, 0.16), [0, h / 2, w / 2 + 0.12], {parent: g, shadow: false}); K.box([t, h, w + 0.3], K.glass(COL.card, 0.16), [l / 2 + 0.12, h / 2, 0], {parent: g, shadow: false}); return g; };
	W.dims = ([l, w, h], {at = [0, 0, 0], names = ['אורך', 'רוחב', 'גובה']} = {}) => { const [x, y, z] = at, a = l / 2, b = w / 2; K.dim([x - a, y + 0.03, z + b + 0.45], [x + a, y + 0.03, z + b + 0.45], `${names[0]} ${l}`, {side: [0, 0, 1], off: [0, 0, 0.55]}); K.dim([x + a + 0.45, y + 0.03, z + b], [x + a + 0.45, y + 0.03, z - b], `${names[1]} ${w}`, {side: [1, 0, 0], off: [0.75, 0, 0]}); K.dim([x - a - 0.4, y, z + b + 0.1], [x - a - 0.4, y + h, z + b + 0.1], `${names[2]} ${h}`, {side: [1, 0, 0], off: [-0.85, 0, 0]}); };
	W.cam = ([l, w, h], o = {}) => K.fit([[-l / 2 - (o.side ?? 1.1), 0, -w / 2], [l / 2 + (o.side ?? 1.1), h + (o.top ?? 0.2), w / 2 + 0.6]], {dir: [0.62, 0.6, 1], ...o});
	return W;
}
const fadeIn = (S, c, from = 2) => { const y = c.position.y; return S.anim(0.28, (t) => { c.position.y = y + from * (1 - t); }, {easing: (t) => t * t}).then(() => S.sfx('tok')); };
export function cover(S, W) { W.room(); W.stack([5, 4, 3]); W.carton([5, 4, 3]); W.cam([5, 4, 3], {side: 0.3}); }
export async function hook(S, W) {
	W.room(); const d = [5, 4, 3]; W.stack(d); W.carton(d); W.cam(d, {top: 2});
	const g = W.K.group([0, 3.05, -2.1]); W.K.box([5.3, 0.08, 4.3], COL.card, [0, 0, 2.15], {parent: g}); g.rotation.x = -1.9;
	await S.wait(1.5); await S.anim(1, (t) => { g.rotation.x = -1.9 * (1 - t); }); await S.wait(1); await S.anim(0.8, (t) => { g.rotation.x = -1.9 * t; }); W.K.drop(g); await W.cam(d, {sec: 1}); W.dims(d);
}
async function one(S, W) { const {K} = W; W.room(); W.stack([1, 1, 1]); K.fit([[-1, 0, -0.5], [1.1, 1.45, 0.9]], {dir: [0.6, 0.55, 1]}); await S.wait(1.6); K.dim([-0.5, 0.02, 0.72], [0.5, 0.02, 0.72], '1 ס״מ', {r: 0.014, tick: 0.07, side: [0, 0, 1], off: [0, 0, 0.24]}); await S.wait(0.5); K.dim([0.72, 0.02, 0.5], [0.72, 0.02, -0.5], '1 ס״מ', {r: 0.014, tick: 0.07, side: [1, 0, 0], off: [0.36, 0, 0]}); await S.wait(0.5); K.dim([-0.68, 0, 0.5], [-0.68, 1, 0.5], '1 ס״מ', {r: 0.014, tick: 0.07, side: [1, 0, 0], off: [-0.34, 0, 0]}); await S.wait(1.4); K.label('נפח: 1 סמ״ק', [0, 1.35, 0], 'y big'); }
async function rows(S, W) {
	const d = [3, 2, 2]; W.room(); W.cam(d, {top: 0.9, side: 0.2}); const g = W.stack(d); g.cubes.forEach((c) => { c.visible = false; }); const at = (j, k) => g.cubes.filter((c) => c.ijk[1] === j && c.ijk[2] === k); let l;
	const put = async (L) => { for (const c of L) { c.visible = true; await fadeIn(S, c); } };
	await S.wait(0.8); await put(at(1, 0)); l = W.K.label('שורה: 3', [0, 1.5, 1], 'y'); await S.wait(1.3); await put(at(0, 0)); l.remove(); l = W.K.label('שכבה: 6', [0, 1.7, 0], 'y'); await S.wait(2.2); l.remove(); const top = [...at(1, 1), ...at(0, 1)]; top.forEach((c) => { c.visible = true; }); const y = 1.5; await S.anim(0.9, (t) => top.forEach((c) => { c.position.y = y + 2.5 * (1 - t); })); S.sfx('tok'); W.K.label('2 שכבות: 12', [0, 2.7, 0], 'y big');
}
async function hidden(S, W) { const d = [3, 2, 2]; W.room(); W.cam(d, {top: 0.9, side: 0.2}); const g = W.stack(d); await S.wait(1); const l = W.K.label('רואים 10', [0, 2.7, 0], 'y big'); await S.wait(1.6); const see = g.cubes.filter((c) => c.seen), no = g.cubes.filter((c) => !c.seen); no.forEach((c) => c.material.color.set(0x2f7fe0)); await S.anim(0.9, (t) => see.forEach((c) => { c.material.opacity = 1 - 0.84 * t; c.material.depthWrite = t < 0.1; c.castShadow = false; })); l.set('מתחבאות 2'); await S.wait(2.6); await S.anim(0.7, (t) => see.forEach((c) => { c.material.opacity = 0.16 + 0.84 * t; c.material.depthWrite = t > 0.5; })); l.set('6 בשכבה × 2 שכבות = 12'); }
export const teach = [one, rows, hidden];
export function notes(S, W) { const d = [5, 3, 3]; W.room(); W.stack(d); W.cam(d); W.dims(d); }
export async function lab(S, W, ui) {
	const {K, C} = W, d = [5, 4, 3], [l, w, h] = d; W.room(); W.carton(d); const g = W.stack(d); W.cam(d, {top: 4.2}); let J = 1, H = 1, gap = 0; W.g = g;
	const draw = () => { g.cubes.forEach((c) => { const [, j, k] = c.ijk; c.visible = j >= w - J && k < H; c.position.y = k + 0.5 + k * gap; }); ui.read([['בשורה', '5'], ['שורות', `${J}`], ['בשכבה', `${5 * J}`], ['שכבות', `${H}`], ['קוביות בסך הכול', `${5 * J * H}`, J === w && H === h]]); };
	draw(); const arrow = (a, b) => K.add(K.arrow(a, b, 0x17223f, 0.07));
	let ar = arrow([0, 1.35, 1.6], [0, 1.35, -1.6]); ui.instr(C.lab.row.t, C.lab.row); const tok = (n, o) => { if (n !== o) S.sfx('tok'); return n; }; const clampR = (v, a, b) => Math.max(a, Math.min(b, Math.round(v)));
	let stop = ui.drag(() => g.cubes.filter((c) => c.visible), {normal: [0, 1, 0], at: [0, 1, 0], on: (p) => { J = tok(clampR(w / 2 - p.z + 0.5, 1, w), J); draw(); }}); await ui.until(() => J === w, () => { J = w; draw(); }); stop(); J = w; draw(); K.drop(ar); S.sfx('good'); await S.wait(0.7);
	ar = arrow([3.3, 0.5, 2], [3.3, 3.2, 2]); ui.instr(C.lab.up.t, C.lab.up); stop = ui.drag(() => g.cubes.filter((c) => c.visible), {normal: [0, 0, 1], at: [0, 0, 2], on: (p) => { H = tok(clampR(p.y + 0.3, 1, h), H); draw(); }}); await ui.until(() => H === h, () => { H = h; draw(); }); stop(); H = h; draw(); K.drop(ar); S.sfx('good'); await S.wait(0.9);
	ar = arrow([3.3, 2.5, 2], [3.3, 5.4, 2]); ui.instr(C.lab.open.t, C.lab.open); let y0 = 0, g0 = 0; stop = ui.drag(() => g.cubes, {normal: [0, 0, 1], at: [0, 0, 2], start: (o, p) => { y0 = p.y; g0 = gap; }, on: (p) => { gap = Math.max(0, Math.min(1.5, g0 + (p.y - y0) / 2)); draw(); }}); await ui.until(() => gap > 1.2, () => { gap = 1.5; draw(); }); stop(); K.drop(ar); const g1 = gap; await S.anim(0.5, (t) => { gap = g1 + (1.5 - g1) * t; draw(); });
	const no = g.cubes.filter((c) => !c.seen); no.forEach((c) => c.material.color.set(0x2f7fe0)); S.sfx('good'); K.label('כחולות: לא רואים מבחוץ', [0, 7.1, 0], 'y'); W.hidden = no.length; await ui.button('מה גילינו?');
}
export function example(S, W) { const d = [6, 2, 4]; W.room(); W.stack(d); W.cam(d); W.dims(d); }
export function view(S, W, ui, it) {
	const {K} = W; W.room(); if (it.see === 'two') { const a = W.stack([4, 4, 2], {at: [-3.4, 0, 0]}), b = W.stack([3, 3, 4], {at: [2.6, 0, 0], colors: BLUE}); W.sets = [a, b]; K.fit([[-5.6, 0, -2], [4.3, 4.6, 2.3]], {dir: [0.45, 0.55, 1]}); return true; }
	const d = it.see === 'outside' ? [4, 3, 3] : it.see === 'inner' ? [4, 4, 4] : it.dims ?? [6, 2, 4]; W.g = W.stack(d); W.cam(d); if (it.see !== 'inner') W.dims(d); return true;
}
const reveal = (S, g, test) => { g.cubes.forEach((c) => { if (test(c)) c.material.color.set(0x2f7fe0); }); return S.anim(0.8, (t) => g.cubes.forEach((c) => { if (!test(c)) { c.material.opacity = 1 - 0.85 * t; c.material.depthWrite = false; c.castShadow = false; } })); };
const inside = (c, [l, w, h]) => c.ijk[0] > 0 && c.ijk[1] > 0 && c.ijk[2] > 0 && c.ijk[0] < l - 1 && c.ijk[1] < w - 1 && c.ijk[2] < h - 1;
// Layers come apart: what the answer counts.
const lift = (S, g, gap = 0.7) => S.anim(0.8, (t) => g.cubes.forEach((c) => { c.position.y = c.ijk[2] * (1 + gap * t) + 0.5; }));
export function wrong(S, W, ui, it) { if (it.see === 'two') W.sets.forEach((g) => lift(S, g, 0.35)); else if (it.see === 'p1' || it.q.s?.includes('שתים עשרה קוביות')) lift(S, W.g, 0.5); else if (it.see === 'outside') reveal(S, W.g, (c) => !c.seen); else if (it.see === 'inner') reveal(S, W.g, (c) => inside(c, [4, 4, 4])); }
export function after(S, W, ui, it) { if (it.see === 'outside') reveal(S, W.g, (c) => !c.seen); if (it.see === 'inner') reveal(S, W.g, (c) => inside(c, [4, 4, 4])); if (it.see === 'two') W.sets.forEach((g) => lift(S, g, 0.35)); }
export function end(S, W) { cover(S, W); W.cam([5, 4, 3]); }
// What the world really holds, measured from the meshes.
export function probe(S, W) { const r = [], cnt = (d, f = () => true) => { W.room(); return W.stack(d).cubes.filter(f).length; }; r.push(['lab cubes', cnt([5, 4, 3]), 60], ['lab seen', cnt([5, 4, 3], (c) => c.seen), 36], ['teach hidden', cnt([3, 2, 2], (c) => !c.seen), 2], ['outside seen', cnt([4, 3, 3], (c) => c.seen), 24], ['inner', cnt([4, 4, 4], (c) => inside(c, [4, 4, 4])), 8]); W.room(); const s = W.K.size(W.stack([5, 4, 3])); r.push(['length', +s[0].toFixed(1), 5], ['height', +s[1].toFixed(1), 3], ['width', +s[2].toFixed(1), 4]); return r; }
