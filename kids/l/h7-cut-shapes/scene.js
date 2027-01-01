// h7-cut-shapes: painted set walls standing on a theatre stage. 1 unit = 1 m, the walls stand in the plane z = 0, corners at their real coordinates.
// Blue = a rectangle, orange = a triangle, dashed = what was completed. Seen straight from the front, so areas are true to the eye.
import {makeKit, C as COL} from '../../js/kit.js';
const BLUE = 0x5b9bd5, TRI = 0xf0913a, COPY = 0xf7c892, GREY = 0xb9bfcc, T = 0.16;
export async function setup(S) {
	const K = makeKit(S), {THREE} = S, W = {K, S}; S.camera.near = 1; S.sun.castShadow = false;
	W.room = () => {
		K.start(); W.tok = (W.tok ?? 0) + 1; W.H = W.D = null;
		K.box([70, 0.5, 14], K.mat(0xffffff, {map: S.woodTexture('#8a5f43', 6)}), [0, -0.26, 1], {shadow: false}); K.box([70, 60, 0.4], 0x4a3a44, [0, -30.5, 8], {shadow: false});
		K.box([120, 60, 0.3], K.mat(0xe9e2d4, {roughness: 1}), [0, 20, -6], {shadow: false});
		// Curtains at the sides, folds of plain cloth, and a rail of lamps.
		for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const c = K.cyl(0.62, 30, i % 2 ? 0x8e2f3f : 0x9f3848, [s * (9.3 + i * 0.95), 15, -3], {shadow: false}); c.scale.z = 0.6; }
		K.box([40, 0.16, 0.16], 0x3b3f4c, [0, 12.4, -3], {shadow: false}); for (let i = -3; i <= 3; i++) { K.cyl(0.3, 0.8, 0x3b3f4c, [i * 2.5, 11.9, -3], {shadow: false, r2: 0.2}); K.ball(0.24, K.mat(0xfff1b8, {emissive: 0xffdf80, emissiveIntensity: 0.8}), [i * 2.5, 11.5, -3], {shadow: false}); }
	};
	// A later step cancels an older one that is still waiting.
	W.seq = () => { const my = W.tok, on = () => my === W.tok, hold = () => (on() ? undefined : new Promise(() => {})); return {wait: (s) => S.wait(s).then(hold), anim: (s, f) => S.anim(s, (t) => { if (on()) f(t); }).then(hold)}; };
	// A wall part from real corners around a pivot (so that it can turn). seams = lines every metre.
	W.piece = (pts, color, {at = [0, 0], z = 0, seams = false, line = COL.ink} = {}) => {
		const g = K.group([at[0], at[1], z]), P = pts.map(([x, y]) => [x - at[0], y - at[1]]), m = K.poly(P, K.mat(color, {roughness: 0.9}), {depth: T}); g.add(m); g.face = m; g.pts = pts;
		if (seams) { const [x0, x1, y0, y1] = [Math.min(...P.map((p) => p[0])), Math.max(...P.map((p) => p[0])), Math.min(...P.map((p) => p[1])), Math.max(...P.map((p) => p[1]))]; for (let x = x0 + 1; x < x1 - 0.01; x++) g.add(K.line([[x, y0, T + 0.01], [x, y1, T + 0.01]], 0xa9cdee, 0.018)); for (let y = y0 + 1; y < y1 - 0.01; y++) g.add(K.line([[x0, y, T + 0.01], [x1, y, T + 0.01]], 0xa9cdee, 0.018)); }
		g.add(K.line([...P, P[0]].map(([x, y]) => [x, y, T + 0.02]), line, 0.045)); return g; };
	W.rect = (x, y, w, h, color = BLUE, o = {}) => W.piece([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], color, {seams: true, ...o});
	W.frame = (x, y, w, h, color = COL.ink) => { const z = T + 0.06, c = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], g = []; c.forEach((p, i) => { const q = c[(i + 1) % 4], n = Math.max(3, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) * 2)); g.push(K.dash([...p, z], [...q, z], color, 0.045, n)); }); return g; };
	const m = (n) => `${n} מ׳`; W.m = m;
	W.below = (x0, x1, t, y = -0.5) => K.dim([x0, y, T], [x1, y, T], m(t), {off: [0, -0.62, 0]});
	W.side = (x, y0, y1, t, d = -1) => K.dim([x + d * 0.5, y0, T], [x + d * 0.5, y1, T], m(t), {side: [1, 0, 0], off: [d * 0.8, 0, 0]});
	W.cam = (x0, x1, y1, o = {}) => K.front([[x0 - 1.9, -1.5, 0], [x1 + (o.r ?? 0.7), y1, T]], {dir: [0, 0.05, 1], ...o});
	W.eq = (t, p, cls = 'big') => K.label(K.ltr(t), [p[0], p[1], T + 0.3], cls);
	// The house wall: a rectangle w × h and a gable of height t. lift() takes the gable off.
	W.house = ([w, h, t], {text = true} = {}) => {
		const H = W.H = {w, h, t}; H.rect = W.rect(0, 0, w, h); H.tri = W.piece([[0, h], [w, h], [w / 2, h + t]], TRI, {at: [0, h]}); H.up = 0; H.lab = [];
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
