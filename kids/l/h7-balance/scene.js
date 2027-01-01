// h7-balance: a table balance on a market counter. Blue box = x (unknown, all alike), brass weight = 1 kg.
// The tilt is worked out from the real weights on each pan. Equal arms, so level pans mean equal weight.
import {makeKit, C as COL} from '../../js/kit.js';
const BOX = 0x2468c4, BRASS = 0xd99a2b, ARM = 3.35, PANW = 5.5, PY = 2.05, B = 1.1, WR = 0.27, WH = 0.44, EQY = 5.15;
const expr = (b, w) => (b ? `${b === 1 ? '' : b}x${w ? ` + ${w}` : ''}` : `${w}`);

export async function setup(S) {
	const K = makeKit(S), {THREE} = S, W = {K, S}; S.camera.near = 1;
	// A new view must win over a camera move that is still running from the step before (the card opening or closing).
	const fit = K.fit; K.fit = (box, o = {}) => { const r = fit(box, o); if (!o.sec) { const p = S.camera.position.toArray(), a = S.target.toArray(); S.anim(0.6, () => S.setView(p, a)); } return r; };
	const face = (t, bg, fg, size) => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 128, 128); g.fillStyle = fg; g.font = `italic 900 ${size}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'ltr'; g.fillText(t, 64, 66); const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; return x; };
	const xMap = face('x', '#ffffff', '#173f86', 112);
	W.market = () => {
		K.start(); W.done = false; W.tok = (W.tok ?? 0) + 1;
		K.box([90, 1.2, 9], K.mat(0xffffff, {map: S.woodTexture('#a8794c', 5)}), [0, -0.6, 0.2]);
		K.box([200, 60, 0.4], K.mat(0xf3e6cf, {roughness: 1}), [0, 8, -11], {shadow: false});
		K.box([90, 14, 0.3], 0x8a5f39, [0, -8, 4.4], {shadow: false});
		// The stall's blackboard: the equation is written over it.
		K.box([14, 2.75, 0.2], 0x8a5f39, [0, 4.5, -4], {shadow: false}); K.box([13.6, 2.4, 0.2], K.mat(0x24504a, {roughness: 1}), [0, 4.5, -3.8], {shadow: false});
		// Crates of fruit, and a striped awning, all far behind the balance.
		const crate = (x, y, c, r) => { const g = K.group([x, y, -7.4]); K.box([4.6, 1.5, 2.6], 0xb98a55, [0, 0.75, 0], {parent: g}); for (const d of [0.35, 1.05]) K.box([4.7, 0.2, 2.7], 0xd0a46c, [0, d, 0], {parent: g}); for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) K.ball(r, c, [-1.85 + i * 0.62, 1.55 + (j % 2) * 0.16, -0.75 + j * 0.75], {parent: g}); };
		[[-10.6, 0, 0xef8a2b], [-15.8, 0, 0xc8402f], [10.6, 0, 0x7fa83a], [15.8, 0, 0xf0c231], [-21, 0, 0x7fa83a], [21, 0, 0xef8a2b], [-13.2, 3.6, 0xf0c231], [13.2, 3.6, 0xc8402f]].forEach(([x, y, c]) => crate(x, y, c, 0.36)); for (const s of [-1, 1]) K.box([11, 0.3, 3], 0x9a6d42, [s * 13.2, 3.45, -7.4]);
		for (let i = -14; i <= 14; i++) { const a = K.box([2, 0.12, 6], i % 2 ? 0xfbf6ea : 0x2f8a78, [i * 2, 11.2, -7.5], {shadow: false}); a.rotation.x = 0.42; const v = K.cyl(1, 0.14, i % 2 ? 0xfbf6ea : 0x2f8a78, [i * 2, 9.9, -4.7], {shadow: false}); v.rotation.x = Math.PI / 2; }
	};
	W.boxMesh = () => { const g = new THREE.Group(); K.mesh(K.roundGeo(B - 0.05, B - 0.05, B - 0.05, 0.06), K.mat(BOX, {roughness: 0.55}), [0, B / 2, 0], {parent: g}); K.box([B - 0.02, 0.14, B - 0.02], 0x173f86, [0, B - 0.14, 0], {parent: g}); const l = K.mesh(new THREE.PlaneGeometry(0.62, 0.62), new THREE.MeshBasicMaterial({map: xMap}), [0, 0.47, B / 2 + 0.01], {parent: g, shadow: false}); g.kind = 'b'; g.tag = l; return g; };
	W.weightMesh = () => { const g = new THREE.Group(), m = K.mat(BRASS, {roughness: 0.35, metalness: 0.35}); K.cyl(WR, WH - 0.1, m, [0, (WH - 0.1) / 2, 0], {parent: g}); K.cyl(WR * 0.5, 0.1, m, [0, WH - 0.05, 0], {parent: g}); g.kind = 'w'; return g; };
	W.balance = ({L, R, x}, {eq = true} = {}) => {
		const root = K.group(), steel = K.mat(0x59657c, {roughness: 0.5, metalness: 0.2}), M = {x, side: {}, th: 0, token: 0};
		K.mesh(K.roundGeo(3.4, 0.5, 2, 0.14), 0x2f8a78, [0, 0.25, 0], {parent: root}); K.mesh(K.roundGeo(1, 1.5, 0.9, 0.12), 0x2f8a78, [0, 1, -0.2], {parent: root});
		const beam = new THREE.Group(); beam.position.set(0, 1.2, 0.5); root.add(beam); K.box([2 * ARM, 0.24, 0.24], steel, [0, 0, 0], {parent: beam}); K.ball(0.2, COL.yellow, [0, 0, 0.1], {parent: beam}); const needle = K.box([0.1, 2.5, 0.1], COL.ink, [0, 1.25, -0.2], {parent: beam}); M.needle = needle; M.beam = beam;
		K.box([0.95, 0.12, 0.1], 0xfbf6ea, [0, 3.72, 0.3], {parent: root}); K.box([0.07, 0.3, 0.12], COL.ink, [0, 3.84, 0.34], {parent: root}); K.box([0.14, 2.7, 0.1], 0x2f8a78, [0, 2.45, -0.3], {parent: root});
		for (const s of ['L', 'R']) { const g = new THREE.Group(); root.add(g); K.mesh(K.roundGeo(PANW, 0.16, 2.1, 0.07), K.mat(0xdfe5ee, {roughness: 0.35, metalness: 0.25}), [0, -0.08, 0], {parent: g}); K.cyl(0.1, 0.8, steel, [0, -0.5, 0.25], {parent: g}); M.side[s] = {g, items: [], s}; }
		M.add = (s, kind) => { const m = kind === 'b' ? W.boxMesh() : W.weightMesh(); m.side = s; M.side[s].g.add(m); M.side[s].items.push(m); return m; };
		for (const [s, [b, w]] of [['L', L], ['R', R]]) { for (let i = 0; i < b; i++) M.add(s, 'b'); for (let i = 0; i < w; i++) M.add(s, 'w'); }
		M.n = (s, k) => M.side[s].items.filter((m) => m.kind === k).length; M.kg = (s) => M.n(s, 'b') * x + M.n(s, 'w'); M.level = () => M.kg('L') === M.kg('R');
		// Boxes stand nearest the middle, weights beside them in rows; places are fixed by count, so nothing overlaps.
		M.lay = (sec = 0) => { const mv = []; for (const s of ['L', 'R']) { const it = M.side[s].items, bs = it.filter((m) => m.kind === 'b'), ws = it.filter((m) => m.kind === 'w'), cols = bs.length > 3 ? 3 : Math.max(bs.length, 0), bw = cols * B, free = PANW - 0.3 - bw, wc = Math.max(1, Math.min(5, Math.floor(free / 0.62))), used = bw + (ws.length ? 0.16 + Math.min(wc, ws.length) * 0.62 : 0), d = s === 'L' ? 1 : -1, x0 = -used / 2;
			bs.forEach((m, i) => { const row = Math.floor(i / 3), n = Math.min(3, bs.length - row * 3); mv.push([m, d * (x0 + (i % 3) * B + B / 2 + (row ? (cols - n) * B / 2 : 0)), row * B]); }); ws.forEach((m, i) => mv.push([m, d * (x0 + bw + 0.16 + (i % wc) * 0.62 + 0.31), Math.floor(i / wc) * WH])); }
			const from = mv.map(([m]) => m.position.clone()), f = (t) => mv.forEach(([m, px, py], i) => { m.position.set(from[i].x + (px - from[i].x) * t, from[i].y + (py - from[i].y) * t, from[i].z * (1 - t)); }); if (!sec) { f(1); return Promise.resolve(); } return S.anim(sec, f); };
		M.pose = (th) => { M.th = th; beam.rotation.z = -th; M.side.L.g.position.set(-ARM * Math.cos(th), PY + ARM * Math.sin(th), 0); M.side.R.g.position.set(ARM * Math.cos(th), PY - ARM * Math.sin(th), 0); };
		M.target = () => Math.max(-0.17, Math.min(0.17, (M.kg('R') - M.kg('L')) * 0.05));
		M.settle = (sec = 1.3) => { const my = ++M.token, a = M.th, b = M.target(); if (Math.abs(a - b) < 1e-6) { M.pose(b); return S.wait(0.2); } return S.anim(sec, (t) => { if (my === M.token) M.pose(b + (a - b) * Math.cos(t * Math.PI * 3.5) * (1 - t) ** 1.6); if (t >= 1 && my === M.token) M.pose(b); }, {easing: (t) => t}); };
		M.text = () => { if (!M.lab) return; M.lab[0].set(K.ltr(expr(M.n('L', 'b'), M.n('L', 'w')))); M.lab[2].set(K.ltr(expr(M.n('R', 'b'), M.n('R', 'w')))); const ok = M.level(); M.lab[1].set(K.ltr(ok ? '=' : '≠')); M.lab[1].el.className = `lbl big ${ok ? 'y' : 'bad'}`; };
		if (eq) { M.lab = [-ARM, 0, ARM].map((px) => K.label('', [px, EQY, 0], 'big')); M.text(); }
		// Takes n things of one kind off a pan: they slide out to the side and fade.
		M.take = async (s, kind, n = 1, sec = 0.7, pickd = null) => { const A = M.side[s].items, out = pickd ?? A.filter((m) => m.kind === kind).slice(-n); M.side[s].items = A.filter((m) => !out.includes(m)); const from = out.map((m) => m.position.clone()), d = s === 'L' ? -1 : 1; out.forEach((m) => m.traverse((c) => { if (c.isMesh) { c.material = c.material.clone(); c.material.transparent = true; c.castShadow = false; } })); M.text(); S.sfx('tok'); const go = S.anim(sec, (t) => out.forEach((m, i) => { m.position.set(from[i].x + d * 2.4 * t, from[i].y + 1.1 * Math.sin(t * Math.PI * 0.6), from[i].z + 1.2 * t); m.traverse((c) => { if (c.isMesh) c.material.opacity = 1 - t; }); })).then(() => out.forEach((m) => m.removeFromParent())); await Promise.all([go, M.lay(0.5), M.settle(1.4)]); return out; };
		// Marks what is about to leave.
		M.glow = (list, on = true) => list.forEach((m) => m.traverse((c) => { if (c.isMesh && c.material.emissive) { if (!c.own) { c.material = c.material.clone(); c.own = true; } c.material.emissive.set(on ? (m.kind === 'b' ? 0x4aa3ff : 0xffb300) : 0); c.material.emissiveIntensity = on ? 0.5 : 0; } }));
		M.last = (s, k, n) => M.side[s].items.filter((m) => m.kind === k).slice(-n);
		M.lay(); M.pose(M.target()); return M;
	};
	W.cam = ({hi = 5.75, lo = -0.15, ...o} = {}) => K.front([[-6.3, lo, 0], [6.3, hi, 0.6]], {dir: [0, 0.1, 1], ...o});
	// The operation written under both sides of the equation.
	W.op = (t) => { const a = [-ARM, ARM].map((x) => K.label(t, [x, EQY - 0.85, 0], 'g')); return {remove: () => a.forEach((l) => l.remove())}; };
	return W;
}
const START = {L: [3, 2], R: [1, 10], x: 4};

export function cover(S, W) { W.market(); W.balance(START, {eq: false}); W.K.fit([[-6.2, 0, -1], [6.2, 4.6, 1]], {dir: [0.3, 0.2, 1]}); }

export async function hook(S, W) {
	const {K} = W; W.market(); const M = W.balance({L: [0, 0], R: [0, 0], x: 4}, {eq: false}); W.M = M; K.fit([[-6.3, -0.1, -1], [6.3, 5.5, 1]], {dir: [0, 0.16, 1]}); await S.wait(3.6);
	const put = async (s, k, n) => { const L = Array.from({length: n}, () => M.add(s, k)); M.lay(); S.sfx('tok'); const y = L.map((m) => m.position.y); await Promise.all([S.anim(0.7, (t) => L.forEach((m, i) => { m.position.y = y[i] + 3 * (1 - t); }), {easing: (t) => t * t}), M.settle(1.3)]); };
	await put('L', 'b', 3); await put('L', 'w', 2); K.label('3 קופסאות ועוד 2 ק״ג', [-ARM, EQY - 0.2, 0]); await S.wait(0.9); await put('R', 'b', 1); await put('R', 'w', 10); K.label('קופסה ועוד 10 ק״ג', [ARM, EQY - 0.2, 0]); S.sfx('good');
}

export async function lab(S, W, ui) {
	const {K, C} = W; W.market(); const M = W.balance(START); W.M = M; W.cam(); const undo = []; let busy = false, back = null;
	const show = () => { const a = M.kg('L'), b = M.kg('R'); ui.read([['שמאל', `\`${expr(M.n('L', 'b'), M.n('L', 'w'))}\``], ['ימין', `\`${expr(M.n('R', 'b'), M.n('R', 'w'))}\``], ['', a === b ? 'מאוזן' : a > b ? 'שמאל כבד יותר' : 'ימין כבד יותר', a === b]]); if (undo.length && !back) { back = ui.action(C.lab.back, async () => { if (busy || !undo.length) return; busy = true; const [s, k] = undo.pop(); M.add(s, k); M.text(); show(); await Promise.all([M.lay(0.4), M.settle(1.2)]); busy = false; }); } if (back) back.disabled = !undo.length; };
	const off = async (m) => { if (!M.side[m.side].items.includes(m)) return; busy = true; undo.push([m.side, m.kind]); const go = M.take(m.side, m.kind, 1, 0.5, [m]); show(); await go; busy = false; };
	const all = () => [...M.side.L.items, ...M.side.R.items]; let p0 = null, h0 = null, moved = 0;
	const stop = ui.drag(all, {normal: [0, 0, 1], at: [0, 0, 0.5], start: (o, p) => { if (busy) { h0 = null; return; } p0 = p; h0 = o.position.clone(); moved = 0; }, on: (p, a, o) => { if (!h0) return; moved = Math.hypot(p.x - p0.x, p.y - p0.y); o.position.set(h0.x + p.x - p0.x, Math.max(-0.2, h0.y + p.y - p0.y), 0.9); }, end: (o) => { if (!h0) return; h0 = null; if (moved < 0.15 || moved > 0.9) off(o); else M.lay(0.25); } });
	const auto = async (...L) => { for (const [s, k, n] of L) for (let i = 0; i < n; i++) await off(M.last(s, k, 1)[0]); }, rest = () => !busy, ok = () => { S.sfx('good'); return S.wait(1); };
	show(); ui.instr(C.lab.one.t, C.lab.one); await ui.until(() => undo.length > 0 && rest(), () => auto(['L', 'w', 1])); await S.wait(0.5);
	if (!M.level()) { const h = M.kg('L') > M.kg('R'); if (h) ui.instr('המאזניים נטו. מה מורידים מהצד השמאלי כדי לאזן?'); else ui.instr(C.lab.level.t, C.lab.level); } await ui.until(() => M.level() && undo.length > 1 && rest(), () => auto(['R', 'w', 1])); await ok();
	ui.instr(C.lab.kilos.t, C.lab.kilos); await ui.until(() => M.level() && !M.n('L', 'w') && M.n('L', 'b') > 0 && rest(), () => auto(['L', 'w', 1], ['R', 'w', 1])); await ok();
	ui.instr(C.lab.boxes.t, C.lab.boxes); await ui.until(() => M.level() && !M.n('L', 'w') && !M.n('R', 'b') && M.n('L', 'b') > 0 && rest(), () => auto(['L', 'b', 1], ['R', 'b', 1])); await ok();
	if (M.n('L', 'b') > 1) { const n = M.n('L', 'b'); if (n === 2) ui.instr(C.lab.half.t, C.lab.half); else ui.instr(`נשארו ${n} קופסאות מול ${M.n('R', 'w')} ק״ג. משאירים קופסה אחת, והמאזניים מאוזנים.`); await ui.until(() => M.level() && M.n('L', 'b') === 1 && !M.n('L', 'w') && !M.n('R', 'b') && rest(), () => auto(['L', 'b', 1], ['R', 'w', 4])); }
	stop(); back?.remove(); ui.quiet(); S.sfx('good'); ui.instr('קופסה אחת מאזנת 4 משקולות.'); await S.wait(0.8); await ui.button('מה גילינו?');
}

async function meaning(S, W) {
	const {K} = W; W.market(); const M = W.balance(START); M.lab.forEach((l) => l.hide()); W.cam(); await S.wait(1.2); M.glow([...M.side.L.items, ...M.side.R.items].filter((m) => m.kind === 'b')); const t = K.label(`קופסה אחת: ${K.ltr('x')}`, [0, EQY, 0], 'y big'); await S.wait(2.2); M.glow([...M.side.L.items, ...M.side.R.items], false); t.remove();
	M.lab[0].hide(false); S.sfx('tok'); await S.wait(3); M.lab[2].hide(false); S.sfx('tok'); await S.wait(2.2); M.lab[1].hide(false); S.sfx('good'); await S.wait(1.8); K.label('אגף שמאל', [-ARM, EQY - 0.85, 0], 'g'); K.label('אגף ימין', [ARM, EQY - 0.85, 0], 'g');
}
async function both(S, W) { W.market(); const M = W.balance(START); W.cam(); await S.wait(0.6); M.glow(M.last('L', 'w', 2)); await S.wait(0.7); await M.take('L', 'w', 2, 0.8); await S.wait(4); M.glow(M.last('R', 'w', 2)); await S.wait(0.6); await M.take('R', 'w', 2, 0.8); S.sfx('good'); W.op('פחות 2'); }
async function alone(S, W) {
	const {K} = W; W.market(); const M = W.balance({L: [3, 0], R: [1, 8], x: 4}); W.cam(); await S.wait(0.5); let o = W.op(`פחות ${K.ltr('x')}`); M.glow([...M.last('L', 'b', 1), ...M.last('R', 'b', 1)]); await S.wait(0.8); await Promise.all([M.take('L', 'b', 1, 0.8), M.take('R', 'b', 1, 0.8)]); await S.wait(3); o.remove(); o = W.op('חלקי 2');
	// Two equal groups on each side: a box against four weights.
	const shift = (L, d) => { const a = L.map((m) => m.position.x); return S.anim(0.8, (t) => L.forEach((m, i) => { m.position.x = a[i] + d * t; })); }, lb = M.side.L.items, rw = M.side.R.items.filter((m) => m.kind === 'w'); await gather(S, M, lb, rw); await S.wait(1); const g1 = [lb[1]], g2 = rw.slice(4); M.glow([...g1, ...g2]); await S.wait(0.8); await Promise.all([M.take('L', 'b', 1, 0.8, g1), M.take('R', 'w', 4, 0.8, g2)]); S.sfx('good');
}
// Splits the pans into equal groups: one box on the left for every `k` weights on the right.
function gather(S, M, boxes, weights) { const n = boxes.length, k = weights.length / n, w = PANW / n, at = (i) => -PANW / 2 + w * (i + 0.5), cols = n > 2 ? 2 : Math.min(3, k), to = [...boxes.map((m, i) => [m, at(i), 0]), ...weights.map((m, i) => { const g = Math.floor(i / k), j = i % k, r = Math.floor(j / cols), c = Math.min(cols, k - r * cols); return [m, at(g) + (j % cols - (c - 1) / 2) * 0.58, r * WH]; })], from = to.map(([m]) => m.position.clone()); return S.anim(0.9, (t) => to.forEach(([m, x, y], i) => { m.position.x = from[i].x + (x - from[i].x) * t; m.position.y = from[i].y + (y - from[i].y) * t; })); }
async function check(S, W) {
	const {K} = W; W.market(); const M = W.balance(START); W.cam(); await S.wait(0.8); const open = [...M.side.L.items, ...M.side.R.items].filter((m) => m.kind === 'b'); W.opened = open;
	// Each box turns to glass and shows what it weighs.
	open.forEach((g) => { g.tag.visible = false; g.inside = [0, 1, 2, 3].map((i) => { const w = W.weightMesh(); w.scale.setScalar(0.85); w.position.set(i % 2 ? 0.25 : -0.25, 0.04 + (i > 1 ? 0.4 : 0), 0); g.add(w); return w; }); const skin = g.children.slice(0, 2); skin.forEach((m) => { m.material = m.material.clone(); m.castShadow = false; K.alpha(m, 0.99); }); S.anim(1, (t) => skin.forEach((m) => { m.material.opacity = 1 - 0.78 * t; m.material.depthWrite = false; })); }); S.sfx('tok'); await S.wait(3.2);
	const res = (i) => { M.lab[i].set(K.ltr(i ? '4 + 10' : '3·4 + 2')); K.label(K.ltr('14'), [i ? ARM : -ARM, EQY - 0.9, 0], 'y'); S.sfx('tok'); }; res(0); await S.wait(2.3); res(2); S.sfx('good');
}
export const teach = [meaning, both, alone, check];
export function notes(S, W) { W.market(); W.balance(START); W.cam(); }
export function example(S, W) { W.market(); W.balance({L: [4, 1], R: [1, 10], x: 3}); W.cam(); }

export function view(S, W, ui, it) { if (!it.bal) return false; W.market(); W.M = W.balance(it.bal); W.q = it.bal; W.hinted = false; W.cam(); return true; }
// Hint and mistake: the next thing to take lights up on both sides. In "what went wrong", the wrong step is played out.
function nudge(S, W) {
	const Q = W.q, M = W.M; if (!Q || !M || W.done || W.hinted) return; W.hinted = true;
	if (Q.err) return M.take('L', 'w', Q.err, 0.8); const [k, n] = Q.go[0];
	if (k === 'half' || k === 'third') return gather(S, M, M.side.L.items.slice(), M.side.R.items.slice()); M.glow([...M.last('L', k, n), ...M.last('R', k, n)]);
}
async function solve(S, W) {
	const Q = W.q, M = W.M; if (!Q || !M || W.done) return; W.done = true; const my = W.tok; M.glow([...M.side.L.items, ...M.side.R.items], false);
	if (Q.err) { if (!W.hinted) { await M.take('L', 'w', Q.err, 0.8); await S.wait(0.8); } if (my !== W.tok) return; M.glow(M.last('R', 'w', Q.err)); await S.wait(0.7); if (my === W.tok) await M.take('R', 'w', Q.err, 0.8); return; }
	for (const [k, n] of Q.go) { if (my !== W.tok) return; if (k === 'half' || k === 'third') { const lb = M.side.L.items.slice(), rw = M.side.R.items.slice(), q = rw.length / n; await gather(S, M, lb, rw); await S.wait(0.6); if (my !== W.tok) return; await Promise.all([M.take('L', 'b', n - 1, 0.8, lb.slice(1)), M.take('R', 'w', rw.length - q, 0.8, rw.slice(q))]); } else await Promise.all([M.take('L', k, n, 0.8), M.take('R', k, n, 0.8)]); await S.wait(0.5); }
}
export function wrong(S, W) { nudge(S, W); } export function hint(S, W) { nudge(S, W); } export function after(S, W) { return solve(S, W); }
export function end(S, W) { cover(S, W); }

// Weighs the real meshes: every box and weight is found on its pan, and the turning effect is taken from its pan's arm.
export function probe(S, W) {
	const {K} = W, r = [], V = new S.THREE.Vector3(), f = (x) => +x.toFixed(4); const seen = (M, s, k) => M.side[s].g.children.filter((m) => m.kind === k && m.visible).length, turn = (M, s) => (seen(M, s, 'b') * M.x + seen(M, s, 'w')) * Math.abs(M.side[s].g.position.x), y = (M, s) => M.side[s].g.getWorldPosition(V).y;
	for (const [n, q] of [['lab', START], ['example', {L: [4, 1], R: [1, 10], x: 3}], ['practice 1', {L: [2, 5], R: [0, 11], x: 3}], ['practice 2', {L: [5, 2], R: [3, 8], x: 3}], ['practice 3', {L: [3, 4], R: [1, 10], x: 3}]]) { W.market(); const M = W.balance(q); r.push([`${n}: turning effect left − right`, f(turn(M, 'L') - turn(M, 'R')), 0], [`${n}: pans level`, f(y(M, 'L') - y(M, 'R')), 0]); }
	W.market(); const M = W.balance(START); r.push(['boxes on the left', seen(M, 'L', 'b'), 3], ['weights on the right', seen(M, 'R', 'w'), 10]); M.side.L.items.filter((m) => m.kind === 'w').forEach((m) => { m.removeFromParent(); }); M.side.L.items = M.side.L.items.filter((m) => m.kind === 'b'); M.pose(M.target()); r.push(['2 off the left only: right side is lower', y(M, 'R') < y(M, 'L'), true]);
	const C = W.balance({L: [2, 3], R: [2, 5], x: 3}); r.push(['challenge: 2 kg apart', f((turn(C, 'R') - turn(C, 'L')) / ARM), 2, 0.05]); const a = K.size(W.boxMesh()), b = K.size(W.boxMesh()); r.push(['boxes are the same size', f(a[0] - b[0]), 0]);
	// Nothing on a pan overlaps or hangs over its edge.
	for (const q of [START, {L: [5, 2], R: [3, 8], x: 3}, {L: [2, 5], R: [0, 11], x: 3}]) { W.market(); const T = W.balance(q); S.scene.updateMatrixWorld(true); let hit = 0, out = 0; for (const s of ['L', 'R']) { const B3 = T.side[s].items.map((m) => new S.THREE.Box3().setFromObject(m).expandByScalar(-0.012)), c = T.side[s].g.position.x; B3.forEach((p, i) => { if (Math.abs(p.min.x - c) > PANW / 2 || Math.abs(p.max.x - c) > PANW / 2) out++; B3.forEach((o, j) => { if (j > i && p.intersectsBox(o)) hit++; }); }); } r.push([`no overlap ${q.L}|${q.R}`, hit, 0], [`inside the pan ${q.L}|${q.R}`, out, 0]); }
	return r;
}
