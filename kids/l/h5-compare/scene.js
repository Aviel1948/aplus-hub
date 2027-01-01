// h5-compare: a charging shed for electric bikes. All batteries are the same size: H units high, cut into n equal cells, k of them charged (green).
// So the height of the green part is k/n of H, and two batteries on one floor can be compared by height.
import {makeKit, C as COL} from '../../js/kit.js';
const H = 6, WID = 2.5, DEP = 1.3, X1 = 2.25, X2 = -2.25, ON = 0x35b06f, OFF = 0xe9eef5, LACK = COL.yellow, HALF = COL.orange;
const F = (a, b) => `<bdi dir="ltr"><span class="fr"><b>${a}</b><b>${b}</b></span></bdi>`, EQ = (a, b) => `<bdi dir="ltr" class="m"><span class="fr"><b>${a[0]}</b><b>${a[1]}</b></span> = <span class="fr"><b>${b[0]}</b><b>${b[1]}</b></span></bdi>`;
export async function setup(S) {
	const K = makeKit(S), {THREE} = S, W = {K};
	Object.assign(S.sun.shadow.camera, {left: -14, right: 14, top: 14, bottom: -14, far: 60}); S.sun.position.set(-4, 13, 12); S.sun.shadow.camera.updateProjectionMatrix();
	const bike = (x, z, c) => { const g = K.group([x, 0, z]), bar = (a, b, r = 0.09, m = c) => g.add(K.bar(a, b, m, r)); for (const d of [-1.5, 1.5]) { const t = K.mesh(new THREE.TorusGeometry(0.95, 0.12, 10, 40), 0x39404f, [d, 1.07, 0], {parent: g}); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; g.add(K.bar([d - 0.9 * Math.cos(a), 1.07 - 0.9 * Math.sin(a), 0], [d + 0.9 * Math.cos(a), 1.07 + 0.9 * Math.sin(a), 0], 0x9aa5b6, 0.02)); } t.receiveShadow = false; } bar([-1.5, 1.07, 0], [-0.7, 2.5, 0]); bar([-1.5, 1.07, 0], [0, 1.1, 0]); bar([0, 1.1, 0], [-0.75, 2.7, 0]); bar([0, 1.1, 0], [1.05, 2.5, 0]); bar([-0.7, 2.4, 0], [1.05, 2.5, 0]); bar([1.5, 1.07, 0], [0.95, 3, 0]); bar([0.95, 3, 0], [0.6, 3.15, 0], 0.08, 0x39404f); K.box([0.8, 0.16, 0.4], 0x39404f, [-0.8, 2.78, 0], {parent: g}); return g; };
	W.room = () => { S.camera.near = 0.05; K.start(); W.at = []; W.marks = []; K.box([90, 0.4, 40], 0xcfd6d8, [0, -0.2, -6]); K.box([90, 30, 0.4], 0xdfe9e4, [0, 15, -13], {shadow: false}); K.box([90, 1.1, 0.2], 0x8fb5a3, [0, 0.55, -12.7], {shadow: false});
		// A rail with sockets and the bikes that wait for their batteries.
		K.box([44, 0.3, 0.4], 0x6b7c87, [0, 5.9, -12.4], {shadow: false}); for (let i = -4; i <= 4; i++) { K.box([0.8, 1.1, 0.3], 0xf7f9fa, [i * 4.2, 5.1, -12.3], {shadow: false}); K.ball(0.13, i % 3 ? ON : COL.yellow, [i * 4.2, 5.3, -12.1], {shadow: false}); } for (const [x, c] of [[-14.2, 0xc96a55], [-8.6, 0x4f7fb5], [8.6, 0xd7a13b], [14.2, 0x6d5aa8]]) bike(x, -10, c); };
	// Seen straight from the front with almost no perspective: equal heights are equal on the screen.
	W.front = (box = [[-5.1, -0.5, 0], [5.1, 7.9, 1]], sec = 0) => { S.camera.near = 8; return K.front(box, {dir: [0, 0.06, 1], sec}); };
	// A battery with n cells, k charged.
	W.bat = (x, n, k) => {
		const g = K.group([x, 0, 0]); K.mesh(K.roundGeo(WID + 0.5, 0.36, DEP + 0.4, 0.1), 0x2c3546, [0, -0.18, 0], {parent: g}); K.mesh(K.roundGeo(WID + 0.5, 0.3, DEP + 0.4, 0.1), 0x2c3546, [0, H + 0.15, 0], {parent: g}); K.box([0.9, 0.22, 0.7], 0x8c98a9, [0, H + 0.41, 0], {parent: g});
		for (const d of [-1, 1]) K.box([0.14, H, DEP + 0.1], 0x2c3546, [d * (WID / 2 + 0.11), H / 2, 0], {parent: g}); g.cells = []; g.cuts = []; g.x = x;
		g.set = (m, j) => { [...g.cells, ...g.cuts].forEach((o) => { g.remove(o); o.geometry.dispose(); }); g.n = m; g.k = j; g.cells = Array.from({length: m}, (_, i) => { const c = K.box([WID, H / m, DEP], K.mat(i < j ? ON : OFF, {roughness: 0.5, emissive: i < j ? 0x0c5a31 : 0x000000, emissiveIntensity: 0.35}), [0, H * (i + 0.5) / m, 0], {parent: g}); c.on = i < j; return c; }); g.cuts = Array.from({length: m - 1}, (_, i) => K.box([WID + 0.02, m > 20 ? 0.035 : 0.07, DEP + 0.03], 0x2c3546, [0, H * (i + 1) / m, 0], {parent: g, shadow: false})); return g; };
		// Every cell is cut into equal smaller ones: the green height stays.
		g.split = async (m) => { if (g.n === m) return; const old = g.n; g.set(m, g.k * m / old); const add = g.cuts.filter((_, i) => ((i + 1) * old) % m); S.sfx('tok'); await S.anim(0.7, (t) => add.forEach((c) => { c.position.z = 2.2 * (1 - t); })); };
		g.top = () => H * g.k / g.n; g.lack = () => g.cells.filter((c) => !c.on).forEach((c) => c.material.color.set(LACK)); g.set(n, k); W.at.push(g); return g;
	};
	W.name = (g, t = F(g.k, g.n), cls = 'big') => { g.tag?.remove(); g.tag = K.label(t, [g.x, H + 1.3, 0.7], cls); return g.tag; };
	// A bar across both batteries at one height.
	W.line = (f, color = HALF, r = 0.07) => { const b = K.add(K.bar([-4.1, H * f, DEP / 2 + 0.2], [4.1, H * f, DEP / 2 + 0.2], color, r)); W.marks.push(b); b.f = f; return b; };
	W.half = async (sec = 0.9) => { if (W.hl) return; const b = W.hl = W.line(0.5); K.label('חצי', [0, H / 2 + 0.55, 1], 'y'); await S.anim(sec, (t) => { b.scale.y = t; b.position.x = -4.1 * (1 - t); }); };
	W.two = (a, b, {names = true} = {}) => { W.room(); W.hl = null; W.a = W.bat(X1, a[1], a[0]); W.b = W.bat(X2, b[1], b[0]); if (names) { W.name(W.a); W.name(W.b); } W.front(); };
	// One cell, missing or charged: its share beside it, on the outer side (the first battery stands on the right, as Hebrew is read).
	W.cell = (g, i, cls = 'y') => K.label(F(1, g.n), [g.x * 1.94, H * (i + 0.5) / g.n, 1], cls);
	return W;
}
export function cover(S, W) { W.room(); W.hl = null; W.bat(X1, 8, 5); W.bat(X2, 5, 3); W.K.fit([[-3.9, -0.3, -0.5], [3.9, 6.8, 1]], {dir: [0.35, 0.16, 1]}); }
async function byHalf(S, W) { W.two([3, 7], [5, 9], {names: false}); const {K} = W; await S.wait(1.6); W.name(W.a); S.sfx('tok'); await S.wait(2); W.name(W.b); S.sfx('tok'); await S.wait(1.8); await W.half(1.4); S.sfx('tok'); await S.wait(1.4); K.label('פחות מחצי', [X1, 0.75, 1]); await S.wait(2); K.label('יותר מחצי', [X2, 0.75, 1]); await S.wait(1.8); W.name(W.b, F(5, 9), 'y big'); S.sfx('tok'); }
async function byCell(S, W) {
	W.two([3, 7], [3, 8]); await S.wait(5.6); const l = [W.cell(W.a, 1), W.cell(W.b, 1)]; S.sfx('tok'); await S.wait(2.8); W.line(3 / 7, COL.ink, 0.045); W.name(W.a, F(3, 7), 'y big'); await S.wait(2.2); l.forEach((x) => x.remove());
	W.two([5, 6], [7, 8]); await S.wait(3.4); W.a.lack(); W.b.lack(); S.sfx('tok'); await S.wait(1.6); W.cell(W.a, 5, ''); W.cell(W.b, 7, ''); await S.wait(3); W.line(7 / 8, COL.ink, 0.045); W.name(W.b, F(7, 8), 'y big'); S.sfx('tok');
}
export const teach = [byHalf, byCell];
export function notes(S, W) { W.two([5, 9], [3, 7]); W.half(0); }
export function example(S, W) { W.two([5, 8], [3, 5]); W.half(0); }
const SEE = {ex: [[5, 8], [3, 5]], p0: [[5, 11], [7, 12]], p1: [[7, 8], [9, 10]], p1b: [[11, 12], [8, 9]], p2: [[4, 9], [4, 7]], chal: [[7, 12], [5, 9]]};
export function view(S, W, ui, it) { const P = SEE[it.see]; if (!P) return false; W.two(...P); W.did = {}; if (it.see === 'ex') { W.a.set(40, 25); W.name(W.a, EQ([5, 8], [25, 40])); } return true; }
// The picture that answers: the half line, the empty cell, the size of one cell, or cells of one size.
async function show(S, W, it, full) {
	if (it.flat || !W.did) return; const d = W.did, once = (k, f) => (d[k] ??= Promise.resolve(W.did === d ? f() : 0)), win = (g, k, n, t) => { W.line(k / n, COL.ink, 0.045); W.name(g, t ?? F(k, n), 'y big'); };
	if (it.see === 'p0') { await once('h', () => W.half()); if (full) once('w', () => W.name(W.b, F(7, 12), 'y big')); }
	else if (it.see === 'p1' || it.see === 'p1b') { once('l', () => { W.a.lack(); W.b.lack(); }); if (full) once('w', () => { W.cell(W.a, W.a.k, ''); W.cell(W.b, W.b.k, ''); const g = W.a.top() > W.b.top() ? W.a : W.b; win(g, g.k, g.n); }); }
	else if (it.see === 'p2') { once('c', () => { W.cell(W.a, 1); W.cell(W.b, 1); }); if (full) once('w', () => win(W.b, 4, 7)); }
	else if (it.see === 'ex') { await once('s', () => W.b.split(40)); if (full) once('w', () => { W.name(W.b, EQ([3, 5], [24, 40])); win(W.a, 25, 40, EQ([5, 8], [25, 40])); }); }
	else if (it.see === 'chal') { await once('h', async () => { await W.half(0.6); await W.b.split(18); }); if (full) once('w', () => { for (const [g, i] of [[W.a, 6], [W.b, 9]]) { g.cells[i].material.color.set(LACK); W.cell(g, i, ''); } W.name(W.a, F(7, 12), 'y big'); W.name(W.b, F(5, 9)); }); }
}
export const hint = (S, W, ui, it) => show(S, W, it, false);
export const wrong = hint;
export const after = (S, W, ui, it) => show(S, W, it, true);
export function end(S, W) { cover(S, W); }
// Heights of the green part, measured from the cells.
export function probe(S, W) {
	const r = [], box = (o) => { o.updateWorldMatrix(true, true); return new S.THREE.Box3().setFromObject(o); }, green = (g) => Math.max(...g.cells.filter((c) => c.on).map((c) => box(c).max.y)) - box(g.cells[0]).min.y, whole = (g) => box(g.cells.at(-1)).max.y - box(g.cells[0]).min.y;
	for (const [k, [a, b]] of Object.entries(SEE)) { W.two(a, b); r.push([`${k} left`, green(W.a) / whole(W.a), a[0] / a[1], 1e-5], [`${k} right`, green(W.b) / whole(W.b), b[0] / b[1], 1e-5], [`${k} same size`, whole(W.a) - whole(W.b), 0, 1e-5]); }
	W.two([5, 8], [3, 5]); W.half(0); const hl = box(W.hl); r.push(['half line', (hl.max.y + hl.min.y) / 2, whole(W.a) / 2, 1e-5]); W.b.split(40); W.a.split(40); r.push(['25 of 40', W.a.cells.filter((c) => c.on).length, 25], ['24 of 40', W.b.cells.filter((c) => c.on).length, 24], ['one cell apart', (green(W.a) - green(W.b)) / whole(W.a), 1 / 40, 1e-5]); W.two([7, 12], [5, 9]); W.b.split(18); r.push(['10 of 18', W.b.cells.filter((c) => c.on).length, 10], ['above half', green(W.b) / whole(W.b) - 0.5, 1 / 18, 1e-5]); return r;
}
