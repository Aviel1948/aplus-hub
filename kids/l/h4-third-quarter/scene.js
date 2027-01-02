// h4-third-quarter: two identical water tanks in a greenhouse. A tank is H units high and holds 12 litres, so 1 litre = H / 12.
import {makeKit, C as COL} from '../../js/kit.js';
import {mergeGeometries} from '../../vendor/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from '../../vendor/RoundedBoxGeometry.js';
export const sky = {el: 48, az: -36, cover: 0.52, haze: 2.4};
const H = 6, TW = 3, TD = 2.2, OR = 0xd8600f, VI = 0x6a3fb5, WATER = 0xffffff, DIR = [0, 0.22, 1], AX = -2.35, BX = 2.35;
export async function setup(S) {
	const K = makeKit(S), {THREE} = S, W = {K};
	const soft = (w, h, d, r = 0.03, n = 2) => new RoundedBoxGeometry(w, h, d, n, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), at3 = (g, x, y, z) => { g.translate(x, y, z); return g; }, turn = (pts, n = 36) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), n), join = (L) => mergeGeometries(L.map((g) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q; })), copies = (geo, mat, list) => { const q = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D(); list.forEach(([x, y, z, a = 0, k = 1, c], i) => { o.position.set(x, y, z); o.rotation.y = a; o.scale.setScalar(k); o.updateMatrix(); q.setMatrixAt(i, o.matrix); q.setColorAt(i, new THREE.Color(c ?? 0xffffff)); }); q.castShadow = q.receiveShadow = true; q.frustumCulled = false; return K.add(q); };
	// A round rod between two points, as a shape.
	const rod = (a, b, q) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), g = new THREE.CapsuleGeometry(q, d.length(), 6, 16); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); A.addScaledVector(d, 0.5); return at3(g, A.x, A.y, A.z); };
	// Water in a tank: clear, and darker the deeper one looks. It is one unit high and is stretched to the level.
	const waterG = () => { const g = new THREE.BoxGeometry(TW - 0.02, 1, TD - 0.02, 1, 8, 1), P = g.attributes.position, c = [], a = new THREE.Color(0x2c9ad6), b = new THREE.Color(0x0b5fa3); for (let i = 0; i < P.count; i++) { const q = b.clone().lerp(a, (P.getY(i) + 0.5) ** 1.4); c.push(q.r, q.g, q.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; };
	// A cloth that hangs over a tank: flat on the top, folds that open towards the hem.
	const clothG = () => { const hh = (H + 0.25) / 2, a = TW / 2 + 0.14, b = TD / 2 + 0.14, N = 220, Q = 26, pos = [], idx = [], per = 4 * (a + b); const edge = (t) => { let d = t * per; for (const [x, z, ux, uz, l, nx, nz] of [[-a, b, 1, 0, 2 * a, 0, 1], [a, b, 0, -1, 2 * b, 1, 0], [a, -b, -1, 0, 2 * a, 0, -1], [-a, -b, 0, 1, 2 * b, -1, 0]]) { if (d <= l + 1e-9) return [x + ux * d, z + uz * d, nx, nz]; d -= l; } return [-a, b, 0, 1]; };
		for (let j = 0; j <= Q; j++) for (let i = 0; i <= N; i++) { const v = j / Q, t = (i % N) / N, [x, z, nx, nz] = edge(t), f = 0.5 + 0.5 * Math.sin(t * 2 * Math.PI * 17 + 1.6 * Math.sin(t * 2 * Math.PI * 3)), w = 0.16 * v ** 0.7 * f, r0 = j ? 0 : 0.05; pos.push(x + nx * (w - r0), hh - v * 2 * hh, z + nz * (w - r0)); } for (let j = 0; j < Q; j++) for (let i = 0; i < N; i++) { const p = j * (N + 1) + i, q = p + N + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); }
		const c = pos.length / 3; pos.push(0, hh, 0); for (let i = 0; i <= N; i++) pos.push(pos[i * 3], hh, pos[i * 3 + 2]); for (let i = 0; i < N; i++) idx.push(c, c + 1 + i, c + 2 + i); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
	const start0 = K.start, front0 = K.front; K.start = () => { S.camera.near = 0.3; start0(); }; K.front = (...a) => { S.camera.near = 8; return front0(...a); };
	// A mark is one line on the front glass (a full ring would look like two lines from here).
	W.ring = (parent, color = COL.ink, r = 0.035) => { const g = new THREE.Group(), a = TW / 2 + 0.05, b = TD / 2 + 0.05; g.add(K.bar([-a, 0, b], [a, 0, b], color, r)); parent.add(g); return g; };
	// A glass tank. level(f) = how full, 0–1. split(n) = n equal parts. at(list) = marks at any heights, as fractions.
	W.tank = (x = 0, color = OR, {pipe = true} = {}) => {
		const g = K.group([x, 0, 0]); g.x0 = x; K.mesh(soft(TW + 0.5, 0.34, TD + 0.5, 0.09, 3), K.mat(color, {kind: 'plastic'}), [0, -0.17, 0], {parent: g});
		const glass = new THREE.MeshStandardMaterial({color: 0xdcebee, transparent: true, opacity: 0.1, roughness: 0.04, depthWrite: false}), steel = K.mat(0x8d979e, {kind: 'steel'}), t = 0.04; for (const s of [-1, 1]) { K.box([TW, H, t], glass, [0, H / 2, s * (TD / 2 + t / 2)], {parent: g, shadow: false}); K.box([t, H, TD], glass, [s * (TW / 2 + t / 2), H / 2, 0], {parent: g, shadow: false}); }
		K.mesh(join([-1, 1].flatMap((s) => [-1, 1].map((z) => rod([s * (TW / 2 + 0.03), 0, z * (TD / 2 + 0.03)], [s * (TW / 2 + 0.03), H, z * (TD / 2 + 0.03)], 0.045)))), steel, [0, 0, 0], {parent: g});
		{ const a = TW / 2 + 0.05, b = TD / 2 + 0.05; K.mesh(join([rod([-a, 0, b], [a, 0, b], 0.08), rod([a, 0, b], [a, 0, -b], 0.08), rod([a, 0, -b], [-a, 0, -b], 0.08), rod([-a, 0, -b], [-a, 0, b], 0.08)]), K.mat(color, {kind: 'plastic'}), [0, H, 0], {parent: g}); }
		const m = new THREE.MeshStandardMaterial({color: WATER, vertexColors: true, transparent: true, opacity: 0.8, roughness: 0.08, depthWrite: false}); g.water = K.mesh(waterG(), m, [0, 0.5, 0], {parent: g, shadow: false}); g.top = K.mesh(new THREE.PlaneGeometry(TW - 0.02, TD - 0.02), new THREE.MeshStandardMaterial({color: 0x8fd0ee, transparent: true, opacity: 0.85, roughness: 0.06, side: THREE.DoubleSide}), [0, 0, 0], {parent: g, shadow: false}); g.top.rotation.x = -Math.PI / 2;
		if (pipe) { const brass = K.mat(0xb08a42, {kind: 'metal'}); K.mesh(turn([[0.09, 0], [0.13, 0], [0.13, 0.1], [0.1, 0.14], [0.1, 0.3], [0.17, 0.34], [0.17, 0.46], [0.1, 0.5], [0.1, 0.62], [0.001, 0.62]]), brass, [0, H + 0.78, 0], {parent: g, shadow: false}); K.mesh(join([at3(soft(0.62, 0.07, 0.1, 0.03), 0.16, 0, 0.26), new THREE.CylinderGeometry(0.05, 0.05, 0.5, 12).rotateX(Math.PI / 2)]), brass, [0, H + 1.18, 0], {parent: g, shadow: false}); g.jet = K.cyl(0.075, 1, new THREE.MeshStandardMaterial({color: 0xbfe6f7, transparent: true, opacity: 0.75, roughness: 0.05}), [0, 1, 0], {parent: g, shadow: false}); }
		g.full = 0; g.flow = (on) => { if (!g.jet) return; g.jet.visible = on; const y = g.full * H, h = H + 0.8 - y; g.jet.scale.y = h; g.jet.position.y = y + h / 2; };
		g.level = (f) => { g.full = f; const y = Math.max(0.0001, f * H); g.water.visible = g.top.visible = f > 0.0005; g.water.scale.y = y; g.water.position.y = y / 2; g.top.position.y = y + 0.005; if (g.jet?.visible) g.flow(true); return g; };
		g.marks = []; g.at = (L) => { g.marks.forEach((r) => g.remove(r)); g.marks = L.map((f) => { const r = W.ring(g); r.position.y = f * H; return r; }); return g; }; g.split = (n) => g.at(Array.from({length: n - 1}, (_, i) => (i + 1) / n));
		g.fill = async (f, sec) => { const a = g.full; g.flow(f > a); await S.anim(sec, (t) => g.level(a + (f - a) * t), {easing: (t) => t}); g.flow(false); S.sfx('tok'); };
		// A cloth over the tank, down to `open` (0 = all covered, 1 = lifted away).
		g.cloth = (open = 0) => { g.rag ??= K.mesh(clothG(), K.mat(color === OR ? 0xc9743a : 0x7257ad, {kind: 'fabric', grain: 3.6, relief: 0.35, side: THREE.DoubleSide}), [0, 0, 0], {parent: g}); g.rag.visible = open < 0.99; g.rag.scale.y = Math.max(0.01, 1 - open); g.rag.position.y = H + 0.12 - (H + 0.25) * (1 - open) / 2; };
		g.flow(false); g.level(0); return g;
	};
	W.pos = (g, f, dx = 0, z = TD / 2 + 0.15) => [g.position.x + dx, f * H, z];
	W.fr = (k, n) => K.fr(k, n);
	W.room = () => { K.start(); const M = K.model, R = M.rng(8), F = -0.34; K.ground(0x86a34f, 420, F - 0.1, {back: 70});
		// A greenhouse of glass: a concrete floor, a low brick wall, pale bars with the garden behind them. No bar lies across behind the tanks.
		K.mesh(new THREE.BoxGeometry(60, 0.3, 90), K.mat(0xa59272, {kind: 'concrete', grain: 1.1, relief: 0.6}), [0, F - 0.15, 19], {shadow: false}); K.mesh(new THREE.BoxGeometry(60, 1.5, 0.5), K.mat(0x8a5138, {kind: 'brick', grain: 1.3}), [0, F + 0.75, -25.8], {shadow: false}); K.mesh(soft(60, 0.16, 0.8, 0.04), K.mat(0xb1aba0, {kind: 'stone'}), [0, F + 1.58, -25.8], {shadow: false});
		const bars = [], roof = (x) => 13 - Math.abs(x) * 0.3; for (let x = -30; x <= 30; x += 3) bars.push(at3(new THREE.BoxGeometry(0.14, roof(x) - 1.3, 0.2), x, (roof(x) + 1.3) / 2, -25.8)); for (const z of [-25.8, -13]) for (const s of [-1, 1]) { const b = new THREE.BoxGeometry(31.4, 0.28, 0.24); b.rotateZ(-s * 0.2915); bars.push(at3(b, s * 15, roof(15), z)); } K.mesh(join(bars), K.mat(0xd9dcd8, {kind: 'paint'}), [0, 0, 0], {shadow: false}); K.mesh(new THREE.PlaneGeometry(60, 11), new THREE.MeshStandardMaterial({color: 0xe3efe9, transparent: true, opacity: 0.22, roughness: 0.1, depthWrite: false}), [0, 6.7, -25.7], {shadow: false});
		for (let i = 0; i < 15; i++) { const k = 1.9 + ((i * 7) % 4) * 0.15, t = M.tree(k, [0x5b8739, 0x6b9442, 0x50793a][i % 3], i); t.remove(t.children[0]); t.position.set(-24.5 + i * 3.5, F - 1.7 * k * 0.72, -31 - (i % 2) * 1.5); t.rotation.y = i; K.add(t).children[0].castShadow = false; } // a hedge outside
		// Benches of slats on steel legs, with seedlings in clay pots.
		const slats = [], legs = [], pots = [], green = []; for (const [x, z] of [[-10.5, -7.5], [0, -9.5], [10.5, -7.5]]) { for (let i = 0; i < 7; i++) slats.push(at3(soft(7.6, 0.1, 0.3, 0.02), x, 1.52, z + (i - 3) * 0.37)); for (const s of [-3.3, 3.3]) { slats.push(at3(soft(0.16, 0.14, 2.5, 0.02), x + s, 1.4, z)); for (const d of [-1, 1]) legs.push(at3(new THREE.CylinderGeometry(0.06, 0.06, 1.7, 12), x + s, F + 0.84, z + d)); legs.push(at3(new THREE.BoxGeometry(0.07, 0.07, 2), x + s, 0.35, z)); } for (let i = 0; i < 6; i++) { const p = [x - 3 + i * 1.2, 1.57, z + (i % 2 - 0.5) * 0.3]; pots.push([...p, R() * 6, 0.94 + R() * 0.12, new THREE.Color().setHSL(0.045 + R() * 0.02, 0.5, 0.3 + R() * 0.06)]); green.push([p[0], p[1] + 0.46, p[2], R() * 6, 0.85 + R() * 0.35, new THREE.Color().setHSL(0.25 + R() * 0.05, 0.45, 0.2 + R() * 0.08)]); } }
		K.mesh(join(slats), K.mat(0xa98a62, {kind: 'wood'})); K.mesh(join(legs), K.mat(0x6e777c, {kind: 'metal'})); copies(turn([[0.001, 0], [0.27, 0], [0.29, 0.02], [0.37, 0.4], [0.41, 0.4], [0.42, 0.42], [0.42, 0.52], [0.4, 0.54], [0.37, 0.52], [0.36, 0.47], [0.001, 0.47]]), K.mat(0xffffff, {kind: 'concrete', relief: 0.5}), pots); copies(new THREE.CylinderGeometry(0.36, 0.36, 0.03, 24), K.mat(0x4a3626, {kind: 'soil'}), pots.map(([x, y, z]) => [x, y + 0.47, z]));
		// One seedling: a stem and bent leaves that grow round it.
		const P = [], I = []; for (let i = 0; i < 26; i++) { const a = i * 2.4, v = i / 26, y = 0.12 + v * 0.95, l = (0.5 - v * 0.26) * (0.85 + 0.3 * R()), w = l * 0.24, b = P.length / 3; for (let k = 0; k <= 5; k++) { const t = k / 5, wd = w * Math.sin(Math.PI * (0.06 + 0.92 * t)) ** 0.8, rr = 0.03 + l * t, yy = y + l * (0.75 * t - 0.85 * t * t); for (const e of [-1, 0, 1]) P.push(rr * Math.cos(a) - e * wd * Math.sin(a), yy + Math.abs(e) * wd * 0.3, rr * Math.sin(a) + e * wd * Math.cos(a)); } for (let k = 0; k < 5; k++) for (const e of [0, 1]) { const p = b + k * 3 + e; I.push(p, p + 3, p + 1, p + 1, p + 3, p + 4); } } const lf = new THREE.BufferGeometry(); lf.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); lf.setIndex(I); lf.computeVertexNormals(); const st = new THREE.CylinderGeometry(0.012, 0.028, 1.1, 8); st.translate(0, 0.55, 0); copies(join([lf, st]), K.mat(0xffffff, {kind: 'leaf', side: THREE.DoubleSide}), green);
		// The water pipe above the tanks, with its joints.
		const pipe = K.mat(0x8a949b, {kind: 'steel'}); K.mesh(rod([-60, H + 1.35, 0], [60, H + 1.35, 0], 0.13), pipe, [0, 0, 0], {shadow: false}); K.mesh(join([-9, -4.7, 0, 4.7, 9].map((x) => at3(new THREE.CylinderGeometry(0.19, 0.19, 0.34, 24).rotateZ(Math.PI / 2), x + 0.9, H + 1.35, 0))), pipe, [0, 0, 0], {shadow: false}); };
	W.cam = (o = {}) => K.front([[o.x0 ?? -4.6, -0.4, -TD / 2], [o.x1 ?? 4.6, H + (o.top ?? 0.9), TD / 2]], {dir: DIR, ...o});
	// A yellow line at the height of the water, across both tanks.
	W.across = (f, x0, x1) => K.add(K.bar([x0, f * H, TD / 2 + 0.2], [x1, f * H, TD / 2 + 0.2], COL.yellow, 0.06));
	return W;
}
const two = (W) => { W.room(); return [W.tank(AX, OR), W.tank(BX, VI)]; };
export function cover(S, W) { const [a, b] = two(W); a.split(3).level(1); b.split(4).level(1); W.cam(); }
export async function hook(S, W) {
	const T = two(W), [a, b] = T; T.forEach((t) => t.level(1)); W.cam({top: 1.8}); await S.wait(3.2);
	// The cloth comes down before the water is low: the answer stays hidden.
	const out = S.anim(6, (t) => { a.level(1 - t * 2 / 3); b.level(1 - t * 3 / 4); }, {easing: (t) => t}); await S.wait(0.8); await S.anim(1, (t) => T.forEach((x) => x.cloth(1 - t))); S.sfx('tok'); await out; W.K.label(W.fr(1, 3), W.pos(a, 0.55), 'big'); S.sfx('tok'); await S.wait(1.4); W.K.label(W.fr(1, 4), W.pos(b, 0.55), 'big'); S.sfx('tok'); await S.wait(0.8);
}
// ---- Teaching
async function third(S, W) {
	const {K} = W; W.room(); const a = W.tank(0, OR); W.cam({x0: -4, x1: 4}); await S.wait(0.8); const L = []; for (const [i, f] of [1 / 3, 2 / 3].entries()) { a.at([1 / 3, 2 / 3].slice(0, i + 1)); S.sfx('tok'); await S.wait(0.5); } for (let i = 0; i < 3; i++) { L.push(K.label(`${i + 1}`, [0, (i + 0.5) / 3 * H, TD / 2 + 0.1], 'big')); await S.wait(0.35); } await S.wait(0.6); L.forEach((l) => l.remove()); await a.fill(1 / 3, 1.8); await S.wait(0.6);
	K.label(W.fr(1, 3), W.pos(a, 1 / 6), 'y big'); await S.wait(1.9); K.label('3 חלקים שווים', [3, 1.5, 0]); K.add(K.arrow([1.9, 1.5, TD / 2 + 0.2], [0.55, 0.78, TD / 2 + 0.3], COL.ink, 0.035)); await S.wait(3.6); K.label('חלק אחד מלא', [-3, 1.7, 0]); K.add(K.arrow([-2, 1.6, TD / 2 + 0.2], [-0.5, 1.2, TD / 2 + 0.3], COL.ink, 0.035));
}
async function names(S, W) {
	const {K} = W; W.room(); const a = W.tank(-1.4, OR).split(3).level(1 / 3); W.cam({x0: -3.6, x1: 6.2}); const l = K.label(W.fr(1, 3), [1.5, 1.6, TD / 2], 'y big'); l.el.style.fontSize = 'clamp(30px, 4.6vw, 54px)'; l.el.style.direction = 'ltr'; await S.wait(0.4); await a.fill(2 / 3, 1.3); l.set(W.fr(2, 3)); await S.wait(0.9); await a.fill(1, 1.3); l.set(`${W.fr(3, 3)} = 1`).pos.x = 2; await S.wait(2.2); l.set(W.fr(2, 3)).pos.x = 1.5; await S.anim(1, (t) => a.level(1 - t / 3));
	K.label('מונה: 2 חלקים מלאים', [4.3, 2.25, TD / 2]); await S.wait(3.4); K.label('מכנה: 3 חלקים שווים', [4.3, 0.95, TD / 2]);
}
async function smaller(S, W) {
	const {K} = W, [a, b] = two(W); W.cam(); await S.wait(1.6); a.split(2); S.sfx('tok'); await S.wait(2.2); b.split(6); S.sfx('tok'); await S.wait(1.2); await Promise.all([a.fill(1 / 2, 1.6), b.fill(1 / 6, 1.6)]); K.label(W.fr(1, 2), W.pos(a, 1 / 4), 'y big'); K.label(W.fr(1, 6), [4.5, H / 12, TD / 2], 'y big'); await S.wait(1); W.across(1 / 2, AX - TW / 2, BX + TW / 2); S.sfx('good');
}
export const teach = [third, names, smaller];
export function notes(S, W) { const [a, b] = two(W); a.split(2).level(1 / 2); b.split(6).level(1 / 6); W.cam(); W.K.label('חצי', W.pos(a, 1 / 4), 'y'); W.K.label('שישית', [4.3, H / 12, TD / 2], 'y'); }
// ---- Lab: place the rings, fill one part, bring the tanks together, then try more parts.
export async function lab(S, W, ui) {
	const {K, C} = W, {THREE} = S, BL = 3.9, [a, b] = two(W), clear = () => new THREE.MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false}), L1 = H / 12, zf = TD / 2 + 0.1; b.position.x = BL; W.T = [a, b]; W.cam({x0: -5.4, x1: 7});
	// Rings move in steps of one litre. Each part shows how many litres fit in it.
	const divide = async (g, n, from, say) => {
		const at = from.slice(), tags = []; let held = false; const rings = at.map(() => { const r = W.ring(g, COL.yellow, 0.07), h = K.mesh(new THREE.BoxGeometry(TW + 1.2, 0.95, TD + 0.3), clear(), [0, 0, 0], {parent: r, shadow: false}); h.name = 'hit'; K.ball(0.24, COL.yellow, [TW / 2 + 0.1, 0, TD / 2 + 0.05], {parent: r}); return r; }), side = g === a ? -1 : 1;
		const draw = () => { rings.forEach((r, i) => { r.position.y = at[i] * L1; }); const B = [0, ...at, 12], P = B.slice(1).map((v, i) => v - B[i]); tags.splice(0).forEach((t) => t.remove()); P.forEach((p, i) => tags.push(K.label(`${p} ליטר`, [g.position.x + side * 2.45, (B[i] + p / 2) * L1, 0], new Set(P).size === 1 ? 'y' : ''))); ui.read([['חלקים', `${n}`], ['מלמטה למעלה', `\`${P.join(', ')}\``], ['שווים', new Set(P).size === 1 ? 'כן' : 'לא', new Set(P).size === 1]]); return new Set(P).size === 1; };
		draw(); ui.instr(say.t, say); const stop = ui.drag(rings, {normal: [0, 0, 1], at: [0, 0, zf], start: () => { held = true; }, end: () => { held = false; }, on: (p, _, o) => { const i = rings.indexOf(o), v = Math.max((at[i - 1] ?? 0) + 1, Math.min((at[i + 1] ?? 12) - 1, Math.round(p.y / L1))); if (v !== at[i]) { at[i] = v; S.sfx('tok'); draw(); } }});
		const good = () => at.every((v, i) => v === (i + 1) * 12 / n); await ui.until(() => good() && !held, () => { at.forEach((_, i) => { at[i] = (i + 1) * 12 / n; }); draw(); }); stop(); S.sfx('good'); await S.wait(1); tags.forEach((t) => t.remove()); rings.forEach((r) => g.remove(r)); g.split(n);
	};
	// The float pulls the water up and down; it catches the first mark.
	const fill = async (g, n, say) => {
		const fl = K.group([g.position.x, 0, 0]), goal = 1 / n; let held = false, lv = 0; K.ball(0.34, COL.yellow, [0, 0, TD / 2 + 0.1], {parent: fl}); K.mesh(new THREE.BoxGeometry(TW + 0.4, 1.7, 0.6), clear(), [0, 0.2, TD / 2 + 0.2], {parent: fl, shadow: false}).name = 'hit'; const ar = K.add(K.arrow([g.position.x + 0.75, 0.3, zf + 0.2], [g.position.x + 0.75, goal * H, zf + 0.2], COL.ink, 0.05));
		const put = (f) => { const up = f > lv + 1e-4; lv = f; g.level(f); g.flow(up && held); fl.position.y = Math.max(0.1, f * H); ui.read([['מים במכל', `${Math.round(f * 12)} ליטר`, Math.abs(f - goal) < 1e-6]]); }; put(0); ui.instr(say.t, say);
		const stop = ui.drag([fl], {normal: [0, 0, 1], at: [0, 0, zf], start: () => { held = true; }, end: () => { held = false; g.flow(false); }, on: (p) => { let f = Math.max(0, Math.min(1, p.y / H)); if (Math.abs(f - goal) < 0.045) f = goal; put(f); }});
		await ui.until(() => Math.abs(lv - goal) < 1e-6 && !held, () => put(goal)); stop(); g.flow(false); K.drop(ar); K.drop(fl); S.sfx('good'); g.tag = K.label(W.fr(1, n), W.pos(g, goal / 2), 'y big'); await S.wait(1);
	};
	await divide(a, 3, [2, 5], C.lab.three); await fill(a, 3, C.lab.fill3); await divide(b, 4, [2, 5, 8], C.lab.four); await fill(b, 4, C.lab.fill4);
	// Bring them together: same height, same base, so the water levels can be compared.
	const near = AX + TW + 0.62; let held = false, x0 = 0, p0 = 0; ui.instr(C.lab.near.t, C.lab.near); ui.read([['כתום', 'שליש'], ['סגול', 'רבע']]); const ar = K.add(K.arrow([BL + 0.9, 5.2, zf + 0.2], [BL - 1.2, 5.2, zf + 0.2], COL.ink, 0.06)), put = (x) => { b.position.x = x; b.tag.pos.x = x; }; b.hit = K.mesh(new THREE.BoxGeometry(TW + 1, H + 1, TD), clear(), [0, H / 2, 0.2], {parent: b, shadow: false});
	const stop = ui.drag([b], {normal: [0, 0, 1], at: [0, 0, zf], start: (o, p) => { held = true; x0 = b.position.x; p0 = p.x; }, end: () => { held = false; }, on: (p) => { const x = Math.max(near, Math.min(BL + 1, x0 + p.x - p0)); put(x < near + 0.7 ? near : x); }}); await ui.until(() => b.position.x <= near + 1e-6 && !held, () => put(near)); stop(); K.drop(ar); S.sfx('good');
	const line = W.across(1 / 3, AX - TW / 2, near + TW / 2); ui.read([['כתום', 'שליש, 4 ליטר', true], ['סגול', 'רבע, 3 ליטר']]); await S.wait(2.4); await ui.button('ממשיכים');
	// More and more equal parts: one part gets smaller.
	const seen = new Set(); b.tag.pos.x = near + 2.35; ui.clear(); ui.instr(C.lab.more.t, C.lab.more); const show = (n) => { b.split(n).level(1 / n); b.tag.set(W.fr(1, n)).pos.y = H / n / 2; if (!seen.has(n)) { seen.add(n); S.sfx('tok'); } }; W.parts = show;
	const sl = ui.slider({label: 'חלקים שווים במכל הסגול', min: 2, max: 8, value: 4, onInput: show}); await ui.until(() => [2, 3, 4, 5, 6, 7, 8].every((n) => seen.has(n)), () => { for (let n = 2; n <= 8; n++) sl.set(n); }); await S.wait(0.6); S.sfx('good'); await ui.button('מה גילינו?'); sl.remove(); show(4);
}
export function example(S, W) { view(S, W, null, {see: 'amount', part: [2, 3, 12]}); }
export function view(S, W, ui, it) {
	const {K} = W; W.room(); W.T = null; if (it.see === 'read') { const [k, n] = it.part; W.T = [W.tank(0, OR).split(n).level(k / n)]; W.cam({x0: -2.6, x1: 2.6}); return true; }
	if (it.see === 'amount') { const [k, n, all] = it.part, a = W.tank(0, OR).split(n).level(k / n); W.T = [a]; K.dim([-2, 0, TD / 2], [-2, H, TD / 2], `${all} ליטר`, {side: [1, 0, 0], off: [-0.95, 0, 0]}); W.cam({x0: -3.7, x1: 3.2}); return true; }
	const a = W.tank(AX, OR), b = W.tank(BX, VI); W.T = [a, b]; if (it.see === 'pour') { a.split(3).level(1 / 3); b.split(4).level(1 / 4); K.label(W.fr(1, 3), W.pos(a, 1 / 6), 'big'); K.label(W.fr(1, 4), W.pos(b, 1 / 8), 'big'); W.cam({x0: -5.6, x1: 5.6}); return true; }
	W.tags = it.pair.map(([k, n], i) => { W.T[i].split(n).level(k / n); W.T[i].cloth(0); return K.label(W.fr(k, n), W.pos(W.T[i], 0.5), 'big'); }); W.cam({x0: -5.3, x1: 5.3}); return true;
}
async function explain(S, W, it, end) {
	if (!it.see || !W.T) return; const T = W.T, {K} = W, live = () => W.T === T && !!T[0].parent, first = T.done !== 1; T.done = 1;
	if (it.see === 'read') { if (!first) return; for (let i = 0; i < it.part[1]; i++) { if (!live()) return; K.label(`${i + 1}`, [0, (i + 0.5) / it.part[1] * H, TD / 2 + 0.1], i < it.part[0] ? 'y' : ''); S.sfx('tok'); await S.wait(0.3); } return; }
	// A miss only numbers the parts; how many litres fit in one part is shown after the answer.
	if (it.see === 'amount') { const [k, n, all] = it.part, L = T.parts ??= []; for (let i = 0; i < n; i++) { if (!live()) return; const t = end ? `${all / n} ליטר` : `${i + 1}`; if (L[i]) { if (end) L[i].set(t); } else { L[i] = K.label(t, [0, (i + 0.5) / n * H, TD / 2 + 0.1], i < k ? 'y' : ''); S.sfx('tok'); } await S.wait(0.3); } return; }
	if (it.see === 'pair') { if (!first) return; W.tags.forEach((t, i) => { const [k, n] = it.pair[i]; t.pos.set(T[i].x0 + (i ? 2.25 : -2.25), k / n / 2 * H, TD / 2); }); await S.anim(1.1, (t) => T.forEach((x) => x.cloth(t))); if (live()) W.across(Math.max(...it.pair.map(([k, n]) => k / n)), AX - TW / 2, BX + TW / 2); return; }
	if (it.see === 'pour') { if (first) { S.clearLabels(); T.forEach((t, i) => { t.split(12); K.label(`${4 - i} ליטר`, [t.x0 + (i ? 2.3 : -2.3), (4 - i) / 24 * H, TD / 2], 'y'); }); } if (end && !T.poured) { T.poured = 1; await S.wait(1.2); if (!live()) return; S.clearLabels(); await S.anim(2, (t) => { T[0].level((4 + 3 * t) / 12); T[1].level(3 * (1 - t) / 12); }); if (live()) K.label('7 ליטר מתוך 12', [AX, 3.5 / 12 * H, TD / 2 + 0.1], 'y'); } }
}
export function wrong(S, W, ui, it) { explain(S, W, it); } export function hint(S, W, ui, it) { if (it.see !== 'pair') explain(S, W, it); } export function after(S, W, ui, it) { explain(S, W, it, true); }
export function end(S, W) { const [a, b] = two(W); a.split(3).level(1 / 3); b.split(4).level(1 / 4); W.cam(); W.across(1 / 3, AX - TW / 2, BX + TW / 2); }
// Measured from the meshes: the height of the water against the height of the tank, and the gaps between marks.
export function probe(S, W) {
	const r = [], {K} = W; W.room(); const a = W.tank(AX, OR), b = W.tank(BX, VI), hi = (g) => K.size(g.water)[1], gaps = (g) => { const y = [0, ...g.marks.map((m) => m.position.y), H].sort((p, q) => p - q); return y.slice(1).map((v, i) => v - y[i]); };
	a.level(1); const full = hi(a); b.level(1); r.push(['tanks are equal: height', hi(b), full, 1e-5], ['tanks are equal: width', K.size(b.water)[0], K.size(a.water)[0], 1e-5], ['tanks are equal: depth', K.size(b.water)[2], K.size(a.water)[2], 1e-5]);
	for (const [k, n] of [[1, 3], [2, 3], [1, 4], [3, 4], [1, 2], [1, 6], [3, 5], [3, 8], [1, 8], [7, 12]]) { a.split(n).level(k / n); const g = gaps(a); r.push([`level ${k}/${n}`, hi(a) / full, k / n, 1e-5], [`${n} parts`, g.length, n], [`equal parts ${n}`, Math.max(...g) - Math.min(...g), 0, 1e-6], [`water meets mark ${k}/${n}`, Math.abs(hi(a) - g.slice(0, k).reduce((x, y) => x + y, 0)), 0, 1e-5]); }
	a.level(1 / 3); b.level(1 / 4); r.push(['third − quarter, litres', (hi(a) - hi(b)) / full * 12, 1, 1e-4]); return r;
}
