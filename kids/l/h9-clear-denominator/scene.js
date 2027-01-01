// h9-clear-denominator: a timber yard. Every beam is as long as its term, so "equal" means equal length. Green and blue = parts of x, plain wood = numbers.
// Terms: [3] = x divided by 3, 4 = the number 4. All rows are taken m times; then the parts of x are joined, d parts make one whole x.
import {makeKit, C as COL} from '../../js/kit.js';
const TINT = {a: 0x58b07c, b: 0x5b94e0, n: 0xd9a968}, LESSON = {x: 12, m: 6, L: [[2], [3]], R: [10]}, FOUR = {x: 8, m: 4, L: [[4], 3], R: [5]};
export async function setup(S) {
	const K = makeKit(S), W = {K, tok: 0}; Object.assign(S.sun.shadow.camera, {left: -60, right: 60, top: 60, bottom: -60, far: 200}); S.sun.position.set(14, 60, 46); S.sun.shadow.camera.updateProjectionMatrix(); S.sun.shadow.normalBias = 0.1;
	W.live = () => { const t = W.tok; return () => W.tok === t; };
	W.room = (s = 1) => { K.start(); W.tok++; W.q = null; W.done = W.many = false; K.sky('#a9cdea', '#f6efe2'); K.ground(0xd8c8a6, 1600); const g = K.group(), o = {parent: g};
		K.box([70, 15, 1], 0xd3dade, [0, 7.5, -24], {...o, shadow: false}).receiveShadow = false; for (let i = 0; i < 14; i++) K.box([0.25, 15, 0.3], 0xaebcc4, [-34 + i * 5.2, 7.5, -23.4], {...o, shadow: false}).receiveShadow = false; K.box([74, 1, 6], 0xa85f43, [0, 15.4, -22], o); for (const x of [-24, 24]) K.box([11, 10, 0.4], 0x6f5138, [x, 5, -23.2], o);
		for (const x of [-30, 30]) for (let r = 0; r < 4; r++) for (let i = 0; i < 4 - r; i++) { const c = K.cyl(0.95, 8, 0x7d5a3c, [x + (i - (3 - r) / 2) * 1.95, 0.95 + r * 1.68, -16], o); c.rotation.x = Math.PI / 2; K.cyl(0.8, 0.1, 0xd9b98c, [x + (i - (3 - r) / 2) * 1.95, 0.95 + r * 1.68, -11.98], o).rotation.x = Math.PI / 2; }
		for (const x of [-42, 42]) { K.cyl(0.5, 8, 0x8a6242, [x, 4, -26], o); K.ball(4.5, K.mat(0x6fae6a, {flatShading: true}), [x, 10, -26], o); } g.scale.setScalar(s); };
	// Lay one row. Left side ends at −gap, right side starts at +gap.
	W.lay = (e) => { const len = (t) => Array.isArray(t) ? e.x / t[0] : t, sum = (T) => T.reduce((a, t) => a + len(t), 0), wide = Math.max(e.x, sum(e.L)), s = (2 * wide + 6) / 28; W.room(s); const q = W.q = {...e, len, sum, s, h: 1.7 * s, gap: 1.5 * s, wide, pieces: [], tags: []}; let c = 0; const col = (t) => Array.isArray(t) ? [TINT.a, TINT.b][c++ % 2] : TINT.n;
		q.sides = [e.L, e.R].map((T, i) => { let x = i ? q.gap : -q.gap - sum(T); return T.map((t) => { const u = {t, side: i, x, len: len(t), color: col(t)}; x += u.len; return u; }); }); q.cols = q.sides.flat(); q.pitch = q.h * 1.1; q.cols.forEach((u) => W.piece(u, 0)); q.eq = K.label('=', [0, q.h * 0.5, q.h], 'big plain'); W.tagsOne(); return q; };
	W.piece = (u, row) => { const q = W.q, g = K.group(); K.box([u.len - 0.1 * q.s, q.h * 0.94, q.h], u.color, [0, 0, 0], {parent: g}); g.position.set(u.x + u.len / 2, row * q.pitch + q.h / 2, 0); const p = {u, row, g}; q.pieces.push(p); return p; };
	W.clearTags = () => { W.q.tags.forEach((l) => l.remove()); W.q.tags = []; }; W.tag = (html, x, y, cls) => { const l = K.label(html, [x, y, W.q.h], cls); W.q.tags.push(l); return l; };
	W.name = (t) => Array.isArray(t) ? K.fr('x', t[0]) : `${t}`;
	W.tagsOne = (row = 1) => { const q = W.q; W.clearTags(); q.cols.forEach((u) => W.tag(W.name(u.t), u.x + u.len / 2, row * q.pitch + q.h * 0.75, 'big')); };
	W.cam = (rows, o) => { const q = W.q, a = q.gap + (rows > 1 ? q.wide : Math.max(q.sum(q.L), q.sum(q.R))) + 1.2 * q.s; K.front([[-a, -0.4 * q.s, -1], [a, rows * q.pitch + 2 * q.h, 1]], {dir: [0, 0.07, 1], ...o}); };
	// Take every row m times. only = the terms that are copied (for the mistake).
	W.times = async (sec = 1.4, only = () => true) => { const q = W.q, ok = W.live(), add = []; for (let r = 1; r < q.m; r++) for (const u of q.cols) if (only(u) && !q.pieces.some((p) => p.u === u && p.row === r)) add.push([W.piece(u, r), r]); q.eq.pos.set(0, q.m * q.pitch / 2, q.h); W.tagsOne(q.m); const y = add.map(([p]) => p.g.position.y); await S.anim(sec, (t) => { if (ok()) add.forEach(([p], i) => { p.g.position.y = q.h / 2 + (y[i] - q.h / 2) * t; }); }); };
	// Join: m parts of x/d become m/d whole x; the copies of a number stay together.
	W.join = async (sec = 1.6) => { const q = W.q, ok = W.live(), mv = []; W.clearTags(); q.groups = []; for (const i of [0, 1]) { let row = 0; for (const u of [...q.sides[i]].reverse()) { const P = q.pieces.filter((p) => p.u === u), per = Array.isArray(u.t) ? u.t[0] : Math.max(1, Math.floor(q.wide / u.len + 1e-9)), rows = Math.ceil(P.length / per); P.forEach((p, k) => { const c = k % per, y = (row + Math.floor(k / per)) * q.pitch + q.h / 2, x = i ? q.gap + (c + 0.5) * u.len : -q.gap - (c + 0.5) * u.len; mv.push([p, p.g.position.clone(), x, y]); }); q.groups.push({u, side: i, row, rows, n: P.length, value: P.length * u.len, text: Array.isArray(u.t) ? `${P.length / u.t[0] === 1 ? '' : P.length / u.t[0]}x` : `${P.length * u.t}`, w: Math.min(per, P.length) * u.len}); row += rows; } }
		await S.anim(sec, (t) => { if (ok()) mv.forEach(([p, a, x, y]) => p.g.position.set(a.x + (x - a.x) * t, a.y + (y - a.y) * t, 0)); }); if (!ok()) return; for (const g of q.groups) W.tag(g.text, (g.side ? 1 : -1) * (q.gap + g.w / 2), (g.row + g.rows / 2) * q.pitch, 'y big'); };
	W.swap = (e) => { W.lay(e); W.cam(1); };
	return W;
}
export function cover(S, W) { const {K} = W; W.lay(LESSON); W.times(0); K.fit([[-13, 0, -2], [13, 11, 2]], {dir: [0.35, 0.28, 1]}); W.clearTags(); }
async function six(S, W) { const {q} = (W.lay(LESSON), W); W.cam(6); await S.wait(4.6); S.sfx('tok'); await W.times(2); const t = W.tag('6 פעמים', 0, 7.6 * q.pitch, 'y'); await S.wait(3.2); t.remove(); S.sfx('tok'); await W.join(2.4); await S.wait(5.5); const c = W.K.label(W.K.ltr('5x = 60'), [0, 7 * q.pitch, q.h], 'y big'); q.tags.push(c); }
async function four(S, W) { const {q} = (W.lay(FOUR), W); W.cam(4); await S.wait(4); S.sfx('tok'); await W.times(1.4, (u) => u.side || u.t !== 3); const no = W.tag('לא שווה', -q.gap - 1.5, 2.5 * q.pitch, 'bad'); await S.wait(3.4); no.remove(); S.sfx('tok'); await W.times(1.4); await S.wait(1.6); await W.join(1.6); await S.wait(0.8); q.tags.push(W.K.label(W.K.ltr('x + 12 = 20'), [0, 5 * q.pitch, q.h], 'y big')); }
export const teach = [six, four];
export function notes(S, W) { W.swap(LESSON); }
export function example(S, W) { W.swap({x: 24, m: 6, L: [[3], 4], R: [[2]]}); }
export function view(S, W, ui, it) { W.swap(it); return true; }
export async function hint(S, W, ui, it) { if (it.flat || it.kind === 'choice' || W.done || W.many) return; W.many = true; W.cam(W.q.m, {sec: 0.6}); S.sfx('tok'); await W.times(1.2); }
export const wrong = hint;
export async function after(S, W, ui, it) { if (it.flat || W.done) return; W.done = true; const ok = W.live(); W.cam(W.q.m, {sec: 0.5}); await W.times(0.9); if (ok()) await W.join(1.2); }
export function end(S, W) { cover(S, W); }
export function probe(S, W) {
	const r = [], R = (n) => +n.toFixed(3), len = (p) => W.K.size(p.g)[0] + 0.1 * W.q.s, tot = (i) => R(W.q.pieces.filter((p) => p.u.side === i).reduce((a, p) => a + len(p), 0));
	for (const [name, e] of [['lesson', LESSON], ['number too', FOUR], ['example', {x: 24, m: 6, L: [[3], 4], R: [[2]]}], ['practice 1', {x: 12, m: 4, L: [[2], [4]], R: [9]}], ['practice 2', {x: 18, m: 6, L: [[2], [6]], R: [12]}]]) {
		const q = W.lay(e); r.push([`${name}: one row, both sides equal`, tot(0), tot(1)]); W.times(0); r.push([`${name}: ${e.m} rows, left`, tot(0), R(e.m * q.sum(e.L))], [`${name}: ${e.m} rows, right`, tot(1), R(e.m * q.sum(e.R))], [`${name}: number of beams`, q.pieces.length, e.m * (e.L.length + e.R.length)]); for (const u of q.cols) if (Array.isArray(u.t)) r.push([`${name}: ${u.t[0]} parts make x`, R(len(q.pieces.find((p) => p.u === u)) * u.t[0]), e.x]); }
	return r;
}
