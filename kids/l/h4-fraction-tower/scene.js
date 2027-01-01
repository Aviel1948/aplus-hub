// h4-fraction-tower: a builder's yard. 1 metre = H units, and the string is stretched exactly at H. A brick of 1/n is H / n high, always.
// Colours: half orange, third violet, quarter blue, sixth pink, eighth green, tenth brown.
import {makeKit, C as COL} from '../../js/kit.js';
const H = 6, BW = 2.3, BD = 1.5, Z = BD / 2, HUE = {2: '#e8731c', 3: '#8158c8', 4: '#2f7fe0', 6: '#d14d80', 8: '#2a9563', 10: '#8c6a4c'}, DIR = [0, 0.07, 1];
export async function setup(S) {
	const K = makeKit(S), {THREE} = S, W = {K}, mats = {}; S.sun.position.set(-7, 13, 15); Object.assign(S.sun.shadow.camera, {left: -16, right: 16, top: 14, bottom: -8, far: 60}); S.sun.shadow.camera.updateProjectionMatrix();
	const start0 = K.start, front0 = K.front; K.start = () => { S.camera.near = 0.3; start0(); }; K.front = (...a) => { S.camera.near = 8; return front0(...a); };
	// The fraction is painted on the front of the brick, so it moves and scales with it.
	const mat = (n) => mats[n] ??= (() => { const h = Math.round(512 * H / n / BW), c = document.createElement('canvas'); c.width = 512; c.height = h; const g = c.getContext('2d'); g.fillStyle = HUE[n]; g.fillRect(0, 0, 512, h); g.strokeStyle = 'rgba(20,20,40,.45)'; g.lineWidth = 7; g.strokeRect(3, 3, 506, h - 6); const s = Math.min(150, h * 0.44); g.fillStyle = '#fff'; g.font = `900 ${s}px Heebo, system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('1', 256, h / 2 - s * 0.5); g.fillText(`${n}`, 256, h / 2 + s * 0.58); g.fillRect(256 - s * 0.62, h / 2 - s * 0.035, s * 1.24, s * 0.08);
		const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const a = K.mat(new THREE.Color(HUE[n])); return [a, a, a, a, K.mat(0xffffff, {map: t}), a]; })();
	W.brick = (n, x, y = 0, z = 0) => { const m = K.mesh(new THREE.BoxGeometry(BW, H / n, BD), mat(n), [x, y + H / n / 2, z]); m.n = n; m.h = H / n; return m; };
	// A tower: bricks from the ground up.
	W.tower = (x, list) => { const t = {x, b: []}; t.top = () => t.b.reduce((s, m) => s + m.h, 0); t.add = (n) => { const m = W.brick(n, x, t.top()); t.b.push(m); return m; }; list.forEach(t.add); t.drop = async (n, from = 2.2) => { const m = t.add(n), y = m.position.y; await S.anim(0.5, (k) => { m.position.y = y + from * (1 - k); }, {easing: (k) => k * k}); S.sfx('tok'); return m; }; return t; };
	W.room = ({x0 = -6.4, x1 = 6.4} = {}) => { K.start(); K.ground(0xe3d3b4, 300); K.box([300, 60, 0.5], 0xdbeefa, [0, 25, -60], {shadow: false});
		// Far behind: a house being built, a sand heap, pallets of bricks, a mixer. Pale, and lower than the string.
		K.box([9, 4.2, 4], 0xefd9c2, [-11.5, 2.1, -16]); const roof = K.poly([[-5.2, 0], [5.2, 0], [0, 3]], 0xd99f83, {depth: 4.6}); roof.position.set(-11.5, 4.2, -18.3); K.box([1.6, 2.6, 0.2], 0xb9cfe0, [-13, 1.3, -13.9]); K.box([1.7, 1.5, 0.2], 0xb9cfe0, [-9.6, 2.4, -13.9]);
		const heap = K.mesh(new THREE.ConeGeometry(3.4, 2.3, 32), 0xf0dba6, [11.5, 1.1, -13]); heap.scale.z = 0.7; for (const [x, n] of [[3.5, 3], [7.3, 2]]) for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) K.box([0.95, 0.55, 1.4], [0xe2b193, 0xd9a283][(i + j) % 2], [x + j - 1, 0.45 + i * 0.58, -13]); K.tree(-4.5, -20, 2.6, 0xa9cfa2); K.tree(0.5, -22, 2.2, 0xb5d6ab);
		K.box([x1 - x0 + 1.4, 0.14, 2.6], 0xc3c7ce, [(x0 + x1) / 2, -0.07, 0]);
		// Two stakes and the string at exactly one metre, in the plane of the brick fronts.
		for (const x of [x0, x1]) { K.add(K.bar([x, 0, Z + 0.1], [x, H + 0.35, Z + 0.1], 0x9a7448, 0.07)); } W.string = K.add(K.bar([x0, H, Z + 0.1], [x1, H, Z + 0.1], COL.red, 0.035)); W.metre = K.label('1 מטר', [x0 + 0.1, H + 0.75, Z]); W.x0 = x0; W.x1 = x1; };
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
