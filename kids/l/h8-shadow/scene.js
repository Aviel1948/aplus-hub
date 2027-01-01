// h8-shadow: a school yard. 1 unit = 1 m. The sun shines exactly along +x, so the light's own shadows are the shadows we measure.
// Orange = height, blue = shadow, yellow = sun and its rays, red = a wrong shape.
import {makeKit, C as COL} from '../../js/kit.js';
const HI = COL.orange, SH = COL.blue, RAY = COL.yellow, INK = COL.ink, BAD = COL.red, TREE = 8, STICK = 2, SX = -6, CX = 2, RS = 12, deg = (a) => a * 180 / Math.PI;
const fmt = (v) => `${Math.round(v * 100) / 100}`;
export async function setup(S) {
	const K = makeKit(S), {THREE} = S, W = {K, S}, V = (a) => new THREE.Vector3(...a);
	const start0 = K.start, front0 = K.front; K.start = () => { S.camera.near = 1; start0(); }; K.front = (b, o) => { S.camera.near = 25; return front0(b, o); }; // straight pictures are taken from far away
	Object.assign(S.sun.shadow.camera, {left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 120}); S.sun.shadow.camera.updateProjectionMatrix(); S.sun.shadow.mapSize.set(4096, 4096); S.sun.shadow.bias = -0.0008; S.scene.add(S.sun.target); S.hemi.intensity = 1.5; S.sun.intensity = 2.4;
	// s = shadow length of one metre. The light comes from the left, in the plane of the picture.
	W.light = (s) => { W.s = s; const a = Math.atan2(1, s), d = 50; S.sun.target.position.set(4, 0, 0); S.sun.position.set(4 - d * Math.cos(a), d * Math.sin(a), 0); };
	W.yard = ({front = true, x = 4} = {}) => {
		K.start(); K.ground(0xb9d49a, 2400); const wall = 0xe8d8bd; K.box([46, 7, 6], wall, [x + 6, 3.5, -34]); K.box([46.6, 0.5, 6.6], 0xb56b4a, [x + 6, 7.2, -34]); for (let i = 0; i < 9; i++) for (const y of [2, 4.9]) K.box([2.6, 1.5, 0.2], 0x7fa9c9, [x - 13 + i * 4.8, y, -30.95], {shadow: false});
		for (const [tx, tz, s] of [[-26, -24, 2.6], [-31, -30, 3.2], [38, -26, 2.9], [44, -31, 3.3]]) K.tree(tx + x, tz, s, 0x6fae5e);
		if (front) { K.box([400, 30, 0.2], 0xb58d5f, [x, -15.3, 5], {shadow: false}); K.box([400, 0.45, 0.22], 0x86b562, [x, -0.24, 5], {shadow: false}); } return W;
	};
	// A cypress whose tip is exactly h high.
	W.cypress = (h, x, z = 0) => { const g = K.group([x, 0, z]); K.cyl(0.17, 1, 0x7c5a3c, [0, 0.5, 0], {parent: g}); const P = [[0.02, 0.6], [0.55, 0.9], [0.85, 2], [0.92, 3.2], [0.78, 4.7], [0.5, 6.3], [0.2, 7.5], [0, 8]].map(([r, y]) => new THREE.Vector2(r, y * h / 8)); const m = new THREE.Mesh(new THREE.LatheGeometry(P, 28), K.mat(0x3f7f55, {flatShading: true, roughness: 1})); m.castShadow = true; g.add(m); g.h = h; return g; };
	W.stick = (h, x, z = 0) => { const g = K.group([x, 0, z]), n = 8; for (let i = 0; i < n; i++) K.cyl(0.07, h / n, i % 2 ? 0xffffff : 0xd2453b, [0, (i + 0.5) * h / n, 0], {parent: g}); g.h = h; return g; };
	W.flag = (h, x, z = 0) => { const g = K.group([x, 0, z]); K.cyl(0.09, h, 0xe9edf5, [0, h / 2, 0], {parent: g}); K.box([1.7, 1.1, 0.03], 0x2f7fe0, [0.95, h - 0.75, 0], {parent: g}); g.h = h; return g; };
	W.lamp = (h, x, z = 0) => { const g = K.group([x, 0, z]); K.cyl(0.1, h - 0.3, 0x55617b, [0, (h - 0.3) / 2, 0], {parent: g}); K.cyl(0.42, 0.3, 0xffe7a3, [0, h - 0.15, 0], {parent: g, r2: 0.1}); g.h = h; return g; };
	W.rod = (color, r = 0.07) => { const m = K.mesh(new THREE.CylinderGeometry(r, r, 1, 12), new THREE.MeshBasicMaterial({color, toneMapped: false}), [0, 0, 0], {shadow: false}); m.set = (a, b) => { const A = V(a), B = V(b), L = A.distanceTo(B); m.visible = L > 0.005; m.len = L; if (!m.visible) return m; m.scale.set(1, L, 1); m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); return m; }; return m; };
	// The triangle height – shadow – ray. Base at x, tip of the shadow at x + sh.
	W.tri = (x, h, sh, {z = 1.3, r = 0.08, fill = 0.25, angle = true, ext = 2.5, hc = HI, sc = SH, rc = RAY} = {}) => {
		const g = {a: W.rod(hc, r), b: W.rod(sc, r), c: W.rod(rc, r * 0.75), f: K.mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({color: rc, transparent: true, opacity: fill, side: THREE.DoubleSide, depthWrite: false, toneMapped: false}), [0, 0, 0], {shadow: false})};
		g.set = (X, H, D) => { [g.x, g.h, g.sh] = [X, H, D]; g.a.set([X, 0, z], [X, H, z]); g.b.set([X, 0.02, z], [X + D, 0.02, z]); const L = Math.hypot(H, D) || 1; g.c.set([X + D, 0, z], [X - ext * D / L, H + ext * H / L, z]); g.f.geometry.setAttribute('position', new THREE.Float32BufferAttribute([X, 0, z - 0.3, X + D, 0, z - 0.3, X, H, z - 0.3], 3)); g.f.geometry.computeBoundingSphere(); [g.q, g.w].forEach((o) => o && K.drop(o)); g.w = K.right([X, 0, z], [1, 0, 0], [0, 1, 0], Math.min(0.4, H * 0.25), INK, 0.025); g.q = angle && D > 0.3 ? K.arc([X + D, 0, z], Math.min(1.5, D * 0.42), 180 - deg(Math.atan2(H, D)), 180, INK, 0.05) : null;
			if (g.lh) g.lh.pos.set(X - 1, H / 2, z); if (g.ls) g.ls.pos.set(X + D / 2, -0.75, z); return g; };
		g.labels = (a, b) => { if (a != null) { g.lh ??= K.label('', [x - 1, h / 2, z], ''); g.lh.set(a); g.lh.el.style.cssText += ';background:#ffd9b5'; } if (b != null) { g.ls ??= K.label('', [x + sh / 2, -0.75, z], ''); g.ls.set(b); g.ls.el.style.cssText += ';background:#2f7fe0;color:#fff'; } g.set(g.x, g.h, g.sh); return g; };
		return g.set(x, h, sh);
	};
	W.sunBall = () => { const g = K.group([0, 0, 1]); K.ball(0.75, new THREE.MeshBasicMaterial({color: RAY, toneMapped: false}), [0, 0, 0], {parent: g, shadow: false}); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, r = K.box([0.5, 0.13, 0.1], new THREE.MeshBasicMaterial({color: 0xffb400, toneMapped: false}), [Math.cos(a) * 1.15, Math.sin(a) * 1.15, 0], {parent: g, shadow: false}); r.rotation.z = a; } g.to = (s) => { const a = Math.atan2(1, s); g.position.set(CX - RS * Math.cos(a), RS * Math.sin(a), 1); }; return g; };
	return W;
}
const BOX = [[-10.4, -1.3, 0], [17.4, 12.4, 0]], T1 = [[-8.2, -1.5, 0], [13.4, 9.6, 0]];
// The cypress and the stick, straight from the front. m = metres of the stick's shadow.
const pairUp = (W, m = 3, {labels = true, box = T1, tree = true} = {}) => { W.yard(); const s = m / STICK; W.light(s); W.tr = W.cypress(TREE, 0); W.st = W.stick(STICK, SX); W.A = W.tri(SX, STICK, m); W.B = tree ? W.tri(0, TREE, TREE * s) : null; if (labels) { W.A.labels('2 מ׳', `${fmt(m)} מ׳`); W.B?.labels('?', `${fmt(TREE * s)} מ׳`); } W.K.front(box); };
export function cover(S, W) { W.yard({front: false}); W.light(1.5); W.cypress(TREE, 0); W.stick(STICK, 2, 5); W.K.person(0.9, 5.2, 1.6, COL.orange); W.K.fit([[-1.5, 0, -1], [12, 8.4, 6]], {dir: [0.32, 0.42, 1]}); }
export async function hook(S, W) {
	const {K} = W; W.yard({front: false}); W.light(0.62); W.cypress(TREE, 0); W.stick(STICK, 1, 5.5); K.person(-0.2, 5.8, 1.6, COL.orange); K.fit([[-2, 0, -1], [12.6, 8.3, 7.6]], {dir: [0.2, 0.5, 1]}); await S.wait(2.6); await S.anim(3, (t) => W.light(0.62 + 0.88 * t)); await S.wait(0.4);
	K.dim([0, 0.06, 1.3], [12, 0.06, 1.3], '12 מ׳', {color: SH, side: [0, 0, 1], off: [0, 0, 0.9], r: 0.05}); await S.wait(2.4); K.dim([0.55, 0, 5.5], [0.55, 2, 5.5], '2 מ׳', {color: HI, side: [1, 0, 0], off: [2, 0.5, 0], r: 0.04}); await S.wait(1.4); K.dim([1, 0.06, 6.2], [4, 0.06, 6.2], '3 מ׳', {color: SH, side: [0, 0, 1], off: [0, 0, 0.9], r: 0.05});
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export async function lab(S, W, ui) {
	const {K, C} = W, hid = () => new S.THREE.MeshBasicMaterial({visible: false}), ar = (a, b) => K.add(K.arrow(a, b, INK, 0.08));
	// 1. Move the sun: both shadows change, their quotient does not.
	pairUp(W, 2.4, {labels: false, box: BOX}); const sun = W.sunBall(), a0 = K.arc([CX, 0, 0.5], RS, 180 - deg(Math.atan2(1, 0.5)), 180 - deg(Math.atan2(1, 2)), 0xffffff, 0.06); W.sun = sun; let m = 2.4, lo = 2.4, hi = 2.4, held = false; const grab = K.ball(2, hid(), [0, 0, 1]);
	const put = (v) => { m = v; lo = Math.min(lo, v); hi = Math.max(hi, v); W.light(v / 2); W.A.set(SX, STICK, v); W.B.set(0, TREE, 4 * v); sun.to(v / 2); grab.position.copy(sun.position); const q = Math.round(m * 10) / 10; ui.read([['צל המוט', `${fmt(q)} מ׳`], ['צל העץ', `${fmt(4 * q)} מ׳`], ['צל העץ חלקי צל המוט', '4', lo < 1.5 && hi > 3.5]]); }; ui.instr(C.lab.a.t, C.lab.a); put(2.4); const p = sun.position, ar1 = ar([p.x - 2.1, p.y - 0.6, 1], [p.x - 3.4, p.y - 2.4, 1]), ar2 = ar([p.x + 0.6, p.y + 1.6, 1], [p.x + 2.4, p.y + 2.5, 1]);
	let stop = ui.drag([grab, sun], {normal: [0, 0, 1], at: [0, 0, 1], start: () => { held = true; K.drop(ar1); K.drop(ar2); }, on: (q) => { const v = clamp(Math.round(20 * Math.max(0, CX - q.x) / Math.max(0.5, q.y)) / 10, 1, 4); if (v !== m) put(v); }, end: () => { held = false; }}); await ui.until(() => lo < 1.5 && hi > 3.5 && !held, () => { K.drop(ar1); K.drop(ar2); put(1); put(4); }); stop(); S.sfx('good'); K.drop(a0); const m0 = m; await S.anim(1.2, (t) => put(t === 1 ? 3 : m0 + (3 - m0) * t)); K.drop(sun); await S.wait(0.3);
	// 2. Walk the stick until both shadows end at the same point.
	pairUp(W, 3); let x = SX; held = false; const g2 = K.box([3.4, 4.4, 0.5], hid(), [SX, 1.6, 1.6]); let ar3 = ar([SX + 0.8, 3.1, 2], [SX + 3, 3.1, 2]), dx = 0; const walk = (v) => { v = clamp(Math.round(v * 2) / 2, SX, 9); if (v === x) return; x = v; W.st.position.x = x; g2.position.x = x; W.A.set(x, STICK, 3); W.B.labels('?', '12 מ׳'); if (x === 9) S.sfx('good'); rd(); }, rd = () => ui.read([['קצה הצל של המוט', x + 3 < 0 ? `${fmt(-3 - x)} מ׳ לפני העץ` : x === -3 ? 'ליד העץ' : `${fmt(x + 3)} מ׳ אחרי העץ`, x === 9], ['קצה הצל של העץ', '12 מ׳ אחרי העץ']]); W.st.position.z = 1; W.A.ls.hide(); W.A.lh.hide(); rd(); ui.instr(C.lab.b.t, C.lab.b);
	stop = ui.drag([g2, W.st], {normal: [0, 0, 1], at: [0, 0, 1.6], start: (_, q) => { held = true; K.drop(ar3); dx = x - (q?.x ?? 0); }, on: (q) => walk(q.x + dx), end: () => { held = false; }}); await ui.until(() => x === 9 && !held, () => { K.drop(ar3); walk(9); }); stop(); K.drop(g2); await S.wait(1);
	// 3. Enlarge the stick's triangle from the shared tip until it covers the tree's triangle.
	let k = 1; held = false; const ball = K.ball(0.3, new S.THREE.MeshBasicMaterial({color: INK}), [9, 2, 2]), pad = K.ball(1.5, hid(), [9, 2, 2]), G = W.tri(9, 2, 3, {z: 1.8, r: 0.1, fill: 0.45, ext: 0}), marks = {}; const show = () => ui.read([['הגדלנו פי', fmt(k)], ['הצל', `${fmt(3 * k)} מ׳`], ['הגובה', `${fmt(2 * k)} מ׳`, k === 4]]), grow = (v) => { v = clamp(Math.round(v * 10) / 10, 1, 4); for (const n of [2, 3, 4]) if (Math.abs(v - n) < 0.14) v = n; if (v === k) return; k = v; G.set(12 - 3 * k, 2 * k, 3 * k); ball.position.set(12 - 3 * k, 2 * k, 2); pad.position.copy(ball.position); if (Number.isInteger(k) && !marks[k]) { marks[k] = K.line([[12 - 3 * k, 0, 1.7], [12 - 3 * k, 2 * k, 1.7]], HI, 0.05); S.sfx(k === 4 ? 'good' : 'tok'); } show(); }; show(); ui.instr(C.lab.c.t, C.lab.c); ar3 = ar([8.7, 2.9, 2], [6.4, 4.5, 2]);
	stop = ui.drag([pad, ball], {normal: [0, 0, 1], at: [0, 0, 2], start: () => { held = true; K.drop(ar3); }, on: (q) => grow((12 - q.x) / 3), end: () => { held = false; }}); await ui.until(() => k === 4 && !held, () => { K.drop(ar3); grow(4); }); stop(); W.B.labels('8 מ׳', null); W.G = G; await S.wait(0.5); await ui.button('מה גילינו?');
}
// 1: parallel rays make equal angles; with the right angle, the triangles are similar.
async function same(S, W) {
	const {K} = W; pairUp(W, 3); const z = 0.9; await S.wait(1); const tips = [0.8, 4.5, 8.3], rays = tips.map(() => W.rod(RAY, 0.045)); await S.anim(1.2, (t) => rays.forEach((r, i) => r.set([tips[i] - 12.9 * (1 - t), 8.6 * (1 - t), z], [tips[i] - 12.9, 8.6, z]))); await S.wait(1.6);
	const a = K.ltr(`≈${Math.round(deg(Math.atan2(2, 3)))}°`); for (const x of [SX + 3, 12]) { const o = K.arc([x, 0, 1.7], 1.25, 180 - deg(Math.atan2(2, 3)), 180, COL.violet, 0.09); S.sfx('tok'); await S.wait(0.5); } K.label(`${a}`, [SX + 4.1, 0.45, 2], '').el.style.fontSize = '17px'; K.label(`${a}`, [9.7, 0.55, 2], '').el.style.fontSize = '17px'; await S.wait(1.4); for (const x of [SX, 0]) K.right([x, 0, 1.7], [1, 0, 0], [0, 1, 0], 0.5, COL.violet, 0.06); S.sfx('tok');
}
// 2: the same multiple on every side.
async function ratio(S, W) {
	const {K} = W; pairUp(W, 3); await S.wait(1.8); const G = W.tri(0, 2, 3, {z: 1.7, r: 0.1, fill: 0.45, ext: 0, angle: false}); await S.wait(0.6); for (let i = 0; i < 4; i++) { K.line([[i * 3, 0.02, 1.9], [i * 3 + 2.9, 0.02, 1.9]], i % 2 ? 0x8fbdf5 : SH, 0.13); S.sfx('tok'); await S.wait(0.45); } K.label(K.ltr('12 : 3 = 4'), [7.5, 6.6, 2], 'y big'); await S.wait(1.6); await S.anim(2, (t) => G.set(0, 2 + 6 * t, 3 + 9 * t)); for (let i = 0; i < 4; i++) { K.line([[0, i * 2, 1.9], [0, i * 2 + 1.9, 1.9]], i % 2 ? 0xffb877 : HI, 0.13); S.sfx('tok'); await S.wait(0.35); } W.B.labels('8 מ׳', null); K.label(K.ltr('2 · 4 = 8'), [7.5, 5, 2], 'y big');
}
// 3: adding the same length changes the shape.
async function adding(S, W) {
	const {K} = W; W.yard(); W.light(1.5); W.stick(STICK, SX); W.cypress(TREE, 0); W.tri(SX, 2, 3).labels('2 מ׳', '3 מ׳'); const R = W.tri(0, 2, 3, {z: 1.8, hc: BAD, rc: BAD, ext: 0, fill: 0.2}); K.front([[-8.2, -1.5, 0], [13.4, 12, 0]]); await S.wait(2.2); await S.anim(2, (t) => R.set(0, 2 + 9 * t, 3 + 9 * t)); K.label('11 מ׳', [-0.95, 9.6, 2], 'bad'); K.label('12 מ׳', [6, -0.75, 2], '').el.style.cssText += ';background:#2f7fe0;color:#fff'; await S.wait(1); K.label(K.ltr(`≈${Math.round(deg(Math.atan2(11, 12)))}°`), [9.85, 0.75, 2], 'bad'); K.label(K.ltr(`≈${Math.round(deg(Math.atan2(2, 3)))}°`), [SX + 4.1, 0.45, 2], '').el.style.fontSize = '17px'; await S.wait(1.8); const G = W.tri(0, 8, 12, {z: 2.2}); G.f.material.opacity = 0.35; S.sfx('good'); K.label('כפול 4: 8 מ׳', [8, 7.6, 2.4], 'y big');
}
export const teach = [same, ratio, adding];
export function notes(S, W) { pairUp(W, 3); W.B.labels('8 מ׳', null); }
const flagScene = (W) => { W.yard(); W.light(2 / 1.5); W.flag(9, 0); W.stick(1.5, -4.5); W.A = W.tri(-4.5, 1.5, 2).labels('1.5 מ׳', '2 מ׳'); W.A.lh.pos.x = -5.9; W.B = W.tri(0, 9, 12).labels('?', '12 מ׳'); W.K.front([[-6.8, -1.5, 0], [13, 10.3, 0]]); };
export function example(S, W) { flagScene(W); }
export function view(S, W, ui, it) {
	W.shown = false; const {K} = W;
	if (it.see === 'flag') { flagScene(W); return true; }
	if (it.see === 'noon') { W.yard(); W.light(0.5); W.cypress(TREE, 0); W.stick(STICK, -4); W.A = W.tri(-4, 2, 1).labels('2 מ׳', '1 מ׳'); W.B = W.tri(0, 8, 4, {fill: 0}).labels('8 מ׳', '?'); W.B.lh.pos.x = -0.95; K.front([[-5.6, -1.5, 0], [6, 9.8, 0]]); return true; }
	if (it.see === 'lamp') { W.yard(); W.light(1 / 1.5); W.lamp(7.5, 0); W.stick(1.5, -3.5); W.A = W.tri(-3.5, 1.5, 1).labels('1.5 מ׳', '1 מ׳'); W.A.lh.pos.x = -4.7; W.B = W.tri(0, 7.5, 5).labels('?', '5 מ׳'); K.front([[-5.7, -1.5, 0], [6.4, 9.2, 0]]); return true; }
	if (it.see === 'add') { pairUp(W, 3, {box: [[-8.2, -1.5, 0], [13.4, 11.6, 0]]}); return true; }
	if (it.see === 'tiles') { pairUp(W, 3, {box: [[-8.2, -1.5, 0], [13.4, 9.4, 0]]}); W.B.labels('8 מ׳', null); return true; }
	return false;
}
// 16 equal copies of the stick's triangle fill the tree's triangle.
W_tiles.list = (k = 4, w = 3, h = 2) => { const L = []; for (let i = 0; i < k; i++) for (let j = 0; i + j < k; j++) { L.push([[i * w, j * h], [(i + 1) * w, j * h], [i * w, (j + 1) * h]]); if (i + j < k - 1) L.push([[(i + 1) * w, (j + 1) * h], [i * w, (j + 1) * h], [(i + 1) * w, j * h]]); } return L; };
function W_tiles(W, n = 99) { return W_tiles.list().slice(0, n).map((p, i) => { const m = W.K.poly(p, new W.S.THREE.MeshBasicMaterial({color: [0xffe08a, 0xffb877][p[0][1] === p[1][1] && p[2][1] > p[0][1] ? 0 : 1], side: 2, toneMapped: false}), {z: 2}); W.K.line([...p, p[0]].map(([x, y]) => [x, y, 2.3]), INK, 0.03); return m; }); }
const show = async (S, W, it, full) => {
	if (!it.see || (W.shown && !full)) return; const {K} = W, first = !W.shown; W.shown = true;
	if (it.see === 'tiles') { if (first && !full) W_tiles(W, 4); if (full) W_tiles(W); return; }
	if (it.see === 'add') { if (first) { const R = W.tri(0, 2, 3, {z: 1.8, hc: BAD, rc: BAD, ext: 0, fill: 0.2}); await S.anim(1.4, (t) => R.set(0, 2 + 9 * t, 3 + 9 * t)); K.label('11 מ׳', [-0.95, 9.6, 2], 'bad'); } if (full) W.B.labels('8 מ׳', null); return; }
	// The small triangle is laid along the big shadow again and again.
	const {A, B} = W, k = Math.round(B.sh / A.sh * 10) / 10; if (first) { if (it.see === 'noon') { for (let i = 0; i < 4; i++) { K.line([[0, i * 2, 1.9], [0, i * 2 + 1.92, 1.9]], i % 2 ? 0xffb877 : HI, 0.13); await S.wait(0.25); } } else for (let i = 0; i < k; i++) { K.line([[i * A.sh, 0.02, 1.9], [(i + 0.96) * A.sh, 0.02, 1.9]], i % 2 ? 0x8fbdf5 : SH, 0.13); await S.wait(0.2); } }
	if (full) { const G = W.tri(0, A.h, A.sh, {z: 1.7, r: 0.1, fill: 0.45, ext: 0, angle: false}); await S.anim(1.2, (t) => G.set(0, A.h + (B.h - A.h) * t, A.sh + (B.sh - A.sh) * t)); if (it.see === 'noon') B.labels(null, '4 מ׳'); else B.labels(`${fmt(B.h)} מ׳`, null); }
};
export const wrong = (S, W, ui, it) => show(S, W, it, false), hint = wrong, after = (S, W, ui, it) => show(S, W, it, true);
export function end(S, W) { cover(S, W); }
// The real light is used: a ray from the sun through the top must meet the ground where the blue bar ends.
export function probe(S, W) {
	const {K} = W, r = [], T = S.THREE, top = (o) => +(new T.Box3().setFromObject(o).max.y).toFixed(3), cast = (o) => { S.sun.updateMatrixWorld(); S.sun.target.updateMatrixWorld(); const d = S.sun.target.position.clone().sub(S.sun.position).normalize(), h = top(o), q = new T.Vector3(o.position.x, h, 0), t = h / -d.y; return +(q.addScaledVector(d, t).x - o.position.x).toFixed(3); };
	pairUp(W, 3); r.push(['tree height', top(W.tr), 8], ['stick height', top(W.st), 2], ['light: tree shadow', cast(W.tr), 12], ['light: stick shadow', cast(W.st), 3], ['blue bar, tree', +W.B.b.len.toFixed(3), 12], ['blue bar, stick', +W.A.b.len.toFixed(3), 3]);
	const ang = (g) => +deg(new T.Vector3(0, 1, 0).applyQuaternion(g.c.quaternion).angleTo(new T.Vector3(-1, 0, 0))).toFixed(3); r.push(['equal angles', ang(W.A), ang(W.B)]);
	for (const m of [1, 2.4, 4]) { W.light(m / 2); r.push([`shadow ratio at ${m}`, +(cast(W.tr) / cast(W.st)).toFixed(3), 4]); } for (const [k, a, b] of [['flag', 2, 12], ['noon', 1, 4], ['lamp', 1, 5]]) { view(S, W, null, {see: k}); r.push([`${k}: same shape`, +(W.B.a.len / W.B.b.len).toFixed(4), +(W.A.a.len / W.A.b.len).toFixed(4)], [`${k}: shadows`, +(W.B.b.len / W.A.b.len).toFixed(3), b / a], [`${k}: light`, +(1 / Math.tan(Math.atan2(S.sun.position.y, 4 - S.sun.position.x))).toFixed(4), +(W.A.b.len / W.A.a.len).toFixed(4)]); }
	W.yard(); const L = W_tiles(W), area = (m) => { const s = K.size(m); return s[0] * s[1] / 2; }; r.push(['tiles', L.length, 16], ['tiles fill the triangle', +L.reduce((a, m) => a + area(m), 0).toFixed(3), 48]); return r;
}
