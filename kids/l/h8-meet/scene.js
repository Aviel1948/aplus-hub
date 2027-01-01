// h8-meet: a promenade by the sea. 1 unit = 1 m along the road (−z), and sx units = 1 second along the graph (+x).
// The graph is painted on the square beside the road, so a rider and the point on the graph are always at the same height on the screen.
// Orange = Tamar on a bike, blue = Idan on a scooter, yellow = now / the meeting.
import {makeKit, C as COL} from '../../js/kit.js';
const TA = COL.orange, ID = COL.blue, NOW = COL.yellow, INK = COL.ink, LT = -2.5, LI = -4.3, fmt = (v) => `${Math.round(v * 10) / 10}`.replace('-', '−');
export async function setup(S) {
	await Promise.all([600, 700, 800].map((w) => document.fonts.load(`${w} 40px Heebo`, 'אב12xy').catch(() => {}))); // text printed on boards needs the font first
	const K = makeKit(S), {THREE} = S, W = {K, S}, V = (a) => new THREE.Vector3(...a);
	Object.assign(S.sun.shadow.camera, {left: -26, right: 26, top: 26, bottom: -26, far: 80}); S.sun.shadow.camera.updateProjectionMatrix(); S.sun.position.set(9, 26, 7); const start0 = K.start, front0 = K.front; K.start = () => { S.camera.near = 1; start0(); }; K.front = (b, o) => { S.camera.near = 25; return front0(b, o); }; // straight pictures are taken from far away: a larger near plane keeps thin layers apart
	const limb = (a, b, r, color, parent) => { const p = V(a), q = V(b), m = K.mesh(new THREE.CapsuleGeometry(r, 1, 6, 12), color, [0, 0, 0], {parent}); m.set = (p, q) => { const L = p.distanceTo(q); m.scale.set(1, L / (1 + 2 * r), 1); m.position.copy(p).add(q).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.clone().sub(p).normalize()); }; m.set(p, q); return m; };
	// A rider, side view, riding to the right. put(path, x): the front wheel touches the path at x.
	W.bike = (shirt = COL.orange, z = 0) => {
		const g = K.group([0, 0, z]), R = 0.34, D = 0.52, wheels = [-D, D].map((x) => { const w = new THREE.Group(); w.position.set(x, R, 0); g.add(w); K.mesh(new THREE.TorusGeometry(R - 0.03, 0.03, 10, 40), 0x1d2433, [0, 0, 0], {parent: w}); for (let i = 0; i < 4; i++) { const s = K.cyl(0.008, 2 * R - 0.06, 0xaab4c6, [0, 0, 0], {parent: w}); s.rotation.z = i * Math.PI / 4; } return w; });
		const F = 0xf4f6fb, P = {bb: [-0.06, 0.3, 0], seat: [-0.2, 0.86, 0], head: [0.36, 0.84, 0]}; [[P.bb, P.seat], [P.bb, P.head], [P.seat.map((v, i) => (i === 1 ? 0.76 : v)), P.head], [P.bb, [-D, R, 0]], [[-D, R, 0], P.seat.map((v, i) => (i === 1 ? 0.76 : v))], [P.head, [D, R, 0]]].forEach(([a, b]) => limb(a, b, 0.024, F, g));
		K.box([0.24, 0.05, 0.12], 0x1d2433, P.seat, {parent: g}); limb(P.head, [0.4, 1.0, 0], 0.02, 0x1d2433, g); limb([0.4, 1.0, -0.2], [0.4, 1.0, 0.2], 0.022, 0x1d2433, g);
		const hip = V([-0.17, 0.95, 0]), sh = V([0.14, 1.4, 0]), SK = 0xd9a07a, PANTS = 0x2b3a5e; limb(hip.toArray(), sh.toArray(), 0.14, shirt, g); for (const s of [-1, 1]) { limb([0.15, 1.38, s * 0.17], [0.27, 1.1, s * 0.21], 0.045, shirt, g); limb([0.27, 1.1, s * 0.21], [0.41, 1.02, s * 0.17], 0.038, SK, g); }
		K.ball(0.125, SK, [0.24, 1.66, 0], {parent: g}); const hel = K.mesh(new THREE.SphereGeometry(0.155, 24, 12, 0, 7, 0, Math.PI / 2), shirt, [0.23, 1.68, 0], {parent: g}); hel.scale.set(1.15, 0.9, 1); hel.rotation.z = -0.12;
		const legs = [-1, 1].map((s) => ({s, up: limb([0, 0, 0], [0, 1, 0], 0.062, PANTS, g), lo: limb([0, 0, 0], [0, 1, 0], 0.046, PANTS, g), shoe: K.box([0.2, 0.07, 0.09], 0x1d2433, [0, 0, 0], {parent: g})}));
		g.pedal = (a) => legs.forEach((l) => { const f = V([P.bb[0] + 0.15 * Math.cos(-a + (l.s > 0 ? Math.PI : 0)), P.bb[1] + 0.15 * Math.sin(-a + (l.s > 0 ? Math.PI : 0)) + 0.05, l.s * 0.1]), h0 = V([hip.x, hip.y, l.s * 0.08]), d = h0.distanceTo(f), T = 0.42, mid = h0.clone().add(f).multiplyScalar(0.5), k = Math.sqrt(Math.max(0, T * T - d * d / 4)), dir = f.clone().sub(h0).normalize(), n = new THREE.Vector3(-dir.y, dir.x, 0), kn = mid.addScaledVector(n.x > 0 ? n : n.negate(), k); l.up.set(h0, kn); l.lo.set(kn, f); l.shoe.position.copy(f).add(V([0.04, -0.03, 0])); });
		g.wheels = wheels; g.pedal(0); return g;
	};
	// A kick scooter with a standing rider, along +x.
	W.scooter = (shirt = ID) => { const g = K.group(), SK = 0xc98d66, PANTS = 0x2b3a5e, wheels = [-0.42, 0.46].map((x) => { const w = new THREE.Group(); w.position.set(x, 0.1, 0); g.add(w); const m = K.cyl(0.1, 0.05, 0x1d2433, [0, 0, 0], {parent: w}); m.rotation.x = Math.PI / 2; return w; }); K.box([0.72, 0.05, 0.16], 0xf4f6fb, [-0.02, 0.16, 0], {parent: g}); limb([0.44, 0.14, 0], [0.34, 1.02, 0], 0.024, 0xf4f6fb, g); limb([0.34, 1.02, -0.22], [0.34, 1.02, 0.22], 0.022, 0x1d2433, g);
		limb([-0.14, 0.22, 0.07], [-0.08, 0.9, 0.08], 0.065, PANTS, g); const push = limb([-0.14, 0.22, -0.1], [-0.08, 0.9, -0.08], 0.065, PANTS, g); limb([-0.08, 0.95, 0], [0.04, 1.42, 0], 0.14, shirt, g); for (const s of [-1, 1]) { limb([0.05, 1.4, s * 0.18], [0.16, 1.14, s * 0.24], 0.045, shirt, g); limb([0.16, 1.14, s * 0.24], [0.34, 1.04, s * 0.19], 0.038, SK, g); } K.ball(0.125, SK, [0.1, 1.68, 0], {parent: g}); const h = K.mesh(new THREE.SphereGeometry(0.155, 24, 12, 0, 7, 0, Math.PI / 2), shirt, [0.09, 1.7, 0], {parent: g}); h.scale.set(1.15, 0.9, 1);
		g.roll = (d) => { wheels.forEach((w) => { w.rotation.z = -d / 0.1; }); const a = Math.sin(d * 1.6); push.set(V([-0.2 - 0.28 * Math.max(0, a), 0.16 + 0.12 * Math.max(0, -a), -0.13]), V([-0.08, 0.9, -0.08])); }; g.roll(0); return g; };
	// Sea, sand, road. The road runs along −z; the rider's place in metres is −z.
	W.place = ({trees = true} = {}) => {
		K.start(); K.ground(0xe9dcc0, 4800); K.box([2400, 0.1, 4800], 0x3f9fd0, [-1214.5, 0.0, 0], {shadow: false}); K.box([1.2, 0.5, 4800], 0xd8eef7, [-14.4, 0.0, 0], {shadow: false}); K.box([2, 0.08, 4800], 0x8fc17a, [-7.3, 0.02, 0], {shadow: false}); K.box([4.4, 0.06, 4800], 0x737c90, [-3.4, 0.01, 0], {shadow: false});
		for (let y = -12; y <= 40; y += 2) K.box([0.12, 0.02, 1], 0xf4f6fb, [-3.4, 0.05, -y], {shadow: false}); for (const x of [-5.55, -1.25]) K.box([0.1, 0.02, 400], 0xf4f6fb, [x, 0.05, 0], {shadow: false});
		if (trees) for (const z of [14, 5, -4, -13, -22, -31, -40]) { const g = K.group([-9.2, 0, z]); for (let i = 0; i < 5; i++) K.cyl(0.16 - i * 0.012, 0.85, 0x9a7650, [i * i * 0.02, 0.4 + i * 0.8, 0], {parent: g}); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, f = K.mesh(new THREE.SphereGeometry(1, 12, 8), 0x4f9a55, [0.35 + Math.cos(a) * 0.9, 3.95, Math.sin(a) * 0.9], {parent: g}); f.scale.set(1.05, 0.09, 0.26); f.rotation.set(0, -a, 0); f.rotateZ(-0.35); } }
		return W;
	};
	// The painted graph. x: seconds, y: metres.
	W.board = ({X: [x0, x1], Y: [y0, y1], sx, step = 2, units = true}) => {
		const k = 60, m = 1.15, w = (x1 - x0) * sx + 2 * m, h = y1 - y0 + 2 * m, c = document.createElement('canvas'); c.width = w * k; c.height = h * k; const g = c.getContext('2d'), PX = (x) => ((x - x0) * sx + m) * k, PY = (y) => c.height - (y - y0 + m) * k; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); const ln = (a, b, d, e, col, lw) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(PX(a), PY(b)); g.lineTo(PX(d), PY(e)); g.stroke(); };
		for (let x = x0; x <= x1; x++) ln(x, y0, x, y1, '#b9c9e2', 3); for (let y = Math.ceil(y0 / step) * step; y <= y1; y += step) ln(x0, y, x1, y, '#b9c9e2', 3); ln(x0, 0, x1 + 0.6 / sx, 0, '#17223f', 7); ln(0, y0, 0, y1 + 0.6, '#17223f', 7); g.fillStyle = '#17223f'; g.textBaseline = 'middle'; g.textAlign = 'center'; const T = (t, x, y, s, st = '700') => { g.font = `${st} ${s * k}px Heebo, system-ui`; g.fillText(t, x, y); }; const big = W.num ?? 0.72;
		for (let x = x0; x <= x1; x++) if (x) T(`${x}`.replace('-', '−'), PX(x), PY(0) + 0.55 * k, big); for (let y = Math.ceil(y0 / step) * step; y <= y1; y += step) if (y) T(`${y}`.replace('-', '−'), PX(0) - 0.6 * k, PY(y), big); T('0', PX(0) - 0.5 * k, PY(0) + 0.55 * k, big); T('x', PX(x1) + 0.75 * k, PY(0) - 0.5 * k, 0.85, 'italic 800'); T('y', PX(0) + 0.5 * k, PY(y1) - 0.72 * k, 0.85, 'italic 800'); if (units) { g.direction = 'rtl'; T('שניות', PX(x1) - 0.9 * k, PY(0) - 0.5 * k, 0.66, '600'); T('מטרים', PX(0) + 1.95 * k, PY(y1) - 0.68 * k, 0.66, '600'); }
		const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const p = K.mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({map: t, toneMapped: false}), [(x0 + x1) / 2 * sx, 0.09, -(y0 + y1) / 2], {shadow: false}); p.rotation.x = -Math.PI / 2; K.box([w + 0.3, 0.06, h + 0.3], 0x54749c, [(x0 + x1) / 2 * sx, 0.03, -(y0 + y1) / 2], {shadow: false}); return p;
	};
	W.rod = (color, r = 0.11) => { const m = K.mesh(new THREE.CylinderGeometry(r, r, 1, 12), new THREE.MeshBasicMaterial({color, toneMapped: false}), [0, 0, 0], {shadow: false}); m.set = (a, b) => { const A = V(a), B = V(b), L = A.distanceTo(B); m.visible = L > 0.01; if (!m.visible) return m; m.scale.set(1, L, 1); m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); m.ends = [a, b]; return m; }; return m; };
	// Everything together: two riders, their lines, the time bar. T and I are [speed, start].
	W.race = ({T = [4, 0], I = [2, 6], X = [0, 5], Y = [0, 18], sx = 4.6, dir = null, riders = true, full = false, units = true, step = 2, trees = true, bar = false} = {}) => {
		W.place({trees}); W.board({X, Y, sx, units, step}); const R = {T, I, X, Y, sx, t: 0}, P = R.P = (x, y, h = 0.3) => [x * sx, h, -y], at = (L, x) => L[0] * x + L[1]; R.at = at;
		R.lt = W.rod(TA); R.li = W.rod(ID); if (riders) { R.ta = W.bike(TA); R.id = W.scooter(ID); R.ta.rotation.order = R.id.rotation.order = 'YXZ'; R.ta.rotation.y = R.id.rotation.y = Math.PI / 2; R.bt = W.rod(TA, 0.045); R.bi = W.rod(ID, 0.045); for (const [x, c] of [[LT, TA], [LI, ID]]) { const d = K.cyl(0.62, 0.02, new THREE.MeshBasicMaterial({color: c, transparent: true, opacity: 0.45}), [x, 0.08, 0], {shadow: false}); (c === TA ? R.ta : R.id).disc = d; } }
		const span = (L, a, b) => { const q = (y) => (y - L[1]) / L[0], lo = L[0] > 0 ? q(Y[0]) : q(Y[1]), hi = L[0] > 0 ? q(Y[1]) : q(Y[0]); return [Math.max(a, lo), Math.min(b, hi)]; };
		const draw = (rod, L, a, b, h) => { const [u, v] = span(L, a, b); if (v <= u) { rod.visible = false; return; } rod.set(P(u, at(L, u), h), P(v, at(L, v), h)); };
		R.put = (x) => { R.t = x; if (riders) for (const [o, L, lane, b] of [[R.ta, R.T, LT, R.bt], [R.id, R.I, LI, R.bi]]) { const y = at(L, x); o.position.set(lane, 0.05, -y + 0.5); o.disc.position.z = -y; if (o.wheels) { o.wheels.forEach((w) => { w.rotation.z = -y / 0.34; }); o.pedal(y * 1.1); } else o.roll(y); if (R.beam) b.set([lane, 0.25, -y], P(x, y, 0.25)); else b.visible = false; } };
		R.set = (x) => { R.put(x); draw(R.lt, R.T, X[0], x, 0.34); draw(R.li, R.I, X[0], x, 0.3); if (R.bar) { R.bar.set(P(x, Y[0] - 1.9, 0.45), P(x, Y[1] + 0.3, 0.45)); R.knob.position.set(x * sx, 0.5, -Y[0] + 2.1); R.grab.position.set(x * sx, 0.5, -(Y[0] + Y[1]) / 2); } return R; };
		R.all = () => { draw(R.lt, R.T, X[0], X[1], 0.34); draw(R.li, R.I, X[0], X[1], 0.3); return R; };
		R.time = () => { R.beam = true; R.bar = W.rod(NOW, 0.1); R.knob = K.cyl(0.62, 0.3, new THREE.MeshBasicMaterial({color: NOW, toneMapped: false}), [0, 0.5, 0], {shadow: false}); R.grab = K.box([3.4, 0.2, Y[1] - Y[0] + 7], new THREE.MeshBasicMaterial({visible: false}), [0, 0, 0]); return R.set(R.t); };
		R.pin = (x, y, text = true, off = [0, 1.3]) => { const g = K.group(P(x, y, 0.55)); K.cyl(0.34, 0.2, new THREE.MeshBasicMaterial({color: NOW, toneMapped: false}), [0, 0.1, 0], {parent: g, shadow: false}); K.cyl(0.46, 0.2, new THREE.MeshBasicMaterial({color: INK}), [0, 0, 0], {parent: g, shadow: false}); if (text) g.label = K.label(K.ltr(`(${fmt(x)}, ${fmt(y)})`), P(x + off[0] / sx, y + off[1]), 'y'); g.to = (u, v) => { g.position.set(...P(u, v, 0.55)); if (g.label) { g.label.pos.set(...P(u + off[0] / sx, v + off[1])); g.label.set(K.ltr(`(${fmt(u)}, ${fmt(v)})`)); } }; return g; };
		R.gap = (x, text = null) => { const r = W.rod(0xd2453b, 0.13), a = at(R.T, x), b = at(R.I, x); r.set(P(x, a, 0.5), P(x, b, 0.5)); if (text) r.label = K.label(text, P(x + (x && x < 3 ? -0.62 : 0.65) / sx, (a + b) / 2), ''); return r; };
		R.box = [[riders ? -8.4 : -1.4, 0, -Y[1] - 1.2], [X[1] * sx + 1.2, 0, -Y[0] + (bar ? 2.9 : 1.3)]]; if (full) R.all(); R.put(0); K.front(R.box, {dir: dir ?? [0, 1, 0.0001], pad: 0.96}); return R;
	};
	return W;
}
const names = (W, R) => { R.nm = [['תמר', R.T, '#ef7d22', '#17223f'], ['עידן', R.I, '#2f7fe0', '#fff']].map(([t, L, c, f]) => { const l = W.K.label(t, [-7.1, 1, -L[1]], ''); l.el.style.cssText += `;background:${c};color:${f}`; return l; }); };
// Side view of the promenade: the riders go to the right, the sea is behind them.
const side = (S, W) => { const {K} = W; W.place(); const a = W.bike(TA), b = W.scooter(ID), to = (o, lane, y) => { o.rotation.y = Math.PI / 2; o.position.set(lane, 0.05, -y + 0.5); if (o.wheels) { o.wheels.forEach((w) => { w.rotation.z = -y / 0.34; }); o.pedal(y * 1.1); } else o.roll(y); o.nm?.pos.set(lane, 2.25, -y + 0.5); }; for (const [o, t, c, f] of [[a, 'תמר', '#ef7d22', '#17223f'], [b, 'עידן', '#2f7fe0', '#fff']]) { o.nm = K.label(t, [0, 2, 0], ''); o.nm.el.style.cssText += `;background:${c};color:${f}`; } return {a, b, run: (t) => { to(a, LT, 4 * t); to(b, LI, 2 * t + 6); }}; };
export function cover(S, W) { const R = side(S, W); R.run(0.6); W.K.fit([[-5.5, 0, -9.5], [-1, 3, 0.4]], {dir: [1, 0.3, 0.28]}); }
export async function hook(S, W) {
	const {K} = W, R = side(S, W); R.run(0); K.box([4.3, 0.03, 0.25], 0xffffff, [-3.4, 0.06, 0], {shadow: false}); K.fit([[-5.6, 0, -11.8], [-1, 2.6, 0.9]], {dir: [1, 0.42, 0.08]}); await S.wait(4.5); const d = K.dim([-0.9, 0.1, 0], [-0.9, 0.1, -6], '6 מ׳', {side: [1, 0, 0], off: [0.9, 0, 0], r: 0.05}); await S.wait(3.2); d.label.remove(); K.drop(d); await S.anim(2, (t) => R.run(2 * t), {easing: (t) => t}); await S.wait(0.4);
}
const near = (v, a, e) => Math.abs(v - a) <= e;
export async function lab(S, W, ui) {
	const {K, C} = W, arrow = (a, b) => K.add(K.arrow(a, b, INK, 0.13)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)); let R = W.race({dir: [0, 0.75, 1], bar: true}); names(W, R); R.time(); W.R = R;
	const read = (full) => { const a = R.at(R.T, R.t), b = R.at(R.I, R.t); ui.read([['זמן', `${fmt(R.t)} שנ׳`], ['תמר', `${fmt(a)} מ׳`], ['עידן', `${fmt(b)} מ׳`], ['ביניהם', `${fmt(Math.abs(a - b))} מ׳`, near(a, b, 0.01)]]); };
	const go = (x, max, snap) => { x = clamp(Math.round(x * 10) / 10, 0, max); if (snap != null && near(x, snap, 0.15)) x = snap; if (x === R.t) return; const meet = near(R.at(R.T, x), R.at(R.I, x), 0.01); if (meet) S.sfx('good'); R.nm.forEach((l) => l.hide()); R.set(x); read(); };
	const timeDrag = async (max, snap, done, text) => { ui.instr(text.t, text); read(); const ar = arrow(R.P(0.35, R.Y[0] - 2.1, 0.8), R.P(1.1, R.Y[0] - 2.1, 0.8)); let dx = 0, held = false; const stop = ui.drag([R.grab, R.knob], {normal: [0, 1, 0], at: [0, 0.5, 0], start: (_, p) => { held = true; dx = R.t - (p?.x ?? 0) / R.sx; K.drop(ar); }, on: (p) => go(p.x / R.sx + dx, max, snap), end: () => { held = false; }}); await ui.until(() => done() && !held, () => { K.drop(ar); go(snap ?? max, max, snap); }); stop(); };
	await S.wait(0.8); await K.top(R.box, {sec: 1.8, pad: 0.96}); await timeDrag(4.5, 3, () => R.t === 3, C.lab.a); S.sfx('good');
	// The meeting is a pair.
	R.beam = false; R.put(3); [R.bar, R.knob].forEach((o) => { o.visible = false; }); R.all(); ui.instr(C.lab.b.t, C.lab.b); const pin = R.pin(4, 3); W.pin = pin; let at = [4, 3], held = false; const pad = K.ball(1.6, new S.THREE.MeshBasicMaterial({visible: false}), R.P(4, 3)), mv = (x, y) => { x = clamp(Math.round(x), 0, 5); y = clamp(Math.round(y), 0, 18); if (x === at[0] && y === at[1]) return; at = [x, y]; S.sfx('tok'); pin.to(x, y); pad.position.set(...R.P(x, y)); ui.read([['הדגל: זמן', `${x} שנ׳`], ['הדגל: מקום', `${y} מ׳`, false]]); }; ui.read([['הדגל: זמן', '4 שנ׳'], ['הדגל: מקום', '3 מ׳']]);
	let stop = ui.drag([pad, pin], {normal: [0, 1, 0], at: [0, 0.5, 0], start: () => { held = true; }, on: (p) => mv(p.x / R.sx, -p.z), end: () => { held = false; }}); await ui.until(() => at[0] === 3 && at[1] === 12 && !held, () => mv(3, 12)); stop(); S.sfx('good'); await S.wait(1.2);
	// Move Idan's start: the whole line slides, the meeting moves.
	R = W.race(); names(W, R); R.all(); const dot = R.pin(3, 12); W.R = R; ui.instr(C.lab.c.t, C.lab.c); let b = 6; const grab = K.box([3.4, 2, 4.4], new S.THREE.MeshBasicMaterial({visible: false}), [LI, 1, -6]), ar = arrow([LI, 2.4, -8], [LI, 2.4, -10.6]); let dz = 0;
	const put = (v) => { v = clamp(Math.round(v), 2, 9); if (v === b) return; b = v; R.I = [2, b]; R.all(); R.put(0); grab.position.z = -b; R.nm[1].pos.z = -b; dot.to(b / 2, 2 * b); S.sfx('tok'); rd(); }, rd = () => ui.read([['עידן יוצא מ־', `${b} מ׳`], ['נפגשים אחרי', `${fmt(b / 2)} שנ׳`, b === 8], ['במקום', `${2 * b} מ׳`]]); rd();
	held = false; stop = ui.drag([grab, R.id], {normal: [0, 1, 0], at: [0, 1, 0], start: (_, p) => { held = true; dz = b + (p?.z ?? 0); K.drop(ar); }, on: (p) => put(-p.z + dz), end: () => { held = false; }}); await ui.until(() => b === 8 && !held, () => { K.drop(ar); put(8); }); stop(); S.sfx('good'); await S.wait(1.4);
	// The same speed: no meeting.
	R = W.race({I: [4, 6], bar: true}); names(W, R); R.time(); W.R = R; await timeDrag(3, null, () => R.t === 3, C.lab.d); await S.wait(0.6); ui.instr(C.lab.e.t, C.lab.e); await ui.button('מה גילינו?');
}
// 1: a point says when and where. One point belongs to both lines.
async function pair(S, W) {
	const {K} = W, R = W.race(); R.beam = true; names(W, R); const a = R.at; await S.wait(1); await S.anim(3.2, (t) => { if (t > 0.02) R.nm.forEach((l) => l.hide()); R.set(3 * t); }, {easing: (t) => t}); const p = R.pin(3, 12, true, [1.9, -0.9]); S.sfx('good'); const v = W.rod(NOW, 0.07), h = W.rod(NOW, 0.07); await S.wait(0.5); await S.anim(0.8, (t) => v.set(R.P(3, 12 - 12 * t), R.P(3, 12))); await S.anim(0.8, (t) => h.set(R.P(3 - 3 * t, 12), R.P(3, 12))); await S.wait(2);
	K.label(K.ltr('4 · 3 = 12'), R.P(3.9, 6.6), '').el.style.cssText += ';background:#ef7d22;color:#17223f'; await S.wait(1.4); K.label(K.ltr('2 · 3 + 6 = 12'), R.P(3.9, 5), '').el.style.cssText += ';background:#2f7fe0;color:#fff';
}
// 2: the distance between the lines shrinks by 2 every second, until the two heights are equal.
async function equal(S, W) {
	const {K} = W, R = W.race({full: true}); await S.wait(0.8); K.label(K.ltr('y = 4x'), R.P(3.55, 17.2), '').el.style.cssText += ';background:#ef7d22;color:#17223f'; K.label(K.ltr('y = 2x + 6'), R.P(1.2, 11.2), '').el.style.cssText += ';background:#2f7fe0;color:#fff'; for (const x of [0, 1, 2]) { R.put(x); R.gap(x, `${6 - 2 * x}`); S.sfx('tok'); await S.wait(1.1); } R.put(3); const p = R.pin(3, 12, false); S.sfx('good'); await S.wait(0.6);
	const l = K.label(K.ltr('4x = 2x + 6'), R.P(3.9, 7), 'y big'); await S.wait(2.6); K.label(K.ltr('x = 3'), R.P(3.9, 4.7), 'y big'); await S.wait(1.8); K.label(K.ltr('y = 4 · 3 = 12'), R.P(3.9, 2.4), 'y big');
}
// 3: parallel lines, and one line on top of the other.
async function none(S, W) {
	const {K} = W, R = W.race({I: [4, 6], full: true}); await S.wait(0.6); await S.anim(3, (t) => R.put(2.9 * t), {easing: (t) => t}); const l = K.label('מקבילים: אין פתרון', R.P(3.6, 3), 'y big'); await S.wait(2.6); R.put(0); await S.anim(2, (t) => { R.I = [4, 6 - 6 * t]; R.all(); R.put(0); }); R.lt.position.y = 0.9; R.li.scale.x = R.li.scale.z = 2.4; l.set('אותו ישר: אינסוף פתרונות');
}
export const teach = [pair, equal, none];
export function notes(S, W) { const R = W.race({full: true, sx: 3}); R.put(3); R.pin(3, 12, true, [1.9, -0.9]); }
const SEE = {gap: {T: [3, -2], I: [1, 4], X: [0, 5], Y: [-2, 12], sx: 3, riders: false, units: false}, read: {T: [3, 0], I: [1, 4], X: [0, 4], Y: [0, 12], sx: 3.2, full: true}, ride: {T: [5, -4], I: [2, 5], X: [0, 4], Y: [-4, 14], sx: 3.4}, pair: {T: [2, 1], I: [1, 5], X: [0, 6], Y: [0, 13], sx: 2.2, riders: false, units: false, full: true}, near: {X: [0, 6], Y: [0, 24], sx: 3.4, full: true}};
export function example(S, W) { view(S, W, null, {see: 'gap'}); }
export function view(S, W, ui, it) { const o = SEE[it.see]; if (!o) return false; W.shown = false; const R = W.R = W.race(o); if (it.see === 'gap') R.all(); if (o.riders !== false) { names(W, R); } return true; }
const meet = (R) => { const x = (R.I[1] - R.T[1]) / (R.T[0] - R.I[0]); return [x, R.at(R.T, x)]; };
const show = async (S, W, it, full) => {
	if (!it.see || (W.shown && !full)) return; const {K} = W, R = W.R, first = !W.shown, [x, y] = meet(R); W.shown = true;
	if (it.see === 'near') { if (first) { for (const t of [0, 1, 2]) R.gap(t, `${6 - 2 * t}`); } if (full) for (const t of [4, 5]) R.gap(t, `${2 * t - 6}`); return; }
	if (it.see === 'pair') { if (first) { const v = W.rod(NOW, 0.12); await S.anim(1, (t) => v.set(R.P(4, 0), R.P(4, 13 * t + 0.01))); } if (full) R.pin(4, 9, true, [1.7, -0.9]); return; }
	if (it.see === 'ride' && first) { R.nm.forEach((l) => l.hide()); R.beam = true; await S.anim(2, (t) => R.set(x * t), {easing: (t) => t}); } if (it.see === 'ride' && full) { R.set(x); R.all(); }
	if (it.see === 'read' && first) { R.nm.forEach((l) => l.hide()); R.beam = true; await S.anim(1.4, (t) => R.put(x * t), {easing: (t) => t}); }
	if (first) R.pin(x, y, false); if (first && it.see === 'gap') { const v = W.rod(NOW, 0.08); await S.anim(0.6, (t) => v.set(R.P(x, 0), R.P(x, y * t + 0.01))); } // where they meet; how to read it off the axes only after the answer
	if (full) { const v = W.rod(NOW, 0.08), h = W.rod(NOW, 0.08); R.pin(x, y, true, [1.8, -1]); await S.anim(0.6, (t) => { v.set(R.P(x, y - y * t), R.P(x, y)); h.set(R.P(x - x * t, y), R.P(x, y)); }); }
};
export const wrong = (S, W, ui, it) => show(S, W, it, false), hint = wrong, after = (S, W, ui, it) => show(S, W, it, true);
export function end(S, W) { cover(S, W); }
// Measured from the meshes: where the riders stand, and where the two drawn lines really cross.
export function probe(S, W) {
	const r = [], R = W.race({full: true}), cross = (R) => { const [[a, b], [c, d]] = [R.lt.ends, R.li.ends], m = (p, q) => (q[2] - p[2]) / (q[0] - p[0]), x = (c[2] - a[2] + m(a, b) * a[0] - m(c, d) * c[0]) / (m(a, b) - m(c, d)); return [+(x / R.sx).toFixed(6), +(-(a[2] + m(a, b) * (x - a[0]))).toFixed(6)]; }, pos = (o) => +(-(o.disc.position.z)).toFixed(6);
	let c = cross(R); r.push(['lines cross at x', c[0], 3], ['lines cross at y', c[1], 12]); R.put(3); r.push(['Tamar after 3 s', pos(R.ta), 12], ['Idan after 3 s', pos(R.id), 12]); R.put(1); r.push(['gap after 1 s', pos(R.id) - pos(R.ta), 4]); R.put(5); r.push(['gap after 5 s', pos(R.ta) - pos(R.id), 4]); R.I = [2, 8]; R.all(); c = cross(R); r.push(['start 8: x', c[0], 4], ['start 8: y', c[1], 16]);
	for (const [k, x, y] of [['gap', 3, 7], ['read', 2, 6], ['ride', 3, 11], ['pair', 4, 9]]) { view(S, W, null, {see: k}); W.R.all(); c = cross(W.R); r.push([`${k} x`, c[0], x], [`${k} y`, c[1], y]); } const q = W.race({I: [4, 6], full: true}), sl = (o) => +((o.ends[1][2] - o.ends[0][2]) / (o.ends[1][0] - o.ends[0][0])).toFixed(6); r.push(['parallel', sl(q.lt), sl(q.li)]); return r;
}
