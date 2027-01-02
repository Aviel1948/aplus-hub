// h5-finish-line: two running lanes in a school gym. 1 unit = 1 m, a lane is exactly 12 m long: the start line is 0, the finish line is 1.
import {makeKit, C as COL} from '../../js/kit.js';
import {mergeGeometries} from '../../vendor/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from '../../vendor/RoundedBoxGeometry.js';
const WIN = [-15, -9, 9, 15], LEN = 12, X = (f) => -LEN / 2 + LEN * f, WID = 2.3, ZA = -2.65, ZB = 2.65, YAEL = 0xcf6a1e, OMER = 0x2a62ad, THIRD = 0x1f8557, VIOLET = 0x6d48b8, PINK = 0xc03f70;
const DIR = [0, 0.72, 1], ONE = [[-6.8, 0, -1.6], [6.8, 2.9, 1.9]], TWO = [[-6.8, 0, -3.9], [6.8, 2.9, 4.5]];
// Light comes in from high side windows behind the viewer, so no wall throws a shadow on the lanes.
export const sky = {el: 48, az: -32, cover: 0.4, haze: 2.4, indoor: true};
export async function setup(S) {
	const K = makeKit(S), {THREE} = S, W = {K};
	const soft = (w, h, d, x = 0, y = 0, z = 0, r = 0.02, n = 2) => new RoundedBoxGeometry(w, h, d, n, r).translate(x, y, z), rod = (r, h, x, y, z, turn = 0) => { const g = new THREE.CylinderGeometry(r, r, h, 16); if (turn) g.rotateZ(Math.PI / 2); return g.translate(x, y, z); }, flat = (g) => (g.index ? g.toNonIndexed() : g), join = (gs) => { const g = mergeGeometries(gs.map(flat)); g.userData.keep = true; return g; }, tube = (pts, r, n = 30) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n, r, 8), turned = (pts, n = 36) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), n);
	// The parts of a moving figure that share a joint and a material become one mesh: few drawing calls, same movement.
	const bake = (root) => { const J = []; root.traverse((o) => { if (!o.isMesh) J.push(o); }); for (const j of J) { const by = new Map(); for (const m of j.children.filter((o) => o.isMesh)) { m.updateMatrix(); const g = flat(m.geometry.clone()).applyMatrix4(m.matrix); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); by.set(m.material, [...(by.get(m.material) ?? []), g]); j.remove(m); } for (const [m, gs] of by) K.mesh(mergeGeometries(gs), m.userData.kind === 'fabric' ? K.mat(m.color.getHex(), {kind: 'plaster', side: m.side}) : m.userData.kind === 'rubber' ? K.mat(0xe9e9e4, {kind: 'rubber', side: m.side}) : m, [0, 0, 0], {parent: j}); } return root; };
	// ---- The hall, each thing one geometry per material.
	const wall = (() => { const h = new THREE.Shape(); h.moveTo(-45, 1.9); h.lineTo(45, 1.9); h.lineTo(45, 24); h.lineTo(-45, 24); for (const x of WIN) { const o = new THREE.Path(); o.moveTo(x - 2.2, 5.2); o.lineTo(x - 2.2, 7.8); o.lineTo(x + 2.2, 7.8); o.lineTo(x + 2.2, 5.2); h.holes.push(o); } const g = new THREE.ExtrudeGeometry(h, {depth: 0.4, bevelEnabled: false}).translate(0, 0, -11.2); g.userData.keep = true; return g; })();
	const frames = join(WIN.flatMap((x) => [soft(4.56, 0.14, 0.2, x, 5.2, -10.85), soft(4.56, 0.14, 0.2, x, 7.8, -10.85), ...[-2.2, -0.74, 0.74, 2.2].map((d) => soft(0.1, 2.6, 0.16, x + d, 6.5, -10.87)), soft(4.4, 0.07, 0.12, x, 7.05, -10.87), soft(4.9, 0.08, 0.45, x, 5.08, -10.7)]));
	const panel = join(Array.from({length: 46}, (_, i) => soft(1.94, 1.78, 0.08, (i - 22.5) * 1.96, 1.01, -10.78, 0.012))), rail = join([soft(90, 0.1, 0.14, 0, 1.94, -10.76), soft(90, 0.14, 0.12, 0, 0.07, -10.74)]);
	const bars = join([-10.5, -8.2, 8.2, 10.5].flatMap((x) => [...[-1, 1].map((d) => soft(0.09, 4.1, 0.24, x + d, 2.07, -10.6)), ...Array.from({length: 12}, (_, i) => rod(0.032, 1.96, x, 0.3 + i * 0.32, -10.52, 1)), soft(2.16, 0.12, 0.28, x, 4.14, -10.58)]));
	const hoop = {board: join([soft(1.86, 1.12, 0.05, 0, 4.55, -9.7, 0.02)]), steel: join([soft(0.1, 0.1, 1.1, -0.4, 4.7, -10.2), soft(0.1, 0.1, 1.1, 0.4, 4.7, -10.2), soft(0.1, 0.1, 1.1, 0, 4.25, -10.2), soft(1.2, 0.9, 0.06, 0, 4.5, -10.73)]), ring: join([new THREE.TorusGeometry(0.34, 0.022, 10, 48).rotateX(Math.PI / 2).translate(0, 4.15, -9.26), soft(0.2, 0.16, 0.16, 0, 4.13, -9.63), ...[[0, 4.72, 0.64, 0.05], [0, 4.28, 0.64, 0.05], [-0.3, 4.5, 0.05, 0.49], [0.3, 4.5, 0.05, 0.49], [0, 5.08, 1.86, 0.05], [0, 4.02, 1.86, 0.05], [-0.905, 4.55, 0.05, 1.12], [0.905, 4.55, 0.05, 1.12]].map(([x, y, w, h]) => new THREE.BoxGeometry(w, h, 0.012).translate(x, y, -9.668))]), net: join(Array.from({length: 24}, (_, i) => { const a = (i >> 1) * Math.PI / 6, d = i % 2 ? 1 : -1; return tube([0, 1, 2, 3].map((k) => { const q = a + d * k * 0.28, R = 0.33 - k * 0.042; return [Math.cos(q) * R, 4.14 - k * 0.15, -9.26 + Math.sin(q) * R]; }), 0.007, 8); }))};
	const stack = (x) => join([0, 1, 2].map((i) => soft(2.6, 0.24, 1.3, x + [0, 0.05, -0.03][i], 0.125 + i * 0.25, -9.4, 0.05, 4))), strap = join([-4.5, 4.5].flatMap((x) => [0, 1, 2].flatMap((i) => [-0.7, 0.7].map((d) => tube([[x + d - 0.14, 0.125 + i * 0.25, -8.75], [x + d, 0.1 + i * 0.25, -8.69], [x + d + 0.14, 0.125 + i * 0.25, -8.75]], 0.02, 10)))));
	const BALL = [[-6.9, -9.3], [-6.55, -8.9], [6.7, -9.2]], balls = join(BALL.map(([x, z]) => new THREE.SphereGeometry(0.15, 28, 18).translate(x, 0.15, z))), seams = join(BALL.flatMap(([x, z], i) => [[0.3, 0], [0.3, Math.PI / 2], [1.5, 0.4]].map(([a, b]) => new THREE.TorusGeometry(0.1502, 0.004, 6, 40).rotateX(a + i).rotateY(b).translate(x, 0.15, z))));
	// Almost no perspective at all, so the same place on both lanes is the same place on the screen. A far camera needs a far near plane.
	W.front = (box) => { S.camera.fov = 2; S.camera.near = 60; K.fit(box, {dir: DIR}); S.camera.updateProjectionMatrix(); };
	// A beech floor of single boards in many close shades, laid in rows along the hall.
	const BW = 0.26, BL = 3.4, board = new THREE.PlaneGeometry(BL - 0.012, BW - 0.006).rotateX(-Math.PI / 2); board.userData.keep = true;
	const parquet = () => { K.mesh(new THREE.PlaneGeometry(160, 110).rotateX(-Math.PI / 2), K.mat(0x8a5f36, {kind: 'wood'}), [0, -0.016, 44], {shadow: false}); const R = K.model.rng(3), rows = 360, cols = 20, N = 8, L = Array.from({length: N}, () => []), m = new THREE.Matrix4(), c = new THREE.Color(); for (let i = 0; i < rows; i++) { const off = R() * BL; for (let j = 0; j < cols; j++) L[Math.floor(R() * N)].push([(j - cols / 2) * BL + off, -11 + (i + 0.5) * BW, 0.86 + 0.2 * R(), R()]); }
		for (const list of L) { const o = new THREE.InstancedMesh(board, K.mat(0xcf9a60, {kind: 'wood', relief: 0.5, grain: 1.6}), list.length); list.forEach(([x, z, v, h], i) => { o.setMatrixAt(i, m.makeTranslation(x, -0.01, z)); o.setColorAt(i, c.setRGB(v, v * (0.96 + 0.05 * h), v * (0.9 + 0.1 * h))); }); o.receiveShadow = true; o.frustumCulled = false; K.add(o); } };
	W.room = () => { S.camera.near = 0.05; K.start(); parquet();
		const still = (g, c, kind, o) => K.mesh(g, K.mat(c, {kind, ...o}), [0, 0, 0]), far = (g, c, kind, o) => { const m = still(g, c, kind, o); m.castShadow = false; return m; };
		far(wall, 0xe3e0d6, 'plaster'); far(new THREE.BoxGeometry(90, 1.95, 0.3).translate(0, 0.97, -11), 0x6f5a42, 'wood'); far(panel, 0x9fb8ac, 'paint'); far(rail, 0xa9794c, 'wood'); far(frames, 0xf0efe9, 'paint');
		still(bars, 0xc08a52, 'wood'); still(hoop.board, 0xf1f2f0, 'plastic'); still(hoop.steel, 0x8b9197, 'metal'); still(hoop.ring, 0xc9501a, 'paint'); far(hoop.net, 0xf2f0ea, 'rope'); still(stack(-4.5), 0x2c5f94, 'rubber', {roughness: 0.6}); still(stack(4.5), 0x9c3d2c, 'rubber', {roughness: 0.6}); far(strap, 0x23272d, 'fabric'); still(balls, 0xb9571d, 'rubber'); far(seams, 0x1c1a18, 'rubber');
		// Floor markings of a ball court.
		K.box([44, 0.005, 0.08], 0xffffff, [0, 0, -5.2], {shadow: false}); K.box([44, 0.005, 0.08], 0xffffff, [0, 0, 5.6], {shadow: false}); };
	// A lane of n equal parts. L.set(n), L.fill(k): the first k parts get the runner's colour. L.cutAt(f): one more line.
	W.lane = (z, n, color, {name = ''} = {}) => {
		const L = K.group([0, 0, z]); L.z = z; L.color = new THREE.Color(color); const under = K.box([LEN, 0.035, WID + 0.16], K.mat(0x2a2e33, {kind: 'rubber'}), [0, 0.016, 0], {parent: L}); under.userData.base = true; L.tiles = []; L.lines = []; L.hue = color;
		const mk = (f, thick = 0.07) => { const b = K.box([thick, 0.03, WID], COL.ink, [X(f), 0.075, 0], {parent: L, shadow: false}); b.f = f; L.lines.push(b); return b; };
		L.cutAt = (f) => mk(f);
		L.set = (m) => { [...L.tiles, ...L.lines].forEach((o) => { L.remove(o); o.geometry.dispose(); }); L.tiles = []; L.lines = []; L.n = m; for (let i = 0; i < m; i++) { const t = K.box([LEN / m, 0.06, WID], K.mat(i % 2 ? 0xcfd2d2 : 0xe6e6e2, {kind: 'rubber', relief: 1.6}), [X((i + 0.5) / m), 0.03, 0], {parent: L}); t.base = t.material.color.clone(); L.tiles.push(t); } for (let i = 0; i <= m; i++) mk(i / m, i % m ? 0.07 : 0.16); L.fill(L.k ?? 0); return L; };
		L.fill = (k) => { L.k = k; L.tiles.forEach((t, i) => t.material.color.copy(i < k ? L.color : t.base)); return L; };
		// Finer parts: the new lines fall into place.
		L.split = async (m, sec = 0.8) => { const f = L.k / L.n, old = L.n; L.k = Math.round(f * m); L.set(m); const add = L.lines.filter((b) => Math.abs(b.f * old - Math.round(b.f * old)) > 1e-6); S.sfx('tok'); await S.anim(sec, (t) => add.forEach((b) => { b.position.y = 0.075 + 1.6 * (1 - t); })); };
		L.set(n); K.label('0', [X(0), 0, z + WID / 2 + 0.3], 'num'); K.label('1', [X(1), 0, z + WID / 2 + 0.3], 'num'); return L;
	};
	W.stand = turned([[0.001, 1.24], [0.05, 1.22], [0.07, 1.16], [0.04, 1.09], [0.035, 0.12], [0.07, 0.08], [0.25, 0.04], [0.28, 0.02], [0.28, 0], [0.001, 0]].reverse()); W.stand.userData.keep = true;
	// Standing signs: a board in a metal frame on a post with a heavy round foot.
	const post = join([rod(0.035, 0.78, 0, 0.42, 0), turned([[0.001, 0.07], [0.06, 0.07], [0.1, 0.05], [0.27, 0.035], [0.29, 0.015], [0.29, 0], [0.001, 0]].reverse()), soft(1.98, 0.88, 0.05, 0, 1.15, 0, 0.02)]);
	W.signs = (z = -1.6) => [['זינוק', 0], ['סיום', 1]].forEach(([t, f]) => { K.mesh(post, K.mat(0xaab0b4, {kind: 'metal'}), [X(f), 0, z - 0.04]); K.sign(t, [X(f), 1.15, z], {w: 1.88, hh: 0.78, size: 170, bg: '#17223f', fg: '#ffffff'}).castShadow = false; });
	// A child who runs to the right. The feet stand exactly on the point.
	W.runner = (f, z, shirt, hair = 0x3a2a20) => {
		const g = K.group([X(f), 0.06, z]), p = bake(K.model.person(1.8, {shirt, hair, pants: 0x27324d, skin: hair === 0x1f1a18 ? 0xa9714c : 0xc98f68, long: shirt === YAEL || shirt === PINK || shirt === THIRD})); p.head.scale.setScalar(1.18); p.rotation.y = Math.PI / 2; g.add(p);
		g.hit = K.mesh(new THREE.BoxGeometry(1.7, 2.3, 1.7), new THREE.MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false}), [0, 0.9, 0], {parent: g, shadow: false}); g.hit.receiveShadow = false;
		g.f = f; g.pose = (q, a = 0.75) => p.pose(q, a); g.at = (v, a = 0.75) => { g.f = v; g.position.x = X(v); g.pose(v * LEN * 2.6, a); };
		g.run = async (to, sec) => { const a = g.f; await S.anim(sec, (t) => g.at(a + (to - a) * t, 0.75 * Math.min(1, 4 * t, 4 * (1 - t))), {easing: (t) => t}); g.at(to, 0); }; g.at(f, 0); return g; };
	W.tag = (t, f, z, cls = z ? 'y' : 'y big') => K.label(t, [X(f), 2.45, z], cls);
	// Counts the parts one by one.
	W.count = (L, k = L.n, dy = 0.1) => { (L.marks ?? []).forEach((m) => m.remove()); L.marks = Array.from({length: k}, (_, i) => K.label(`${i + 1}`, [X((i + 0.5) / L.n), dy, L.z + 0.5], 'num')); return L.marks; };
	// A thin line across both lanes at one place, to compare two runners fairly.
	W.across = (f, color = COL.ink, a = -3.8, b = 3.8) => K.add(K.bar([X(f), 0.12, a], [X(f), 0.12, b], color, 0.035));
	return W;
}
const F = (a, b) => `<bdi dir="ltr"><span class="fr"><b>${a}</b><b>${b}</b></span></bdi>`;
const pair = (W, [n1, k1], [n2, k2]) => { W.room(); W.signs(-4.3); const a = W.lane(ZA, n1, YAEL).fill(k1), b = W.lane(ZB, n2, OMER).fill(k2); W.a = a; W.b = b; W.ra = W.runner(k1 / n1, ZA, YAEL); W.rb = W.runner(k2 / n2, ZB, OMER, 0x1f1a18); W.front(TWO); };
const single = (W, n, k, color = THIRD) => { W.room(); W.signs(); W.a = W.lane(0, n, color).fill(k); W.ra = W.runner(k / n, 0, color); W.front(ONE); };
const mats = (W) => { const g = W.K.group(); for (let i = 0; i < 6; i++) { const x = -4 + i * 2, M = W.K.mat(i % 2 ? 0x2c5f94 : 0x376ea6, {kind: 'rubber', roughness: 0.6}); W.K.mesh(W.K.roundGeo(1.96, 3, 0.3, 0.1), M, [x, 1.5, 4.3], {parent: g}); W.K.mesh(W.K.roundGeo(1.99, 0.04, 0.33, 0.015), 0x1d3f63, [x, 1.5, 4.3], {parent: g, shadow: false}); for (const y of [0.8, 2.2]) W.K.mesh(W.K.roundGeo(0.42, 0.07, 0.05, 0.02), W.K.mat(0x1c2026, {kind: 'fabric'}), [x, y, 4.47], {parent: g}); } return g; };
export function cover(S, W) { W.room(); W.signs(-4.3); W.lane(ZA, 4, YAEL).fill(3); W.lane(ZB, 8, OMER).fill(3); W.runner(0.75, ZA, YAEL).pose(1.4); W.runner(3 / 8, ZB, OMER, 0x1f1a18).pose(-1.4); W.K.fit([[-3.5, 0, -2.6], [6.4, 1.9, 2.6]], {dir: [1, 0.5, 0.5], pad: 1}); }
export async function hook(S, W) {
	const {K} = W; W.room(); W.signs(-4.3); W.lane(ZA, 4, YAEL); W.lane(ZB, 8, OMER); const a = W.runner(0, ZA, YAEL), b = W.runner(0, ZB, OMER, 0x1f1a18); mats(W); S.clearLabels();
	K.fit([[-6.6, 0, -2.9], [6.8, 3.1, 4.5]], {dir: [-0.75, 0.12, 1]}); const la = K.label('יעל', [-6, 2.1, ZA]), lb = K.label('עומר', [-6, 2.1, ZB]); await S.wait(3.2);
	la.remove(); a.run(0.75, 2.4); await S.wait(1.4); K.label(`יעל עברה ${F(3, 4)}`, [1, 2.3, 4.5], 'y big'); await S.wait(2.2); lb.remove(); b.run(5 / 8, 2.2); await S.wait(1.3); K.label(`עומר עבר ${F(5, 8)}`, [1, 0.75, 4.5], 'y big'); await S.wait(1);
}
async function place(S, W) {
	const {K} = W; W.room(); W.signs(); const L = W.lane(0, 1, THIRD), r = W.runner(0, 0, THIRD); W.front(ONE); await S.wait(4); await L.split(4, 0.9); await S.wait(1.4); for (let i = 0; i < 4; i++) K.label(F(1, 4), [X((i + 0.5) / 4), 0.1, 0.25]); await S.wait(1.6);
	for (let k = 1; k <= 3; k++) { await r.run(k / 4, 0.75); L.fill(k); S.sfx('tok'); await S.wait(0.15); } await S.wait(0.3); W.tag(F(3, 4), 0.75, 0);
}
async function gaps(S, W) {
	const {K} = W; single(W, 4, 3); await S.wait(1.4); const red = []; for (let i = 0; i <= 4; i++) { L5(i); await S.wait(0.35); } function L5(i) { red.push(K.label(`${i + 1}`, [X(i / 4), 0.1, -0.35], 'bad num')); S.sfx('tok'); W.a.lines[i].material.color.set(COL.red); } const t = K.label('5 קווים', [X(0.3), 1.75, 0], 'bad big'); await S.wait(2.6); red.forEach((l) => l.remove()); t.remove(); W.a.lines.forEach((l) => l.material.color.set(COL.ink));
	for (let i = 0; i < 4; i++) { K.label(`${i + 1}`, [X((i + 0.5) / 4), 0.1, 0.2], i < 3 ? 'y num' : 'num'); S.sfx('tok'); await S.wait(0.35); } K.label('4 קטעים', [X(0.3), 1.75, 0], 'y big'); await S.wait(2.4); W.tag(F(3, 4), 0.75, 0);
}
async function compare(S, W) {
	pair(W, [2, 1], [8, 3]); W.a.fill(1); W.tag(F(1, 2), 0.5, ZA); W.tag(F(3, 8), 3 / 8, ZB); await S.wait(7.2); await W.a.split(8, 1.1); await S.wait(2); W.count(W.a, 4); W.count(W.b, 3); await S.wait(1.2); W.across(0.5, COL.green); W.across(3 / 8, COL.red); W.K.label(`${F(1, 2)} = ${F(4, 8)}`.replace(/^/, '<bdi dir="ltr" class="m">').concat('</bdi>'), [X(0.8), 1.6, ZA], 'big');
}
export const teach = [place, gaps, compare];
export function notes(S, W) { single(W, 4, 3); W.tag(F(3, 4), 0.75, 0); }
export async function lab(S, W, ui) {
	const {K, C} = W, T = C.lab; W.room(); W.signs(-4.3); const a = W.lane(ZA, 4, YAEL), b = W.lane(ZB, 4, OMER), ya = W.runner(0, ZA, YAEL), om = W.runner(0, ZB, OMER, 0x1f1a18); Object.assign(W, {a, b, ra: ya, rb: om}); W.front([[-8, 0, -3.9], [6.8, 2.9, 4.5]]);
	K.label('יעל', [-7.6, 0.1, ZA]); K.label('עומר', [-7.6, 0.1, ZB]); const show = () => ui.read([['יעל עברה', ya.k ? `${ya.k} מתוך ${a.n}` : '0', ya.k === 3], ['עומר עבר', om.k ? `${om.k} מתוך ${b.n}` : '0', om.k === 5 && b.n === 8]]); ya.k = om.k = 0; show();
	// Drag a runner; the colour on the floor and the count follow the last line that was crossed.
	const goal = async (r, L, want, no) => { let held = false, ok = false; const ar = K.add(K.arrow([X(0) + 1, 1, L.z + 0.5], [X(0) + 3, 1, L.z + 0.5], COL.ink, 0.06)), put = (k) => { if (k !== r.k) S.sfx('tok'); r.k = k; L.fill(k); show(); };
		const stop = ui.drag([r], {normal: [0, 1, 0], at: [0, 0.9, 0], start: () => { held = true; ar.visible = false; }, on: (p) => { const f = Math.max(0, Math.min(1, (p.x + LEN / 2) / LEN)); r.at(f); put(Math.round(f * L.n)); }, end: () => { held = false; r.at(r.k / L.n, 0); ok = r.k === want; if (!ok && r.k) ui.instr(no.t, no); }});
		await ui.until(() => ok && !held, () => { r.at(want / L.n, 0); put(want); ok = true; }); stop(); K.drop(ar); S.sfx('good'); };
	ui.instr(T.yael.t, T.yael); await goal(ya, a, 3, T.near); W.tag(F(3, 4), 0.75, ZA); await S.wait(0.7);
	// Every quarter of the second lane is cut in two by a tap.
	ui.instr(T.cut.t, T.cut); const cut = new Set(), zones = Array.from({length: 4}, (_, i) => { const m = K.mesh(new S.THREE.BoxGeometry(LEN / 4, 0.3, WID + 0.5), new S.THREE.MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false}), [X((i + 0.5) / 4), 0.1, ZB], {shadow: false}); m.receiveShadow = false; m.i = i; m.tip = K.add(K.dash([X((i + 0.5) / 4), 0.1, ZB - WID / 2], [X((i + 0.5) / 4), 0.1, ZB + WID / 2], COL.red, 0.03, 6)); return m; });
	const slice = async (i) => { if (cut.has(i)) return; cut.add(i); K.drop(zones[i].tip); const l = b.cutAt((i + 0.5) / 4); S.sfx('tok'); await S.anim(0.3, (t) => { l.position.y = 0.075 + 1.2 * (1 - t); }); };
	let stop = ui.tap(zones, (o) => slice(o.i)); await ui.until(() => cut.size === 4, async () => { for (let i = 0; i < 4; i++) await slice(i); }); stop(); await S.wait(0.4); b.set(8); zones.forEach((z) => K.drop(z)); S.sfx('good'); show(); await S.wait(0.5);
	ui.instr(T.omer.t, T.omer); await goal(om, b, 5, T.near2); W.tag(F(5, 8), 5 / 8, ZB); await S.wait(0.7);
	// The rope starts at the finish line and is pulled back until it meets the first runner.
	ui.instr(T.rope.t, T.rope); const rope = K.group([X(1), 0, 0]); rope.add(K.bar([0, 1, -4], [0, 1, 4], COL.red, 0.07)); for (const z of [-4, 4]) { const q = K.mesh(W.stand, K.mat(0xb7bcbf, {kind: 'steel'}), [0, 0, z], {parent: rope}); q.receiveShadow = true; } const hit = K.mesh(new S.THREE.BoxGeometry(1.5, 1.8, 8.6), new S.THREE.MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false}), [0, 0.9, 0], {parent: rope, shadow: false}); hit.receiveShadow = false; W.rope = rope;
	const ar = K.add(K.arrow([5.7, 1, 0], [4, 1, 0], COL.ink, 0.06)); let rf = 1; const move = (f) => { rf = Math.max(0.75, Math.min(1, f)); rope.position.x = X(rf); };
	stop = ui.drag([rope], {normal: [0, 1, 0], at: [0, 1, 0], start: () => { ar.visible = false; }, on: (p) => move((p.x + LEN / 2) / LEN)}); await ui.until(() => rf < 0.752, () => move(0.75)); stop(); move(0.75); K.drop(ar); S.sfx('good'); await S.wait(0.5);
	// Same-size parts show by how much: one eighth.
	await a.split(8, 0.9); W.count(a, 6); W.count(b, 5); W.across(5 / 8, COL.ink, ZB - WID / 2, ZA - WID / 2); b.tiles[5].material.color.set(COL.yellow); K.label(F(1, 8), [X(5.5 / 8), 0.1, ZB + 0.55], 'y'); await ui.button('מה גילינו?');
}
export function example(S, W) { pair(W, [3, 2], [9, 5]); W.tag(F(2, 3), 2 / 3, ZA); W.tag(F(5, 9), 5 / 9, ZB); }
// The engine's help text is almost white on pink (center.css .hint); make it readable here.
const dark = () => { const f = document.querySelector('#fb'); if (f) f.style.color = 'var(--in)'; };
const PAIRS = {ex: [[3, 2], [9, 5]], p1: [[5, 4], [10, 7]], p1b: [[3, 2], [12, 7]]};
export function view(S, W, ui, it) {
	const {K} = W, P = PAIRS[it.see]; W.a = W.b = null; if (P) { pair(W, ...P); W.tag(F(P[0][1], P[0][0]), P[0][1] / P[0][0], ZA); W.tag(F(P[1][1], P[1][0]), P[1][1] / P[1][0], ZB); return true; }
	if (it.see === 'p0') single(W, 5, 2); else if (it.see === 'p2') single(W, 4, 3, VIOLET); else if (it.see === 'p5') { single(W, 4, 3, PINK); K.dim([X(0.75), 0.2, 1.8], [X(1), 0.2, 1.8], '3 מ׳', {side: [0, 0, 1], tick: 0.25, off: [0, 0, 0.55]}); } else if (it.see === 'mid') { W.room(); W.signs(); W.a = W.lane(0, 4, THIRD); for (const [a, b] of [[1, 2], [3, 4]]) { K.cyl(0.05, 1.5, COL.ink, [X(a / b), 0.8, 0]); W.tag(F(a, b), a / b, 0, 'big'); } W.front(ONE); }
	return true;
}
// What the mistake missed: parts counted one by one, or both lanes cut to the same size.
const explain = async (S, W, it, full) => { const P = PAIRS[it.see], n = W.a?.n; if (P) { if (n !== P[1][0]) await W.a.split(P[1][0], 0.9); if (full) { W.count(W.a, W.a.k); W.count(W.b, W.b.k); W.across(W.ra.f, COL.green); W.across(W.rb.f, COL.red); } } else if (it.see === 'p0' || it.see === 'p2') W.count(W.a); else if (it.see === 'p5') { W.count(W.a); if (full) for (let i = 0; i < 3; i++) W.K.label('3 מ׳', [X((i + 0.5) / 4), 0.1, 2.0]); } else if (it.see === 'mid') { if (n === 4) await W.a.split(8, 0.9); if (full && !W.mid) { W.mid = W.runner(5 / 8, 0, THIRD); W.a.fill(5); W.count(W.a, 5); } } };
export function wrong(S, W, ui, it) { explain(S, W, it, false); } export function hint(S, W, ui, it) { dark(); explain(S, W, it, false); } export function after(S, W, ui, it) { if (it.see === 'mid') W.mid = null; explain(S, W, it, true); }
export function end(S, W) { cover(S, W); }
// Places and lengths, measured from the meshes.
export function probe(S, W) {
	const {K} = W, r = [], box = (o) => { o.updateWorldMatrix(true, true); return new S.THREE.Box3().setFromObject(o); }, place = (o) => { const p = new S.THREE.Vector3(); o.getWorldPosition(p); return (p.x - box(W.a.tiles[0]).min.x) / (box(W.a.tiles.at(-1)).max.x - box(W.a.tiles[0]).min.x); };
	pair(W, [4, 3], [8, 5]); r.push(['lane length', box(W.a.tiles.at(-1)).max.x - box(W.a.tiles[0]).min.x, 12, 1e-5], ['yael', place(W.ra), 0.75, 1e-5], ['omer', place(W.rb), 0.625, 1e-5], ['quarter', K.size(W.a.tiles[1])[0], 3, 1e-5], ['eighth', K.size(W.b.tiles[1])[0], 1.5, 1e-5], ['lines 8', W.b.lines.length, 9], ['yael stands on a line', W.a.lines.filter((l) => Math.abs(place(l) - place(W.ra)) < 1e-5).length, 1]);
	for (const [k, P] of Object.entries(PAIRS)) { view(S, W, null, {see: k}); r.push([`${k} first`, place(W.ra), P[0][1] / P[0][0], 1e-5], [`${k} second`, place(W.rb), P[1][1] / P[1][0], 1e-5], [`${k} painted`, W.a.tiles.filter((t) => !t.material.color.equals(t.base)).length, P[0][1]]); }
	single(W, 5, 2); r.push(['noa', place(W.ra), 0.4, 1e-5], ['noa parts', W.a.tiles.length, 5]); single(W, 4, 3); r.push(['rest of lane, m', box(W.a.tiles[3]).max.x - W.ra.position.x, 3, 1e-5], ['itay lines', W.a.lines.length, 5]); return r;
}
