// h7-cut-shapes: painted set walls standing on a theatre stage. 1 unit = 1 m, the walls stand in the plane z = 0, corners at their real coordinates.
// Blue = a rectangle, orange = a triangle, dashed = what was completed. Seen straight from the front, so areas are true to the eye.
import {makeKit, C as COL} from '../../js/kit.js';
import {RoundedBoxGeometry} from '../../vendor/RoundedBoxGeometry.js';
import {mergeGeometries} from '../../vendor/BufferGeometryUtils.js';
// Inside the theatre the key light stands for the front lamps: high, almost in the middle.
export const sky = {el: 46, az: 14, cover: 0.3, indoor: true};
const BLUE = 0x3d7cb8, TRI = 0xdb7a22, COPY = 0xe3b173, GREY = 0x9a9b9c, T = 0.16;
export async function setup(S) {
	const K = makeKit(S), {THREE} = S, W = {K, S}; S.camera.near = 1; const soft = (w, h, d, r = 0.02, n = 2) => new RoundedBoxGeometry(w, h, d, n, r), V2 = (a) => a.map((p) => new THREE.Vector2(...p)), V3 = (a) => a.map((p) => new THREE.Vector3(...p));
	W.room = () => {
		K.start(); S.camera.near = 1; W.tok = (W.tok ?? 0) + 1; W.H = W.D = null;
		// Stage floor: long boards with a rounded front edge, and the panelled front of the stage below it.
		const fl = []; for (let i = 0; i < 24; i++) for (let k = -3; k <= 3; k++) { const g = soft(9.97, 0.1, 0.585, 0.012, 1); g.translate(k * 10 + (i * 3.7) % 10 - 5, -0.06, -5.9 + i * 0.6); fl.push(g); } K.mesh(mergeGeometries(fl), K.mat(0x8a5a34, {kind: 'wood'})); K.mesh(new THREE.PlaneGeometry(70, 16), K.mat(0x1d130c), [0, -0.1, 1], {shadow: false}).rotation.x = -Math.PI / 2;
		K.mesh(soft(70, 0.34, 0.4, 0.14, 4), K.mat(0x6e4425, {kind: 'wood'}), [0, -0.18, 8.35]); K.mesh(new THREE.PlaneGeometry(70, 50), K.mat(0x241a17, {kind: 'paint'}), [0, -25.2, 8.3], {shadow: false}); for (let i = -9; i <= 9; i++) K.mesh(soft(0.16, 50, 0.1, 0.03), K.mat(0x2f211b, {kind: 'paint'}), [i * 2.4, -25.3, 8.34], {shadow: false}); K.mesh(soft(70, 0.16, 0.14, 0.04), K.mat(0x3a2920, {kind: 'paint'}), [0, -0.62, 8.38]);
		// Backcloth: one piece of plain painted canvas that hangs in very soft folds, lighter near the floor.
		const bc = new THREE.PlaneGeometry(60, 40, 240, 20), P = bc.attributes.position, C3 = new Float32Array(P.count * 3), ca = new THREE.Color(0x8f9ca6), cb = new THREE.Color(0xc9c2b2), cc = new THREE.Color(); for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i) + 20; P.setXYZ(i, x, y, 0.05 * Math.sin(x * 1.1) + 0.035 * Math.sin(x * 2.7 + 1)); cc.copy(cb).lerp(ca, Math.min(1, y / 11)); cc.toArray(C3, i * 3); } bc.setAttribute('color', new THREE.BufferAttribute(C3, 3)); bc.computeVertexNormals(); K.mesh(bc, K.mat(0xffffff, {kind: 'plaster', vertexColors: true, relief: 0.35}), [0, 0, -5.7]);
		// Velvet curtains, gathered at the top and wider at the hem, which just rests on the floor.
		const velvet = K.mat(0x6f1522, {kind: 'fabric', grain: 3, relief: 0.25, side: THREE.DoubleSide, roughness: 1}); for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(1, 1, 300, 24), Q = g.attributes.position; for (let i = 0; i < Q.count; i++) { const u = Q.getX(i) + 0.5, v = Q.getY(i) + 0.5, a = u * 52 + 0.5 * Math.sin(u * 23) + (1 - v) * 0.5 * Math.sin(u * 9), d = 0.17 + 0.16 * (1 - v); Q.setXYZ(i, s * (8.75 + u * 12 - 0.12 * (1 - v) * Math.sin(u * 7)), 0.02 + v * 26, -2.9 + d * Math.sin(a) + 0.05 * Math.sin(a * 2 + 1)); } g.computeVertexNormals(); K.mesh(g, velvet); }
		// Lighting bar: a steel tube with theatre lamps, each in its yoke.
		const black = K.mat(0x1c1e22, {kind: 'paint', relief: 0.5}), bar = K.mesh(new THREE.CylinderGeometry(0.06, 0.06, 60, 20), K.mat(0x85888c, {kind: 'steel'}), [0, 12.55, -3.4], {shadow: false}); bar.rotation.z = Math.PI / 2; const can = new THREE.LatheGeometry(V2([[0.001, 0.5], [0.15, 0.48], [0.2, 0.4], [0.21, 0.1], [0.24, 0.02], [0.25, -0.34], [0.275, -0.36], [0.275, -0.42], [0.235, -0.42], [0.22, -0.3]]), 32), yoke = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(V3([[-0.29, 0, 0], [-0.3, 0.3, 0], [-0.2, 0.56, 0], [0, 0.6, 0], [0.2, 0.56, 0], [0.3, 0.3, 0], [0.29, 0, 0]])), 40, 0.022, 8), door = new THREE.PlaneGeometry(0.44, 0.3).translate(0, -0.15, 0);
		for (let i = -3; i <= 3; i++) { const g = K.group([i * 2.5, 11.9, -3.4]), h = new THREE.Group(); g.add(h); h.rotation.set(-0.5, 0, -i * 0.09); K.mesh(can, black, [0, 0, 0], {parent: h, shadow: false}); K.mesh(new THREE.CircleGeometry(0.22, 32).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({color: 0xfff0cf, emissive: 0xffdf9a, emissiveIntensity: 1.6}), [0, -0.33, 0], {parent: h, shadow: false}); for (let k = 0; k < 4; k++) { const d = new THREE.Group(); d.rotation.y = k * Math.PI / 2; h.add(d); const f = K.mesh(door, K.mat(0x1c1e22, {side: THREE.DoubleSide}), [0, -0.42, 0.27], {parent: d, shadow: false}); f.rotation.x = -0.5; } K.mesh(yoke, black, [0, 0, 0], {parent: g, shadow: false}); K.mesh(soft(0.14, 0.2, 0.14), black, [0, 0.64, 0], {parent: g, shadow: false}); }
		// The painters left their ladder and tins at the back.
		const L = K.group([-4.5, 0, -3.3]), lw = K.mat(0xb98a52, {kind: 'wood'}); L.rotation.y = 0.5; for (const d of [-1, 1]) { const f = new THREE.Group(); f.position.y = 3; f.rotation.x = d * 0.24; L.add(f); for (const x of [-1, 1]) { const o = K.mesh(soft(0.08, 3.1, 0.1), lw, [x * 0.3, -1.54, 0], {parent: f}); o.rotation.z = x * 0.045; } for (let i = 0; i < (d > 0 ? 8 : 2); i++) K.mesh(soft(0.56 + i * (d > 0 ? 0.03 : 0.1), 0.035, d > 0 ? 0.12 : 0.05), lw, [0, -0.36 - i * (d > 0 ? 0.34 : 1.3), 0], {parent: f}); } K.mesh(soft(0.66, 0.06, 0.26), lw, [0, 3, 0], {parent: L});
		[[-3.5, -2.5, BLUE], [-3.15, -2.9, TRI]].forEach(([x, z, c]) => { const t = K.group([x, 0, z]); K.mesh(new THREE.LatheGeometry(V2([[0.001, 0], [0.15, 0], [0.16, 0.012], [0.155, 0.03], [0.155, 0.31], [0.165, 0.33], [0.155, 0.345], [0.145, 0.33], [0.145, 0.27], [0.001, 0.27]]), 40), K.mat(0xb4b8bb, {kind: 'steel'}), [0, 0, 0], {parent: t}); K.mesh(new THREE.CircleGeometry(0.143, 32).rotateX(-Math.PI / 2), K.mat(c, {roughness: 0.3, kind: 'plastic'}), [0, 0.272, 0], {parent: t}); K.mesh(new THREE.CylinderGeometry(0.157, 0.157, 0.19, 40, 1, true), K.mat(c, {kind: 'paper'}), [0, 0.165, 0], {parent: t}); });
	};
	// A later step cancels an older one that is still waiting.
	W.seq = () => { const my = W.tok, on = () => my === W.tok, hold = () => (on() ? undefined : new Promise(() => {})); return {wait: (s) => S.wait(s).then(hold), anim: (s, f) => S.anim(s, (t) => { if (on()) f(t); }).then(hold)}; };
	// A wall part from real corners around a pivot (so that it can turn). seams = lines every metre.
	W.piece = (pts, color, {at = [0, 0], z = 0, seams = false, line = COL.ink} = {}) => {
		const g = K.group([at[0], at[1], z]), P = pts.map(([x, y]) => [x - at[0], y - at[1]]), m = K.poly(P, [K.mat(color, {kind: 'plaster', relief: 0.5}), K.mat(0xb58f60, {kind: 'wood'})], {depth: T}); g.add(m); g.face = m; g.pts = pts;
		if (seams) { const [x0, x1, y0, y1] = [Math.min(...P.map((p) => p[0])), Math.max(...P.map((p) => p[0])), Math.min(...P.map((p) => p[1])), Math.max(...P.map((p) => p[1]))]; for (let x = x0 + 1; x < x1 - 0.01; x++) g.add(K.line([[x, y0, T + 0.01], [x, y1, T + 0.01]], 0x86b4dc, 0.014)); for (let y = y0 + 1; y < y1 - 0.01; y++) g.add(K.line([[x0, y, T + 0.01], [x1, y, T + 0.01]], 0x86b4dc, 0.014)); }
		g.add(K.line([...P, P[0]].map(([x, y]) => [x, y, T + 0.02]), line, 0.045)); return g; };
	W.rect = (x, y, w, h, color = BLUE, o = {}) => W.piece([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], color, {seams: true, ...o});
	W.frame = (x, y, w, h, color = COL.ink) => { const z = T + 0.06, c = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], g = []; c.forEach((p, i) => { const q = c[(i + 1) % 4], n = Math.max(3, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) * 2)); g.push(K.dash([...p, z], [...q, z], color, 0.045, n)); }); return g; };
	const m = (n) => `${n} מ׳`; W.m = m;
	// The measure under a wall lies in front of the floor boards, so it is always drawn.
	W.below = (x0, x1, t, y = -0.5) => { const g = K.dim([x0, y, T], [x1, y, T], m(t), {off: [0, -0.62, 0], color: COL.white}); g.traverse((o) => { if (o.material) { o.material.depthTest = false; o.renderOrder = 9; } }); return g; };
	W.side = (x, y0, y1, t, d = -1) => K.dim([x + d * 0.5, y0, T], [x + d * 0.5, y1, T], m(t), {side: [1, 0, 0], off: [d * 0.8, 0, 0]});
	W.cam = (x0, x1, y1, o = {}) => K.front([[x0 - 1.9, -1.5, 0], [x1 + (o.r ?? 0.7), y1, T]], {dir: [0, 0.05, 1], ...o});
	W.eq = (t, p, cls = 'big') => K.label(K.ltr(t), [p[0], p[1], T + 0.3], cls);
	// The house wall: a rectangle w × h and a gable of height t. lift() takes the gable off.
	W.house = ([w, h, t], {text = true} = {}) => {
		const H = W.H = {w, h, t}; H.rect = W.rect(0, 0, w, h); H.tri = W.piece([[0, h], [w, h], [w / 2, h + t]], TRI, {at: [0, h]}); H.up = 0; H.lab = [];
		// The gable hangs from the fly loft on two thin wires.
		for (const x of [w * 0.3, w * 0.7]) K.mesh(new THREE.CylinderGeometry(0.012, 0.012, 24, 8), K.mat(0x6d7074, {kind: 'steel'}), [x, t * 0.6 + 12, T / 2], {parent: H.tri, shadow: false});
		H.hl = K.dash([w / 2, 0, T + 0.05], [w / 2, t, T + 0.05], COL.ink, 0.04, 8); H.tri.add(H.hl); H.tri.add(K.right([w / 2, 0, T + 0.05], [1, 0, 0], [0, 1, 0], 0.35)); H.lift = (y) => { H.up = y; H.tri.position.y = h + y; if (H.ht) H.ht.pos.y = h + y + t * 0.3; };
		if (text) { W.below(0, w, w); W.side(0, 0, h, h); H.ht = K.label(m(t), [w / 2 + 0.95, h + t * 0.3, T + 0.3]); } return H; };
	W.houseCam = ([w, h, t]) => W.cam(0, w, h + t + 1.5);
	return W;
}
const LIFT = 1.1;
export function cover(S, W) { W.room(); const H = W.house([6, 5, 4], {text: false}); H.lift(LIFT); W.K.fit([[-1, 0, 0], [7, 10.4, 0.2]], {dir: [0.5, 0.12, 1]}); }
// Every part of the triangle gets a copy; the copy makes half a turn about the middle of the slanted side and fills the empty corner.
async function half(S, W) {
	W.room(); const {K} = W, q = W.seq(), w = 6, h = 4, p = 2; W.cam(0, w, h + 1.6); W.below(0, w, w); W.side(0, 0, h, h);
	W.frame(0, 0, w, h); const L = [[0, 0], [p, 0], [p, h]], R = [[p, 0], [w, 0], [p, h]], whole = W.piece([[0, 0], [w, 0], [p, h]], TRI), a = W.piece(L, TRI), b = W.piece(R, TRI); a.visible = b.visible = false; W.parts = [a, b]; await q.wait(3.2);
	const hl = K.dash([p, 0, T + 0.08], [p, h, T + 0.08], COL.ink, 0.05, 8); K.right([p, 0, T + 0.08], [1, 0, 0], [0, 1, 0], 0.35); S.sfx('tok'); await q.wait(3); K.drop(hl); K.drop(whole); a.visible = b.visible = true; await q.anim(0.7, (t) => { a.position.x = -0.35 * t; }); await q.anim(0.5, (t) => { a.position.x = -0.35 * (1 - t); }); await q.wait(0.6);
	const turn = async (pts, c) => { const g = W.piece(pts, COPY, {at: c, z: 0.3}); W.parts.push(g); const y0 = g.position.y; S.sfx('tok'); await q.anim(1.5, (t) => { g.rotation.z = Math.PI * t; g.position.y = y0 + 0.95 * Math.sin(Math.PI * t); g.position.z = 0.3 * (1 - t); }); g.position.y = y0; };
	await turn(L, [p / 2, h / 2]); await q.wait(0.3); await turn(R, [(p + w) / 2, h / 2]); S.sfx('good'); await q.wait(0.6);
	const l = W.eq('6 · 4 = 24', [w / 2, h + 0.85]); await q.wait(2.4); W.parts.slice(2).forEach((g) => K.drop(g)); l.remove(); W.eq('6 · 4 : 2 = 12', [w / 2, h + 0.85], 'y big');
}
// One wall, two ways: cut into two rectangles, or complete to 8 × 5 and take the corner away.
async function twoWays(S, W) {
	W.room(); const {K} = W, q = W.seq(); W.cam(0, 8, 7.4, {r: 1.9}); W.below(0, 8, 8); W.side(0, 0, 5, 5); const lo = W.rect(0, 0, 8, 3), up = W.rect(0, 3, 5, 2); W.parts = [lo, up]; W.side(8, 0, 3, 3, 1); await q.wait(3);
	await q.anim(1, (t) => { up.position.y = 3 - 3 + 0.9 * t; }); S.sfx('tok'); const e = [W.eq('8 · 3 = 24', [4, 1.5]), W.eq('5 · 2 = 10', [2.5, 4.9])]; await q.wait(1.6); e.push(W.eq('24 + 10 = 34', [4, 6.8], 'y big')); await q.wait(2.6); e.forEach((l) => l.remove()); await q.anim(0.8, (t) => { up.position.y = 0.9 * (1 - t); });
	const c = W.rect(5, 3, 3, 2, GREY); W.corner = c; c.position.y = 2; await q.anim(0.9, (t) => { c.position.y = 2 * (1 - t); }); S.sfx('tok'); W.eq('8 · 5 = 40', [3.4, 1.5]); W.eq('3 · 2 = 6', [6.5, 4]); await q.wait(2); K.drop(c); W.frame(5, 3, 3, 2); W.eq('40 − 6 = 34', [4, 6.8], 'y big');
}
export const teach = [half, twoWays];
export function notes(S, W) { W.room(); const d = [6, 5, 4]; W.house(d).lift(LIFT); W.houseCam(d); }
export function example(S, W) { W.room(); const d = [6, 5, 4]; W.house(d); W.houseCam(d); }
function door(S, W) { const {K} = W; W.room(); W.cam(0, 9, 5.6, {r: 1.9}); W.below(0, 9, 9, -0.6); W.side(0, 0, 4, 4);
	W.piece([[0, 0], [5, 0], [5, 3], [7, 3], [7, 0], [9, 0], [9, 4], [0, 4]], BLUE); const d = W.D = W.rect(5, 0, 2, 3, GREY); d.visible = false; K.label(W.m(2), [6, 2.55, T + 0.3]); K.label(W.m(3), [5.75, 1.2, T + 0.3]); return d; }
export function view(S, W, ui, it) { if (it.see === 'door') { door(S, W); return true; } W.room(); W.house(it.dim); W.houseCam(it.dim); return true; }
// Help: the gable comes off. A mistake: also the rectangle around the gable. The answer: the area of every part.
const open = async (S, W) => { const H = W.H, q = W.seq(); if (H.up < 0.1) { await q.anim(0.9, (t) => H.lift(LIFT * t)); S.sfx('tok'); } };
const boxed = (W) => { const H = W.H; if (H.box) return; H.box = W.frame(0, H.h + LIFT, H.w, H.t); };
const shutter = async (S, W) => { const d = W.D, q = W.seq(); if (d.visible) return; d.visible = true; d.position.z = 0.02; await q.anim(0.9, (t) => { d.position.y = 3.4 * (1 - t); }); };
export async function hint(S, W, ui, it) { if (it.flat) return; if (W.D) return shutter(S, W); await open(S, W); }
export async function wrong(S, W, ui, it) { if (it.flat) return; if (W.D) return shutter(S, W); await open(S, W); boxed(W); }
export async function after(S, W, ui, it) { if (it.flat) return; if (W.D) { await shutter(S, W); W.eq('9 · 4 = 36', [2.5, 2], 'big'); W.K.drop(W.D); W.eq('36 − 6 = 30', [4.5, 4.9], 'y big'); return; }
	await open(S, W); boxed(W); const H = W.H; if (H.done) return; H.done = true; H.ht.remove(); H.ht = null; W.eq(`${H.w * H.h}`, [H.w / 2, H.h / 2]); W.eq(`${H.w * H.t / 2}`, [H.w / 2, H.h + LIFT + H.t * 0.32], 'y big'); }
export function end(S, W) { cover(S, W); }
// The true area of the front of a wall part, from the triangles of its mesh.
const area = (S, g) => { g.updateWorldMatrix(true, true); const geo = g.face.geometry, p = geo.attributes.position, v = [0, 1, 2].map(() => new S.THREE.Vector3()), ix = geo.index; let sum = 0; const n = ix ? ix.count : p.count; for (let i = 0; i < n; i += 3) { v.forEach((x, k) => x.fromBufferAttribute(p, ix ? ix.getX(i + k) : i + k)); if (v.some((x) => x.z < T - 1e-4)) continue; v.forEach((x) => x.applyMatrix4(g.face.matrixWorld)); sum += Math.abs((v[1].x - v[0].x) * (v[2].y - v[0].y) - (v[2].x - v[0].x) * (v[1].y - v[0].y)) / 2; } return sum; };
export async function probe(S, W) {
	const r = [], E = 1e-4, A = (g) => area(S, g); for (const [d, rect, tri] of [[[6, 5, 4], 30, 12], [[8, 4, 3], 32, 12], [[6, 4, 5], 24, 15]]) { W.room(); const H = W.house(d); r.push([`wall ${d} rectangle`, A(H.rect), rect, E], [`wall ${d} gable`, A(H.tri), tri, E], [`wall ${d} height`, W.K.size(H.tri.children[0])[1], d[2], E]); }
	await half(S, W); const P = W.parts, box = (g) => W.K.size(g.face), sum = P.reduce((a, g) => a + A(g), 0), mid = (g) => { const b = new S.THREE.Box3().setFromObject(g.face); return [(b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2].map((v) => +v.toFixed(4)); };
	r.push(['triangle 6, 4', A(P[0]) + A(P[1]), 12, E], ['triangle and copies', sum, 24, E], ['left copy fills 2 wide', box(P[2])[0], 2, E], ['left copy middle', mid(P[2]).join(), '1,2'], ['right copy middle', mid(P[3]).join(), '4,2'], ['right copy 4 wide', box(P[3])[0], 4, E]);
	await twoWays(S, W); r.push(['two rectangles', A(W.parts[0]) + A(W.parts[1]), 34, E], ['missing corner', A(W.corner), 6, E]); door(S, W); r.push(['opening', A(W.D), 6, E]); return r;
}
