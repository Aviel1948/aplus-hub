// h4-tens: cartons of pencils on a quay. A load = stacks of exactly 10 cartons; a carton = packs side by side; a pack shows all its pencils (10 × 10 ends).
// So one column of a stack is 10 packs of 100 = 1,000 pencils, and (stacks × packs in a carton) counts the columns.
import {makeKit} from '../../js/kit.js';
const PW = 1, PH = 0.72, PD = 1.3, STEP = 0.8, GAP = 0.9, TENS = 10, DIR = [0.16, 0.2, 1];
export async function setup(S) {
	const K = makeKit(S), {THREE} = S, W = {K}; S.sun.position.set(-7, 14, 14); Object.assign(S.sun.shadow.camera, {left: -22, right: 22, top: 20, bottom: -12, far: 60}); S.sun.shadow.camera.updateProjectionMatrix();
	// The ends of the pencils in one pack: cols × rows of them. n = how many were really drawn.
	const ends = (cols, rows, wrap, lead) => { const c = document.createElement('canvas'); c.width = 400; c.height = 288; const g = c.getContext('2d'), m = 14, dx = (400 - 2 * m) / cols, dy = (288 - 2 * m) / rows, r = Math.min(dx, dy) * 0.48; g.fillStyle = wrap; g.fillRect(0, 0, 400, 288); let n = 0;
		for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const x = m + (i + 0.5) * dx, y = m + (j + 0.5) * dy; for (const [f, q] of [[lead, 1], ['#f6dcae', 0.6], ['#39405a', 0.28]]) { g.fillStyle = f; g.beginPath(); g.arc(x, y, r * q, 0, 7); g.fill(); } n++; }
		const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return {t, n}; };
	const face = {}; for (const [k, c, r, lead] of [[100, 10, 10, '#2f7fe0'], [10, 5, 2, '#2f9e6b']]) { const a = ends(c, r, '#dcebfa', lead), b = ends(c, r, '#FFC928', lead), six = (s, t) => [s, s, s, s, K.mat(0xffffff, {map: t}), s]; face[k] = {n: a.n, plain: six(K.mat(0xf1e7d3), a.t), hi: six(K.mat(0xf0b91c), b.t)}; }
	const packGeo = new THREE.BoxGeometry(PW - 0.06, PH, PD), card = K.mat(0xb98a55);
	W.hi = (g) => face[g.unit].hi;
	W.room = () => { K.start(); K.ground(0xc8ccd2, 400); K.box([400, 1.2, 1], 0x9aa1ad, [0, -0.35, -9]); const sea = K.ground(0x5fb2d6, 500, 0.02); sea.position.z = -260;
		// A cargo ship and a crane far behind, kept pale.
		const hull = K.poly([[-19, 0], [17, 0], [21, 5], [-21, 5]], 0x7f93b8, {depth: 6}); hull.position.set(-4, 0.2, -46); K.box([6, 7, 5], 0xf2f4f8, [-18, 8.6, -43]); for (let i = 0; i < 6; i++) for (let j = 0; j < 1 + (i * 7) % 3; j++) K.box([4.2, 2, 4], [0xe4a886, 0x9fc3e6, 0xe9d08c, 0xa9cfae][(i + j) % 4], [-10.5 + i * 4.5, 6.2 + j * 2.05, -43]);
		for (const x of [15, 20]) K.add(K.bar([x, 0, -22], [17.5, 17, -22], 0xe0a070, 0.3)); K.add(K.bar([8, 16, -22], [27, 16, -22], 0xe0a070, 0.35)); K.add(K.bar([10, 16, -22], [10, 10, -22], 0x8790a3, 0.08));
		for (const x of [-16, -8, 8, 16]) K.cyl(0.35, 1, 0x4c5670, [x, 0.6, -8.2], {r2: 0.5}); };
	// stacks × packs; unit = pencils in a pack. g.cols[i] = the packs of one column, bottom first.
	W.load = ([stacks, packs, unit]) => { const g = K.group(), w = packs * PW, full = stacks * w + (stacks - 1) * GAP; Object.assign(g, {cols: [], stacks: [], w: full, h: TENS * STEP, unit, per: face[unit].n});
		for (let s = 0; s < stacks; s++) { const q = new THREE.Group(); q.position.x = -full / 2 + w / 2 + s * (w + GAP); g.add(q); g.stacks.push(q); q.cartons = []; const cols = Array.from({length: packs}, () => []); K.box([w + 0.2, 0.14, PD + 0.3], 0x9b7447, [0, 0.07, 0], {parent: q});
			for (let t = 0; t < TENS; t++) { const c = new THREE.Group(); c.position.y = 0.14 + t * STEP; q.add(c); q.cartons.push(c); K.box([w + 0.08, 0.06, PD + 0.06], card, [0, 0.03, 0], {parent: c}); for (const e of [-1, 1]) K.box([0.05, PH * 0.6, PD], card, [e * (w / 2 + 0.02), PH * 0.3, 0], {parent: c});
				for (let p = 0; p < packs; p++) { const m = K.mesh(packGeo, face[unit].plain, [(p - (packs - 1) / 2) * PW, 0.06 + PH / 2, 0], {parent: c}); cols[p].push(m); } }
			cols.forEach((a) => { a.x = q.position.x + a[0].position.x; g.cols.push(a); }); }
		g.light = (f) => g.cols.forEach((a, i) => a.forEach((m) => { m.material = f(i) ? face[unit].hi : face[unit].plain; })); return g; };
	W.cam = (g, {top = 1.3, low = 0, ...o} = {}) => K.fit([[-g.w / 2 - 0.3, -low, -PD / 2], [g.w / 2 + 0.3, g.h + top, PD / 2]], {dir: DIR, ...o});
	W.top = (g, y = 0.75) => g.h + y; W.num = (n) => n.toLocaleString('en-US');
	return W;
}
export function cover(S, W) { W.room(); const g = W.load([3, 4, 100]); W.cam(g, {top: 0.2}); }
async function thousand(S, W) {
	const {K} = W; W.room(); const g = W.load([3, 4, 100]), x = g.stacks[0].position.x, c = g.cols[3]; W.g = g; W.cam(g, {low: 0.9}); await S.wait(4);
	// Close up: one pack, one carton, one stack, then all of it.
	const only = (n) => c.forEach((p, t) => { if (t < n) p.material = W.hi(g); }); only(1);
	await K.fit([[x - 2.5, -0.8, -0.6], [x + 2.5, 2.4, 0.9]], {dir: DIR, sec: 1.2}); let l = K.label('100', [c.x, -0.1, 1.2], 'y big'); await S.wait(1.6); l.remove(); g.cols.slice(0, 4).forEach((a) => { a[0].material = W.hi(g); }); S.sfx('tok'); l = K.label(K.ltr('4 × 100 = 400'), [x, -0.1, 1.2], 'y big'); await S.wait(1.9); l.remove(); g.light(() => false); only(1);
	await K.fit([[x - 3.4, 0, -0.6], [x + 3.4, g.h + 1.2, 0.7]], {dir: DIR, sec: 1.1}); l = K.label('10 קרטונים', [x, W.top(g, 0.6), 0]); await S.wait(1.6); for (let n = 2; n <= 10; n++) { only(n); S.sfx('tok'); await S.wait(0.17); } l.remove(); l = K.label(K.ltr('10 × 100 = 1,000'), [x, W.top(g, 0.6), 0], 'y big'); await S.wait(3.2); l.remove();
	await W.cam(g, {low: 0.9, sec: 1.2}); for (let i = 0; i < g.cols.length; i++) { g.light((k) => k <= i); if (innerWidth > 700 || i % 4 === 3) K.label(`${i + 1}`, [g.cols[i].x, -0.55, PD / 2], 'num'); S.sfx('tok'); await S.wait(0.3); } await S.wait(0.7); K.label(K.ltr('12 × 1,000 = 12,000'), [0, W.top(g), 0], 'y big');
}
async function zero(S, W) {
	const {K} = W; W.room(); const g = W.load([5, 4, 100]); W.g = g; W.cam(g, {low: 0.9}); await S.wait(4.4); const L = g.stacks.map((q) => K.label(K.ltr('4'), [q.position.x, -0.6, PD / 2], 'num')); await S.wait(2.6); g.light(() => true); S.sfx('tok'); let l = K.label(K.ltr('20 × 1,000 = 20,000'), [0, W.top(g), 0], 'y big');
	await S.wait(5); g.light((i) => i < 2); S.sfx('tok'); l.remove(); l = K.label(K.ltr('2,000'), [g.cols[0].x + 0.5, W.top(g), 0], 'bad'); await S.wait(5.4); l.remove(); g.light(() => true); L.forEach((x) => x.remove()); K.label(K.ltr('5 × 4 = 20'), [0, -0.6, PD / 2], 'num'); K.label(K.ltr('20 × 1,000 = 20,000'), [0, W.top(g), 0], 'y big');
}
export const teach = [thousand, zero];
export function notes(S, W) { W.room(); const g = W.load([3, 4, 100]); g.light((i) => i === 0); W.cam(g); W.K.label('1,000', [g.cols[0].x, W.top(g, 0.5), 0], 'y num'); }
export function example(S, W) { W.room(); const g = W.g = W.load([4, 2, 100]); W.cam(g); }
export function view(S, W, ui, it) { W.room(); const g = W.g = W.load(it.load); W.cam(g, {low: 0.9}); W.tags = []; return true; }
// Help: one column, and what is in it. Counting the columns stays for the pupil.
const column = (S, W, ui, it) => { if (it.flat) return; const g = W.g; W.tags.forEach((l) => l.remove()); g.light((i) => i === 0); W.tags = [W.K.label(W.K.ltr(`10 × ${g.unit} = ${W.num(10 * g.unit)}`), [g.cols[0].x + Math.min(1.6, g.w / 2), W.top(g), 0], 'y')]; };
export const hint = column;
export const wrong = column;
export async function after(S, W, ui, it) {
	if (it.flat) return; const g = W.g, n = g.cols.length, one = 10 * g.unit; W.tags.forEach((l) => l.remove()); W.tags = [];
	for (let i = 0; i < n; i++) { g.light((k) => k <= i); if (n <= 9 || i % it.load[1] === it.load[1] - 1) W.K.label(`${i + 1}`, [g.cols[i].x, -0.6, PD / 2], 'num'); await S.wait(0.12); } W.K.label(W.K.ltr(`${n} × ${W.num(one)} = ${W.num(n * one)}`), [0, W.top(g), 0], 'y big');
}
export function end(S, W) { cover(S, W); }
// Counted from the meshes: packs that stand in the load, cartons in a stack, packs in a column, pencil ends drawn on a pack.
export function probe(S, W) {
	const r = []; for (const [name, L, cartons, all] of [['lesson', [3, 4, 100], 30, 12000], ['zero', [5, 4, 100], 50, 20000], ['example', [4, 2, 100], 40, 8000], ['markers', [2, 3, 10], 20, 600], ['sixty', [6, 3, 100], 60, 18000], ['twin', [7, 2, 100], 70, 14000]]) { W.room(); const g = W.load(L); let packs = 0; g.traverse((m) => { if (Array.isArray(m.material)) packs++; }); r.push([`${name} cartons`, g.stacks.reduce((n, q) => n + q.cartons.length, 0), cartons], [`${name} pencils`, packs * g.per, all], [`${name} in a column`, g.cols[0].length * g.per, 10 * L[2]]); }
	W.room(); const g = W.load([3, 4, 100]), x = g.cols[0].map((m) => m.getWorldPosition(new S.THREE.Vector3()).x); r.push(['column is straight', Math.max(...x) - Math.min(...x), 0], ['two thousand = 2 columns', 2000 / (g.cols[0].length * g.per), 2]); return r;
}
