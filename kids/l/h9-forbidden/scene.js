// h9-forbidden: a wooden bridge over a desert canyon is the x axis. Two world units = one unit of x; one unit of a value = V world units.
// Above the bridge = positive values, below it = negative. Blue = positive, violet = negative, red = the number that may not be put in,
// orange = a candidate, green = a solution. The hole is round and small: only one number is missing, not a stretch of the axis.
import * as THREE from 'three';
import {makeKit, C as COL} from '../../js/kit.js';
import {TEX} from '../../js/real.js';
import {mergeGeometries} from '../../vendor/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from '../../vendor/RoundedBoxGeometry.js';
const U = 2, V = 0.34, HOLE = 0.42, DEEP = 7.4, PLUS = 0x2f7fe0, MINUS = 0x7a4fc4, n0 = (n) => `${n}`.replace('-', '−');
export const sky = {el: 46, az: 40, cover: 0.24, haze: 3};
// ---- Building blocks of this scene.
// ---- Building blocks of this scene's realistic things.
// bake: all still parts of a group that share a material become one mesh (few draw calls). stand: many trees as one instanced mesh.
const bake = (g) => { const T = THREE, by = new Map(); g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(); g.traverse((m) => { if (!m.isMesh || m.isInstancedMesh || Array.isArray(m.material)) return; const a = m.material, k = [a.userData.kind ?? a.type, a.color?.getHex(), a.side, a.vertexColors, a.transparent, a.opacity, a.roughness, a.map?.uuid, a.userData.u?.uG.value, a.userData.u?.uRel.value, m.castShadow].join(); if (!by.has(k)) by.set(k, []); by.get(k).push(m); });
	for (const L of by.values()) { const geo = mergeGeometries(L.map((m) => { const q = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()); for (const n of Object.keys(q.attributes)) if (!['position', 'normal', ...(L[0].material.vertexColors ? ['color'] : []), ...(L[0].material.map ? ['uv'] : [])].includes(n)) q.deleteAttribute(n); q.morphAttributes = {}; return q.applyMatrix4(inv.clone().multiply(m.matrixWorld)); })), o = new T.Mesh(geo, L[0].material); o.castShadow = L[0].castShadow; o.receiveShadow = L[0].receiveShadow; for (const m of L) m.parent.remove(m); g.add(o); } return g; };
// Scenery that stays the same is built once; K.start() takes it away and this puts it back.
const once = (K, build) => { let g = null; return () => { if (g) return K.add(g); const n = K.kept.length; g = new THREE.Group(); build(); for (const o of K.kept.splice(n)) g.add(o); g.traverse((m) => { if (m.geometry) m.geometry.userData.keep = true; }); return K.add(g); }; };
export async function setup(S) {
	const K = makeKit(S), W = {K, tok: 0}, M = K.model, N = M.noise2, o3 = new THREE.Object3D(), fit = K.fit; K.fit = (...a) => { fit(...a); TEX.uS.value = 0.6; S.post.near = S.camera.position.distanceTo(S.target) + 10; S.post.far = 190; };
	W.live = () => { const t = W.tok; return () => W.tok === t; };
	const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), soft = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
	// Sandstone: hard layers stand out as ledges, soft ones are washed in; the colour belongs to the layer. y = height, n = a slow noise along the wall.
	const BED = [[3.1, 0.1, 0xb08052], [2.2, 0.5, 0xa87450], [1.2, 0, 0xb58a5a], [0.2, 0.35, 0xb5835b], [-0.9, 0.1, 0xb98d5c], [-2.3, 0.6, 0xa46c49], [-3.4, 0.25, 0xb07c4c], [-4.1, 0.75, 0xbb9262], [-5.9, 0.45, 0xa97350], [-7, 0.95, 0xab774a], [-9.2, 0.7, 0x9d6645], [-10.4, 1.3, 0xa87448], [-12.5, 1.1, 0xa5714e]], tone = new THREE.Color(), tone2 = new THREE.Color();
	const layer = (y) => { let i = 0; while (i < BED.length - 1 && y < BED[i + 1][0]) i++; const a = BED[i], b = BED[Math.min(i + 1, BED.length - 1)]; return [a, b, soft(0.25, 0, y - b[0])]; };
	// A rock wall along a path of points [x, z]; out(i) = the direction out of the rock. Its top is closed towards `hub` (null = straight back).
	const rock = (path, out, top, {hub, low = -17, lean = 1, rows = 46, seed = 1, tint = 0xffffff, rough = 1, flat = 0.25} = {}) => { const P = [], C = [], I = [], k = path.length, T = new THREE.Color(tint), put = (x, y, z, c, m = 1) => { P.push(x, y, z); C.push(c.r * m * T.r, c.g * m * T.g, c.b * m * T.b); }, inner = hub ? [0.98, 0.9, 0.7, 0.4, 0.16, 0.05, 0.015] : [], R = inner.length + rows + 1;
		path.forEach(([x, z], i) => { const [nx, nz] = out(i), w = i * 0.31 + seed * 17, H = top + flat * (N(w * 0.5, 3) - 0.5); for (const q of inner) { const X = x + ((hub[0] ?? x) - x) * q, Z = z + (hub[1] - z) * q; tone.set(0xb5854f); put(X, H + flat * (N(X * 0.5, Z * 0.5) - 0.5) * Math.min(1, q * 9), Z, tone, 0.86 + 0.24 * N(X * 1.3, Z * 1.3 + seed)); }
			for (let j = 0; j <= rows; j++) { const t = j / rows, y = H + (low - H) * t ** 1.08, yw = y + 0.5 * (N(w * 0.28, 9) - 0.5) + (top > 2 ? 3 : 0), [a, b, f] = layer(yw), ledge = a[1] + (b[1] - a[1]) * f, edge = soft(0, 0.05, t), crack = Math.max(0, 0.5 - Math.abs(N(w * 1.6, yw * 0.16 + seed) - 0.5) * 7), d = lean * ledge + edge * rough * (0.75 * (N(w * 0.55, yw * 0.2) - 0.5) + 0.34 * (N(w * 2.3, yw * 1.5) - 0.5) - 0.55 * crack) + 5 * soft(-11.5, -17, y) ** 1.5 * lean - 0.18 * (1 - edge); tone.set(a[2]).lerp(tone2.set(b[2]), f); put(x + nx * d, y, z + nz * d, tone, (1.02 + 0.3 * N(w * 1.1, yw * 2.4)) * (1 - 0.45 * crack)); } });
		for (let i = 0; i < k - 1; i++) for (let j = 0; j < R - 1; j++) { const o = i * R + j; I.push(o, o + R, o + 1, o + 1, o + R, o + R + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return K.mesh(g, K.mat(0xffffff, {kind: 'stone', vertexColors: true, side: THREE.DoubleSide, relief: 0.7}), [0, 0, 0]); };
	const scatter = (g, m, list, cast = true) => { const I = K.add(new THREE.InstancedMesh(g, m, list.length)), R = M.rng(3), c = new THREE.Color(); list.forEach(([x, y, z, s], i) => { o3.position.set(x, y, z); o3.rotation.set(R() * 6, R() * 6, R() * 6); o3.scale.set(s, s * (0.55 + 0.4 * R()), s * (0.7 + 0.5 * R())); o3.updateMatrix(); I.setMatrixAt(i, o3.matrix); I.setColorAt(i, c.setScalar(0.75 + 0.4 * R())); }); o3.rotation.set(0, 0, 0); o3.scale.set(1, 1, 1); I.castShadow = cast; I.receiveShadow = true; I.frustumCulled = false; return I; };
	// The canyon for a bridge of this length: two promontories carry the ends of the deck, a far wall, table mountains, a river on the floor.
	const canyon = (half) => { const e = half - 0.3, R = M.rng(Math.round(half * 10)), stones = [];
		for (const s of [-1, 1]) { const L = []; for (let z = -33; z < 5; z += 0.34) L.push([e + 1.1 * soft(2.4, 7, Math.abs(z)) * (0.5 + N(z * 0.21, s + 5)) + 3 * soft(-8, -30, z), z, 1, 0]); for (let a = 0; a < 1.571; a += 0.1) { const b = L.at(-1); L.push([e + 3.1 - 2 * Math.cos(a) + (b ? 0 : 0), 5 + 2.2 * Math.sin(a), Math.cos(a), Math.sin(a)]); } for (let x = e + 3.4; x < e + 46; x += 0.4) L.push([x, 7.2 + 1.3 * (N(x * 0.18, 2) - 0.5), 0, 1]); for (let i = 1; i < L.length - 1; i++) if (L[i][1] > 2.4 && L[i][1] < 7) L[i][0] = Math.max(L[i][0], e); const F = L.map(([x, z]) => [s * x, z]);
			rock(F, (i) => [s * L[i][2], L[i][3]].map((v, j) => j ? v : -v), -0.28, {hub: [s * (e + 46), -14], seed: 2 + s});
			for (let i = 0; i < 46; i++) { const x = e + 1.6 + 22 * R() ** 1.5, z = -14 + 19 * R(); if (Math.abs(z) > 1.7 || x > e + 4) stones.push([s * x, -0.25, z, 0.08 + 0.5 * R() ** 4]); } for (const [x, z, r] of [[3.1, -5.6, 1], [5, -8, 1.5], [6.4, -3.4, 0.7]]) { const b = K.add(M.rock(r, r * 9, 0xa06e44)); b.position.set(s * (e + x), -0.2, z); }
			const t = K.add(M.grass({n: 1400, r: 11, hgt: 0.5, color: 0xa08a4c, keep: (x, z) => N(x * 0.6 + s * 3, z * 0.6) > 0.6 && Math.abs(z) > 2.2})); t.position.set(s * (e + 12.5), -0.3, -4); }
		const back = []; for (let x = -95; x <= 95; x += 0.7) back.push([x, -36 + 3.5 * (N(x * 0.06, 4) - 0.5) + 1.2 * (N(x * 0.3, 7) - 0.5)]); rock(back, () => [0, 1], 1.3, {hub: [null, -93], seed: 5, rows: 50, tint: 0xf4ece4, flat: 0.5}).castShadow = false;
		for (const [x, z, a, b, h] of [[-34, -74, 13, 8, 8.4], [-7, -86, 8, 6, 5.6], [21, -78, 9, 7, 7], [47, -70, 14, 8, 9.6]]) { const L = []; for (let i = 0; i <= 130; i++) { const t = -i / 130 * Math.PI * 2, r = 1 + 0.34 * (N(Math.cos(t) * 1.6 + x, Math.sin(t) * 1.6) - 0.5); L.push([x + a * r * Math.cos(t), z + b * r * Math.sin(t), Math.cos(t), Math.sin(t)]); } L[130] = [...L[0]]; rock(L, (i) => [L[i][2], L[i][3]], h, {hub: [x, z], low: 0.4, lean: 0.9, seed: x, rows: 30, tint: 0xf0e6de, flat: 0.5}).castShadow = false; }
		// The floor of the canyon: sand banks beside the river.
		const g = new THREE.PlaneGeometry(190, 92, 170, 84).rotateX(-Math.PI / 2).translate(0, 0, 4), A = g.attributes.position, bend = (z) => 2.4 * Math.sin(z * 0.11 + 0.6); for (let i = 0; i < A.count; i++) { const x = A.getX(i), z = A.getZ(i), d = Math.abs(x - bend(z)) / (half * 0.42); A.setY(i, -18 + 1.5 * soft(0.75, 1.25, d + 0.4 * (N(x * 0.3, z * 0.3) - 0.5)) + 0.5 * (N(x * 0.5, z * 0.5) - 0.5)); } g.computeVertexNormals(); K.mesh(g, K.mat(0xab8050, {kind: 'sand'}), [0, 0, 0]);
		const w = K.mesh(new THREE.PlaneGeometry(half * 1.5 + 8, 92).rotateX(-Math.PI / 2), K.mat(0x35504a, {kind: 'plastic', roughness: 0.3, relief: 1.6}), [0, -17.35, 4]); w.castShadow = false;
		for (let i = 0; i < 260; i++) { const z = -34 + 46 * R(), s = R() < 0.5 ? -1 : 1, x = bend(z) + s * half * (0.44 + 0.5 * R()); stones.push([x, -16.5, z, 0.12 + 0.9 * R() ** 3]); } scatter(new THREE.IcosahedronGeometry(1, 1), K.mat(0x96683f, {kind: 'stone'}), stones); };
	const land = new Map(); W.room = () => { K.start(); W.tok++; W.shown = W.solved = false; if (!land.has(W.half)) { const h = W.half; land.set(h, once(K, () => canyon(h))); } land.get(W.half)(); };
	W.X = (x) => (x - W.mid) * U;
	// The deck: planks laid across two long beams, and a real round hole at `hole`, sawn through the planks it meets.
	W.bridge = ([a, b], hole = null) => { W.range = [a, b]; W.mid = (a + b) / 2; W.half = (b - a) / 2 * U + 1.1; W.room(); const g = W.deck = K.group(), L = W.half * 2; W.floor(hole);
		const log = K.mat(0x6e4c31, {kind: 'wood'}), rope = K.mat(0xb39a6c, {kind: 'rope'}); for (const z of [-0.95, 0.95]) K.box([L + 1.6, 0.26, 0.24], log, [0, -0.31, z], {parent: g}); for (const x of [-W.half + 0.1, W.half - 0.1]) for (const z of [-1.42, 1.42]) { K.mesh(new THREE.LatheGeometry([[0.001, -0.5], [0.16, -0.5], [0.15, 0.3], [0.135, 1.16], [0.11, 1.24], [0.001, 1.26]].map((p) => new THREE.Vector2(...p)), 18), log, [x, 0, z], {parent: g}); for (let i = 0; i < 5; i++) K.mesh(new THREE.TorusGeometry(0.158, 0.026, 8, 22), rope, [x, 0.02 + i * 0.05, z], {parent: g}).rotation.x = Math.PI / 2; } bake(g);
		W.nums = {}; for (let x = a; x <= b; x++) { K.cyl(0.07, 0.03, COL.ink, [W.X(x), 0.015, 0.85], {parent: g}); W.nums[x] = K.label(K.ltr(n0(x)), [W.X(x), -0.62, 1.3], 'plain'); } return g; };
	const WOOD = [0xa9794a, 0x9a6c40, 0xb58655, 0xa07347].map((c) => () => K.mat(c, {kind: 'wood', relief: 0.8})), nail = new THREE.CylinderGeometry(0.02, 0.02, 0.01, 8); nail.userData.keep = true;
	W.floor = (hole) => { if (W.top) K.drop(W.top); W.hole = hole; const L = W.half, h = hole == null ? 1e9 : W.X(hole), top = W.top = K.group(), mats = WOOD.map((f) => f()), pins = [], arc = (x) => Math.sqrt(Math.max(0, HOLE ** 2 - (x - h) ** 2));
		for (let i = -Math.ceil(L * 2); i <= L * 2 + 1; i++) { const a = Math.max(-L, i * 0.5 - 0.235), b = Math.min(L, i * 0.5 + 0.235), m = mats[(i * i + 40 + i) % 7 % 4], e = 0.05 * Math.sin(i * 12.9); if (b - a < 0.1) continue; for (const z of [-0.95, 0.95]) for (const d of [-0.12, 0.12]) pins.push([(a + b) / 2 + d, z + e]); if (b < h - HOLE || a > h + HOLE) { K.mesh(new RoundedBoxGeometry(b - a, 0.18, 2.5, 1, 0.02), m, [(a + b) / 2, -0.09, e], {parent: top}); continue; }
			for (const s of [-1, 1]) { const P = [[a, s * 1.25], [b, s * 1.25]]; for (let k = 16; k >= 0; k--) { const x = a + (b - a) * k / 16; P.push([x, s * arc(x)]); } const q = K.mesh(new THREE.ExtrudeGeometry(new THREE.Shape(P.map(([x, z]) => new THREE.Vector2(x, -z))), {depth: 0.18, bevelEnabled: false}), m, [0, -0.18, 0], {parent: top}); q.geometry.rotateX(-Math.PI / 2); } }
		// One shape casts the shadow of all planks.
		const C = top.children.map((m) => { m.castShadow = false; const q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); return q.deleteAttribute('uv').deleteAttribute('normal').translate(...m.position.toArray()); }), sh = K.mesh(mergeGeometries(C), new THREE.MeshBasicMaterial({colorWrite: false, depthWrite: false}), [0, 0, 0], {parent: top}); sh.castShadow = true; sh.receiveShadow = false;
		const I = new THREE.InstancedMesh(nail, K.mat(0x4a4440, {kind: 'steel'}), pins.length); pins.forEach(([x, z], i) => { o3.position.set(x, 0.002, z); o3.updateMatrix(); I.setMatrixAt(i, o3.matrix); }); I.raycast = () => {}; I.frustumCulled = false; top.add(I);
		if (hole != null) { const r = K.mesh(new THREE.TorusGeometry(HOLE, 0.05, 10, 40), COL.red, [W.X(hole), 0.02, 0]); r.rotation.x = Math.PI / 2; W.ring = r; W.nums?.[hole]?.el.classList.add('bad'); } };
	// Numbers left of c go above the deck, so that the columns below it stay free.
	W.flip = (c) => { for (const x in W.nums) if (+x < c) W.nums[x].pos.set(W.X(+x), 0.5, 0); };
	// The value k/(x − c) as a column that starts at the deck.
	W.col = (x, [k, c], {tag = true, r = 0.13} = {}) => { const v = k / (x - c), m = K.cyl(r, 1, v > 0 ? PLUS : MINUS, [W.X(x), 0, 0]); m.v = v; m.x0 = x; if (v < 0) W.flip(c); m.grow = (t) => { const h = Math.max(0.001, Math.abs(v) * V * t); m.scale.y = h; m.position.y = Math.sign(v) * h / 2; }; m.grow(1); if (tag) m.tag = K.label(K.ltr(n0(+v.toFixed(2))), [W.X(x), v * V + Math.sign(v) * 0.42, 0]); return m; };
	W.rise = async (x, f, o) => { const m = W.col(x, f, o), t = m.tag, ok = W.live(); m.grow(0); t?.hide(); await S.anim(0.5, (k) => m.grow(k)); if (!ok()) return m; t?.hide(false); S.sfx('tok'); return m; };
	W.curve = ([k, c], top = DEEP) => { const near = Math.abs(k) * V / top, side = (s) => { const far = s > 0 ? W.range[1] + 0.3 : W.range[0] - 0.3, a = c + s * near, P = []; for (let i = 0; i <= 60; i++) { const d = near * (Math.abs(far - c) / near) ** (i / 60), x = c + s * d; P.push([W.X(x), k / (x - c) * V, 0]); } return a && K.line(P, COL.ink, 0.045); }; return [side(1), side(-1)]; };
	W.wall = (c) => { W.pane = K.box([0.09, DEEP * 2, 1.6], K.glass(COL.red, 0.8), [W.X(c), 0, 0], {shadow: false}); return W.pane; };
	W.ballAt = (x, c = COL.orange, y = 1.6) => { const b = K.ball(0.36, c, [W.X(x), y, 0]); b.x0 = x; b.tag = K.label(K.ltr(`x = ${n0(x)}`), [0, 1.25, 0]); b.tag.anchor = b; b.tag.pos.set(0, 1.25, 0); return b; };
	// From the front, a little from above, so that the deck and its hole are seen; heights are compared along one straight line.
	W.graph = (lo = DEEP, up = DEEP) => K.front([[-W.half - 0.2, -lo - 0.6, 0], [W.half + 0.2, up + 0.6, 0]], {dir: [0, 0.13, 1]});
	W.walk = (o = {}) => K.fit([[-W.half, -3.2, -1], [W.half, 3, 1.3]], {dir: [0.12, 0.62, 1], ...o});
	return W;
}
const F = [4, 2];
export function cover(S, W) { W.bridge([-2, 6], 2); W.curve(F, 5.4); for (const x of [-2, 0, 1, 3, 4, 6]) W.col(x, F, {tag: false}); W.K.fit([[-W.half + 1, -4.4, -1], [W.half - 1, 5.2, 1]], {dir: [0.5, 0.42, 1]}); }
async function grow(S, W) {
	const {K} = W; W.bridge([-2, 6]); W.flip(2); W.graph(); const t = K.label(K.ltr(K.fr(4, 'x − 2')), [-W.half + 2.4, 5.6, 0], 'big'); W.cols = []; await S.wait(2.2);
	for (const x of [6, 4, 3, 2.5, 2.25]) { W.cols.push(await W.rise(x, F)); await S.wait(0.55); }
	for (const x of [-2, 0, 1, 1.5, 1.75]) { W.cols.push(await W.rise(x, F)); await S.wait(0.4); }
	W.curve(F); await S.wait(1.6); W.floor(2); const p = W.wall(2); S.sfx('bad'); await S.anim(0.7, (k) => { p.scale.y = Math.max(0.01, k); }); K.label('אין תוצאה', [W.X(2) + 2.1, -5, 0], 'bad'); t.el.classList.add('y');
}
// The candidates come down. One falls through the hole, the other stays.
async function drop(S, W, bad, good) {
	const ok = W.live(), B = W.balls, b = B.find((x) => x.x0 === bad), g = B.find((x) => x.x0 === good), y0 = b.position.y; await S.anim(0.7, (t) => { b.position.y = y0 + (0.36 - y0) * t; g.position.y = y0 + (0.36 - y0) * t; }); if (!ok()) return; S.sfx('tok'); g.material.color.set(COL.green); g.tag.el.classList.add('g');
	b.tag.el.classList.add('bad'); await S.anim(1.1, (t) => { b.position.y = 0.36 - 2.6 * t; }, {easing: (t) => t * t}); if (!ok()) return; b.material.color.set(COL.red); b.tag.pos.y = -0.5; b.tag.set('נפסל');
}
async function pair(S, W) {
	const {K} = W; W.bridge([-4, 5]); W.walk({pad: 0.92}); const say = K.label(K.ltr(`${K.fr('x²', 'x − 2')} = ${K.fr(4, 'x − 2')}`), [0, 3.1, -1], 'big'); await S.wait(3.4); W.floor(2); S.sfx('tok'); await S.wait(0.3); say.set(K.ltr('x ≠ 2')); await S.wait(3); say.set(K.ltr('x² = 4')); await S.wait(1.6);
	W.balls = [2, -2].map((x) => W.ballAt(x)); S.sfx('tok'); await S.wait(4); await drop(S, W, 2, -2); say.set(K.ltr('x = −2')); say.el.classList.add('y');
}
export const teach = [grow, pair];
export function notes(S, W) { W.bridge([-4, 4], 2); W.walk(); const b = W.ballAt(-2, COL.green, 0.36); b.tag.el.classList.add('g'); }
const setTwo = (S, W, it, open) => { W.bridge(it.range, open ? it.bad : null); W.walk(); };
export function example(S, W) { W.bridge([-4, 6], 4); W.walk(); }
export function view(S, W, ui, it, key) { if (it.see === 'grow') { W.bridge(it.range); W.graph(5, 5); return true; } setTwo(S, W, it, key === 'example'); return true; }
// Hint or mistake: values near the forbidden number grow. The hole itself opens only after the answer.
async function near(S, W, it) { if (W.shown) return; W.shown = true; const ok = W.live(), c = it.f[1], [k] = it.f; if (it.see === 'grow') for (const x of [3, 0, -1, -2, -2.5, -4, -5, -6]) { if (!ok()) return; await W.rise(x, [k, -c]); }
	else W.balls = [it.bad, it.good].map((x) => W.ballAt(x)); }
export async function hint(S, W, ui, it, key) { if (it.flat || (it.see === 'two' && key !== 'example')) return; await near(S, W, it); }
export async function wrong(S, W, ui, it) { if (it.flat) return; await near(S, W, it); }
export async function after(S, W, ui, it) { if (it.flat || W.solved) return; W.solved = true; const ok = W.live(); await near(S, W, it); if (!ok()) return; if (W.hole !== it.bad) W.floor(it.bad);
	if (it.see === 'grow') { W.wall(it.bad); W.curve([it.f[0], -it.f[1]], 5); } else await drop(S, W, it.bad, it.good); }
export function end(S, W) { cover(S, W); }
export function probe(S, W) {
	const r = [], {K} = W, at = (o) => { o.updateWorldMatrix(true, true); return new S.THREE.Box3().setFromObject(o); }, tip = (m) => { const b = at(m); return +((m.v > 0 ? b.max.y : b.min.y) / V).toFixed(4); }, pos = (m) => +(at(m).getCenter(new S.THREE.Vector3()).x / U + W.mid).toFixed(4);
	W.bridge([-2, 6], 2); for (const [x, v] of [[6, 1], [4, 2], [3, 4], [2.5, 8], [2.25, 16], [1.75, -16], [1, -4], [0, -2], [-2, -1]]) { const m = W.col(x, F); r.push([`4/(x−2) at ${x}`, tip(m), v, 1e-3], [`place of ${x}`, pos(m), x, 1e-3]); }
	r.push(['hole at 2', pos(W.ring), 2, 1e-3], ['wall at 2', pos(W.wall(2)), 2, 1e-3]); const inHole = (x) => { const q = new S.THREE.Raycaster(new S.THREE.Vector3(W.X(x), 3, 0), new S.THREE.Vector3(0, -1, 0)); W.top.updateWorldMatrix(true, true); return q.intersectObject(W.top).length === 0; }; r.push(['open at 2', inHole(2), true], ['closed at 1.75', inHole(1.75), false], ['closed at 2.25', inHole(2.25), false], ['closed at −2', inHole(-2), false]);
	const c = W.curve(F)[0], low = at(c); r.push(['curve ends at the top of the frame', +low.max.y.toFixed(2), DEEP, 0.08]); W.bridge([-7, 3]); for (const [x, v] of [[0, 2], [-1, 3], [-2, 6], [-2.5, 12], [-4, -6], [-6, -2]]) r.push([`6/(x+3) at ${x}`, tip(W.col(x, [6, -3])), v, 1e-3]); return r;
}
