// h9-forbidden: a wooden bridge over a desert canyon is the x axis. Two world units = one unit of x; one unit of a value = V world units.
// Above the bridge = positive values, below it = negative. Blue = positive, violet = negative, red = the number that may not be put in,
// orange = a candidate, green = a solution. The hole is round and small: only one number is missing, not a stretch of the axis.
import {makeKit, C as COL} from '../../js/kit.js';
const U = 2, V = 0.34, HOLE = 0.42, DEEP = 7.4, PLUS = 0x2f7fe0, MINUS = 0x7a4fc4, n0 = (n) => `${n}`.replace('-', '−');
export async function setup(S) {
	const K = makeKit(S), {THREE} = S, W = {K, tok: 0};
	Object.assign(S.sun.shadow.camera, {left: -18, right: 18, top: 18, bottom: -18, far: 70}); S.sun.position.set(8, 22, 14); S.sun.shadow.camera.updateProjectionMatrix(); S.sun.shadow.normalBias = 0.04;
	W.live = () => { const t = W.tok; return () => W.tok === t; };
	W.room = () => { K.start(); W.tok++; W.shown = W.solved = false; K.sky('#a9c7e6', '#fbeedd');
		const layers = [[0xdda66f, 1.1], [0xc98a58, 1.6], [0xd79a63, 1.3], [0xb87748, 2], [0xcb8d5a, 3.4]];
		for (const s of [-1, 1]) { let y = -0.3; layers.forEach(([c, h], i) => { K.box([26, h, 15], c, [s * (W.half + 13.2 - i * 0.28), y - h / 2, -2]); y -= h; }); for (const [x, z, r] of [[1.6, -4.5, 0.7], [3, -6, 1], [4.6, -3, 0.5]]) { const b = K.ball(r, K.mat(0xbd8256, {flatShading: true}), [s * (W.half + x), -0.1, z]); b.scale.y = 0.7; } }
		// The far side of the canyon: straight layers of rock, flat tops above them, a river far below.
		let y = 1.2; for (const [c, h] of [[0xe6bd97, 2.2], [0xd9a87f, 3], [0xe3b88f, 1.8], [0xcf9a70, 3.4], [0xdcae84, 2.6], [0xc98f66, 6]]) { K.box([150, h, 3], c, [0, y - h / 2, -34], {shadow: false}); y -= h; }
		for (const [x, w, h] of [[-27, 17, 3.4], [-8, 9, 1.7], [13, 13, 2.6], [33, 18, 3.8]]) { K.box([w, h, 3], 0xe9c6a3, [x, 1.2 + h / 2, -35], {shadow: false}); K.box([w * 0.7, 1.1, 3], 0xdfb48d, [x + 0.8, 1.7 + h, -35], {shadow: false}); }
		K.box([150, 0.2, 60], 0xd8ab80, [0, -17, -6], {shadow: false}); K.box([150, 0.1, 7], 0x6fb3c9, [0, -16.85, -8], {shadow: false}); };
	W.X = (x) => (x - W.mid) * U;
	// The deck: one plank per unit, and a real round hole at `hole`.
	W.bridge = ([a, b], hole = null) => { W.range = [a, b]; W.mid = (a + b) / 2; W.half = (b - a) / 2 * U + 1.1; W.room(); const g = W.deck = K.group(), L = W.half * 2; W.floor(hole);
		for (const z of [-1.15, 1.15]) K.box([L, 0.2, 0.2], 0x8a5f3c, [0, -0.3, z], {parent: g}); for (const x of [-W.half, W.half]) for (const z of [-1.1, 1.1]) K.cyl(0.13, 1.5, 0x8a5f3c, [x, 0.5, z], {parent: g});
		W.nums = {}; for (let x = a; x <= b; x++) { K.cyl(0.07, 0.03, COL.ink, [W.X(x), 0.015, 0.85], {parent: g}); W.nums[x] = K.label(K.ltr(n0(x)), [W.X(x), -0.62, 1.3], 'plain'); } return g; };
	W.floor = (hole) => { if (W.top) K.drop(W.top); W.hole = hole; const L = W.half, sh = new THREE.Shape([[-L, -1.25], [L, -1.25], [L, 1.25], [-L, 1.25]].map((p) => new THREE.Vector2(...p))); if (hole != null) { const h = new THREE.Path(); h.absarc(W.X(hole), 0, HOLE, 0, Math.PI * 2, true); sh.holes.push(h); }
		const t = S.woodTexture('#c79a66', 1); t.repeat.set(0.25, 0.25); W.top = K.mesh(new THREE.ExtrudeGeometry(sh, {depth: 0.18, bevelEnabled: false, curveSegments: 36}), K.mat(0xffffff, {map: t}), [0, -0.18, 0]); W.top.rotation.x = -Math.PI / 2; if (hole != null) { const r = K.mesh(new THREE.TorusGeometry(HOLE, 0.05, 10, 40), COL.red, [W.X(hole), 0.02, 0]); r.rotation.x = Math.PI / 2; W.ring = r; W.nums?.[hole]?.el.classList.add('bad'); } };
	// Numbers left of c go above the deck, so that the columns below it stay free.
	W.flip = (c) => { for (const x in W.nums) if (+x < c) W.nums[x].pos.set(W.X(+x), 0.5, 0); };
	// The value k/(x − c) as a column that starts at the deck.
	W.col = (x, [k, c], {tag = true, r = 0.13} = {}) => { const v = k / (x - c), m = K.cyl(r, 1, v > 0 ? PLUS : MINUS, [W.X(x), 0, 0]); m.v = v; m.x0 = x; if (v < 0) W.flip(c); m.grow = (t) => { const h = Math.max(0.001, Math.abs(v) * V * t); m.scale.y = h; m.position.y = Math.sign(v) * h / 2; }; m.grow(1); if (tag) m.tag = K.label(K.ltr(n0(+v.toFixed(2))), [W.X(x), v * V + Math.sign(v) * 0.42, 0]); return m; };
	W.rise = async (x, f, o) => { const m = W.col(x, f, o), t = m.tag, ok = W.live(); m.grow(0); t?.hide(); await S.anim(0.5, (k) => m.grow(k)); if (!ok()) return m; t?.hide(false); S.sfx('tok'); return m; };
	W.curve = ([k, c], top = DEEP) => { const near = Math.abs(k) * V / top, side = (s) => { const far = s > 0 ? W.range[1] + 0.3 : W.range[0] - 0.3, a = c + s * near, P = []; for (let i = 0; i <= 60; i++) { const d = near * (Math.abs(far - c) / near) ** (i / 60), x = c + s * d; P.push([W.X(x), k / (x - c) * V, 0]); } return a && K.line(P, COL.ink, 0.045); }; return [side(1), side(-1)]; };
	W.wall = (c) => { W.pane = K.box([0.07, DEEP * 2, 1.6], K.glass(COL.red, 0.45), [W.X(c), 0, 0], {shadow: false}); return W.pane; };
	W.ballAt = (x, c = COL.orange, y = 1.6) => { const b = K.ball(0.36, c, [W.X(x), y, 0]); b.x0 = x; b.tag = K.label(K.ltr(`x = ${n0(x)}`), [0, 1.25, 0]); b.tag.anchor = b; b.tag.pos.set(0, 1.25, 0); return b; };
	// From the front, a little from above, so that the deck and its hole are seen; heights are compared along one straight line.
	W.graph = (lo = DEEP, up = DEEP) => K.front([[-W.half - 0.2, -lo - 0.6, 0], [W.half + 0.2, up + 0.6, 0]], {dir: [0, 0.13, 1]});
	W.walk = (o = {}) => K.fit([[-W.half, -3.2, -1], [W.half, 3, 1.3]], {dir: [0.12, 0.62, 1], ...o});
	return W;
}
const F = [4, 2];
export function cover(S, W) { W.bridge([-2, 6], 2); W.curve(F, 5.4); for (const x of [-2, 0, 1, 3, 4, 6]) W.col(x, F, {tag: false}); W.K.fit([[-W.half + 1, -4.4, -1], [W.half - 1, 5.2, 1]], {dir: [0.5, 0.42, 1]}); }
async function grow(S, W) {
	const {K} = W; W.bridge([-2, 6]); W.flip(2); W.graph(); const t = K.label(K.ltr(K.fr(4, 'x − 2')), [-W.half + 2.4, 5.6, 0], 'big'); W.cols = []; await S.wait(2.2);
	for (const x of [6, 4, 3, 2.5, 2.25]) { W.cols.push(await W.rise(x, F)); await S.wait(0.55); }
	for (const x of [-2, 0, 1, 1.5, 1.75]) { W.cols.push(await W.rise(x, F)); await S.wait(0.4); }
	W.curve(F); await S.wait(1.6); W.floor(2); const p = W.wall(2); S.sfx('bad'); await S.anim(0.7, (k) => { p.scale.y = Math.max(0.01, k); }); K.label('אין תוצאה', [W.X(2) + 2.1, -5, 0], 'bad'); t.el.classList.add('y');
}
// The candidates come down. One falls through the hole, the other stays.
async function drop(S, W, bad, good) {
	const ok = W.live(), B = W.balls, b = B.find((x) => x.x0 === bad), g = B.find((x) => x.x0 === good), y0 = b.position.y; await S.anim(0.7, (t) => { b.position.y = y0 + (0.36 - y0) * t; g.position.y = y0 + (0.36 - y0) * t; }); if (!ok()) return; S.sfx('tok'); g.material.color.set(COL.green); g.tag.el.classList.add('g');
	b.tag.el.classList.add('bad'); await S.anim(1.1, (t) => { b.position.y = 0.36 - 2.6 * t; }, {easing: (t) => t * t}); if (!ok()) return; b.material.color.set(COL.red); b.tag.pos.y = -0.5; b.tag.set('נפסל');
}
async function pair(S, W) {
	const {K} = W; W.bridge([-4, 5]); W.walk({pad: 0.92}); const say = K.label(K.ltr(`${K.fr('x²', 'x − 2')} = ${K.fr(4, 'x − 2')}`), [0, 3.1, -1], 'big'); await S.wait(3.4); W.floor(2); S.sfx('tok'); await S.wait(0.3); say.set(K.ltr('x ≠ 2')); await S.wait(3); say.set(K.ltr('x² = 4')); await S.wait(1.6);
	W.balls = [2, -2].map((x) => W.ballAt(x)); S.sfx('tok'); await S.wait(4); await drop(S, W, 2, -2); say.set(K.ltr('x = −2')); say.el.classList.add('y');
}
export const teach = [grow, pair];
export function notes(S, W) { W.bridge([-4, 4], 2); W.walk(); const b = W.ballAt(-2, COL.green, 0.36); b.tag.el.classList.add('g'); }
const setTwo = (S, W, it, open) => { W.bridge(it.range, open ? it.bad : null); W.walk(); };
export function example(S, W) { W.bridge([-4, 6], 4); W.walk(); }
export function view(S, W, ui, it, key) { if (it.see === 'grow') { W.bridge(it.range); W.graph(5, 5); return true; } setTwo(S, W, it, key === 'example'); return true; }
// Hint or mistake: values near the forbidden number grow. The hole itself opens only after the answer.
async function near(S, W, it) { if (W.shown) return; W.shown = true; const ok = W.live(), c = it.f[1], [k] = it.f; if (it.see === 'grow') for (const x of [3, 0, -1, -2, -2.5, -4, -5, -6]) { if (!ok()) return; await W.rise(x, [k, -c]); }
	else W.balls = [it.bad, it.good].map((x) => W.ballAt(x)); }
export async function hint(S, W, ui, it, key) { if (it.flat || (it.see === 'two' && key !== 'example')) return; await near(S, W, it); }
export async function wrong(S, W, ui, it) { if (it.flat) return; await near(S, W, it); }
export async function after(S, W, ui, it) { if (it.flat || W.solved) return; W.solved = true; const ok = W.live(); await near(S, W, it); if (!ok()) return; if (W.hole !== it.bad) W.floor(it.bad);
	if (it.see === 'grow') { W.wall(it.bad); W.curve([it.f[0], -it.f[1]], 5); } else await drop(S, W, it.bad, it.good); }
export function end(S, W) { cover(S, W); }
export function probe(S, W) {
	const r = [], {K} = W, at = (o) => { o.updateWorldMatrix(true, true); return new S.THREE.Box3().setFromObject(o); }, tip = (m) => { const b = at(m); return +((m.v > 0 ? b.max.y : b.min.y) / V).toFixed(4); }, pos = (m) => +(at(m).getCenter(new S.THREE.Vector3()).x / U + W.mid).toFixed(4);
	W.bridge([-2, 6], 2); for (const [x, v] of [[6, 1], [4, 2], [3, 4], [2.5, 8], [2.25, 16], [1.75, -16], [1, -4], [0, -2], [-2, -1]]) { const m = W.col(x, F); r.push([`4/(x−2) at ${x}`, tip(m), v, 1e-3], [`place of ${x}`, pos(m), x, 1e-3]); }
	r.push(['hole at 2', pos(W.ring), 2, 1e-3], ['wall at 2', pos(W.wall(2)), 2, 1e-3]); const inHole = (x) => { const q = new S.THREE.Raycaster(new S.THREE.Vector3(W.X(x), 3, 0), new S.THREE.Vector3(0, -1, 0)); W.top.updateWorldMatrix(true, true); return q.intersectObject(W.top).length === 0; }; r.push(['open at 2', inHole(2), true], ['closed at 1.75', inHole(1.75), false], ['closed at 2.25', inHole(2.25), false], ['closed at −2', inHole(-2), false]);
	const c = W.curve(F)[0], low = at(c); r.push(['curve ends at the top of the frame', +low.max.y.toFixed(2), DEEP, 0.08]); W.bridge([-7, 3]); for (const [x, v] of [[0, 2], [-1, 3], [-2, 6], [-2.5, 12], [-4, -6], [-6, -2]]) r.push([`6/(x+3) at ${x}`, tip(W.col(x, [6, -3])), v, 1e-3]); return r;
}
