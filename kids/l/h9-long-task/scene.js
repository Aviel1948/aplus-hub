// h9-long-task: a school sports field. One unit = 1 m. Green = the field, sand = the paving around it (one stone = 1 square metre), orange = a fence.
// The stones are laid one by one in every square outside the field and inside the outer rectangle, so their number is the area of the path.
import {makeKit, C as COL} from '../../js/kit.js';
const GRASS = 0x6fae5c, GRASS2 = 0x7cbb68, STONE = 0xcf9a55, H = 0.25;
export async function setup(S) {
	const K = makeKit(S), {THREE} = S, W = {K, tok: 0}, q = new THREE.Object3D();
	Object.assign(S.sun.shadow.camera, {left: -34, right: 34, top: 34, bottom: -34, far: 130}); S.sun.position.set(18, 50, 22); S.sun.shadow.camera.updateProjectionMatrix(); S.sun.shadow.normalBias = 0.08;
	W.live = () => { const t = W.tok; return () => W.tok === t; };
	W.room = () => { K.start(); S.camera.near = 1; S.camera.updateProjectionMatrix(); W.tok++; W.done = W.shown = false; K.sky('#9fc8ec', '#f4f1e6'); K.ground(0xa9c488, 900);
		K.box([46, 9, 8], 0xf0e3cf, [-4, 4.5, -40]); K.box([47, 0.7, 9], 0xb7694c, [-4, 9.3, -40]); for (let i = 0; i < 10; i++) for (const y of [2.6, 6.2]) K.box([2.4, 1.7, 0.2], 0x86aecb, [-24.500 + i * 4.55, y, -35.9], {shadow: false}); K.box([16, 6, 8], 0xe5d3b8, [30, 3, -41]);
		for (const [x, z, s] of [[-34, -27, 3.4], [-27, -30, 2.8], [25, -29, 3.2], [34, -25, 3.8], [41, -32, 3]]) K.tree(x, z, s); };
	// A field of w (depth) × l (length) with a path of width p outside it.
	W.field = (w, l, p, {stones = true, lines = true} = {}) => { const r = W.f = {w, l, p, stripes: []}; r.grass = K.group(); const n = Math.round(l / 3), s = l / n; for (let i = 0; i < n; i++) r.stripes.push(K.box([s, H, w], i % 2 ? GRASS : GRASS2, [-l / 2 + s * (i + 0.5), H / 2, 0], {parent: r.grass}));
		if (lines) { const y = H + 0.03, L = (a, b) => r.grass.add(K.bar([a[0], y, a[1]], [b[0], y, b[1]], 0xffffff, 0.07)), X = l / 2 - 0.8, Z = w / 2 - 0.8; L([-X, -Z], [X, -Z]); L([-X, Z], [X, Z]); L([-X, -Z], [-X, Z]); L([X, -Z], [X, Z]); L([0, -Z], [0, Z]); const c = new THREE.Mesh(new THREE.TorusGeometry(w * 0.14, 0.07, 8, 48), new THREE.MeshBasicMaterial({color: 0xffffff})); c.rotation.x = Math.PI / 2; c.position.y = y; r.grass.add(c); for (const d of [-1, 1]) { for (const z of [-1.5, 1.5]) K.cyl(0.09, 1.9, 0xffffff, [d * X, 1.2, z], {parent: r.grass}); r.grass.add(K.bar([d * X, 2.1, -1.5], [d * X, 2.1, 1.5], 0xffffff, 0.09)); } }
		r.cells = []; if (p) { for (let i = -p; i < l + p; i++) for (let j = -p; j < w + p; j++) if (i < 0 || i >= l || j < 0 || j >= w) r.cells.push([i - l / 2 + 0.5, j - w / 2 + 0.5]); r.cells.sort((a, b) => Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0])); r.stones = K.add(new THREE.InstancedMesh(new THREE.BoxGeometry(0.93, 0.2, 0.93), K.mat(STONE), r.cells.length)); r.stones.frustumCulled = false; r.stones.castShadow = r.stones.receiveShadow = true; r.cells.forEach(([x, z], i) => { q.position.set(x, 0.1, z); q.updateMatrix(); r.stones.setMatrixAt(i, q.matrix); }); r.stones.count = stones ? r.cells.length : 0; }
		r.lay = (sec) => { const ok = W.live(); return S.anim(sec, (t) => { if (ok()) r.stones.count = Math.round(r.cells.length * t); }, {easing: (t) => t}); }; return r; };
	W.lamps = (n) => { const {l, w, p} = W.f, a = l / 2 + p + 0.7, b = w / 2 + p + 0.7, g = K.group(); W.lit = g; for (let i = 0; i < n; i++) { let d = (i + 0.5) / n * 4 * (a + b), x, z; if (d < 2 * a) [x, z] = [-a + d, -b]; else if ((d -= 2 * a) < 2 * b) [x, z] = [a, -b + d]; else if ((d -= 2 * b) < 2 * a) [x, z] = [a - d, b]; else [x, z] = [-a, b - (d - 2 * a)]; K.cyl(0.1, 3, 0x44506a, [x, 1.5, z], {parent: g}); K.ball(0.38, K.mat(0xfff1b8, {emissive: 0xffd35a, emissiveIntensity: 0.7}), [x, 3.1, z], {parent: g}); } return g; };
	W.benches = (n) => { const {l, w, p} = W.f, g = K.group(); for (let i = 0; i < n; i++) { const x = (i % (n / 2) - (n / 2 - 1) / 2) * l / (n / 2), z = (i < n / 2 ? -1 : 1) * (w / 2 + p + 0.8); K.box([1.8, 0.14, 0.6], 0x9a6b42, [x, 0.55, z], {parent: g}); for (const d of [-0.7, 0.7]) K.box([0.12, 0.5, 0.5], 0x44506a, [x + d, 0.25, z], {parent: g}); } return g; };
	W.fence = () => { const {l, w, p} = W.f, a = l / 2 + p, b = w / 2 + p, P = [[-a, -b], [a, -b], [a, b], [-a, b]], g = W.rail = K.group(); g.long = 0; P.forEach((u, i) => { const v = P[(i + 1) % 4], n = Math.hypot(v[0] - u[0], v[1] - u[1]); g.long += n; for (const y of [0.6, 1.2]) g.add(K.bar([u[0], y, u[1]], [v[0], y, v[1]], COL.orange, 0.11)); for (let k = 0; k < n; k += 2) K.cyl(0.13, 1.4, COL.orange, [u[0] + (v[0] - u[0]) * k / n, 0.7, u[1] + (v[1] - u[1]) * k / n], {parent: g}); }); return g; };
	// Measures. len: along the front or the back; wid: at the left side.
	W.long = (n, z, text, o = {}) => K.dim([-n / 2, 0.3, z], [n / 2, 0.3, z], text, {side: [0, 0, 1], off: [0, 0, 1.5], r: 0.1, tick: 0.55, cls: 'big', ...o}); W.wide = (n, x, text, o = {}) => K.dim([x, 0.3, -n / 2], [x, 0.3, n / 2], text, {side: [1, 0, 0], off: [-1.9, 0, 0], r: 0.1, tick: 0.55, cls: 'big', ...o});
	W.box3 = (m = 0) => { const {l, w, p} = W.f; return [[-l / 2 - p - 3.6 - m, 0, -w / 2 - p - 0.6], [l / 2 + p + 0.8 + m, 1.5, w / 2 + p + 3.4 + m]]; };
	W.near = (n) => { S.camera.near = n; S.camera.updateProjectionMatrix(); }; W.plan = (m, o) => { W.near(60); return K.top(W.box3(m), o); }; W.side = (m = 0, o = {}) => K.fit(W.box3(m), {dir: [0.22, 0.78, 1], ...o});
	W.inner = (o) => { const {l, w, p} = W.f; return [W.long(l, w / 2 + p + 1, `${l}`, o), W.wide(w, -l / 2 - p - 1, `${w}`, o)]; }; W.outer = (o) => { const {l, w, p} = W.f; return [W.long(l + 2 * p, w / 2 + p + 1, `${l + 2 * p}`, o), W.wide(w + 2 * p, -l / 2 - p - 1, `${w + 2 * p}`, o)]; };
	return W;
}
export function cover(S, W) { W.room(); W.field(20, 30, 1); W.lamps(12); W.K.fit([[-17, 0, -11], [17, 3, 11]], {dir: [0.55, 0.5, 1]}); }
async function read(S, W) {
	const {K} = W; W.room(); const f = W.field(20, 30, 1, {stones: false}); W.side(0.5); await S.wait(0.8); W.long(30, 11.8, '30'); S.sfx('tok'); await S.wait(1); W.wide(20, -16.8, '20'); S.sfx('tok'); await S.wait(1.3); await f.lay(2); K.label('רוחב 1', [16.5, 0.6, -12.2]); await S.wait(0.8); const g = W.lamps(12); S.sfx('tok'); await S.wait(2.6);
	K.label('כמה שטח?', [0, 0.5, -11.4], 'y big'); K.alpha(f.grass, 0.18); await S.anim(0.6, (t) => f.stones.material.color.set(STONE).lerp(new S.THREE.Color(COL.orange), t)); await S.wait(2.2); await S.anim(0.8, (t) => { g.position.y = -4 * t; }); K.drop(g);
}
async function steps(S, W) {
	const {K} = W; W.room(); const f = W.field(20, 30, 1); W.plan(0.4); let d = W.inner(); await S.wait(2.2); d.forEach((x) => K.drop(x)); d = W.outer({cls: 'y big'}); S.sfx('tok'); await S.wait(3); const l = K.label(K.ltr('22 · 32 = 704'), [0, 0.6, 0], 'big'); S.sfx('tok'); await S.wait(3.4);
	l.set(K.ltr('20 · 30 = 600')); l.el.classList.add('bad'); await S.wait(1.6); await S.anim(1.3, (t) => { f.grass.position.y = 6 * t; f.grass.traverse((m) => { if (m.material) { m.material.transparent = true; m.material.opacity = 1 - t; m.castShadow = false; } }); }); K.drop(f.grass); f.stones.material.color.set(COL.orange); l.remove(); K.label(K.ltr('704 − 600 = 104'), [0, 0.6, 0], 'y big');
}
export const teach = [read, steps];
export function notes(S, W) { W.room(); W.field(20, 30, 1); W.lamps(12); W.side(); W.inner(); }
export function example(S, W) { W.room(); W.field(20, 30, 1); W.fence(); W.side(); W.inner(); }
export function view(S, W, ui, it) { const [w, l, p] = it.d; if (it.see === 'fence') { example(S, W); return true; } W.room(); W.field(w, l, p); if (it.see === 'yard') W.benches(8); W.side(it.see === 'yard' ? 0.8 : 0); W.inner(); return true; }
// Hint or mistake: the measures of the outer rectangle take the place of the inner ones. In the question about the grass the path fades.
function show(S, W, it) { if (it.flat || W.shown) return; W.shown = true; const {K} = W, f = W.f, drop = () => K.kept.filter((g) => g.label).forEach((g) => K.drop(g)); S.sfx('tok'); if (it.see === 'turf') { f.stones.material.transparent = true; f.stones.material.needsUpdate = true; f.stones.material.opacity = 0.25; return; } if (it.see === 'wide') return;
	drop(); const {l, w, p} = f; if (it.see === 'fence') { W.outer({cls: 'y big'}); return; } W.long(l, w / 2 + p + 1, `${p} + ${l} + ${p}`.replace(/^/, '\u2066') + '\u2069', {cls: 'y big'}); W.wide(w, -l / 2 - p - 1, `\u2066${p} + ${w} + ${p}\u2069`, {cls: 'y'}); }
export const hint = (S, W, ui, it) => show(S, W, it), wrong = hint;
export async function after(S, W, ui, it) { if (it.flat || W.done) return; show(S, W, it); W.done = true; const {K} = W, f = W.f; if (it.see === 'turf') { K.label(K.ltr('600'), [0, 1, 0], 'y big'); return; }
	if (it.see === 'yard') { K.kept.filter((g) => g.label).forEach((g) => K.drop(g)); W.outer({cls: 'y big'}); K.alpha(f.grass, 0.2); f.stones.material.color.set(COL.orange); K.label(K.ltr('136'), [0, 1, 0], 'y big'); }
	if (it.see === 'wide') { W.room(); const g = W.field(20, 30, 2, {stones: false}); W.side(); W.outer({cls: 'y big'}); await g.lay(1.4); } }
export function end(S, W) { cover(S, W); }
export function probe(S, W) {
	const r = [], {K} = W, m = new S.THREE.Matrix4(), v = new S.THREE.Vector3(), stones = (f) => { const X = [], Z = []; for (let i = 0; i < f.stones.count; i++) { f.stones.getMatrixAt(i, m); v.setFromMatrixPosition(m); X.push(v.x); Z.push(v.z); } return {n: f.stones.count, l: Math.max(...X) - Math.min(...X) + 1, w: Math.max(...Z) - Math.min(...Z) + 1, free: X.every((x, i) => Math.abs(x) > f.l / 2 || Math.abs(Z[i]) > f.w / 2)}; }, grass = (f) => { const b = new S.THREE.Box3(); f.grass.updateWorldMatrix(true, true); f.stripes.forEach((s) => b.expandByObject(s)); const s = b.getSize(v); return [+s.x.toFixed(3), +s.z.toFixed(3)]; };
	for (const [name, w, l, p, n] of [['lesson', 20, 30, 1, 104], ['yard', 12, 18, 2, 136], ['challenge', 20, 30, 2, 216]]) { W.room(); const f = W.field(w, l, p), s = stones(f), g = grass(f); r.push([`${name}: stones`, s.n, n], [`${name}: outer length`, +s.l.toFixed(3), l + 2 * p], [`${name}: outer width`, +s.w.toFixed(3), w + 2 * p], [`${name}: no stone on the field`, s.free, true], [`${name}: field length`, g[0], l], [`${name}: field width`, g[1], w]); }
	W.room(); W.field(20, 30, 1); r.push(['fence', +W.fence().long.toFixed(3), 108], ['lamps', W.lamps(12).children.length / 2, 12], ['benches', W.benches(8).children.length / 3, 8]); return r;
}
