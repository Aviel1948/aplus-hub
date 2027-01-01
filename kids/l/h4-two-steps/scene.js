// h4-two-steps: the packing table beside a hen house. Every egg in a question is a real object: what is counted, moved or left can be counted on the table.
import {makeKit, C as COL} from '../../js/kit.js';
const P = 0.86, R = 0.33, SHELL = [0xf3dcc0, 0xe6b98c, 0xf7ead8, 0xdca676], HOT = 0xf2801e;
export async function setup(S) {
	const K = makeKit(S), {THREE} = S, W = {K}; S.sun.position.set(-7, 15, 9); Object.assign(S.sun.shadow.camera, {left: -20, right: 20, top: 16, bottom: -16, far: 60}); S.sun.shadow.camera.updateProjectionMatrix(); const pts = Array.from({length: 15}, (_, i) => { const a = i / 14 * Math.PI, s = Math.sin(a); return new THREE.Vector2(R * s * (1 - 0.13 * -Math.cos(a)), -Math.cos(a) * R * 1.3); }), geo = new THREE.LatheGeometry(pts, 20);
	const hen = (x, z, s, turn, c) => { const g = K.group([x, -7, z]); g.scale.setScalar(s); g.rotation.y = turn; const b = K.ball(1, c, [0, 1.5, 0], {parent: g}); b.scale.set(1.25, 0.95, 0.9); K.ball(0.52, c, [1.05, 2.6, 0], {parent: g}); K.cyl(0.42, 1.1, c, [0.85, 2.1, 0], {parent: g}); const t = K.ball(0.5, c, [-1.25, 2, 0], {parent: g}); t.scale.set(0.8, 1.2, 0.5); for (const y of [0, 0.22]) K.ball(0.16, 0xd8432f, [0.95 + y, 3.12 - y * 0.3, 0], {parent: g}); const k = K.mesh(new THREE.ConeGeometry(0.16, 0.42, 12), K.mat(0xf0a52c), [1.68, 2.58, 0], {parent: g}); k.rotation.z = -Math.PI / 2; for (const d of [-1, 1]) { K.ball(0.07, 0x1d2233, [1.42, 2.75, d * 0.34], {parent: g}); K.cyl(0.07, 0.8, 0xf0a52c, [0.1, 0.35, d * 0.35], {parent: g}); } return g; };
	W.room = () => { K.start(); K.ground(0xb9d79a, 220, -7); K.box([44, 0.7, 17], K.mat(0xffffff, {map: S.woodTexture('#cfa777', 4)}), [0, -0.36, 0.6]); for (const x of [-20, 20]) for (const z of [-6, 7]) K.box([0.9, 6.6, 0.9], 0xa87f52, [x, -3.9, z]);
		// The hen house, pale and behind the table, with a few hens in the yard.
		K.box([22, 11, 9], 0xe7bf9b, [-9, -1.5, -30]); const roof = K.poly([[-12.5, 0], [12.5, 0], [0, 6]], 0xc98a72, {up: false, depth: 10}); roof.position.set(-9, 4, -35); K.box([3.4, 5.6, 0.3], 0x9c7254, [-13, -4.2, -25.4]); for (const x of [-7, -2]) K.box([3, 2.4, 0.3], 0xdcecf3, [x, -1, -25.4]); for (let i = 0; i < 16; i++) { K.box([0.6, 4.6, 0.3], 0xf3ead9, [5 + i * 2, -4.7, -27]); } K.box([34, 0.5, 0.3], 0xf3ead9, [20, -4, -27.2]); K.tree(20, -42, 4.6); K.tree(-32, -40, 5); hen(7, -19, 1.1, 0.4, 0xf7f1e6); hen(13, -21, 1, 2.7, 0xc98a55); hen(-17, -20, 1, -0.3, 0xf7f1e6); };
	W.egg = (p, i = 0) => { const m = K.mesh(geo, K.mat(SHELL[i * 7 % 4]), p); m.hue = SHELL[i * 7 % 4]; return m; };
	const Y = 0.52, grid = (c, r, [x, z]) => Array.from({length: c * r}, (_, i) => [x + (i % c - (c - 1) / 2) * P, Y, z + (Math.floor(i / c) - (r - 1) / 2) * P]);
	// A carton with c × r places; n of them are filled.
	W.carton = (c, r, at, n = c * r, color = 0x8fa9bd) => { const g = K.group([at[0], 0, at[1]]), w = c * P + 0.2, d = r * P + 0.2; K.box([w, 0.16, d], color, [0, 0.08, 0], {parent: g}); for (const [x, y, z] of grid(c, r, [0, 0])) K.cyl(0.3, 0.16, color, [x, 0.24, z], {parent: g, r2: 0.4}); for (const s of [-1, 1]) { K.box([w, 0.34, 0.07], color, [0, 0.17, s * d / 2], {parent: g}); K.box([0.07, 0.34, d], color, [s * w / 2, 0.17, 0], {parent: g}); } const o = {g, at, w, d, spots: grid(c, r, at)}; o.eggs = o.spots.slice(0, n).map((p, i) => W.egg(p, i)); return o; };
	// A wooden crate with eggs in straight rows, easy to count.
	W.crate = (c, r, at, n = c * r) => { const g = K.group([at[0], 0, at[1]]), w = c * P + 0.25, d = r * P + 0.25; K.box([w, 0.12, d], 0xf1e2a8, [0, 0.06, 0], {parent: g}); for (const s of [-1, 1]) { K.box([w + 0.16, 0.5, 0.12], 0xb98a58, [0, 0.25, s * d / 2], {parent: g}); K.box([0.12, 0.5, d], 0xb98a58, [s * w / 2, 0.25, 0], {parent: g}); } const o = {g, at, w, d, spots: grid(c, r, at).map(([x, , z]) => [x, 0.55, z])}; o.eggs = o.spots.slice(0, n).map((p, i) => W.egg(p, i)); return o; };
	W.basket = (at, n = 0, rad = 3) => { const g = K.group([at[0], 0, at[1]]), m = K.mat(0xc08a4c, {side: THREE.DoubleSide}), b = K.mesh(new THREE.CylinderGeometry(rad + 0.25, rad, 0.9, 40, 1, true), m, [0, 0.45, 0], {parent: g}); void b; K.cyl(rad, 0.08, 0xa87440, [0, 0.04, 0], {parent: g}); for (const y of [0.3, 0.62, 0.9]) { const t = K.mesh(new THREE.TorusGeometry(rad + 0.25 * y / 0.9 + 0.02, 0.08, 8, 44), K.mat(0x9c6a36), [0, y, 0], {parent: g}); t.rotation.x = Math.PI / 2; } const spots = []; for (const y of [0.5, 1.15]) for (const [q, k] of [[0, 1], [1, 6], [2, 12], [3, 18]]) { if (q * P + 0.4 > rad) continue; for (let i = 0; i < k; i++) { const a = i / k * 2 * Math.PI + q * 0.3; spots.push([at[0] + q * 0.83 * Math.cos(a), y, at[1] + q * 0.83 * Math.sin(a)]); } } const o = {g, at, w: 2 * rad + 0.5, d: 2 * rad + 0.5, spots}; o.eggs = spots.slice(0, n).map((p, i) => W.egg(p, i)); return o; };
	W.fly = (egg, to, sec = 0.55) => { const a = egg.position.clone(), b = new THREE.Vector3(...to); return S.anim(sec, (t) => { egg.position.lerpVectors(a, b, t); egg.position.y += Math.sin(t * Math.PI) * 1.6; }); };
	// Moves eggs one after another, all within `sec`.
	W.move = async (eggs, spots, sec) => { await Promise.all(eggs.map((e, i) => S.wait(i * sec / eggs.length).then(() => W.fly(e, spots[i])).then(() => { if (i % 3 === 0) S.sfx('tok'); }))); };
	W.hot = (eggs, on = true) => eggs.forEach((e) => e.material.color.set(on ? HOT : e.hue));
	W.tag = (o, t, cls = 'num', front = true) => K.label(t, [o.at[0], 0.2, o.at[1] + (front ? 1 : -1) * (o.d / 2 + 0.75)], cls);
	W.see = (x0, x1, z0, z1, o = {}) => K.fit([[x0, 0, z0], [x1, 1, z1]], {dir: [0.12, 1.05, 1], pad: 0.92, ...o});
	return W;
}
const row = (W, n, c, r, gap, z, x0 = 0, fill) => Array.from({length: n}, (_, i) => W.carton(c, r, [x0 + (i - (n - 1) / 2) * (c * P + gap), z], fill));
export function cover(S, W) { W.room(); const t = row(W, 4, 2, 6, 0.55, 0, -2.5); W.hot([...t[3].eggs, ...t[2].eggs.slice(9)], false); W.basket([6.2, 0], 0, 2.2); W.see(-7.5, 8.6, -3.2, 3.2, {dir: [0.2, 0.75, 1]}); }
async function first(S, W) {
	const {K} = W; W.room(); const t = row(W, 4, 2, 6, 0.55, 0, -3.2), b = W.basket([5.6, 0], 0, 2.2); W.see(-8.2, 8.2, -4.6, 4.6); await S.wait(1.6); const tags = t.map((o) => W.tag(o, '12')); S.sfx('tok'); await S.wait(5.2); const q = K.label('כמה היו?', [-3.2, 0.4, -4], 'y big'); await S.wait(7.2); q.set(K.ltr('4 × 12 = 48')); S.sfx('tok'); await S.wait(3.6); W.K.label('סל: 15', [5.6, 0.3, 3.2], 'num'); tags.forEach((l) => l.remove()); const out = [...t[3].eggs, ...t[2].eggs.slice(9)]; await W.move(out, b.spots, 2); await S.wait(0.4); q.set(K.ltr('48 − 15 = 33')); S.sfx('good');
}
async function second(S, W) {
	const {K} = W; W.room(); const a = W.crate(7, 2, [-4, -2.3]), b = W.crate(8, 2, [4, -2.3]), c = row(W, 5, 3, 2, 0.5, 2.1, 0, 0); W.see(-8.2, 8.2, -4.6, 5); await S.wait(1.4); K.label('בוקר: 14', [-4, 0.3, -4], 'num'); await S.wait(1.4); K.label('אחר הצהריים: 16', [4, 0.3, -4], 'num'); await S.wait(11); const q = K.label(K.ltr('14 + 16 = 30'), [0, 0.3, 4.5], 'y big'); S.sfx('tok'); await S.wait(3); await W.move([...a.eggs, ...b.eggs], c.flatMap((o) => o.spots), 3); q.set(K.ltr('30 : 6 = 5')); S.sfx('good');
}
export const teach = [first, second];
export function notes(S, W) { W.room(); const t = row(W, 4, 2, 6, 0.55, 0, -3.2), b = W.basket([5.6, 0], 0, 2.2); [...t[3].eggs, ...t[2].eggs.slice(9)].forEach((e, i) => e.position.set(...b.spots[i])); W.see(-8.2, 8.2, -4, 4); }
// 52 eggs in four rows of 13: the last four are broken.
function collected(S, W) { const {K, } = W; W.room(); const c = W.crate(13, 4, [0, -2], 52); W.a = c; W.bad = c.eggs.filter((_, i) => i % 13 === 12); W.good = c.eggs.filter((_, i) => i % 13 < 12); W.bad.forEach((e) => { const p = e.position; e.visible = false; const d = K.cyl(0.38, 0.05, 0xffffff, [p.x, 0.17, p.z]); void d; const y = K.ball(0.19, 0xf7b21a, [p.x, 0.2, p.z]); y.scale.y = 0.6; }); K.label('נאספו 52, נשברו 4', [0, 0.4, -5.1], 'num'); W.see(-6.5, 6.5, -5.4, 5); }
export function example(S, W) { collected(S, W); W.c = [row(W, 4, 3, 2, 0.5, 1.6, 0, 0), row(W, 4, 3, 2, 0.5, 3.9, 0, 0)].flat(); W.c.forEach((o) => { o.g.visible = false; }); }
export function view(S, W, ui, it) {
	const {K} = W; if (it.see === 'example') { example(S, W); return true; } W.room();
	if (it.see === 'fill') { W.b = W.basket([-3.6, 0], 40); W.c = row(W, 3, 2, 6, 0.5, 0, 3.4, 0); W.bl = W.tag(W.b, 'ביצים: 40'); W.c.forEach((o) => W.tag(o, '12')); W.see(-7, 6.6, -3.4, 4.2); return true; }
	const [n, c, r, a, b] = it.load; W.c = row(W, n, c, r, 0.45, 2.6); W.a = W.crate(a, b, [0, -2.2]); W.c.forEach((o) => W.tag(o, `${c * r}`)); K.label(`בארגז: ${a * b}`, [0, 0.4, -2.2 - W.a.d / 2 - 1.2], 'num'); W.see(-7, 7, -5.8, 4.8); return true;
}
export function hint(S, W, ui, it) { if (it.flat) return; if (it.see === 'example') W.hot(W.good); else if (it.see === 'fill') W.c.forEach((o) => o.g.children.forEach((m) => { m.material = m.material.clone(); m.material.color.set(0xf6b26b); })); else W.hot(W.c.flatMap((o) => o.eggs)); }
export const wrong = hint;
export async function after(S, W, ui, it) {
	const {K} = W; if (it.flat) return; if (it.see === 'example') { W.hot(W.good, false); W.c.forEach((o) => { o.g.visible = true; }); await W.move(W.good, W.c.flatMap((o) => o.spots), 1.6); W.c.forEach((o, i) => K.label(`${i + 1}`, [...o.at.slice(0, 1), 1.1, o.at[1]], 'g num')); return; }
	if (it.see === 'fill') { W.bl.remove(); await W.move(W.b.eggs.slice(4).reverse(), W.c.flatMap((o) => o.spots), 1.6); W.hot(W.b.eggs.slice(0, 4)); K.label('נשארו 4', [-3.6, 0.2, 4], 'g'); return; }
	const all = it.load[3] * it.load[4], in5 = it.load[0] * it.load[1] * it.load[2]; W.hot(W.c.flatMap((o) => o.eggs), false); W.hot(W.a.eggs.slice(in5)); K.label(`${all - in5} יותר`, [W.a.spots.at(-1)[0] + 1.9, 0.6, W.a.spots.at(-1)[2]], 'g');
}
export function end(S, W) { cover(S, W); }
// Counted on the finished pictures: eggs that stand in a carton, in the basket or in a crate.
export async function probe(S, W) {
	const r = [], inside = (o, eggs) => eggs.filter((e) => e.visible && Math.abs(e.position.x - o.at[0]) < o.w / 2 && Math.abs(e.position.z - o.at[1]) < o.d / 2).length, none = {};
	notes(S, W); W.room(); const t = row(W, 4, 2, 6, 0.55, 0, -3.2), b = W.basket([5.6, 0], 0, 2.2), all = t.flatMap((o) => o.eggs), out = [...t[3].eggs, ...t[2].eggs.slice(9)]; r.push(['trays', all.length, 48], ['taken', out.length, 15]); out.forEach((e, i) => e.position.set(...b.spots[i])); r.push(['in the basket', inside(b, all), 15], ['left in the trays', t.reduce((n, o) => n + inside(o, all), 0), 33]);
	W.room(); const m = W.crate(7, 2, [-4, -2.3]), a = W.crate(8, 2, [4, -2.3]), c = row(W, 5, 3, 2, 0.5, 2.1, 0, 0), two = [...m.eggs, ...a.eggs]; r.push(['morning', m.eggs.length, 14], ['afternoon', a.eggs.length, 16], ['places in 5 cartons', c.flatMap((o) => o.spots).length, two.length]);
	example(S, W); r.push(['collected', W.good.length + W.bad.length, 52], ['good', W.good.length, 48], ['cartons', W.c.length, 8], ['places', W.c.flatMap((o) => o.spots).length, 48]);
	view(S, W, none, {see: 'fill'}); r.push(['basket', W.b.eggs.length, 40], ['tray places', W.c.flatMap((o) => o.spots).length, 36]); view(S, W, none, {see: 'compare', load: [5, 3, 2, 7, 6]}); r.push(['in cartons', W.c.flatMap((o) => o.eggs).length, 30], ['in the crate', W.a.eggs.length, 42]); view(S, W, none, {see: 'compare', load: [4, 4, 2, 10, 5]}); r.push(['twin cartons', W.c.flatMap((o) => o.eggs).length, 32], ['twin crate', W.a.eggs.length, 50]); return r;
}
