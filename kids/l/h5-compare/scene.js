// h5-compare: a charging shed for electric bikes. All batteries are the same size: H units high, cut into n equal cells, k of them charged (green).
// So the height of the green part is k/n of H, and two batteries on one floor can be compared by height.
import {makeKit, C as COL} from '../../js/kit.js';
import {mergeGeometries} from '../../vendor/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from '../../vendor/RoundedBoxGeometry.js';
const H = 6, WID = 2.5, DEP = 1.3, X1 = 2.25, X2 = -2.25, ON = 0x178c4b, OFF = 0xdfe3e4, FLOOR = -0.5, LACK = COL.yellow, HALF = COL.orange;
const F = (a, b) => `<bdi dir="ltr"><span class="fr"><b>${a}</b><b>${b}</b></span></bdi>`, EQ = (a, b) => `<bdi dir="ltr" class="m"><span class="fr"><b>${a[0]}</b><b>${a[1]}</b></span> = <span class="fr"><b>${b[0]}</b><b>${b[1]}</b></span></bdi>`;
export const sky = {el: 42, az: -30, cover: 0.45, haze: 2.4};
export async function setup(S) {
	const K = makeKit(S), {THREE} = S, W = {K};
	const M = K.model, soft = (w, h, d, x = 0, y = 0, z = 0, r = 0.03, n = 2) => new RoundedBoxGeometry(w, h, d, n, r).translate(x, y, z), flat = (g) => (g.index ? g.toNonIndexed() : g), join = (gs) => { const g = mergeGeometries(gs.map(flat)); g.userData.keep = true; return g; }, tube = (pts, r, n = 30) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n, r, 10);
	// A model of many parts as one mesh per material: few drawing calls.
	const bake = (o) => { o.updateMatrixWorld(true); const by = new Map(); o.traverse((q) => { if (!q.isMesh) return; const g = flat(q.geometry.clone()).applyMatrix4(q.matrixWorld); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); by.set(q.material, [...(by.get(q.material) ?? []), g]); }); return [...by].map(([m, gs]) => [join(gs), m]); };
	const bikes = new Map(), bike = (x, z, c) => { if (!bikes.has(c)) { const b = M.bicycle({color: c}), dark = K.mat(0x23272d, {kind: 'plastic'}), pack = new THREE.Mesh(soft(0.3, 0.09, 0.075, 0, 0, 0, 0.025), dark), motor = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.1, 28).rotateX(Math.PI / 2), dark); pack.position.set(0.13, 0.47, 0); pack.rotation.z = 0.69; motor.position.set(-0.51, 0.34, 0); b.add(pack, motor); b.scale.setScalar(2.8); bikes.set(c, bake(b)); } const g = K.group([x, FLOOR, z]); for (const [geo, m] of bikes.get(c)) K.mesh(geo, m, [0, 0, 0], {parent: g}); return g; };
	// A wall box that charges a bike: case, lamp, plug and a hanging cable.
	const box = {shell: join([soft(1, 1.5, 0.4, 0, 0, 0, 0.1, 4), soft(0.8, 0.1, 0.5, 0, 0.78, 0.04, 0.04)]), dark: join([soft(0.62, 0.5, 0.06, 0, 0.3, 0.2, 0.02), new THREE.CylinderGeometry(0.16, 0.18, 0.16, 24).rotateX(Math.PI / 2).translate(0, -0.35, 0.26), tube([[0, -0.35, 0.32], [0.1, -0.7, 0.5], [0.35, -2.2, 0.8], [0.75, -3.5, 1.5], [0.75, -4, 2.1], [0.45, -3.95, 2.3]], 0.045, 40)])};
	const charger = (x, c) => { const g = K.group([x, 4.9, -12.35]); K.mesh(box.shell, K.mat(0xe6e7e2, {kind: 'paint'}), [0, 0, 0], {parent: g}); K.mesh(box.dark, K.mat(0x23272d, {kind: 'rubber'}), [0, 0, 0], {parent: g}); const l = K.mesh(new THREE.SphereGeometry(0.07, 16, 10), K.mat(c, {kind: 'plastic'}), [0, 0.3, 0.24], {parent: g, shadow: false}); l.material.emissive.set(c); l.material.emissiveIntensity = 0.7; };
	const hoop = tube([[-1.1, 0, 0], [-1.1, 1.5, 0], [-0.95, 1.95, 0], [-0.5, 2.1, 0], [0.5, 2.1, 0], [0.95, 1.95, 0], [1.1, 1.5, 0], [1.1, 0, 0]], 0.075, 60); hoop.userData.keep = true;
	const joints = (() => { const l = []; for (let i = -12; i <= 12; i++) l.push(new THREE.BoxGeometry(0.05, 0.012, 600).translate(i * 3.1 + 1.55, 0, 287)); for (let i = 0; i < 70; i++) l.push(new THREE.BoxGeometry(78, 0.012, 0.07).translate(0, 0, -11 + i * 2.8)); return join(l); })();
	W.room = () => { S.camera.near = 0.05; K.start(); W.at = []; W.marks = [];
		// The yard of a charging station: paving, a brick wall with a stone top, trees and sky behind it.
		const f = K.mesh(new THREE.PlaneGeometry(400, 820), K.mat(0xb3ada0, {kind: 'concrete'}), [0, FLOOR, 397], {shadow: false}); f.rotation.x = -Math.PI / 2; K.mesh(joints, K.mat(0x6f6a60, {kind: 'concrete'}), [0, FLOOR + 0.001, 0], {shadow: false});
		K.box([90, 9.4, 0.6], K.mat(0xb39c8a, {kind: 'brick', relief: 0.5}), [0, FLOOR + 4.7, -13]); K.box([90, 1.1, 0.16], K.mat(0x8d877c, {kind: 'stone'}), [0, FLOOR + 0.55, -12.66]); K.mesh(soft(90, 0.34, 1, 0, 0, 0, 0.06), K.mat(0xbdb5a5, {kind: 'stone'}), [0, FLOOR + 9.55, -13]);
		// One pipe carries the cable to all the wall boxes.
		const p = K.mesh(new THREE.CylinderGeometry(0.1, 0.1, 80, 20), K.mat(0x9aa0a3, {kind: 'metal'}), [0, 6.35, -12.55]); p.rotation.z = Math.PI / 2; for (const x of [-14.2, -8.6, 8.6, 14.2]) { const q = K.mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.8, 16), K.mat(0x9aa0a3, {kind: 'metal'}), [x, 5.95, -12.5]); q.receiveShadow = true; }
		for (const [x, c, l] of [[-14.2, 0x9c3f2c, ON], [-8.6, 0x2f5f92, 0xe0a81e], [8.6, 0xb07a1c, ON], [14.2, 0x4f4180, ON]]) { bike(x, -10, c); charger(x, l); K.mesh(hoop, K.mat(0x9aa0a3, {kind: 'steel'}), [x, FLOOR, -10.7]); }
		[[-15, 5], [-7.8, 4.5], [-1, 5.1], [6.2, 4.6], [13.5, 5.2]].forEach(([x, k], i) => { const t = K.tree(x, -19 - (i % 2) * 3, k); t.position.y = FLOOR + 1; t.traverse((o) => { o.castShadow = false; }); }); };
	// Seen straight from the front with almost no perspective: equal heights are equal on the screen.
	W.front = (box = [[-5.1, -0.5, 0], [5.1, 7.9, 1]], sec = 0) => { S.camera.near = 8; return K.front(box, {dir: [0, 0.06, 1], sec}); };
	// The case: a base on rubber feet, two side rails, a back plate, a lid with a handle and two contacts. The cells fill exactly the height 0 to H between them.
	const G = {case: join([soft(WID + 0.5, 0.34, DEP + 0.4, 0, -0.17, 0, 0.09, 4), soft(WID + 0.5, 0.3, DEP + 0.4, 0, H + 0.15, 0, 0.09, 4), ...[-1, 1].map((d) => soft(0.17, H, DEP + 0.16, d * (WID / 2 + 0.105), H / 2, 0, 0.03)), new THREE.BoxGeometry(WID, H, 0.06).translate(0, H / 2, -DEP / 2 - 0.05)]),
		rub: join([...[-1, 1].flatMap((d) => [-1, 1].map((e) => new THREE.CylinderGeometry(0.17, 0.2, 0.18, 24).translate(d * 1.15, -0.42, e * 0.55))), tube([[-0.62, H + 0.3, 0], [-0.6, H + 0.52, 0], [-0.42, H + 0.64, 0], [0.42, H + 0.64, 0], [0.6, H + 0.52, 0], [0.62, H + 0.3, 0]], 0.075, 40)]),
		steel: join([...[-1, 1].map((d) => new THREE.CylinderGeometry(0.13, 0.13, 0.14, 24).translate(d * 1.12, H + 0.36, 0)), ...[-1, 1].flatMap((d) => [-0.17, H + 0.15].map((y) => new THREE.CylinderGeometry(0.06, 0.06, 0.04, 6).rotateX(Math.PI / 2).translate(d * (WID / 2 + 0.06), y, DEP / 2 + 0.21)))])};
	const cutMat = K.mat(0x23272d, {kind: 'plastic'}), cellMat = (on) => { const m = K.mat(on ? ON : OFF, {kind: 'plastic'}); if (on) { m.emissive.set(0x0c6a38); m.emissiveIntensity = 0.4; } return m; };
	// A battery with n cells, k charged.
	W.bat = (x, n, k) => {
		const g = K.group([x, 0, 0]); K.mesh(G.case, K.mat(0x2b3036, {kind: 'metal', metalness: 0}), [0, 0, 0], {parent: g}); K.mesh(G.rub, K.mat(0x17191c, {kind: 'rubber'}), [0, 0, 0], {parent: g}); K.mesh(G.steel, K.mat(0xb7bcbf, {kind: 'steel'}), [0, 0, 0], {parent: g}); g.cells = []; g.cuts = []; g.x = x;
		g.set = (m, j) => { [...g.cells, ...g.cuts].forEach((o) => { g.remove(o); o.geometry.dispose(); }); g.n = m; g.k = j; g.cells = Array.from({length: m}, (_, i) => { const c = K.mesh(m > 20 ? new THREE.BoxGeometry(WID, H / m, DEP) : soft(WID, H / m, DEP, 0, 0, 0, 0.05), cellMat(i < j), [0, H * (i + 0.5) / m, 0], {parent: g, shadow: false}); c.on = i < j; return c; }); g.cuts = Array.from({length: m - 1}, (_, i) => K.box([WID + 0.02, m > 20 ? 0.035 : 0.07, DEP + 0.03], cutMat, [0, H * (i + 1) / m, 0], {parent: g, shadow: false})); return g; };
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
