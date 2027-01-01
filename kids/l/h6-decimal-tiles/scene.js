// h6-decimal-tiles: tiling a roof terrace. 1 unit = 10 cm, so one tile is 1 × 1 and a square metre is 10 × 10.
// Local plan point (x, y) = world (x0 + x, up, −(y0 + y)); x = length, y = width. Turquoise = laid tiles, ink frame = one square metre, yellow = what is dragged, red = the wrong size.
import {makeKit, C as COL} from '../../js/kit.js';
const INK = COL.ink, TILE = [0x17877d, 0x2a9c91], BAD = [0xcf5a4a, 0xda6c5c], GOLD = COL.yellow, lin = {easing: (t) => t};
const num = (n, d = 100) => String(Number((n / d).toFixed(2))); // n hundredths (or n / d) as it is written in class
export async function setup(S) {
	const K = makeKit(S), {THREE} = S, W = {K}, near0 = S.camera.near;
	Object.assign(S.sun.shadow.camera, {left: -26, right: 26, top: 26, bottom: -26, far: 110}); S.sun.position.set(-9, 30, 14); S.sun.shadow.camera.updateProjectionMatrix();
	// top: seen from above, for measuring. Otherwise the terrace with its railing and the town behind it.
	W.room = ({top = true} = {}) => { K.start(); W.o = [0, 0]; W.L = []; S.camera.near = top ? 12 : near0; K.box([400, 0.4, 400], 0xe3dccf, [0, -0.3, 0], {shadow: false}); if (top) return;
		K.drop(K.kept[0]); K.box([160, 0.4, 62], 0xe3dccf, [0, -0.3, 12]); for (let i = 0; i < 63; i++) K.cyl(0.14, 5, 0x5f7188, [-74.4 + i * 2.4, 2.4, -18.6]); K.box([160, 0.4, 0.7], 0x5f7188, [0, 5, -18.6]);
		[[-46, 12, 16, 0xf1e4cf], [-30, 15, 22, 0xe8d3bd], [-14, 11, 13, 0xf4ead9], [1, 14, 19, 0xe3cdb6], [17, 12, 15, 0xf1e4cf], [32, 15, 24, 0xe9d8c5], [48, 12, 17, 0xf4ead9], [64, 15, 21, 0xe3cdb6], [81, 14, 14, 0xf1e4cf], [-63, 14, 20, 0xf4ead9], [-80, 15, 15, 0xe3cdb6]].forEach(([x, w, h, c]) => { K.box([w, h + 30, 10], c, [x, h / 2 - 20, -52], {shadow: false}); for (let r = 0; r < 4; r++) for (let q = 0; q < 3; q++) K.box([1.6, 2, 0.2], 0x8fb3cc, [x + (q - 1) * w / 3.4, h - 8 - r * 4, -46.9], {shadow: false}); });
		for (const [x, c] of [[-16, 0x4f9560], [15.5, 0x6aa84f]]) { K.cyl(1.3, 2.4, 0xc46b45, [x, 1.1, -15.5], {r2: 1.7}); for (let i = 0; i < 5; i++) K.ball(1.25, K.mat(c, {flatShading: true}), [x + Math.cos(i * 1.26) * 1, 3.4 + (i % 2) * 0.8, -15.5 + Math.sin(i * 1.26) * 1]); } };
	W.at = (x, y, up = 0.3) => [W.o[0] + x, up, -(W.o[1] + y)];
	W.text = (t, x, y, cls = '') => K.label(t, W.at(x, y, 0.5), cls);
	W.seg = (a, b, c = INK, r = 0.1, up = 0.34) => K.add(K.bar(W.at(...a, up), W.at(...b, up), c, r));
	// A bed of mortar for c × r square metres, a thin line at every tile, a thick frame around every square metre.
	W.floor = (c = 1, r = 1, {x = 0, frame = true} = {}) => { const g = K.group(W.at(x, 0, 0)), w = c * 10, h = r * 10; g.bed = K.box([w, 0.1, h], 0xcfc8ba, [w / 2, -0.04, -h / 2], {parent: g}); const M = new THREE.MeshBasicMaterial({color: 0xa9a08f}), F = new THREE.MeshBasicMaterial({color: INK}), ln = (sx, sz, px, pz, m, y = 0.02) => { const b = new THREE.Mesh(new THREE.BoxGeometry(sx, 0.04, sz), m); b.position.set(px, y, pz); g.add(b); return b; };
		for (let i = 1; i < w; i++) ln(0.05, h, i, -h / 2, M); for (let j = 1; j < h; j++) ln(w, 0.05, w / 2, -j, M); g.frames = []; if (frame) { for (let i = 0; i <= c; i++) g.frames.push(ln(0.2, h + 0.2, i * 10, -h / 2, F, 0.26)); for (let j = 0; j <= r; j++) g.frames.push(ln(w + 0.2, 0.2, w / 2, -j * 10, F, 0.26)); } return g; };
	// Tiles. set(w, h) lays w columns and h rows from the corner. fill(list of [i, j]) lays exactly these.
	W.tiles = (nx, ny, {x = 0, colors = TILE} = {}) => { const g = K.group(W.at(x, 0, 0)); g.all = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const m = K.mesh(K.roundGeo(0.95, 0.2, 0.95, 0.05), K.mat(colors[(i + j) % 2], {roughness: 0.45}), [i + 0.5, 0.11, -(j + 0.5)], {parent: g}); m.ij = [i, j]; m.visible = false; g.all.push(m); } g.set = (w, h) => { g.w = w; g.h = h; g.all.forEach((m) => { m.visible = m.ij[0] < w && m.ij[1] < h; }); return g; }; g.count = () => g.all.filter((m) => m.visible).length; return g; };
	// The outline of a rectangle of w × h tenths, with its two lengths.
	W.outline = (w, h, {k = 1, c = INK, r = 0.13} = {}) => { W.out?.forEach((o) => K.drop(o)); W.outL?.forEach((l) => l.remove()); W.out = [[[0, 0], [w, 0]], [[w, 0], [w, h]], [[w, h], [0, h]], [[0, h], [0, 0]]].map(([a, b]) => W.seg(a, b, c, r)); W.outL = [W.text(`${num(w, 10)} מ׳`, w / 2, -0.95 * k), W.text(`${num(h, 10)} מ׳`, -1.35 * k, h / 2)]; };
	// Camera from above: the plan from (x0, y0) to (x1, y1).
	W.top = (x0, y0, x1, y1, o = {}) => K.top([W.at(x0, y1, 0), W.at(x1, y0, 0.4)], o);
	return W;
}
// The terrace: 20 × 13 tiles are laid, and a hole of 6 × 4 is left. The wooden frame is one square metre.
function terrace(S, W) { const {K} = W; W.room({top: false}); W.o = [-10, -6]; const g = W.tiles(20, 13); g.all.forEach((m) => { const [i, j] = m.ij; m.hole = i >= 12 && i < 18 && j >= 3 && j < 7; m.visible = !m.hole; m.material.color.set((i + j) % 2 ? 0xd9a27c : 0xcf9670); }); K.box([6, 0.1, 4], 0x8b8375, [W.o[0] + 15, -0.03, -(W.o[1] + 5)]); W.g = g;
	const f = K.group(); for (const s of [-1, 1]) { K.box([10.9, 0.3, 0.45], COL.wood, [0, 0.4, s * 5.225], {parent: f}); K.box([0.45, 0.3, 10.9], COL.wood, [s * 5.225, 0.4, 0], {parent: f}); } f.position.set(-4.5, 0, 0); W.wood = f; return f; }
const VIEW = [[-11.6, 0, -7.4], [10.4, 1, 7]], DIR = [0, 0.85, 1];
export function cover(S, W) { terrace(S, W); W.K.fit([[-10.4, 0, -7.4], [10.4, 2, 6.2]], {dir: DIR}); }
export async function hook(S, W) {
	const {K} = W; const f = terrace(S, W); K.fit(VIEW, {dir: DIR}); f.visible = false; await S.wait(2.6); W.holeL = [W.text('0.6 מ׳', 15, 2.2, 'y'), W.text('0.4 מ׳', 19.1, 5, 'y')]; S.sfx('tok'); await S.wait(6.2); f.visible = true; await S.anim(1, (t) => { f.position.y = 6 * (1 - t); }); S.sfx('tok'); K.label('1 מ״ר', [-4.5, 0.6, 0], 'big'); K.label('1 מ׳', [-4.5, 0.6, 6.3]); K.label('1 מ׳', [-10.9, 0.6, 0]);
}
async function hundred(S, W) {
	W.room(); W.floor(); const g = W.tiles(10, 10); W.g = g; W.top(-2.6, -1.9, 12.4, 11.8); await S.wait(0.8); W.text('1 מ׳', 5, 11.1); W.text('1 מ׳', -1.5, 5); S.sfx('tok'); await S.wait(2.3);
	await S.anim(2.2, (t) => g.set(Math.round(10 * t), 1), lin); const a = W.text('0.1 מ׳', 0.5, -0.95, 'y'); S.sfx('tok'); await S.wait(3.4); for (let j = 2; j <= 10; j++) { g.set(10, j); S.sfx('tok'); await S.wait(0.24); } const l = W.text('100 אריחים', 5, 5, 'big'); await S.wait(1.5); l.remove(); g.all.forEach((m) => { if (m.ij[0] + m.ij[1]) m.material.color.set(0xbfe3de); }); W.text(W.K.ltr(`${W.K.fr(1, 100)} = 0.01`), 3.9, 0.5, 'y'); S.sfx('good');
}
async function estimate(S, W) {
	const {K} = W; W.room(); W.floor(); const g = W.tiles(5, 3); W.g = g; W.top(-2.9, -1.9, 12.4, 11.6); await S.wait(0.5); W.outline(5, 3); S.sfx('tok'); await S.wait(5.2); await S.anim(1.2, (t) => g.set(5, Math.round(3 * t)), lin); W.text('1 מ״ר', 5, 7); await S.wait(4.2); const less = W.text('פחות מ־1', 5, 5, 'y'); S.sfx('tok'); await S.wait(2);
	// The same scale: one and a half square metres beside it.
	W.floor(2, 1, {x: 14}); const b = W.tiles(15, 10, {x: 14, colors: BAD}).set(0, 10); W.b = b; less.remove(); W.outline(5, 3, {k: 2}); await W.top(-4.6, -2.6, 35, 11.6, {sec: 1}); await S.anim(1.4, (t) => b.set(Math.round(15 * t), 10), lin); W.text('1.5 מ״ר', 21.5, 5, 'bad big'); S.sfx('bad');
}
async function hundredths(S, W) {
	W.room(); W.floor(); const g = W.tiles(5, 3).set(0, 0); W.g = g; W.outline(5, 3); W.top(-2.9, -1.9, 12.4, 11.6); await S.wait(1.4); for (let i = 1; i <= 5; i++) { g.set(i, 1); S.sfx('tok'); await S.wait(0.5); } const a = W.text('5 בשורה', 7.4, 0.5); await S.wait(1.2); g.set(5, 2); S.sfx('tok'); await S.wait(0.7); g.set(5, 3); S.sfx('tok'); const b = W.text('3 שורות', 7.4, 2.5); await S.wait(1.6); a.remove(); b.remove(); const l = W.text('15 אריחים', 7.6, 1.5, 'y'); await S.wait(2.8); l.set(W.K.ltr(`${W.K.fr(15, 100)} = 0.15`)); S.sfx('tok'); await S.wait(3.4); W.text(W.K.ltr('0.5 × 0.3 = 0.15'), 5, 5.4, 'y big'); S.sfx('good');
}
export const teach = [hundred, estimate, hundredths];
export function notes(S, W) { W.room(); W.floor(); W.g = W.tiles(5, 3).set(5, 3); W.outline(5, 3); W.top(-2.9, -1.9, 11, 11.2); W.text('1 מ״ר', 5, 7); }
export async function lab(S, W, ui) {
	const {K, C} = W, {THREE} = S, L = C.lab, lim = (v, a, b) => Math.max(a, Math.min(b, Math.round(v))); W.room(); W.floor(); const g = W.tiles(20, 10); W.g = g; W.top(-3.1, -1.9, 12, 11.4);
	// An invisible plate under the finger: the corner goes where the finger goes, from anywhere on the floor.
	const plate = K.box([60, 0.1, 40], new THREE.MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false}), [5, 0.1, -5], {shadow: false}), knob = K.ball(0.62, GOLD, [0, 0, 0]); knob.castShadow = false;
	let w = 3, h = 7, moving = false; const put = (m, n, k = 1) => { const was = `${w},${h}`; w = m; h = n; if (was !== `${w},${h}`) S.sfx('tok'); g.set(w, h); W.outline(w, h, {k}); knob.position.set(...W.at(w, h, 0.6)); }, r1 = () => ui.read([['אורך', `${num(w, 10)} מ׳`, w === 6], ['רוחב', `${num(h, 10)} מ׳`, h === 4], ['אריחים', `\`${w} × ${h} = ${w * h}\``]]), act = (m, n) => { put(m, n); r1(); }; W.act = act; act(3, 7); ui.instr(L.lay.t, L.lay);
	let stop = ui.drag([plate], {at: [0, 0.3, 0], start: (o, p) => { moving = true; }, on: (p) => act(lim(p.x, 1, 10), lim(-p.z, 1, 10)), end: () => { moving = false; }}); await ui.until(() => !moving && w === 6 && h === 4, () => act(6, 4)); stop(); K.drop(knob); S.sfx('good'); ui.read([['אריחים', '`6 × 4 = 24`', true]]); const c24 = W.text('24 אריחים', 3, 2, 'y'); await S.wait(0.8);
	// How many square metres is that? The wrong answer is laid out in its real size.
	ui.instr(L.ask.t, L.ask); while (true) { const v = await ui.choice([['`0.24`', 1], ['`2.4`', 0]]); if (v) break; S.sfx('bad'); ui.instr(L.no.t, L.no); c24.hide(); W.outline(6, 4, {k: 2.4}); const f = W.floor(3, 1, {x: 14}), b = W.tiles(24, 10, {x: 14, colors: BAD}).set(0, 10); W.b = b; await W.top(-5.4, -3.4, 45, 11.4, {sec: 0.9}); await S.anim(1.6, (t) => b.set(Math.round(24 * t), 10), lin); const l = W.text('2.4 מ״ר', 26, 5, 'bad big'); await S.wait(4.2); l.remove(); K.drop(f); K.drop(b); c24.hide(false); W.outline(6, 4); await W.top(-3.1, -1.9, 12, 11.4, {sec: 0.8}); ui.instr(L.ask.t); }
	S.sfx('good'); c24.set('0.24 מ״ר'); ui.read([['24 מאיות', '`0.6 × 0.4 = 0.24`', true]]); await S.wait(1.2); await ui.button('ממשיכים'); c24.remove();
	// One side stays 0.4, the other runs past one metre.
	W.floor(1, 1, {x: 10}); await W.top(-3.1, -2.1, 21.6, 11.6, {sec: 0.9}); const edge = K.box([0.5, 0.5, 4], GOLD, W.at(6, 2, 0.5), {shadow: false}); edge.material.emissive?.set(0x6b4d00); let far = false; const seen = new Set();
	const go = (m) => { put(m, 4, 1.4); edge.position.x = W.at(w, 0)[0]; seen.add(w < 10 ? 'less' : w === 10 ? 'same' : 'more'); ui.read([['', `\`${num(w, 10)} × 0.4 = ${num(w * 4)}\``], ['השטח', w < 10 ? 'פחות מ־`0.4`' : w === 10 ? 'בדיוק `0.4`' : 'יותר מ־`0.4`', true]]); }; W.go = go; K.drop(knob); go(6); ui.instr(L.more.t, L.more);
	stop = ui.drag([plate], {at: [0, 0.5, 0], start: () => { moving = true; }, on: (p) => go(lim(p.x, 1, 20)), end: () => { moving = false; }}); await ui.until(() => !moving && w === 15, () => go(15)); S.sfx('good'); ui.instr(L.free.t, L.free); await ui.until(() => seen.has('less') && seen.has('same'), () => { go(10); go(15); }); await S.wait(1.2); await ui.button('מה גילינו?'); stop();
}
const draw = (W, [w, h]) => { const c = Math.ceil(w / 10), r = Math.ceil(h / 10); W.room(); W.floor(c, r); W.g = W.tiles(w, h).set(0, 0); W.d = [w, h]; W.step = 0; W.c = c; const m = innerWidth < innerHeight ? 1.9 : 1; W.outline(w, h, {k: c * m}); W.top(-3.1 * c * m, -1.9 * c * m, c * 10 + 0.6, r * 10 + (c > 1 ? 3.2 * c : 0.6)); W.size = W.text('1 מ״ר', 5, h >= 6 ? 8.8 : 7.6); };
export function example(S, W) { draw(W, [12, 3]); }
export function view(S, W, ui, it, key) { if (key === 'example') { draw(W, [12, 3]); return true; } if (it.see !== 'rect') return false; draw(W, it.rect); return true; }
// Help: the first row is laid, and the other rows are one tile long. The pupil still counts.
const help = async (S, W, it, key) => { if ((it.flat && key !== 'example') || W.step) return; W.step = 1; const g = W.g, [w, h] = W.d; await S.anim(0.9, (t) => g.all.forEach((m) => { m.visible = m.ij[1] === 0 ? m.ij[0] < Math.round(w * t) : m.ij[0] === 0 && m.ij[1] < Math.round(h * t); }), lin); S.sfx('tok'); };
export const hint = (S, W, ui, it, key) => help(S, W, it, key), wrong = (S, W, ui, it, v, key) => help(S, W, it, key);
export async function after(S, W, ui, it, ok, key) { if (it.flat && key !== 'example') return; const [w, h] = W.d, g = W.g; W.step = 2; await S.anim(1, (t) => g.set(w, Math.round(h * t)), lin); S.sfx('tok'); const big = h >= 6, wide = W.c > 1; W.size.remove(); W.text(`${w * h} אריחים`, big || wide ? w / 2 : Math.max(w / 2, 3.4), big ? h / 2 : wide ? 7.5 : h + 1.3); W.text(W.K.ltr(`${num(w, 10)} × ${num(h, 10)} = ${num(w * h)}`), wide ? W.c * 5 : Math.max(w / 2, 3.9), wide ? 10 + 1.7 * W.c : big ? h + 1.1 : h + 3.4, 'y big'); }
export function end(S, W) { cover(S, W); }
// Measured from the meshes: real lengths of beds and laid parts, and tiles counted one by one.
export function probe(S, W) {
	const {K} = W, r = [], box = (L) => { const b = new S.THREE.Box3(); L.forEach((m) => { m.updateWorldMatrix(true, true); b.expandByObject(m); }); const s = b.getSize(new S.THREE.Vector3()); return [(s.x + 0.05) / 10, (s.z + 0.05) / 10]; };
	for (const [name, w, h, area] of [['lab', 6, 4, 0.24], ['lab long', 15, 4, 0.6], ['teach', 5, 3, 0.15], ['example', 12, 3, 0.36], ['p0', 7, 5, 0.35], ['p1', 8, 7, 0.56], ['twin1', 9, 6, 0.54], ['p2', 24, 5, 1.2], ['twin2', 25, 6, 1.5], ['p3', 3, 2, 0.06]]) { W.room(); const f = W.floor(Math.ceil(w / 10), 1), g = W.tiles(w, h).set(w, h), b = box(g.all.filter((m) => m.visible)), bed = K.size(f.bed); r.push([`${name}: length`, b[0], w / 10, 1e-6], [`${name}: width`, b[1], h / 10, 1e-6], [`${name}: share of the square metres`, g.count() / (bed[0] * bed[2]) * Math.ceil(w / 10), area, 1e-6]); W.outline(w, h); r.push([`${name}: outline`, K.size(W.out[0])[0] / 10, w / 10, 0.03]); }
	const t = terrace(S, W); r.push(['hole', W.g.all.filter((m) => m.hole).length, 24], ['frame inside', (K.size(t)[0] - 0.9) / 10, 1, 1e-6]); W.room(); W.floor(); r.push(['one square metre', W.tiles(10, 10).set(10, 10).count(), 100]); return r;
}
