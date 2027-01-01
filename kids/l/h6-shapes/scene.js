// h6-shapes: a stained-glass workshop. 1 unit = 1 cm, the glass hangs in the xy plane in front of a light board. All points come from SHAPES in content.js.
// Blue = parallelogram, amber = triangle, green = rectangle, violet = slanted side, dark dashes = height, red = the wrong rectangle, yellow = the way around.
import {makeKit, C as COL} from '../../js/kit.js';
import {SHAPES, outline} from './content.js';
const INK = COL.ink, GLASS = {par: 0x2f7fe0, tri: 0xee9a12, rect: 0x2f9e6b}, LEAD = 0x3b4256, SLANT = 0x6a34b8, DEPTH = 0.24, FRONT = DEPTH + 0.1, lin = {easing: (t) => t};
export async function setup(S) {
	const K = makeKit(S), {THREE} = S, W = {K}, near0 = S.camera.near;
	W.room = () => { K.start(); S.camera.near = near0; W.P = []; K.box([160, 90, 0.5], 0xd9d3ca, [0, 20, -9], {shadow: false}); K.box([160, 0.8, 30], 0xb07f4d, [0, -5.2, 2]);
		// The light board, and sheets of coloured glass on both sides of it.
		K.box([34, 24, 0.5], 0x9a7448, [3, 6, -1.4]); K.box([32.6, 22.6, 0.2], K.mat(0xfffdf6, {emissive: 0xfff6e0, emissiveIntensity: 0.25}), [3, 6, -1.05]);
		for (const [i, c] of [0xd94f4f, 0x2f9e6b, 0xf0c419, 0x3f6fd0, 0x9a5fc4, 0xef7d22].entries()) { for (const side of [-1, 1]) { const m = K.box([5, 9 - i * 0.8, 0.16], K.glass(c, 0.6), [3 + side * (20.6 + i * 1.5), -0.4 - i * 0.4, -3 + i * 1.1]); m.rotation.y = side * -0.5; } } };
	// A front view is taken from far away: without a far near plane the board and its frame flicker through each other.
	W.front = (...a) => { const v = K.front(...a); S.camera.near = Math.max(near0, S.camera.position.z * 0.5); S.camera.updateProjectionMatrix(); return v; };
	// One pane: glass and its lead edge in one group, so they move together. Points stay in cm.
	W.pane = (p) => { const g = K.group(), m = K.poly(p.pts, K.mat(GLASS[p.kind], {transparent: true, opacity: 0.86, roughness: 0.25}), {depth: DEPTH}); g.add(m); m.position.set(0, 0, 0); g.glass = m; const e = K.line([...p.pts, p.pts[0]].map(([x, y]) => [x, y, DEPTH]), LEAD, 0.08); g.add(e); g.p = p; g.marks = new THREE.Group(); g.add(g.marks); g.tags = []; W.P.push(g); return g; };
	W.tag = (t, x, y, cls = '', g = null) => { const l = S.label(t, [x, y, FRONT], {cls, anchor: g}); g?.tags?.push(l); return l; };
	// The height of a pane: dashes, a right-angle mark and its length. side: where the length is written.
	W.height = (g, {x, y, h} = {}, {side = 1, text = `${h}`, d = innerWidth < innerHeight ? 1.05 : 0.75} = {}) => { const a = K.dash([x, y, FRONT], [x, y + h, FRONT], INK, 0.06, Math.max(4, Math.round(h * 2))), r = K.right([x, y, FRONT], [1, 0, 0], [0, 1, 0], 0.45, INK, 0.045); g.marks.add(a, r); g.hi = a; g.hh = h; return W.tag(text, x + side * d, y + h / 2 + 0.1, 'y', g); };
	W.slant = (g, a, b, text, dx = -0.8) => { const m = K.bar([...a, FRONT], [...b, FRONT], SLANT, 0.11); g.marks.add(m); g.sl = m; return text ? W.tag(text, (a[0] + b[0]) / 2 + dx, (a[1] + b[1]) / 2 + 0.15, 'g', g) : null; };
	W.base = (g, n, x, y) => { const m = K.bar([x, y, FRONT], [x + n, y, FRONT], INK, 0.1); g.marks.add(m); g.ba = m; return W.tag(`${n}`, x + n / 2, y - 0.75, '', g); };
	// The whole ornament. marks: the numbers that the question gives.
	W.show = (key, {marks = true} = {}) => { const L = SHAPES[key]; W.key = key; W.step = 0; L.forEach((p) => W.pane(p)); if (marks) W.mark(); return W.P; };
	W.mark = () => W.P.forEach((g) => { const p = g.p; if (p.kind === 'par') { W.base(g, p.b, p.x, p.y); W.slant(g, p.pts[0], p.pts[3], `${p.side}`); W.height(g, {x: p.x + p.s, y: p.y, h: p.h}); } if (p.kind === 'tri') W.height(g, {x: p.x + p.a, y: p.y, h: p.h}); if (p.kind === 'rect') { W.base(g, p.b, p.x, p.y); W.tag(`${p.h}`, p.x - 0.8, p.y + p.h / 2, '', g); } });
	W.cam = (key, {up = 2.4, o = {}} = {}) => { const A = outline(SHAPES[key]), X = A.map((p) => p[0]), Y = A.map((p) => p[1]); return W.front([[Math.min(...X) - 1.5, -1.3, 0], [Math.max(...X) + 1.1, Math.max(...Y) + up, 0.4]], o); };
	W.area = (g) => { const p = g.glass.geometry.attributes.position, n = g.glass.geometry.index, v = [0, 1, 2].map(() => new THREE.Vector3()); let s = 0; const N = n ? n.count : p.count; for (let i = 0; i < N; i += 3) { v.forEach((t, k) => t.fromBufferAttribute(p, n ? n.getX(i + k) : i + k)); s += v[0].dot(v[1].clone().cross(v[2])) / 6; } return Math.abs(s) / DEPTH; };
	// The parallelogram is cut along its height and the cut triangle slides by exactly one base: a rectangle.
	W.cut = (g) => { const {b, h, s, x, y} = g.p; g.visible = false; g.tags.forEach((l) => l.hide()); const t = W.pane({kind: 'par', pts: [[x, y], [x + s, y], [x + s, y + h]]}), r = W.pane({kind: 'par', pts: [[x + s, y], [x + b, y], [x + b + s, y + h], [x + s, y + h]]}); t.glass.material.color.set(0x5fa4f2); W.cutT = t; W.cutR = r; return [t, r, b]; };
	return W;
}
const say = (W, t, x, y, cls = 'y big') => W.K.label(t, [x, y, FRONT], cls);
export function cover(S, W) { const {K} = W; W.room(); const [a, b] = W.show('teach', {marks: false}); // hangs on two wires, with pieces of glass waiting on the table
	K.bar([b.p.x, 5, 0.12], [b.p.x, 19, 0.12], LEAD, 0.05); K.bar([b.p.x + 8, 5, 0.12], [b.p.x + 8, 19, 0.12], LEAD, 0.05); for (const [i, c] of [0xd94f4f, 0x2f9e6b, 0xf0c419, 0x9a5fc4, 0xef7d22].entries()) { const m = K.box([2, 2.6 - (i % 2) * 0.7, 0.16], K.glass(c, 0.75), [-1 + i * 2.5, -3.5 - (i % 2) * 0.35, 1.5]); m.rotation.x = -0.25; } K.fit([[-1.2, -2.4, 0], [12.4, 9.4, 1]], {dir: [0.28, 0.1, 1]}); }
async function take(S, W) {
	const {K} = W; W.room(); const [a, b] = W.show('teach', {marks: false}), s = a.p.s; W.front([[-1.6, -1.4, 0], [16, 11.6, 0.4]]); await S.wait(3); S.sfx('tok'); await S.anim(1.1, (t) => { b.position.y = 1.9 * t; }); W.tag('מקבילית', 7.5, 4.2, '', a); await S.wait(0.5); W.tag('משולש', s + 4, 5.75, '', b); await S.wait(1.6);
	a.tags[0].remove(); W.base(a, 8, 0, 0); S.sfx('tok'); await S.wait(0.6); W.height(a, {x: s, y: 0, h: 5}); S.sfx('tok'); await S.wait(1.2); const A = say(W, K.ltr('8 × 5 = 40'), s + 4.2, 2.6, ''); S.sfx('tok'); await S.wait(1.8);
	b.tags[0].remove(); W.base(b, 8, s, 5); W.height(b, {x: s + 4, y: 5, h: 3}, {text: '3'}); S.sfx('tok'); await S.wait(1.5); const R = K.line([[s, 6.9], [s + 8, 6.9], [s + 8, 9.9], [s, 9.9], [s, 6.9]].map((p) => [...p, FRONT]), INK, 0.05); W.ghost = R; const B = say(W, K.ltr('8 × 3 = 24'), s + 4, 10.8, ''); await S.wait(2.3); B.set(K.ltr('24 : 2 = 12')); S.sfx('tok'); await S.wait(1.9);
	K.drop(R); B.remove(); b.tags.forEach((l) => l.hide()); b.marks.visible = false; await S.anim(0.9, (t) => { b.position.y = 1.9 * (1 - t); }); S.sfx('tok'); A.set('40'); const c = say(W, '12', s + 4, 6, ''); c.el.classList.add('big'); A.el.classList.add('big'); say(W, K.ltr('40 + 12 = 52'), s + 4, 9.4); S.sfx('good');
}
async function slanted(S, W) {
	const {K} = W; W.room(); const p = SHAPES.teach[0], {s} = p, a = W.pane(p); W.key = 'teach'; W.front([[-1.8, -1.4, 0], [12.9, 7.6, 0.4]]); W.base(a, 8, 0, 0); await S.wait(0.5); W.slant(a, p.pts[0], p.pts[3], '6'); S.sfx('tok'); await S.wait(1.7); W.height(a, {x: s, y: 0, h: 5}); S.sfx('tok'); await S.wait(1.3);
	const [t, r] = W.cut(a); t.position.z = 0.02; S.sfx('tok'); await S.wait(0.7); await S.anim(1.5, (k) => { t.position.x = 8 * k; }); S.sfx('tok'); const l = [W.K.label('5', [s - 0.7, 2.6, FRONT], 'y'), W.K.label('8', [s + 4, -0.75, FRONT])], A = say(W, K.ltr('8 × 5 = 40'), s + 4, 2.6); await S.wait(4);
	// A rectangle as high as the slanted side is long: one strip too much.
	const bad = K.mesh(new S.THREE.BoxGeometry(8, 1, DEPTH), K.glass(COL.red, 0.5), [s + 4, 5.5, DEPTH / 2], {shadow: false}), fr = K.line([[s, 0], [s + 8, 0], [s + 8, 6], [s, 6], [s, 0]].map((q) => [...q, FRONT]), COL.red, 0.07); W.bad = bad; const x = say(W, K.ltr('8 × 6 = 48'), s + 4, 6.8, 'bad'); l.push(K.label('6', [s + 8.7, 3, FRONT], 'bad')); S.sfx('bad'); await S.wait(3.4);
	K.drop(bad); K.drop(fr); x.remove(); A.remove(); l.forEach((q) => q.remove()); K.drop(t); K.drop(r); a.visible = true; a.marks.visible = false; const E = p.pts, seg = [[0, 1, '8', 4, -0.75], [1, 2, '6', 8 + s / 2 + 0.85, 2.4], [2, 3, '8', s + 4, 5.75], [3, 0, '6', s / 2 - 0.85, 2.6]]; await S.wait(0.8);
	for (const [i, j, n, lx, ly] of seg) { let m = null; await S.anim(0.75, (k) => { if (m) K.drop(m); m = K.add(K.bar([...E[i], FRONT], [E[i][0] + (E[j][0] - E[i][0]) * Math.max(k, 0.01), E[i][1] + (E[j][1] - E[i][1]) * Math.max(k, 0.01), FRONT], COL.yellow, 0.16)); }, lin); K.label(n, [lx, ly, FRONT]); S.sfx('tok'); } say(W, K.ltr('8 + 6 + 8 + 6 = 28'), s / 2 + 4, 6.9); S.sfx('good');
}
export const teach = [take, slanted];
export function notes(S, W) { W.room(); W.show('teach'); W.cam('teach', {up: 0.6}); }
export function example(S, W) { W.room(); W.show('example'); W.cam('example', {up: 0.4}); }
export function view(S, W, ui, it, key) { if (key === 'example') { example(S, W); return true; } if (it.flat || !SHAPES[it.see]) return false; W.room(); W.show(it.see); W.cam(it.see, {up: 0.4}); return true; }
// Help: the two parts come apart. The numbers stay the ones that were given.
const apart = async (S, W, it, key) => { if ((it.flat && key !== 'example') || W.step) return; W.step = 1; const b = W.P[1]; W.cam(W.key, {up: 3.6, o: {sec: 0.8}}); await S.anim(0.8, (t) => { b.position.y = 1.5 * t; }); S.sfx('tok'); };
export const hint = (S, W, ui, it, key) => apart(S, W, it, key), wrong = (S, W, ui, it, v, key) => apart(S, W, it, key);
// The answer: the parallelogram becomes a rectangle, the triangle is half of one, and each part gets its area.
export async function after(S, W, ui, it, ok, key) {
	if (it.flat && key !== 'example') return; await apart(S, W, it, key); W.step = 2; const {K} = W, [a, b] = W.P, p = a.p, q = b.p, y = 1.5; const say = (e, v) => (innerWidth < innerHeight ? `${v}` : K.ltr(`${e} = ${v}`)); let x = p.x + p.b / 2; // on a phone the exercise is in the card, and only the area fits on the glass
	if (p.kind === 'par') { const [t] = W.cut(a); t.position.z = 0.02; await S.anim(1, (k) => { t.position.x = p.b * k; }); x += p.s; K.label(`${p.b}`, [x, p.y - 0.75, FRONT]); K.label(`${p.h}`, [p.x + p.s - 0.75, p.y + p.h / 2, FRONT], 'y'); S.sfx('tok'); }
	K.label(say(`${p.b} × ${p.h}`, p.b * p.h), [x, p.y + p.h / 2, FRONT], 'y big'); K.line([[q.x, q.y + y], [q.x + q.b, q.y + y], [q.x + q.b, q.y + q.h + y], [q.x, q.y + q.h + y], [q.x, q.y + y]].map((v) => [...v, FRONT]), INK, 0.05); K.label(say(`${q.b} × ${q.h} : 2`, q.b * q.h / 2), [q.x + q.b / 2, q.y + q.h + y + 0.85, FRONT], 'y big'); S.sfx('tok');
}
export function end(S, W) { cover(S, W); }
// Measured from the meshes: areas of the panes, lengths of the marked sides and heights, and the slide that makes a rectangle.
export function probe(S, W) {
	const {K} = W, r = [], len = (m) => m.geometry.parameters.height; for (const [key, areas] of [['teach', [40, 12]], ['example', [40, 15]], ['pick', [28, 7]], ['p1', [24, 9]], ['p1b', [36, 18]]]) { W.room(); W.show(key); W.P.slice().forEach((g, i) => { r.push([`${key}: area of part ${i + 1}`, W.area(g), areas[i], 1e-4]); if (g.p.kind === 'par') { r.push([`${key}: slanted side`, len(g.sl), g.p.side, 1e-9], [`${key}: base`, len(g.ba), g.p.b, 1e-9], [`${key}: height`, K.size(g.glass)[1], g.p.h, 1e-6]); const [t, q] = W.cut(g); t.position.x = g.p.b; const B = new S.THREE.Box3(); for (const o of [t, q]) { o.updateWorldMatrix(true, true); B.expandByObject(o.glass); } const s = B.getSize(new S.THREE.Vector3()); r.push([`${key}: rectangle width`, s.x, g.p.b, 1e-5], [`${key}: rectangle area`, W.area(t) + W.area(q), s.x * s.y, 1e-4]); } else if (g.p.kind === 'tri') { const s = K.size(g.glass); r.push([`${key}: triangle is half its box`, W.area(g) / (s[0] * s[1]), 0.5, 1e-6]); } }); } return r;
}
