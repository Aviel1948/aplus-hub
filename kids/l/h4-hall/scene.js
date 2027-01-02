// h4-hall: a concert hall seen from above. One seat = one unit square. x: seats in a row (tens on the left), z: rows (tens next to the stage).
import {makeKit, C as COL} from '../../js/kit.js';
import {mergeGeometries} from '../../vendor/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from '../../vendor/RoundedBoxGeometry.js';
export const sky = {el: 58, az: -38, cover: 0.3, haze: 2, indoor: true};
const TENS = 0x1f55ab, TENS2 = 0x128090, ONES = 0xd2600f, ONES2 = 0xd69a0c, RED = 0x8e1f2c, GREY = 0x8b8e96, NEW = 0x23804a, DIR = [0, 1.9, 1];
export async function setup(S) {
	const K = makeKit(S), {THREE} = S, W = {K};
	const start0 = K.start, front0 = K.front; K.start = () => { S.camera.near = 0.3; start0(); }; // far before front0: the kit sets it only after the projection is computed, and a wide hall is 490 units away.
	K.front = (...a) => { S.camera.near = 8; S.camera.far = 4000; return front0(...a); };
	const soft = (w, h, d, r = 0.04, n = 1) => new RoundedBoxGeometry(w, h, d, n, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), at3 = (g, x, y, z) => { g.translate(x, y, z); return g; }, turn = (pts, n = 40) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), n), join = (L) => mergeGeometries(L.map((g) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q; })), M = new THREE.Matrix4(), M2 = new THREE.Matrix4();
	// One theatre seat: a cushion, a back that leans and curves, wooden armrests on an iron foot. The cushion is what is counted.
	const keep = (g) => { g.userData.keep = true; return g; }, seatG = keep(soft(0.66, 0.2, 0.56, 0.085)); seatG.parameters = {height: 0.2};
	const backG = (() => { const g = soft(0.7, 0.72, 0.16, 0.075), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i) + 0.36; P.setZ(i, P.getZ(i) + y * y * 0.16 - x * x * 0.22); } g.computeVertexNormals(); g.parameters = {height: 1}; return keep(g); })();
	const armG = keep(join([at3(soft(0.085, 0.06, 0.5, 0.025), 0, 0.62, 0), at3(new THREE.BoxGeometry(0.05, 0.58, 0.09), 0, 0.3, 0.08)])); armG.parameters = {height: 1}; const armM = K.mat(0x6b4526, {kind: 'wood'}), tint = (c, to) => c.set(to).lerp(new THREE.Color(0xc9c0b0), 0.66);
	// A block of r rows × c seats. Its corner nearest the stage, on the left, is at (x, z).
	W.block = (c, r, color, x, z) => {
		const g = K.group([x, 0, z]), mat = K.mat(color, {kind: 'fabric', relief: 0.5}), car = K.mat(tint(new THREE.Color(), color), {kind: 'fabric', grain: 1.4}); g.c = c; g.r = r; g.home = [x, z]; g.mat = mat;
		g.carpet = K.mesh(new THREE.BoxGeometry(c, 0.08, r), car, [c / 2, 0.06, r / 2], {parent: g, shadow: false}); g.seats = new THREE.InstancedMesh(seatG, mat, c * r); g.backs = new THREE.InstancedMesh(backG, mat, c * r); g.arms = new THREE.InstancedMesh(armG, armM, (c + 1) * r);
		for (let i = 0, n = 0; i < r; i++) for (let j = 0; j < c; j++, n++) { g.seats.setMatrixAt(n, M.makeTranslation(j + 0.5, 0.3, i + 0.42)); g.backs.setMatrixAt(n, M.makeTranslation(j + 0.5, 0.58, i + 0.7)); }
		for (let i = 0, n = 0; i < r; i++) for (let j = 0; j <= c; j++, n++) g.arms.setMatrixAt(n, M.makeTranslation(j === 0 ? 0.06 : j === c ? c - 0.06 : j, 0, i + 0.5));
		for (const m of [g.seats, g.backs, g.arms]) { m.castShadow = m === g.backs; m.receiveShadow = true; g.add(m); }
		g.hit = K.mesh(new THREE.BoxGeometry(c + 0.6, 1, r + 0.6), new THREE.MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false}), [c / 2, 0.5, r / 2], {parent: g, shadow: false}); g.hit.block = g;
		g.paint = (to) => { mat.color.set(to); tint(car.color, to); return g; };
		g.mid = (dy = 1, dx = 0) => [g.position.x + c / 2 + dx, dy, g.position.z + r / 2]; return g;
	};
	// cut = [seats left of the cut, rows above the cut]. Blocks: A tens × tens, B ones × tens, C tens × ones, D ones × ones.
	W.hall = (c, r, {cut = [c, r], colors = [RED, RED, RED, RED], gap = 0} = {}) => {
		const [p, q] = cut, x = -c / 2, z = -r / 2, h = {c, r, x, z, all: []}; [['A', 0, 0, p, q], ['B', p, 0, c - p, q], ['C', 0, q, p, r - q], ['D', p, q, c - p, r - q]].forEach(([k, u, v, w, d], i) => { if (w && d) { h[k] = W.block(w, d, colors[i], x + u, z + v); h.all.push(h[k]); } });
		h.gap = (t, s = t) => { for (const [k, u, v] of [['A', 0, 0], ['B', 1, 0], ['C', 0, 1], ['D', 1, 1]]) if (h[k]) h[k].position.set(h[k].home[0] + u * t, 0, h[k].home[1] + v * s); return h; }; h.drop = () => h.all.forEach((b) => K.drop(b)); return h.gap(gap);
	};
	W.room = (c = 23, r = 14) => {
		K.start(); const z = -r / 2 - 2.2, w = c + 130; K.mesh(new THREE.BoxGeometry(700, 0.1, 700), K.mat(0xb58f64, {kind: 'planks', grain: 4, relief: 0.3}), [0, -0.05, 0], {shadow: false});
		// The stage: boards, a panelled front, a brass edge. Behind it a heavy curtain and a dark wall of slats.
		const oak = K.mat(0x6d4526, {kind: 'wood'}), brass = K.mat(0xb98a35, {kind: 'metal'}); K.mesh(soft(w, 0.16, 7.5, 0.03), K.mat(0x875830, {kind: 'planks', grain: 3}), [0, 0.84, z - 3.65]); K.box([w, 0.76, 0.3], oak, [0, 0.38, z - 0.3]); K.mesh(join(Array.from({length: Math.floor(w / 2.4)}, (_, i) => at3(soft(2.1, 0.5, 0.1, 0.04), -w / 2 + 1.5 + i * 2.4, 0.4, z - 0.14))), oak); K.mesh(soft(w, 0.07, 0.12, 0.03), brass, [0, 0.93, z + 0.06]);
		const cw = new THREE.PlaneGeometry(w, 9.2, Math.round(w * 6), 6), P = cw.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), v = (4.6 - P.getY(i)) / 9.2, f = K.model.fbm(x * 0.35, 2, 2) - 0.5; P.setZ(i, (0.34 + 0.14 * v) * Math.sin(x * 4.4 + f * 7 + v * 0.3) + 0.1 * Math.sin(x * 9.7 + 2)); } cw.computeVertexNormals(); K.mesh(cw, K.mat(0x7d1522, {kind: 'fabric', relief: 0.4, side: THREE.DoubleSide}), [0, 5.5, z - 7]);
		K.mesh(new THREE.PlaneGeometry(700, 70), K.mat(0x3a2a22, {kind: 'plaster'}), [0, 35, z - 8.4]); K.mesh(join(Array.from({length: 90}, (_, i) => at3(new THREE.BoxGeometry(0.5, 40, 0.35), (i - 44.5) * 1.5, 20, z - 8.2))), K.mat(0x5a3c26, {kind: 'wood'}));
		// A grand piano, its lid open, and a stool wait on the stage.
		const pn = K.group([0, 0.92, z - 2.1]), black = K.mat(0x0b0c0f, {kind: 'plastic', roughness: 0.14, relief: 0.1}), add = (g, m, p = [0, 0, 0]) => K.mesh(g, m, p, {parent: pn}), q = new THREE.Shape(); q.moveTo(-1.6, 0); q.lineTo(1.6, 0); q.lineTo(1.6, 0.9); q.bezierCurveTo(1.6, 1.7, 0.5, 1.5, 0.35, 2.5); q.bezierCurveTo(0.25, 3.3, -0.5, 3.6, -1.05, 3.4); q.bezierCurveTo(-1.5, 3.25, -1.6, 3, -1.6, 2.6); q.closePath();
		const slab = (h, bev = 0.02) => { const g = new THREE.ExtrudeGeometry(q, {depth: h, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 2, curveSegments: 20}); g.rotateX(-Math.PI / 2); return g; }; add(slab(0.42), black, [0, 0.8, 0]); const pl = add(slab(0.01, 0.005), K.mat(0xa9762c, {kind: 'metal'}), [0, 1.245, -0.35]); pl.scale.set(0.9, 1, 0.86);
		const lid = add(slab(0.05), black, [-1.62, 1.27, 0]); lid.geometry.translate(1.62, 0, 0); lid.rotation.z = 0.62; const st = add(new THREE.CylinderGeometry(0.02, 0.02, 1.25, 8), brass, [1.1, 1.85, -1]); st.rotation.z = 0.25;
		add(soft(3.24, 0.16, 0.62, 0.04), black, [0, 0.86, 0.28]); add(soft(2.9, 0.05, 0.4, 0.01), K.mat(0xe9e4d6, {kind: 'plastic'}), [0, 0.97, 0.34]); add(join(Array.from({length: 36}, (_, i) => i).filter((i) => ![2, 6].includes(i % 7)).map((i) => at3(new THREE.BoxGeometry(0.045, 0.05, 0.24), -1.4 + i * 0.08, 1.01, 0.26))), black); add(soft(1.5, 0.5, 0.04, 0.02), black, [0, 1.5, -0.25]).rotation.x = -0.3;
		for (const [a, b] of [[-1.35, -0.15], [1.35, -0.15], [-0.7, -2.9]]) { add(turn([[0.001, 0.06], [0.06, 0.06], [0.07, 0.2], [0.05, 0.25], [0.11, 0.6], [0.13, 0.8], [0.001, 0.8]], 20), black, [a, 0, b]); add(new THREE.SphereGeometry(0.06, 12, 8), brass, [a, 0.05, b]); }
		const sl = K.group([0, 0.92, z - 0.95]); K.mesh(soft(0.95, 0.17, 0.5, 0.07, 2), K.mat(0x17171b, {kind: 'fabric'}), [0, 0.56, 0], {parent: sl}); K.mesh(join([[-0.4, -0.18], [0.4, -0.18], [-0.4, 0.18], [0.4, 0.18]].map(([a, b]) => at3(new THREE.CylinderGeometry(0.035, 0.025, 0.5, 10), a, 0.25, b))), black, [0, 0, 0], {parent: sl});
	};
	W.cam = (c, r, o = {}) => K.front([[-c / 2 - (o.left ?? 2.6), 0, -r / 2 - (o.back ?? 2.4)], [c / 2 + (o.right ?? 1), 0.8, r / 2 + (o.fore ?? 0.6)]], {dir: DIR, ...o});
	W.eq = (t, p, cls = 'big') => K.label(K.ltr(t), p, cls);
	// Measures: along a row (behind the stage side) and along the rows (on the left).
	W.across = (x0, x1, z, t) => K.dim([x0, 0.1, z], [x1, 0.1, z], t, {side: [0, 0, 1], off: [0, 0, -0.95]}); W.down = (x, z0, z1, t) => K.dim([x, 0.1, z0], [x, 0.1, z1], t, {side: [1, 0, 0], off: [-1.1, 0, 0]});
	W.frame = (h, t = 0, s = t) => { const p = h.A.c, q = h.A.r, {x, z, c, r} = h, L = []; W.top = L; if (c > p) L.push(W.across(x, x + p, z - 0.6, `${p}`), W.across(x + p + t, x + c + t, z - 0.6, `${c - p}`)); else W.across(x, x + c, z - 0.6, `${c}`); if (r > q) { W.down(x - 0.6, z, z + q, `${q}`); W.down(x - 0.6, z + q + s, z + r + s, `${r - q}`); } else W.down(x - 0.6, z, z + r, `${r}`); };
	// The vertical exercise beside the hall. show(n): how many lines are written. Digits sit in fixed columns.
	W.vert = (a, b, rows, p) => {
		const line = (v, sign, css = '') => `<div style="display:grid;grid-template-columns:repeat(4,0.82em);justify-items:center;border-radius:.2em;${css}">${[sign, ...String(v).padStart(3, ' ')].map((d) => `<span>${d.trim() || '&nbsp;'}</span>`).join('')}</div>`, bar = '<div style="height:3px;background:currentColor;margin:.08em 0"></div>', hide = (on) => (on ? '' : 'visibility:hidden;');
		const html = (on) => `<div dir="ltr" style="font-size:clamp(17px,2.5vw,30px);line-height:1.25">${line(a, '')}${line(b, '×')}${bar}${line(rows[0], '', `background:#ffe3cc;${hide(on[0])}`)}${line(rows[1], '+', `background:#d8e7fb;${hide(on[1])}`)}<div style="${hide(on[2])}">${bar}${line(rows[2], '')}</div></div>`;
		const on = [0, 0, 0], l = K.label(html(on), p, 'big'); l.show = (i) => { on[i] = 1; l.set(html(on)); S.sfx('tok'); return l; }; return l;
	};
	return W;
}
const FOUR = [TENS, TENS2, ONES, ONES2];
export function cover(S, W) { W.room(); W.hall(23, 14, {cut: [20, 10], colors: FOUR}); W.cam(23, 14, {left: 1, right: 1}); }
export async function hook(S, W) {
	const {K} = W; W.room(); W.hall(23, 14); W.cam(23, 14, {back: 9, left: 6, right: 6}); await S.wait(2.6); W.cam(23, 14, {sec: 3.2}); await S.wait(3.2); W.down(-12.1, -7, 7, '14'); S.sfx('tok'); await S.wait(2.2); W.across(-11.5, 11.5, -7.6, '23'); S.sfx('tok'); await S.wait(1.5);
}
// ---- Teaching, on a smaller hall: 12 rows of 13 seats.
const small = (S, W, o = {}) => { W.room(13, 12); const h = W.hall(13, 12, o); W.cam(13, 12, {right: 9.5, left: 3}); return h; };
async function strips(S, W) {
	const {K} = W, h = small(S, W, {cut: [13, 10]}); await S.wait(1.6); const a = W.down(-7.1, -6, 6, '12'); S.sfx('tok'); await S.wait(1.4); const b = W.across(-6.5, 6.5, -6.6, '13'); S.sfx('tok'); await S.wait(2.4);
	K.drop(a); K.drop(b); await S.anim(1.2, (t) => h.gap(0, t * 1.3)); W.frame(h, 0, 1.3); h.A.paint(TENS); S.sfx('tok'); await S.wait(0.9); h.C.paint(ONES); S.sfx('tok'); await S.wait(1.6);
	W.eq('13 × 2', h.C.mid()); W.eq('13 × 10', h.A.mid()); S.sfx('tok');
}
async function four(S, W) {
	const h = small(S, W, {cut: [10, 10], colors: [TENS, TENS, ONES, ONES]}); h.gap(0, 1.3); await S.wait(0.5); await S.anim(1.2, (t) => h.gap(t * 1.3, 1.3)); h.B.paint(TENS2); h.D.paint(ONES2); S.sfx('tok'); W.frame(h, 1.3); await S.wait(3); const x = [9.3, 0.9]; let y = -4.6;
	for (const [b, t, v, dx] of [[h.A, '10 × 10', 100, 0], [h.B, '3 × 10', 30, 0], [h.C, '10 × 2', 20, 0], [h.D, '3 × 2', 6, 0]]) { W.eq(`${v}`, b.mid(1, dx)); W.eq(`${t} = ${v}`, [x[0] + 2.4, x[1], y], ''); y += 1.75; S.sfx('tok'); await S.wait(1.1); } W.eq('100 + 30 + 20 + 6 = 156', [x[0] + 2.1, x[1], y + 0.5], 'y'); S.sfx('good');
}
async function column(S, W) {
	const h = small(S, W, {cut: [13, 10], colors: [TENS, TENS, ONES, ONES]}).gap(0, 1.3); W.frame(h, 0, 1.3); const v = W.vert(13, 12, [26, 130, 156], [11.2, 1, 0]); await S.wait(2.6); W.eq('13 × 2 = 26', h.C.mid()); v.show(0); await S.wait(3.6); W.eq('13 × 10 = 130', h.A.mid()); v.show(1); await S.wait(3.4); v.show(2); S.sfx('good');
}
export const teach = [strips, four, column];
export function notes(S, W) { const h = (W.room(13, 12), W.hall(13, 12, {cut: [10, 10], colors: FOUR, gap: 1.3})); W.cam(13, 12, {right: 2.2, left: 3, fore: 1.9}); W.frame(h, 1.3); for (const b of h.all) W.eq(`${b.c * b.r}`, b.mid()); }
// ---- Lab: two ropes, the two forgotten zones, then joining the parts into the two lines of the exercise.
export async function lab(S, W, ui) {
	const {K, C} = W, G = 1.8; let cut = [14, 14], h, held = false; W.room(); W.cam(23, 14, {right: 8.5, left: 3}); const tags = [];
	const build = () => { h?.drop(); const [p, q] = cut; h = W.hall(23, 14, {cut, colors: q < 14 ? FOUR : [TENS, TENS2, TENS, TENS2]}); tags.splice(0).forEach((t) => t.remove()); tags.push(K.label(`${p}`, [h.x + p / 2, 0.5, -8], p === 20 ? 'y' : ''), K.label(`${23 - p}`, [h.x + p + (23 - p) / 2, 0.5, -8], p === 20 ? 'y' : '')); if (q < 14) tags.push(K.label(`${q}`, [-12.7, 0.5, -7 + q / 2], q === 10 ? 'y' : ''), K.label(`${14 - q}`, [-12.7, 0.5, -7 + q + (14 - q) / 2], q === 10 ? 'y' : '')); };
	const rope = (along) => { const g = K.group([0, 0, 0]), e = along ? 7.9 : 12.5, a = along ? [0, 1.1, -e] : [-e, 1.1, 0], b = along ? [0, 1.1, e] : [e, 1.1, 0]; g.add(K.bar(a, b, COL.yellow, 0.12)); K.ball(0.55, K.mat(0xf0b400, {kind: 'plastic'}), along ? [0, 1.1, 7.9] : [12.5, 1.1, 0], {parent: g}); K.mesh(new S.THREE.BoxGeometry(along ? 2.6 : 2 * e + 2, 1, along ? 2 * e + 2 : 2.6), new S.THREE.MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false}), [0, 1.1, 0], {parent: g, shadow: false}); return g; };
	const pull = async (i, goal, say) => {
		const r = rope(i === 0), n = i ? 14 : 23, set = (v) => { cut[i] = v; r.position[i ? 'z' : 'x'] = -n / 2 + v; build(); ui.read([[i ? 'שורות' : 'מושבים בשורה', `\`${v} + ${n - v}\``, v === goal]]); }; set(i ? 6 : 14); ui.instr(say.t, say);
		const stop = ui.drag([r], {normal: [0, 1, 0], at: [0, 1.1, 0], start: () => { held = true; }, end: () => { held = false; }, on: (p) => { const v = Math.max(1, Math.min(n - 1, Math.round((i ? p.z : p.x) + n / 2))); if (v !== cut[i]) { S.sfx('tok'); set(v); } }}); await ui.until(() => cut[i] === goal && !held, () => set(goal)); stop(); K.drop(r); S.sfx('good'); await S.wait(0.6);
	};
	await pull(0, 20, C.lab.cols); await pull(1, 10, C.lab.rows);
	// The four zones move apart. Noa counted only two of them.
	h.B.paint(GREY); h.C.paint(GREY); tags.splice(0).forEach((t) => t.remove()); await S.anim(1, (t) => h.gap(G * t)); W.frame(h, G); const lab4 = {}, light = (k) => { const b = h[k]; b.on = true; b.paint(FOUR['ABCD'.indexOf(k)]); lab4[k] = W.eq(`${b.c} × ${b.r} = ${b.c * b.r}`, b.mid(1, b.c < 5 ? 1.4 : 0), ''); S.sfx('tok'); const L = h.all.filter((q) => q.on).map((q) => q.c * q.r); ui.read([['נספרו', `\`${L.join(' + ')} = ${L.reduce((a, q) => a + q, 0)}\``, L.length === 4]]); };
	light('A'); light('D'); ui.instr(C.lab.dark.t, C.lab.dark); let stop = ui.tap(h.all.map((b) => b.hit), (o) => { const k = 'ABCD'.split('').find((q) => h[q].hit === o || h[q] === o); if (k && !h[k].on) light(k); }); await ui.until(() => h.B.on && h.C.on, () => ['B', 'C'].forEach((k) => h[k].on || light(k))); stop?.(); S.sfx('good'); await S.wait(1.6); await ui.button('ממשיכים');
	// Ones × rows joins tens × rows: each full strip is one line of the vertical exercise.
	const v = W.vert(23, 14, [92, 230, 322], [18.2, 1, 0.5]), done = {}; ui.instr(C.lab.join.t, C.lab.join); ui.read([['שורות בתרגיל', '0 מתוך 2']]); let x0 = 0, p0 = 0; for (const k of ['B', 'D']) { lab4[k].set(`${h[k].c * h[k].r}`); lab4[k].pos.x = h[k].mid()[0]; }
	const join = (k) => { if (done[k]) return; done[k] = 1; const b = h[k], a = h[k === 'B' ? 'A' : 'C']; b.position.x = b.home[0]; b.paint(a.mat.color.getHex()); lab4[k].remove(); lab4[k === 'B' ? 'A' : 'C'].set(K.ltr(k === 'B' ? '200 + 30 = 230' : '80 + 12 = 92')); v.show(k === 'B' ? 1 : 0); ui.read([['שורות בתרגיל', `${Object.keys(done).length} מתוך 2`, Object.keys(done).length === 2]]); if (done.B && done.D) { W.top.forEach((d) => K.drop(d)); W.across(h.x, h.x + 23, h.z - 0.6, '23'); } };
	const of = (o) => (h.B.hit === o || h.B === o ? 'B' : 'D');
	stop = ui.drag([h.B.hit, h.D.hit], {normal: [0, 1, 0], at: [0, 0.5, 0], start: (o, p) => { x0 = h[of(o)].position.x; p0 = p.x; }, on: (p, _, o) => { const k = of(o), b = h[k]; if (done[k]) return; b.position.x = Math.max(b.home[0], Math.min(b.home[0] + G + 1, x0 + p.x - p0)); lab4[k].pos.x = b.mid()[0]; if (b.position.x < b.home[0] + 0.5) join(k); }});
	await ui.until(() => done.B && done.D, () => { join('D'); join('B'); }); stop(); await S.wait(0.8); await ui.button('מחברים את שתי השורות'); v.show(2); S.sfx('good'); await S.wait(0.8); await ui.button('מה גילינו?');
}
export function example(S, W) { view(S, W, null, {see: 'strip', hall: [34, 12], shown: true}); }
export function view(S, W, ui, it) {
	const [c, r] = it.hall, T = [c - c % 10, r - r % 10]; W.room(c, r); W.done = 0;
	if (it.see === 'grow') { W.h = W.hall(c, r); W.frame(W.h); W.cam(c, r, {right: 3.6, fore: 3}); return true; }
	if (it.see === 'strip') { const h = W.h = W.hall(c, r, {cut: [c, 10], colors: [TENS, TENS, ONES, ONES]}).gap(0, 1.2); W.frame(h, 0, 1.2); W.cam(c, r, {fore: 1.8}); W.tags = [W.eq(`${c} × 10`, h.A.mid()), W.eq(`${c} × ${r - 10}`, h.C.mid())]; return true; }
	const h = W.h = W.hall(c, r, {cut: T, gap: 1.2, colors: it.see === 'zone' ? [GREY, GREY, ONES, GREY] : [TENS, GREY, GREY, ONES2]}); W.frame(h, 1.2); W.cam(c, r, {right: 2.2, fore: 1.8}); return true;
}
function explain(S, W, it, end) {
	const h = W.h; if (!h || !h.all[0].parent) return; const first = !W.done; W.done = 1;
	if (it.see === 'zone') { W.tag?.remove(); W.tag = W.eq(end ? `${h.C.c} × ${h.C.r} = ${h.C.c * h.C.r}` : `${h.C.c} × ${h.C.r}`, h.C.mid()); }
	else if (it.see === 'four' && first) { h.B.paint(TENS2); h.C.paint(ONES); for (const b of h.all) W.eq(`${b.c * b.r}`, b.mid()); S.sfx('tok'); }
	else if (it.see === 'strip' && end) { W.tags[0].set(W.K.ltr(`${h.c} × 10 = ${h.c * 10}`)); W.tags[1].set(W.K.ltr(`${h.c} × ${h.C.r} = ${h.c * h.C.r}`)); }
	else if (it.see === 'grow' && first) { const {c, r, x, z} = h; W.block(c, 1, NEW, x, z + r); W.block(1, r, NEW, x + c, z); W.block(1, 1, COL.yellow, x + c, z + r); W.K.label(`${c}`, [0, 1, z + r + 2.2], 'big'); W.K.label(`${r}`, [x + c + 2.2, 1, 0], 'big'); W.K.label('1', [x + c + 2, 1, z + r + 1.9], 'y big'); S.sfx('tok'); }
}
export function wrong(S, W, ui, it) { explain(S, W, it); } export function hint(S, W, ui, it) { if (it.see !== 'four') explain(S, W, it); } export function after(S, W, ui, it) { explain(S, W, it, true); }
export function end(S, W) { cover(S, W); }
// Counted from the seats that are really drawn: their places are read back from the matrices.
export function probe(S, W) {
	const r = [], {K} = W, {THREE} = S, m = new THREE.Matrix4(), p = new THREE.Vector3(), spots = (b) => Array.from({length: b.seats.count}, (_, i) => { b.seats.getMatrixAt(i, m); p.setFromMatrixPosition(m); return [b.position.x + p.x, b.position.z + p.z]; }), uniq = (L) => new Set(L.map((v) => v.toFixed(3))).size;
	for (const [c, n] of [[23, 14], [13, 12], [34, 12], [32, 14], [24, 13], [26, 13], [17, 15]]) {
		W.room(c, n); const h = W.hall(c, n, {cut: [c - c % 10, 10]}), all = h.all.flatMap(spots); let sum = 0; for (let i = 0; i < n; i++) sum += c;
		r.push([`${c}×${n} seats`, all.length, sum], [`${c}×${n} different places`, new Set(all.map((q) => q.map((v) => v.toFixed(3)).join())).size, sum], [`${c}×${n} seats in a row`, uniq(all.map((q) => q[0])), c], [`${c}×${n} rows`, uniq(all.map((q) => q[1])), n], [`${c}×${n} near the stage`, all.filter((q) => q[1] < h.z + 10).length, c * 10], [`${c}×${n} corner zone`, all.filter((q) => q[1] > h.z + 10 && q[0] > h.x + c - c % 10).length, (c % 10) * (n - 10)], [`${c}×${n} carpet width`, K.size(h.A.carpet)[0] + K.size(h.B.carpet)[0], c, 1e-5]);
	}
	view(S, W, null, {see: 'grow', hall: [23, 14]}); explain(S, W, {see: 'grow'}); let add = 0; S.scene.traverse((o) => { if (o.isInstancedMesh && o.geometry.parameters.height < 0.5) add += o.count; }); r.push(['hall after growing', add, 360]); return r;
}
