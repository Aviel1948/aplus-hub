// h6-fraction-times: a vegetable field, 12 × 8 units, seen from above. Local (x, y) = world (x, −z), the field's corner is (−6, −4).
// Brown = empty soil, green = planted, red = tomatoes. A share of the field is always drawn from its real number; the plants are only a decoration on top.
import {makeKit, C as COL} from '../../js/kit.js';
const FW = 12, FH = 8, X0 = -FW / 2, Y0 = -FH / 2, INK = COL.ink, SOIL = 0xb98d5f, GREEN = 0x58ad4e, RED = 0xd23a30, LET = 0xa6ea4e, GT = 0x17693a, RT = 0xb3261e, lin = {easing: (t) => t};
export async function setup(S) {
	const K = makeKit(S), {THREE} = S, W = {K}, sh = S.sun.shadow.camera; Object.assign(sh, {left: -20, right: 20, top: 20, bottom: -20, far: 90}); sh.updateProjectionMatrix(); S.sun.position.set(-8, 24, 10);
	W.fr = (a, b) => K.fr(a, b); W.ex = (...p) => K.ltr(p.map((x) => (Array.isArray(x) ? K.fr(...x) : x)).join(' '));
	// Furrows: one tile = one unit, so the rows of plants sit on the ridges.
	const fc = document.createElement('canvas'); fc.width = fc.height = 64; { const c = fc.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, '#d9d9d9'); g.addColorStop(0.5, '#ffffff'); g.addColorStop(1, '#d9d9d9'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }
	const furrow = () => { const t = new THREE.CanvasTexture(fc); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 16); t.anisotropy = 8; return t; };
	W.room = ({top = true, field = true} = {}) => {
		K.start(); S.camera.near = top ? 12 : 0.4; W.step = 0; W.lineY = top ? 0.42 : 0.06; K.ground(0xa9cf86, 400); if (top) return;
		K.box([400, 0.02, 3.2], 0xe2cfa4, [0, 0.005, -8.4], {shadow: false}); if (!field) return;
		for (const [x, z, s] of [[-17, -17, 3], [-11, -20, 3.6], [2, -19, 3.1], [9, -21, 3.7], [25, -19, 3.4], [-25, -20, 3.4]]) K.tree(x, z, s, [0x5fa85a, 0x7ab65f, 0x4f9560][Math.abs(x) % 3]);
		const b = K.group([16, 0, -16]); K.box([6, 3.6, 5], 0xb9543f, [0, 1.8, 0], {parent: b}); const roof = K.poly([[-3.5, 0], [3.5, 0], [0, 2.4]], K.mat(0x6b4a3c), {depth: 5.6}); roof.position.set(16, 3.6, -18.8); K.box([2, 2.4, 0.1], 0xf1e6d4, [0, 1.2, 2.53], {parent: b});
		for (let i = -9; i < 10; i++) K.box([0.16, 0.9, 0.16], 0xd9c39a, [i * 2.6, 0.45, -10.6]); for (const y of [0.4, 0.75]) K.box([48, 0.1, 0.07], 0xd9c39a, [0, y, -10.6]);
	};
	W.lab = (t, x, y, cls = '') => K.label(t, [x, 0.5, -y], cls);
	W.bar = (a, b, c = INK, r = 0.05, h = 0.45) => K.add(K.bar([a[0], h, -a[1]], [b[0], h, -b[1]], c, r));
	const flat = (c, y, map) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({color: c, roughness: 1, map: map ?? null})); m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; return m; };
	// Put a flat rectangle exactly on [x, x + w] × [y, y + h].
	const rect = (m, x, y, w, h) => { m.visible = w > 1e-6 && h > 1e-6; if (m.visible) { m.scale.set(w, h, 1); m.position.x = x + w / 2; m.position.z = -(y + h / 2); } };
	// A field that can be divided into c columns and r rows. set(a, b): a of the width is planted, b of the planted part is red. redX: the red part stops there.
	W.field = ({c = 1, r = 1, y = Y0, color = RED, x = X0} = {}) => {
		const g = K.group(), nx = c * Math.max(1, Math.round(24 / c)), ny = r * Math.max(1, Math.round(16 / r)), dx = FW / nx, dy = FH / ny; g.c = c; g.r = r; g.x = x; g.y = y; g.n = [nx, ny]; g.soil = flat(SOIL, 0.04, furrow()); rect(g.soil, x, y, FW, FH); g.green = flat(GREEN, 0.07); g.red = flat(color, 0.1); g.add(g.soil, g.green, g.red);
		const veg = color === RED, rr = Math.min(dx, dy) * 0.3, leaf = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(rr, 1), new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.9, flatShading: true}), nx * ny), ball = new THREE.InstancedMesh(new THREE.SphereGeometry(rr * 0.52, 10, 8), K.mat(0xe0281f, {roughness: 0.35}), nx * ny * 3), M = new THREE.Matrix4(), Z = new THREE.Matrix4().makeScale(0, 0, 0); leaf.castShadow = true; leaf.frustumCulled = ball.frustumCulled = false; g.add(leaf, ball);
		g.set = (a, b = 0, {redX = a, green = true} = {}) => { g.a = a; g.b = b; rect(g.green, x, y, green ? FW * a : 0, FH); rect(g.red, x, y, FW * Math.min(redX, a), FH * b); let nr = 0, np = 0; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const u = (i + 0.5) / nx, v = (j + 0.5) / ny, k = j * nx + i, red = u < Math.min(redX, a) && v < b, on = u < a && (green || red), px = x + (i + 0.5) * dx, pz = -(y + (j + 0.5) * dy); nr += red; np += on; leaf.setMatrixAt(k, on ? M.makeScale(1, 0.75, 1).setPosition(px, 0.16, pz) : Z); leaf.setColorAt(k, new THREE.Color(red ? (veg ? 0x8d2f22 : LET) : 0x3f8f3c)); for (let q = 0; q < 3; q++) { const t = q * 2.1 + i + j; ball.setMatrixAt(k * 3 + q, red && veg ? M.makeScale(1, 1, 1).setPosition(px + Math.cos(t) * rr * 0.6, 0.27, pz + Math.sin(t) * rr * 0.6) : Z); } } for (const o of [leaf, ball]) o.instanceMatrix.needsUpdate = true; leaf.instanceColor.needsUpdate = true; g.count = {red: nr, planted: np, all: nx * ny}; return g; };
		// Lines. cols(): between the columns. rows(f): between the rows, f of the width of the field.
		const line = (w, h, px, py, col = INK) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, h), new THREE.MeshBasicMaterial({color: col})); m.position.set(px, W.lineY, -py); g.add(m); return m; }; g.edge = [[FW + 0.12, 0.12, x + FW / 2, y], [FW + 0.12, 0.12, x + FW / 2, y + FH], [0.12, FH + 0.12, x, y + FH / 2], [0.12, FH + 0.12, x + FW, y + FH / 2]].map((e) => line(...e)); g.v = []; g.h = [];
		g.cols = (n = c) => { for (let i = 1; i < n; i++) g.v.push(line(0.07, FH, x + FW * i / n, y + FH / 2, 0xffffff)); return g; };
		g.rows = (f = 1, n = r) => { if (!g.h.length) for (let j = 1; j < n; j++) g.h.push(line(1, 0.07, 0, y + FH * j / n, 0xffffff)); g.h.forEach((m) => { m.visible = f > 0; m.scale.x = Math.max(f * FW, 0.001); m.position.x = x + f * FW / 2; }); g.f = f; return g; };
		return g.set(0);
	};
	// One red part as a loose tile, to be carried to another place. (i, j) = column and row in a c × r field.
	W.tile = (c, r, i, j) => { const w = FW / c, h = FH / r, g = K.group([X0 + (i + 0.5) * w, 0.14, -(Y0 + (j + 0.5) * h)]), m = flat(RED, 0); m.scale.set(w - 0.07, h - 0.07, 1); g.add(m); for (let a = 0; a < 6; a++) for (let b = 0; b < 5; b++) { const px = ((a + 0.5) / 6 - 0.5) * w, pz = ((b + 0.5) / 5 - 0.5) * h; K.ball(0.14, 0x8d2f22, [px, 0.04, pz], {parent: g}); K.ball(0.09, 0xe0281f, [px + 0.07, 0.15, pz + 0.04], {parent: g}); } g.w = w; g.h = h; return g; };
	// Brackets along the two sides. top: the planted share of the width. side: the red share of the height.
	W.topB = (f, t, y = Y0 + FH) => { const b = W.bar([X0, y + 0.45], [X0 + FW * f, y + 0.45], GT, 0.09); b.label = W.lab(t, X0 + FW * f / 2, y + 1.3, 'big'); return b; };
	W.sideB = (f, t) => { const b = W.bar([X0 - 0.45, Y0], [X0 - 0.45, Y0 + FH * f], RT, 0.09); b.label = W.lab(t, X0 - 1.25, Y0 + FH * f / 2, 'big'); return b; };
	// The tractor drives to +x. Its seeder (x = 0 of the group) is as wide as the field: everything behind it is planted.
	W.tractor = (f = 0) => {
		const g = K.group(), B = (s, c, p) => K.box(s, c, p, {parent: g}), wheel = (r, w, x, z) => { const m = K.cyl(r, w, 0x2b3142, [x, r, z], {parent: g}); m.rotation.x = Math.PI / 2; const n = K.cyl(r * 0.5, w + 0.04, 0xf2c230, [x, r, z], {parent: g}); n.rotation.x = Math.PI / 2; };
		B([0.3, 0.16, FH], 0x5b6784, [0.1, 0.62, 0]); for (let i = 0; i < 16; i++) { B([0.34, 0.34, 0.3], i % 2 ? 0xf2c230 : 0xe0ab18, [0.1, 0.85, (i + 0.5) / 16 * FH - FH / 2]); B([0.08, 0.5, 0.08], 0x5b6784, [0.05, 0.33, (i + 0.5) / 16 * FH - FH / 2]); } B([0.7, 0.12, 0.2], 0x5b6784, [0.55, 0.62, 0]); B([1.15, 0.6, 0.8], 0x2f7fe0, [2.25, 0.95, 0]); B([0.95, 0.3, 1.15], 0x2f7fe0, [1.25, 0.72, 0]); B([0.8, 0.85, 0.95], 0xbfe0f2, [1.25, 1.3, 0]); B([0.95, 0.1, 1.1], 0xffffff, [1.25, 1.78, 0]); K.cyl(0.05, 0.6, 0x39445c, [2.45, 1.5, 0.2], {parent: g}); for (const z of [-0.62, 0.62]) { wheel(0.6, 0.32, 1.1, z); wheel(0.38, 0.26, 2.45, z * 0.9); }
		g.at = (f) => { g.f = f; g.position.x = X0 + FW * f; return g; }; return g.at(f);
	};
	// The red cart drives up the planted part, from the bottom edge.
	W.cart = (a) => { const w = FW * a, g = K.group([X0 + w / 2, 0, 0]); K.box([w, 0.3, 0.7], 0xa8322a, [0, 0.62, -0.35], {parent: g}); for (let i = 0; i < Math.round(w / 0.45); i++) for (const z of [-0.2, -0.5]) K.ball(0.19, 0xe0281f, [-w / 2 + (i + 0.5) * w / Math.round(w / 0.45), 0.86, z], {parent: g}); for (const x of [-w / 2 + 0.3, w / 2 - 0.3]) { const m = K.cyl(0.34, 0.24, 0x2b3142, [x, 0.34, -0.35], {parent: g}); m.rotation.z = Math.PI / 2; } g.at = (b) => { g.b = b; g.position.z = -(Y0 + FH * b); return g; }; return g.at(0); };
	// A crate of tomatoes, 1 × 0.7.
	W.crate = (x, z) => { const g = K.group([x, 0, z]), M = K.mat(0xc99a62), M2 = K.mat(0xb58550); K.box([1.1, 0.1, 0.8], M2, [0, 0.06, 0], {parent: g}); for (const s of [-1, 1]) { for (const y of [0.18, 0.4]) { K.box([1.1, 0.17, 0.06], M, [0, y, s * 0.4], {parent: g}); K.box([0.06, 0.17, 0.8], M, [s * 0.55, y, 0], {parent: g}); } } for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) K.ball(0.14, i * j % 4 === 3 ? 0xe2553c : 0xd9291f, [-0.38 + i * 0.255, 0.42, -0.24 + j * 0.24], {parent: g}); return g; };
	W.top = (o = {}) => K.top([[o.x0 ?? -7.7, 0, -(o.y1 ?? 5.9)], [o.x1 ?? 6.4, 0.5, -(o.y0 ?? -5.7)]], o);
	W.ask = (...p) => { W.res?.remove(); W.res = W.lab(W.ex(...p), 0, Y0 - 1.05, 'big'); return W.res; };
	return W;
}
const VIEW = [[-6.6, 0, -5], [6.8, 1.6, 4.3]], DIR = [-0.12, 0.72, 1];
export function cover(S, W) { W.room({top: false}); W.field().set(0.75, 2 / 3); W.tractor(0.75); W.K.fit(VIEW, {dir: DIR}); }
export async function hook(S, W) {
	const {K} = W; W.room({top: false}); const f = W.field(), t = W.tractor(0); K.fit(VIEW, {dir: DIR}); await S.wait(0.8); await S.anim(4.4, (u) => { t.at(0.75 * u); f.set(0.75 * u); }, lin); S.sfx('bad'); K.add(K.bar([X0, 0.08, FH / 2 + 0.35], [X0 + 9, 0.08, FH / 2 + 0.35], GT, 0.07)); K.label(W.fr(3, 4), [X0 + 4.5, 0.4, FH / 2 + 1.1], 'big'); await S.wait(4.6);
	// The red cart stands ready at the edge of the planted part. How far it will go stays a question.
	const c = W.cart(0.75); await S.anim(1, (u) => { c.position.x = X0 + 4.5 - 9 * (1 - u); }); S.sfx('tok'); K.label(`${W.fr(2, 3)} מהשתול`, [X0 + 4.5, 0.6, 0.4], 'big');
}
async function times(S, W) {
	const {K} = W; W.room({top: false, field: false}); K.fit([[-3.9, 0, -2.2], [3.9, 1.9, 2.1]], {dir: [0, 0.75, 1]}); const A = []; for (let r = 0; r < 3; r++) { for (let i = 0; i < 4; i++) A.push(W.crate(-2.4 + i * 1.6, -1.5 + r * 1.35)); S.sfx('tok'); await S.wait(0.9); }
	const l = K.label(W.ex('3 × 4 = 12'), [0, 1.75, -1.6], 'big'); await S.wait(3.4); l.remove(); A.slice(4).forEach((o) => K.drop(o)); const B = A.slice(0, 4); await S.anim(0.7, (t) => B.forEach((o) => { o.position.z = -1.5 + 1.5 * t; })); const m = K.label(W.ex([1, 2], '× 4'), [0, 1.75, -1.2], 'big'); await S.wait(2.4); B.slice(2).forEach((o) => K.alpha(o, 0.16)); K.add(K.bar([-3.1, 0.05, 0.75], [-0.1, 0.05, 0.75], RT, 0.05)); S.sfx('tok'); await S.wait(2.6); m.set(W.ex([1, 2], '× 4 = 2')); S.sfx('good');
}
async function partOf(S, W) {
	W.room(); const f = W.field({c: 5, r: 2}); W.top(); f.cols(); await S.wait(0.8); await S.anim(1.6, (t) => f.set(0.6 * t), lin); W.topB(0.6, W.fr(3, 5)); S.sfx('tok'); await S.wait(1.2); f.rows(0.6); S.sfx('tok'); await S.wait(0.7); await S.anim(1.5, (t) => f.set(0.6, t / 2)); W.sideB(0.5, W.fr(1, 2)); S.sfx('tok'); await S.wait(2.2); W.ask([1, 2], '×', [3, 5]); S.sfx('good');
}
async function count(S, W) {
	W.room(); const f = W.field({c: 5, r: 2}).cols().rows(0.6).set(0.6, 0.5); W.top(); W.topB(0.6, W.fr(3, 5)); W.sideB(0.5, W.fr(1, 2)); await S.wait(2.6); await S.anim(1.4, (t) => f.rows(0.6 + 0.4 * t)); S.sfx('tok'); await S.wait(1.6);
	const L = []; for (let j = 0; j < 2; j++) for (let i = 0; i < 5; i++) { L.push(W.lab(`${j * 5 + i + 1}`, X0 + (i + 0.5) * 2.4, Y0 + FH * (j === 0 ? 0.75 : 0.25))); S.sfx('tok'); await S.wait(0.3); } W.ask([1, 2], '×', [3, 5], '=', ['?', 10]); await S.wait(2); L.forEach((l, i) => (i < 5 || i > 7 ? l.remove() : l.set(`${i - 4}`).el.classList.add('y'))); S.sfx('tok'); await S.wait(1.8); W.ask([1, 2], '×', [3, 5], '=', [3, 10]); S.sfx('good');
}
export const teach = [times, partOf, count];
export function notes(S, W) { W.room(); W.field({c: 5, r: 2}).cols().rows(1).set(0.6, 0.5); W.top(); W.topB(0.6, W.fr(3, 5)); W.sideB(0.5, W.fr(1, 2)); }
export async function lab(S, W, ui) {
	const {K, C} = W, {THREE} = S, L = C.lab, hid = () => new THREE.MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false}); W.room(); const f = W.field({c: 4, r: 3}).cols(), tr = W.tractor(0); W.f = f; W.top({x1: 9.1});
	const arrow = (a, b) => K.add(K.arrow([a[0], 1.2, -a[1]], [b[0], 1.2, -b[1]], INK, 0.09)); let ar = arrow([-2.6, 1.7], [0.6, 1.7]); const gone = () => { if (ar) { K.drop(ar); ar = null; } };
	// 1. Plant three quarters. The tractor can go back: the field shows what is behind it.
	const q = (n, d) => `{${n}/${d}}`; // always a fraction: the bar keeps its height, so the camera does not move during a drag
	 let n = 0, moving = false, x0 = 0, f0 = 0; const t1 = () => ui.read([['שתול', q(Math.round(tr.f * 4), 4), !moving && n === 3]]), plant = (a) => { tr.at(a); f.set(a); t1(); }; K.box([4, 0.1, FH], hid(), [1.4, 1, 0], {parent: tr, shadow: false}); t1(); ui.instr(L.plant.t, L.plant);
	let stop = ui.drag([tr], {at: [0, 0.8, 0], start: (o, p) => { gone(); moving = true; x0 = p.x; f0 = tr.f; t1(); }, on: (p) => plant(Math.max(0, Math.min(1, f0 + (p.x - x0) / FW))), end: () => { moving = false; n = Math.round(tr.f * 4); plant(n / 4); S.sfx('tok'); t1(); }}); await ui.until(() => !moving && n === 3, () => { n = 3; plant(0.75); t1(); }); stop(); gone(); S.sfx('good'); W.topB(0.75, W.fr(3, 4)); await S.wait(0.7); await S.anim(1.1, (t) => { tr.position.x = 3 + 9 * t; }); K.drop(tr); W.top({sec: 0.6});
	// 2. Tomatoes on two thirds of the planted part.
	f.rows(0.75); const ca = W.cart(0.75); W.cartM = ca; K.box([9, 0.1, 2.6], hid(), [0, 1, 0], {parent: ca, shadow: false}); let k = 0, y0 = 0, b0 = 0; moving = false; ar = arrow([-1.5, -2.7], [-1.5, 0.2]); const t2 = () => ui.read([['שתול', '{3/4}'], ['עגבניות, מתוך השתול', q(Math.round(ca.b * 3), 3), !moving && k === 2]]), tom = (b) => { ca.at(b); f.set(0.75, b); t2(); }; t2(); ui.instr(L.red.t, L.red);
	stop = ui.drag([ca], {at: [0, 0.8, 0], start: (o, p) => { gone(); moving = true; y0 = -p.z; b0 = ca.b; t2(); }, on: (p) => tom(Math.max(0, Math.min(1, b0 + (-p.z - y0) / FH))), end: () => { moving = false; k = Math.round(ca.b * 3); tom(k / 3); S.sfx('tok'); t2(); }}); await ui.until(() => !moving && k === 2, () => { k = 2; tom(2 / 3); t2(); }); stop(); gone(); S.sfx('good'); W.sideB(2 / 3, W.fr(2, 3)); await S.wait(0.7); K.drop(ca);
	// 3. Which part of the whole field?
	await S.anim(1.1, (t) => f.rows(0.75 + 0.25 * t)); S.sfx('tok'); ui.instr(L.ask.t, L.ask); while (true) { const v = await ui.choice([['{6/12}', 1], ['{6/9}', 0]]); if (v) break; S.sfx('bad'); const e = [0, 1, 2].map((j) => W.lab('ריק', X0 + 10.5, Y0 + FH * (j + 0.5) / 3, 'y')); ui.instr(L.no.t, L.no); await S.wait(2.2); e.forEach((l) => l.remove()); }
	S.sfx('good'); ui.instr(L.move.t, L.move); ui.read([['אדום, מתוך כל השדה', '`{2/3} × {3/4} = {6/12}`', true]]); await S.wait(0.6); const T = [[2, 0, 0], [2, 1, 1]].map(([i, j, to]) => [W.tile(4, 3, i, j), to]); f.set(0.75, 2 / 3, {redX: 0.5}); for (const [m, to] of T) { const p = m.position.clone(), d = new THREE.Vector3(X0 + (to + 0.5) * 3, 0.14, -(Y0 + FH * 5 / 6)); await S.anim(1.1, (t) => { m.position.lerpVectors(p, d, t); m.position.y = 0.14 + Math.sin(Math.PI * t) * 1.2; }); S.sfx('tok'); } W.tiles = T.map((x) => x[0]); const hl = W.lab(W.fr(1, 2), X0 + 3, 0, 'y big'); ui.read([['אדום, מתוך כל השדה', '`{2/3} × {3/4} = {6/12} = {1/2}`', true]]); await S.wait(1.4); await ui.button('ממשיכים'); hl.remove(); T.forEach(([m]) => K.drop(m)); f.set(0.75, 2 / 3);
	// 4. The same planted part, times 1/3 up to 5/3. Above 1 the red runs on into the next field.
	S.clearLabels(); K.kept.filter((o) => o.label).forEach((o) => K.drop(o)); const g2 = W.field({c: 4, r: 3, y: Y0 + FH}).cols().rows(1); W.g2 = g2; await W.top({x0: -7.4, x1: 7.4, y0: -4.4, y1: 12.4, sec: 0.9}); W.bar([X0, Y0], [X0 + 9, Y0], 0xffc928, 0.11, 0.6); W.bar([X0 + 9, Y0], [X0 + 9, Y0 + FH], 0xffc928, 0.11, 0.6); W.bar([X0 + 9, Y0 + FH], [X0, Y0 + FH], 0xffc928, 0.11, 0.6); W.bar([X0, Y0 + FH], [X0, Y0], 0xffc928, 0.11, 0.6); W.lab(W.fr(3, 4), X0 + 10.5, 0, 'y big');
	const seen = new Set(), tell = (v) => { f.set(0.75, Math.min(1, v / 3)); g2.set(0.75, Math.max(0, v / 3 - 1), {green: false}); seen.add(v); ui.read([['', `\`{${v}/3} × {3/4} = ${v === 4 ? 1 : v === 2 ? '{1/2}' : `{${v}/4}`}\``], ['התוצאה', v < 3 ? 'פחות מ־{3/4}' : v === 3 ? 'בדיוק {3/4}' : 'יותר מ־{3/4}', true]]); }; W.tell = tell; ui.instr(L.factor.t, L.factor); ui.read([]); const sl = ui.slider({label: 'כופלים ב־', min: 1, max: 5, value: 2, fmt: (v) => (v === 3 ? '`{3/3} = 1`' : `{${v}/3}`), onInput: (v) => { if (!seen.has(v)) S.sfx('tok'); tell(v); }}); await ui.until(() => [1, 3, 5].every((v) => seen.has(v)), () => [1, 3, 5].forEach((v) => sl.set(v))); S.sfx('good'); await S.wait(0.8); await ui.button('מה גילינו?'); sl.lock();
}
// c, r, planted columns, red rows. Stage 0: what the question gives. 1: the red part, lines only where it is planted. 2: lines over the whole field and the product.
const P = {which: [3, 4, 2, 1], half: [4, 2, 3, 1], third: [5, 3, 2, 1], three5: [3, 5, 2, 3], two6: [6, 3, 5, 2], lettuce: [5, 3, 4, 2, LET]};
function draw(W, id) { const [c, r, p, k, color = RED] = P[id]; W.room(); W.f = W.field({c, r, color}).cols().set(p / c); W.top(); if (id === 'which') W.f.set(p / c, k / r).rows(p / c); else { W.topB(p / c, W.fr(p, c)); W.sideB(k / r, W.fr(k, r)); } return true; }
function crates(W) { W.room({top: false, field: false}); W.cr = []; for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) W.cr.push(W.crate(-2.4 + i * 1.6, -1.5 + r * 1.35)); W.K.fit([[-3.9, 0, -2.6], [3.9, 1.2, 2.7]], {dir: [0, 0.95, 1]}); return true; }
function chain(W) { W.room(); W.f = W.field({c: 5}).cols().set(0.8); W.top(); W.topB(0.8, W.fr(4, 5)); return true; }
export function example(S, W) { draw(W, 'lettuce'); W.f.rows(0.8).set(0.8, 2 / 3); W.step = 1; }
export function view(S, W, ui, it) { if (it.see === 'crates') return crates(W); if (it.see === 'chain') return chain(W); if (it.see === 'lettuce') { example(S, W); W.f.rows(1); return true; } return P[it.see] ? draw(W, it.see) : false; }
async function show(S, W, it, final) {
	const {K} = W, from = W.step; if (from >= (final ? 2 : 1)) return; W.step = final ? 2 : 1;
	if (it.see === 'crates') { if (from < 1) { const z = W.cr.map((o) => o.position.z); S.sfx('tok'); await S.anim(0.8, (t) => W.cr.forEach((o, i) => { o.position.z = z[i] + (Math.floor(i / 4) - 1) * 0.35 * t; })); } if (final) { W.cr.slice(4).forEach((o) => K.alpha(o, 0.16)); K.label(W.ex([1, 3], '× 12 = 4'), [0, 1.2, -2.9], 'y big'); } return; }
	if (it.see === 'chain') { if (from < 1) { W.bar([X0, -4.5], [X0 + 7.2, -4.5], INK, 0.08); W.lab('ירקות', X0 + 3.6, -5.2); S.sfx('tok'); } if (final) { await S.wait(0.5); await S.anim(1, (t) => W.f.set(0.8, 1, {redX: 0.6 - 0.2 * t})); S.sfx('tok'); await S.wait(0.5); await S.anim(1, (t) => W.f.set(0.8, 1, {redX: 0.4 - 0.2 * t})); W.lab(W.fr(1, 5), X0 + 1.2, 0, 'y big'); S.sfx('good'); } return; }
	const o = P[it.see]; if (!o) return; const [c, r, p, k] = o, f = W.f;
	if (from < 1) { if (it.see === 'which') { W.topB(p / c, W.fr(p, c)); W.sideB(k / r, W.fr(k, r)); } else if (it.see !== 'lettuce') { f.rows(p / c); await S.anim(1, (t) => f.set(p / c, k / r * t)); } S.sfx('tok'); }
	if (final) { f.set(p / c, k / r); await S.anim(1, (t) => f.rows(p / c + (1 - p / c) * t)); W.ask([k, r], '×', [p, c], '=', [k * p, r * c]); S.sfx('good'); }
}
export const wrong = (S, W, ui, it) => { if (it.see) show(S, W, it, false); }, hint = wrong, after = (S, W, ui, it) => { if (it.see) show(S, W, it, true); };
export function end(S, W) { cover(S, W); }
// Measured from the meshes: red area : field area, and the plants counted one by one.
export function probe(S, W) {
	const {K} = W, out = [], area = (m) => { const s = K.size(m); return m.visible ? s[0] * s[2] : 0; }; W.room();
	for (const [id, [c, r, p, k]] of Object.entries({...P, teach: [5, 2, 3, 1], lab: [4, 3, 3, 2]})) { const f = W.field({c, r}).cols().rows(1).set(p / c, k / r); out.push([`${id}: red of the field`, area(f.red) / area(f.soil), k * p / (r * c), 1e-6], [`${id}: red plants`, f.count.red / f.count.all, k * p / (r * c), 1e-9], [`${id}: green of the field`, area(f.green) / area(f.soil), p / c, 1e-6]); const xs = [X0, ...f.v.map((m) => m.position.x), X0 + FW], zs = [Y0, ...f.h.map((m) => -m.position.z), Y0 + FH], d = (L) => Math.max(...L.slice(1).map((v, i) => v - L[i])) - Math.min(...L.slice(1).map((v, i) => v - L[i])); out.push([`${id}: equal parts`, d(xs) + d(zs), 0, 1e-6], [`${id}: number of parts`, (xs.length - 1) * (zs.length - 1), c * r]); K.drop(f); }
	const f = W.field({c: 4, r: 3}); f.set(0.75, 2 / 3, {redX: 0.5}); const t = W.tile(4, 3, 2, 0); out.push(['moved tiles fill half', (area(f.red) + 2 * t.w * t.h) / area(f.soil), 0.5, 1e-6]); f.set(0.75, 1); const g = W.field({c: 4, r: 3, y: Y0 + FH}).set(0.75, 2 / 3, {green: false}); out.push(['five thirds of 3/4', (area(f.red) + area(g.red)) / area(f.soil), 1.25, 1e-6]); const tr = W.tractor(0.75); out.push(['seeder width', K.size(tr)[2], FH, 0.01]); crates(W); out.push(['third of the crates', W.cr.filter((o) => Math.abs(o.position.z - W.cr[0].position.z) < 1e-6).length, 4]); return out;
}
