// h7-growing: a wooden shade frame that grows along the beach. 1 unit = 1 m, every beam spans one side of 2 m, standing in the plane z = 0.
// Blue = the first beam (stays), orange = a bundle that repeats, plain wood = not sorted yet. Dark pegs hold the corners, beams never touch, so they can be counted.
import {makeKit} from '../../js/kit.js';
const GHOST = 0x1b6b7d, WOOD = 0xab733c, FIRST = 0x1f6fd0, REP = 0xee7a1c, UPC = 0x8a63d2, LOWC = 0x2f9e6b, POST = 0xdb5585, A = 2, LEN = 1.72, R3 = Math.sqrt(3);
// Each frame: the beams that stand from the start, and the beams that cell number i adds. A beam = [x0, y0, x1, y1].
const TYPES = {
	row: {h: 2, first: [[0, 0, 0, 2]], add: (x) => [[x, 2, x + 2, 2], [x, 0, x + 2, 0], [x + 2, 0, x + 2, 2]], w: (n) => 2 * n},
	roof: {h: 2 + R3, first: [[0, 0, 0, 2]], add: (x) => [[x, 2, x + 2, 2], [x, 0, x + 2, 0], [x + 2, 0, x + 2, 2], [x, 2, x + 1, 2 + R3], [x + 1, 2 + R3, x + 2, 2]], w: (n) => 2 * n},
	tri: {h: R3, first: [[0, 0, 1, R3]], add: (x, i) => { const v = (j) => [j, j % 2 ? R3 : 0]; return [[...v(i + 1), ...v(i + 2)], [...v(i), ...v(i + 2)]]; }, w: (n) => n + 1},
	two: {h: 4, first: [[0, 0, 0, 2], [0, 2, 0, 4]], add: (x) => [[x, 0, x + 2, 0], [x, 2, x + 2, 2], [x, 4, x + 2, 4], [x + 2, 0, x + 2, 2], [x + 2, 2, x + 2, 4]], w: (n) => 2 * n},
};
export async function setup(S) {
	const K = makeKit(S), {THREE} = S, W = {K, S}; S.camera.near = 1; S.sun.castShadow = false;
	const beamGeo = () => K.roundGeo(LEN, 0.2, 0.2, 0.05), skin = Object.fromEntries([WOOD, FIRST, REP, UPC, LOWC, POST].map((c) => [c, K.mat(c, {roughness: 0.8})])), peg = new THREE.CylinderGeometry(0.1, 0.1, 0.3, 14);
	W.sea = () => {
		K.start(); W.tok = (W.tok ?? 0) + 1; W.R = null; K.ground(0xecd9ae, 900, -0.12); const sea = K.mesh(new THREE.PlaneGeometry(6000, 1500), K.mat(0x3f9fc4, {roughness: 0.5}), [0, -0.1, -780], {shadow: false}); sea.rotation.x = -Math.PI / 2; const foam = K.mesh(new THREE.PlaneGeometry(6000, 1.6), K.mat(0xf7fbfb), [0, -0.09, -29.6], {shadow: false}); foam.rotation.x = -Math.PI / 2;
		// A few umbrellas and a sail far behind the frame.
		for (const [x, z, c] of [[-9, -20, 0xd95f4b], [-5.5, -24, 0xf3c14b], [23.5, -22, 0x4a9d8f], [26, -19, 0xd95f4b], [33, -24, 0xf3c14b], [-17, -22, 0x4a9d8f]]) { K.cyl(0.05, 2.4, 0xf5efe2, [x, 1.1, z], {shadow: false}); const t = K.mesh(new THREE.ConeGeometry(1.5, 0.7, 10), K.mat(c, {flatShading: true}), [x, 2.5, z], {shadow: false}); t.rotation.y = 0.3; }
		for (const [x, z, s] of [[-24, -150, 0.3], [27, -210, 0.35]]) { K.box([7 * s, 1 * s, 2], 0xffffff, [x, 0.4, z], {shadow: false}); K.poly([[x - 2.6 * s, 1.2], [x + 2.4 * s, 1.2], [x + 0.2 * s, 9 * s]], 0xffffff, {z}); }
	};
	W.seq = () => { const my = W.tok, on = () => my === W.tok, hold = () => (on() ? undefined : new Promise(() => {})); return {on, wait: (s) => S.wait(s).then(hold), anim: (s, f) => S.anim(s, (t) => { if (on()) f(t); }).then(hold)}; };
	W.beam = ([a, b, c, d], parent, color = WOOD) => { const m = new THREE.Mesh(beamGeo(), skin[color]); m.position.set((a + c) / 2, (b + d) / 2, 0); m.rotation.z = Math.atan2(d - b, c - a); m.seg = [a, b, c, d]; m.castShadow = false; parent.add(m); return m; };
	W.paint = (list, c) => list.forEach((m) => { m.material = skin[c]; });
	// The frame: R.first = the beams that stay, R.cells[i] = the bundle of cell i + 1. spread() moves whole bundles apart.
	W.frame = (type, n, {pegs = true} = {}) => {
		const t = TYPES[type], root = K.group(), R = W.R = {type, n, root, h: t.h, w: t.w(n), gap: 0}, grp = (segs) => { const g = new THREE.Group(); root.add(g); g.beams = segs.map((s) => W.beam(s, g)); return g; };
		R.g0 = grp(t.first); R.first = R.g0.beams; R.cells = []; R.add = () => { const g = grp(t.add(2 * R.cells.length, R.cells.length)); R.cells.push(g); g.position.x = R.gap * R.cells.length; return g; }; for (let i = 0; i < n; i++) R.add();
		R.pegs = new THREE.Group(); root.add(R.pegs); R.peg = () => { R.pegs.clear(); if (!pegs || R.gap > 0.01) return; const seen = new Set(); for (const m of R.beams()) for (const [x, y] of [[m.seg[0], m.seg[1]], [m.seg[2], m.seg[3]]]) { const k = `${x.toFixed(2)},${y.toFixed(2)}`; if (seen.has(k)) continue; seen.add(k); const c = new THREE.Mesh(peg, W.pegMat); c.rotation.x = Math.PI / 2; c.position.set(x, y, 0); R.pegs.add(c); } };
		R.beams = () => [...R.first, ...R.cells.filter((g) => g.visible).flatMap((g) => g.beams)]; R.show = (k) => { R.cells.forEach((g, i) => { g.visible = i < k; }); R.peg(); };
		R.spread = (gap) => { R.gap = gap; R.cells.forEach((g, i) => { g.position.x = gap * (i + 1); }); R.peg(); }; R.color = () => { W.paint(R.first, FIRST); R.cells.forEach((g) => W.paint(g.beams, REP)); }; R.peg(); return R; };
	W.pegMat = K.mat(0x4a3527);
	W.cam = (x0, x1, y1, o = {}) => K.front([[x0, o.y0 ?? -0.5, 0], [x1, y1, 0.2]], {dir: [0, 0.035, 1], ...o});
	W.eq = (t, p, cls = 'big') => K.label(K.ltr(t), [p[0], p[1], 0.4], cls);
	// An empty place for a beam.
	W.slot = ([a, b, c, d]) => { const u = (c - a) / 2, v = (d - b) / 2, k = 0.12, g = K.dash([a + u * k, b + v * k, 0], [c - u * k, d - v * k, 0], GHOST, 0.07, 5); g.seg = [a, b, c, d]; return g; };
	W.handle = (w, hh, parent) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, hh, 0.6), new THREE.MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false})); parent.add(m); return m; };
	return W;
}
export function cover(S, W) { W.sea(); const R = W.frame('row', 4); R.color(); W.K.fit([[-0.6, 0, -0.5], [8.6, 2.6, 0.5]], {dir: [0.55, 0.22, 1]}); }
export async function hook(S, W) {
	W.sea(); const q = W.seq(), {K} = W, R = W.frame('row', 1); W.cam(-0.6, 20.6, 4.6); const l = K.label('4 קורות', [1.4, 3, 0.3], 'big'); await q.wait(5);
	for (const t of ['7 קורות', '10 קורות']) { const g = R.add(); g.position.y = 2.6; await q.anim(0.8, (k) => { g.position.y = 2.6 * (1 - k); }); R.peg(); S.sfx('tok'); l.set(t); l.pos.x = R.cells.length; await q.wait(1.5); }
	await q.wait(0.6); for (let i = 3; i < 10; i++) { TYPES.row.add(2 * i).forEach((s) => W.slot(s)); await q.wait(0.28); } K.label('10 תאים', [10, 3.6, 0.3], 'y big');
}
// The lab: 3 single beams, then a whole bundle, then find the beam that stays, then grow to 10.
export async function lab(S, W, ui) {
	const {K, C} = W, {THREE} = S; W.sea(); const q = W.seq(), R = W.frame('row', 1); W.cam(-0.5, 9.6, 3.1); const near = (p, s) => Math.hypot(p.x - (s[0] + s[2]) / 2, p.y - (s[1] + s[3]) / 2), count = (extra = 0) => ui.read([['תאים', `${R.cells.length}`], ['קורות', `${R.beams().length + extra}`]]);
	count(); ui.instr(C.lab.one.t, C.lab.one); let slots = TYPES.row.add(2).map((s) => W.slot(s)), put = 0; const rack = K.group(); for (const x of [7, 8.6]) K.box([0.14, 2.3, 0.3], 0x7d8798, [x, 1.05, -0.25], {parent: rack});
	const loose = [0.35, 1.1, 1.85].map((y) => { const g = K.group([7.8, y, 0.25]); W.beam([-1, 0, 1, 0], g); W.handle(2.3, 0.7, g); g.home = g.position.clone(); return g; });
	const place = async (g, s) => { g.done = true; slots = slots.filter((x) => x !== s); K.drop(s); const [a, b, c, d] = s.seg, p0 = g.position.clone(), r0 = g.rotation.z, r1 = Math.atan2(d - b, c - a); put++; count(put); S.sfx('lock'); await q.anim(0.25, (t) => { g.position.set(p0.x + ((a + c) / 2 - p0.x) * t, p0.y + ((b + d) / 2 - p0.y) * t, p0.z * (1 - t)); g.rotation.z = r0 + (r1 - r0) * t; }); };
	let off = new THREE.Vector3(); const best = (g) => slots.slice().sort((a, b) => near(g.position, a.seg) - near(g.position, b.seg))[0];
	let stop = ui.drag(() => loose.filter((g) => !g.done), {normal: [0, 0, 1], at: [0, 0, 0.25], start: (g, p) => { off.copy(g.position).sub(p); }, on: (p, p0, g) => { g.position.set(p.x + off.x, Math.max(-0.1, p.y + off.y), 0.4); const s = best(g); g.rotation.z = s && near(g.position, s.seg) < 1.3 ? Math.atan2(s.seg[3] - s.seg[1], s.seg[2] - s.seg[0]) : 0; },
		end: (g) => { const s = best(g); if (s && near(g.position, s.seg) < 1.3) place(g, s); else { const a = g.position.clone(); g.rotation.z = 0; q.anim(0.3, (t) => g.position.lerpVectors(a, g.home, t)); } }});
	await ui.until(() => put === 3, async () => { for (const g of loose) await place(g, best(g)); }); stop(); await q.wait(0.4); loose.forEach((g) => K.drop(g)); K.drop(rack); R.add(); R.peg(); count(); S.sfx('good'); await q.wait(0.9);
	// A whole bundle
	ui.instr(C.lab.two.t, C.lab.two); const ghosts = TYPES.row.add(4).map((s) => W.slot(s)), bun = K.group([7.2, 0, 0.25]); let in3 = false; TYPES.row.add(0).forEach((s) => W.beam(s, bun)); const hd = W.handle(2.5, 2.5, bun); hd.position.set(1, 1, 0); const settle = async () => { in3 = true; const a = bun.position.clone(), b = new THREE.Vector3(4, 0, 0); S.sfx('lock'); await q.anim(0.25, (t) => bun.position.lerpVectors(a, b, t)); K.drop(bun); ghosts.forEach((g) => K.drop(g)); R.add(); R.peg(); count(); S.sfx('good'); };
	stop = ui.drag([bun], {normal: [0, 0, 1], at: [0, 0, 0.25], start: (g, p) => { off.copy(g.position).sub(p); }, on: (p) => { if (!in3) bun.position.set(Math.max(3, p.x + off.x), Math.max(-0.2, p.y + off.y), 0.4); }, end: () => { if (in3) return; if (Math.hypot(bun.position.x - 4, bun.position.y) < 1.4) settle(); else { const a = bun.position.clone(), b = new THREE.Vector3(7.2, 0, 0.25); q.anim(0.3, (t) => bun.position.lerpVectors(a, b, t)); } }});
	await ui.until(() => in3, settle); stop(); await q.wait(1.2);
	// Which beam belongs to no bundle?
	ui.instr(C.lab.odd.t, C.lab.odd); await q.anim(0.7, (t) => R.spread(0.7 * t)); const L = R.cells.map((g, i) => K.label('3', [g.position.x + 2 * i + 1, 1, 0.3])); L.forEach((l) => l.hide()); let odd = false; const big = [...R.cells.map((g, i) => { const m = W.handle(2.3, 2.5, g); m.position.set(2 * i + 1, 1, 0); m.cell = g; m.i = i; return m; }), (() => { const m = W.handle(1, 2.6, R.g0); m.position.set(-0.2, 1, 0.1); return m; })()];
	const hit = (m) => { if (m.cell) { W.paint(m.cell.beams, REP); L[m.i].hide(false); S.sfx('tok'); } else if (!odd) { odd = true; W.paint(R.first, FIRST); R.cells.forEach((g) => W.paint(g.beams, REP)); L.forEach((l) => l.hide(false)); S.sfx('good'); } };
	stop = ui.tap(big, hit); await ui.until(() => odd, () => hit(big[3])); stop(); big.forEach((m) => m.removeFromParent()); const one = K.label('1', [0, 2.75, 0.3], 'y'); await q.wait(1.8); one.remove(); L.forEach((l) => l.remove()); await q.anim(0.6, (t) => R.spread(0.7 * (1 - t))); R.spread(0);
	// Grow to 10
	ui.instr(C.lab.far.t, C.lab.far); for (let i = 3; i < 10; i++) R.add(); R.color(); R.show(3); let n = 3, l = null; const draw = (v) => { n = v; R.show(n); l?.remove(); l = W.eq(`3 · ${n} + 1 = ${3 * n + 1}`, [10, 3.4], n === 10 ? 'y big' : 'big'); ui.read([['חבילות של 3', `${n}`], ['הקורה הראשונה', '1'], ['ביחד', `${R.beams().length}`, n === 10]]); };
	await W.cam(-0.6, 20.6, 4.3, {sec: 0.9}); const sl = ui.slider({label: 'מספר המבנה', min: 1, max: 10, value: 3, onInput: draw}); await ui.until(() => n === 10, () => sl.set(10)); sl.lock(); S.sfx('good'); await q.wait(0.6); await ui.button('מה גילינו?');
}
async function repeat(S, W) {
	W.sea(); const q = W.seq(), {K} = W, R = W.frame('row', 4); W.cam(-0.6, 11.6, 4.3); await q.wait(1.2); await q.anim(0.9, (t) => R.spread(0.8 * t)); for (const [i, g] of R.cells.entries()) { W.paint(g.beams, REP); K.label('3', [g.position.x + 2 * i + 1, 1, 0.3]); S.sfx('tok'); await q.wait(0.6); } await q.wait(0.9); W.paint(R.first, FIRST); K.label('1', [0, 2.75, 0.3], 'y'); S.sfx('tok'); await q.wait(3.4); W.eq('3 · 4 + 1 = 13', [5.6, 3.6], 'y big');
}
// The same rule for any place: 4, 10, and then a frame of 100 cells that runs along the whole beach.
async function anyN(S, W) {
	W.sea(); const q = W.seq(), {K} = W, R = W.frame('row', 10); R.color(); R.show(4); W.cam(-0.6, 20.6, 4.6); const l = W.eq('3 · 4 + 1', [10, 3.6]); await q.wait(1.6); for (let i = 5; i <= 10; i++) { R.show(i); l.set(K.ltr(`3 · ${i} + 1`)); await q.wait(0.28); } await q.wait(0.9); l.set(K.ltr('3 · n + 1')); S.sfx('tok'); await q.wait(3); l.set(K.ltr('3n + 1')); l.el.classList.add('y'); await q.wait(3.4);
	l.remove(); K.drop(R.root); S.camera.fov = 40; const far = W.R = W.frame('row', 100, {pegs: false}); far.color(); await K.fit([[-1, 0, -1], [26, 5, 1]], {dir: [-1, 0.24, 0.42]}); W.eq('3 · 100 + 1 = 301', [3, 4.1], 'y big');
}
// Another way to count the same beams: top, bottom, posts.
async function twoWays(S, W) {
	W.sea(); const q = W.seq(), {K} = W, n = 4, R = W.frame('row', n); R.root.position.y = 0.9; W.cam(-1, 10.6, 6.2, {y0: -0.4}); await q.wait(1.4); R.pegs.visible = false; const by = (i) => R.cells.map((g) => g.beams[i]), top = by(0), low = by(1), post = [...R.first, ...by(2)], y = [top, low].map((a) => a[0].position.y); W.split = {top, low, post};
	W.paint(top, UPC); await q.anim(0.8, (t) => top.forEach((m) => { m.position.y = y[0] + 0.7 * t; })); S.sfx('tok'); K.label('4', [9.2, 3.6, 0.3]); await q.wait(0.9); W.paint(low, LOWC); await q.anim(0.8, (t) => low.forEach((m) => { m.position.y = y[1] - 0.7 * t; })); S.sfx('tok'); K.label('4', [9.2, 0.2, 0.3]); await q.wait(0.9); W.paint(post, POST); K.label('5', [9.2, 1.9, 0.3]); S.sfx('tok'); await q.wait(1.2);
	const l = W.eq('4 + 4 + 5 = 13', [4, 5.2]); await q.wait(2.6); l.set(K.ltr('n + n + (n + 1) = 3n + 1')); l.el.classList.add('y');
}
export const teach = [repeat, anyN, twoWays];
export function notes(S, W) { W.sea(); const R = W.frame('row', 3); R.color(); W.cam(-0.6, 6.6, 3); }
const pose = (W, type, n) => { W.sea(); const R = W.frame(type, n), d = R.n * 0.8; W.cam(-0.7, R.w + d + 0.5, R.h + 1.9); return R; };
export function example(S, W) { pose(W, 'roof', 3); }
export function view(S, W, ui, it) { pose(W, it.see, it.n ?? 3); return true; }
// Help and mistakes: the bundles move apart. After the answer: how many in each, and what stood there first.
const apart = async (S, W) => { const R = W.R, q = W.seq(); R.color(); if (R.gap < 0.1) await q.anim(0.9, (t) => R.spread(0.8 * t)); };
export async function hint(S, W, ui, it) { if (it.flat) return; await apart(S, W); }
export async function wrong(S, W, ui, it) { if (it.flat) return; await apart(S, W); }
export async function after(S, W, ui, it) { if (it.flat) return; const R = W.R; await apart(S, W); if (R.done) return; R.done = true; const {K} = W; R.cells.forEach((g) => { const b = new S.THREE.Box3().setFromObject(g); K.label(`${g.beams.length}`, [(b.min.x + b.max.x) / 2, R.type === 'two' ? 3 : R.type === 'tri' ? R3 + 0.6 : 1, 0.3]); }); K.label(`${R.first.length}`, [R.type === 'tri' ? 0 : 0, R.type === 'tri' ? R3 + 0.6 : R.type === 'two' ? 4.8 : 2.75, 0.3], 'y'); }
export function end(S, W) { cover(S, W); }
export async function probe(S, W) {
	const r = [], ends = (R) => { R.root.updateWorldMatrix(true, true); return R.beams().map((m) => { const d = new S.THREE.Vector3(A / 2, 0, 0).applyQuaternion(m.getWorldQuaternion(new S.THREE.Quaternion())), p = m.getWorldPosition(new S.THREE.Vector3()); return [p.clone().sub(d), p.clone().add(d)].map((v) => `${v.x.toFixed(2)},${v.y.toFixed(2)}`).sort().join('|').replace(/-0\.00/g, '0.00'); }); };
	// Beams that are really there and lie in different places.
	const n = (t, k) => { W.sea(); return new Set(ends(W.frame(t, k))).size; };
	for (const [t, k, want] of [['row', 1, 4], ['row', 2, 7], ['row', 3, 10], ['row', 6, 19], ['row', 10, 31], ['row', 100, 301], ['roof', 1, 6], ['roof', 3, 16], ['roof', 10, 51], ['tri', 1, 3], ['tri', 2, 5], ['tri', 3, 7], ['two', 1, 7], ['two', 3, 17], ['two', 10, 52]]) r.push([`${t} ${k}`, n(t, k), want]);
	W.sea(); let R = W.frame('two', 3); const pts = new Set(ends(R).flatMap((e) => e.split('|'))); r.push(['two floors: corners', pts.size, 12]); W.sea(); R = W.frame('tri', 3); r.push(['all beams equal', Math.max(...R.beams().map((m) => Math.hypot(m.seg[2] - m.seg[0], m.seg[3] - m.seg[1]))) - 2, 0, 1e-9]);
	await twoWays(S, W); const s = W.split; r.push(['top', s.top.filter((m) => m.position.y > 2.5).length, 4], ['bottom', s.low.filter((m) => m.position.y < -0.5).length, 4], ['posts', s.post.length, 5]); return r;
}
