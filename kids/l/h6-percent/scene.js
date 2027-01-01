// h6-percent: a sports shop. A price is a tower: its height is the price times one fixed scale, so towers that stand together can be compared.
// Blue = the whole, orange = the percent we talk about, yellow = the percent ruler (100% is always the top of its own tower).
import {makeKit, C as COL} from '../../js/kit.js';
const INK = COL.ink, BLUE = 0x3f78cf, OR = 0xf08a24, YE = 0xffc928, D = 1.6, ZF = D / 2, lin = {easing: (t) => t}, NIS = (v) => `${v} ש״ח`;
export async function setup(S) {
	const K = makeKit(S), {THREE} = S, W = {K}, sh = S.sun.shadow.camera; Object.assign(sh, {left: -16, right: 16, top: 16, bottom: -10, far: 70}); sh.updateProjectionMatrix(); S.sun.position.set(-7, 16, 14);
	W.ex = (...p) => K.ltr(p.map((x) => (Array.isArray(x) ? K.fr(...x) : x)).join(' '));
	// front: a plain wall for measuring. Otherwise the shop itself.
	W.room = ({front = true} = {}) => {
		K.start(); S.camera.near = front ? 10 : 0.3; W.step = 0; K.ground(0xd9b98c, 200); K.box([200, 60, 0.4], 0xf3ead9, [0, 28, -7], {shadow: false}); K.box([200, 0.5, 0.3], 0xb98f5f, [0, 0.25, -6.7], {shadow: false}); if (front) { K.box([200, 40, 0.1], 0xd9b98c, [0, -20.02, 0], {shadow: false}); return; }
		const col = [0x7fa9d8, 0xe0a070, 0x86bfa0, 0xd98c93, 0xc9b56a]; for (const x of [-8.5, 0, 8.5]) { K.box([7.2, 7, 0.15], 0xe6d3b3, [x, 3.9, -6.6]); for (const y of [1.2, 3.3, 5.4]) { K.box([7.2, 0.14, 1.3], 0xb98f5f, [x, y, -5.9]); for (let i = 0; i < 6; i++) { const q = (i * 7 + Math.round(y * 3) + Math.round(x)) % 5, h = 0.7 + Math.abs(q) * 0.13; K.box([0.85, h, 0.8], col[Math.abs(q)], [x - 2.9 + i * 1.16, y + 0.07 + h / 2, -5.9]); } } }
	};
	const unit = new THREE.BoxGeometry(1, 1, 1), part = (g, c, w, h, y, d = D) => { const m = new THREE.Mesh(unit, K.mat(c, {roughness: 0.6})); m.scale.set(w, Math.max(h, 1e-5), d); m.position.y = y + h / 2; m.castShadow = m.receiveShadow = true; m.visible = h > 1e-6; g.add(m); return m; };
	// A price tower. share(p): p of it is orange, at the top (a discount) or at the bottom. coins: a thin line every 10 shekels.
	W.tower = (x, price, {k = 0.04, w = 1.9, coins = true} = {}) => {
		const g = K.group([x, 0, 0]); g.price = price; g.h = price * k; g.w = w; g.x = x; g.rest = new THREE.Group(); g.piece = new THREE.Group(); g.add(g.rest, g.piece); g.cuts = [];
		const lines = (q, y0, h) => { if (coins) for (let v = 10; v < price; v += 10) { const y = v * k; if (y > y0 + 1e-6 && y < y0 + h - 1e-6) { const m = new THREE.Mesh(unit, new THREE.MeshBasicMaterial({color: 0xffffff, transparent: true, opacity: 0.45})); m.scale.set(w, 0.03, 0.02); m.position.set(0, y - y0, ZF + 0.012); q.add(m); } } };
		g.share = (p, top = true) => { g.p = p; for (const q of [g.rest, g.piece]) q.clear(); const a = g.h * p, b = g.h - a, yp = top ? b : 0, yr = top ? 0 : a; g.piece.position.set(0, yp, 0); g.rest.position.set(0, yr, 0); g.orange = part(g.piece, OR, w, a, 0); g.blue = part(g.rest, BLUE, w, b, 0); lines(g.piece, yp, a); lines(g.rest, yr, b); return g; };
		// n equal parts, drawn on the front.
		g.split = (n) => { g.cuts.forEach((m) => g.remove(m)); g.cuts = Array.from({length: n - 1}, (_, i) => { const m = new THREE.Mesh(unit, new THREE.MeshBasicMaterial({color: INK})); m.scale.set(w + 0.06, 0.05, 0.03); m.position.set(0, g.h * (i + 1) / n, ZF + 0.03); g.add(m); return m; }); return g; };
		g.at = (f, dx = 0) => [x + dx, g.h * f, ZF + 0.1]; return g.share(0);
	};
	// The percent ruler: marks at p% of its length. set(h) stretches it.
	W.ruler = (x, h, marks, {knob = false} = {}) => {
		const g = K.group([x, 0, ZF]), bar = (w, y, c = YE) => { const m = new THREE.Mesh(unit, K.mat(c)); m.scale.set(w, y, 0.12); g.add(m); return m; }; g.spine = bar(0.13, 1); g.marks = marks; g.tk = marks.map(() => bar(0.5, 0.07)); g.lb = marks.map((p) => K.label(K.ltr(`${p}%`), [x + 0.85, 0, ZF], p === 100 ? 'y' : '')); if (knob) { g.knob = K.ball(0.34, 0xe5a800, [0, 0, 0.1], {parent: g}); g.pad = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.2, 0.4), new THREE.MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false})); g.add(g.pad); }
		g.set = (v) => { g.h = v; g.spine.scale.y = v; g.spine.position.y = v / 2; marks.forEach((p, i) => { g.tk[i].position.y = v * p / 100; g.lb[i].pos.y = v * p / 100; }); if (knob) { g.knob.position.y = v; g.pad.position.y = v; } return g; }; return g.set(h);
	};
	W.wide = (x0, x1, y1, {y0 = -0.9, ...o} = {}) => K.front([[x0, y0, 0], [x1, y1, ZF]], {dir: [0, 0.03, 1], ...o});
	W.lab = (t, x, y, cls = '') => K.label(t, [x, y, ZF + 0.1], cls);
	W.ballM = (x, y, z, r = 0.62) => { const g = K.group([x, y + r, z]); K.ball(r, K.mat(0xd9762b, {roughness: 0.85}), [0, 0, 0], {parent: g}); const m = new THREE.MeshBasicMaterial({color: 0x33231a}), ring = (rx, ry, q = r) => { const t = new THREE.Mesh(new THREE.TorusGeometry(q, 0.022, 8, 60), m); t.rotation.set(rx, ry, 0); g.add(t); return t; }; ring(0, 0); ring(0, Math.PI / 2); ring(Math.PI / 2, 0); g.rotation.set(0.35, 0.5, 0.2); return g; };
	W.scooter = (x, y, z) => { const g = K.group([x, y, z]), T = 0x2b3142; for (const wx of [-1.05, 1.05]) { const w = K.cyl(0.27, 0.13, T, [wx, 0.27, 0], {parent: g}); w.rotation.x = Math.PI / 2; const c = K.cyl(0.13, 0.15, 0xdfe5ee, [wx, 0.27, 0], {parent: g}); c.rotation.x = Math.PI / 2; } K.box([1.75, 0.1, 0.42], 0x2f9e9a, [-0.1, 0.36, 0], {parent: g}); g.add(K.bar([1.05, 0.3, 0], [0.72, 2.35, 0], 0x2f9e9a, 0.06)); g.add(K.bar([0.72, 2.35, -0.48], [0.72, 2.35, 0.48], T, 0.06)); for (const s of [-1, 1]) g.add(K.bar([0.72, 2.35, s * 0.3], [0.72, 2.35, s * 0.56], 0xd2453b, 0.085)); return g; };
	W.stand = (x, w) => { K.box([w, 1, 1.8], 0xffffff, [x, 0.5, 0]); K.box([w + 0.15, 0.1, 1.95], 0xb98f5f, [x, 1.02, 0]); };
	W.shop = () => { W.room({front: false}); W.stand(-2.3, 2); W.stand(2.1, 3.3); W.ballM(-2.3, 1.07, 0); W.scooter(2.1, 1.07, 0); K.sign('\u202B80 ש״ח\u202C', [-2.3, 0.5, 0.93], {w: 1.8, hh: 0.84, size: 150}); K.sign('\u202B200 ש״ח\u202C', [2.1, 0.5, 0.93], {w: 2.1, hh: 0.84, size: 150}); };
	W.offer = (x, y) => { const g = K.group([x, y + 1.4, 0]); for (const s of [-0.8, 0.8]) g.add(K.bar([s, 0, 0], [s, -0.95, 0], 0x6b7385, 0.02)); K.box([2.3, 0.95, 0.08], 0xffffff, [0, -1.4, 0], {parent: g}); const m = K.sign('\u202B25% הנחה\u202C', [0, -1.4, 0.05], {w: 2.2, hh: 0.85, size: 104, bg: '#c9302c', fg: '#ffffff'}); K.kept = K.kept.filter((o) => o !== m); g.add(m); return g; };
	return W;
}
const VIEW = [[-4, 0, -1], [4.3, 5, 1]], DIR = [0.1, 0.16, 1];
export function cover(S, W) { W.shop(); W.offer(-2.3, 4); W.offer(2.1, 4.6); W.K.fit(VIEW, {dir: DIR}); }
export async function hook(S, W) { W.shop(); W.K.fit(VIEW, {dir: DIR}); await S.wait(5.8); for (const [x, y] of [[-2.3, 4], [2.1, 4.6]]) { const g = W.offer(x, y), y1 = g.position.y; await S.anim(0.8, (t) => { g.position.y = y1 + 4 * (1 - t); g.rotation.z = 0.12 * Math.sin(t * 9) * (1 - t); }); S.sfx('tok'); await S.wait(0.4); } }
async function hundred(S, W) {
	const {K} = W, a = 0.62, T = []; W.room(); for (let r = 0; r < 10; r++) for (let c = 0; c < 10; c++) { const m = K.box([a * 0.93, a * 0.93, 0.25], BLUE, [(c - 4.5) * a, (r + 0.5) * a, ZF - 0.2]); m.c = c; m.r = r; T.push(m); } W.tiles = T; W.wide(-4.6, 4.6, 6.7, {y0: -1}); await S.wait(3.6); const on = (m) => m.material.color.set(OR); on(T[0]); S.sfx('tok'); const l = W.lab('1%', -3.8, a / 2, 'y big'); await S.wait(2.6); l.remove();
	const Q = T.filter((m) => m.r < 5 && m.c < 5); for (let i = 1; i < 25; i++) { on(Q[i]); if (i % 5 === 4) S.sfx('tok'); await S.wait(0.1); } W.lab(K.ltr('25%'), -2.5 * a, 2.5 * a, 'y big'); await S.wait(3.2); for (const [p, q] of [[[0, 0, ZF], [0, 10 * a, ZF]], [[-5 * a, 5 * a, ZF], [5 * a, 5 * a, ZF]]]) K.add(K.bar(p, q, INK, 0.05)); S.sfx('tok'); W.lab(W.ex('25% =', [25, 100], '=', [1, 4]), 0, -0.65, 'big'); S.sfx('good');
}
async function stretch(S, W) {
	W.room(); const k = 0.05, A = W.tower(-3.4, 40, {k}), B = W.tower(1.6, 120, {k}); W.wide(-5.2, 4.9, 6.7); W.lab(NIS(40), -3.4, -0.5); W.lab(NIS(120), 1.6, -0.5); await S.wait(4.6); const R = [W.ruler(-1.9, 1, [0, 50, 100]), W.ruler(3.1, 1, [0, 50, 100])]; S.sfx('tok'); await S.anim(1.6, (t) => { R[0].set(1 + t); R[1].set(1 + 5 * t); }); S.sfx('good'); await S.wait(4.4); await S.anim(1, (t) => { A.share(t / 2, false); B.share(t / 2, false); }); S.sfx('tok'); await S.wait(3.4); W.lab(NIS(20), -3.4, 0.5, 'y'); S.sfx('tok'); await S.wait(1.3); W.lab(NIS(60), 1.6, 1.5, 'y big'); S.sfx('tok');
}
async function tenth(S, W) {
	const {K} = W; W.room(); const T = W.tower(-1, 150, {k: 0.042, coins: false}), H = T.h; W.wide(-5.4, 4.6, 7, {y0: -1.3}); W.lab(NIS(150), -3.2, H); W.ruler(0.6, H, [0, 10, 30, 100]); await S.wait(3.2); T.split(10); S.sfx('tok'); await S.wait(0.7); T.share(0.1, false); const l = W.lab(NIS(15), -3.2, H * 0.05, 'y'); S.sfx('tok'); await S.wait(3.2); T.share(0.2, false); S.sfx('tok'); await S.wait(0.7); T.share(0.3, false); S.sfx('tok'); await S.wait(0.6); l.remove(); W.lab(K.ltr('3 × 15 = 45'), -3.2, H * 0.15, 'y'); await S.wait(3.6); W.lab(W.ex([30, 100], '× 150 = 45'), -0.6, -0.8, 'big'); S.sfx('good');
}
export const teach = [hundred, stretch, tenth];
export function notes(S, W) { W.room(); const T = W.tower(-0.6, 120, {k: 0.05}).share(0.25, false).split(4); W.wide(-3.4, 2.8, 6.6, {y0: -0.5}); W.ruler(1, T.h, [0, 25, 50, 75, 100]); for (const v of [0, 30, 60, 90, 120]) W.lab(`${v}`, -2.2, v * 0.05); }
const AX = -4.3, BX = 1.1, K0 = 0.04;
export async function lab(S, W, ui) {
	const {K, C} = W, {THREE} = S, L = C.lab, slim = innerWidth < 600; W.room(); const A = W.tower(AX, 80), B = W.tower(BX, 200), RA = W.ruler(AX + 1.6, 1.6, [0, 25, 50, 75, 100], {knob: true}), RB = W.ruler(BX + 1.6, 1.6, [0, 25, 50, 75, 100], {knob: true}); W.A = A; W.B = B; W.R = [RA, RB]; W.wide(-5.8, 10.4, 8.8, {y0: -1.1}); W.lab(slim ? 'כדורסל<br>80 ש״ח' : `כדורסל: ${NIS(80)}`, AX, slim ? -1.1 : -0.6); W.lab(slim ? 'קורקינט<br>200 ש״ח' : `קורקינט: ${NIS(200)}`, BX, slim ? -1.1 : -0.6);
	// 1. Every ruler is stretched to its own tower. Labels of a short ruler would collide, so only 100% is shown until it is long enough.
	const tidy = (r) => r.lb.forEach((l, i) => l.hide((r.h < (slim ? 5 : 2.9) && i > 0 && i < 4) || (slim && i === 0))), fit = (r, t) => Math.abs(r.h - t.h) < 1e-6, tell = () => ui.read([['כדורסל, 100%', fit(RA, A) ? NIS(80) : '?', fit(RA, A)], ['קורקינט, 100%', fit(RB, B) ? NIS(200) : '?', fit(RB, B)]]); [RA, RB].forEach(tidy); tell(); ui.instr(L.rule.t, L.rule);
	let ar = K.add(K.arrow([BX + 1.6, 2.3, ZF + 0.6], [BX + 1.6, 4.4, ZF + 0.6], INK, 0.07)), y0 = 0, h0 = 0; const gone = () => { if (ar) { K.drop(ar); ar = null; } }, own = (r) => (r === RA ? A : B), put = (r, h) => { r.set(h); tidy(r); tell(); };
	let stop = ui.drag([RA, RB], {normal: [0, 0, 1], at: [0, 0, ZF], start: (o, p) => { gone(); y0 = p.y; h0 = o.h; }, on: (p, _, o) => { const t = own(o).h; let h = Math.max(0.8, Math.min(8.5, h0 + p.y - y0)); if (Math.abs(h - t) < 0.28) h = t; const was = fit(o, own(o)); put(o, h); if (!was && h === t) S.sfx('tok'); }}); await ui.until(() => fit(RA, A) && fit(RB, B), () => { put(RA, A.h); put(RB, B.h); }); stop(); gone(); S.sfx('good'); [RA, RB].forEach((r) => { r.knob.visible = false; r.remove(r.pad); }); await S.wait(0.8);
	// 2. Cut a quarter off each price. The knife moves in steps of 5%.
	const cut = async (T, say, to, big) => {
		const g = K.group([T.x, T.h, 0]); K.box([T.w + 0.5, 0.07, 0.1], 0x5b6784, [-0.1, 0, ZF + 0.14], {parent: g}); K.ball(0.3, 0xc9302c, [-T.w / 2 - 0.45, 0, ZF + 0.14], {parent: g}); const pad = K.box([T.w + 2, 1.7, 0.3], new THREE.MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false}), [-0.2, 0, ZF + 0.3], {parent: g, shadow: false}); let p = 0, held = false; W.knife = g; const show = () => ui.read([['חותכים', `${p}%`, p === 25 && !held], ['יורדים', NIS(T.price * p / 100)]]), move = (v) => { p = v; T.share(v / 100); g.position.y = T.h * (1 - v / 100); show(); }; move(0); ui.instr(say.t, say); ar = K.add(K.arrow([T.x - 1.95, T.h - 0.1, ZF + 0.5], [T.x - 1.95, T.h - 1.1, ZF + 0.5], INK, 0.06)); let yy = 0, pp = 0;
		const off = ui.drag([g], {normal: [0, 0, 1], at: [0, 0, ZF], start: (o, q) => { gone(); held = true; yy = q.y; pp = p; show(); }, on: (q) => { const v = Math.max(0, Math.min(95, Math.round((pp + (yy - q.y) / T.h * 100) / 5) * 5)); if (v !== p) { S.sfx('tok'); move(v); } }, end: () => { held = false; show(); }}); await ui.until(() => p === 25 && !held, () => move(25)); off(); gone(); K.drop(g); void pad; S.sfx('good'); const c = T.piece, y = c.position.y, dx = to - T.x; await S.anim(1.5, (t) => c.position.set(dx * t, y * (1 - t), 2.6 * Math.sin(Math.PI * t))); S.sfx('tok'); W.lab(NIS(T.price / 4), to, T.h / 4 + 0.55, big ? 'y big' : 'y'); await S.wait(0.9);
	};
	await cut(A, L.cutA, 6.2, false); await cut(B, L.cutB, 8.8, true); W.lab(K.ltr('25%'), 7.5, slim ? -1.1 : -0.6, 'y big'); ui.read([['25% מכדורסל', NIS(20)], ['25% מקורקינט', NIS(50), true]]); ui.instr(L.both.t, L.both); await S.wait(1.5); await ui.button('ממשיכים');
	// 3. The percent stays, the whole changes: look for the price whose quarter is 30 shekels.
	W.room(); W.wide(-5, 5, 10.2, {y0: -1}); let T = null, v = 80, at = 0; const R = W.ruler(1.1, 3.2, [0, 25, 50, 75, 100]), lp = W.lab('', -0.5, -0.55), lc = W.lab('', -3.2, 2, 'y'), set = (q) => { v = q; at = performance.now(); if (T) K.drop(T); T = W.T = W.tower(-0.5, q).share(0.25); T.split(4); R.set(T.h); R.lb.forEach((l, i) => l.hide((T.h < (slim ? 5 : 2.9) && i % 2 === 1) || (slim && (i === 0 || (i === 2 && T.h < 2.5))))); lp.set(`מחיר: ${NIS(q)}`); lc.set(NIS(q / 4)).pos.y = T.h * 0.875; ui.read([['מחיר', NIS(q)], ['25% ממנו', NIS(q / 4), q === 120]]); }; ui.instr(L.find.t, L.find); ui.read([]); const sl = ui.slider({label: 'המחיר', min: 40, max: 240, step: 20, value: 200, fmt: (q) => NIS(q), onInput: (q) => { S.sfx('tok'); set(q); }});
	await ui.until(() => v === 120 && (S.fast || performance.now() - at > 800), () => sl.set(120)); sl.lock(); S.sfx('good'); W.lab(K.ltr('120 : 4 = 30'), 3.2, 8, 'big'); await S.wait(0.8); await ui.button('מה גילינו?');
}
// One tower of height 6. n equal parts, m of them are the answer's share. Stage 0: what the question gives. 1: the equal parts. 2: the numbers.
const P = {layers: {whole: 100, n: 10, m: 4, low: true}, helmet: {whole: 120, n: 4, m: 1}, shoes: {whole: 180, n: 10, m: 2}, coat: {whole: 160, n: 10, m: 3}, sold: {whole: 60, n: 4, m: 1, low: true, unit: 'כרטיסים'}, sold2: {whole: 80, n: 5, m: 2, low: true, unit: 'כרטיסים'}}, H = 6;
function draw(W, id) {
	const o = P[id]; W.room(); const T = W.T = W.tower(-0.4, o.whole, {k: H / o.whole, coins: false}), share = o.n && o.m / o.n; W.wide(-4, 2.9, 6.7, {y0: -0.6}); if (id === 'layers') T.split(10); if (o.low) T.share(share, false); W.RL = W.ruler(1.2, H, [0, 100]); if (id !== 'layers') W.lab(o.unit ? `${o.whole} ${o.unit}` : NIS(o.whole), -2.7, H); if (o.unit) W.lab(`${o.whole * share} נמכרו`, -2.7, H * share / 2, 'y'); return true;
}
function pair(W) { W.room(); const k = 0.022; W.two = [W.tower(-2.5, 50, {k, coins: false}), W.tower(1, 300, {k, coins: false})]; W.wide(-4.2, 3.4, 7.2, {y0: -1}); W.lab('50', -2.5, -0.5); W.lab('300', 1, -0.5); return true; }
function table(W) { W.room(); W.T = W.tower(-0.6, 200, {k: 0.03, coins: false}); W.wide(-3.6, 3.6, 7.3, {y0: -0.6}); W.lab(NIS(200), -2.8, 6); return true; }
export function example(S, W) { draw(W, 'coat'); }
export function view(S, W, ui, it) { if (it.see === 'naama') return pair(W); if (it.see === 'updown') return table(W); if (!P[it.see]) return false; draw(W, it.see); if (it.see === 'coat') { W.T.split(10).share(0.1); W.l16 = W.lab(`10%: ${NIS(16)}`, -2.9, H * 0.95 - 0.55, 'y'); } return true; }
async function show(S, W, it, final) {
	const {K} = W, from = W.step; if (from >= (final ? 2 : 1)) return; W.step = final ? 2 : 1; const id = it.see, T = W.T;
	if (id === 'naama') { if (from < 1) { W.two.forEach((t) => t.split(5).share(0.2)); S.sfx('tok'); } if (final) { W.lab('10', -3.85, 0.99, 'y'); W.lab('60', -0.5, 5.94, 'y big'); } return; }
	if (id === 'updown') { if (from < 1) { W.up = K.box([1.9, 0.6, D], OR, [-0.6, 6.3, 0]); W.l1 = W.lab('ועוד 10% מ־200', 1.9, 6.3); S.sfx('tok'); } if (final) { await S.wait(0.5); W.l1.remove(); K.drop(W.up); K.drop(T); W.T = W.tower(-0.6, 220, {k: 0.03, coins: false}).share(0.1); W.lab('פחות 10% מ־220', 1.9, 6.27, 'y'); K.add(K.bar([-1.9, 6, ZF + 0.1], [0.6, 6, ZF + 0.1], INK, 0.025)); S.sfx('tok'); await S.wait(0.8); W.lab(NIS(198), -0.6, 3, 'y big'); } return; }
	const o = P[id]; if (!o) return; const s = o.m / o.n, a = o.whole * s;
	if (from < 1) { T.split(o.n); S.sfx('tok'); }
	if (!final) return; W.l16?.remove(); W.l16 = null; if (!o.low) await S.anim(0.8, (t) => T.share(s * t)); const y = o.low ? H * s : H * (1 - s); W.RL.lb.forEach((l) => l.remove()); K.drop(W.RL); W.RL = W.ruler(1.2, H, o.low ? [0, s * 100, 100] : [0, 100]);
	if (!o.low) { K.add(K.bar([0.75, y, ZF + 0.1], [0.75, H, ZF + 0.1], OR, 0.07)); W.lab(K.ltr(`${s * 100}%`), 2.05, (y + H) / 2, 'y'); W.lab(NIS(a), -0.4, (y + H) / 2, 'y big'); if (id !== 'coat') W.lab(NIS(o.whole - a), -0.4, y / 2, 'big'); } S.sfx('good');
}
export const wrong = (S, W, ui, it) => { if (it.see) show(S, W, it, false); }, hint = wrong, after = (S, W, ui, it) => { if (it.see) show(S, W, it, true); };
export function end(S, W) { cover(S, W); }
// Heights measured from the meshes, in shekels and in percents.
export function probe(S, W) {
	const {K} = W, out = [], h = (m) => K.size(m)[1]; W.room(); const A = W.tower(AX, 80).share(0.25), B = W.tower(BX, 200).share(0.25);
	out.push(['25% of 80', h(A.orange) / K0, 20, 1e-6], ['25% of 200', h(B.orange) / K0, 50, 1e-6], ['rest of 80', h(A.blue) / K0, 60, 1e-6], ['rest of 200', h(B.blue) / K0, 150, 1e-6], ['coin lines of 200', B.children.slice(0, 2).reduce((s, g) => s + g.children.length - 1, 0), 18]);
	for (const [T, q] of [[A, 80], [B, 200]]) { const r = W.ruler(0, T.h, [0, 25, 50, 75, 100]); out.push([`ruler of ${q}: 25%`, r.tk[1].position.y / K0, q / 4, 1e-6], [`ruler of ${q}: 100%`, r.tk[4].position.y, h(T.orange) + h(T.blue), 1e-6]); T.split(4); out.push([`fourths of ${q}`, T.cuts[1].position.y - T.cuts[0].position.y, h(T.orange), 1e-6]); }
	const C = W.tower(0, 120).share(0.25); out.push(['lab: 25% of 120', h(C.orange) / K0, 30, 1e-6]);
	for (const [id, o] of Object.entries(P)) { draw(W, id); W.T.share(o.m / o.n); out.push([`${id}: share`, h(W.T.orange) / (H / o.whole), {layers: 40, helmet: 30, shoes: 36, coat: 48, sold: 15, sold2: 32}[id], 1e-6]); }
	pair(W); W.two.forEach((t) => t.share(0.2)); out.push(['20% of 50', h(W.two[0].orange) / 0.022, 10, 1e-6], ['20% of 300', h(W.two[1].orange) / 0.022, 60, 1e-6]); W.room(); const U = W.tower(0, 220, {k: 0.03}).share(0.1); out.push(['up and down', h(U.blue) / 0.03, 198, 1e-6]); return out;
}
