// h9-rectangle: a yard where a wooden play house is built. One unit = 10 cm. Lengths are measured from bolt to bolt, along the middle of the beams.
// The frame is a real hinged parallelogram: the corners are worked out from one angle, and every length on a label is the distance between two corners.
// Blue = top and bottom, green = the two sides, orange = the diagonal AC, violet = the diagonal BD. A top left, B top right, C bottom right, D bottom left.
import {makeKit, C as COL} from '../../js/kit.js';
const BL = 0x3f84d6, GR = 0x3c9a72, OR = 0xef7d22, VI = 0x8a4fd0, rad = Math.PI / 180, dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
export async function setup(S) {
	const K = makeKit(S), {THREE} = S, W = {K, tok: 0};
	Object.assign(S.sun.shadow.camera, {left: -22, right: 22, top: 22, bottom: -22, far: 90}); S.sun.position.set(10, 30, 24); S.sun.shadow.camera.updateProjectionMatrix(); S.sun.shadow.normalBias = 0.05;
	W.live = () => { const t = W.tok; return () => W.tok === t; };
	W.room = () => { K.start(); W.tok++; W.done = W.shown = false; W.q = null; K.sky('#a8cdea', '#eef6f2'); K.ground(0x9cc58a, 500); K.box([44, 0.3, 11], 0xd6d2c8, [0, -0.44, 0.5]);
		// The play house: pale boards, a roof, two round windows far from the middle.
		for (let i = 0; i < 9; i++) K.box([38, 1.28, 0.5], i % 2 ? 0xf1e9d8 : 0xe9dfca, [0, 0.35 + i * 1.3, -6]); const roof = K.poly([[-21, 0], [21, 0], [15, 5], [-15, 5]], K.mat(0xc9705a), {depth: 1}); roof.position.set(0, 11.5, -6.4);
		for (const s of [-1, 1]) { K.cyl(1.5, 0.4, 0xffffff, [s * 15.6, 7.6, -5.6]).rotation.x = Math.PI / 2; K.cyl(1.2, 0.42, 0x8fb9d6, [s * 15.6, 7.6, -5.55]).rotation.x = Math.PI / 2; }
		for (const [x, s] of [[-31, 6], [30, 7], [40, 5]]) K.tree(x, -16, s); for (let x = -48; x <= 48; x += 3) if (Math.abs(x) > 20) K.box([0.5, 6, 0.4], 0xd9b98c, [x, 2.6, -11]); for (const s of [-1, 1]) for (const y of [1.6, 4.2]) K.box([33, 0.5, 0.3], 0xcfae80, [s * 36.5, y, -11.3]);
		K.box([3.4, 1.6, 2], 0xd9653f, [-15.5, 0.5, 1]); K.box([1.8, 0.3, 0.4], 0x3a3f4d, [-15.5, 1.55, 1]); };
	// Four beams and two tapes between four corners. set(P) moves all of them; nothing keeps its own length.
	W.quad = (P, {beams = true, tapes = true} = {}) => { const g = K.group(), r = {g, P: {...P}, sides: {}, tape: {}, tags: {}}, beam = (c) => K.box([1, 0.5, 0.5], c, [0, 0, 0], {parent: g}), tape = (c, z) => { const m = K.box([1, 0.17, 0.05], K.mat(c, {roughness: 0.5}), [0, 0, z], {parent: g, shadow: false}); return m; };
		for (const [n, c] of [['AB', BL], ['CD', BL], ['AD', GR], ['BC', GR]]) { r.sides[n] = beam(c); r.sides[n].visible = beams; } r.tape.AC = tape(OR, 0.42); r.tape.BD = tape(VI, 0.5); for (const n of ['AC', 'BD']) r.tape[n].visible = tapes; r.bolts = Object.fromEntries(['A', 'B', 'C', 'D'].map((n) => { const b = K.cyl(0.3, 0.72, 0x59627a, [0, 0, 0], {parent: g}); b.rotation.x = Math.PI / 2; return [n, b]; }));
		const lay = (m, [x, y], [u, v], z) => { m.scale.x = Math.hypot(u - x, v - y); m.position.set((x + u) / 2, (y + v) / 2, z); m.rotation.z = Math.atan2(v - y, u - x); };
		r.len = (n) => dist(r.P[n[0]], r.P[n[1]]); r.set = (Q) => { Object.assign(r.P, Q); for (const [n, m] of Object.entries(r.sides)) lay(m, r.P[n[0]], r.P[n[1]], 0); lay(r.tape.AC, r.P.A, r.P.C, 0.42); lay(r.tape.BD, r.P.B, r.P.D, 0.5); for (const [n, b] of Object.entries(r.bolts)) b.position.set(...r.P[n], 0.05); for (const n in r.tags) r.place(n); };
		// Tags: sides outside the frame, diagonals near their upper end, so the two never meet.
		r.place = (n) => { const t = r.tags[n], a = r.P[n[0]], b = r.P[n[1]], k = n.length < 2 ? 0 : t.k; if (n.length < 2) { const s = n === 'A' || n === 'D' ? -1 : 1, v = n === 'A' || n === 'B' ? 1 : -1; t.pos.set(a[0] + s * 0.95, a[1] + v * 0.75, 0.3); return; } const o = {AB: [0, 1.05], CD: [0, -1.05], AD: [-1.5, 0], BC: [1.5, 0]}[n] ?? [0, 0]; t.pos.set(a[0] + (b[0] - a[0]) * k + o[0], a[1] + (b[1] - a[1]) * k + o[1], 0.7); if (t.auto) t.el.textContent = `${Math.round(r.len(n) * 10)}`; };
		r.tag = (n, text = null, cls = '') => { r.tags[n]?.remove(); const t = K.label(text ?? '', [0, 0, 0], cls); t.auto = text == null; t.k = n === 'AC' || n === 'BD' ? r.k ?? 0.27 : 0.5; r.tags[n] = t; r.place(n); return t; }; r.set({}); return r; };
	// The frame: bottom DC fixed, width w, side h, angle t at D in degrees.
	W.at = (w, h, t) => { const u = h * Math.cos(t * rad), v = h * Math.sin(t * rad); return {D: [-w / 2, 0], C: [w / 2, 0], A: [-w / 2 + u, v], B: [w / 2 + u, v]}; };
	W.frame = (w, h, t, o) => { const q = W.q = W.quad(W.at(w, h, t), o); q.w = w; q.h = h; q.t = t; q.turn = (a) => { q.t = a; q.set(W.at(w, h, a)); }; q.swing = async (to, sec = 1) => { const a = q.t, ok = W.live(); await S.anim(sec, (k) => { if (ok()) q.turn(a + (to - a) * k); }); return ok(); }; return q; };
	W.trap = (o) => { const q = W.q = W.quad({D: [-5.5, 0], C: [5.5, 0], B: [2.5, 6], A: [-2.5, 6]}, o); q.k = 0.7; return q; };
	W.corners = (q = W.q, list = 'DC', s = 0.9) => { for (const n of list) { const p = q.P[n], sx = n === 'D' || n === 'A' ? 1 : -1, sy = n === 'D' || n === 'C' ? 1 : -1; q.marks = [...(q.marks ?? []), K.right([p[0] + sx * 0.25, p[1] + sy * 0.25, 0.6], [sx, 0, 0], [0, sy, 0], s, COL.ink, 0.06)]; } };
	// Straight from the front, a little from above. Room is kept for a frame that leans to both sides.
	W.face = (x, y, o = {}) => K.front([[-x, -1.9, 0], [x, y, 0]], {dir: [0, 0.07, 1], ...o});
	W.names = (q = W.q) => { for (const n of 'ABCD') q.tag(n, n, 'plain big'); };
	return W;
}
export function cover(S, W) { W.room(); const q = W.frame(6, 8, 79); q.tag('AC'); q.tag('BD'); W.K.fit([[-5.5, -0.6, -1], [6.5, 9.5, 1]], {dir: [0.4, 0.22, 1]}); W.K.person(-9.5, -3, 13, 0xef7d22); }
export async function hook(S, W) {
	W.room(); const q = W.frame(6, 8, 86, {tapes: false}); W.K.fit([[-7, -1.6, -1], [9, 11, 1]], {dir: [0.1, 0.1, 1]}); W.K.person(8.2, -2.5, 13, 0x2f7fe0); await S.wait(3.6); q.tag('AB', null, 'big'); S.sfx('tok'); await S.wait(0.9); q.tag('CD', null, 'big'); S.sfx('tok'); await S.wait(1.8); q.tag('AD', null, 'big'); S.sfx('tok'); await S.wait(0.9); q.tag('BC', null, 'big'); S.sfx('tok'); await S.wait(1.8); for (const t of Object.values(q.tags)) t.el.classList.add('y');
}
export async function lab(S, W, ui) {
	const {K, C} = W; W.room(); const q = W.frame(6, 8, 80); W.face(9, 9.6); for (const n of ['AB', 'CD', 'AD', 'BC']) q.tag(n); q.tag('AC', null, 'big'); q.tag('BD', null, 'big');
	const hit = K.box([1, 8, 1.4], K.glass(0xffffff, 0.001), [0, 0, 0.2], {shadow: false}), cm = (n) => `${Math.round(q.len(n) * 10)}`, tell = () => { const e = q.t === 90; ui.read([['צלעות', `${cm('AB')}, ${cm('CD')}, ${cm('AD')}, ${cm('BC')}`], ['אלכסון כתום', cm('AC'), e], ['אלכסון סגול', cm('BD'), e]]); hit.position.set((q.P.A[0] + q.P.C[0]) / 2, 4, 0.2); hit.scale.x = 7.5; };
	const grips = ['A', 'B'].map((n) => { const b = K.ball(0.42, COL.yellow, [0, 0, 0.7], {parent: q.g}); b.n = n; return b; }), lay = (t) => { q.turn(t); grips.forEach((b) => b.position.set(...q.P[b.n], 0.7)); tell(); }; lay(80); hit.renderOrder = 9;
	let low = 80, high = 80, x0 = 0; const on = (p) => { let t = Math.round(Math.acos(Math.max(-0.64, Math.min(0.64, (p.x - x0) / 8))) / rad); if (Math.abs(t - 90) <= 2) t = 90; if (t !== q.t) { if (t === 90) S.sfx('tok'); lay(t); } low = Math.min(low, t); high = Math.max(high, t); }, start = (_, p) => { x0 = p.x - 8 * Math.cos(q.t * rad); }, drag = () => ui.drag([hit, ...grips], {normal: [0, 0, 1], at: [0, 0, 0.5], start, on});
	ui.instr(C.lab.push.t, C.lab.push); let stop = drag(); await ui.until(() => low <= 58 || high >= 122, async () => { await S.anim(0.5, (k) => lay(Math.round(80 - 24 * k))); low = 56; }); await S.wait(0.5); S.sfx('good');
	ui.instr(C.lab.equal.t, C.lab.equal); let since = 0; await ui.until(() => { if (q.t !== 90) { since = 0; return false; } since ||= performance.now(); return S.fast || performance.now() - since > 700; }, () => lay(90)); stop(); grips.forEach((b) => { b.visible = false; }); lay(90); W.corners(q, 'ABCD'); S.sfx('good'); await S.wait(0.5); await ui.button('ממשיכים');
	// The second frame: equal diagonals, and not a rectangle.
	W.room(); const z = W.trap(); W.face(9, 8.2); const seen = {}, show = (n) => { if (seen[n]) return; seen[n] = true; K.alpha(z.tape[n], 1); z.tag(n, null, 'big'); S.sfx('tok'); read(); }, name = {AC: 'אלכסון כתום', BD: 'אלכסון סגול'}, read = () => ui.read(['AC', 'BD'].map((n) => [name[n], seen[n] ? `${Math.round(z.len(n) * 10)}` : '?', seen.AC && seen.BD])); read();
	const pads = ['AC', 'BD'].map((n) => { K.alpha(z.tape[n], 0.45); const a = z.P[n[0]], b = z.P[n[1]], m = K.box([dist(a, b), 1.5, 0.3], K.glass(0xffffff, 0.001), [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, n === 'AC' ? 0.9 : 0.8], {shadow: false}); m.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]); m.n = n; m.renderOrder = 9; return m; });
	ui.instr(C.lab.tape.t, C.lab.tape); stop = ui.tap(() => pads.filter((p) => !seen[p.n]), (p) => show(p.n)); await ui.until(() => seen.AC && seen.BD, () => { show('AC'); show('BD'); }); stop(); S.sfx('good'); ui.instr(C.lab.end.t, C.lab.end); await S.wait(1.6); z.tag('AB'); z.tag('CD'); await ui.button('מה גילינו?');
}
async function sway(S, W) {
	W.room(); const q = W.frame(6, 8, 90); W.face(9, 9.6); for (const n of ['AB', 'CD', 'AD', 'BC']) q.tag(n, null, 'big'); await S.wait(3); q.tag('AC'); q.tag('BD'); await q.swing(62, 2); await S.wait(0.8); await q.swing(118, 2.6); await S.wait(0.8); await q.swing(72, 1.8);
}
// Triangle ADC is turned over about the upright middle line and lands on triangle BCD.
async function flip(S, W) {
	const {K} = W; W.room(); const q = W.frame(6, 8, 90); W.face(8, 9.8); W.names(); await S.wait(1); const T = (L, c) => K.poly([...L].map((n) => q.P[n]), K.glass(c, 0.55), {z: 1.1}), a = T('ADC', OR), b = T('BCD', VI); S.sfx('tok'); await S.wait(2); const base = K.add(K.bar([...q.P.D, 1.3], [...q.P.C, 1.3], COL.ink, 0.13)); await S.wait(2); const s = ['AD', 'BC'].map((n) => K.add(K.bar([...q.P[n[0]], 1.3], [...q.P[n[1]], 1.3], COL.ink, 0.13))); await S.wait(3.2); K.drop(base); s.forEach((x) => K.drop(x));
	a.position.z = 0; const piv = K.group([0, 0, 1.5]); piv.add(a); W.flip = piv; await S.anim(2.2, (t) => { piv.rotation.y = Math.PI * t; piv.position.z = 1.5 + 2 * Math.sin(Math.PI * t); }); S.sfx('tok'); await S.wait(1.6); K.drop(b); await S.anim(0.6, (t) => { a.material.opacity = 0.55 * (1 - t); }); K.drop(piv); W.corners(q, 'DC'); K.label('90°', [q.P.D[0] + 1.9, 1.3, 0.7], 'y'); K.label('90°', [q.P.C[0] - 1.9, 1.3, 0.7], 'y'); S.sfx('good');
}
async function slant(S, W) { W.room(); const z = W.trap(); W.face(8, 8.2); await S.wait(1); z.tag('AC', null, 'big'); await S.wait(0.5); z.tag('BD', null, 'big'); await S.wait(2); z.tag('AB', null, 'y big'); await S.wait(0.8); z.tag('CD', null, 'y big'); await S.wait(1); }
export const teach = [sway, flip, slant];
export function notes(S, W) { W.room(); const q = W.frame(6, 8, 90); W.face(6, 9.6); W.names(); W.corners(q, 'D'); }
export function example(S, W) { W.room(); const q = W.frame(6, 8, 90); W.face(6.4, 9.8); W.names(); for (const [n, t] of [['AB', '6'], ['CD', '6'], ['AD', '8'], ['BC', '8'], ['AC', '10'], ['BD', '10']]) q.tag(n, t); }
export function view(S, W, ui, it) {
	if (it.see === 'proof') { example(S, W); return true; } W.room();
	if (it.see === 'cross') { const z = W.trap({beams: false}); W.face(7, 8.2); z.tag('AC', null, 'big'); z.tag('BD', null, 'big'); return true; }
	const [w, h] = it.d, q = W.frame(w, h, it.t0), m = h * Math.cos(it.t0 * rad); W.face(w / 2 + m + 2.2, h + 1.9); if (it.see === 'window') { for (const n of ['AB', 'CD', 'AD', 'BC']) q.tag(n); } else { W.names(); q.tag('AC', W.K.ltr('4x − 3'), 'big'); q.tag('BD', W.K.ltr('2x + 7'), 'big'); } return true;
}
// A hint or a mistake: the frame is pushed upright. The answer itself is added only afterwards.
async function upright(S, W, it) { if (W.shown || it.flat) return; W.shown = true; const q = W.q; if (it.see === 'cross') { for (const n of ['CD', 'AB', 'AD', 'BC']) q.sides[n].visible = true; S.sfx('tok'); return; } if (it.see === 'proof') { W.corners(q, 'ABCD'); return; } if (await q.swing(90, 1.2)) { W.corners(q, it.see === 'window' ? 'DC' : 'ABCD'); S.sfx('tok'); } }
export function hint(S, W, ui, it) { return upright(S, W, it); }
export function wrong(S, W, ui, it) { return upright(S, W, it); }
export async function after(S, W, ui, it) { if (it.flat || W.done) return; W.done = true; const ok = W.live(), q = W.q; if (!W.shown) await upright(S, W, it); else await S.wait(0.1); if (!ok()) return; if (it.see === 'window') { q.tag('AC', null, 'y big'); q.tag('BD', null, 'y big'); } if (it.see === 'algebra') { q.tag('AC', '17', 'y big'); q.tag('BD', '17', 'y big'); } if (it.see === 'cross') { q.tag('AB', null, 'bad'); q.tag('CD', null, 'bad'); } }
export function end(S, W) { cover(S, W); }
export function probe(S, W) {
	const r = [], {K} = W, v = new S.THREE.Vector3(), pos = (q, n) => { q.g.updateWorldMatrix(true, true); return q.bolts[n].getWorldPosition(v).toArray(); }, real = (q, a, b) => { const p = pos(q, a), s = pos(q, b); return +dist(p, s).toFixed(4); }, mesh = (m) => +m.scale.x.toFixed(4), angle = (q) => { const a = pos(q, 'A'), d = pos(q, 'D'), c = pos(q, 'C'); return +((Math.atan2(a[1] - d[1], a[0] - d[0]) - Math.atan2(c[1] - d[1], c[0] - d[0])) / rad).toFixed(3); };
	W.room(); const q = W.frame(6, 8, 80); for (const t of [56, 74, 90, 105, 124]) { q.turn(t); r.push([`${t}: top`, real(q, 'A', 'B'), 6, 1e-3], [`${t}: bottom`, real(q, 'C', 'D'), 6, 1e-3], [`${t}: left`, real(q, 'A', 'D'), 8, 1e-3], [`${t}: right beam`, mesh(q.sides.BC), 8, 1e-3], [`${t}: angle`, angle(q), t, 1e-2], [`${t}: squares of the diagonals`, +(mesh(q.tape.AC) ** 2 + mesh(q.tape.BD) ** 2).toFixed(2), 200, 0.02]); }
	q.turn(90); r.push(['upright: AC', mesh(q.tape.AC), 10, 1e-3], ['upright: BD', mesh(q.tape.BD), 10, 1e-3]); q.turn(89); r.push(['one degree off: labels differ', Math.round(q.len('AC') * 10) !== Math.round(q.len('BD') * 10), true]);
	const z = W.trap(); r.push(['trapezoid AC', mesh(z.tape.AC), 10, 1e-3], ['trapezoid BD', mesh(z.tape.BD), 10, 1e-3], ['trapezoid top', real(z, 'A', 'B'), 5, 1e-3], ['trapezoid bottom', real(z, 'C', 'D'), 11, 1e-3], ['trapezoid sides equal', +(real(z, 'A', 'D') - real(z, 'B', 'C')).toFixed(4), 0]);
	r.push(['window', +W.frame(9, 12, 90).len('AC').toFixed(4), 15], ['17', +W.frame(15, 8, 90).len('BD').toFixed(4), 17]); return r;
}
