// h9-square: a community garden. 1 unit = 1 m. The lawn is x × x; what was added is two equal lavender beds and a marigold corner.
// Colours stay the same in every step: green = the square of the first term, violet = the two products, yellow = the square of the second.
import {makeKit, C as COL} from '../../js/kit.js';
const GREEN = 0x62a946, VIOLET = 0xa88be0, PINK = 0xe58fb4, GOLD = 0xffcf45, SOIL = 0x8a6547, H = 0.3;
export async function setup(S) {
	const K = makeKit(S), {THREE} = S, W = {K}, q = new THREE.Object3D(), L = K.ltr; W.L = L;
	Object.assign(S.sun.shadow.camera, {left: -17, right: 17, top: 17, bottom: -17, far: 70}); S.sun.position.set(9, 24, 8); S.sun.shadow.camera.updateProjectionMatrix(); S.sun.shadow.normalBias = 0.05;
	const leaf = new THREE.ConeGeometry(0.13, 0.34, 6), stem = new THREE.ConeGeometry(0.2, 0.3, 8), spike = new THREE.SphereGeometry(0.17, 10, 8).scale(1, 1.7, 1), disc = new THREE.SphereGeometry(0.27, 14, 8).scale(1, 0.5, 1), eye = new THREE.SphereGeometry(0.11, 10, 8);
	const LOOK = {lawn: [GREEN, [[leaf, 0x2f7a2c, 0.12]]], lav: [VIOLET, [[stem, 0x4f8a52, 0.1], [spike, 0x6b3fc0, 0.42]]], rose: [PINK, [[stem, 0x4f8a52, 0.1], [spike, 0xb9356f, 0.36]]], gold: [GOLD, [[stem, 0x4f8a52, 0.1], [disc, 0xf29a12, 0.3], [eye, 0x8a4a12, 0.42]]]};
	// A bed with its corner at [x, z] and size [w, d]; one plant stands in every square metre.
	W.bed = (kind, [x, z], [w, d], {y = 0, plants = true} = {}) => { const g = K.group([x, y, z]), [col, P] = LOOK[kind]; g.kind = kind; g.wd = [w, d]; g.plants = 0; if (w < 0.01 || d < 0.01) return g; g.slab = K.box([w, H, d], col, [w / 2, H / 2, d / 2], {parent: g});
		for (const [a, b] of [[[0, 0], [w, 0]], [[w, 0], [w, d]], [[w, d], [0, d]], [[0, d], [0, 0]]]) g.add(K.bar([a[0], H, a[1]], [b[0], H, b[1]], 0xffffff, 0.035));
		if (plants) { const nx = Math.round(w), nz = Math.round(d); g.plants = nx * nz; for (const [geo, c, py] of P) { const m = new THREE.InstancedMesh(geo.clone(), K.mat(c), nx * nz); let n = 0; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { q.position.set((i + 0.5) * w / nx, H + py, (j + 0.5) * d / nz); q.updateMatrix(); m.setMatrixAt(n++, q.matrix); } m.castShadow = true; m.frustumCulled = false; g.add(m); } } return g; };
	W.room = () => { K.start(); W.token = {}; K.sky('#b9d3ea', '#f6f3ea'); K.ground(0xdccfae, 400); K.mesh(new THREE.PlaneGeometry(400, 90), K.mat(0xa9cc8b, {roughness: 1}), [0, 0.01, -64], {shadow: false}).rotation.x = -Math.PI / 2;
		for (let x = -30; x <= 30; x += 2.5) K.box([0.16, 1.2, 0.16], 0xb98d5f, [x, 0.6, -14]); for (const y of [0.45, 0.95]) K.box([60, 0.13, 0.07], 0xcaa377, [0, y, -14]);
		for (const [x, z, s] of [[-17, -19, 2.3], [-9, -22, 2.8], [4, -20, 2.4], [13, -23, 3], [22, -19, 2.4]]) K.tree(x, z, s); for (const [x, w, h, c] of [[-34, 13, 15, 0xe7ddd0], [-17, 11, 21, 0xd6dbe4], [0, 15, 12, 0xeadfcb], [18, 12, 19, 0xdde3ea], [35, 14, 14, 0xe5d8cc]]) { K.box([w, h, 8], c, [x, h / 2, -58], {shadow: false}); for (let y = 3; y < h - 1; y += 3) K.box([w - 2, 1.1, 0.1], 0x9fb3c8, [x, y, -53.9], {shadow: false}); } };
	// Garden with its back left corner at o: x × x lawn, e to the right, f to the front.
	W.garden = (x, e, f, {o = null, holes = false, other = 'lav', soil = true} = {}) => { const [X, Z] = o ?? [-(x + e) / 2, -(x + f) / 2], r = {o: [X, Z], x, e, f}; if (soil) r.soil = K.box([x + e, 0.06, x + f], SOIL, [X + (x + e) / 2, 0.03, Z + (x + f) / 2]); r.aa = W.bed('lawn', [X, Z], [x, x]); if (!holes) { r.right = W.bed('lav', [X + x, Z], [e, x]); r.front = W.bed(other, [X, Z + x], [x, f]); } r.bb = W.bed('gold', [X + x, Z + x], [e, f]); r.all = [r.aa, r.right, r.front, r.bb].filter(Boolean); return r; };
	W.mark = (g, t, cls = '') => S.label(L(t), [g.wd[0] / 2, 1.1, g.wd[1] / 2], {cls, anchor: g});
	// Side names: split points along the back (b) or the left (l) edge.
	W.sides = (o, xs, zs, {top = true, left = true} = {}) => { const [X, Z] = o; let at = X; if (top) for (const [n, t] of xs) { if (n > 0.01) K.dim([at + 0.06, 0.35, Z - 0.6], [at + n - 0.06, 0.35, Z - 0.6], L(t), {side: [0, 0, 1], off: [0, 0, -0.75], r: 0.05, tick: 0.25}); at += n; } at = Z; if (left) for (const [n, t] of zs) { if (n > 0.01) K.dim([X - 0.6, 0.35, at + 0.06], [X - 0.6, 0.35, at + n - 0.06], L(t), {side: [1, 0, 0], off: [-0.85, 0, 0], r: 0.05, tick: 0.25}); at += n; } };
	// Camera: one smooth way from a view in perspective to a flat one (the lens and the distance change together).
	// A layout change starts its own half-second camera move, which could end on an older frame; so every frame is set once more after it.
	const aim = ({b, d, fov}) => { S.camera.fov = fov; S.camera.updateProjectionMatrix(); K.fit(b, {dir: d}); S.camera.near = Math.max(0.05, S.camera.position.distanceTo(S.target) * 0.3); S.camera.updateProjectionMatrix(); };
	W.see = (b, d = [0.35, 0.8, 1], fov = 40) => { const c = W.cam = {b, d, fov}; aim(c); setTimeout(() => { if (W.cam === c) aim(c); }, 560); };
	W.plan = (b) => W.see(b, [0, 1, 0.0001], 6);
	W.fly = async (b, d = [0, 1, 0.0001], fov = 6, sec = 1.6) => { const A = W.cam, mix = (p, q, t) => p + (q - p) * t, me = W.token; await S.anim(sec, (t) => { if (W.token === me) aim(W.cam = {b: A.b.map((p, i) => p.map((v, j) => mix(v, b[i][j], t))), d: A.d.map((v, i) => mix(v, d[i], t)), fov: Math.exp(mix(Math.log(A.fov), Math.log(fov), t))}); }); if (W.token === me) W.see(b, d, fov); };
	return W;
}
const X = 5, E = 3, FRAME = (o, w, d, m = 1.9, r = 0.5) => [[o[0] - m, 0, o[1] - m], [o[0] + w + r, 0.5, o[1] + d + r]];
export function cover(S, W) { W.room(); const g = W.garden(X, E, E); W.see([[g.o[0] - 0.4, 0, g.o[1]], [g.o[0] + 8.4, 1, g.o[1] + 8]], [0.45, 0.75, 1]); W.K.person(-6.2, -3, 1.7, 0xef7d22); }
export async function hook(S, W) {
	const {K} = W; W.room(); const o = [-4, -4]; W.see([[-5.2, 0, -8.5], [5.2, 1.4, 4.5]], [0.3, 0.62, 1]); W.bed('lawn', o, [X, X]); K.person(-3.6, -9.6, 1.7, 0xef7d22); K.person(-2.3, -9.9, 1.6, 0x2f7fe0);
	await S.wait(1.4); W.sides(o, [[X, 'x']], [[X, 'x']]); await S.wait(3.4); const soil = K.box([1, 0.06, 1], SOIL, [0, 0.03, 0]); S.sfx('tok'); await S.anim(2, (t) => { const s = X + E * t; soil.scale.set(s, 1, s); soil.position.set(o[0] + s / 2, 0.03, o[1] + s / 2); }); W.sides(o, [[X, 'x'], [E, '3']].map(([n, t], i) => (i ? [n, t] : [n, ''])), [[X, ''], [E, '3']]); K.kept.filter((g) => g.label && !g.label.el.textContent).forEach((g) => K.drop(g));
	await S.wait(1.2); await W.fly(FRAME(o, 8, 8), undefined, 6, 1.8);
}
export async function lab(S, W, ui) {
	const {K, C} = W, o = [-8, -4.2], tol = (v) => Math.max(0, Math.min(E, Math.round(v))); W.room(); let e = 0; const lawn = W.bed('lawn', o, [X, X]), F = [[o[0] - 1.7, 0, o[1] - 1.7], [8.7, 0.5, 4.3]]; W.plan(F); W.mark(lawn, 'x²', 'big');
	const soil = K.box([1, 0.06, 1], SOIL, [0, 0.03, 0]), peg = K.group(), hit = K.ball(1.1, K.glass(0xffffff, 0.001), [0, 0.4, 0], {parent: peg, shadow: false}); hit.renderOrder = 9; K.cyl(0.42, 0.5, 0xffffff, [0, 0.5, 0], {parent: peg}); K.cyl(0.2, 0.7, COL.orange, [0, 0.55, 0], {parent: peg});
	let dims = []; const draw = () => { const s = X + e; soil.scale.set(s, 1, s); soil.position.set(o[0] + s / 2, 0.03, o[1] + s / 2); peg.position.set(o[0] + s, 0, o[1] + s); dims.forEach((g) => K.drop(g)); const k = K.kept.length; W.sides(o, [[X, 'x'], [e, `${e}`]], [[X, 'x'], [e, `${e}`]]); dims = K.kept.slice(k); ui.read([['אורך הצלע', e ? `\`x + ${e}\`` : '`x`', e === E]]); }; draw();
	const ar = K.add(K.arrow([o[0] + X + 0.9, 0.5, o[1] + X + 0.9], [o[0] + X + 2.6, 0.5, o[1] + X + 2.6], COL.ink, 0.07));
	ui.instr(C.lab.corner.t, C.lab.corner); let stop = ui.drag([peg], {at: [0, 0.3, 0], on: (p) => { const n = tol(Math.max(p.x - o[0], p.z - o[1]) - X); if (n !== e) { e = n; S.sfx('tok'); draw(); } }}); await ui.until(() => e === E, () => { e = E; draw(); }); stop(); K.drop(peg); K.drop(ar); S.sfx('good'); await S.wait(0.5);
	// Three beds wait on the right; each one fits one place only.
	const home = {gold: [5.2, -4], right: [1.6, -4], front: [1.6, 1.3]}, slot = {gold: [o[0] + X, o[1] + X], right: [o[0] + X, o[1]], front: [o[0], o[1] + X]}, put = {}, P = {gold: W.bed('gold', home.gold, [E, E]), right: W.bed('lav', home.right, [E, X]), front: W.bed('lav', home.front, [X, E])}; W.parts = P;
	W.mark(P.gold, '9', 'big'); W.mark(P.right, '3x', 'big'); W.mark(P.front, '3x', 'big'); K.alpha(P.right, 0.45); K.alpha(P.front, 0.45);
	const tell = () => ui.read([['השטח שכיסינו', `\`${['x²', put.right && '3x', put.front && '3x', put.gold && '9'].filter(Boolean).join(' + ')}\``], ['אדמה חשופה', Object.keys(put).length === 3 ? 'אין' : 'יש', Object.keys(put).length === 3]]);
	const move = (g, to, sec = 0.35) => { const a = g.position.clone(), b = new S.THREE.Vector3(to[0], 0, to[1]); return S.anim(sec, (t) => g.position.lerpVectors(a, b, t)); }, seat = async (n) => { if (put[n]) return; put[n] = true; await move(P[n], slot[n]); S.sfx('tok'); tell(); };
	const carry = (names) => { let d = null; return ui.drag(() => names.filter((n) => !put[n]).map((n) => P[n]), {at: [0, 0.3, 0], start: (g, p) => { d = [g.position.x - p.x, g.position.z - p.z]; }, on: (p, _, g) => { g.position.set(p.x + d[0], 0.6, p.z + d[1]); }, end: (g) => { const n = names.find((k) => P[k] === g), c = (k) => Math.hypot(g.position.x - slot[k][0], g.position.z - slot[k][1]); if (c(n) < 2.2) seat(n); else { move(g, home[n]); } }}); };
	tell(); ui.instr(C.lab.nine.t, C.lab.nine); stop = carry(['gold']); await ui.until(() => put.gold, () => seat('gold')); stop(); await S.wait(1.4); K.alpha(P.right, 1); K.alpha(P.front, 1);
	ui.instr(C.lab.strips.t, C.lab.strips); stop = carry(['right', 'front']); await ui.until(() => put.right && put.front, async () => { await seat('right'); await seat('front'); }); stop(); S.sfx('good'); await S.wait(1.4);
	// Now x changes: the beds grow with it, the corner does not.
	let g = null; const seen = new Set(), build = (x) => { W.room(); W.plan([[-7.4, 0, -8], [6.2, 0.5, 6]]); g = W.garden(x, E, E, {o: [-5.500, -5.500]}); W.g = g; W.sides(g.o, [[x, 'x'], [E, '3']], [[x, 'x'], [E, '3']]); W.mark(g.aa, x > 1 ? `x² = ${x * x}` : '1', x > 1 ? 'big' : ''); W.mark(g.right, `${3 * x}`, x > 1 ? 'big' : ''); W.mark(g.front, `${3 * x}`, x > 1 ? 'big' : ''); W.mark(g.bb, '9', 'y big'); seen.add(x); ui.read([['`x²`', `${x * x}`], ['שתי ערוגות, `2 · 3x`', `${6 * x}`], ['הפינה', '9', true], ['`(x + 3)²`', `${(x + 3) ** 2}`]]); };
	ui.instr(C.lab.grow.t, C.lab.grow); let last = 0; const sl = ui.slider({label: 'הצלע המקורית, `x`', min: 1, max: 8, value: X, fmt: (v) => `${v} מ׳`, onInput: (v) => { if (v !== last) { last = v; build(v); } }});
	await ui.until(() => seen.size >= 4, () => [2, 8, 4, 6].forEach((v) => sl.set(v))); await S.wait(0.8); S.sfx('good'); await ui.button('מה גילינו?');
}
const show = (S, g, sec = 0.6) => { const y = g.position.y; g.visible = true; return S.anim(sec, (t) => { g.position.y = y + 2.2 * (1 - t); }).then(() => S.sfx('tok')); };
async function parts(S, W) {
	W.room(); const g = W.garden(X, 4, 2, {other: 'rose'}), F = FRAME(g.o, 9, 7); [g.right, g.front, g.bb].forEach((b) => { b.visible = false; }); W.see(F, [0.3, 0.7, 1]); W.sides(g.o, [[X, 'x'], [4, '4']], [[X, 'x'], [2, '2']]); await S.wait(2.6); await W.fly(F); await S.wait(1.6);
	W.mark(g.aa, 'x · x = x²', 'big'); await S.wait(1); await show(S, g.right); W.mark(g.right, '4x', 'big'); await S.wait(0.7); await show(S, g.front); W.mark(g.front, '2x', 'big'); await S.wait(0.7); await show(S, g.bb); W.mark(g.bb, '4 · 2 = 8', 'big'); await S.wait(1.6); const box = [[F[0][0], 0, F[0][2]], [F[1][0], 0.5, F[1][2] + 1.3]]; await W.fly(box, undefined, 6, 0.7); W.K.label(W.L('x² + 4x + 2x + 8 = x² + 6x + 8'), [g.o[0] + 4.5, 0.5, g.o[1] + 8], 'y big');
}
async function square(S, W) {
	W.room(); const g = W.garden(X, E, E), F = FRAME(g.o, 8, 8), F2 = [F[0], [F[1][0], 0.5, F[1][2] + 1.3]]; g.right.visible = g.front.visible = false; W.see(F2, [0.3, 0.7, 1]); W.sides(g.o, [[X, 'a'], [E, 'b']], [[X, 'a'], [E, 'b']]); await S.wait(1); await W.fly(F2); W.mark(g.aa, 'a²', 'big'); W.mark(g.bb, 'b²', 'big'); await S.wait(1.6); const l = W.K.label(W.L('a² + b²'), [0, 0.5, g.o[1] + 9], 'bad big'); await S.wait(3.2); l.remove();
	await show(S, g.right); W.mark(g.right, 'ab', 'big'); await S.wait(0.3); await show(S, g.front); W.mark(g.front, 'ab', 'big'); await S.wait(0.5); W.K.label(W.L('(a + b)² = a² + 2ab + b²'), [0, 0.5, g.o[1] + 9], 'y big');
}
// (a − b)²: two see-through covers lie on the square; where they overlap, the corner is taken twice.
const A = 7, B = 2.5;
function covers(W, k) { const {K} = W, o = [-A / 2, -A / 2], g = {o}; g.sq = W.bed('lawn', o, [A, A], {plants: false}); g.v = K.box([B, 0.1, A], K.glass(0x6b3fc0, 0.5), [o[0] + A - B / 2, H + 0.1, 0]); g.h = K.box([A, 0.1, B], K.glass(0x6b3fc0, 0.5), [0, H + 0.25, o[1] + A - B / 2]); g.v.visible = k > 0; g.h.visible = k > 1; return g; }
async function minus(S, W) {
	W.room(); const g = covers(W, 0), {K, L} = W, [X0, Z0] = g.o, F = [[X0 - 1.9, 0, Z0 - 1.9], [X0 + A + 0.6, 0.5, Z0 + A + 1.9]]; W.see(F, [0.3, 0.7, 1]); W.sides(g.o, [[A - B, 'a − b'], [B, 'b']], [[A - B, 'a − b'], [B, 'b']]); await S.wait(0.8); await W.fly(F); const s = K.label(L('a²'), [0, 0.6, 0], 'big'); await S.wait(1.6); const drop = async (m) => { m.visible = true; const y = m.position.y; await S.anim(0.8, (t) => { m.position.y = y + 3 * (1 - t); }); S.sfx('tok'); };
	await drop(g.v); K.label(L('−ab'), [X0 + A - B / 2, 0.7, Z0 + (A - B) / 2], 'big'); await S.wait(0.8); await drop(g.h); K.label(L('−ab'), [X0 + (A - B) / 2, 0.7, Z0 + A - B / 2], 'big'); await S.wait(0.5); const c = K.label('פעמיים', [X0 + A - B / 2, 0.7, Z0 + A - B / 2], 'bad'); await S.wait(1.7); c.remove();
	const b = W.bed('gold', [X0 + A - B, Z0 + A - B], [B, B], {y: 0.4, plants: false}); await show(S, b); W.mark(b, '+b²', 'big'); s.pos.set(X0 + (A - B) / 2, 0.6, Z0 + (A - B) / 2); s.set(L('(a − b)²')); await S.wait(0.5); K.label(L('(a − b)² = a² − 2ab + b²'), [X0 + A / 2, 0.5, Z0 + A + 1.1], 'y big');
}
// a² − b² becomes (a + b)(a − b): the same two pieces, one turned by a quarter.
function diff(W, t) { const a = A, b = B, o = [-(a + b) / 2, -a / 2], r = {o}; r.top = W.bed('lawn', o, [a, a - b], {plants: false}); const piv = W.K.group([o[0], 0, o[1] + a - b]), low = W.bed('lawn', [0, 0], [a - b, b], {plants: false}); low.slab.material.color.set(0x7fbd5f); piv.add(low); r.low = piv; const from = [o[0] + (a - b) / 2, o[1] + a - b / 2], to = [o[0] + a + b / 2, o[1] + (a - b) / 2]; low.position.set(-(a - b) / 2, 0, -b / 2);
	r.turn = (k) => { piv.position.set(from[0] + (to[0] - from[0]) * k, 1.2 * Math.sin(Math.PI * k), from[1] + (to[1] - from[1]) * k); piv.rotation.y = Math.PI / 2 * k; }; r.turn(t); return r; }
async function swap(S, W) {
	W.room(); const d = diff(W, 0), {K, L} = W, [X0, Z0] = d.o, F = [[X0 - 2.2, 0, Z0 - 1.9], [X0 + A + B + 0.6, 0.5, Z0 + A + 1.9]], c = W.bed('gold', [X0 + A - B, Z0 + A - B], [B, B], {plants: false}); W.see(F, [0.3, 0.7, 1]); W.sides(d.o, [[A, 'a']], [[A, 'a']]); const cl = W.mark(c, 'b²', 'big'); await S.wait(0.6); await W.fly(F); await S.wait(0.3);
	const p = c.position.clone(); await S.anim(1.1, (t) => { c.position.set(p.x + 5 * t, 2 * t, p.z); c.scale.setScalar(1 - 0.999 * t); }); cl.remove(); K.drop(c); const l = K.label(L('a² − b²'), [X0 + A / 2, 0.6, Z0 + (A - B) / 2], 'big'); await S.wait(1.4); await S.anim(1.9, (t) => d.turn(t)); S.sfx('tok');
	K.kept.filter((g) => g.label).forEach((g) => K.drop(g)); W.sides(d.o, [[A, 'a'], [B, 'b']], [[A - B, 'a − b']]); await S.wait(1.4); l.pos.x = X0 + (A + B) / 2; l.set(L('a² − b²')); K.label(L('(a + b)(a − b) = a² − b²'), [X0 + (A + B) / 2, 0.5, Z0 + A - B + 1.5], 'y big');
}
export const teach = [parts, square, minus, swap];
const flat = (W, x, e, f, o = {}) => { W.room(); const g = W.garden(x, e, f, {...o, other: e === f ? 'lav' : 'rose'}); W.g = g; W.plan(FRAME(g.o, x + e, x + f)); W.sides(g.o, [[x, 'x'], [e, `${e}`]], [[x, 'x'], [f, `${f}`]]); return g; };
export function notes(S, W) { W.room(); const g = W.garden(X, E, E); W.see(FRAME(g.o, 8, 8), [0.35, 0.9, 1]); W.sides(g.o, [[X, 'a'], [E, 'b']], [[X, 'a'], [E, 'b']]); [['aa', 'a²'], ['right', 'ab'], ['front', 'ab'], ['bb', 'b²']].forEach(([k, t]) => W.mark(g[k], t, 'big')); }
export function example(S, W) { const g = flat(W, X, 4, 4); [['aa', 'x²'], ['right', '4x'], ['front', '4x'], ['bb', '16']].forEach(([k, t]) => W.mark(g[k], t, 'big')); W.it = null; }
export function view(S, W, ui, it) { if (!it.see) return false; const [e, f] = it.d; flat(W, it.see === 'zero' ? 4 : e >= 5 ? e + 2 : X, e, f, {holes: it.see === 'holes'}); W.done = false; if (it.see === 'holes') { W.mark(W.g.aa, 'x²', 'big'); W.mark(W.g.bb, '25', 'big'); } return true; }
// After a mistake or a hint: every part gets its two sides; after the answer, its area.
function names(W, it, full) { const g = W.g, [e, f] = it.d; if (!g || W.done) return; W.tags?.forEach((l) => l.remove()); W.tags = [['aa', full ? 'x²' : 'x · x'], ['right', full ? `${e}x` : `${e} · x`], ['front', full ? `${f}x` : `${f} · x`], ['bb', full ? `${e * f}` : `${e} · ${f}`]].map(([k, t]) => W.mark(g[k], t, full ? 'big' : '')); if (full) W.done = true; }
async function fill(S, W, full) { const g = W.g; if (!g.right) { g.right = W.bed('lav', [g.o[0] + g.x, g.o[1]], [g.e, g.x]); g.front = W.bed('lav', [g.o[0], g.o[1] + g.x], [g.x, g.f]); K2(W, [g.right, g.front], 0.55); W.tags = [W.mark(g.right, '5 · x'), W.mark(g.front, '5 · x')]; } if (full) { K2(W, [g.right, g.front], 1); W.tags.forEach((l) => l.set(W.L('5x'))); } }
const K2 = (W, L, o) => L.forEach((g) => W.K.alpha(g, o));
// x shrinks to 0 and only the corner is left.
async function shrink(S, W, to) { if (W.done) return; W.done = to === 0; const x0 = W.g.x; let last = -1; const me = W.token; await S.anim(1.6, (t) => { if (W.token !== me && W.token !== W.mine) return; const x = Math.round((x0 + (to - x0) * t) * 20) / 20; if (x === last) return; last = x; const c = W.cam; W.room(); W.mine = W.token; W.see(c.b, c.d, c.fov); W.g = W.garden(x, E, E, {o: [-3.500, -3.500]}); W.sides(W.g.o, [[x, 'x'], [E, '3']], [[x, 'x'], [E, '3']]); }); if (to === 0) W.mark(W.g.bb, '9', 'big'); }
const show2 = (S, W, it, full) => { if (!it.see) return; if (it.see === 'rect') names(W, it, full); if (it.see === 'holes') fill(S, W, full); if (it.see === 'zero') shrink(S, W, full ? 0 : 2); };
export function wrong(S, W, ui, it) { show2(S, W, it, false); } export function hint(S, W, ui, it) { show2(S, W, it, false); } export function after(S, W, ui, it) { show2(S, W, it, true); }
export function end(S, W) { cover(S, W); }
export function probe(S, W) {
	const r = [], {K} = W, sz = (o, i) => +K.size(o)[i].toFixed(3), area = (b) => +(sz(b.slab, 0) * sz(b.slab, 2)).toFixed(3); W.room();
	for (const x of [1, 4, 8]) { const g = W.garden(x, 3, 3); r.push([`x=${x}: lawn`, area(g.aa), x * x], [`x=${x}: added area`, +(area(g.right) + area(g.front) + area(g.bb)).toFixed(3), (x + 3) ** 2 - x * x], [`x=${x}: soil side`, sz(g.soil, 0), x + 3], [`x=${x}: corner plants`, g.bb.plants, 9], [`x=${x}: all plants`, g.all.reduce((a, b) => a + b.plants, 0), (x + 3) ** 2]); }
	const q = W.garden(6, 6, 3); r.push(['6x bed', area(q.right), 36], ['3x bed', area(q.front), 18], ['corner 6·3', area(q.bb), 18]);
	const t = W.garden(X, 4, 2); r.push(['teach: whole', +t.all.reduce((a, b) => a + area(b), 0).toFixed(3), 9 * 7]);
	const c = covers(W, 2); r.push(['a²', area(c.sq), A * A], ['cover ab', +(sz(c.v, 0) * sz(c.v, 2)).toFixed(3), A * B], ['second cover ab', +(sz(c.h, 0) * sz(c.h, 2)).toFixed(3), A * B]);
	const box = (o) => { o.updateWorldMatrix(true, true); return new S.THREE.Box3().setFromObject(o); }, d = diff(W, 1), a = box(d.top.slab), b = box(d.low.children[0].slab); r.push(['moved piece meets the top', +(b.min.x - a.max.x).toFixed(3), 0], ['a + b', +(b.max.x - a.min.x).toFixed(3), A + B], ['a − b on both', +((b.max.z - b.min.z) - (a.max.z - a.min.z)).toFixed(3), 0], ['a − b', +(a.max.z - a.min.z).toFixed(3), A - B], ['same front edge', +(b.max.z - a.max.z).toFixed(3), 0]); return r;
}
