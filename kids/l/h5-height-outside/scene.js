// h5-height-outside: iron frames on a stage in a sculpture park. 1 unit = 1 m, every shape stands in the plane z = 0 and is seen from the front.
// Every height is computed: foot = the point of the line closest to the corner. Nothing is placed by hand.
import {makeKit, C as COL} from '../../js/kit.js';
const INK = 0x17223f, IRON = 0xc8553d, BLUE = 0x1f5fd0, GREEN = 0x1c8a58, VIO = 0x7a3fc0, GOLD = 0xf2b418, L = (t) => `<bdi dir="ltr" class="m">${t}</bdi>`;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], dot = (a, b) => a[0] * b[0] + a[1] * b[1], len = (a) => Math.hypot(...a);
// The height from V to the line PQ: foot, place along PQ (0…1 = on the side itself), length.
const foot = (V, P, Q) => { const d = sub(Q, P), t = dot(sub(V, P), d) / dot(d, d), F = [P[0] + t * d[0], P[1] + t * d[1]]; return {F, t, h: len(sub(V, F)), out: t < -1e-9 || t > 1 + 1e-9}; };
const TRI = [[0, 0], [3, 0], [6, 4]], ACUTE = [[0, 0], [6, 0], [2, 4]], RIGHT = [[0, 0], [5, 0], [0, 3.6]], OBT = [[0, 0], [4, 0], [6.5, 3.6]], PAR = [[0, 0], [5, 0], [7, 3.4], [2, 3.4]];
export async function setup(S) {
	const K = makeKit(S), {THREE} = S, W = {K}, UP = new THREE.Vector3(0, 1, 0); S.sun.position.set(-6, 14, 16); Object.assign(S.sun.shadow.camera, {left: -16, right: 16, top: 16, bottom: -16, far: 60}); S.sun.shadow.camera.updateProjectionMatrix();
	W.room = (x0 = -4, x1 = 11) => { S.camera.near = 0.05; K.start(); W.did = {}; W.tags = []; K.sky('#cfe6f5', '#eef6ef'); K.ground(0x8fc276, 400, -0.75); const stone = K.mat(0xd9d4c8);
		K.box([x1 - x0, 0.5, 3.4], stone, [(x0 + x1) / 2, -0.36, -0.6]); K.box([x1 - x0 + 0.8, 0.3, 4.4], K.mat(0xc4beb0), [(x0 + x1) / 2, -0.66, -0.6]);
		for (const [x, z, s] of [[-7, -14, 1.9], [-10.5, -18, 2.4], [14, -15, 2.1], [18, -19, 2.5], [-15, -16, 2], [22, -14, 1.8]]) K.tree(x, z, s, [0x77b072, 0x6aa565][Math.abs(x) % 2 | 0]);
		const hedge = K.mat(0xa9cf9b, {roughness: 1}); K.box([90, 1.1, 2], hedge, [0, -0.2, -24], {shadow: false}); };
	W.cam = (b, o = {}) => { S.camera.near = 6; return K.front([[b[0], b[1], 0], [b[2], b[3], 0]], {dir: [0, 0.035, 1], pad: 0.94, ...o}); };
	// A round bar that can be moved: s.to(a, b).
	W.seg = (a, b, color, r = 0.05, z = 0) => { const m = K.mesh(new THREE.CylinderGeometry(1, 1, 1, 20), typeof color === 'number' ? K.mat(color, {roughness: 0.5}) : color, [0, 0, 0]); m.to = (p, q) => { m.a = p; m.b = q; const A = new THREE.Vector3(p[0], p[1], z), d = new THREE.Vector3(q[0], q[1], z).sub(A), l = Math.max(1e-4, d.length()); m.position.copy(A).addScaledVector(d, 0.5); m.scale.set(r, l, r); m.quaternion.setFromUnitVectors(UP, d.normalize()); return m; }; return m.to(a, b); };
	// An iron frame: sides[i] goes from corner i to corner i + 1.
	W.frame = (pts, color = IRON) => { const f = {pts: [], sides: [], knobs: []}, n = pts.length; for (let i = 0; i < n; i++) { f.sides.push(W.seg([0, 0], [1, 0], color, 0.1)); f.knobs.push(K.ball(0.13, color, [0, 0, 0])); } f.set = (p) => { f.pts = p; f.sides.forEach((s, i) => s.to(p[i], p[(i + 1) % n])); f.knobs.forEach((b, i) => b.position.set(p[i][0], p[i][1], 0)); }; f.set(pts); return f; };
	W.names = (f, names = ['A', 'B', 'C', 'D'], k = 0.55) => { const c = [0, 1].map((i) => f.pts.reduce((a, p) => a + p[i], 0) / f.pts.length); f.pts.forEach((p, i) => { const d = sub(p, c), l = len(d); W.tags.push(K.label(L(names[i]), [p[0] + d[0] / l * k, p[1] + d[1] / l * k, 0])); }); };
	// The dashed continuation of side PQ up to the foot, and a little further.
	W.more = (H, P, Q, color = INK) => { if (!H.out) return null; const from = H.t < 0 ? P : Q, d = sub(H.F, from), l = len(d), e = [H.F[0] + d[0] / l * 0.5, H.F[1] + d[1] / l * 0.5]; const g = K.dash([...from, 0.02], [...e, 0.02], color, 0.035, Math.max(4, Math.round(l * 3.2))); g.a = from; g.b = e; return g; };
	W.square = (V, P, Q, color, s = 0.36) => { const H = foot(V, P, Q), m = H.t > 0.5 ? P : Q, u = sub(m, H.F), v = sub(V, H.F); const g = K.right([...H.F, 0.14], [...u, 0], [...v, 0], s, color, 0.03); g.u = u; g.v = v; return g; };
	// The whole height: continuation, wire, right angle.
	W.height = (V, P, Q, color = BLUE, {dash = true, mark = true, r = 0.055} = {}) => { const H = foot(V, P, Q); return {...H, V, P, Q, dash: dash ? W.more(H, P, Q) : null, wire: W.seg(V, H.F, color, r, 0.14), mark: mark ? W.square(V, P, Q, color) : null}; };
	W.grow = async (V, P, Q, color = BLUE, sec = 0.9) => { const H = foot(V, P, Q); const w = W.seg(V, V, color, 0.055, 0.14); await S.anim(sec, (t) => w.to(V, [V[0] + (H.F[0] - V[0]) * t, V[1] + (H.F[1] - V[1]) * t])); S.sfx('tok'); return {...H, V, P, Q, wire: w}; };
	W.grid = (x0, y0, x1, y1) => { const m = K.mat(0x8a9dbb); K.box([x1 - x0 + 0.3, y1 - y0 + 0.3, 0.1], K.mat(0xfdfdf8, {emissive: 0xffffff, emissiveIntensity: 0.25}), [(x0 + x1) / 2, (y0 + y1) / 2, -0.42]); for (let x = x0; x <= x1; x++) K.box([0.035, y1 - y0, 0.03], m, [x, (y0 + y1) / 2, -0.3], {shadow: false}); for (let y = y0; y <= y1; y++) K.box([x1 - x0, 0.035, 0.03], m, [(x0 + x1) / 2, y, -0.3], {shadow: false}); };
	W.note = (t, p, cls = '') => { const l = K.label(t, [...p, 0.2], cls); W.tags.push(l); return l; };
	return W;
}
export function cover(S, W) { W.room(); W.frame(TRI); W.K.fit([[0, -0.3, -0.5], [6.3, 4.2, 0.5]], {dir: [-0.35, 0.16, 1], pad: 0.86}); }
export async function hook(S, W) { W.room(); const f = W.frame(TRI); W.cam([-1.4, -1, 7.6, 5]); await S.wait(3.4); f.sides[0].material.color.set(GOLD); S.sfx('tok'); await S.wait(3); f.knobs[2].material.color.set(BLUE); f.knobs[2].scale.setScalar(1.5); S.sfx('tok'); await S.wait(1.6); }
async function what(S, W) {
	W.room(); const f = W.frame(ACUTE), [A, B, C] = ACUTE; W.cam([-1, -1, 7, 5.2]); await S.wait(1); f.knobs[2].material.color.set(BLUE); f.knobs[2].scale.setScalar(1.4); S.sfx('tok'); await S.wait(1.4); f.sides[0].material.color.set(GOLD); S.sfx('tok'); await S.wait(1.8); await W.grow(C, A, B, BLUE, 1.6); await S.wait(0.5); W.square(C, A, B, BLUE); S.sfx('tok'); W.note('גובה', [2.75, 1.9], 'y big'); await S.wait(2.6);
	f.sides[1].material.color.set(COL.red); W.note('לא גובה', [5.1, 2.3], 'bad'); W.K.arc([6, 0, 0.14], 0.9, 180, 135, COL.red, 0.04);
}
async function outside(S, W) {
	W.room(); const f = W.frame(OBT), [A, B, C] = OBT, H = foot(C, A, B); W.cam([-1, -1, 7.6, 4.8]); await S.wait(1); W.K.arc([4, 0, 0.14], 0.75, 180, Math.atan2(3.6, 2.5) * 180 / Math.PI, COL.orange, 0.05); S.sfx('tok'); await S.wait(2.6); f.sides[0].material.color.set(GOLD); const w = await W.grow(C, A, B, BLUE, 1.5); await S.wait(1.8);
	const d = W.more(H, A, B); d.children.forEach((c) => { c.visible = false; }); for (const c of d.children) { c.visible = true; S.sfx('tok'); await S.wait(0.13); } await S.wait(1); W.square(C, A, B, BLUE); S.sfx('tok'); W.note('גובה', [7.15, 1.8], 'y big'); W.out = w;
}
// Three heights of one triangle, one colour each.
const three = (W, T) => [[T[2], T[0], T[1], BLUE], [T[0], T[1], T[2], GREEN], [T[1], T[2], T[0], VIO]];
async function all3(S, W) {
	const {K} = W; W.room(); const f = W.frame(ACUTE); W.cam([-1, -1, 7, 5.2]); await S.wait(1.6); W.hs = []; for (const [V, P, Q, c] of three(W, ACUTE)) { const s = f.sides[ACUTE.indexOf(P)]; s.material.color.set(GOLD); const h = await W.grow(V, P, Q, c, 0.8); h.mark = W.square(V, P, Q, c, 0.3); W.hs.push(h); await S.wait(0.35); s.material.color.set(IRON); } await S.wait(1.4);
	W.room(); const R = RIGHT, g = W.frame(R, IRON); W.cam([-1.4, -1, 6.4, 4.8]); await S.wait(1.6); W.square(R[2], R[0], R[1], INK, 0.42); S.sfx('tok'); await S.wait(1.2); W.seg(R[2], R[0], BLUE, 0.06, 0.14); S.sfx('tok'); await S.wait(0.6); W.seg(R[1], R[0], VIO, 0.06, 0.14); S.sfx('tok'); await S.wait(1.6); W.hr = await W.grow(R[0], R[1], R[2], GREEN, 0.9); W.square(R[0], R[1], R[2], GREEN, 0.3); W.g = g;
}
async function para(S, W) {
	W.room(); const f = W.frame(PAR, 0x3f7f93), [A, B, C, D] = PAR; W.cam([-1, -1, 8, 4.6]); await S.wait(1.6); f.sides[0].material.color.set(GOLD); W.h1 = await W.grow(D, A, B, BLUE, 1); W.square(D, A, B, BLUE); await S.wait(2); const H = foot(C, A, B); W.more(H, A, B); S.sfx('tok'); W.h2 = await W.grow(C, A, B, VIO, 1); W.square(C, A, B, VIO); await S.wait(1.4); W.note('=', [4.5, 1.7], 'y big'); W.seg([2.15, 1.7], [4.1, 1.7], INK, 0.02, 0.1); W.seg([4.9, 1.7], [6.85, 1.7], INK, 0.02, 0.1); S.sfx('tok');
}
export const teach = [what, outside, all3, para];
export function notes(S, W) { W.room(); W.frame(OBT); W.height(OBT[2], OBT[0], OBT[1]); W.cam([-1, -1, 7.6, 4.8]); }
// The same triangle standing on its side i, rolled by turning it, never mirrored. Centred on x = 2.5.
const stand = (i, turn = null) => { const P = TRI[i], Q = TRI[(i + 1) % 3], a = turn ?? -Math.atan2(Q[1] - P[1], Q[0] - P[0]), R = TRI.map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]), y = Math.min(...R.map((p) => p[1])), xs = R.map((p) => p[0]), m = (Math.min(...xs) + Math.max(...xs)) / 2; return R.map((p) => [p[0] - m + 2.5, p[1] - y]); };
const angle = (i) => { const P = TRI[i], Q = TRI[(i + 1) % 3]; return -Math.atan2(Q[1] - P[1], Q[0] - P[0]); };
export async function lab(S, W, ui) {
	const {K, C} = W, T = C.lab, {THREE} = S, tell = (o) => ui.instr(o.t, o), COLS = [BLUE, GREEN, VIO]; W.room(-4, 9); const f = W.frame(TRI), done = [], outs = new Set(); W.f = f; W.cam([-1.9, -1, 6.9, 5.1]); let cur = 0, ang = angle(0); f.set(stand(0)); f.done = done;
	const read = () => ui.read([['גבהים', `${done.length} מתוך 3`, done.length === 3], ['מחוץ למשולש', `${outs.size}`, false]]), hidden = (s) => new THREE.MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false}); read(); let kept = [];
	// On the stage only the height of the side below is drawn: the others would go through the stone. At the end all three.
	let all = false; const redraw = () => { kept.forEach((o) => K.drop(o)); kept = []; done.forEach((i) => { if (!all && i !== cur) return; const p = f.pts, h = W.height(p[(i + 2) % 3], p[i], p[(i + 1) % 3], COLS[i], {r: 0.04}); kept.push(h.wire, h.mark, ...(h.dash ? [h.dash] : [])); }); };
	const measure = async (i) => {
		const p = f.pts, A = p[i], B = p[(i + 1) % 3], V = p[(i + 2) % 3], H = foot(V, A, B), c = COLS[i]; f.sides[i].material.color.set(GOLD); const wire = W.seg(V, [V[0], V[1] - 0.55], c, 0.05, 0.14), bob = K.group([V[0], V[1] - 0.55, 0.14]); const tip = K.mesh(new THREE.ConeGeometry(0.17, 0.42, 28), c, [0, -0.02, 0], {parent: bob}); tip.rotation.x = Math.PI; K.ball(0.17, c, [0, 0.2, 0], {parent: bob}); K.mesh(new THREE.BoxGeometry(1.3, 1.3, 0.3), hidden(), [0, 0, 0.3], {parent: bob, shadow: false}).receiveShadow = false;
		const put = (y) => { y = Math.max(0, Math.min(V[1] - 0.3, y)); bob.position.y = y + 0.23; wire.to(V, [V[0], y]); bob.y = y; }; put(V[1] - 0.6); const ar = K.add(K.arrow([V[0] + 0.45, V[1] - 0.5, 0.2], [V[0] + 0.45, V[1] - 1.5, 0.2], INK, 0.05)); tell(T.drop);
		let down = false, held = false; const lower = () => { down = true; put(0); }, stop = ui.drag([bob], {normal: [0, 0, 1], start: () => { held = true; ar.visible = false; }, on: (q) => put(q.y), end: () => { held = false; if (bob.y < 0.35) lower(); }}); await ui.until(() => down && !held, lower); stop(); K.drop(ar); S.sfx('tok'); await S.anim(0.3, (t) => bob.scale.setScalar(1 - t)); K.drop(bob);
		if (H.out) { tell(T.ext); const from = H.t < 0 ? A : B, s = Math.sign(H.F[0] - from[0]), D = Math.abs(H.F[0] - from[0]), h = K.ball(0.24, GOLD, [from[0], from[1], 0.2]), hit = K.mesh(new THREE.BoxGeometry(1.3, 1.4, 0.3), hidden(), [0, 0, 0.3], {parent: h, shadow: false}), bits = Array.from({length: Math.round((D + 0.5) * 3.2)}, (_, k) => { const b = W.seg([from[0] + s * (k + 0.15) / 3.2, 0], [from[0] + s * (k + 0.7) / 3.2, 0], INK, 0.035, 0.02); b.visible = false; return b; }), a2 = K.add(K.arrow([from[0] + s * 0.4, 0.55, 0.2], [from[0] + s * 1.5, 0.55, 0.2], INK, 0.05)); hit.receiveShadow = false; let far = 0, hold = false; const ext = (d) => { far = Math.max(0, Math.min(D + 0.45, d)); h.position.x = from[0] + s * far; bits.forEach((b, k) => { b.visible = (k + 0.7) / 3.2 <= far + 0.1; }); };
			const st = ui.drag([h], {normal: [0, 0, 1], start: () => { hold = true; a2.visible = false; }, on: (q) => ext((q.x - from[0]) * s), end: () => { hold = false; }}); await ui.until(() => far > D - 0.12 && !hold, () => ext(D + 0.45)); st(); K.drop(a2); K.drop(h); ext(D + 0.45); bits.forEach((b) => K.drop(b)); outs.add(i); }
		K.drop(wire); done.push(i); redraw(); S.sfx('good'); f.sides[i].material.color.set(IRON); read(); tell(H.out ? T.out : T.in); await S.wait(ui.fast ? 0 : 2.6);
	};
	await measure(0); const Z = [0, 1, 2].map((i) => { const m = K.mesh(new THREE.BoxGeometry(1, 1, 1), hidden(), [0, 0, 0.1], {shadow: false}); m.receiveShadow = false; m.i = i; return m; });
	while (done.length < 3) { tell(T.turn); Z.forEach((m) => { const [a, b] = [f.pts[m.i], f.pts[(m.i + 1) % 3]], d = sub(b, a); m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.1); m.rotation.z = Math.atan2(d[1], d[0]); m.scale.set(len(d) * 0.86, 0.75, 0.2); f.sides[m.i].material.color.set(done.includes(m.i) ? IRON : GOLD); });
		let next = -1; const go = (i) => { if (done.includes(i)) return tell(T.same); next = i; S.sfx('tok'); }, stop = ui.tap(Z, (o) => go(o.i)); await ui.until(() => next >= 0, () => go([1, 2].find((i) => !done.includes(i)))); stop(); f.sides.forEach((s) => s.material.color.set(IRON));
		let to = angle(next); while (to > ang + 1e-9) to -= 2 * Math.PI; while (to < ang - Math.PI) to += 2 * Math.PI; const a0 = ang; cur = next; redraw(); await S.anim(1.5, (t) => { f.set(stand(0, a0 + (to - a0) * t)); redraw(); }); ang = to; f.set(stand(cur)); redraw(); await measure(cur); }
	Z.forEach((m) => K.drop(m)); const a0 = ang; let to = angle(0); while (to < a0 - Math.PI) to += 2 * Math.PI; while (to > a0 + Math.PI) to -= 2 * Math.PI; all = true; const up = (t) => { f.set(stand(0, a0 + (to - a0) * t).map(([x, y]) => [x, y + 2.3 * t])); redraw(); }; W.cam([-1.9, -1, 6.9, 7], {sec: 1.2}); await S.anim(1.8, up); up(1); tell(T.all); await ui.button('מה גילינו?');
}
const EX = [[0, 0], [3, 0], [5, 4]], P0 = {P: [0, 0], Q: [4, 3], R: [7, 1.5]}, LONG = {p1: [[0, 0], [6, 0], [9, 4]], p1b: [[0, 0], [5, 0], [11, 8]]};
export function example(S, W) { W.room(); W.grid(-1, 0, 7, 5); const f = W.frame(EX); W.names(f, undefined, 0.6); W.cam([-1.2, -1, 7.2, 5.2]); W.did = {}; }
export function view(S, W, ui, it) {
	if (it.see === 'ex') { example(S, W); W.did.dash = Promise.resolve(W.more(foot(EX[2], EX[0], EX[1]), EX[0], EX[1])); return true; }
	if (it.see === 'p0') { W.room(); const {P, Q, R} = P0, H = foot(R, P, Q), f = W.frame([P, R, Q]); W.seg(P, Q, GOLD, 0.115); W.more({...H, F: [7, 5.25], t: 2}, P, Q); W.three = [W.seg(R, [2, 1.5], COL.orange, 0.055, 0.14), W.seg(R, [7, 5.25], VIO, 0.055, 0.14), W.seg(R, H.F, BLUE, 0.055, 0.14)]; W.cam([-0.7, -1, 8.2, 6]); W.did = {}; return true; }
	const T = LONG[it.see]; if (!T) return false; const [A, B, C] = T, H = foot(C, A, B), mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], big = C[1] > 5; W.room(-4, C[0] + 3); W.names(W.frame(T), undefined, big ? 0.85 : 0.6); W.h = W.height(C, A, B, 0x56627a, {mark: false}); const m1 = mid(A, B), m2 = mid(B, C), m3 = mid(C, H.F); W.note(`${B[0]} מ׳`, [m1[0], -0.5]); W.note(`${Math.round(len(sub(C, B)))} מ׳`, [m2[0] + (big ? 1.25 : 0.68), m2[1] - (big ? 0.5 : 0.35)]); W.note(`${C[1]} מ׳`, [m3[0] + (big ? 1 : 0.6), m3[1]]); W.cam([-0.8, big ? -1.5 : -1, C[0] + (big ? 1.9 : 1.3), C[1] + 1]); W.did = {}; return true;
}
async function show(S, W, it, full) {
	if (it.flat || !it.see) return; const d = W.did, once = (k, f) => (d[k] ??= Promise.resolve(W.did === d ? f() : 0));
	if (it.see === 'ex') { const [A, B, C] = EX; await once('h', async () => { await W.grow(C, A, B, BLUE, 0.9); W.square(C, A, B, BLUE); }); if (full) once('n', () => { for (let i = 0; i < 4; i++) W.note(`${i + 1}`, [5.4, 3.5 - i], 'y num'); for (let i = 0; i < 2; i++) W.note(`${i + 1}`, [3.6 + i * 0.82, 0.36], 'num'); }); return; }
	if (it.see === 'p0') { const {P, Q, R} = P0; if (!full) return once('s', () => { W.rulers = [[2, 1.5], [7, 5.25]].map(([x, y]) => { const m = W.K.poly([[x, y], [x - 1.2, y - 0.9], [x + 0.9, y - 1.2]], W.K.glass(0x2f9e6b, 0.45), {z: 0.2}); m.corner = W.K.right([x, y, 0.22], [-4, -3, 0], [3, -4, 0], 0.32, GREEN, 0.025); return m; }); S.sfx('tok'); }); await once('m', () => { W.rulers?.forEach((m) => { m.visible = m.corner.visible = false; }); W.square(R, P, Q, BLUE); W.three.slice(0, 2).forEach((s) => W.K.alpha(s, 0.25)); S.sfx('tok'); }); return; }
	const [A, B, C] = LONG[it.see]; await once('m', () => { W.square(C, A, B, BLUE, C[1] > 5 ? 0.6 : 0.36); S.sfx('tok'); }); if (full) once('c', () => { W.h.wire.material.color.set(BLUE); W.h.wire.scale.x = W.h.wire.scale.z = 0.085; });
}
export const hint = (S, W, ui, it) => show(S, W, it, false);
export const wrong = hint;
export const after = (S, W, ui, it) => show(S, W, it, true);
export function end(S, W) { cover(S, W); }
// Right angles, lengths and places, read back from the drawn bars.
export function probe(S, W) {
	const {THREE} = S, r = [], ends = (m) => { m.updateWorldMatrix(true, true); return [-0.5, 0.5].map((y) => m.localToWorld(new THREE.Vector3(0, y, 0))); }, cos = (a, b) => { const [p, q] = ends(a), [u, v] = ends(b); return q.sub(p).normalize().dot(v.sub(u).normalize()); }, long = (m) => { const [p, q] = ends(m); return p.distanceTo(q); };
	W.room(); for (const [n, T, want] of [['acute', ACUTE, 0], ['obtuse', OBT, 2], ['lab', TRI, 2], ['right', RIGHT, 0]]) { const f = W.frame(T); let out = 0; three(W, T).forEach(([V, P, Q, c], i) => { const h = W.height(V, P, Q, c); out += h.out ? 1 : 0; if (h.h > 1e-6) r.push([`${n} height ${i} square`, cos(h.wire, f.sides[i]), 0, 1e-6]); if (h.dash) { const d = sub(h.dash.b, h.dash.a), s = sub(Q, P); r.push([`${n} dash ${i} on the line`, Math.abs(d[0] * s[1] - d[1] * s[0]), 0, 1e-9]); } }); r.push([`${n} outside`, out, want]); }
	for (const i of [0, 1, 2]) { const p = stand(i), h = foot(p[(i + 2) % 3], p[i], p[(i + 1) % 3]); r.push([`lab on side ${i}: flat`, Math.abs(p[i][1]) + Math.abs(p[(i + 1) % 3][1]), 0, 1e-9], [`lab height ${i}`, h.h, [4, 2.4, 12 / Math.sqrt(52)][i], 1e-9], [`lab side ${i}`, len(sub(p[(i + 1) % 3], p[i])), [3, 5, Math.sqrt(52)][i], 1e-9]); const c = sub(p[1], p[0]), e = sub(p[2], p[0]); r.push([`lab turn ${i}, not mirrored`, c[0] * e[1] - c[1] * e[0], 12, 1e-9]); }
	view(S, W, null, {see: 'p0'}); const side = W.K.kept.find((m) => m.a && m.a[0] === 0 && m.b?.[0] === 4); r.push(['blue is square', cos(W.three[2], side), 0, 1e-6], ['orange is not', Math.abs(cos(W.three[0], side)) > 0.3, true], ['violet is not', Math.abs(cos(W.three[1], side)) > 0.3, true]);
	for (const [k, h, s] of [['p1', 4, 5], ['p1b', 8, 10]]) { view(S, W, null, {see: k}); const T = LONG[k]; r.push([`${k} height`, long(W.h.wire), h, 1e-6], [`${k} slant`, len(sub(T[2], T[1])), s, 1e-9]); } const a = foot(PAR[3], PAR[0], PAR[1]), b = foot(PAR[2], PAR[0], PAR[1]); r.push(['parallelogram equal', a.h - b.h, 0, 1e-9], ['one inside, one outside', a.out === false && b.out === true, true]); return r;
}
