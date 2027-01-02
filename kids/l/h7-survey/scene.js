// h7-survey: a school gym. Every child stands on one foam tile of 1 m, in the column of the answer. The tiles then rise and become a bar chart.
// One tile = one child, always. Green label = the value (what was answered), yellow label = the frequency (how many answered it).
import {makeKit, C as COL} from '../../js/kit.js';
import {RoundedBoxGeometry} from '../../vendor/RoundedBoxGeometry.js';
import {mergeGeometries} from '../../vendor/BufferGeometryUtils.js';
export const sky = {el: 52, az: -34, indoor: true};
const TILE = 0x2268c4, HOT = 0xe0661a, STEP = 1.7, SHIRT = [0x2f7fe0, 0xdb5585, 0x2f9e6b, 0x8a63d2, 0xe9b44c, 0x3d8f86], SKIN = [0xd9a07a, 0xb97f58, 0xeabf9c, 0x8f5d3f];
// The same children in a mixed order, fixed, so every visit looks alike.
const mixed = (vals, fr) => { const a = vals.flatMap((v, i) => Array(fr[i]).fill(i)), r = []; let k = 3; while (a.length) { k = (k * 7 + 5) % 101; r.push(a.splice(k % a.length, 1)[0]); } return r; };
export async function setup(S) {
	const K = makeKit(S), {THREE} = S, W = {K, S}; S.camera.near = 1;
	const soft = (w, h, d, r = 0.02, n = 1) => new RoundedBoxGeometry(w, h, d, n, r), at = (g, x, y, z) => g.translate(x, y, z), rod = (a, b, r, n = 12) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), L = d.length(); return new THREE.CylinderGeometry(r, r, L, n).translate(0, L / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate(...a); };
	// A school sports hall: sprung oak floor with court lines, timber panelling, wall bars, a basketball hoop, benches and high windows.
	W.gym = () => {
		K.start(); Object.defineProperty(S.camera, 'near', {configurable: true, get: () => Math.max(0.5, S.camera.position.distanceTo(S.target) * 0.1), set() {}}); W.tok = (W.tok ?? 0) + 1; W.G = null; W.km = {}; const B = -27, put = (l, m, o = {}) => K.mesh(Array.isArray(l) ? mergeGeometries(l) : l, m, [0, 0, 0], o), no = {shadow: false};
		put(at(new THREE.BoxGeometry(150, 0.3, 1000), 3, -0.24, 470), K.mat(0xc48c50, {kind: 'planks', roughness: 0.4, relief: 0.5}), no); const ln = (w, d, x, z) => new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, -0.085, z); put([ln(0.08, 42, -6.5, -4), ln(0.08, 42, 13.3, -4), ln(19.8, 0.08, 3.4, -13.5), new THREE.RingGeometry(1.76, 1.84, 64).rotateX(-Math.PI / 2).translate(3.4, -0.085, -13.5)], K.mat(0xf0ebe0), no); put([ln(0.06, 42, -9, -4), ln(0.06, 42, 15.8, -4)], K.mat(0xb2402c), no);
		put(at(new THREE.PlaneGeometry(150, 60), 3, 30, B), K.mat(0xe0cfae, {kind: 'plaster'}), no); const pw = [0xdcbf92, 0xd6b789, 0xe0c59b]; pw.forEach((c, k) => { const l = []; for (let i = k; i < 50; i += 3) l.push(at(soft(2.96, 3.3, 0.12, 0.015), -70 + i * 3, 1.72, B + 0.06)); put(l, K.mat(c, {kind: 'wood', grain: 0.8, relief: 0.4}), no); }); put([at(soft(150, 0.14, 0.2, 0.03), 3, 3.43, B + 0.1), at(soft(150, 0.16, 0.16, 0.02), 3, 0, B + 0.16)], K.mat(0xb98f5c, {kind: 'wood'}), no);
		// Wall bars, in two rows of ladders.
		const post = [], rung = []; for (const x0 of [-17.4, 14]) for (let i = 0; i < 9; i++) { const x = x0 + i * 0.95; post.push(at(soft(0.07, 2.9, 0.2, 0.015), x, 1.42, B + 0.32)); if (i < 8) for (let j = 0; j < 15; j++) rung.push(rod([x, 0.2 + j * 0.18, B + 0.38], [x + 0.95, 0.2 + j * 0.18, B + 0.38], 0.022, 8)); } put(post, K.mat(0xd0a062, {kind: 'wood'})); put(rung, K.mat(0xdcb274, {kind: 'wood'}), no);
		// High windows with steel frames, away from the middle, where the chart stands.
		const gl = [], fr = []; for (const x of [-19, -14, -9, 15.8, 20.8, 25.8]) { gl.push(at(new THREE.PlaneGeometry(4, 3), x, 8.2, B + 0.02)); for (const d of [-2, -0.67, 0.67, 2]) fr.push(at(soft(0.1, 3.1, 0.14, 0.02), x + d, 8.2, B + 0.07)); for (const y of [-1.5, 0, 1.5]) fr.push(at(soft(4.1, 0.1, 0.14, 0.02), x, 8.2 + y, B + 0.07)); fr.push(at(soft(4.4, 0.1, 0.4, 0.02), x, 6.62, B + 0.2)); } put(gl, new THREE.MeshStandardMaterial({color: 0xbfd9ea, roughness: 0.1, emissive: 0xbcd6ea, emissiveIntensity: 0.45}), no); put(fr, K.mat(0x52616b, {kind: 'paint', relief: 0.3}), no);
		// Basketball hoop at the left and benches along the wall.
		const X = -11.6, hoop = new THREE.TorusGeometry(0.23, 0.014, 10, 40).rotateX(Math.PI / 2).translate(X, 3.05, B + 1.55), net = []; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, b = a + 0.5, c = a - 0.5; for (const q of [b, c]) net.push(rod([X + 0.225 * Math.cos(a), 3.04, B + 1.55 + 0.225 * Math.sin(a)], [X + 0.13 * Math.cos(q), 2.62, B + 1.55 + 0.13 * Math.sin(q)], 0.004, 4)); } put(at(soft(1.8, 1.05, 0.05, 0.02), X, 3.5, B + 1.2), K.mat(0xf2f1ec, {kind: 'plastic'})); const sq = [[0.6, 0.05, 0, 0.45], [0.6, 0.05, 0, 0], [0.05, 0.45, -0.3, 0.22], [0.05, 0.45, 0.3, 0.22]].map(([w, h, x, y]) => at(new THREE.PlaneGeometry(w, h), X + x, 3.13 + y, B + 1.23)); put([...sq, hoop.toNonIndexed ? hoop : hoop], K.mat(0xc4471c, {kind: 'paint', relief: 0.3, side: THREE.DoubleSide}), no); put(net, K.mat(0xeeeeea, {kind: 'rope'}), no); put([rod([X - 0.5, 3.8, B], [X - 0.5, 3.6, B + 1.2], 0.04), rod([X + 0.5, 3.8, B], [X + 0.5, 3.6, B + 1.2], 0.04)], K.mat(0x3b444c, {kind: 'paint'}), no);
		const seat = [], leg = []; for (const x of [-3.6, 0.9, 5.4, 9.9]) { seat.push(at(soft(4, 0.06, 0.3, 0.02, 2), x, 0.42, B + 1)); for (const d of [-1.6, 0, 1.6]) leg.push(at(soft(0.07, 0.4, 0.26, 0.015), x + d, 0.19, B + 1)); } put(seat, K.mat(0xcf9c5c, {kind: 'wood'})); put(leg, K.mat(0x7c5230, {kind: 'wood'}), no);
	};
	W.seq = () => { const my = W.tok, on = () => my === W.tok, hold = () => (on() ? undefined : new Promise(() => {})); return {wait: (s) => S.wait(s).then(hold), anim: (s, f) => S.anim(s, (t) => { if (on()) f(t); }).then(hold)}; };
	const tile = soft(0.94, 0.94, 0.16, 0.035, 3); tile.userData.keep = true; // foam mat
	W.X = (i) => (i + 0.5) * STEP;
	// The chart lives in its own xy plane; up = 0 lies on the floor (columns run away from us), up = 1 stands.
	W.chart = (vals, fr, {up = 1, axis = true, u = 1} = {}) => {
		const g = K.group(), G = W.G = {g, vals, fr, cols: [], w: vals.length * STEP, u, top: Math.max(...fr) + 1, lab: []}; fr.forEach((n, i) => { G.cols.push(Array.from({length: n}, (_, j) => { const m = K.mesh(tile, K.mat(TILE, {kind: 'rubber', relief: 1.5}), [W.X(i), (j + 0.5) * u, 0], {parent: g}); m.scale.y = u; return m; })); });
		g.add(K.bar([0, 0, 0.05], [G.w, 0, 0.05], COL.ink, 0.045)); G.grid = new THREE.Group(); g.add(G.grid); if (axis) { G.grid.add(K.bar([0, 0, 0.05], [0, G.top * u, 0.05], COL.ink, 0.045)); for (let y = 1; y <= G.top; y++) G.grid.add(K.bar([0, y * u, -0.12], [G.w, y * u, -0.12], 0x6b7a8e, 0.016)); }
		G.tilt = (t) => { g.rotation.x = -Math.PI / 2 * (1 - t); G.grid.visible = t > 0.99; }; G.tilt(up);
		G.at = (x, y, z = 0.3) => g.localToWorld(new THREE.Vector3(x, y, z)).toArray();
		G.values = () => vals.forEach((v, i) => { const l = K.label(`${v}`, [W.X(i), G.u < 1 ? -0.8 : -0.62, 0.3], 'g'); l.anchor = g; G.lab.push(l); });
		G.numbers = () => { for (let y = 0; y <= G.top; y += y + 2 > G.top && y < G.top ? 1 : 2) { const l = K.label(`${y}`, [-0.5, y * u, 0.1], 'plain'); G.lab.push(l); } };
		G.freq = (i) => { const l = K.label(`${fr[i]}`, [W.X(i), fr[i] * u + 0.55, 0.3], 'y'); l.anchor = g; G.lab.push(l); return l; };
		g.updateWorldMatrix(true, true); return G; };
	W.names = (x, y) => { const G = W.G; G.lab.push(K.label(x, [G.w / 2, G.u < 1 ? -2 : -1.5, 0.2]), K.label(y, [G.w / 2, G.top * G.u + (G.u < 1 ? 1.35 : 0.75), 0.2])); };
	W.cam = (o = {}) => { const G = W.G; return K.front([[-1, G.u < 1 ? -2.3 : -1.9, 0], [G.w + 0.3, G.top * G.u + (G.u < 1 ? 1.7 : 1.1), 0.2]], {dir: [0, 0.03, 1], ...o}); };
	// Fourteen children at once: each one is baked into two meshes (clothes, and the rest) with a colour per point, and every second ring of points is left out.
	const thin = (g) => { const I = g.index?.array; if (!I || g.type !== 'BufferGeometry') return g; const P = g.attributes.position.count, c = I[1] - I[0] > 1 ? I[1] - I[0] : I[2] - I[0], n = P / c - 1, up = I[1] - I[0] > 1, rows = [], N = []; for (let i = 0; i <= n; i++) if (i % 5 === 0 || i % 5 === 2 || i === n) rows.push(i); for (let r = 0; r + 1 < rows.length; r++) for (let j = 0; j < c - 1; j++) { const a = rows[r] * c + j, b = rows[r + 1] * c + j; up ? N.push(a, b, a + 1, a + 1, b, b + 1) : N.push(a, a + 1, b, a + 1, b + 1, b); } const q = g.clone(); q.setIndex(N); return q; };
	const bake = (p) => { p.updateWorldMatrix(true, true); const inv = p.matrixWorld.clone().invert(), lot = {cloth: [], rest: []}; p.traverse((m) => { if (!m.isMesh) return; const src = thin(m.geometry), g = new THREE.BufferGeometry(), k = m.material.color, n = src.attributes.position.count, C = new Float32Array(n * 3); g.setAttribute('position', src.attributes.position.clone()); g.setAttribute('normal', src.attributes.normal.clone()); for (let i = 0; i < n; i++) C.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex([...src.index.array]); g.applyMatrix4(inv.clone().multiply(m.matrixWorld)); lot[m.material.userData.kind === 'fabric' ? 'cloth' : 'rest'].push(g); }); p.clear(); for (const k of ['cloth', 'rest']) K.mesh(mergeGeometries(lot[k]), (W.km[k] ??= K.mat(0xffffff, {kind: k === 'cloth' ? 'fabric' : 'skin', vertexColors: true, side: THREE.DoubleSide})), [0, 0, 0], {parent: p}); };
	W.kid = (x, z, i) => { const p = K.person(x, z, 1.45, SHIRT[i % 6], SKIN[i % 4]); bake(p); p.scale.set(0.95, 1, 0.95); return p; };
	return W;
}
const DATA = [[1, 2, 3], [4, 7, 3]], BOX = [[-1.2, 0, -7.4], [6.3, 1.5, 4.8]];
export function cover(S, W) { W.gym(); const G = W.chart(...DATA, {up: 0, axis: false}); G.cols.forEach((c, i) => c.forEach((_, j) => W.kid(W.X(i), -(j + 0.5), i * 5 + j))); W.K.fit([[-0.4, 0, -7.2], [5.5, 1.5, 0.4]], {dir: [0.35, 0.75, 1]}); }
// Children say a number, then walk to the column of that number.
async function gather(S, W) {
	W.gym(); const q = W.seq(), {K} = W, G = W.chart(...DATA, {up: 0, axis: false}); G.cols.flat().forEach((m) => { m.visible = false; }); K.fit([[-1.4, 0, -0.6], [6.5, 1.9, 6]], {dir: [0, 0.8, 1]}); const next = [0, 0, 0];
	const kids = W.kids = mixed(...DATA).map((c, i) => { const x = -0.6 + (i % 7) * 1.05, z = 2.9 + Math.floor(i / 7) * 2.1, p = W.kid(x, z, i), j = next[c]++, l = K.label(`${DATA[0][c]}`, [x, 1.9, z], 'plain'); return {p, l, c, j, from: [x, z], to: [W.X(c), -(j + 0.5)]}; }); await q.wait(3.2); G.values(); K.fit([[-1.2, 0, -7.4], [6.3, 1.5, 5.4]], {dir: [0, 1.05, 1], sec: 1}); await q.wait(0.6);
	for (const k of kids) { q.anim(0.9, (t) => { k.p.position.x = k.from[0] + (k.to[0] - k.from[0]) * t; k.p.position.z = k.from[1] + (k.to[1] - k.from[1]) * t; k.p.position.y = 0.05 * Math.abs(Math.sin(t * Math.PI * 4)); k.p.rotation.y = Math.atan2(k.to[0] - k.from[0], k.to[1] - k.from[1]) * Math.min(1, 5 * t, 5 * (1 - t)); k.l.pos.set(k.p.position.x, 1.9, k.p.position.z); }).then(() => { G.cols[k.c][k.j].visible = true; k.l.remove(); }); S.sfx('tok'); await q.wait(0.24); } await K.fit([[-0.8, 0, -7.6], [5.9, 1.4, 2.6]], {dir: [0, 1.05, 1], sec: 1.2}); await q.wait(0.4);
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
	G.boards = it.data.map((v, i) => { const c = it.vals.indexOf(v), j = next[c]++, m = K.mesh(new RoundedBoxGeometry(0.94, 0.94, 0.16, 3, 0.035), K.mat(TILE, {kind: 'rubber', relief: 1.5}), [0, 0, 0], {parent: G.g}); const card = K.mesh(new S.THREE.PlaneGeometry(0.8, 0.8), K.mat(0xffffff, {map: S.textTexture([[`${v}`, 190, 138]], {w: 256, h: 256, bg: '#f6f2e6', fg: '#14233f'})}), [0, 0, 0.082], {parent: m, shadow: false}); const from = [G.w / 2 + ((i % row) - (row - 1) / 2) * 1.14, (row === 12 ? 6.1 : 7.2) - Math.floor(i / row) * 1.2]; m.position.set(...from, 0.1); return {m, from, to: [W.X(c), j + 0.5], c}; }); K.front(row === 12 ? [[-3.6, -1.1, 0], [G.w + 3.6, 6.7, 0.2]] : [[-0.5, -1.2, 0], [G.w + 0.5, 8, 0.2]], {dir: [0, 0.03, 1]}); return G;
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
