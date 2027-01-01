// h7-shortcut: a sports field seen from a drone. Plan coordinates (x, y) lie on the ground: P(x, y) = world (x, h, −y).
// The right angle is at (0, 0), leg a goes up, leg b goes right. Blue = square on a, orange = on b, violet = the hypotenuse.
// On the field one unit is 10 m, so one area tile is 10 m by 10 m.
import {makeKit, C as COL} from '../../js/kit.js';
const BLUE = 0x2f7fe0, ORANGE = 0xef8a2b, VIOLET = 0x7a4fc9, RED = 0xd2453b, P = (x, y, h = 0) => [x, h, -y];

export async function setup(S) {
	const K = makeKit(S), {THREE} = S, W = {K, S}; S.camera.near = 1;
	// A new view must win over a camera move that is still running from the step before (the card opening or closing).
	const fit = K.fit; K.fit = (box, o = {}) => { const r = fit(box, o); if (!o.sec) { const p = S.camera.position.toArray(), a = S.target.toArray(); S.anim(0.6, () => S.setView(p, a)); } return r; };
	W.room = ({field = true, trees = true} = {}) => {
		K.start(); W.tok = (W.tok ?? 0) + 1; W.done = W.hinted = false; W.T = null; W.card = !!W.ask; K.ground(0xe9dec8, 400, -0.02);
		if (trees) [[-12, 4, 1.3], [-11, -9, 1.5], [-14, -3, 1.1], [18, 3, 1.4], [19, -6, 1.2], [17.5, 13, 1.5], [-11, 14, 1.4], [-17, 9, 1.6], [24, 8, 1.5], [-20, -7, 1.3], [25, -2, 1.3], [3, 19, 1.4], [-4, 20, 1.2], [11, 20, 1.5]].forEach(([x, y, s], i) => K.tree(x, -y, s, i % 3 ? 0x5fa85a : 0x7cb860).traverse((m) => { m.castShadow = false; }));
		if (!field) return; const g = W.field = K.group(), box = (w, d, x, y, c, h = 0.02, t = 0.03) => K.box([w, t, d], c, P(x, y, h), {parent: g, shadow: false});
		for (let i = 0; i < 8; i++) box(1, 6, i + 0.5, 3, i % 2 ? 0x63b25f : 0x58a655); const wl = 0xffffff, L = (w, d, x, y) => box(w, d, x, y, wl, 0.045);
		L(8, 0.07, 4, 0.035); L(8, 0.07, 4, 5.965); L(0.07, 6, 0.035, 3); L(0.07, 6, 7.965, 3); L(0.06, 6, 4, 3); for (const s of [0, 1]) { const x = s ? 7.3 : 0.7; L(0.05, 3, x, 3); L(0.7, 0.05, s ? 7.65 : 0.35, 1.5); L(0.7, 0.05, s ? 7.65 : 0.35, 4.5); const gx = s ? 8.12 : -0.12, gg = new THREE.Group(); g.add(gg); gg.goal = true; for (const y of [2.5, 3.5]) K.box([0.06, 0.34, 0.06], wl, P(gx, y, 0.17), {parent: gg}); K.box([0.06, 0.06, 1.06], wl, P(gx, 3, 0.34), {parent: gg}); }
		const c = K.mesh(new THREE.RingGeometry(0.83, 0.89, 64), new THREE.MeshBasicMaterial({color: wl}), P(4, 3, 0.065), {parent: g, shadow: false}); c.rotation.x = -Math.PI / 2;
	};
	W.pin = (x, y, color) => { const g = K.group(P(x, y)); K.ball(0.36, color, [0, 0.85, 0], {parent: g}); const c = K.mesh(new THREE.ConeGeometry(0.22, 0.7, 32), color, [0, 0.35, 0], {parent: g}); c.rotation.x = Math.PI; K.ball(0.14, 0xffffff, [0, 1.13, 0], {parent: g}); g.to = (q) => g.position.set(...P(...q)); return g; };
	W.flag = (x, y) => { const g = K.group(P(x, y)); K.cyl(0.05, 1.3, COL.ink, [0, 0.65, 0], {parent: g}); const f = K.box([0.9, 0.04, 0.6], 0xffab00, [0.42, 1.1, 0], {parent: g}); f.rotation.x = 0.9; return g; };
	// The triangle a, b at scale s. All corners are worked out here, once.
	W.geo = (a, b, s = 8 / b) => { const A = [0, a * s], B = [b * s, 0], c = Math.hypot(a, b), u = [b / c, -a / c], n = [a / c, b / c], far = (q) => [q[0] + n[0] * c * s, q[1] + n[1] * c * s]; return {a, b, c, s, A, B, O: [0, 0], u, n, sqA: [[0, 0], A, [-a * s, a * s], [-a * s, 0]], sqB: [[0, 0], [0, -b * s], [b * s, -b * s], B], sqC: [A, B, far(B), far(A)], mid: [B[0] / 2, A[1] / 2], cA: [-a * s / 2, a * s / 2], cB: [b * s / 2, -b * s / 2], cC: [B[0] / 2 + n[0] * c * s / 2, A[1] / 2 + n[1] * c * s / 2]}; };
	const ring = (pts, color, h = 0.1, r = 0.06) => K.line([...pts, pts[0]].map((q) => P(...q, h)), color, r); W.ring = ring;
	W.tri = (G, {fill = true, mark = true, h = 0.09} = {}) => { const t = {}; if (fill) t.fill = K.poly([G.O, G.B, G.A], K.mat(0xfff3cf, {transparent: true, opacity: 0.85}), {up: true, z: h - 0.01}); t.a = K.line([P(0, 0, h), P(...G.A, h)], BLUE, 0.1); t.b = K.line([P(0, 0, h), P(...G.B, h)], ORANGE, 0.1); t.c = K.line([P(...G.A, h), P(...G.B, h)], VIOLET, 0.1); if (mark) t.m = K.right(P(0, 0, h + 0.08), [1, 0, 0], [0, 0, -1], 0.7, COL.ink, 0.045); return t; };
	// Unit tiles of the two small squares. Each tile also has a place in the big square: blue in a corner block, orange around it.
	W.tiles = (G) => {
		const {a, b, s, A, u, n} = G, geo = new THREE.BoxGeometry(s * 0.93, 0.14, s * 0.93), mk = (x, y, c) => { const m = K.mesh(geo, c, P(x, y, 0.16), {shadow: false}); m.home = [x, y]; return m; }, T = {a: [], b: [], G}, phi = Math.atan2(u[1], u[0]), slot = (i, j) => [A[0] + (u[0] * (i + 0.5) + n[0] * (j + 0.5)) * s, A[1] + (u[1] * (i + 0.5) + n[1] * (j + 0.5)) * s], N = Math.round(G.c), rest = [];
		for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (i >= a || j >= a) rest.push(slot(i, j)); for (let i = 0; i < a; i++) for (let j = 0; j < a; j++) { const m = mk(-(i + 0.5) * s, (j + 0.5) * s, BLUE); m.slot = slot(a - 1 - i, j); T.a.push(m); } for (let i = 0; i < b; i++) for (let j = 0; j < b; j++) T.b.push(mk((i + 0.5) * s, -(j + 0.5) * s, ORANGE)); T.b.forEach((m, i) => { m.slot = rest[i]; });
		T.put = (m, where) => { const q = where === 'c' ? m.slot : m.home; m.position.set(...P(...q, 0.16)); m.rotation.y = where === 'c' ? phi : 0; };
		T.fly = (list, where, sec = 1.6) => { const f = list.map((m) => [m.position.clone(), m.rotation.y]), k = 0.35; return S.anim(sec, (t) => list.forEach((m, i) => { const e = Math.min(1, Math.max(0, (t - k * i / list.length) / (1 - k))), q = where === 'c' ? m.slot : m.home; m.position.set(f[i][0].x + (q[0] - f[i][0].x) * e, 0.16 + 2 * Math.sin(Math.PI * e), f[i][0].z + (-q[1] - f[i][0].z) * e); m.rotation.y = f[i][1] + ((where === 'c' ? phi : 0) - f[i][1]) * e; if (e === 1) m.position.y = 0.16; }), {easing: (t) => t}); };
		return W.T = T;
	};
	W.sq = (G, k, op = 0.55) => K.poly(G[`sq${k}`], new THREE.MeshStandardMaterial({color: {A: BLUE, B: ORANGE, C: VIOLET}[k], transparent: true, opacity: op, roughness: 1, depthWrite: false}), {up: true, z: 0.08});
	W.at = (q, t, cls = '', h = 0.5) => K.label(t, P(...q, h), cls);
	// On an upright phone the question card covers the lower part, so the frame gets room below the picture.
	W.low = (lo, hi) => (W.card && S.camera.aspect < 1 ? lo - 0.2 * (hi - lo) : lo);
	// Views straight from above: the triangle only, or with all three squares.
	W.near = (G, o = {}) => K.top([P(-2.1, W.low(-1.5, G.A[1] + 1.3)), P(G.B[0] + 1.6, G.A[1] + 1.3)], o); W.wide = (G, o = {}) => K.top([P(-G.A[1] - 0.4, W.low(-G.B[0] - 0.4, G.A[1] + G.B[0])), P(G.B[0] + G.A[1] + 0.4, G.A[1] + G.B[0] + 0.4)], o);
	more(S, W); return W;
}
const F = (W) => W.geo(6, 8, 1);

export function cover(S, W) { const {K} = W; W.room(); K.line([P(0, 6, 0.1), P(0, 0, 0.1), P(8, 0, 0.1)], RED, 0.08); K.line([P(0, 6, 0.1), P(8, 0, 0.1)], VIOLET, 0.08); W.pin(0, 6, VIOLET); W.flag(8, 0); K.fit([P(-0.6, -0.6), P(8.6, 6.6, 1)], {dir: [0.25, 0.9, 1]}); }

// A point at distance d along the way round: down the left side, then along the bottom.
const way = (d) => (d <= 6 ? [0, 6 - d] : [d - 6, 0]), cut = (d) => [0.8 * d, 6 - 0.6 * d];
export async function hook(S, W) {
	const {K} = W; W.room(); W.flag(8, 0); K.dim(P(-0.8, 0, 0.1), P(-0.8, 6, 0.1), '60 מ׳', {side: [1, 0, 0], off: [-1.1, 0, 0]}); K.dim(P(0, -0.8, 0.1), P(8, -0.8, 0.1), '80 מ׳', {side: [0, 0, 1], off: [0, 0, 0.8]});
	K.fit([P(-2.6, -2), P(9.2, 6.8, 1)], {dir: [0, 1, 0.5]}); await S.wait(3.4); K.dash(P(0, 6, 0.09), P(0, 0, 0.09), RED, 0.05, 10); K.dash(P(0, 0, 0.09), P(8, 0, 0.09), RED, 0.05, 13); const u = W.pin(0, 6, RED), lu = K.label('אורי', P(0, 6, 1.9)); S.sfx('tok'); await S.wait(2.8); K.dash(P(0, 6, 0.09), P(8, 0, 0.09), VIOLET, 0.05, 16); const n = W.pin(0, 6, VIOLET), ln = K.label('נועה', P(0.5, 6, 2)); S.sfx('tok'); await S.wait(1.4);
	// Same speed: the same distance at every moment. They stop on the way, before anyone arrives.
	await S.anim(3.6, (t) => { const d = 7.5 * t, a = way(d), b = cut(d); u.to(a); n.to(b); lu.pos.set(...P(a[0], a[1], 1.9)); ln.pos.set(...P(b[0] + 0.5, b[1], 1.9)); }, {easing: (t) => t});
}

export async function lab(S, W, ui) {
	const {K, C} = W, G = F(W); W.room(); const flag = W.flag(8, 0); W.near(G); let dR = 0, dC = null; const read = () => ui.read([['מסביב', `${Math.round(dR * 10)} מ׳`, dR === 14], ...(dC === null ? [] : [['באלכסון', `${Math.round(dC * 10)} מ׳`, dC === 10]])]);
	const trail = (pts, c) => K.line(pts.map((q) => P(...q, 0.1)), c, 0.09);
	// Walking: the pin stays on its path and follows the finger along it.
	const walk = async (pin, path, len, color, set) => { let d = 0, line = null; const go = (v) => { d = v > len - 0.25 ? len : Math.max(0, v); pin.to(path(d)); set(d); read(); if (line) K.drop(line); const pts = [path(0)]; if (len === 14 && d > 6) pts.push([0, 0]); pts.push(path(d)); line = d > 0.05 ? trail(pts, color) : null; };
		go(0); const stop = ui.drag(() => [pin], {normal: [0, 1, 0], at: [0, 0.5, 0], on: (p) => { if (d === len) return; let best = d, m = 1e9; for (let v = Math.max(0, d - 2.5); v <= Math.min(len, d + 2.5); v += 0.05) { const q = path(v), e = Math.hypot(q[0] - p.x, q[1] + p.z); if (e < m) { m = e; best = v; } } go(best); }}); await ui.until(() => d === len, () => S.anim(2.4, (t) => go(len * t))); stop(); S.sfx('good'); };
	ui.instr(C.lab.round.t, C.lab.round); const u = W.pin(0, 6, RED); await walk(u, way, 14, RED, (v) => { dR = v; }); await S.wait(0.5); u.visible = false;
	ui.instr(C.lab.cross.t, C.lab.cross); const n = W.pin(0, 6, VIOLET); await walk(n, cut, 10, VIOLET, (v) => { dC = v; }); await S.wait(1); n.visible = false;
	// A square on every side. One tile is 10 m by 10 m.
	flag.visible = false; W.field.children.forEach((m) => { if (m.goal) m.visible = false; }); W.tri(G); await W.wide(G, {sec: 0.9}); ui.instr(C.lab.build.t, C.lab.build); const T = W.tiles(G), built = {}, lab = {}; [...T.a, ...T.b].forEach((m) => { m.visible = false; }); const pad = (p, q, k) => { const m = K.line([P(...p, 0.2), P(...q, 0.2)], 0xffffff, 0.75); m.traverse((c) => { c.castShadow = false; c.userData.pad = k; }); K.alpha(m, 0); m.k = k; return m; }, pads = [pad([-0.5, 0.8], [-0.5, 5.4], 'a'), pad([0.8, -0.5], [7.4, -0.5], 'b'), pad([1.3, 5.6], [7.5, 0.95], 'c')];
	const show = () => ui.read([['על ניצב', built.a ? '36 אריחים' : '?'], ['על ניצב', built.b ? '64 אריחים' : '?'], ['על היתר', built.full ? '100 אריחים' : '?', !!built.full]]);
	const build = async (k) => { if (built[k]) return; built[k] = true; S.sfx('tok'); if (k === 'c') { W.ring(G.sqC, VIOLET, 0.1, 0.09); W.sq(G, 'C', 0.16); show(); await S.wait(0.4); return; } const L = T[k]; L.forEach((m) => { m.visible = true; }); await S.anim(0.9, (t) => L.forEach((m) => { m.position.set(...(k === 'a' ? P(m.home[0] * t, m.home[1], 0.16) : P(m.home[0], m.home[1] * t, 0.16))); })); lab[k] = W.at(G[k === 'a' ? 'cA' : 'cB'], k === 'a' ? '36' : '64', 'big'); show(); };
	show(); const stopB = ui.tap(() => pads.filter((p) => !built[p.k]), (o) => build(o.k ?? o.parent?.k ?? o.userData?.pad)); await ui.until(() => built.a && built.b && built.c && lab.a && lab.b, async () => { for (const k of ['a', 'b', 'c']) await build(k); }); stopB(); pads.forEach((p) => K.drop(p)); await S.wait(0.7);
	// Pouring: a whole square is dragged as one piece, and its tiles settle in the big square.
	ui.instr(C.lab.pour.t, C.lab.pour); const poured = {}; let held = null, base = null, busy = false; const pour = async (k) => { if (poured[k]) return; poured[k] = true; busy = true; lab[k]?.remove(); S.sfx('tok'); await T.fly(T[k], 'c', 1.7); S.sfx('good'); busy = false; };
	const stopP = ui.drag(() => (busy ? [] : [...(poured.a ? [] : T.a), ...(poured.b ? [] : T.b)]), {normal: [0, 1, 0], at: [0, 0.3, 0], start: (o) => { held = T.a.includes(o) ? 'a' : 'b'; base = T[held].map((m) => m.position.clone()); lab[held].hide(); }, on: (p, p0) => { if (!held) return; T[held].forEach((m, i) => { m.position.set(base[i].x + p.x - p0.x, 0.5, base[i].z + p.z - p0.z); }); }, end: () => { if (!held) return; const k = held, L = T[k]; held = null; const x = L.reduce((t, m) => t + m.position.x, 0) / L.length, y = -L.reduce((t, m) => t + m.position.z, 0) / L.length; if (Math.hypot(x - G.cC[0], y - G.cC[1]) < 7) pour(k); else T.fly(L, 'home', 0.5).then(() => { if (!poured[k]) lab[k].hide(false); }); }});
	await ui.until(() => poured.a && poured.b && !busy, async () => { for (const k of ['a', 'b']) await pour(k); }); stopP(); built.full = true; show(); const tot = W.at(G.cC, K.ltr('36 + 64 = 100'), 'y big'); const side = W.at(S.camera.aspect < 1 ? [10, 14.4] : [13.6, 3.2], '10 אריחים, 100 מ׳', 'g'); await S.wait(2.6); tot.remove(); side.remove();
	// Another angle between the same two legs.
	W.room({field: false}); const D = W.swing(); D.set(90); await K.top([P(-8.6, -8.4), P(14.4, 16.6)], {sec: 0.7}); ui.instr(C.lab.turn.t, C.lab.turn); let ang = 90, last = 0; const sR = () => ui.read([['שני הקטנים', '100'], ['הגדול', D.text(ang), ang === 90]]); sR(); const sl = ui.slider({label: 'הזווית בין הצלעות', min: 60, max: 120, step: 5, value: 90, fmt: (v) => `${v}°`, onInput: (v) => { ang = v; last = performance.now(); D.set(v); sR(); }}); const still = () => performance.now() - last > 700;
	await ui.until(() => Math.abs(ang - 90) >= 15 && still(), async () => { sl.set(115); await S.wait(0.8); }); await S.wait(0.5); ui.instr(C.lab.square.t, C.lab.square); await ui.until(() => ang === 90 && still(), async () => { sl.set(90); await S.wait(0.8); }); sl.lock(); S.sfx('good'); ui.quiet(); ui.instr('רק כשהזווית ישרה, השטחים שווים.'); await S.wait(0.8); await ui.button('מה גילינו?');
}
// Legs 6 and 8 with any angle between them, and the three squares drawn to match.
const setupSwing = (S, W) => () => { const {K} = W; let parts = []; const D = {}; const la = W.at([0, 0], '36', 'big'), lb = W.at([4, -4], '64', 'big'), lc = W.at([0, 0], '', 'y big'), lt = W.at([0, 0], '', '');
	D.geo = (deg) => { const r = deg * Math.PI / 180, A = [6 * Math.cos(r), 6 * Math.sin(r)], B = [8, 0], c = Math.hypot(B[0] - A[0], B[1] - A[1]), m = [-Math.sin(r), Math.cos(r)], n = [A[1] - B[1], B[0] - A[0]].map((v) => v / c), add = (q, v, k) => [q[0] + v[0] * k, q[1] + v[1] * k]; return {A, B, O: [0, 0], c, sqA: [[0, 0], A, add(A, m, 6), add([0, 0], m, 6)], sqB: [[0, 0], [0, -8], [8, -8], B], sqC: [A, B, add(B, n, c), add(A, n, c)]}; };
	D.text = (deg) => { const v = D.geo(deg).c ** 2, r = Math.round(v); return Math.abs(v - r) < 1e-6 ? `${r}` : `כ־${r}`; };
	const mid = (L) => [L.reduce((t, q) => t + q[0], 0) / L.length, L.reduce((t, q) => t + q[1], 0) / L.length], mv = (l, q) => l.pos.set(...P(...q, 0.5));
	D.set = (deg) => { parts.forEach((p) => K.drop(p)); const g = D.g = D.geo(deg); parts = [W.sq(g, 'A', 0.75), W.sq(g, 'B', 0.75), W.sq(g, 'C', 0.5), W.ring(g.sqC, VIOLET, 0.1, 0.08), W.ring(g.sqA, BLUE, 0.1, 0.06), W.ring(g.sqB, ORANGE, 0.1, 0.06), K.poly([g.O, g.B, g.A], 0xfff3cf, {up: true, z: 0.09})]; if (deg === 90) parts.push(K.right(P(0, 0, 0.2), [1, 0, 0], [0, 0, -1], 0.8, COL.ink, 0.06)); else parts.push(K.line(Array.from({length: 13}, (_, i) => { const t = deg * i / 12 * Math.PI / 180; return P(1.2 * Math.cos(t), 1.2 * Math.sin(t), 0.2); }), COL.ink, 0.05)); mv(la, mid(g.sqA)); mv(lc, mid(g.sqC)); lc.set(D.text(deg)); const h = deg / 2 * Math.PI / 180; mv(lt, [3.1 * Math.cos(h), 3.1 * Math.sin(h)]); lt.set(`${deg}°`); D.parts = parts; }; return D; };

async function names(S, W) {
	const {K} = W, G = F(W); W.room(); W.near(G); await S.wait(0.6); const t = W.tri(G, {mark: false}); [t.a, t.b, t.c].forEach((l) => { l.visible = false; }); await S.wait(1.2); K.right(P(0, 0, 0.2), [1, 0, 0], [0, 0, -1], 0.8, COL.ink, 0.06); const r = W.at([1.6, 1.3], '90°', 'y'); S.sfx('tok'); await S.wait(2); t.a.visible = true; W.at([-1.1, 3], 'ניצב', 'big'); S.sfx('tok'); await S.wait(0.8); t.b.visible = true; W.at([4, -0.9], 'ניצב', 'big'); S.sfx('tok'); await S.wait(2); r.remove(); const a = K.dash(P(0.9, 0.9, 0.25), P(2.75, 2.75, 0.25), COL.ink, 0.05, 6); await S.wait(0.5); t.c.visible = true; W.at([5.3, 3.7], 'יתר', 'big'); S.sfx('good'); await S.wait(1.6); K.drop(a);
}
// Four copies of the triangle in a square frame with side a + b. Two of them slide, and the free area takes another shape.
const proof = (S, W) => { const {K} = W, a = 6, b = 8, n = a + b, tri = (c, p, q) => { const m = K.poly([c, p, q], 0x57a556, {up: true, depth: 0.25, z: 0.05}); m.pts = [c, p, q]; m.castShadow = false; for (const [i, j] of [[c, p], [p, q], [q, c]]) m.add(K.bar([...i, 0.27], [...j, 0.27], 0x2c6b34, 0.07)); m.slide = (v, t) => m.position.set(v[0] * t, 0.05, -v[1] * t); return m; }; const X = {n, t: [tri([0, 0], [b, 0], [0, a]), tri([n, 0], [n, b], [b, 0]), tri([n, n], [a, n], [n, b]), tri([0, n], [0, a], [a, n])], in: [[b, 0], [n, b], [a, n], [0, a]]}; X.floor = K.poly([[0, 0], [n, 0], [n, n], [0, n]], 0xfffaf0, {up: true, z: 0.01}); W.ring([[0, 0], [n, 0], [n, n], [0, n]], COL.ink, 0.1, 0.09); const fl = (pts, c, o) => K.poly(pts, new S.THREE.MeshStandardMaterial({color: c, transparent: true, opacity: o, roughness: 1, depthWrite: false}), {up: true, z: 0.03}); X.c = fl(X.in, VIOLET, 0.6); X.b = fl([[0, a], [b, a], [b, n], [0, n]], ORANGE, 0); X.a = fl([[b, b], [n, b], [n, n], [b, n]], BLUE, 0); return X; };
async function always(S, W) {
	const {K} = W; W.room({field: false, trees: false}); K.top([P(-1.4, -1.2), P(15.4, 15)]); const X = proof(S, W), L = (t, x, y, c = '') => W.at([x, y], K.ltr(t), c); L('b', 4, -0.7); L('a', 11, -0.7); L('a', -0.8, 3); L('b', -0.8, 10); const c = L('c²', 7, 7, 'big'); await S.wait(3); S.sfx('tok'); const sides = [L('c', 4.7, 3.6), L('c', 10.4, 4.7)]; await S.wait(3.6); sides.forEach((l) => l.remove()); c.remove(); S.anim(1, (t) => { X.c.material.opacity = 0.6 - 0.25 * t; });
	await S.anim(1.7, (t) => X.t[3].slide([8, -6], t)); await S.anim(1.7, (t) => X.t[2].slide([-6, -8], t)); S.sfx('tok'); await S.anim(0.8, (t) => { X.c.material.opacity = 0.35 * (1 - t); X.a.material.opacity = X.b.material.opacity = 0.65 * t; }); L('b²', 4, 10, 'big'); await S.wait(0.5); L('a²', 11, 11, 'big'); S.sfx('good'); await S.wait(0.8); L('a² + b² = c²', 7, 5.1, 'y big');
}
async function missing(S, W) {
	const {K} = W, G = W.geo(3, 4); W.room({field: false}); W.wide(G); W.tri(G); const T = W.tiles(G); [...T.a, ...T.b].forEach((m) => { T.put(m, 'c'); m.material = K.mat(VIOLET); }); W.ring(G.sqA, BLUE, 0.1, 0.07); W.ring(G.sqB, ORANGE, 0.1, 0.07); W.ring(G.sqC, VIOLET, 0.1, 0.07); const c = W.at(G.cC, '25', 'big'); await S.wait(2.6); T.a.forEach((m) => m.material.color.set(BLUE)); c.set(K.ltr('25 − 9')); await T.fly(T.a, 'home', 1.6); W.at(G.cA, '9', 'big'); S.sfx('tok'); await S.wait(1.6); c.set(K.ltr('25 − 9 = 16')); await S.wait(1.2); T.b.forEach((m) => m.material.color.set(ORANGE)); c.remove(); await T.fly(T.b, 'home', 1.6); W.at(G.cB, '16', 'big'); S.sfx('tok'); await S.wait(0.9); W.at([4, 1.1], '4', 'y big'); S.sfx('good');
}
export const teach = [names, always, missing];
export function notes(S, W) { const G = F(W), {K} = W; W.room(); W.near(G); W.tri(G); W.at([-1, 3], K.ltr('a'), 'big'); W.at([4, -0.9], K.ltr('b'), 'big'); W.at([5, 3.7], K.ltr('c'), 'big'); }

// A rectangle with its diagonal. `c`: what is written on the diagonal.
const rect = (W, a, b, unit, {c = '', ground = 0xd9c9a6} = {}) => { const {K} = W, G = W.G = W.geo(a, b); W.room({field: false}); K.poly([G.O, G.B, [G.B[0], G.A[1]], G.A], ground, {up: true, z: 0.02}); W.ring([G.O, G.B, [G.B[0], G.A[1]], G.A], COL.ink, 0.08, 0.05); W.tri(G, {fill: false}); W.near(G); W.ls = [W.at([-1.1, G.A[1] / 2], `${a * unit} מ׳`), W.at([G.B[0] / 2, -0.85], `${b * unit} מ׳`)]; W.lc = W.at([G.mid[0] + 0.7, G.mid[1] + 0.75], c ? c : K.ltr('c'), c ? 'bad' : 'y'); return G; };
export function example(S, W) { W.see = null; rect(W, 9, 12, 1); }

export function view(S, W, ui, it) { W.ask = true; const ok = stage(S, W, it); W.ask = false; return ok; }
function stage(S, W, it) {
	const {K} = W, s = it.see; if (!s) return false; W.see = s;
	if (s === 'yard') rect(W, 9, 12, 1); else if (s === 'park') { rect(W, 5, 12, 10, {ground: 0x9fcb85}); for (const [x, y] of [[1, 0.8], [3, 0.7], [5, 2.7], [7.1, 2.6], [6.9, 1.6], [1.9, 0.9]]) if (Math.abs(x * 3.3333 / 8 + y - 3.3333) > 0.75) K.tree(x, -y, 0.45); } else if (s === 'mistake') rect(W, 6, 8, 1, {c: '14 מ׳'});
	else if (s === 'tiles') { const G = W.G = W.geo(3, 4); W.room({field: false}); W.wide(G); W.tri(G); W.tiles(G); W.ring(G.sqC, VIOLET, 0.1, 0.08); W.sq(G, 'C', 0.16); W.l = [W.at(G.cA, '9', 'big'), W.at(G.cB, '16', 'big'), W.at(G.cC, '?', 'y big')]; }
	else if (s === 'ladder') { W.room({field: false, trees: false}); W.ladder(); } else if (s === 'poles') { W.room({field: false, trees: false}); W.poles(); } else return false; return true;
}
const more = (S, W) => { const {K} = W;
	W.swing = setupSwing(S, W);
	// 1 unit = 1 m. The wall stands on x = 0, the ladder's foot is 5 m from it and its top is 12 m up.
	W.ladder = () => { K.box([60, 40, 0.4], 0xd5e6ef, [0, 19, -9], {shadow: false}); K.box([5, 14.5, 5], 0xd9a884, [-2.5, 7.25, -0.5]); K.box([5.3, 0.4, 5.3], 0x9b6a4e, [-2.5, 14.6, -0.5]); for (const y of [2.4, 5.6, 8.8, 12]) K.box([1.3, 1.6, 0.1], 0x5b86a8, [-3.5, y, 2.03], {shadow: false}); const g = W.lad = K.group([5, 0, 1]); g.rotation.z = Math.atan2(5, 12); for (const z of [-0.5, 0.5]) K.box([0.16, 13, 0.14], RED, [0, 6.5, z], {parent: g}); for (let i = 1; i < 19; i++) K.box([0.1, 0.1, 1], 0xf2efe8, [0, i * 0.68, 0], {parent: g, shadow: false}); K.front([[-5.2, W.low(-1.6, 14.8), 0], [6.6, 14.8, 1]], {dir: [0.22, 0.1, 1]}); K.right([0, 0.05, 1], [1, 0, 0], [0, 1, 0], 0.8, COL.ink, 0.06); K.line([[0, 0.05, 1], [5, 0.05, 1]], ORANGE, 0.07); K.label('5 מ׳', [2.5, -0.8, 1]); W.lc = K.label('13 מ׳', [4.5, 6.9, 1]); W.lh = K.label(K.ltr('h'), [-1.2, 6, 2.2], 'y'); K.line([[0.05, 0, 1], [0.05, 12, 1]], BLUE, 0.07); };
	W.poles = () => { K.box([80, 40, 0.4], 0xd5e6ef, [0, 19, -12], {shadow: false}); for (const [x, h] of [[0, 3], [8, 9]]) { K.cyl(0.14, h, 0x8a6242, [x, h / 2, 0]); K.cyl(0.4, 0.2, COL.grey, [x, 0.1, 0]); } W.cable = K.line([[0, 3, 0], [8, 9, 0]], COL.ink, 0.07); K.front([[-2.6, W.low(-1.6, 10.2), 0], [10.6, 10.2, 0]], {dir: [0, 0.03, 1]}); K.label('3 מ׳', [-1.3, 1.5, 0]); K.label('9 מ׳', [9.3, 4.5, 0]); K.line([[0, 0.05, 0.6], [8, 0.05, 0.6]], COL.ink, 0.05); K.label('8 מ׳', [4, -0.8, 0]); W.lc = K.label('?', [3.3, 6.7, 0], 'y big'); }; };

// Hint and first mistake: the picture shows what to look at, not the number.
function nudge(S, W) {
	const {K, see: s, G} = W; if (!s || W.hinted || W.done) return; W.hinted = true;
	if (s === 'yard' || s === 'park') { W.sq(G, 'A'); W.sq(G, 'B'); W.sq(G, 'C', 0.3); W.ring(G.sqC, VIOLET, 0.1, 0.07); const u = s === 'park' ? 10 : 1; W.at(G.cA, K.ltr(`${G.a * u}²`), 'big'); W.at(G.cB, K.ltr(`${G.b * u}²`), 'big'); W.lq = W.at(G.cC, K.ltr('c²'), 'y big'); W.lc.remove(); W.ls.forEach((l) => l.remove()); return W.wide(G, {sec: 0.8}); }
	if (s === 'tiles') return S.anim(0.5, (t) => [...W.T.a, ...W.T.b].forEach((m) => { m.position.y = 0.16 + 0.6 * Math.sin(t * Math.PI); }));
	if (s === 'mistake') { // Both legs laid end to end along the hypotenuse reach past its end.
		const at = (d) => P(G.A[0] + G.u[0] * d * G.s, G.A[1] + G.u[1] * d * G.s, 0.3), sh = (q) => [q[0] + G.n[0] * 0.55, q[1], q[2] - G.n[1] * 0.55]; K.line([sh(at(0)), sh(at(6))], BLUE, 0.1); K.line([sh(at(6)), sh(at(14))], ORANGE, 0.1); W.lc.remove(); W.over = W.at([G.B[0] + 2.1, -1.1], '14 מ׳', 'bad'); return K.top([P(-2.1, W.low(-3.4, G.A[1] + 1.3)), P(G.B[0] + 4.6, G.A[1] + 1.3)], {sec: 0.8}); }
	if (s === 'ladder') { W.lc.set('יתר: 13 מ׳'); W.lc.pos.x = 5; W.lh.set(`ניצב: ${K.ltr('h')}`); return; }
	if (s === 'poles') { K.dash([0, 3, 0], [8, 3, 0], ORANGE, 0.06, 14); K.right([8, 3, 0.1], [-1, 0, 0], [0, 1, 0], 0.7, COL.ink, 0.05); }
}
async function solve(S, W) {
	const {K, see: s, G} = W; if (!s || W.done) return; const my = W.tok; nudge(S, W); W.done = true; await S.wait(0.9); if (my !== W.tok) return;
	if (s === 'yard') W.lq.set(K.ltr('225 = 15²')); if (s === 'park') W.lq.set(K.ltr('16900 = 130²'));
	if (s === 'tiles') { const T = W.T; W.l[0].remove(); W.l[1].remove(); W.l[2].remove(); await T.fly(T.a, 'c', 1.2); if (my !== W.tok) return; await T.fly(T.b, 'c', 1.2); if (my !== W.tok) return; W.at(G.cC, K.ltr('9 + 16 = 25'), 'y big'); }
	if (s === 'mistake') W.at([3.1, 2.1], K.ltr('√100 = 10'), 'y'); if (s === 'ladder') W.lh.set(K.ltr('h = 12'));
	if (s === 'poles') { K.label('8 מ׳', [4.4, 2.3, 0]); K.label('6 מ׳', [6.9, 5.3, 0], 'g'); W.lc.set('10 מ׳'); }
}
export function wrong(S, W) { return nudge(S, W); } export function hint(S, W) { return nudge(S, W); } export function after(S, W) { return solve(S, W); }
export function end(S, W) { cover(S, W); }

// Measured on the meshes themselves.
export function probe(S, W) {
	const {K} = W, r = [], f = (x) => +x.toFixed(3), V = S.THREE.Vector3, d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), area = (L) => Math.abs(L.reduce((t, p, i) => { const q = L[(i + 1) % L.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
	const world = (m) => { m.updateWorldMatrix(true, false); const g = m.geometry.attributes.position, s = new Map(); for (let i = 0; i < g.count; i++) { const v = new V().fromBufferAttribute(g, i).applyMatrix4(m.matrixWorld); s.set(`${v.x.toFixed(3)},${v.z.toFixed(3)}`, [v.x, -v.z]); } return [...s.values()]; };
	W.room(); const G = F(W); r.push(['field width', f(K.size(W.field.children[0])[2]), 6], ['diagonal of the field', f(d(G.A, G.B)), 10]);
	for (const [a, b, c] of [[6, 8, 10], [3, 4, 5]]) { W.room({field: false}); const H = W.geo(a, b), T = W.tiles(H), all = [...T.a, ...T.b], q = world(W.sq(H, 'C')); r.push([`${a},${b}: tiles`, all.length, c * c], [`${a},${b}: big square from its mesh`, f(area(H.sqC) / H.s ** 2), c * c], [`${a},${b}: corners of the big square`, q.length, 4]); all.forEach((m) => T.put(m, 'c')); let bad = 0, near = 1e9; all.forEach((m, i) => { const p = [m.position.x - H.A[0], -m.position.z - H.A[1]], x = (p[0] * H.u[0] + p[1] * H.u[1]) / H.s, y = (p[0] * H.n[0] + p[1] * H.n[1]) / H.s; if (x < 0.49 || y < 0.49 || x > c - 0.49 || y > c - 0.49) bad++; for (let j = 0; j < i; j++) near = Math.min(near, m.position.distanceTo(all[j].position) / H.s); }); r.push([`${a},${b}: tiles outside the big square`, bad, 0], [`${a},${b}: closest two tiles`, f(near), 1]); }
	W.room({field: false}); const D = W.swing(); for (const [deg, v] of [[60, 52], [90, 100], [120, 148]]) { D.set(deg); r.push([`angle ${deg}: big square`, f(area(world(D.parts[2]).length === 4 ? D.g.sqC : [])), v], [`angle ${deg}: small squares`, f(area(D.g.sqA) + area(D.g.sqB)), 100]); }
	W.room({field: false}); const X = proof(S, W), e = X.in, dot = (e[1][0] - e[0][0]) * (e[2][0] - e[1][0]) + (e[1][1] - e[0][1]) * (e[2][1] - e[1][1]); r.push(['proof: inner side', f(d(e[0], e[1])), 10], ['proof: inner angle is right', dot, 0], ['proof: triangles and inner square fill the frame', X.t.reduce((t, m) => t + area(m.pts), 0) + area(e), X.n ** 2]);
	X.t[3].slide([8, -6], 1); X.t[2].slide([-6, -8], 1); const bb = (a, b) => { const q = [...world(a), ...world(b)], x = q.map((v) => v[0]), y = q.map((v) => v[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)].map((v) => f(v) + 0).join(' '); }; r.push(['proof: first rectangle', bb(X.t[0], X.t[2]), '0 0 8 6'], ['proof: second rectangle', bb(X.t[1], X.t[3]), '8 0 14 8']);
	W.room({field: false, trees: false}); W.ladder(); W.lad.updateWorldMatrix(true, true); const top = new V(0, 13, 0).applyMatrix4(W.lad.matrixWorld); r.push(['ladder top touches the wall', f(top.x), 0], ['ladder top height', f(top.y), 12]); W.poles(); const s = K.size(W.cable); r.push(['cable: across', Math.round(s[0]), 8], ['cable: up', Math.round(s[1]), 6]);
	return r;
}
