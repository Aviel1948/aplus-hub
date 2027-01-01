// h8-slope: a bike park. 1 unit = 1 m, the same scale on both axes. Blue = forward (change in x), orange = up (change in y), yellow = the point we look at.
import {makeKit, C as COL} from '../../js/kit.js';
const RUN = COL.blue, RISE = COL.orange, LINE = COL.ink, BAD = COL.red, A = {run: 9, h: 3}, B = {run: 4, h: 2}, WA = 0x8a63d2, WB = 0x2f9e6b;
export async function setup(S) {
	await Promise.all([600, 700, 800].map((w) => document.fonts.load(`${w} 40px Heebo`, 'אב12xy').catch(() => {}))); // text printed on boards needs the font first
	const K = makeKit(S), {THREE} = S, W = {K, S}, V = (a) => new THREE.Vector3(...a);
	Object.assign(S.sun.shadow.camera, {left: -16, right: 16, top: 16, bottom: -16, far: 60}); S.sun.shadow.camera.updateProjectionMatrix(); S.sun.position.set(-7, 15, 13); const start0 = K.start, front0 = K.front; K.start = () => { S.camera.near = 1; start0(); }; K.front = (b, o) => { S.camera.near = 25; return front0(b, o); }; // straight pictures are taken from far away: a larger near plane keeps thin layers apart
	// The park. floor: ground height. front: the picture is straight on, so the ground gets a cut face.
	W.room = ({floor = 0, front = true, x = 0} = {}) => {
		K.start(); const g = K.group([x, floor, 0]); const gr = K.ground(0x9ccb7e, 400, floor); gr.position.x = x;
		for (const [px, pz, r, c] of [[-46, -78, 24, 0x86b98a], [-8, -96, 32, 0x93c295], [40, -84, 27, 0x7fb384]]) { const m = K.mesh(new THREE.SphereGeometry(r, 40, 20), K.mat(c, {roughness: 1}), [px, -r * 0.62, pz], {parent: g, shadow: false}); m.scale.set(1.5, 1, 0.6); }
		for (const [px, pz, s] of [[-17, -13, 2], [-12.5, -17, 2.5], [15, -14, 2.3], [20, -18, 2.8], [-23, -19, 2.7], [3, -21, 2.4]]) { if (front && Math.abs(px) < 14) continue; const t = K.tree(px + x, pz, s, pz % 2 ? 0x5fa85a : 0x74b566); t.position.y = floor; }
		if (front) { K.box([400, 30, 0.2], 0xb58d5f, [x, floor - 15.25, 3.2], {shadow: false}); K.box([400, 0.3, 0.22], 0x7db562, [x, floor - 0.15, 3.2], {shadow: false}); }
		return W;
	};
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
		g.put = (path, x) => { let lo = x - 2 * D, hi = x; const y = path(x); for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (Math.hypot(x - m, y - path(m)) > 2 * D) lo = m; else hi = m; } const xr = (lo + hi) / 2, yr = path(xr); g.position.set((x + xr) / 2, (y + yr) / 2, z); g.rotation.z = Math.atan2(y - yr, x - xr); wheels.forEach((w) => { w.rotation.z = -x / R; }); g.pedal(x * 1.3); g.x = x; return g; };
		g.pedal(0); return g;
	};
	// A wooden ramp from (x0, 0), open below. Its deck is exactly run × h. set(run) keeps the height.
	W.ramp = ({run, h}, {x0 = 0, color = WA, z = 0, wide = 2, name = null, plat = 1.5} = {}) => {
		const g = K.group([x0, 0, z]), wood = K.mat(0xd7a869), edge = K.mat(color), post = K.mat(0xa87b4a); g.h = h;
		const geo = (r, t, dz) => { const m = h / r, sh = new THREE.Shape([[0, 0], [r, h], [r, h - t], [t / m, 0]].map((p) => new THREE.Vector2(...p))), e = new THREE.ExtrudeGeometry(sh, {depth: dz, bevelEnabled: false}); return e; };
		g.set = (r) => { [...g.children].forEach((c) => { c.geometry?.dispose(); g.remove(c); }); g.run = r; const D = new THREE.Mesh(geo(r, 0.1, wide), wood); D.position.z = -wide / 2; D.castShadow = D.receiveShadow = true; g.add(D); g.deck = D; for (const s of [-1, 1]) { const E = new THREE.Mesh(geo(r, 0.2, 0.08), edge); E.position.z = s > 0 ? wide / 2 : -wide / 2 - 0.08; E.castShadow = true; g.add(E); }
			K.box([plat, 0.1, wide + 0.16], wood, [r + plat / 2, h - 0.05, 0], {parent: g}); K.box([plat, 0.2, 0.08], edge, [r + plat / 2, h - 0.1, wide / 2 + 0.04], {parent: g});
			for (const s of [-1, 1]) for (const x of [r, r + plat - 0.06]) K.box([0.1, h - 0.1, 0.1], post, [x + 0.03, (h - 0.1) / 2, s * (wide / 2 - 0.1)], {parent: g}); for (const s of [-1, 1]) K.box([0.08, h / 2 - 0.1, 0.08], post, [r / 2, h / 4 - 0.05, s * (wide / 2 - 0.1)], {parent: g}); return g; };
		g.path = (x) => { const u = x - g.position.x; return u <= 0 ? 0 : u >= g.run ? h : u * h / g.run; }; g.set(run);
		if (name) { g.tag = K.label(name, [0, 0, 0], color === WA ? 'va' : 'vb'); g.tag.el.style.cssText += `;background:#${color.toString(16)};color:#fff;font-weight:900`; g.tag.place = () => { g.tag.pos.set(g.position.x + g.run + plat / 2 - 0.05, h * 0.42, wide / 2); }; g.tag.place(); }
		return g;
	};
	// Squared board, 1 square = 1 m, standing behind the ride. Numbers are printed on it.
	W.board = ({x: [x0, x1], y: [y0, y1], z = -1.5, axes = true}) => {
		const k = 96, m = 0.75, w = x1 - x0 + 2 * m, hh = y1 - y0 + 2 * m, c = document.createElement('canvas'); c.width = w * k; c.height = hh * k; const g = c.getContext('2d'), X = (x) => (x - x0 + m) * k, Y = (y) => c.height - (y - y0 + m) * k; g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height);
		const ln = (a, b, d, e, col, lw) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(X(a), Y(b)); g.lineTo(X(d), Y(e)); g.stroke(); }; for (let x = x0; x <= x1; x++) ln(x, y0, x, y1, '#b9c9e2', 4); for (let y = y0; y <= y1; y++) ln(x0, y, x1, y, '#b9c9e2', 4);
		if (axes) { ln(x0, 0, x1 + 0.45, 0, '#17223f', 8); ln(0, y0, 0, y1 + 0.45, '#17223f', 8); g.fillStyle = '#17223f'; g.font = `700 ${k * 0.42}px Heebo, system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'ltr'; for (let x = x0; x <= x1; x++) if (x) g.fillText(String(x).replace('-', '−'), X(x), Y(0) + k * 0.36); for (let y = y0; y <= y1; y++) if (y) g.fillText(String(y).replace('-', '−'), X(0) - k * 0.36, Y(y)); g.fillText('0', X(0) - k * 0.33, Y(0) + k * 0.36); g.font = `italic 800 ${k * 0.5}px Heebo, system-ui`; g.fillText('x', X(x1) + k * 0.55, Y(0) + k * 0.36); g.fillText('y', X(0) - k * 0.4, Y(y1) - k * 0.45); }
		const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const p = K.mesh(new THREE.PlaneGeometry(w, hh), new THREE.MeshBasicMaterial({map: t, toneMapped: false}), [(x0 + x1) / 2, (y0 + y1) / 2, z], {shadow: false}); K.box([w + 0.24, hh + 0.24, 0.1], 0x54749c, [(x0 + x1) / 2, (y0 + y1) / 2, z - 0.08]); return p;
	};
	// A graph in the park: board on two legs, the camera straight on.
	W.graph = (X, Y, {pad = 0.93, sec = 0} = {}) => { const fl = Y[0] - 1.5; W.room({floor: fl, x: (X[0] + X[1]) / 2}); W.board({x: X, y: Y, z: -0.6}); for (const x of [X[0], X[1]]) K.box([0.2, 1.4, 0.2], 0x54749c, [x, fl + 0.5, -0.8]); K.front([[X[0] - 0.9, Y[0] - 0.9, 0], [X[1] + 0.9, Y[1] + 0.9, 0]], {pad, sec}); };
	W.seg = (f, a, b, color = LINE, r = 0.07, z = 0) => K.line([[a, f(a), z], [b, f(b), z]], color, r);
	W.dot = (x, y, text = null, off = [0, 0.55, 0], z = 0.15) => { const b = K.ball(0.17, K.mat(COL.yellow, {emissive: 0x6b4e00}), [x, y, z]); const ring = K.mesh(new THREE.TorusGeometry(0.19, 0.035, 8, 30), LINE, [x, y, z]); if (text) b.label = K.label(K.ltr(text), [x + off[0], y + off[1], z], ''); b.ring = ring; return b; };
	// Forward first, then up (or down): the step triangle. set() moves it.
	W.step = (x0, y0, x1, y1, {z = 0.25, lx = null, ly = null, r = 0.075, mark = true} = {}) => { const g = {}, make = () => { g.a = K.line([[x0, y0, z], [x1, y0, z]], RUN, r); g.b = K.line([[x1, y0, z], [x1, y1, z]], RISE, r); if (mark && Math.abs(y1 - y0) > 0.5 && Math.abs(x1 - x0) > 0.5) g.c = K.right([x1, y0, z], [-1, 0, 0], [0, Math.sign(y1 - y0), 0], 0.24, LINE, 0.018); }; make(); if (lx) g.la = K.label(lx, [(x0 + x1) / 2, y0 - Math.sign(y1 - y0 || 1) * 0.5, z], 'rn'); if (ly) g.lb = K.label(ly, [x1 + 0.35 + Math.min(1.5, ly.length * 0.05), (y0 + y1) / 2, z], 'rs'); if (g.la) g.la.el.style.cssText += ';background:#2f7fe0;color:#fff'; if (g.lb) g.lb.el.style.cssText += ';background:#ffd9b5';
		g.set = (X0, Y0, X1, Y1) => { [x0, y0, x1, y1] = [X0, Y0, X1, Y1]; ['a', 'b', 'c'].forEach((k) => { if (g[k]) { g[k].traverse((m) => m.geometry?.dispose()); K.drop(g[k]); g[k] = null; } }); if (Math.abs(x1 - x0) > 0.01) make(); if (g.la) g.la.pos.set((x0 + x1) / 2, y0 - 0.5, z); if (g.lb) g.lb.pos.set(x1 + 0.6, (y0 + y1) / 2, z); }; return g; };
	return W;
}
const fr = (W, a, b) => W.K.fr(a, b);
// Both ramps: B on the left, A on the right (read from the right, like Hebrew).
const BX = -7.4, both = (W, front = true) => { W.room({front, x: 0.5}); W.a = W.ramp(A, {name: 'רמפה א׳', color: WA}); W.b = W.ramp(B, {x0: BX, name: 'רמפה ב׳', color: WB}); if (!front) for (const g of [W.a, W.b]) g.tag.pos.set(g.position.x + g.run * 0.55, g.h * 0.2, 1.1); };
const ALL = [[BX - 1.6, -0.9, -1], [A.run + 1.7, 5, 1]];
export function cover(S, W) { both(W, false); W.b.position.set(-2.6, 0, 3.2); W.b.tag.pos.set(2.1, 0.8, 4.3); W.bike(WA).put(W.a.path, 6); W.bike(WB, 3.2).put(W.b.path, 0.4); W.K.fit([[-3.6, 0, -1], [A.run + 1.4, 4.9, 1]], {dir: [-0.4, 0.22, 1], pad: 0.98}); }
export async function hook(S, W) {
	const {K} = W; both(W, false); const p = W.bike(WA), q = W.bike(WB); p.put(W.a.path, -0.6); q.put(W.b.path, BX - 0.3); K.fit([[BX - 0.9, 0, -1], [A.run + 2.2, 4.8, 1]], {dir: [-0.2, 0.2, 1], pad: 0.95}); await S.wait(1.4);
	const hd = (x, h) => K.dim([x, 0, 1.25], [x, h, 1.25], `${h} מ׳`, {color: RISE, side: [1, 0, 0], off: [0.75, 0, 0], r: 0.045}); hd(A.run + 1.75, 3); await S.wait(2.4); hd(BX + B.run + 1.75, 2); await S.wait(1.8);
	await S.anim(6, (t) => { p.put(W.a.path, -0.6 + (A.run + 1.5) * t); q.put(W.b.path, BX - 0.3 + (B.run + 1.2) * t); }, {easing: (t) => t});
}
const reach = (S, W, ui, R, bike, {x0, n, du, dh}) => { // drag the rider; a mark stays at every whole point
	const {K} = W; let x = -0.5, seen = 0; const T = W.step(0, 0, 0.001, 0, {mark: false}), top = R.run; T.a && K.drop(T.a); T.b && K.drop(T.b); T.a = T.b = null; const ball = K.ball(0.15, K.mat(COL.yellow, {emissive: 0x6b4e00}), [x0, 0, 1.25]);
	const read = () => ui.read([['קדימה', `${seen * du} מ׳`], ['למעלה', `${seen * dh} מ׳`], ['למעלה חלקי קדימה', seen ? `{${seen * dh}/${seen * du}}` : '?', seen === n]]);
	const draw = () => { bike.put(R.path, x0 + x); const u = Math.max(0, x), y = R.path(x0 + u); ball.position.set(x0 + u, y, 1.25); T.set(x0, 0, x0 + u, y); const k = Math.floor((u + 0.08) / du); while (seen < k) { seen++; S.sfx(seen === n ? 'good' : 'tok'); const L = K.label(fr(W, seen * dh, seen * du), [x0 + seen * du, -0.72, 1], ''); K.ball(0.1, K.mat(COL.ink), [x0 + seen * du, seen * dh, 1.2]); L.el.style.fontSize = '24px'; } read(); };
	draw(); return {go: (v) => { x = Math.max(-0.5, Math.min(top, v)); draw(); }, get x() { return x; }, get full() { return seen === n; }, T, ball};
};
const arrow = (W, a, b) => W.K.add(W.K.arrow(a, b, COL.ink, 0.05));
async function rideUp(S, W, ui, R, bike, o, text) {
	const {K} = W, r = reach(S, W, ui, R, bike, o); ui.instr(text.t, text); const grab = K.ball(1.3, new S.THREE.MeshBasicMaterial({visible: false}), [0, 0, 0]), ar = arrow(W, [o.x0 + 0.5, 2.45, 1], [o.x0 + 2, 2.45 + 1.5 * R.h / R.run, 1]), at = () => grab.position.set(bike.position.x, bike.position.y + 0.9, 0); at(); let dx = 0, moved = false;
	const stop = ui.drag([grab, bike], {normal: [0, 0, 1], start: (_, p) => { dx = r.x - (p?.x ?? 0); if (!moved) { moved = true; K.drop(ar); } }, on: (p) => { r.go(p.x + dx); at(); }}); await ui.until(() => r.full, () => { if (!moved) K.drop(ar); r.go(R.run); }); stop(); r.go(R.run); K.drop(grab); await S.wait(1.1); return r;
}
export async function lab(S, W, ui) {
	const {K, C} = W; W.room({x: 4}); W.board({x: [0, 10], y: [0, 4], axes: false}); const a = W.ramp(A, {name: 'רמפה א׳', color: WA}), p = W.bike(WA); K.front([[-1.8, -0.9, 0], [10.9, 4.9, 0]]); await rideUp(S, W, ui, a, p, {x0: 0, n: 3, du: 3, dh: 1}, C.lab.a);
	W.room({x: 1}); W.board({x: [0, 7], y: [0, 4], axes: false}); const b = W.ramp(B, {name: 'רמפה ב׳', color: WB}), q = W.bike(WB); K.front([[-1.8, -0.9, 0], [7.9, 4.9, 0]]); await rideUp(S, W, ui, b, q, {x0: 0, n: 2, du: 2, dh: 1}, C.lab.b);
	// Bring ramp B to the start of ramp A.
	both(W); ui.clear(); K.front(ALL); W.b.position.z = 1.3; ui.instr(C.lab.c.t, C.lab.c); let ar = arrow(W, [BX + 3, 3.2, 2], [BX + 6, 3.2, 2]), dx = 0; const mv = (x) => { W.b.position.x = Math.max(BX, Math.min(0, x)); W.b.tag.place(); };
	const grab = K.box([6.5, 3.6, 1], new S.THREE.MeshBasicMaterial({visible: false}), [BX + 2.7, 1.3, 1.3]); let stop = ui.drag([grab, W.b], {normal: [0, 0, 1], start: (_, p) => { dx = W.b.position.x - (p?.x ?? 0); K.drop(ar); }, on: (p) => { mv(p.x + dx); grab.position.x = W.b.position.x + 2.7; }}); await ui.until(() => W.b.position.x > -0.45, () => { K.drop(ar); mv(0); }); stop(); mv(0); K.drop(grab); S.sfx('good');
	W.a.tag.hide(); W.b.tag.hide(); K.line([[4, 0, 2.5], [4, 4 / 3, 2.5]], WA, 0.07); K.line([[4.14, 0, 2.5], [4.14, 2, 2.5]], WB, 0.07); await K.front([[-1.6, -0.9, 0], [10.9, 4.6, 0]], {sec: 0.8}); ui.instr(C.lab.c2.t, C.lab.c2); await ui.button('ממשיכים');
	// Same height, another slope: move the top until the ramp is as steep as B.
	W.room({x: 4}); W.board({x: [0, 10], y: [0, 4], axes: false}); const g = W.ramp(A, {color: WA, z: -0.3}), gb = W.ramp(B, {color: WB, z: 1.1, wide: 0.6, plat: 0.1}); K.label('ב׳', [1.4, 1.35, 2], 'plain'); K.front([[-1.2, -0.9, 0], [11, 4.9, 0]]); ui.instr(C.lab.d.t, C.lab.d); const ball = K.ball(0.3, K.mat(COL.yellow, {emissive: 0x6b4e00}), [9, 3, 2]), big = K.ball(1.1, new S.THREE.MeshBasicMaterial({visible: false}), [9, 3, 2]), h3 = K.dim([-0.5, 0, 1.6], [-0.5, 3, 1.6], '3 מ׳', {color: RISE, side: [1, 0, 0], off: [-0.1, 0.35, 0], r: 0.04}); W.h3 = h3; let run = 9, line = null;
	const show = () => { ui.read([['למעלה', '3 מ׳'], ['קדימה', `${run} מ׳`], ['למעלה חלקי קדימה', `{3/${run}}`, run === 6], ['רמפה ב׳', '{2/4}', run === 6]]); ball.position.x = big.position.x = run; }; const to = (r) => { if (r === run) return; run = r; g.set(r); S.sfx('tok'); show(); }; show(); ar = arrow(W, [8.3, 3.75, 2], [6.7, 3.75, 2]);
	let hold = false; stop = ui.drag([big, ball], {normal: [0, 0, 1], at: [0, 0, 2], start: () => { hold = true; K.drop(ar); }, on: (p) => to(Math.max(4, Math.min(9, Math.round(p.x)))), end: () => { hold = false; }}); await ui.until(() => run === 6 && !hold, () => { K.drop(ar); to(6); }); stop(); S.sfx('good'); K.drop(big); line = K.line([[0, 0, 2.2], [6, 3, 2.2]], COL.yellow, 0.07); W.line = line; K.label(`${fr(W, 3, 6)} = ${fr(W, 2, 4)} = ${fr(W, 1, 2)}`, [2.4, 3.3, 2.2], 'y big').el.dir = 'ltr'; W.g = g; ui.instr(C.lab.e.t, C.lab.e); await ui.button('מה גילינו?');
}
// 1: one step forward, half a step up, everywhere on the line.
async function steps(S, W) {
	const {K} = W, f = (x) => x / 2; W.graph([0, 8], [0, 5]); W.seg(f, 0, 8); const b = W.bike(WB, 0.3); const path = (x) => (x < 0 ? 0 : f(x)); b.put(path, 0.9); await S.wait(1.2); let T = null, l = null;
	for (let i = 0; i < 7; i++) { T = W.step(i, f(i), i + 1, f(i + 1), {mark: false, z: 0.4}); if (i === 0) { await S.wait(0.3); } S.sfx('tok'); if (i === 2) { l = K.label('1', [2.5, 0.6, 0.5], ''); l.el.style.cssText += ';background:#2f7fe0;color:#fff'; const r = K.label(fr(W, 1, 2), [3.42, 1.22, 0.5], ''); r.el.style.cssText += ';background:#ffd9b5'; } await S.anim(0.75, (t) => b.put(path, 0.9 + i + t)); await S.wait(0.15); }
	K.label(`${K.ltr(`m = ${fr(W, 1, 2)}`)}`, [2.6, 4.2, 0], 'y big');
}
// 2: two points. Forward and up are differences of coordinates; mixing the order turns the line over.
async function points(S, W) {
	const {K} = W, f = (x) => 2 * x - 1; W.graph([0, 9], [0, 12]); W.seg(f, 0.5, 6.5); W.dot(2, 3, '(2, 3)', [-1.1, 0.35, 0]); W.dot(6, 11, '(6, 11)', [-1.3, 0.3, 0]); await S.wait(2.2); const a = W.step(2, 3, 2.01, 3, {mark: false}); await S.anim(1, (t) => a.set(2, 3, 2 + 4 * t, 3)); const la = K.label(K.ltr('6 − 2 = 4'), [4.2, 2.3, 0]); la.el.style.cssText += ';background:#2f7fe0;color:#fff'; await S.wait(0.5); await S.anim(1.2, (t) => a.set(2, 3, 6, 3 + 8 * t)); K.label(K.ltr('11 − 3 = 8'), [7.55, 7, 0]).el.style.cssText += ';background:#ffd9b5'; await S.wait(0.8);
	K.label(K.ltr(`m = ${fr(W, 8, 4)} = 2`), [2.3, 8.3, 0], 'y big'); await S.wait(3); const g = K.add(new S.THREE.Group()), bar = K.line([[0.6, 5.8, 0.3], [3.4, 0.2, 0.3]], BAD, 0.06); g.add(bar); K.label(K.ltr(`${fr(W, '11 − 3', '2 − 6')} = −2`), [1.65, 6.2, 0], 'bad');
}
// 3: b lifts the line, m turns it.
async function formula(S, W) {
	const {K} = W; W.graph([0, 8], [0, 7]); let m = 0.5, b = 0, L = null; const eq = K.label('', [2, 6.5, 0], 'y big'), dot = W.dot(0, 0), T = W.step(4, 2, 6, 3, {mark: false}), num = (v) => (Math.abs(v - 0.5) < 0.01 ? fr(W, 1, 2) : Math.abs(v + 0.5) < 0.01 ? `−${fr(W, 1, 2)}` : Math.abs(v - 1) < 0.01 ? '' : v.toFixed(1).replace('-', '−')), bk = W.bike(WB, 0.4);
	const draw = () => { if (L) K.drop(L); L = W.seg((x) => m * x + b, 0, m > 0 ? Math.min(8, (7.2 - b) / m) : Math.min(8, (b + 0.3) / -m)); dot.position.y = b; dot.ring.position.y = b; T.set(3, 3 * m + b, 5, 5 * m + b); bk.put((x) => m * x + b, 2.4); eq.set(K.ltr(`y = ${num(m)}x${b > 0.04 ? ` + ${b.toFixed(b % 1 < 0.05 || b % 1 > 0.95 ? 0 : 1)}` : ''}`)); };
	draw(); await S.wait(3.2); await S.anim(1.8, (t) => { b = 3 * t; draw(); }); b = 3; draw(); await S.wait(3); await S.anim(1.8, (t) => { m = 0.5 - t; draw(); }); m = -0.5; draw();
}
export const teach = [steps, points, formula];
export function notes(S, W) { const f = (x) => 2 * x + 1; W.graph([0, 5], [0, 8]); W.seg(f, 0, 3.5); W.dot(1, 3, '(1, 3)', [1, -0.3, 0]); W.dot(3, 7, '(3, 7)', [1, 0.1, 0]); }
const two = (W, [x0, y0], [x1, y1], X, Y, off0, off1) => { const m = (y1 - y0) / (x1 - x0), f = (x) => y0 + m * (x - x0); W.graph(X, Y); W.seg(f, Math.max(X[0], m > 0 ? x0 + (Y[0] - y0) / m : x0 + (Y[1] - y0) / m), Math.min(X[1], m > 0 ? x0 + (Y[1] - y0) / m : x0 + (Y[0] - y0) / m)); W.dot(x0, y0, `(${x0}, ${y0})`, off0); W.dot(x1, y1, `(${x1}, ${y1})`, off1); W.pts = [x0, y0, x1, y1]; W.f = f; };
export function example(S, W) { two(W, [2, 3], [6, 11], [0, 8], [-2, 12], [1.2, -0.3, 0], [-1.4, 0.2, 0]); }
const RAMP = {run: 8, h: 2};
export function view(S, W, ui, it) {
	const {K} = W; W.shown = null; W.red = false;
	if (it.see === 'ramp') { W.room({x: 4}); W.board({x: [0, 9], y: [0, 4], axes: false}); W.r = W.ramp(RAMP, {color: WA}); W.bike(WA).put(W.r.path, 0); K.front([[-1.5, -0.9, 0], [9.8, 4.7, 0]]); return true; }
	if (it.see === 'gap') { example(S, W); return true; }
	if (it.see === 'down') { two(W, [1, 7], [4, 1], [0, 6], [0, 8], [1, 0.5, 0], [1.1, 0.25, 0]); return true; }
	if (it.see === 'order') { two(W, [1, 2], [5, 10], [0, 7], [0, 11], [1.35, -0.6, 0], [-1.3, 0.2, 0]); return true; }
	return false;
}
const show = async (S, W, it, full) => {
	const {K} = W; if (!it.see || (W.shown && !full)) return; const first = !W.shown; W.shown = true;
	if (it.see === 'ramp') { if (first) { const T = W.step(0, 0, 0.01, 0, {mark: false, z: 1.4}); await S.anim(0.9, (t) => T.set(0, 0, 8 * t, 0)); await S.anim(0.6, (t) => T.set(0, 0, 8, 2 * t)); } if (full) { K.label('8', [4, -0.45, 1.5]).el.style.cssText += ';background:#2f7fe0;color:#fff'; K.label('2', [8.5, 0.9, 1.5]).el.style.cssText += ';background:#ffd9b5'; } return; }
	const [x0, y0, x1, y1] = W.pts; if (it.see === 'gap') { if (!full) { W.dot(0, W.f(0)); } else { W.dot(0, -1, '(0, −1)', [1.3, -0.35, 0]); } return; }
	if (first) { const T = W.step(x0, y0, x0 + 0.01, y0, {mark: false}); await S.anim(0.8, (t) => T.set(x0, y0, x0 + (x1 - x0) * t, y0)); await S.anim(0.8, (t) => T.set(x0, y0, x1, y0 + (y1 - y0) * t)); }
	if (it.see === 'order') { if (!W.red) { W.red = true; K.line([[0.2, 3.6, 0.3], [1.9, 0.2, 0.3]], BAD, 0.06); K.label(K.ltr('−2'), [0.75, 4.25, 0.3], 'bad'); } }
	if (full && it.see === 'down') { K.label(K.ltr('4 − 1 = 3'), [2.95, 6.5, 0.3]).el.style.cssText += ';background:#2f7fe0;color:#fff'; K.label(K.ltr('1 − 7 = −6'), [5.3, 4.4, 0.3]).el.style.cssText += ';background:#ffd9b5'; }
};
export function wrong(S, W, ui, it) { return show(S, W, it, false); } export function hint(S, W, ui, it) { return show(S, W, it, false); } export function after(S, W, ui, it) { return show(S, W, it, true); }
export function end(S, W) { cover(S, W); }
export function probe(S, W) {
	const {K} = W, r = [], sz = (o) => K.size(o).map((v) => +v.toFixed(3)); both(W); const a = sz(W.a.deck), b = sz(W.b.deck); r.push(['ramp A run', a[0], 9], ['ramp A height', a[1], 3], ['ramp B run', b[0], 4], ['ramp B height', b[1], 2], ['A slope', +(a[1] / a[0]).toFixed(4), 0.3333], ['B slope', b[1] / b[0], 0.5]);
	W.a.set(6); const c = sz(W.a.deck); r.push(['built ramp run', c[0], 6], ['built ramp slope', c[1] / c[0], 0.5]); const bk = W.bike(); bk.put(W.b.path, BX + 3); r.push(['rider tilts like the ramp', +Math.tan(bk.rotation.z).toFixed(4), 0.5]);
	const T = W.step(2, 3, 6, 11, {r: 0.001}); r.push(['forward 2→6', +sz(T.a)[0].toFixed(2), 4], ['up 3→11', +sz(T.b)[1].toFixed(2), 8]); W.graph([0, 8], [0, 5]); const L = W.seg((x) => x / 2, 0, 8, COL.ink, 0.0001); r.push(['teach line slope', +(sz(L)[1] / sz(L)[0]).toFixed(3), 0.5]); view(S, W, null, {see: 'ramp'}); const d = sz(W.r.deck); r.push(['question ramp', d[1] / d[0], 0.25]); return r;
}
