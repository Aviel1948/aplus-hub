// h4-fraction-tower: a builder's yard, blocks of coloured concrete. 1 metre = H units, and the string is stretched exactly at H. A brick of 1/n is H / n high, always.
// Colours: half orange, third violet, quarter blue, sixth pink, eighth green, tenth brown.
import {makeKit, C as COL} from '../../js/kit.js';
import {mergeGeometries} from '../../vendor/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from '../../vendor/RoundedBoxGeometry.js';
export const sky = {el: 43, az: -34, cover: 0.52, haze: 2.4};
const H = 6, BW = 2.3, BD = 1.5, Z = BD / 2, HUE = {2: '#dc6a1a', 3: '#7448b8', 4: '#2468c4', 6: '#c43d73', 8: '#1f8453', 10: '#7d5c3c'}, DIR = [0, 0.07, 1];
export async function setup(S) {
	const K = makeKit(S), {THREE} = S, W = {K}, mats = {};
	const start0 = K.start, front0 = K.front; K.start = () => { S.camera.near = 0.3; start0(); }; K.front = (...a) => { S.camera.near = 8; return front0(...a); };
	const soft = (w, h, d, r = 0.05, n = 2) => new RoundedBoxGeometry(w, h, d, n, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), at3 = (g, x, y, z) => { g.translate(x, y, z); return g; }, turn = (pts, n = 40) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), n), join = (L) => mergeGeometries(L.map((g) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q; }));
	// The fraction is painted in white on the front of the brick, so it moves with it.
	const mat = (n) => mats[n] ??= (() => { const h = Math.round(512 * H / n / BW), c = document.createElement('canvas'); c.width = 512; c.height = h; const g = c.getContext('2d'), s = Math.min(150, h * 0.44); g.fillStyle = '#fff'; g.font = `900 ${s}px Heebo, system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('1', 256, h / 2 - s * 0.5); g.fillText(`${n}`, 256, h / 2 + s * 0.58); g.fillRect(256 - s * 0.62, h / 2 - s * 0.035, s * 1.24, s * 0.08);
		const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return [K.mat(new THREE.Color(HUE[n]), {kind: 'concrete', grain: 2.1, relief: 0.7}), new THREE.MeshBasicMaterial({map: t, transparent: true, depthWrite: false})]; })();
	W.brick = (n, x, y = 0, z = 0) => { const [a, b] = mat(n), m = K.mesh(K.roundGeo(BW, H / n, BD, 0.045), a, [x, y + H / n / 2, z]); K.mesh(new THREE.PlaneGeometry(BW, H / n), b, [0, 0, Z + 0.012], {parent: m, shadow: false}).receiveShadow = false; m.n = n; m.h = H / n; return m; };
	// A tower: bricks from the ground up.
	W.tower = (x, list) => { const t = {x, b: []}; t.top = () => t.b.reduce((s, m) => s + m.h, 0); t.add = (n) => { const m = W.brick(n, x, t.top()); t.b.push(m); return m; }; list.forEach(t.add); t.drop = async (n, from = 2.2) => { const m = t.add(n), y = m.position.y; await S.anim(0.5, (k) => { m.position.y = y + from * (1 - k); }, {easing: (k) => k * k}); S.sfx('tok'); return m; }; return t; };
	W.room = ({x0 = -6.4, x1 = 6.4} = {}) => { K.start(); const M = K.model, put = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; return K.add(o); };
		// A building site, true to its scale: packed earth, pallets of bricks, a wall going up, a mixer, a heap of sand. Everything is behind and lower than the string.
		K.ground(0x7f9a4c, 420, -0.3, {back: 62}); const e = K.mesh(new THREE.PlaneGeometry(150, 200), K.mat(0xa08358, {kind: 'sand', grain: 0.7, relief: 0.5}), [0, -0.2, 56], {shadow: false}); e.rotation.x = -Math.PI / 2; for (let i = 0; i < 17; i++) { const k = 2.2 + ((i * 7) % 5) * 0.13, t = M.tree(k, [0x55803a, 0x5d8a3c][i % 2], i); t.remove(t.children[0]); put(t, -32 + i * 4, -1.15 * k, -52 - (i % 3), i * 1.7); } // a hedge at the far end
		const clay = K.mat(0xffffff, {kind: 'concrete', grain: 1.6}), lay = (L) => { const q = new THREE.InstancedMesh(soft(1.36, 0.4, 0.66, 0.03, 1), clay, L.length), m = new THREE.Matrix4(), c = new THREE.Color(), R = M.rng(7); L.forEach(([x, y, z], i) => { q.setMatrixAt(i, m.makeTranslation(x + (R() - 0.5) * 0.03, y, z + (R() - 0.5) * 0.04)); q.setColorAt(i, c.setHSL(0.035 + R() * 0.015, 0.5 + R() * 0.1, 0.13 + R() * 0.06)); }); q.castShadow = q.receiveShadow = true; K.add(q); }, B = [], P = [];
		for (const [x, z, n] of [[11.5, -24, 6], [18.5, -26, 4], [1.5, -34, 5]]) { for (let y = 0; y < n; y++) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) B.push([x + (i - 1.5) * 1.39, 0.66 + y * 0.415, z + (j - 1.5) * 0.69]); for (let i = 0; i < 5; i++) P.push(at3(soft(5.8, 0.13, 0.46, 0.02), x, 0.4, z + (i - 2) * 0.6)); for (const d of [-2.5, 0, 2.5]) P.push(at3(soft(0.5, 0.42, 2.9, 0.02), x + d, 0.02, z)); }
		for (let y = 0; y < 9; y++) for (let i = 0; i < 15 - Math.floor(y * 1.1); i++) B.push([-30 + i * 1.42 + (y % 2) * 0.71, 0 + y * 0.45, -38]); lay(B); K.mesh(soft(22, 4, 0.5, 0.02), K.mat(0x8f887c, {kind: 'concrete'}), [-20, 1.2, -38.12]).scale.set(0.9, 0.92, 1); K.mesh(join(P), K.mat(0xa98557, {kind: 'wood'}));
		const hg = new THREE.PlaneGeometry(22, 16, 90, 60); hg.rotateX(-Math.PI / 2); const hp = hg.attributes.position; for (let i = 0; i < hp.count; i++) { const x = hp.getX(i), z = hp.getZ(i), d = Math.hypot(x / 9.5, z / 6.5) + (M.fbm(x * 0.35, z * 0.35, 4) - 0.5) * 0.34; hp.setY(i, 5 * Math.max(0, 1 - d) ** 0.85 - 0.3 * Math.max(0, d - 1)); } hg.computeVertexNormals(); K.mesh(hg, K.mat(0xc2a063, {kind: 'sand', relief: 1.4}), [30, -0.25, -48]);
		// The mixer: a tilted drum on a frame with two wheels.
		const mx = put(new THREE.Group(), -9.5, -0.2, -33, 0.5), st = K.mat(0x4f5a60, {kind: 'metal'}), part = (g, m, p, rz = 0, rx = 0) => { const o = K.mesh(g, m, p, {parent: mx}); o.rotation.set(rx, 0, rz); return o; }; part(turn([[0.001, 0], [0.7, 0.05], [1.25, 0.5], [1.5, 1.4], [1.45, 2], [0.85, 3.05], [0.92, 3.12], [0.8, 3.14], [0.78, 3], [1.35, 1.95]]), K.mat(0x8c8f86, {kind: 'concrete', relief: 0.5, side: THREE.DoubleSide}), [0.6, 2, 0], 0.75); part(new THREE.TorusGeometry(1.5, 0.09, 10, 48), st, [-0.35, 3, 0], 0.75, Math.PI / 2);
		for (const z of [-1, 1]) { mx.add(Object.assign(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-2, 0, z * 1.3], [-0.9, 2.2, z * 1.55], [0, 2.9, z * 1.6], [0.9, 2, z * 1.5], [1.7, 0.5, z * 1.3]].map((p) => new THREE.Vector3(...p))), 30, 0.1, 8), st), {castShadow: true})); part(new THREE.TorusGeometry(0.62, 0.2, 12, 32), K.mat(0x23262a, {kind: 'rubber'}), [1.7, 0.8, z * 1.6]); part(new THREE.CylinderGeometry(0.45, 0.45, 0.12, 24), st, [1.7, 0.8, z * 1.6], 0, Math.PI / 2); }
		put(M.tree(3.4, 0x5d8a3a, 1), -33, -0.3, -56, 1); put(M.tree(3, 0x6a9440, 2), 34, -0.3, -54, 2);
		K.mesh(soft(x1 - x0 + 1.4, 0.3, 2.9, 0.03), K.mat(0xa5a298, {kind: 'concrete'}), [(x0 + x1) / 2, -0.15, 0]);
		// Two stakes and the string at exactly one metre, in the plane of the brick fronts.
		for (const x of [x0, x1]) { K.mesh(turn([[0.001, -0.3], [0.085, -0.3], [0.085, H + 0.2], [0.02, H + 0.36], [0.001, H + 0.36]], 10), K.mat(0xa27a4a, {kind: 'wood'}), [x, 0, Z + 0.1]); const kn = K.mesh(new THREE.TorusGeometry(0.1, 0.03, 8, 20), COL.red, [x, H, Z + 0.1], {shadow: false}); kn.material = new THREE.MeshBasicMaterial({color: COL.red}); kn.rotation.x = Math.PI / 2; } W.string = K.add(K.bar([x0, H, Z + 0.1], [x1, H, Z + 0.1], COL.red, 0.035)); W.metre = K.label('1 מטר', [x0 + 0.1, H + 0.75, Z]); W.x0 = x0; W.x1 = x1; };
	W.cam = (o = {}) => K.front([[W.x0 - 0.7, -0.5, -Z], [W.x1 + 0.3, H + (o.top ?? 1.1), Z]], {dir: DIR, ...o});
	// A height line beside a tower, from the ground to `h`.
	W.high = (x, h, text, cls = '') => K.dim([x, 0, Z], [x, h, Z], text, {side: [1, 0, 0], off: [0, 0, 0], cls, r: 0.035, tick: 0.18});
	W.level = (h, a, b) => K.add(K.bar([a, h, Z + 0.12], [b, h, Z + 0.12], COL.yellow, 0.05));
	W.slot = (x) => { const g = K.line([[x - BW / 2, 0.03, Z + 0.25], [x + BW / 2, 0.03, Z + 0.25], [x + BW / 2, 0.03, -Z - 0.1], [x - BW / 2, 0.03, -Z - 0.1], [x - BW / 2, 0.03, Z + 0.25]], COL.ink, 0.05); return g; };
	return W;
}
const fr = (W, k, n) => W.K.fr(k, n);
export function cover(S, W) { W.room({x0: -4.4, x1: 4.4}); W.tower(-1.6, [2, 4]); W.tower(1.6, [4, 4, 4]); W.cam({top: 0.9}); }
export async function hook(S, W) { W.room({x0: -4.4, x1: 4.4}); W.cam(); const t = W.tower(0, []); await S.wait(6); await t.drop(2, 5); await S.wait(1.6); await t.drop(4, 3.4); await S.wait(0.8); W.high(-1.9, t.top(), '?', 'y big'); }
async function half(S, W) {
	const {K} = W; W.room(); W.cam(); const a = W.tower(-3, []), b = W.tower(0, []), c = W.tower(3, []); await S.wait(0.4); await a.drop(2, 4); await a.drop(2, 3); K.label('2 חצאים', [-3, H + 0.75, Z], 'y'); await S.wait(1.6); for (let i = 0; i < 4; i++) await b.drop(4, 3); K.label('4 רבעים', [0, H + 0.75, Z], 'y'); await S.wait(1.9);
	[...a.b.splice(1), ...b.b.splice(2)].forEach((m) => K.drop(m)); S.clearLabels(); W.metre = K.label('1 מטר', [W.x0 + 0.1, H + 0.75, Z]); c.b.length = 0; await S.wait(0.3); W.level(H / 2, -4.6, 1.6); S.sfx('tok'); K.label(`${fr(W, 1, 2)} = ${fr(W, 2, 4)}`, [-1.5, H / 2 + 0.9, Z], 'y big num');
}
async function swap(S, W) {
	const {K} = W; W.room({x0: -4.4, x1: 4.4}); W.cam(); const t = W.tower(-1.6, [2, 4]), u = W.tower(1.6, []); W.pair = [t, u]; await S.wait(3); let l = W.high(-3.3, t.top(), '?', 'y big'); await S.wait(3.6);
	// The half leaves, two quarters take its place, and the top stays where it was.
	const old = t.b[0], n = [W.brick(4, 1.6, 0), W.brick(4, 1.6, H / 4)]; n.forEach((m) => { m.visible = false; }); for (const m of n) { m.visible = true; const y = m.position.y; await S.anim(0.5, (k) => { m.position.y = y + 2.5 * (1 - k); }); S.sfx('tok'); } await S.wait(0.5); await S.anim(1, (k) => { old.position.x = -1.6 - 9 * k; n.forEach((m) => { m.position.x = 1.6 - 3.2 * k; }); }); K.drop(old); t.b.splice(0, 1, ...n); S.sfx('tok'); await S.wait(1.6);
	for (let i = 0; i < 3; i++) { K.label(`${i + 1}`, [-0.1, H / 4 * (i + 0.5), Z], 'num'); S.sfx('tok'); await S.wait(0.5); } l.label.set(fr(W, 3, 4)); await S.wait(1); K.label(`${fr(W, 2, 4)} + ${fr(W, 1, 4)} = ${fr(W, 3, 4)}`, [2.3, H / 2, Z], 'y big num');
}
async function take(S, W) {
	const {K} = W; W.room({x0: -5.6, x1: 5.6}); W.cam(); const t = W.tower(-2.9, [4, 4, 4]); const l = W.high(-4.6, t.top(), fr(W, 3, 4), 'y big'); await S.wait(4.4); W.brick(2, 3.3, 0); S.sfx('tok'); K.label('מורידים', [3.3, H / 2 + 0.5, Z]); await S.wait(2.6);
	for (const i of [2, 1]) { const m = t.b[i], y = m.position.y, ty = i === 2 ? H / 8 : H * 3 / 8; await S.anim(0.8, (k) => { m.position.set(-2.9 + 3.3 * k, y + (ty - y) * k + Math.sin(Math.PI * k), 0); }); S.sfx('tok'); } t.b.splice(1); K.drop(l); await S.wait(0.4); W.level(H / 2, -0.9, 4.6); W.high(-4.6, H / 4, fr(W, 1, 4), 'y big'); K.label(`${fr(W, 3, 4)} − ${fr(W, 2, 4)} = ${fr(W, 1, 4)}`, [0, H + 0.75, Z], 'y big num');
}
export const teach = [half, swap, take];
export function notes(S, W) { cover(S, W); }
export async function lab(S, W, ui) {
	const {K, C} = W; W.room({x0: -6.6, x1: 6.6}); W.cam({top: 1.5}); const A = W.tower(-4.4, []), B = W.tower(-1.4, []), D = W.tower(1.6, []), PX = 4.9; W.lab = {A, B, D}; let busy = false, pile = [], goal = null;
	const load = (L) => { pile = []; let y = 0; for (const n of L) { const m = W.brick(n, PX, y); m.home = m.position.clone(); y += m.h; pile.push(m); } };
	const fly = async (m, p) => { const a = m.position.clone(), b = new S.THREE.Vector3(...p); await S.anim(0.32, (k) => m.position.lerpVectors(a, b, k)); };
	// The pile has no gaps: what is left comes down, and a brick that returns goes on top.
	const settle = () => { let y = 0; pile.forEach((m) => { m.home.set(PX, y + m.h / 2, 0); y += m.h; if (m.position.distanceTo(m.home) > 0.01 && m !== pile.moving) fly(m, m.home.toArray()); }); };
	const put = async (m) => { busy = true; pile = pile.filter((x) => x !== m); settle(); const y = goal.top() + m.h / 2; goal.b.push(m); await fly(m, [goal.x, y, 0]); S.sfx('tok'); show(); busy = false; };
	const back = async (m) => { busy = true; goal.b.pop(); pile.moving = m; pile.push(m); settle(); await fly(m, m.home.toArray()); S.sfx('tok'); show(); busy = false; };
	let show = () => {}; const live = () => [...(goal ? goal.b.slice(-1) : []), ...pile];
	let off = null, ray0 = null, moved = 0; const stop = ui.drag(() => (busy ? [] : [...live()]), {normal: [0, 0, 1], at: [0, 0, Z], start: (m, p) => { ray0 = m.position.clone(); off = m.position.clone().sub(p); moved = 0; }, on: (p, p0, m) => { if (busy) return; moved = Math.max(moved, p.distanceTo(p0)); m.position.set(p.x + off.x, Math.max(m.h / 2, p.y + off.y), 0.25); }, end: (m) => { if (busy) return; const placed = goal.b.includes(m), near = m.position.x < (PX + goal.x) / 2 + 0.6, tap = moved < 0.35; if (placed ? tap || !near : tap || near) (placed ? back : put)(m); else fly(m, placed ? [goal.x, goal.top() - m.h / 2, 0] : m.home.toArray()); }});
	// 1. The tower itself.
	goal = A; let s = W.slot(A.x); load([2, 4]); let ar = K.add(K.arrow([PX - 1.6, 1, 1.4], [A.x + 1.6, 1, 1.4], COL.ink, 0.06)); ui.instr(C.lab.build.t, C.lab.build); show = () => { ui.read([['לבנים במגדל', `${A.b.length}`], ['הגובה', '?']]); }; show();
	await ui.until(() => A.b.length === 2 && !busy, async () => { while (pile.length) await put(pile[0]); }); K.drop(ar); K.drop(s); S.sfx('good'); const q = W.high(A.x - 1.5, H * 3 / 4, '?', 'y big'); await S.wait(0.8);
	// 2. Measure it in quarters. The pupil decides when the heights are equal.
	goal = B; s = W.slot(B.x); load([4, 4, 4, 4]); ui.instr(C.lab.measure.t, C.lab.measure); show = (again = true) => { if (again) ui.instr(C.lab.measure.t); ui.read([['לבנים של רבע', `${B.b.length}`], ['הגובה ברבעים', B.b.length ? `{${B.b.length}/4}` : '0']]); }; show(false); let ok = false; const btn = ui.action(C.lab.same, () => { if (busy) return; if (B.b.length === 3) ok = true; else { S.sfx('bad'); ui.instr(B.b.length < 3 ? C.lab.low : C.lab.high); } }, {ghost: false});
	await ui.until(() => ok && !busy, async () => { while (B.b.length < 3) await put(pile[0]); ok = true; }); btn.remove(); K.drop(s); pile.forEach((m) => K.drop(m)); pile = []; W.level(H * 3 / 4, A.x - 1.2, B.x + 1.2); q.label.set(fr(W, 3, 4)); S.sfx('good'); await S.wait(1.4);
	// 3. The known mistake, built with true bricks.
	goal = D; s = W.slot(D.x); load([6, 6]); ui.instr(C.lab.six.t, C.lab.six); show = () => ui.read([['לבנים של שישית', `${D.b.length}`], ['הגובה', D.b.length ? `{${D.b.length}/6}` : '0'], ['מגדל הרבעים', '{3/4}']]); show();
	await ui.until(() => D.b.length === 2 && !busy, async () => { while (pile.length) await put(pile[0]); }); stop(); K.drop(s); W.level(H / 2, A.x - 1.2, D.x + 1.2); K.label(fr(W, 1, 2), [D.x + 1.8, H / 2, Z], 'y'); K.label(fr(W, 2, 6), [D.x + 1.8, H / 6, Z], 'bad'); S.sfx('good'); ui.instr(C.lab.see.t, C.lab.see); await ui.button('מה גילינו?');
}
export function example(S, W) { W.room({x0: -4.4, x1: 4.4}); W.cam(); W.t = W.tower(-1.6, [8, 8, 8, 4]); W.add = []; }
export function view(S, W, ui, it) {
	const {K} = W; W.add = []; run++; if (it.see === 'example') { example(S, W); return true; }
	W.room({x0: -4.4, x1: 4.4}); W.cam(); if (it.see === 'order') { W.brick(2, -1.5, 0); W.brick(4, 1.5, 0); return true; }
	W.t = W.tower(-1.6, it.see === 'common' ? [2, 6] : it.see === 'mistake' ? [2, 8, 8, 8] : it.parts); return true;
}
const wipe = (S, W) => { W.add.forEach((m) => W.K.drop(m)); W.add = []; };
let run = 0; // a new help stops the one that is still building
// Another tower beside it, brick by brick. line = mark the height of the first tower.
const beside = async (S, W, list, h, text, cls = 'y big') => { const my = ++run; wipe(S, W); const u = W.tower(1.9, []); for (const n of list) { const d = u.drop(n, 1.6); W.add.push(u.b.at(-1)); await d; if (my !== run) return; } const l = W.level(h, -2.9, 3.2); W.add.push(l); if (text) { const d = W.high(3.65, u.top(), text, cls); W.add.push(d); } };
const times = (n, k) => Array(k).fill(n);
// Help: what the big brick is worth in small bricks. The whole sum stays for the pupil.
const help = (S, W, it) => { if (it.flat) return; if (it.see === 'mistake') return beside(S, W, times(10, 4), H / 2, fr(W, 4, 10), 'bad'); if (it.see === 'sum') { const [a, b] = it.parts; return beside(S, W, times(b, b / a), H / a, ''); } if (it.see === 'example') return beside(S, W, [8, 8], H / 4, fr(W, 2, 8), 'y'); };
export const hint = (S, W, ui, it) => help(S, W, it);
export const wrong = (S, W, ui, it, v) => { if (it.flat) return; if (it.see === 'common') { const n = v === 0 ? 2 : 8; return beside(S, W, times(n, Math.floor(n * 2 / 3)), H * 2 / 3, ''); } return help(S, W, it); };
export function after(S, W, ui, it) {
	if (it.flat) return; if (it.see === 'common') return beside(S, W, times(6, 4), H * 2 / 3, fr(W, 4, 6)); if (it.see === 'mistake') return beside(S, W, times(8, 7), H * 7 / 8, fr(W, 7, 8)); if (it.see === 'example') return beside(S, W, times(8, 5), H * 5 / 8, fr(W, 5, 8));
	if (it.see === 'sum') { const [a, b] = it.parts, k = b / a + 1; return beside(S, W, times(b, k), H * k / b, fr(W, k, b)); }
	if (it.see === 'order') { run++; W.room({x0: -7.2, x1: 7.2}); W.cam(); W.five = [[4, 4, 4, 4], [2, 4, 4], [4, 2, 4], [4, 4, 2], [2, 2]].map((L, i) => W.tower((i - 2) * 2.75, L)); }
}
export function end(S, W) { cover(S, W); }
// Heights are measured from the meshes, in metres.
export function probe(S, W) {
	const r = [], {K} = W, h = (t) => { const b = new S.THREE.Box3(); t.b.forEach((m) => b.union(new S.THREE.Box3().setFromObject(m))); return (b.max.y - b.min.y) / H; }; W.room(); r.push(['string at 1 m', W.string.position.y / H, 1]);
	for (const [name, L, want] of [['two halves', [2, 2], 1], ['four quarters', [4, 4, 4, 4], 1], ['half + quarter', [2, 4], 3 / 4], ['three quarters', [4, 4, 4], 3 / 4], ['two sixths', [6, 6], 2 / 6], ['half + sixth', [2, 6], 4 / 6], ['third + sixth', [3, 6], 3 / 6], ['half + eighth', [2, 8], 5 / 8], ['half + 3 eighths', [2, 8, 8, 8], 7 / 8], ['four tenths', [10, 10, 10, 10], 4 / 10], ['3 eighths + quarter', [8, 8, 8, 4], 5 / 8]]) r.push([name, h(W.tower(0, L)), want, 1e-4]);
	W.add = []; after(S, W, null, {see: 'order'}); W.five.forEach((t, i) => r.push([`order ${i}`, h(t), 1, 1e-4])); r.push(['5 different', new Set(W.five.map((t) => t.b.map((m) => m.n).join())).size, 5]); return r;
}
