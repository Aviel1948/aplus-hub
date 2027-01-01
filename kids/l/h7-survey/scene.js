// h7-survey: a school gym. Every child stands on one foam tile of 1 m, in the column of the answer. The tiles then rise and become a bar chart.
// One tile = one child, always. Green label = the value (what was answered), yellow label = the frequency (how many answered it).
import {makeKit, C as COL} from '../../js/kit.js';
const TILE = 0x2f7fe0, HOT = 0xe0661a, STEP = 1.7, SHIRT = [0x2f7fe0, 0xdb5585, 0x2f9e6b, 0x8a63d2, 0xe9b44c, 0x3d8f86], SKIN = [0xd9a07a, 0xb97f58, 0xeabf9c, 0x8f5d3f];
// The same children in a mixed order, fixed, so every visit looks alike.
const mixed = (vals, fr) => { const a = vals.flatMap((v, i) => Array(fr[i]).fill(i)), r = []; let k = 3; while (a.length) { k = (k * 7 + 5) % 101; r.push(a.splice(k % a.length, 1)[0]); } return r; };
export async function setup(S) {
	const K = makeKit(S), {THREE} = S, W = {K, S}; S.camera.near = 1; S.sun.castShadow = false;
	W.gym = () => {
		K.start(); W.tok = (W.tok ?? 0) + 1; W.G = null; K.box([80, 0.3, 46], K.mat(0xffffff, {map: S.woodTexture('#d9b583', 5)}), [0, -0.2, -4], {shadow: false}); K.box([400, 120, 0.4], K.mat(0xe6edf2, {roughness: 1}), [0, 20, -27], {shadow: false}); K.box([400, 3, 0.5], 0xd8c9b0, [0, 1.5, -26.8], {shadow: false}); K.box([400, 60, 0.4], 0xcaa877, [0, -30.4, 19], {shadow: false});
		// Wall bars and a climbing rope frame, far behind.
		for (const x of [-16, -12, 16, 20]) { for (const d of [-1.5, 1.5]) K.box([0.2, 9, 0.3], 0xb98a55, [x + d, 7, -26], {shadow: false}); for (let y = 3; y < 11.5; y += 1) K.box([3, 0.16, 0.2], 0xcfa46e, [x, y, -25.9], {shadow: false}); }
	};
	W.seq = () => { const my = W.tok, on = () => my === W.tok, hold = () => (on() ? undefined : new Promise(() => {})); return {wait: (s) => S.wait(s).then(hold), anim: (s, f) => S.anim(s, (t) => { if (on()) f(t); }).then(hold)}; };
	const tile = new THREE.BoxGeometry(0.94, 0.94, 0.16);
	W.X = (i) => (i + 0.5) * STEP;
	// The chart lives in its own xy plane; up = 0 lies on the floor (columns run away from us), up = 1 stands.
	W.chart = (vals, fr, {up = 1, axis = true, u = 1} = {}) => {
		const g = K.group(), G = W.G = {g, vals, fr, cols: [], w: vals.length * STEP, u, top: Math.max(...fr) + 1, lab: []}; fr.forEach((n, i) => { G.cols.push(Array.from({length: n}, (_, j) => { const m = new THREE.Mesh(tile, K.mat(TILE, {roughness: 0.9})); m.scale.y = u; m.position.set(W.X(i), (j + 0.5) * u, 0); g.add(m); return m; })); });
		g.add(K.bar([0, 0, 0.05], [G.w, 0, 0.05], COL.ink, 0.045)); G.grid = new THREE.Group(); g.add(G.grid); if (axis) { G.grid.add(K.bar([0, 0, 0.05], [0, G.top * u, 0.05], COL.ink, 0.045)); for (let y = 1; y <= G.top; y++) G.grid.add(K.bar([0, y * u, -0.12], [G.w, y * u, -0.12], 0xaebccc, 0.016)); }
		G.tilt = (t) => { g.rotation.x = -Math.PI / 2 * (1 - t); G.grid.visible = t > 0.99; }; G.tilt(up);
		G.at = (x, y, z = 0.3) => g.localToWorld(new THREE.Vector3(x, y, z)).toArray();
		G.values = () => vals.forEach((v, i) => { const l = K.label(`${v}`, [W.X(i), G.u < 1 ? -0.8 : -0.62, 0.3], 'g'); l.anchor = g; G.lab.push(l); });
		G.numbers = () => { for (let y = 0; y <= G.top; y += y + 2 > G.top && y < G.top ? 1 : 2) { const l = K.label(`${y}`, [-0.5, y * u, 0.1], 'plain'); G.lab.push(l); } };
		G.freq = (i) => { const l = K.label(`${fr[i]}`, [W.X(i), fr[i] * u + 0.55, 0.3], 'y'); l.anchor = g; G.lab.push(l); return l; };
		g.updateWorldMatrix(true, true); return G; };
	W.names = (x, y) => { const G = W.G; G.lab.push(K.label(x, [G.w / 2, G.u < 1 ? -2 : -1.5, 0.2]), K.label(y, [G.w / 2, G.top * G.u + (G.u < 1 ? 1.35 : 0.75), 0.2])); };
	W.cam = (o = {}) => { const G = W.G; return K.front([[-1, G.u < 1 ? -2.3 : -1.9, 0], [G.w + 0.3, G.top * G.u + (G.u < 1 ? 1.7 : 1.1), 0.2]], {dir: [0, 0.03, 1], ...o}); };
	W.kid = (x, z, i) => { const p = K.person(x, z, 1.45, SHIRT[i % 6], SKIN[i % 4]); p.scale.set(0.95, 1, 0.95); return p; };
	return W;
}
const DATA = [[1, 2, 3], [4, 7, 3]], BOX = [[-1.2, 0, -7.4], [6.3, 1.5, 4.8]];
export function cover(S, W) { W.gym(); const G = W.chart(...DATA, {up: 0, axis: false}); G.cols.forEach((c, i) => c.forEach((_, j) => W.kid(W.X(i), -(j + 0.5), i * 5 + j))); W.K.fit([[-0.4, 0, -7.2], [5.5, 1.5, 0.4]], {dir: [0.35, 0.75, 1]}); }
// Children say a number, then walk to the column of that number.
async function gather(S, W) {
	W.gym(); const q = W.seq(), {K} = W, G = W.chart(...DATA, {up: 0, axis: false}); G.cols.flat().forEach((m) => { m.visible = false; }); K.fit([[-1.4, 0, -0.6], [6.5, 1.9, 6]], {dir: [0, 0.8, 1]}); const next = [0, 0, 0];
	const kids = W.kids = mixed(...DATA).map((c, i) => { const x = -0.6 + (i % 7) * 1.05, z = 2.9 + Math.floor(i / 7) * 2.1, p = W.kid(x, z, i), j = next[c]++, l = K.label(`${DATA[0][c]}`, [x, 1.9, z], 'plain'); return {p, l, c, j, from: [x, z], to: [W.X(c), -(j + 0.5)]}; }); await q.wait(3.2); G.values(); K.fit([[-1.2, 0, -7.4], [6.3, 1.5, 5.4]], {dir: [0, 1.05, 1], sec: 1}); await q.wait(0.6);
	for (const k of kids) { q.anim(0.9, (t) => { k.p.position.x = k.from[0] + (k.to[0] - k.from[0]) * t; k.p.position.z = k.from[1] + (k.to[1] - k.from[1]) * t; k.l.pos.set(k.p.position.x, 1.9, k.p.position.z); }).then(() => { G.cols[k.c][k.j].visible = true; k.l.remove(); }); S.sfx('tok'); await q.wait(0.24); } await K.fit([[-0.8, 0, -7.6], [5.9, 1.4, 2.6]], {dir: [0, 1.05, 1], sec: 1.2}); await q.wait(0.4);
	for (const i of [0, 1, 2]) { G.freq(i); S.sfx('tok'); await q.wait(0.7); } await q.wait(2); G.cols[1].forEach((m) => m.material.color.set(HOT));
}
// The floor chart stands up: nothing is added and nothing is lost.
async function rise(S, W) {
	W.gym(); const q = W.seq(), {K} = W, G = W.chart(...DATA, {up: 0}), kids = G.cols.flatMap((c, i) => c.map((_, j) => W.kid(W.X(i), -(j + 0.5), i * 5 + j))); G.values(); K.fit(BOX, {dir: [0, 1.05, 1]}); await q.wait(1); await K.fade(kids, 0, 0.7); kids.forEach((k) => K.drop(k));
	q.anim(1.5, (t) => G.tilt(t)); await K.fit([[-1.2, -1.8, -0.4], [6.3, 10.6, 0.4]], {dir: [0, 0.06, 1], sec: 1.5}); S.sfx('good'); G.numbers(); await q.wait(1); K.label('כמה ספרים', [G.w / 2, -1.5, 0.2]); await q.wait(1.6); K.label('מספר הילדים', [G.w / 2, G.top + 0.5, 0.2]); for (const i of [0, 1, 2]) { G.freq(i); await q.wait(0.5); } await q.wait(2.6); K.label(K.ltr('4 + 7 + 3 = 14'), [G.w / 2, G.top + 1.6, 0.2], 'y big');
}
export const teach = [gather, rise];
// A phone leaves a low strip above the card: there every tile is lower, so the labels have room.
const slim = (S) => S.camera.aspect < 1;
const stand = (W, vals, fr, x) => { W.gym(); const G = W.chart(vals, fr, {u: slim(W.S) ? 0.42 : 1}); G.values(); G.numbers(); W.names(x, 'מספר הילדים'); W.cam(); return G; };
export function notes(S, W) { const G = stand(W, ...DATA, 'כמה ספרים'); [0, 1, 2].forEach(G.freq); }
export function example(S, W) { stand(W, [0, 1, 2], [5, 9, 6], 'כמה פירות'); }
// Number boards in the order of the answers. They move to their columns only after a mistake, a hint or the answer.
function list(S, W, it) {
	const {K} = W; W.gym(); const fr = it.vals.map((v) => it.data.filter((x) => x === v).length), G = W.chart(it.vals, fr); G.cols.flat().forEach((m) => { m.visible = false; }); G.grid.visible = false; G.values(); const row = slim(S) ? 12 : 6; const next = it.vals.map(() => 0);
	G.boards = it.data.map((v, i) => { const c = it.vals.indexOf(v), j = next[c]++, m = new S.THREE.Mesh(new S.THREE.BoxGeometry(0.94, 0.94, 0.16), [0, 1, 2, 3, 4, 5].map((k) => (k === 4 ? K.mat(0xffffff, {map: S.textTexture([[`${v}`, 170, 138]], {w: 256, h: 256, bg: '#1c4f9c', fg: '#ffffff'})}) : K.mat(TILE)))); const from = [G.w / 2 + ((i % row) - (row - 1) / 2) * 1.14, (row === 12 ? 6.1 : 7.2) - Math.floor(i / row) * 1.2]; m.position.set(...from, 0.1); G.g.add(m); return {m, from, to: [W.X(c), j + 0.5], c}; }); K.front(row === 12 ? [[-3.6, -1.1, 0], [G.w + 3.6, 6.7, 0.2]] : [[-0.5, -1.2, 0], [G.w + 0.5, 8, 0.2]], {dir: [0, 0.03, 1]}); return G;
}
export function view(S, W, ui, it, key) { if (it.see === 'list') { list(S, W, it); return true; } stand(W, it.vals, it.fr, key === 'practice:0' ? 'כמה כוסות' : 'כמה פירות'); return true; }
const sort = async (S, W) => { const G = W.G; if (G.sorted) return; G.sorted = true; const q = W.seq(); for (const b of G.boards) { q.anim(0.6, (t) => b.m.position.set(b.from[0] + (b.to[0] - b.from[0]) * t, b.from[1] + (b.to[1] - b.from[1]) * t, 0.1 + Math.sin(Math.PI * t) * 0.4)); S.sfx('tok'); await q.wait(0.1); } await q.wait(0.6); };
const mark = (W, it) => { const G = W.G, i = it.pick; if (i != null) G.cols[i].forEach((m) => m.material.color.set(HOT)); };
export async function hint(S, W, ui, it) { if (it.flat) return; if (it.see === 'list') return sort(S, W); mark(W, it); }
export const wrong = hint;
export async function after(S, W, ui, it) { if (it.flat) return; const G = W.G; if (it.see === 'list') await sort(S, W); mark(W, it); if (G.done) return; G.done = true; if (it.pick != null) G.freq(it.pick); else G.fr.forEach((_, i) => G.freq(i)); }
export function end(S, W) { cover(S, W); }
export async function probe(S, W) {
	const r = [], V = S.THREE.Vector3, high = (G, i) => { G.g.updateWorldMatrix(true, true); const b = new S.THREE.Box3(); G.cols[i].forEach((m) => b.expandByObject(m)); return b.max.y; };
	for (const [v, f] of [[[1, 2, 3], [4, 7, 3]], [[0, 1, 2], [5, 9, 6]], [[1, 2, 3, 4], [2, 5, 4, 1]]]) { W.gym(); const G = W.chart(v, f); f.forEach((n, i) => r.push([`column over ${v[i]}: height`, high(G, i), n, 0.04])); r.push([`tiles ${f}`, G.cols.flat().length, f.reduce((a, b) => a + b, 0)]); }
	await gather(S, W); await S.wait(0.1); const on = W.kids.map((k) => `${Math.floor(k.p.position.x / STEP)}`), cnt = (c) => on.filter((x) => x === `${c}`).length; r.push(['children on column 1', cnt(0), 4], ['children on column 2', cnt(1), 7], ['children on column 3', cnt(2), 3], ['one child on a tile', new Set(W.kids.map((k) => `${k.p.position.x.toFixed(2)},${k.p.position.z.toFixed(2)}`)).size, 14]);
	const it = W.C.practice[1], G = list(S, W, it); await sort(S, W); await S.wait(0.1); it.vals.forEach((v, i) => r.push([`boards with ${v}`, G.boards.filter((b) => Math.abs(b.m.getWorldPosition(new V()).x - W.X(i)) < 0.01).length, [2, 4, 5, 1][i]])); return r;
}
