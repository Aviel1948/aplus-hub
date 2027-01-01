// h5-mixed-minus: a cheese stall. 1 unit = 10 cm, a cheese is a wheel of radius R. Every piece is a true sector: 360° / n.
// A stock = whole wheels in a grid of three columns, and the pieces after them. Yellow = on the stall, orange = what is taken.
import {makeKit, C as COL} from '../../js/kit.js';
const R = 1.5, TH = 0.62, STEP = 3.5, CHEESE = 0xffd163, RIND = 0xc97f2a, INNER = 0xf3b942, TAKE = 0xef7d22, NEW = 0xfff0a8;
const fr = (a, b) => `<span class="fr"><b>${a}</b><b>${b}</b></span>`, MX = (w, a, b) => `<bdi dir="ltr" class="m">${w || ''}${a ? fr(a, b) : ''}</bdi>`, EQ = (t) => `<bdi dir="ltr" class="m">${t}</bdi>`;
export async function setup(S) {
	const K = makeKit(S), {THREE} = S, W = {K};
	Object.assign(S.sun.shadow.camera, {left: -16, right: 16, top: 16, bottom: -16, far: 60}); S.sun.position.set(-5, 15, 5); S.sun.shadow.camera.updateProjectionMatrix();
	const wood = S.woodTexture('#b9794a', 4);
	W.room = () => { S.camera.near = 0.05; K.start(); W.did = null; K.box([160, 0.5, 120], K.mat(0xffffff, {map: wood}), [0, -0.34, 0]);
		// A linen cloth under the cheese, jars, bread and a striped awning edge around it.
		K.box([13, 0.06, 10.4], 0xf7f3ea, [0, -0.05, -0.2], {shadow: false}); for (const x of [-6.2, 6.2]) K.box([0.28, 0.07, 10.4], 0x5c86b5, [x, -0.045, -0.2], {shadow: false});
		for (const [x, z, c] of [[-10.4, -3.6, 0x6f8f3a], [-10.8, 0, 0x8a3b55], [-10.2, 3.5, 0xd59a2e], [10.6, -3.4, 0xb8502f], [10.3, 0.2, 0x6f8f3a]]) { K.cyl(1.05, 1.5, K.mat(c, {roughness: 0.35}), [x, 0.7, z]); K.cyl(1.12, 0.3, 0xf2eee2, [x, 1.58, z]); }
		for (const [x, z, a] of [[10.8, 3.8, 0.5], [-14.4, 1, -0.3], [14.6, -1.5, 0.2]]) { const b = K.ball(1, 0xc98644, [x, 0.5, z]); b.scale.set(1.7, 0.7, 0.9); b.rotation.y = a; } };
	// Straight from above with a slight tilt and almost no perspective, so equal pieces look equal.
	W.cam = (box = [[-5.5, 0, -5], [5.5, 0.7, 3.7]], sec = 0) => { S.camera.near = 8; return K.front(box, {dir: [0, 1, 0.3], sec}); };
	const sector = (n, i) => { const g = new THREE.Group(), a0 = Math.PI / 2 - 2 * Math.PI * (i + 1) / n, a1 = Math.PI / 2 - 2 * Math.PI * i / n, sh = new THREE.Shape(); if (n === 1) sh.absarc(0, 0, R, 0, 2 * Math.PI, false); else { sh.moveTo(0, 0); sh.absarc(0, 0, R, a0, a1, false); sh.lineTo(0, 0); }
		const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, {depth: TH, bevelEnabled: false, curveSegments: 72}), [K.mat(CHEESE, {roughness: 0.6}), K.mat(INNER, {roughness: 0.7})]); m.castShadow = m.receiveShadow = true; g.add(m);
		const ring = new THREE.Shape(); ring.absarc(0, 0, R + 0.05, n === 1 ? 0 : a0, n === 1 ? 2 * Math.PI : a1, false); if (n === 1) { const h = new THREE.Path(); h.absarc(0, 0, R - 0.06, 0, 2 * Math.PI, true); ring.holes.push(h); } else ring.absarc(0, 0, R - 0.06, a1, a0, true); const r = new THREE.Mesh(new THREE.ExtrudeGeometry(ring, {depth: TH + 0.02, bevelEnabled: false, curveSegments: 72}), K.mat(RIND)); r.castShadow = true; g.add(r);
		g.rotation.x = -Math.PI / 2; g.cheese = m; g.mid = (a0 + a1) / 2; g.n = n; return g; };
	// A wheel cut into n, only the first k pieces are there. w.gap(d) moves the pieces apart.
	W.wheel = (x, z, n, k = n) => { const w = K.group([x, 0, z]); w.n = n; w.at = [x, z]; w.pieces = Array.from({length: k}, (_, i) => { const p = sector(n, i); w.add(p); return p; }); w.gap = (d) => { if (n > 1) w.pieces.forEach((p) => { p.position.x = d * Math.cos(p.mid); p.position.z = -d * Math.sin(p.mid); }); }; w.gap(n > 1 ? 0.07 : 0); return w; };
	W.slot = (i, total) => { const c = i % 3, r = Math.floor(i / 3), rows = Math.ceil(total / 3); return [(c - 1) * STEP, (r - (rows - 1) / 2) * STEP]; };
	// w whole wheels and k/n of one more.
	W.stock = (w, k, n) => { const T = w + (k ? 1 : 0), s = {w, k, n, whole: [], part: null, cut: null}; for (let i = 0; i < w; i++) s.whole.push(W.wheel(...W.slot(i, T), 1)); if (k) s.part = W.wheel(...W.slot(w, T), n, k); W.s = s; return s; };
	W.tag = (t, cls = 'big') => { W.t?.remove(); W.t = K.label(t, [0, 0.4, -4.55], cls); return W.t; };
	// One whole is cut into n equal pieces, one cut after the other.
	W.cut = async (sec = 0.34) => {
		const s = W.s; if (s.cut) return; const o = s.whole.pop(), [x, z] = o.at, knife = K.group([x, 0, z]); K.box([R + 0.3, 0.5, 0.06], 0xe8edf3, [R / 2 + 0.1, 0.25, 0], {parent: knife}); K.box([1, 0.3, 0.2], 0x3b2a20, [R + 0.75, 0.4, 0], {parent: knife}); s.cut = o; const c = W.wheel(x, z, s.n); c.visible = false; c.gap(0);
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
