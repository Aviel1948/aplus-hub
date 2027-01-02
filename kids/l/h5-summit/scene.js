// h5-summit: a boardwalk up a mountain. The trail is one straight line, 12 units long: its start is 0, the summit is 1.
// Boards are laid on it to scale. The hiker and the signs are drawn larger than life, as on a trail map.
import {makeKit, C as COL} from '../../js/kit.js';
const LEN = 12, ANG = Math.PI / 6, CO = Math.cos(ANG), SI = Math.sin(ANG), A = [-5.2, 0.5], P = (f, up = 0) => [A[0] + LEN * f * CO - up * SI, A[1] + LEN * f * SI + up * CO];
const TOPY = 0.24, THICK = 0.46, WID = 1.3, FIRST = COL.orange, SECOND = COL.green, REST = COL.yellow, DIR = [0, 0.3, 1], BOX = [[-6.7, 0.3, 0], [7.3, 8.6, 1]], LOW = [[-6.7, -0.1, 0], [7.3, 8.6, 5.2]];
const F = (a, b) => `<bdi dir="ltr"><span class="fr"><b>${a}</b><b>${b}</b></span></bdi>`, EQ = (t) => `<bdi dir="ltr" class="m">${t.replace(/(\d+)\/(\d+)/g, (_, a, b) => `<span class="fr"><b>${a}</b><b>${b}</b></span>`)}</bdi>`;
export async function setup(S) {
	const K = makeKit(S), {THREE} = S, W = {K};
	Object.assign(S.sun.shadow.camera, {left: -16, right: 16, top: 16, bottom: -16, far: 70}); S.sun.position.set(-7, 15, 14); S.sun.shadow.camera.updateProjectionMatrix();
	const wood = S.woodTexture('#f3ead8', 1);
	// Front view with almost no perspective: every board on the slope keeps its true share of the trail.
	W.front = (box = BOX, sec = 0) => { S.camera.fov = 2; S.camera.near = 60; S.camera.far = 4000; S.camera.updateProjectionMatrix(); return K.fit(box, {dir: DIR, sec}); };
	W.room = () => { S.camera.near = 0.05; K.start(); K.ground(0x9ccf86, 260, 0, {back: 10}); W.on = [];
		// Far ridges, then our mountain: meadow below, rock above, snow on the summit.
		for (const [x, h, r, c] of [[-26, 17, 17, 0x9fb7cf], [-8, 22, 19, 0xb1c6da], [16, 19, 18, 0xa5bdd4], [34, 15, 16, 0xb6cadc]]) { const m = K.mesh(new THREE.ConeGeometry(r, h, 7), K.mat(c, {flatShading: true}), [x, h / 2 - 1, -34], {shadow: false}); m.rotation.y = x; }
		if (K.real()) { const r = K.add(K.model.range({w: 150, d: 46, h: 13, seed: 2, snow: 0.86})); r.position.set(4, -11.5, -40); const g = K.add(K.model.grass({n: 12000, r: 16, hgt: 0.34})); g.position.set(0, 0, 4); K.kept.filter((o) => o.geometry?.type === 'ConeGeometry').forEach(K.drop); [[-3.5, 3, 0.45], [6.5, 2.4, 0.7], [8.6, 3.5, 0.4]].forEach(([x, z, k], i) => { const o = K.add(K.model.rock(k, i + 1)); o.position.set(x, k * 0.2, z); }); }
		const T = P(1), rock = (pts, c, z, d) => { if (K.real()) return null; const m = K.poly(pts, K.mat(c, K.real() ? {kind: c === 0x83bb72 ? 'grass' : c === 0xffffff ? 'plaster' : 'stone'} : {flatShading: true}), {z, depth: d}); m.castShadow = true; return m; };
		rock([[-9, -0.1], [A[0] - 1.2, A[1] - 0.02], [A[0], A[1]], P(0.55), [3, 2.3], [5, -0.1]], 0x83bb72, -4, 4.8); rock([P(0.55), T, [T[0] + 1.7, T[1]], [T[0] + 3.2, T[1] - 3], [T[0] + 5, -0.1], [5, -0.1], [3, 2.3]], 0xa79f95, -4, 4.8); rock([P(0.9), T, [T[0] + 1.7, T[1]], [T[0] + 2.2, T[1] - 1], [T[0] + 1.3, T[1] - 0.75], [T[0] + 0.5, T[1] - 1.3], [T[0] - 0.4, T[1] - 0.95]], 0xffffff, -4, 4.85);
		if (K.real()) { const line = (x) => A[1] + (x - A[0]) * Math.tan(ANG), top = (x) => x < A[0] ? Math.max(0, A[1] * (1 - (A[0] - x) / 3.4)) : x < T[0] ? line(x) : x < T[0] + 1.7 ? T[1] : Math.max(0, T[1] - (x - T[0] - 1.7) * 1.55); const m = K.add(K.model.mountain({x0: -9, x1: T[0] + 7, z0: -9, z1: 5, top, flat: 0.95, rockAt: 3.1, snowAt: 5.6})); m.position.y = 0; }
		for (const [x, z, s] of [[-8.3, -1, 1.1], [-7.4, -3, 1.4], [10.8, 1, 1.2], [12.4, -1, 1.5], [-10.5, 0, 1.5]]) K.tree(x, z, s, 0x4f9a5c);
		// Summit flag and start post.
		K.cyl(0.05, 2, COL.ink, [T[0] + 0.9, T[1] + 1, -0.3]); K.poly([[0, 0], [1.1, 0.32], [0, 0.64]], K.mat(COL.red, {side: THREE.DoubleSide}), {z: -0.3}).position.set(T[0] + 0.95, T[1] + 1.3, -0.3);
		W.G = K.group([A[0], A[1], 0]); W.G.rotation.z = ANG; W.marks = []; W.cuts = []; W.base = K.box([LEN, 0.2, WID + 0.2], K.real() ? K.mat(0xd9c3a0, {kind: 'wood'}) : K.mat(0xffffff, {map: wood}), [LEN / 2, TOPY - 0.1, 0], {parent: W.G}); };
	// A label in trail coordinates: f along the trail, `up` above it.
	W.tag = (t, f, up = 1.1, cls = 'y') => S.label(t, [LEN * f, up, 0.3], {cls, anchor: W.G});
	// Cut lines over the whole trail.
	W.cutAll = (n, color = COL.ink) => { W.cuts.forEach((c) => W.G.remove(c)); W.cuts = []; for (let i = 0; i <= n; i++) W.cuts.push(Object.assign(K.box([i % n ? 0.055 : 0.12, 0.05, WID + 0.3], color, [LEN * i / n, TOPY + 0.01, 0], {parent: W.G, shadow: false}), {f: i / n})); W.n = n; };
	// A board: starts at f0, is `len` of the trail. b.cut(n): sawn into n equal pieces.
	W.board = (f0, len, color, {n = 1, parent = W.G} = {}) => { const b = new THREE.Group(); parent.add(b); b.f0 = f0; b.len = len; b.color = color; b.position.set(LEN * f0, 0, 0); b.cut = (m) => { [...(b.parts ?? [])].forEach((p) => { b.remove(p); p.geometry.dispose(); }); const w = LEN * len / m, gap = m > 1 ? 0.07 : 0.02; b.n = m; b.parts = Array.from({length: m}, (_, i) => { const p = K.mesh(K.roundGeo(w - gap, THICK, WID, 0.05), K.mat(color, {transparent: !K.real(), kind: 'wood'}), [(i + 0.5) * w, TOPY + THICK / 2, 0], {parent: b}); p.f = f0 + (i + 1) * len / m; return p; }); return b; }; b.cut(n); W.on.push(b); return b; };
	// A board grows from its start, as the hiker walks.
	W.grow = (b, sec, hiker) => S.anim(sec, (t) => { b.visible = true; b.scale.x = Math.max(0.001, t); hiker?.at(b.f0 + b.len * t, 0.7 * Math.min(1, 5 * t, 5 * (1 - t))); }, {easing: (t) => t}).then(() => hiker?.pose(0, 0));
	W.saw = async (b, n) => { S.sfx('tok'); b.cut(n); await S.anim(0.5, (t) => b.parts.forEach((p, i) => { p.position.y = TOPY + THICK / 2 + 0.35 * Math.sin(Math.PI * t) * (i % 2 ? 0.6 : 1); })); };
	W.count = (b, from = 0) => b.parts.forEach((p, i) => W.tag(`${from + i + 1}`, p.f - b.len / b.n / 2, TOPY + THICK / 2, b.n / b.len > 9 ? 'plain num' : 'num'));
	W.hiker = (f = 0, shirt = 0x8a63d2, hair = 0x4a2f20) => {
		if (K.real()) { const g = K.add(K.model.person(1.62, {shirt, hair, hat: 0xd9b25a, pack: 0xb8392f, long: true})); g.rotation.y = Math.PI / 2; g.at = (v, s = 0) => { g.f = v; const [x, y] = P(v, TOPY + THICK); g.position.set(x, y, 0.1); g.pose(v * LEN * 2.8, s); }; g.walk = async (to, sec) => { const o = g.f; await S.anim(sec, (t) => g.at(o + (to - o) * t, 0.6 * Math.min(1, 5 * t, 5 * (1 - t))), {easing: (t) => t}); g.at(to); }; g.at(f); return g; }
		const g = K.group(), limb = (len, r, c, y, dz) => { const p = new THREE.Group(); p.position.set(0, y, dz); g.add(p); K.mesh(new THREE.CapsuleGeometry(r, len - 2 * r, 6, 14), c, [0, -len / 2, 0], {parent: p}); return p; };
		const a = limb(0.62, 0.08, 0x2b3a5e, 0.62, 0.11), b = limb(0.62, 0.08, 0x2b3a5e, 0.62, -0.11), c = limb(0.46, 0.06, 0xd9a07a, 1.06, 0.27), d = limb(0.46, 0.06, 0xd9a07a, 1.06, -0.27); for (const l of [a, b]) K.mesh(K.roundGeo(0.22, 0.1, 0.13, 0.04), 0x7a4a2a, [0.03, -0.58, 0], {parent: l});
		K.mesh(K.roundGeo(0.3, 0.55, 0.44, 0.12), shirt, [0, 0.84, 0], {parent: g}); K.mesh(K.roundGeo(0.26, 0.5, 0.4, 0.1), COL.red, [-0.25, 0.88, 0], {parent: g}); K.ball(0.19, 0xd9a07a, [0.02, 1.3, 0], {parent: g}); K.ball(0.205, hair, [-0.05, 1.35, 0], {parent: g}); const hat = K.cyl(0.3, 0.05, 0xe9c46a, [0, 1.43, 0], {parent: g}); hat.rotation.z = -0.06; K.cyl(0.17, 0.14, 0xe9c46a, [0, 1.5, 0], {parent: g}); for (const z of [-0.08, 0.08]) K.ball(0.025, COL.ink, [0.195, 1.3, z], {parent: g, shadow: false});
		g.pose = (p, s = 0.6) => { const k = Math.sin(p) * s; a.rotation.z = k; b.rotation.z = -k; c.rotation.z = -k; d.rotation.z = k; }; g.at = (v, s = 0) => { g.f = v; const [x, y] = P(v, TOPY + THICK); g.position.set(x, y, 0.15); g.pose(v * LEN * 2.8, s); }; g.walk = async (to, sec) => { const o = g.f; await S.anim(sec, (t) => g.at(o + (to - o) * t, 0.6 * Math.min(1, 5 * t, 5 * (1 - t))), {easing: (t) => t}); g.at(to); }; g.at(f); return g; };
	W.cloud = (x, y, s = 1, z = 2.4) => { if (K.real()) return z < 0 ? K.group() : K.puff([x, y + 0.1, z], [7.2 * s, 4.4 * s, 3.2 * s], 3); const g = K.group([x, y, z]); for (const [a, b, r] of [[-1.5, 0, 0.9], [-0.5, 0.45, 1.15], [0.7, 0.3, 1.1], [1.7, -0.05, 0.85], [0.1, -0.45, 1.05]]) K.ball(r * s, K.mat(0xffffff, {transparent: true, roughness: 1, emissive: 0x9fb0c4, emissiveIntensity: 0.25}), [a * s, b * s, 0], {parent: g, shadow: false}); return g; };
	return W;
}
// Two boards, one after the other: [k, n] each, as fractions of the trail.
const two = (W, [k1, n1], [k2, n2], cut = false) => { W.room(); W.a = W.board(0, k1 / n1, FIRST, {n: cut ? k1 : 1}); W.b = W.board(k1 / n1, k2 / n2, SECOND, {n: cut ? k2 : 1}); W.h = W.hiker(k1 / n1 + k2 / n2); W.la = W.tag(F(k1, n1), k1 / n1 / 2, 1.3); W.lb = W.tag(F(k2, n2), k1 / n1 + k2 / n2 / 2, 1.3); };
export function cover(S, W) { W.room(); W.board(0, 0.5, FIRST, {n: 3}); W.board(0.5, 1 / 3, SECOND, {n: 2}); W.hiker(5 / 6).pose(1, 0.4); W.cloud(-6, 7.6, 0.7, -6); W.K.fit([[-5.8, 0.2, -1], [6.6, 8.6, 1]], {dir: [-0.35, 0.22, 1]}); }
export async function hook(S, W) {
	W.room(); W.front(); const h = W.hiker(0); W.cloud(P(0.8)[0] - 0.1, P(0.8)[1] + 1.25, 1.45); W.cloud(-9, 8, 0.8, -8); const a = W.board(0, 0.5, FIRST), b = W.board(0.5, 1 / 3, SECOND); a.visible = b.visible = false; await S.wait(1.4); await W.grow(a, 3.4, h); W.tag(F(1, 2), 0.25, 1.3); await S.wait(1.4);
	await W.grow(b, 2.8, h); W.tag(`עוד ${F(1, 3)}`, 0.56, -0.7); await S.wait(0.6);
}
async function same(S, W) {
	W.room(); W.front(); const h = W.hiker(0); W.cutAll(8); await S.wait(2.2); const a = W.board(0, 3 / 8, FIRST, {n: 3}), b = W.board(3 / 8, 2 / 8, SECOND, {n: 2}); a.visible = b.visible = false; await W.grow(a, 1.4, h); W.tag(F(3, 8), 3 / 16, 1.3); await S.wait(0.5); await W.grow(b, 1.2, h); W.tag(F(2, 8), 0.5, 1.3); await S.wait(0.5); W.count(a); await S.wait(0.5); W.count(b, 3); await S.wait(2.4); S.label(EQ('3/8 + 2/8 = 5/8'), [-3, 6.6, 0], {cls: 'big'});
}
async function other(S, W) {
	two(W, [1, 2], [2, 5]); W.front(); await S.wait(6.4); const q = S.label('10 מתחלק ב־2 וגם ב־5', [-3, 6.9, 0], {}); await S.wait(2.6); W.cutAll(10); await W.saw(W.a, 5); await W.saw(W.b, 4); W.la.set(F(5, 10)); W.lb.set(F(4, 10)); await S.wait(0.5); W.count(W.a); W.count(W.b, 5); await S.wait(1.4); q.remove(); S.label(EQ('5/10 + 4/10 = 9/10'), [-3, 6.9, 0], {cls: 'big'});
}
async function down(S, W) {
	W.room(); W.front(); const h = W.hiker(0), a = W.board(0, 3 / 4, FIRST); a.visible = false; await W.grow(a, 1.8, h); const l = W.tag(F(3, 4), 0.375, 1.3); await S.wait(0.4);
	await S.wait(3.3); W.cutAll(12); await W.saw(a, 9); l.set(F(9, 12)); await S.wait(1); const q = S.label(EQ('3/4 = 9/12'), [-3.4, 6.9, 0], {}), q2 = S.label(EQ('1/3 = 4/12'), [-3.4, 5.6, 0], {}); await S.wait(3.2); q.remove(); q2.remove(); for (let i = 8; i > 4; i--) { h.walk(i / 12, 0.5); await S.anim(0.5, (t) => { a.parts[i].position.y = TOPY + THICK / 2 + 1.4 * t; a.parts[i].material.opacity = 1 - t; a.parts[i].castShadow = false; }); a.parts[i].visible = false; } h.at(5 / 12); l.remove(); W.a = a; a.parts.slice(0, 5).forEach((p, i) => W.tag(`${i + 1}`, (i + 0.5) / 12, TOPY + THICK / 2, 'num')); S.label(EQ('9/12 − 4/12 = 5/12'), [-3, 6.6, 0], {cls: 'big'});
}
export const teach = [same, other, down];
export function notes(S, W) { two(W, [1, 2], [1, 3]); W.cutAll(6); W.a.cut(3); W.b.cut(2); W.front(); }
export async function lab(S, W, ui) {
	const {K, C} = W, T = C.lab; W.room(); W.front(LOW); const h = W.hiker(0), Z = 4.2, Y = -0.02; W.h = h;
	// Boards wait on the grass in front of the mountain and turn to the slope when they come near it.
	const loose = (x, len, color, t) => { const g = K.group([x, Y, Z]), b = W.board(0, len, color, {parent: g}); g.b = b; g.len = len; g.home = [x, Y]; g.lab = S.label(t, [LEN * len / 2, TOPY + THICK / 2, WID / 2], {anchor: g}); return g; };
	const place = (g, f0) => { g.rotation.z = ANG; g.position.set(A[0] + LEN * f0 * CO, A[1] + LEN * f0 * SI, 0); g.b.f0 = f0; g.b.cut(g.b.n); }, back = (g) => { g.rotation.z = 0; g.position.set(...g.home, Z); };
	// Drag one of `list` to the trail; when it is dropped near the trail it slides to the free place f0. test(g) decides.
	const bring = async (list, f0, test, auto) => { let done = null, off = [0, 0]; const arrow = list.length === 1 ? K.add(K.arrow([list[0].home[0] + LEN * list[0].len / 2, 0.9, Z], [P(f0 + list[0].len / 2)[0], P(f0 + list[0].len / 2)[1] - 1.1, Z], COL.ink, 0.06)) : null;
		const stop = ui.drag(list, {normal: [0, 0, 1], at: [0, 0, 1], start: (g, p) => { if (arrow) arrow.visible = false; off = [g.position.x - p.x, g.position.y - p.y]; }, on: (p, _, g) => { const x = p.x + off[0], y = Math.max(-0.2, p.y + off[1] + 0.2), mx = x + LEN * g.len / 2, near = y - (A[1] + (mx - A[0]) * Math.tan(ANG)) > -3.4; g.rotation.z = near ? ANG : 0; g.position.set(x, y, near ? 1 : Z); g.near = near; }, end: async (g) => { if (!g.near) { back(g); return; } place(g, f0); S.sfx('tok'); if (await test(g)) done = g; else { await S.wait(1.5); if (!done) back(g); } }});
		await ui.until(() => done, async () => { place(auto, f0); await test(auto); done = auto; }); stop(); if (arrow) K.drop(arrow); S.sfx('good'); return done; };
	const o = loose(-6.5, 1 / 2, FIRST, F(1, 2)), g = loose(0.3, 1 / 3, SECOND, F(1, 3)); const show = (...x) => ui.read(x); show(['חתיכות על השביל', '0']);
	ui.instr(T.first.t, T.first); await bring([o], 0, () => true, o); show(['על השביל', '{1/2}']); ui.instr(T.second.t, T.second); await bring([g], 0.5, () => true, g); show(['על השביל', '`{1/2} + {1/3}`']); await S.wait(0.5); await W.front(BOX, 0.8);
	// Choose how many equal parts: a cut line has to fall exactly where each board ends.
	ui.instr(T.cut.t, T.cut); let n = 1, ok = false; const ends = [1 / 2, 5 / 6].map((f) => { const b = K.ball(0.2, COL.red, [LEN * f, TOPY + THICK + 0.25, WID / 2], {parent: W.G, shadow: false}); b.f = f; return b; }), hits = (f) => Math.abs(f * n - Math.round(f * n)) < 1e-9;
	const sl = ui.slider({label: 'חלקים שווים', min: 1, max: 12, value: 1, onInput: (v) => { n = v; W.cutAll(n); W.cuts.forEach((c) => { c.scale.y = 1; c.position.y = TOPY + THICK + 0.02; }); ends.forEach((b) => b.material.color.set(hits(b.f) ? COL.green : COL.red)); show(['חלקים בשביל', `${n}`], ['סוף הכתום', hits(1 / 2) ? 'על קו' : 'לא על קו', hits(1 / 2)], ['סוף הירוק', hits(5 / 6) ? 'על קו' : 'לא על קו', hits(5 / 6)]); S.sfx('tok'); }});
	const saw = ui.action('חותכים כאן', () => { if (n === 6) ok = true; else { const m = ends.every((b) => hits(b.f)) ? T.big : T.miss; ui.instr(m.t, m); } }, {ghost: false}); W.try = (v) => sl.set(v); await ui.until(() => ok, () => { sl.set(6); ok = true; }); sl.remove(); saw.remove(); ends.forEach((b) => W.G.remove(b)); S.sfx('good'); W.cuts.forEach((c) => { c.position.y = TOPY + 0.01; }); await W.saw(o.b, 3); await W.saw(g.b, 2); o.lab.set(F(3, 6)); g.lab.set(F(2, 6)); for (const q of [o, g]) q.lab.pos.y = TOPY + THICK + 1;
	// Tap the pieces in order; the hiker climbs one sixth at a time.
	ui.instr(T.count.t, T.count); let k = 0, busy = false; const parts = [...o.b.parts, ...g.b.parts]; parts.forEach((p, i) => { p.i = i; }); const step = async (i) => { if (i !== k || busy) return; busy = true; k++; parts[i].material.emissive.set(0x6b4a00); W.tag(`${k}`, (i + 0.5) / 6, TOPY + THICK / 2, 'num'); show(['חתיכות שעברה', `${k}`], ['חלק מהשביל', `{${k}/6}`, k === 5]); S.sfx('tok'); await h.walk(k / 6, 0.6); busy = false; };
	show(['חתיכות שעברה', '0'], ['חלק מהשביל', '0']); let stop = ui.tap(parts, (p) => step(p.i)); await ui.until(() => k === 5 && !busy, async () => { while (k < 5) await step(k); }); stop(); S.sfx('good'); await S.wait(0.8); await W.front(LOW, 0.7);
	// Which yellow board closes the gap to the summit?
	ui.instr(T.gap.t, T.gap); show(['עברה', '{5/6}', true], ['נשאר', '?']); const Yl = [loose(-6.4, 1 / 4, REST, F(1, 4)), loose(-2.4, 1 / 6, REST, F(1, 6)), loose(0.6, 1 / 3, REST, F(1, 3))]; W.loose = Yl; await bring(Yl, 5 / 6, (b) => { if (Math.abs(b.len - 1 / 6) < 1e-9) return true; ui.instr(T.long.t, T.long); return false; }, Yl[1]); ui.instr(T.fit.t, T.fit); show(['עברה', '{5/6}', true], ['נשאר', '{1/6}', true]); Yl.forEach((b) => { if (b !== Yl[1]) { b.lab.remove(); K.drop(b); } }); await W.front(BOX, 0.7); await S.wait(0.4); await ui.button('מה גילינו?');
}
export function example(S, W) { two(W, [1, 4], [2, 3]); W.front(); }
// The engine's help text is almost white on pink (center.css .hint); make it readable here.
const dark = () => { const f = document.querySelector('#fb'); if (f) f.style.color = 'var(--in)'; };
const SETS = {ex: [[1, 4], [2, 3], 12, 3, 8], p0: [[2, 7], [4, 7], 7, 2, 4], p1: [[1, 3], [2, 5], 15, 5, 6], p1b: [[1, 4], [2, 5], 20, 5, 8], p2: [[1, 4], [1, 2], 4, 1, 2]};
const fine = (S, W, [, , n, a, b], full) => { if (!W.fine) { W.fine = true; W.cutAll(n); W.saw(W.a, a); W.saw(W.b, b); } if (full && !W.counted) { W.counted = true; W.count(W.a); W.count(W.b, a); } };
export function view(S, W, ui, it) {
	W.fine = W.counted = false; const s = SETS[it.see]; if (s) { two(W, s[0], s[1]); if (it.see === 'ex') { W.la.set(F(3, 12)); W.lb.set(F(8, 12)); fine(S, W, s); } if (it.see === 'p0') { W.la.remove(); W.lb.remove(); W.cutAll(7); W.a.cut(2); W.b.cut(4); W.fine = true; } if (it.see === 'p2') { const f = 2 / 6; S.label(`נועם: ${F(2, 6)}`, [...P(f, -1.1), 1], {cls: 'bad'}); W.G.add(W.K.bar([LEN * f, -0.75, 0.8], [LEN * f, 1, 0.8], COL.red, 0.06)); } W.front(); return true; }
	if (it.see === 'chal') { W.room(); W.cutAll(2); W.G.add(W.K.bar([LEN / 2, 0, 0.8], [LEN / 2, 1.6, 0.8], COL.ink, 0.06)); W.tag(F(1, 2), 0.5, -0.75); W.hiker(0); W.front(); return true; } return false;
}
export function wrong(S, W, ui, it) { const s = SETS[it.see]; if (s) fine(S, W, s, it.see === 'p0'); } export function hint(S, W, ui, it) { dark(); wrong(S, W, ui, it); }
export function after(S, W, ui, it) { const s = SETS[it.see]; if (s) fine(S, W, s, true); if (it.see === 'chal' && !W.counted) { W.counted = true; W.cutAll(6); W.board(0, 1 / 3, FIRST, {n: 2}); W.board(1 / 3, 1 / 6, SECOND); W.tag(F(1, 3), 1 / 6, 1.3); W.tag(F(1, 6), 5 / 12, 1.3); } }
export function end(S, W) { cover(S, W); }
// Shares of the trail, measured from the boards themselves.
export function probe(S, W) {
	const {THREE} = S, r = [], ends = (ms) => { W.G.updateWorldMatrix(true, true); let lo = 1e9, hi = -1e9; for (const m of ms) { m.updateWorldMatrix(true, false); m.geometry.computeBoundingBox(); for (const x of [m.geometry.boundingBox.min.x, m.geometry.boundingBox.max.x]) { const v = W.G.worldToLocal(m.localToWorld(new THREE.Vector3(x, 0, 0))); lo = Math.min(lo, v.x); hi = Math.max(hi, v.x); } } return [lo, hi]; }, L = () => { const e = ends([W.base]); return e[1] - e[0]; }, share = (b) => { const e = ends(b.parts); return (e[1] - e[0]) / L(); };
	for (const [k, s] of Object.entries(SETS)) { two(W, s[0], s[1]); r.push([`${k} first`, share(W.a), s[0][0] / s[0][1], 0.003], [`${k} second`, share(W.b), s[1][0] / s[1][1], 0.003], [`${k} together`, ends(W.b.parts)[1] / L(), (s[3] + s[4]) / s[2], 0.003]); W.a.cut(s[3]); W.b.cut(s[4]); const g = (b) => (b.parts[1] ?? b.parts[0]).position.x - (b.parts[1] ? b.parts[0].position.x : 0); if (W.a.n > 1 && W.b.n > 1) r.push([`${k} equal pieces`, g(W.a) - g(W.b), 0, 1e-6], [`${k} piece`, g(W.a) / L(), 1 / s[2], 1e-6]); }
	two(W, [1, 2], [1, 3]); r.push(['5/6 reached', ends(W.b.parts)[1] / L(), 5 / 6, 0.003], ['trail length', L(), 12, 1e-6]); const v = new THREE.Vector3(), w = W.G.localToWorld(new THREE.Vector3(LEN * 5 / 6, TOPY + THICK, 0)); W.h.getWorldPosition(v); r.push(['hiker stands at 5/6', Math.hypot(v.x - w.x, v.y - w.y), 0, 1e-6]); W.cutAll(6); r.push(['cut lines', W.cuts.length, 7], ['cut under joint', W.cuts.filter((c) => Math.abs(c.position.x - ends(W.a.parts)[1]) < 0.02).length, 1]); return r;
}
