// h4-fence: Eva's yard behind the house. 1 unit = 1 m. Orange = fence = perimeter, green = lawn = area.
// A yard is anchored at its front left corner [x0, z0]; the length goes to +x, the width goes back to −z.
import {makeKit, C as COL} from '../../js/kit.js';
import {mergeGeometries} from '../../vendor/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from '../../vendor/RoundedBoxGeometry.js';
export const sky = {el: 54, az: -31, cover: 0.45, haze: 2.2};
const PI = Math.PI, H = 0.72, VIEW = [0, 1.9, 1], RT = {side: 0.6, right: 2.7};
export async function setup(S) {
	const K = makeKit(S), {THREE} = S, W = {K};
	// The long lens of K.front stands very far away: a nearer near plane there makes thin layers flicker, so it moves out.
	const start0 = K.start, front0 = K.front; K.start = () => { S.camera.near = 0.3; start0(); }; K.front = (...a) => { S.camera.near = 8; return front0(...a); };
	const soft = (w, h, d, r = 0.01) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), at3 = (g, x, y, z) => { g.translate(x, y, z); return g; }, turn = (pts, n = 40) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), n), keep = (g) => { g.userData.keep = true; return g; };
	const join = (L) => mergeGeometries(L.map((g) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q; }));
	const stain = (c) => K.mat(c, {kind: 'wood', grain: 1.4}), wood = stain(0xdb7a2e), woodD = stain(0xb35c20), lit = stain(0xffc928), turfM = [0x7fae48, 0x6a9a3c].map((c) => K.mat(c, {kind: 'grass', grain: 1.5})), grassHi = K.mat(0xffe14a, {kind: 'grass', grain: 1.5}), leafy = (c) => K.mat(c, {kind: 'leaf', side: THREE.DoubleSide, vertexColors: true}), bladeM = [leafy(0x86b347), leafy(0x74a33e)], bladeHi = leafy(0xffe86a), bark = K.mat(0x5f4a30, {kind: 'soil'}), pole = K.mat(0x8a6242, {kind: 'wood'}), hidden = () => new THREE.MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false});
	W.mats = {wood, lit, grassHi, bladeHi};
	// One board of fence: exactly 1 m along x, from 0 to 1. A capped post, four pointed pickets, two rails behind them.
	const picket = (x) => { const w = 0.06, t = H * 0.88, q = new THREE.Shape(); q.moveTo(-w, 0.03); q.lineTo(w, 0.03); q.lineTo(w, t - 0.07); q.quadraticCurveTo(w, t - 0.035, 0, t); q.quadraticCurveTo(-w, t - 0.035, -w, t - 0.07); return at3(new THREE.ExtrudeGeometry(q, {depth: 0.028, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2, curveSegments: 5}), x, 0, 0.006); }, cap = at3(new THREE.ConeGeometry(0.0707, 0.045, 4, 1), 0, 0, 0); cap.rotateY(Math.PI / 4); cap.translate(0.05, H - 0.0225, 0);
	const gUp = keep(join([at3(soft(0.1, H - 0.05, 0.1, 0.008), 0.05, (H - 0.05) / 2, 0), cap, ...[0.25, 0.46, 0.67, 0.88].map(picket)])), gRail = keep(join([0.2, 0.5].map((y) => at3(soft(1, 0.075, 0.045, 0.008), 0.5, y, -0.022))));
	// The grain of a picket runs up, the grain of a rail runs along. Every board has its own grain.
	let plank = 0; const grained = (o, ax) => { const seed = (plank++ * 3.77) % 23; o.onBeforeRender = (_r, _s, _c, _g, m) => { const u = m.userData?.u; if (!u) return; u.uSeed.value = seed; u.uAx.value = ax; m.uniformsNeedUpdate = true; }; return o; };
	W.board = (parent) => { const g = new THREE.Group(); for (const [geo, m, ax] of [[gUp, wood, 1], [gRail, woodD, 0]]) { const o = grained(new THREE.Mesh(geo, m), ax); o.castShadow = o.receiveShadow = true; g.add(o); } (parent ?? K.add(new THREE.Group())).add(g); return g; };
	W.paint = (b, m) => b.children.forEach((c) => { c.m0 ??= c.material; c.material = m ?? c.m0; });
	// Fence = a chain of boards. Each board knows its length along the way; corners are turns of 90°. bend 1 = closed, 0 = one straight line.
	W.turns = (sides) => { const r = []; sides.forEach(([len, turn], k) => { for (let i = 0; i < len; i++) r.push(i === 0 && k ? sides[k - 1][1] : 0); }); return r; };
	W.chain = (turns, [x0, z0], bend = 1) => { let x = x0, z = z0, a = 0; return turns.map((t) => { a += t * bend * PI / 2; const p = [x, z, a]; x += Math.cos(a); z -= Math.sin(a); return p; }); };
	const rectT = (l, w) => W.turns([[l, 1], [w, 1], [l, 1], [w, 1]]);
	W.fence = (l, w, at = [-l / 2, w / 2], turns = rectT(l, w)) => { const g = K.group(); g.turns = turns; g.at = at; g.boards = turns.map(() => W.board(g)); g.put = (bend = 1, o = g.at) => W.chain(g.turns, o, bend).forEach(([x, z, a], i) => { g.boards[i].position.set(x, 0, z); g.boards[i].rotation.y = a; }); g.show = (n) => g.boards.forEach((b, i) => { const k = Math.max(0, Math.min(1, n - i)); b.visible = k > 0.02; b.scale.y = Math.max(0.01, k); }); g.put(); return g; };
	// Lawn tiles, 1 m by 1 m. i = along the length, j = row, row 0 in front.
	const gTile = keep(soft(0.965, 0.07, 0.965, 0.02)), gBlade = (() => { const R = K.model.rng(5), pos = [], nor = [], col = [], n = 420; for (let i = 0; i < n; i++) { const x = (R() - 0.5) * 0.93, z = (R() - 0.5) * 0.93, a = R() * 6.283, h = 0.03 + R() * 0.035, w = 0.011, dx = Math.cos(a) * w, dz = Math.sin(a) * w, lx = (R() - 0.5) * 0.05, lz = (R() - 0.5) * 0.05, b = 0.75 + R() * 0.5; pos.push(x - dx, 0.03, z - dz, x + dx, 0.03, z + dz, x + lx, 0.035 + h, z + lz); for (const k of [0.6, 0.6, 1.25]) { nor.push(lx * 4, 1, lz * 4 + 0.15); col.push(b * k, b * k, b * k * 0.8); } } const g = new THREE.BufferGeometry(); [['position', pos], ['normal', nor], ['color', col]].forEach(([k, v]) => g.setAttribute(k, new THREE.Float32BufferAttribute(v, 3))); return keep(g); })();
	W.lawn = (l, w, at = [-l / 2, w / 2], cut = () => false) => { const g = K.group(); g.tiles = []; for (let j = 0; j < w; j++) for (let i = 0; i < l; i++) { if (cut(i, j)) continue; const t = new THREE.Mesh(gTile, turfM[(i + j) % 2]), b = new THREE.Mesh(gBlade, bladeM[(i + j) % 2]); b.receiveShadow = true; b.rotation.y = ((i * 3 + j) % 4) * PI / 2; t.add(b); t.position.set(at[0] + i + 0.5, 0.045, at[1] - j - 0.5); t.receiveShadow = true; t.ij = [i, j]; g.add(t); g.tiles.push(t); } g.row = (j, len) => g.tiles.forEach((t) => { if (t.ij[1] !== j) return; const k = Math.max(0, Math.min(1, len - t.ij[0])); t.visible = k > 0.02; t.scale.x = Math.max(0.01, k); t.position.x = at[0] + t.ij[0] + k / 2; }); g.all = (on) => g.tiles.forEach((t) => { t.visible = on; }); return g; };
	W.soil = (l, w, at = [-l / 2, w / 2]) => K.box([l, 0.04, w], K.mat(0x8a6444, {kind: 'soil', grain: 1.3}), [at[0] + l / 2, 0, at[1] - w / 2], {shadow: false});
	// A roll of lawn, 1 m wide: one long strip wound up, roots outside, grass inside. len = how much is already unrolled, out of max.
	const coil = (a, b) => { const q = new THREE.Shape(), N = 130, T = 4, R = (i, k) => 0.12 + (0.34 - 0.12 - 0.052) * (i / N) + k * 0.052, P = (i, k) => { const t = i / N * T * 2 * PI - PI / 2; return [R(i, k) * Math.cos(t), R(i, k) * Math.sin(t)]; }; for (let i = 0; i <= N; i++) i ? q.lineTo(...P(i, a)) : q.moveTo(...P(i, a)); for (let i = N; i >= 0; i--) q.lineTo(...P(i, b)); return keep(at3(new THREE.ExtrudeGeometry(q, {depth: 0.95, bevelEnabled: false}), 0, 0, -0.475)); }, gRoot = coil(0.55, 1), gGreen = coil(0, 0.55);
	W.roll = (j, max, at) => { const g = K.group(), r0 = 0.34, c = new THREE.Group(), e = K.cyl(0.1, 0.99, pole, [0, 0, 0], {parent: g}), hit = K.mesh(new THREE.BoxGeometry(1.7, 1.2, 1.05), new THREE.MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false}), [0, 0.3, 0], {parent: g, shadow: false}); g.add(c); K.mesh(gRoot, bark, [0, 0, 0], {parent: c}); K.mesh(gGreen, turfM[1], [0, 0, 0], {parent: c}); e.rotation.x = PI / 2; hit.name = 'hit'; g.j = j; g.len = 0; g.set = (len) => { g.len = len; const r = Math.sqrt(Math.max(0.0225, r0 * r0 * (1 - len / max))); c.scale.set(r / r0, r / r0, 1); g.position.set(at[0] + len + (len >= max ? 0 : 0), r + 0.06, at[1] - j - 0.5); c.rotation.z = -len / r0; g.visible = len < max; }; g.set(0); g.position.x = at[0] - 0.1; return g; };
	W.eva = (x, z, hh = 1.35) => { const g = K.add(K.model.person(hh, {shirt: 0xc63f78, skin: 0xc08a62, hair: 0x2e2018, pants: 0x34507a, long: true})); g.position.set(x, 0, z); return g; };
	// A ball of six leather panels.
	W.ball = (p) => { const g = new THREE.SphereGeometry(0.24, 48, 32), P = g.attributes.position, c = []; for (let i = 0; i < P.count; i++) { const a = (i % 49) / 49 * 6, b = a - Math.floor(a), q = b < 0.05 || b > 0.95 ? [0.3, 0.22, 0.08] : Math.floor(a) % 2 ? [0.95, 0.62, 0.06] : [0.9, 0.86, 0.76]; c.push(...q); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return K.mesh(g, K.mat(0xffffff, {kind: 'plastic', vertexColors: true}), p); };
	// The way around, d metres from the front left corner; off = distance outside the fence.
	W.way = (l, w, d, at = [-l / 2, w / 2], off = 0.55) => { const P = 2 * (l + w), [x, z] = at; d = Math.min(P, Math.max(0, d)); const s = d < l ? 0 : d < l + w ? 1 : d < 2 * l + w ? 2 : 3, e = d - [0, l, l + w, 2 * l + w][s], a = s * PI / 2; return [[x + e, z + off, a], [x + l + off, z - e, a], [x + l - e, z - w - off, a], [x - off, z - w + e, a]][s]; };
	W.stand = (eva, l, w, d, at) => { const [x, z, a] = W.way(l, w, d, at); eva.position.set(x, 0, z); eva.rotation.y = a + PI / 2; eva.pose(d * PI, Math.abs(Math.sin(d * PI)) < 0.02 ? 0 : 0.5); };
	W.room = () => { K.start(); K.ground(0x86a34f, 400, -0.04); const M = K.model;
		// A gravel yard; the house and the trees stand behind it, the road is in front.
		const gr = K.mesh(new THREE.PlaneGeometry(44, 18.3), K.mat(0xa3834f, {kind: 'sand', grain: 0.8, relief: 0.04}), [0, -0.006, 0.35], {shadow: false}); gr.rotation.x = -PI / 2;
		const peb = new THREE.InstancedMesh(keep(new THREE.DodecahedronGeometry(1, 0)), K.mat(0xffffff, {kind: 'stone'}), 1500), Rp = M.rng(21), mt = new THREE.Matrix4(), cl = new THREE.Color(); for (let i = 0; i < 1500; i++) { const k = 0.018 + 0.035 * Rp() ** 3; mt.makeRotationY(Rp() * 6).scale(new THREE.Vector3(k * 1.3, k * 0.6, k)).setPosition((Rp() - 0.5) * 30, -0.004, (Rp() - 0.5) * 17.6 + 0.3); peb.setMatrixAt(i, mt); peb.setColorAt(i, cl.setHSL(0.085 + Rp() * 0.03, 0.3, 0.2 + Rp() * 0.24)); } peb.receiveShadow = true; K.add(peb);
		const h = K.add(M.building(11, 4, 5, {floors: 1, cols: 5, roof: 'tiled', wall: 0xd8c7a6})); h.position.set(-1.5, 0, -11.4); const put = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; return K.add(o); }, shrub = (k, c, i) => { const t = M.tree(k, c, i); t.remove(t.children[0]); return t; }; // only the crown of a tree, its trunk is under the ground
		[[-12, -12, 2, 0], [8.5, -13.5, 2.3, 1], [12.5, -11.5, 1.7, 2], [-16, -16, 2.6, 3], [17, -17, 2.6, 0]].forEach(([x, z, k, i]) => put(M.tree(k, [0x5d8f3a, 0x6c9440, 0x527f38][i % 3], i), x, 0, z, x));
		// Things that live around the yard: stepping stones, bushes, pots of flowers. W.deco steps aside when the yard changes its shape.
		const dk = W.deco = K.group(), own = (o) => (dk.add(o), o); [[-1.5, -7.6, 1], [-1.3, -6.5, 1.1], [-1.7, -5.4, 1], [-1.4, -4.35, 0.9]].forEach(([x, z, k], i) => { const q = own(put(M.rock(0.56 * k, i + 3, 0x9a958a), x, 0.0, z, i)); q.scale.set(1.1, 0.13, 0.85); q.castShadow = false; });
		[[-5.6, -4.9, 0.85, 0], [-4.2, -5.7, 0.68, 1], [2.2, -5.4, 0.72, 2], [4.2, -5.1, 0.9, 3], [6.8, -3.7, 0.72, 0]].forEach(([x, z, k, i]) => own(put(shrub(k, i % 2 ? 0x4c7a3a : 0x5c8a3c, i), x, -0.86 * k, z, x)));
		const petals = (c, list) => { const L = [], heart = []; for (const [x, y, z] of list) { for (let k = 0; k < 5; k++) { const p = new THREE.SphereGeometry(0.045, 8, 6); p.scale(1, 0.3, 0.7); p.translate(0.05, 0, 0); p.rotateY(k * 1.2566); L.push(at3(p, x, y, z)); } heart.push(at3(new THREE.SphereGeometry(0.026, 8, 6), x, y + 0.01, z)); } K.mesh(join(L), K.mat(c, {kind: 'leaf', relief: 0.3}), [0, 0, 0], {parent: dk}); K.mesh(join(heart), K.mat(0xe0a820, {kind: 'food'}), [0, 0, 0], {parent: dk, shadow: false}); };
		const pots = [[-6.1, 2.9, 0], [6.3, 2.9, 1], [-6.3, -1.2, 1], [7, -0.4, 0]], clay = turn([[0.001, 0], [0.24, 0], [0.26, 0.03], [0.35, 0.4], [0.39, 0.4], [0.4, 0.42], [0.4, 0.5], [0.38, 0.52], [0.35, 0.5], [0.34, 0.44], [0.001, 0.44]]), R = M.rng(9); K.mesh(join(pots.map(([x, z]) => clay.clone().translate(x, 0, z))), K.mat(0xa9583a, {kind: 'concrete'}), [0, 0, 0], {parent: dk});
		pots.forEach(([x, z], i) => own(put(shrub(0.5, 0x5c8a3c, i), x, 0.06, z, i))); [0xc23a72, 0x7a52c4].forEach((c, k) => petals(c, pots.filter((p) => p[2] === k).flatMap(([x, z]) => Array.from({length: 13}, (_, i) => { const a = i * 2.4, q = 0.42 * Math.sqrt((i + 0.5) / 13); return [x + q * Math.cos(a), 1.16 - q * q * 1.3 + R() * 0.05, z + q * Math.sin(a)]; }))));
		K.box([400, 0.05, 5], K.mat(0x55575a, {kind: 'asphalt'}), [0, -0.01, 12], {shadow: false}); K.box([400, 0.14, 0.22], K.mat(0xa9a69d, {kind: 'concrete'}), [0, 0.02, 9.45]); K.mesh(join(Array.from({length: 20}, (_, i) => at3(new THREE.BoxGeometry(2, 0.012, 0.16), -40 + i * 4, 0.02, 12))), K.mat(0xe4e2d8, {kind: 'paint'}), [0, 0, 0], {shadow: false}); };
	// Almost no perspective, from high above: a metre in front and a metre at the back look the same.
	W.cam = (l, w, o = {}) => { const [x, z] = o.at ?? [-l / 2, w / 2], s = o.side ?? 1.5; return K.front([[x - s, 0, z - w - (o.back ?? 1.1)], [x + l + (o.right ?? s), o.top ?? 0.6, z + (o.front ?? 1.3)]], {dir: VIEW, ...o}); };
	W.tag = (t, p, kind = '', big = false) => { const L = K.label(t, p, big ? 'big' : ''); if (kind) { L.el.style.background = kind === 'per' ? '#c4560d' : '#2f7a35'; L.el.style.color = '#fff'; } return L; };
	// Lengths outside the yard. far: all four sides.
	W.dims = (l, w, {at = [-l / 2, w / 2], names = true} = {}) => { const [x, z] = at; K.dim([x, 0.04, z + 0.55], [x + l, 0.04, z + 0.55], names ? `אורך ${l} מ׳` : `${l} מ׳`, {side: [0, 0, 1], off: [0, 0, 0.62]}); K.dim([x + l + 0.5, 0.04, z], [x + l + 0.5, 0.04, z - w], names ? `רוחב ${w} מ׳` : `${w} מ׳`, {side: [1, 0, 0], off: [names ? 1.1 : 0.7, 0, 0]}); };
	W.side = (k, l, w, at = [-l / 2, w / 2], o = 0.95) => { const [x, z] = at; return W.tag(`${k % 2 ? w : l}`, [[x + l / 2, 0.1, z + o], [x + l + o, 0.1, z - w / 2], [x + l / 2, 0.1, z - w - o + 0.1], [x - o, 0.1, z - w / 2]][k], 'per'); };
	W.m = (t) => K.ltr(t);
	return W;
}
export function cover(S, W) { W.room(); W.soil(6, 4); W.lawn(6, 4).tiles.forEach((t) => { t.visible = t.ij[1] > 1 || (t.ij[1] === 1 && t.ij[0] < 3); }); const r = W.roll(1, 6, [-3, 2]); r.set(3); W.fence(6, 4).show(13); const e = W.eva(0, 0); W.stand(e, 6, 4, 13.6); W.K.fit([[-3.6, 0, -3], [3.8, 1.5, 2.6]], {dir: [0.35, 0.75, 1]}); }
export async function hook(S, W) {
	const {K} = W; W.room(); W.soil(6, 4); const e = W.eva(-1.6, 0.6); e.rotation.y = 0.5; const ball = W.ball([-0.9, 0.26, 1]); K.front([[-4.2, 0, -2.4], [4.6, 1.4, 6.4]], {dir: [0.2, 0.9, 1]});
	await S.wait(1.6); await S.anim(3, (t) => { ball.position.set(-0.9 + 2.6 * t, 0.26, 1 + 5.6 * t); ball.rotation.x = 35 * t; }, {easing: (t) => 1 - (1 - t) ** 2}); await S.wait(0.4);
	// The two things Eva needs: boards for around, rolls for inside.
	const pile = K.group([-3.2, 0, 4.4]); for (let i = 0; i < 6; i++) { const b = W.board(pile); b.position.set(i % 2 * 0.06, 0, i * 0.17 - 0.4); } const rolls = [0, 1, 2].map((i) => { const r = W.roll(0, 6, [0, 0]); r.position.set(2 + i * 0.75, 0.4, 4.1); return r; }); const all = [pile, ...rolls], y = all.map((o) => o.position.y);
	all.forEach((o) => { o.visible = false; }); await S.wait(1.6); pile.visible = true; await S.anim(0.6, (t) => { pile.position.y = y[0] + 3 * (1 - t); }); S.sfx('tok'); W.tag('גדר: מסביב', [-2.7, 1.3, 4.4], 'per'); await S.wait(1.2); rolls.forEach((r) => { r.visible = true; }); await S.anim(0.6, (t) => rolls.forEach((r, i) => { r.position.y = y[i + 1] + 3 * (1 - t); })); S.sfx('tok'); W.tag('דשא: בפנים', [2.75, 1.4, 4.1], 'area'); await S.wait(2);
	all.forEach((o) => { o.visible = false; }); S.clearLabels(); ball.visible = false; await W.cam(6, 4, {...RT, front: 1.8, sec: 1.2}); W.dims(6, 4);
}
// ---- Teaching
async function units(S, W) {
	const {K} = W; W.room(); W.K.front([[-2.5, 0, -0.9], [2.6, 1.3, 1]], {dir: [0.25, 1.1, 1]}); const g = K.group([-1.9, 0, 0.3]); W.board(g); await S.anim(0.6, (t) => { g.position.y = 2 * (1 - t); }); S.sfx('tok'); await S.wait(1.6); K.dim([-1.9, 0.03, 0.62], [-0.9, 0.03, 0.62], '1 מ׳', {r: 0.016, tick: 0.08, side: [0, 0, 1], off: [0, 0, 0.26]}); await S.wait(1.6);
	const q = W.lawn(1, 1, [0.9, 0.5]); await S.anim(0.6, (t) => { q.position.y = 2 * (1 - t); }); S.sfx('tok'); await S.wait(1.2); const o = {r: 0.016, tick: 0.08}; K.dim([0.9, 0.03, 0.68], [1.9, 0.03, 0.68], '1 מ׳', {...o, side: [0, 0, 1], off: [0, 0, 0.24]}); K.dim([2.06, 0.03, 0.5], [2.06, 0.03, -0.5], '1 מ׳', {...o, side: [1, 0, 0], off: [0.34, 0, 0]}); await S.wait(2.4); W.tag('שטח: 1 מ״ר', [1.4, 0.12, 0], 'area'); W.tag('אורך: 1 מ׳', [-1.4, 1.15, 0.3], 'per');
}
const D = [5, 3];
async function around(S, W) {
	const [l, w] = D; W.room(); W.soil(l, w); W.cam(l, w, {back: 1.9}); const f = W.fence(l, w); f.show(0); const e = W.eva(0, 0); W.stand(e, l, w, 0); await S.wait(1.7); let a = 0;
	for (const [k, n] of [l, w, l, w].entries()) { await S.anim(n * 0.36, (t) => { const d = a + n * t; W.stand(e, l, w, d); f.show(d); }, {easing: (t) => t}); a += n; S.sfx('tok'); W.side(k, l, w); await S.wait(0.35); }
	W.stand(e, l, w, 0); await S.wait(0.5); W.tag(W.m('5 + 3 + 5 + 3 = 16'), [0, 0.2, 0.35], '', true); await S.wait(2.2); W.tag('היקף: 16 מ׳', [0, 0.2, -0.75], 'per', true);
}
async function cover2(S, W) {
	const [l, w] = D; W.room(); W.soil(l, w); W.fence(l, w); W.cam(l, w, {back: 1.3}); const g = W.lawn(l, w); g.all(false); await S.wait(1.5);
	const row = async (j, sec) => { const r = W.roll(j, l, [-l / 2, w / 2]); await S.anim(sec, (t) => { r.set(l * t); g.row(j, l * t); }, {easing: (t) => t}); W.K.drop(r); S.sfx('tok'); };
	await row(0, 1.8); const L = [W.tag('5', [-l / 2 - 0.75, 0.1, 1], 'area')]; await S.wait(0.9); await row(1, 1.1); L.push(W.tag('5', [-l / 2 - 0.75, 0.1, 0], 'area')); await row(2, 1.1); L.push(W.tag('5', [-l / 2 - 0.75, 0.1, -1], 'area')); await S.wait(1); W.tag(W.m('5 × 3 = 15'), [0, 0.2, 0.5], '', true); await S.wait(1.6); W.tag('שטח: 15 מ״ר', [0, 0.2, -0.6], 'area', true);
}
async function unfold(S, W) {
	const [l, w] = D, at = [-l / 2, w / 2], to = [-8, w / 2 + 1.5]; W.room(); W.soil(l, w); W.lawn(l, w); const f = W.fence(l, w); f.at = at; W.line = f; W.deco.visible = false; W.K.front([[-8.4, 0, -4.4], [8.4, 0.8, 4.3]], {dir: VIEW}); await S.wait(0.8);
	await S.anim(3, (t) => f.put(1 - t, [at[0] + (to[0] - at[0]) * t, at[1] + (to[1] - at[1]) * t])); S.sfx('tok'); W.K.dim([-8, 0.04, to[1] + 0.35], [8, 0.04, to[1] + 0.35], 'היקף: 16 מ׳', {side: [0, 0, 1], off: [0, 0, 0.62]}).label.el.style.cssText += 'background:#c4560d;color:#fff'; await S.wait(1.6); W.tag('שטח: 15 מ״ר', [0, 0.2, 0], 'area', true);
}
export const teach = [units, around, cover2, unfold];
export function notes(S, W) { const [l, w] = D; W.room(); W.soil(l, w); W.lawn(l, w); W.fence(l, w); W.cam(l, w, RT); W.dims(l, w); }
// ---- Lab: walk the fence, roll out the lawn, then bend the same fence into other yards.
export async function lab(S, W, ui) {
	const {K, C} = W, {THREE} = S, l = 6, w = 4, P = 20, at = [-3, 2]; W.room(); const soil = W.soil(l, w), f = W.fence(l, w), g = W.lawn(l, w), e = W.eva(0, 0); f.show(0); g.all(false); W.cam(l, w, {back: 1.9, front: 1.7}); let d = 0;
	const spot = K.cyl(0.55, 0.02, new THREE.MeshBasicMaterial({color: COL.yellow, transparent: true, opacity: 0.8}), [0, 0.03, 0], {shadow: false}), hit = K.ball(1.15, new THREE.MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false}), [0, 0.6, 0], {shadow: false}), sides = [];
	const draw = () => { W.stand(e, l, w, d); const [x, z] = W.way(l, w, d); spot.position.set(x, 0.03, z); hit.position.set(x, 0.6, z); f.show(Math.floor(d + 0.02)); [l, l + w, 2 * l + w, P].forEach((s, k) => { if (d >= s - 0.01 && !sides[k]) { sides[k] = W.side(k, l, w, at, 1.15); S.sfx('good'); } }); ui.read([['לוחות גדר', `${Math.floor(d + 0.02)}`], ['הדרך מסביב', `${Math.floor(d + 0.02)} מ׳`, d >= P]]); };
	draw(); let ar = K.add(K.arrow([-1.9, 0.1, 2.75], [0.4, 0.1, 2.75], COL.ink, 0.06)); ui.instr(C.lab.walk.t, C.lab.walk);
	// Eva goes only forward: the nearest point of the way, up to 2 m ahead of her.
	let stop = ui.drag([hit, e, spot], {on: (p) => { let b = d, m = 1e9; for (let s = d; s <= Math.min(P, d + 2); s += 0.05) { const [x, z] = W.way(l, w, s), q = (p.x - x) ** 2 + (p.z - z) ** 2; if (q < m - 1e-6) { m = q; b = s; } } const o = Math.floor(d); d = b > P - 0.35 ? P : b; if (Math.floor(d) !== o) S.sfx('tok'); if (d > 2.5 && ar) { K.drop(ar); ar = null; } draw(); }});
	await ui.until(() => d >= P, () => { d = P; draw(); }); stop(); if (ar) K.drop(ar); [spot, hit].forEach(K.drop); let sum = W.tag(W.m('6 + 4 + 6 + 4 = 20'), [0, 0.2, 0], 'per', true); await S.wait(2.6); sum.remove(); sides.forEach((x) => x.remove()); K.drop(e);
	// Lawn: four rolls, each one fills a row.
	ui.instr(C.lab.roll.t, C.lab.roll); const rolls = [0, 1, 2, 3].map((j) => W.roll(j, l, at)); let gx = 0, l0 = 0; W.rolls = rolls; const rd = () => { const n = rolls.reduce((a, r) => a + Math.floor(r.len + 0.02), 0); ui.read([['בשורה', '6'], ['שורות מלאות', `${rolls.filter((r) => r.len >= l).length}`], ['אריחי דשא', `${n}`, n === 24]]); };
	const put = (r, len) => { const o = Math.floor(r.len + 0.02); len = len > l - 0.4 ? l : Math.max(r.len, len); r.set(len); g.row(r.j, len); if (Math.floor(len + 0.02) !== o) S.sfx(len >= l ? 'good' : 'tok'); rd(); }; rd(); ar = K.add(K.arrow([-2.5, 0.9, 1.5], [-0.4, 0.9, 1.5], COL.ink, 0.06));
	stop = ui.drag(() => rolls.filter((r) => r.len < l), {at: [0, 0.3, 0], start: (o, p) => { gx = p.x; l0 = o.len; if (ar) { K.drop(ar); ar = null; } }, on: (p, _, o) => { if (o.len < l) put(o, l0 + p.x - gx); }}); await ui.until(() => rolls.every((r) => r.len >= l), () => rolls.forEach((r) => put(r, l))); stop(); if (ar) K.drop(ar); sum = W.tag(W.m('6 × 4 = 24'), [0, 0.2, 0], 'area', true); await S.wait(2.6); sum.remove();
	// The corner tile touches two boards: why edge tiles do not count the perimeter.
	const c = g.tiles.find((t) => t.ij[0] === 5 && t.ij[1] === 0); W.cornerTile = c; c.material = W.mats.grassHi; c.children[0].material = W.mats.bladeHi; [5, 6].forEach((i) => W.paint(f.boards[i], W.mats.lit)); ui.instr(C.lab.corner.t, C.lab.corner); await W.cam(l, w, {sec: 0.1}); await K.front([[0.4, 0, -0.6], [4, 0.8, 2.8]], {dir: VIEW, sec: 1}); await ui.button('ממשיכים'); [5, 6].forEach((i) => W.paint(f.boards[i]));
	// Same 20 boards, other rectangles: length + width stays 10.
	W.deco.visible = false; K.drop(g); K.drop(soil); const big = W.soil(9, 9, at); big.visible = false; const pool = W.lawn(9, 9, at); let L = 6, R = 4, best = 24, seen = false, held = false; const tagL = W.tag('', [0, 0, 0], 'per'), tagW = W.tag('', [0, 0, 0], 'per'), tagA = W.tag('', [0, 0, 0], 'area', true);
	const knob = K.ball(0.42, K.mat(COL.yellow, {kind: 'plastic'}), [0, 0.9, 0]), kh = K.ball(1.2, new THREE.MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false}), [0, 0.9, 0], {shadow: false}); W.pool = pool; W.bend = f;
	const shape = () => { f.turns = W.turns([[L, 1], [R, 1], [L, 1], [R, 1]]); f.at = at; f.put(); pool.tiles.forEach((t) => { t.visible = t.ij[0] < L && t.ij[1] < R; }); knob.position.set(at[0] + L, 0.95, at[1] - R); kh.position.copy(knob.position); best = Math.max(best, L * R); tagL.set(`${L}`).pos.set(at[0] + L / 2, 0.1, at[1] + 0.85); tagW.set(`${R}`).pos.set(at[0] - 0.8, 0.1, at[1] - R / 2); tagA.set(`${L * R} מ״ר`).pos.set(L < 3 ? at[0] + L + 1.5 : at[0] + L / 2, 0.2, at[1] - R / 2); ui.read([['גדר', '20 מ׳'], ['אורך', `${L}`], ['רוחב', `${R}`], ['דשא', `${L * R} מ״ר`, seen && L === 5], ['הכי הרבה עד עכשיו', `${best} מ״ר`]]); };
	W.reshape = (n) => { L = n; R = 10 - n; shape(); }; shape(); await K.front([[-4.4, 0, -7.9], [6.7, 1.3, 3.2]], {dir: VIEW, sec: 1}); ui.instr(C.lab.same.t, C.lab.same);
	stop = ui.drag([kh, knob], {at: [0, 0.9, 0], start: () => { held = true; }, on: (p) => { const n = Math.max(1, Math.min(9, Math.round(((p.x - at[0]) + 10 - (at[1] - p.z)) / 2))); if (n !== L) { L = n; R = 10 - n; S.sfx('tok'); shape(); } }, end: () => { held = false; }});
	await ui.until(() => L === 5 && !held, () => W.reshape(5)); seen = true; shape(); stop(); K.drop(kh); S.sfx('good'); await S.wait(0.8); await ui.button('מה גילינו?');
}
export function example(S, W) { W.room(); W.soil(7, 3); W.lawn(7, 3); W.fence(7, 3); W.cam(7, 3, RT); W.dims(7, 3); }
// The corner cut away: same 20 boards, pushed inwards.
const NOTCH = [[6, 1], [3, 1], [2, -1], [1, 1], [4, 1], [4, 1]];
export function view(S, W, ui, it) {
	const {K} = W; W.room(); const [l, w] = W.dim = it.dims ?? (it.see === 'left' ? [6, 5] : it.see === 'notch' ? [6, 4] : [6, 4]);
	if (it.see === 'notch') { W.soil(l, w); W.g = W.lawn(l, w, undefined, (i, j) => i >= 4 && j === 3); W.f = W.fence(l, w, undefined, W.turns(NOTCH)); W.cam(l, w); W.dims(l, w, {names: false}); K.dim([1, 0.04, -2.35], [3, 0.04, -2.35], '2 מ׳', {off: [0, 0, -0.5], side: [0, 0, 1]}); W.tag('1 מ׳', [0.35, 0.1, -1.5]); return true; }
	W.soil(l, w); W.f = W.fence(l, w); W.g = W.lawn(l, w); if (it.see === 'p1') { W.f.show(0); W.g.all(false); W.dims(l, w); W.cam(l, w, RT); return true; }
	if (it.see === 'job') { W.cam(l, w); return true; }
	if (it.see === 'left') { const p = W.pile = K.group([-3, 0, 5]); for (let i = 0; i < 8; i++) { const b = W.board(p); b.rotation.x = -PI / 2; b.position.set((i % 4) * 1.15, 0.06, i > 3 ? 0.95 : 0); } W.dims(l, w, {names: false}); W.tag('נשארו 8 לוחות', [3, 0.2, 5.1]); W.cam(l, w, {...RT, front: 3.9}); return true; }
	W.dims(l, w); W.cam(l, w, RT); return true;
}
// What the two numbers are: the fence goes up side by side, the lawn goes in row by row.
async function explain(S, W, it) {
	if (!W.f || W.busy === W.f) return; const f = W.busy = W.f, g = W.g, [l, w] = W.dim, live = () => W.f === f && !!f.parent;
	if (it.see === 'job') { g.all(false); for (let j = 0; j < w && live(); j++) await S.anim(0.45, (t) => g.row(j, l * t)); return; }
	if (it.see === 'notch') { for (const b of [9, 10, 11]) W.paint(f.boards[b], W.mats.lit); return S.anim(0.8, (t) => [9, 10, 11].forEach((b) => { f.boards[b].position.y = Math.sin(t * PI) * 0.5; })); }
	if (it.see === 'ex') { g.tiles.forEach((t) => { t.visible = false; }); for (let j = 0; j < w && live(); j++) { await S.anim(0.6, (t) => g.row(j, l * t)); if (live()) W.tag(`${l}`, [-l / 2 - 0.45, 0.1, w / 2 - j - 0.5], 'area'); } return; }
	if (it.see === 'left') { S.clearLabels(); [0, 1, 2, 3].forEach((k) => W.side(k, l, w)); g.tiles.forEach((t) => { t.visible = false; }); for (let j = 0; j < w && live(); j++) await S.anim(0.4, (t) => g.row(j, l * t)); return; }
	S.clearLabels(); let a = 0; for (const [k, n] of [l, w, l, w].entries()) { await S.anim(0.5, (t) => f.show(a + n * t)); a += n; if (!live()) return; W.side(k, l, w); } for (let j = 0; j < w && live(); j++) await S.anim(0.35, (t) => g.row(j, l * t));
}
export function wrong(S, W, ui, it) { if (it.see) explain(S, W, it); } export function hint(S, W, ui, it) { if (it.see) explain(S, W, it); } export function after(S, W, ui, it) { if (it.see) explain(S, W, it); }
export function end(S, W) { const l = 6, w = 4; W.room(); W.soil(l, w); W.lawn(l, w); W.fence(l, w); const e = W.eva(0.3, 0.2); e.rotation.y = 0.3; W.ball([1.2, 0.33, 0.7]); W.K.fit([[-3.6, 0, -2.6], [3.6, 1.4, 2.6]], {dir: [0.25, 0.8, 1]}); }
// Measured from the meshes: boards are 1 m long, the chain closes, tiles fill the yard.
export function probe(S, W) {
	const r = [], {K} = W; W.room(); const b = W.board(K.group()); r.push(['board length', K.size(b)[0], 1, 1e-4]);
	const end = (f) => { const o = f.boards.at(-1); o.updateWorldMatrix(true, false); return o.localToWorld(new S.THREE.Vector3(1, 0, 0)); };
	for (const [l, w, p, a] of [[6, 4, 20, 24], [5, 3, 16, 15], [8, 3, 22, 24], [7, 4, 22, 28], [6, 5, 22, 30], [7, 3, 20, 21], [5, 5, 20, 25]]) { const f = W.fence(l, w), g = W.lawn(l, w), s = K.size(W.soil(l, w)); r.push([`boards ${l}x${w}`, f.boards.length, p], [`tiles ${l}x${w}`, g.tiles.length, a], [`soil length ${l}`, s[0], l, 1e-4], [`soil width ${w}`, s[2], w, 1e-4]); const e = end(f); r.push([`closes ${l}x${w}`, Math.hypot(e.x + l / 2, e.z - w / 2), 0, 1e-4]); const q = K.size(g); r.push([`lawn ${l}x${w}`, Math.round(q[0]) * Math.round(q[2]), a]); }
	const s = W.fence(5, 3); s.put(0, [0, 0]); r.push(['straight fence', K.size(s)[0], 16, 1e-3]); const n = W.fence(6, 4, undefined, W.turns(NOTCH)), ng = W.lawn(6, 4, undefined, (i, j) => i >= 4 && j === 3), e = end(n); r.push(['notch boards', n.boards.length, 20], ['notch closes', Math.hypot(e.x + 3, e.z - 2), 0, 1e-4], ['notch tiles', ng.tiles.length, 22]);
	for (let l = 1; l < 10; l++) { const f = W.fence(l, 10 - l), e2 = end(f); r.push([`same fence ${l}`, f.boards.length + Math.round(Math.hypot(e2.x + l / 2, e2.z - (10 - l) / 2) * 1e3), 20]); } return r;
}
