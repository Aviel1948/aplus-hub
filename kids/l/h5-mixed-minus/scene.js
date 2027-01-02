// h5-mixed-minus: a cheese stall. 1 unit = 10 cm, a cheese is a wheel of radius R. Every piece is a true sector: 360° / n.
// A stock = whole wheels in a grid of three columns, and the pieces after them. Yellow = on the stall, orange = what is taken.
import {makeKit, C as COL} from '../../js/kit.js';
import {mergeGeometries} from '../../vendor/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from '../../vendor/RoundedBoxGeometry.js';
const R = 1.5, TH = 0.62, STEP = 3.5, CHEESE = 0xffc955, RIND = 0xb5651d, INNER = 0xffd271, TAKE = 0xef7d22, NEW = 0xfff0a8;
const fr = (a, b) => `<span class="fr"><b>${a}</b><b>${b}</b></span>`, MX = (w, a, b) => `<bdi dir="ltr" class="m">${w || ''}${a ? fr(a, b) : ''}</bdi>`, EQ = (t) => `<bdi dir="ltr" class="m">${t}</bdi>`;
export const sky = {el: 56, az: -36, cover: 0.4, haze: 2.4};
export async function setup(S) {
	const K = makeKit(S), {THREE} = S, W = {K};
	const M = K.model, flat = (g) => (g.index ? g.toNonIndexed() : g), join = (gs) => { const g = mergeGeometries(gs.map(flat)); g.userData.keep = true; return g; }, soft = (w, h, d, x = 0, y = 0, z = 0, q = 0.02, n = 2) => new RoundedBoxGeometry(w, h, d, n, q).translate(x, y, z), turned = (pts, n = 56) => { const g = new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), n); g.userData.keep = true; return g; };
	// The stall: thick boards with open joints.
	const boards = join(Array.from({length: 46}, (_, i) => soft(160, 0.5, 2.56, 0, -0.34, (i - 20) * 2.6, 0.05)));
	// A linen cloth: a very slightly uneven sheet with a hem and two woven stripes.
	const sheet = (w, d, x, y, h) => { const g = new THREE.BoxGeometry(w, h, d, Math.max(2, Math.round(w * 6)), 1, 80), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const a = P.getX(i) + x, c = P.getZ(i); P.setXYZ(i, a + 0.05 * Math.sin(c * 1.3 + 1) * Math.min(1, Math.abs(a) / 6), P.getY(i) + y, c - 0.2 + 0.05 * Math.sin(a * 1.1) * Math.abs(c) / 5.2); } g.computeVertexNormals(); g.userData.keep = true; return g; };
	const linen = sheet(13, 10.4, 0, -0.055, 0.05), hem = join([sheet(0.05, 10.3, -6.38, -0.025, 0.02), sheet(0.05, 10.3, 6.38, -0.025, 0.02)]), stripe = join([-1, 1].flatMap((k) => [sheet(0.26, 10.36, k * 6.02, -0.027, 0.012), sheet(0.07, 10.36, k * 5.78, -0.027, 0.012)]));
	// Glass jars with a screw lid, and round loaves with a cracked, floured crust.
	const jar = turned([[0.001, 0], [0.92, 0], [1.03, 0.06], [1.06, 0.18], [1.06, 1.12], [1, 1.28], [0.86, 1.38], [0.86, 1.5]]), fill = turned([[0.001, 0.05], [0.95, 0.06], [1.0, 0.2], [1.0, 1.1], [0.9, 1.2], [0.001, 1.22]]), lid = (() => { const g = turned([[0.001, 1.72], [0.7, 1.72], [0.74, 1.75], [0.88, 1.75], [0.93, 1.71], [0.94, 1.45], [0.9, 1.43]].reverse(), 120), A = g.attributes.position; for (let i = 0; i < A.count; i++) { const x = A.getX(i), z = A.getZ(i), q = Math.hypot(x, z); if (q > 0.9 && A.getY(i) < 1.7) { const k = 1 + 0.012 * Math.sin(Math.atan2(z, x) * 40); A.setX(i, x * k); A.setZ(i, z * k); } } g.computeVertexNormals(); return g; })();
	const loaf = (() => { const g = new THREE.SphereGeometry(1, 140, 90), A = g.attributes.position, C = new Float32Array(A.count * 3), crust = new THREE.Color(0x9a5a22), pale = new THREE.Color(0xe2bd83), flour = new THREE.Color(0xe9dcc4), c = new THREE.Color(); for (let i = 0; i < A.count; i++) { const x = A.getX(i), y = A.getY(i), z = A.getZ(i), u = x * 1.7, cut = Math.min(...[-0.95, -0.32, 0.32, 0.95].map((q) => Math.abs(u - q - z * 0.55))), o = y > 0.25 ? Math.max(0, 1 - cut / 0.1) : 0, n = M.fbm(u * 2.2 + 3, z * 2.2 + y, 4); A.setXYZ(i, x * 1.7 * (1 + 0.04 * n), (y < 0 ? y * 0.45 : y * 0.72) * (1 + 0.08 * n) - o * 0.05, z * 0.9 * (1 + 0.05 * n)); c.copy(crust).lerp(pale, o).lerp(flour, y > 0.3 ? Math.max(0, n - 0.45) * 1.6 * (1 - o) : 0); [c.r, c.g, c.b].forEach((v, j) => { C[i * 3 + j] = v; }); } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeVertexNormals(); g.userData.keep = true; return g; })();
	const bladeG = (() => { const h = new THREE.Shape(); h.moveTo(-0.05, 0); h.lineTo(R + 0.34, 0); h.lineTo(R + 0.34, 0.5); h.lineTo(0.35, 0.5); h.quadraticCurveTo(0.02, 0.42, -0.05, 0); const g = new THREE.ExtrudeGeometry(h, {depth: 0.03, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 2, curveSegments: 16}).translate(0, 0, -0.015); g.userData.keep = true; return g; })(), gripG = soft(1.05, 0.3, 0.2, R + 0.82, 0.37, 0, 0.09, 4), rivets = join([0.5, 0.82, 1.14].map((d) => new THREE.CylinderGeometry(0.035, 0.035, 0.212, 16).rotateX(Math.PI / 2).translate(R + d, 0.37, 0))); gripG.userData.keep = true;
	W.room = () => { S.camera.near = 0.05; K.start(); S.scene.environmentIntensity = 0.36; W.did = null; K.mesh(boards, K.mat(0xa97446, {kind: 'wood'}), [0, 0, 0]); K.mesh(new THREE.PlaneGeometry(160, 124).rotateX(-Math.PI / 2), 0x2a1a10, [0, -0.3, 6], {shadow: false});
		K.mesh(linen, K.mat(0xf3e9d3, {kind: 'plaster', relief: 0.5}), [0, 0, 0]); K.mesh(hem, K.mat(0xd8d0bd, {kind: 'plaster'}), [0, 0, 0], {shadow: false}); K.mesh(stripe, K.mat(0x3f6a9c, {kind: 'plaster'}), [0, 0, 0], {shadow: false});
		for (const [x, z, c] of [[-10.4, -3.6, 0x5d7a2a], [-10.8, 0, 0x7a1f38], [-10.2, 3.5, 0xc78a1c], [10.6, -3.4, 0xa8431f], [10.3, 0.2, 0x5d7a2a]]) { K.mesh(fill, K.mat(c, {kind: 'food'}), [x, -0.08, z]); K.mesh(jar, K.glass(0xffffff, 0.22), [x, -0.09, z]).castShadow = false; K.mesh(lid, K.mat(0xc9a44c, {kind: 'metal'}), [x, -0.09, z]); }
		for (const [x, z, a] of [[10.8, 3.8, 0.5], [-14.4, 1, -0.3], [14.6, -1.5, 0.2]]) { const b = K.mesh(loaf, K.mat(0xffffff, {kind: 'food', vertexColors: true}), [x, 0.35, z]); b.rotation.y = a; } };
	// Straight from above with a slight tilt and almost no perspective, so equal pieces look equal.
	W.cam = (box = [[-5.5, 0, -5], [5.5, 0.7, 3.7]], sec = 0) => { S.camera.near = 8; return K.front(box, {dir: [0, 1, 0.3], sec}); };
	const sector = (n, i) => { const g = new THREE.Group(), a0 = Math.PI / 2 - 2 * Math.PI * (i + 1) / n, a1 = Math.PI / 2 - 2 * Math.PI * i / n, sh = new THREE.Shape(); if (n === 1) sh.absarc(0, 0, R, 0, 2 * Math.PI, false); else { sh.moveTo(0, 0); sh.absarc(0, 0, R, a0, a1, false); sh.lineTo(0, 0); }
		const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, {depth: TH, bevelEnabled: false, curveSegments: 72}), [K.mat(CHEESE, {kind: 'food'}), K.mat(INNER, {kind: 'food'})]); m.castShadow = m.receiveShadow = true; g.add(m);
		// The rind: a waxed rim with a rounded edge, closed at the two cuts.
		const t = TH + 0.02, prof = [[R - 0.06, 0], [R, 0], [R + 0.035, 0.02], [R + 0.05, 0.07], [R + 0.055, t / 2], [R + 0.05, t - 0.1], [R + 0.03, t - 0.035], [R - 0.01, t - 0.004], [R - 0.045, t], [R - 0.06, t - 0.015], [R - 0.06, 0]], da = n === 1 ? 2 * Math.PI : a1 - a0, parts = [new THREE.LatheGeometry(prof.map((q) => new THREE.Vector2(...q)), Math.max(12, Math.round(110 / n)), Math.PI / 2 + a0, da).toNonIndexed()];
		if (n > 1) { const face = new THREE.ShapeGeometry(new THREE.Shape(prof.map((q) => new THREE.Vector2(...q)))).toNonIndexed(); parts.push(face.clone().rotateY(a0), face.rotateY(a1)); }
		const r = new THREE.Mesh(mergeGeometries(parts).rotateX(Math.PI / 2), K.mat(RIND, {kind: 'food', roughness: 0.5, side: THREE.DoubleSide})); r.castShadow = true; r.receiveShadow = true; g.add(r);
		g.rotation.x = -Math.PI / 2; g.cheese = m; g.mid = (a0 + a1) / 2; g.n = n; return g; };
	// A wheel cut into n, only the first k pieces are there. w.gap(d) moves the pieces apart.
	W.wheel = (x, z, n, k = n) => { const w = K.group([x, 0, z]); w.n = n; w.at = [x, z]; w.pieces = Array.from({length: k}, (_, i) => { const p = sector(n, i); w.add(p); return p; }); w.gap = (d) => { if (n > 1) w.pieces.forEach((p) => { p.position.x = d * Math.cos(p.mid); p.position.z = -d * Math.sin(p.mid); }); }; w.gap(n > 1 ? 0.07 : 0); return w; };
	W.slot = (i, total) => { const c = i % 3, r = Math.floor(i / 3), rows = Math.ceil(total / 3); return [(c - 1) * STEP, (r - (rows - 1) / 2) * STEP]; };
	// w whole wheels and k/n of one more.
	W.stock = (w, k, n) => { const T = w + (k ? 1 : 0), s = {w, k, n, whole: [], part: null, cut: null}; for (let i = 0; i < w; i++) s.whole.push(W.wheel(...W.slot(i, T), 1)); if (k) s.part = W.wheel(...W.slot(w, T), n, k); W.s = s; return s; };
	W.tag = (t, cls = 'big') => { W.t?.remove(); W.t = K.label(t, [0, 0.4, -4.55], cls); return W.t; };
	// One whole is cut into n equal pieces, one cut after the other.
	W.cut = async (sec = 0.34) => {
		const s = W.s; if (s.cut) return; const o = s.whole.pop(), [x, z] = o.at, knife = K.group([x, 0, z]); K.mesh(bladeG, K.mat(0xdfe4e8, {kind: 'steel'}), [0, 0, 0], {parent: knife}); K.mesh(gripG, K.mat(0x5a3823, {kind: 'wood'}), [0, 0, 0], {parent: knife}); K.mesh(rivets, K.mat(0xc9a44c, {kind: 'metal'}), [0, 0, 0], {parent: knife}); s.cut = o; const c = W.wheel(x, z, s.n); c.visible = false; c.gap(0);
		for (let i = 0; i < s.n; i++) { knife.rotation.y = Math.PI / 2 - 2 * Math.PI * i / s.n; await S.anim(sec, (t) => { knife.position.y = TH + 1.3 * (1 - t); }); S.sfx('tok'); const a = knife.rotation.y; o.add(K.bar([0, TH + 0.03, 0], [R * Math.cos(a), TH + 0.03, -R * Math.sin(a)], 0x7a4a16, 0.03)); }
		K.drop(knife); K.drop(o); s.cut = c; c.visible = true; await S.anim(0.4, (t) => c.gap(0.16 * t)); };
	// Pieces that leave: first the ones that were loose, then from the wheel that was cut.
	W.pick = (w, k) => { const s = W.s, loose = [...(s.part?.pieces ?? []), ...(s.cut?.pieces.slice().reverse() ?? [])]; s.taken = [...s.whole.slice(0, w).map((o) => o.pieces[0]), ...loose.slice(0, k)]; s.left = {whole: s.whole.slice(w), loose: loose.slice(k)}; return s.taken; };
	W.take = async (w, k, {sec = 0.6, hold = 0.5} = {}) => { const T = W.pick(w, k); T.forEach((p) => [p.cheese.material].flat().forEach((m) => m.color.set(TAKE))); S.sfx('tok'); await S.anim(sec, (t) => T.forEach((p) => { p.position.y = 0.6 * t; })); await S.wait(hold); await S.anim(sec, (t) => T.forEach((p) => { p.position.y = 0.6 * (1 - t); p.children.forEach((m) => { m.castShadow = t < 0.5; }); K.alpha(p, 1 - 0.84 * t); })); };
	return W;
}
export function cover(S, W) { W.room(); W.stock(4, 1, 3); W.s.whole.pop().visible = false; W.s.cut = W.wheel(...W.slot(3, 5), 3); W.s.cut.gap(0.28); W.K.fit([[-5.2, 0, -3.6], [5.2, 0.9, 3.6]], {dir: [0.15, 1, 0.85]}); }
async function breaks(S, W) {
	W.room(); W.stock(4, 1, 3); W.cam(); W.tag(MX(4, 1, 3)); await S.wait(5.2); const o = W.K.label(`מבקשים ${MX(1, 2, 3)}`, [0, 0.4, 4.2], 'y'); W.cam([[-5.5, 0, -5], [5.5, 0.7, 4.5]], 0.5); await S.wait(3.4); await W.cut(0.5); S.sfx('tok'); await S.wait(0.5); W.tag(MX(3, 4, 3), 'y big'); await S.wait(2.6); await W.take(1, 2, {sec: 0.9, hold: 0.7}); o.remove(); await S.wait(0.3); W.tag(MX(2, 2, 3), 'y big'); S.sfx('tok');
}
async function back(S, W) {
	const {K} = W; W.room(); W.stock(3, 1, 3); W.cam(); await S.wait(3.2); W.tag(MX(3, 1, 3)); S.sfx('tok'); await S.wait(3.6); const add = W.wheel(...W.slot(4, 5), 1), [x, z] = W.slot(3, 5), two = W.wheel(x, z, 3); two.pieces.shift().visible = false; W.added = [add, two]; [...add.pieces, ...two.pieces].forEach((p) => p.cheese.material[0].color.set(NEW)); await S.anim(1.5, (t) => { add.position.set(add.at[0], 0, z + 7 * (1 - t)); two.position.set(x, 0, z + 7 * (1 - t)); }); S.sfx('tok'); W.tag(EQ(`3${fr(1, 3)} + 1${fr(2, 3)}`)); await S.wait(1.7);
	W.s.part.gap(0); two.gap(0); for (let i = 0; i < 5; i++) { const [a, b] = W.slot(i, 5); K.label(`${i + 1}`, [a, TH + 0.1, b], 'num'); S.sfx('tok'); await S.wait(0.3); } await S.wait(0.6); W.tag(EQ('5'), 'bad big'); K.label(`בהתחלה היו ${MX(4, 1, 3)}`, [0, 0.4, 4.2], 'y'); W.cam([[-5.5, 0, -5], [5.5, 0.7, 4.5]], 0.4);
}
export const teach = [breaks, back];
export function notes(S, W) { W.room(); W.stock(4, 1, 3); W.cam(); W.tag(MX(4, 1, 3)); W.s.whole.pop().visible = false; W.s.cut = W.wheel(...W.slot(3, 5), 3); W.s.cut.gap(0.16); W.tag(EQ(`4${fr(1, 3)} = 3${fr(4, 3)}`)); }
// [whole, k, n, taken whole, taken k, the result]
const SEE = {ex: [5, 1, 4, 2, 3, [2, 2]], p0: [4, 2, 5, 1, 3], p1: [3, 1, 4, 1, 3, [1, 2]], p1b: [4, 2, 5, 2, 4, [1, 3]]};
const open = (W, [w, k, n]) => { W.room(); W.stock(w, k, n); W.cam(); W.tag(MX(w, k, n)); W.did = {}; };
export function example(S, W) { open(W, SEE.ex); }
export function view(S, W, ui, it) { const P = SEE[it.see]; if (!P) return false; open(W, P); if (it.see === 'ex') { const s = W.s, o = s.whole.pop(); o.visible = false; s.cut = W.wheel(...o.at, 4); s.cut.gap(0.16); W.did.cut = Promise.resolve(); W.tag(MX(4, 5, 4)); } return true; }
// First the whole is broken; what leaves and what stays is shown only after the answer.
async function show(S, W, it, full) {
	if (it.flat || !W.did) return; const d = W.did, P = SEE[it.see], [w, k, n, tw, tk, res] = P, once = (x, f) => (d[x] ??= Promise.resolve(W.did === d ? f() : 0)); if (it.see === 'p0' && !full) return;
	await once('cut', () => W.cut(0.3)); if (!full) return; if (W.did !== d) return; if (!res) { once('tag', () => W.tag(MX(w - 1, k + n, n), 'y big')); return; } await once('take', () => W.take(tw, tk)); once('tag', () => W.tag(MX(...res, n), 'y big'));
}
export const hint = (S, W, ui, it) => show(S, W, it, false);
export const wrong = hint;
export const after = (S, W, ui, it) => show(S, W, it, true);
export function end(S, W) { cover(S, W); }
// Volumes of the real pieces, counted in wheels.
export function probe(S, W) {
	const {THREE} = S, r = [], vol = (m) => { m.updateWorldMatrix(true, true); const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, p = g.attributes.position, q = [0, 1, 2].map(() => new THREE.Vector3()); let v = 0; for (let i = 0; i < p.count; i += 3) { q.forEach((t, k) => t.fromBufferAttribute(p, i + k)); v += q[0].dot(q[1].clone().cross(q[2])) / 6; } return Math.abs(v); };
	W.room(); const one = vol(W.wheel(0, 0, 1).pieces[0].cheese), sum = (L) => L.reduce((a, p) => a + vol(p.cheese), 0) / one, all = () => { const s = W.s; return sum([...s.whole.map((o) => o.pieces[0]), ...(s.part?.pieces ?? []), ...(s.cut?.pieces ?? [])]); };
	for (const [name, [w, k, n, tw, tk, res]] of [['lesson', [4, 1, 3, 1, 2, [2, 2]]], ...Object.entries(SEE)]) { W.room(); W.stock(w, k, n); const before = all(); r.push([`${name} stock`, before, w + k / n, 2e-3]); W.cut(0); const s = W.s; if (!s.cut?.n || s.cut.n !== n) { const o = s.cut?.at ? s.cut : s.whole.pop(); s.cut = W.wheel(...o.at, n); } r.push([`${name} after the cut`, all(), before, 2e-3], [`${name} whole ones left`, s.whole.length, w - 1], [`${name} loose pieces`, (s.part?.pieces.length ?? 0) + s.cut.pieces.length, k + n]); if (!res) continue; const T = W.pick(tw, tk); r.push([`${name} taken`, sum(T), tw + tk / n, 2e-3], [`${name} stays`, s.left.whole.length + sum(s.left.loose), res[0] + res[1] / n, 2e-3], [`${name} loose stay`, s.left.loose.length, res[1]]); }
	return r;
}
