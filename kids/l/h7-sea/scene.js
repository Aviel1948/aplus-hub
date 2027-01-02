// h7-sea: a research submarine beside a depth pole. 1 unit = 1 m, y = 0 is sea level, so y IS the signed number.
// Colours: orange = a positive command (up), violet = a negative command (down). Everything measured stands in the plane z = 0.
import {makeKit, C as COL} from '../../js/kit.js';
const UP = 0xe8730c, DOWN = 0x6a48c7, SUBX = -3.6, COL0 = 2.5, DX = 2.25, LOW = -13;
const num = (v) => `${v}`.replace('-', '−'), cmd = (v) => `(${v > 0 ? '+' : '−'}${Math.abs(v)})`, par = (v) => (v < 0 ? `(${num(v)})` : num(v));
const sum = (a) => a.reduce((x, y) => x + y, 0);

export async function setup(S) {
	const K = makeKit(S), {THREE} = S, W = {K, S, anim: S.anim}; S.camera.near = 1; S.sun.castShadow = false;
	// A new view must win over a camera move that is still running from the step before (the card opening or closing).
	const fit = K.fit; K.fit = (box, o = {}) => { const r = fit(box, o); if (!o.sec) { const p = S.camera.position.toArray(), a = S.target.toArray(); S.anim(0.6, () => S.setView(p, a)); } return r; };
	const m = (t) => K.ltr(t); W.tall = () => S.camera.aspect < 1; // a phone held upright: the equation moves above the pole
	W.eq = (t, y = 2.05, x = 4.6, cls = 'y big', own = false) => K.label(m(t), W.tall() && !own ? [x > 5 ? 2.2 : 0.2, 5.7, 0] : [x, y, 0], cls);
	let idle = null; W.still = () => { idle?.(); idle = null; };
	const wall = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'), r = g.createLinearGradient(0, 0, 0, 256); [[0, '#7fd3df'], [0.25, '#4bb0cb'], [0.65, '#2b84ad'], [1, '#1f6490']].forEach((s) => r.addColorStop(...s)); g.fillStyle = r; g.fillRect(0, 0, 4, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
	// Depth pole: one painted metre per unit, every metre numbered. Drawn from the numbers, so a tick is always at its height.
	const top = 4, N = top - LOW, pole = (() => { const px = 96, c = document.createElement('canvas'); c.width = 176; c.height = (N + 1) * px; const g = c.getContext('2d'); g.fillStyle = '#fbfaf3'; g.fillRect(0, 0, c.width, c.height); g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'ltr';
		for (let v = LOW; v <= top; v++) { const y = (top + 0.5 - v) * px; g.fillStyle = '#17223f'; g.fillRect(0, y - (v ? 3 : 6), v ? 30 : 46, v ? 6 : 12); g.fillRect(c.width - (v ? 30 : 46), y - (v ? 3 : 6), v ? 30 : 46, v ? 6 : 12); g.font = `${v ? 800 : 900} ${v ? 66 : 78}px Heebo, system-ui`; g.fillText(num(v), c.width / 2, y + 4); }
		const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });
	W.pole = () => { const hh = N + 1, y = (top + LOW) / 2; K.box([1.94, hh + 0.2, 0.3], 0x2b3a5e, [0, y, -0.42]); return K.mesh(new THREE.PlaneGeometry(1.76, hh), new THREE.MeshBasicMaterial({map: pole()}), [0, y, -0.2]); };
	const boat = (x, z) => { if (K.real()) { const b = K.add(K.model.boat(10.6)); b.position.set(x, 0, z); S.tick(() => { const t = K.water && performance.now() / 1000; if (!S.fast) { b.rotation.z = Math.sin(t * 0.8) * 0.018; b.rotation.x = Math.sin(t * 0.6) * 0.025; } }); return b; } const g = K.group([x, 0, z]), hull = new THREE.Shape([[-5, 1.3], [5.6, 1.5], [4.3, -0.7], [-4.5, -0.7]].map((p) => new THREE.Vector2(...p))); K.mesh(new THREE.ExtrudeGeometry(hull, {depth: 2.6, bevelEnabled: false}), 0xf4f6f9, [0, 0, -1.3], {parent: g}); K.box([10.2, 0.3, 2.7], 0xb8432f, [0, -0.15, 0], {parent: g}); K.box([3.4, 1.5, 2], 0xe9edf3, [-1.6, 2.1, 0], {parent: g}); K.box([3.45, 0.55, 2.05], 0x2b4a66, [-1.6, 2.35, 0], {parent: g}); K.cyl(0.09, 2, 0x8893a6, [-1.6, 3.8, 0], {parent: g}); return g; };
	W.sea = ({ship = -11.5} = {}) => {
		W.still(); K.start(); W.subs = []; W.marks = [];
		if (K.real()) {
			const X = K.water, M = K.model; K.add(X.under({top: 0.3, bottom: LOW - 4, z: -46}));
			const top0 = K.add(X.sea({w: 420, d: 160, z1: 0, amp: 1, calm: [0.5, 9]})); top0.renderOrder = 1;
			const bg = new THREE.PlaneGeometry(170, 52, 220, 90); bg.rotateX(-Math.PI / 2); const bp = bg.attributes.position; for (let i = 0; i < bp.count; i++) { const x = bp.getX(i), z = bp.getZ(i); bp.setY(i, (M.fbm(x * 0.09, z * 0.09, 4) - 0.5) * 2.2 + Math.max(0, -z - 8) * 0.09); } bg.computeVertexNormals();
			K.mesh(bg, X.wet(K.mat(0xcdb98a, {kind: 'sand'})), [0, LOW - 1.2, -20], {shadow: false});
			[[-15, 1.6, -7], [-12.4, 0.9, -5], [14, 2, -8], [17, 1.1, -5], [9, 0.8, -12], [-22, 2.6, -14], [24, 3, -15]].forEach(([x, r, z], i) => { const o = K.add(M.rock(r * 1.15, i + 2, 0x77756c)); X.wet(o.material); o.position.set(x, LOW - 1 + r * 0.25, z); });
			// Kelp: long blades that sway together.
			const kelp = X.wet(K.mat(0x4d6b25, {kind: 'leaf', side: THREE.DoubleSide, sway: 0.1})); [[-13.6, -4], [-10.5, -6], [12.2, -5], [15.6, -4], [19, -9], [-18, -8], [22, -6]].forEach(([x, z], i) => { for (let k = 0; k < 7; k++) { const hh = 1.8 + ((i * 3 + k * 5) % 7) * 0.33, b = new THREE.PlaneGeometry(0.26, hh, 2, 14), p = b.attributes.position; for (let n = 0; n < p.count; n++) { const y = p.getY(n) + hh / 2, u = y / hh; p.setXYZ(n, p.getX(n) * (1 - u * u) * (1 + 0.3 * Math.sin(y * 5)) + Math.sin(y * 1.1 + k) * 0.16 * u, y, Math.cos(y * 1.3 + k) * 0.14 * u + Math.abs(p.getX(n)) * 0.25); } b.computeVertexNormals(); const o = K.mesh(b, kelp, [x + (k % 4) * 0.36, LOW - 1, z + (k % 3) * 0.3]); o.rotation.y = k * 1.3; } });
		} else {
		K.mesh(new THREE.PlaneGeometry(400, 15), new THREE.MeshBasicMaterial({map: wall}), [0, -7.5, -30]);
		const s = K.mesh(new THREE.PlaneGeometry(400, 29), new THREE.MeshBasicMaterial({color: 0xc9f3f6, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false}), [0, 0, -15.6]); s.rotation.x = -Math.PI / 2;
		K.box([400, 0.1, 0.1], new THREE.MeshBasicMaterial({color: 0xffffff}), [0, 0, -0.9]);
		// Sea bed with low dunes and rocks. It stays below the last number on the pole.
		const g = new THREE.PlaneGeometry(160, 46, 90, 26); for (let i = 0, p = g.attributes.position; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 0.35) * 0.22 + Math.cos(p.getY(i) * 0.5 + p.getX(i) * 0.12) * 0.25); g.computeVertexNormals(); const bed = K.mesh(g, K.mat(0xd8c79a, {roughness: 1}), [0, LOW - 1, -12]); bed.rotation.x = -Math.PI / 2; K.mesh(new THREE.PlaneGeometry(400, 60), K.mat(0xd8c79a, {roughness: 1}), [0, LOW - 31.3, 8]);
		[[-15, 1.6, -7], [-12.4, 0.9, -5], [14, 2, -8], [17, 1.1, -5], [9, 0.8, -12], [-22, 2.6, -14], [24, 3, -15]].forEach(([x, r, z]) => { const o = K.mesh(new THREE.DodecahedronGeometry(r, 0), K.mat(0x5d7486, {flatShading: true}), [x, LOW - 1 + r * 0.45, z]); o.scale.y = 0.7; o.rotation.y = x; });
		[[-13.6, -4], [-10.5, -6], [12.2, -5], [15.6, -4], [19, -9]].forEach(([x, z], i) => { for (let k = 0; k < 4; k++) { const o = K.mesh(new THREE.ConeGeometry(0.16, 2 + ((i + k) % 3) * 0.7, 6), 0x2f8f6b, [x + k * 0.42, LOW, z]); o.rotation.z = (k - 1.5) * 0.13; } });
		}
		if (ship != null) boat(ship, -6);
		const fish = [[-13, -4, -9], [-14.3, -4.7, -9], [-12.4, -5.3, -10], [15, -7, -9], [16.3, -7.6, -9], [14.4, -8.2, -10], [17.4, -6.7, -10]].map(([x, y, z], i) => { if (K.real()) { const q = K.add(K.model.fish(1.15, i < 3 ? 0xe0a02a : 0xb9c4cb)); q.traverse((o) => o.material && o.material.userData.kind && !o.material.userData.wet && (o.material.userData.wet = K.water.wet(o.material))); q.position.set(x, y, z); q.x0 = x; const sw = S.tick((d) => q.swim(performance.now() / 1000 + i)); return q; } const f = K.group([x, y, z]), c = i < 3 ? 0xf3c34b : 0xe9edf3; const b = K.ball(0.42, c, [0, 0, 0], {parent: f}); b.scale.set(1, 0.5, 0.3); const t = K.mesh(new THREE.ConeGeometry(0.26, 0.42, 4), c, [-0.52, 0, 0], {parent: f}); t.rotation.z = -Math.PI / 2; t.scale.z = 0.3; f.x0 = x; return f; });
		let t = 0; idle = S.tick((dt) => { t += dt; fish.forEach((f, i) => { f.position.x = f.x0 + Math.sin(t * 0.35 + i * 0.4) * 1.1; f.rotation.y = Math.cos(t * 0.35 + i * 0.4) < 0 ? Math.PI : 0; }); W.subs.forEach((b) => { b.prop.rotation.x += dt * 4; }); });
	};
	// The submarine: 3.6 m long. Its middle line (and the pointer) is the place we read on the pole.
	W.sub = (y, {x = SUBX, hull = 0xffbe1a, tag = true, reach = true} = {}) => {
		const g = K.group([x, y, 0]); if (K.real()) { const m = K.model.submarine(hull), L = K.size(m)[0]; m.scale.x = 3.44 / L; m.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(m); m.position.x = -(bb.min.x + bb.max.x) / 2 + 0.01; g.add(m); g.body = m; g.prop = m.prop; } else { const b = K.mesh(new THREE.CapsuleGeometry(0.72, 2, 8, 24), K.mat(hull, {roughness: 0.45}), [0, 0, 0], {parent: g}); b.rotation.z = Math.PI / 2; g.body = b;
		const dome = K.ball(0.66, new THREE.MeshStandardMaterial({color: 0xaee6f2, roughness: 0.1, metalness: 0.1}), [-1.17, 0, 0], {parent: g}); dome.scale.x = 0.85;
		K.box([1, 0.5, 0.62], hull, [0.15, 0.86, 0], {parent: g}); K.cyl(0.06, 0.45, 0x44506a, [0.35, 1.28, 0], {parent: g}); K.box([2.3, 0.14, 0.2], 0x44506a, [0, -0.92, 0.35], {parent: g}); for (const d of [-0.7, 0.7]) K.box([0.12, 0.3, 0.12], 0x44506a, [d, -0.78, 0.35], {parent: g});
		for (const d of [-0.35, 0.3]) for (const z of [-1, 1]) { const r = K.mesh(new THREE.TorusGeometry(0.2, 0.05, 8, 24), 0x44506a, [d, 0.08, z * 0.72], {parent: g}); r.scale.z = 0.6; K.cyl(0.19, 0.04, 0x9fdcec, [d, 0.08, z * 0.7], {parent: g}).rotation.x = Math.PI / 2; }
		g.prop = K.group([1.86, 0, 0]); g.add(g.prop); for (let i = 0; i < 3; i++) { const p = K.box([0.07, 1.05, 0.2], 0x44506a, [0, 0, 0], {parent: g.prop}); p.rotation.x = i * Math.PI / 3; } }
		if (reach) { const a = 1.95, e = -1 - x; g.ptr = K.box([e - a, 0.09, 0.09], COL.ink, [(a + e) / 2, 0, 0.5], {parent: g}); const c = K.mesh(new THREE.ConeGeometry(0.2, 0.42, 3), COL.ink, [e - 0.16, 0, 0.5], {parent: g}); c.rotation.z = -Math.PI / 2; }
		if (tag) g.tag = S.label(m(num(y)), [-0.2, 1.95, 0], {anchor: g, cls: 'big'});
		g.grab = K.mesh(new THREE.BoxGeometry(5, 3.6, 2), new THREE.MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false}), [0, 0, 0], {parent: g, shadow: false});
		g.at = y; g.put = (v) => { g.at = v; g.position.y = v; g.tag?.set(m(num(Math.round(v)))); }; g.go = (v, sec = 1.2) => { const a = g.at; return S.anim(sec, (t) => g.put(a + (v - a) * t)); };
		W.subs.push(g); return g;
	};
	// One command as an arrow of its true length, standing in its own column.
	W.arrow = (v, {x = COL0, y = 0, text = cmd(v), side = 0} = {}) => { const g = K.group([x, y, 0]); g.v = v; g.add(K.arrow([0, 0, 0], [0, v, 0], v > 0 ? UP : DOWN, 0.13)); if (text) g.label = S.label(m(text), [side, v / 2, 0.3], {anchor: g, cls: ''}); g.grow = (sec) => S.anim(sec, (t) => { g.scale.y = Math.max(0.01, t); }); return g; };
	// The dive log: each arrow starts where the one before it ended. Cancelling one shifts all that follow.
	W.log = (list, {x = COL0} = {}) => {
		const L = {items: list.map((v, i) => { const g = W.arrow(v, {x: x + i * DX}); g.on = true; g.link = K.box([1, 0.06, 0.06], COL.ink, [0, 0, 0]); g.hit = K.mesh(new THREE.BoxGeometry(DX, Math.abs(v) + 1.4, 0.5), new THREE.MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false}), [0, v / 2, 0], {parent: g, shadow: false}); return g; })};
		L.end = () => sum(L.items.filter((g) => g.on).map((g) => g.v));
		const plan = () => { let y = 0, px = 0.98; return L.items.map((g) => { const r = {y, px}; if (g.on) { y += g.v; px = g.position.x; } return r; }); };
		const link = (g, px) => { const a = px, b = g.position.x; g.link.visible = g.on; g.link.scale.x = b - a; g.link.position.set((a + b) / 2, g.position.y, -0.1); };
		L.lay = (sec = 0) => { const P = plan(), from = L.items.map((g) => g.position.y); L.items.forEach((g) => { K.alpha(g, g.on ? 1 : 0.22); g.hit.material.opacity = 0; g.label.el.style.opacity = g.on ? 1 : 0.55; g.label.el.style.textDecoration = g.on ? '' : 'line-through'; }); const f = (t) => L.items.forEach((g, i) => { g.position.y = from[i] + (P[i].y - from[i]) * t; link(g, P[i].px); }); if (!sec) { f(1); return Promise.resolve(); } return S.anim(sec, f); };
		L.lay(); return L;
	};
	// Straight view: both the numbers and the lengths are read on the pole.
	W.cam = (lo, hi, {x0 = SUBX - 2.2, x1 = 4, card = false, ...o} = {}) => K.front([[x0, lo - (card && W.tall() ? (hi - lo) * 0.45 : 0), 0], [x1, hi, 0.4]], o);
	return W;
}

export function cover(S, W) { W.sea({ship: 5}); W.sub(-5, {tag: false}); W.K.fit([[-6, -9.5, 0], [6.5, 3.4, 0]], {dir: [0.22, 0.1, 1]}); }

export async function hook(S, W) {
	W.sea({ship: 9.5}); W.pole(); const b = W.sub(0); W.K.fit([[-6.2, -9.4, 0], [6.6, 2.6, 0]], {dir: [0, 0.05, 1]}); await S.wait(4.6);
	const a = W.arrow(-5); await Promise.all([a.grow(1.5), b.go(-5, 1.5)]); await S.wait(0.7);
	const c = W.arrow(-3, {x: COL0 + DX, y: -5}); await Promise.all([c.grow(1.3), b.go(-8, 1.3)]); S.sfx('tok'); await S.wait(1.6);
	for (let i = 0; i < 2; i++) { await W.K.fade([c], 0.25, 0.4); await W.K.fade([c], 1, 0.4); } c.label.set(`מבטלים ${W.K.ltr('(−3)')}`); c.label.pos.x = 0.9; b.tag.set('?');
}

export async function lab(S, W, ui) {
	const {K, C} = W; W.sea({ship: -13}); W.pole(); W.cam(-11.2, 2.7, {x1: 5.4}); const b = W.sub(-8); W.b = b; let eq = W.eq(`${par(-8)} + (+5)`);
	// 1–2: the pupil is the engine. The arrow follows the hand, metre by metre.
	const drive = async (v) => {
		const s = b.at, want = s + v; let ar = null, now = s, y0 = s; const g = K.group([0, s, 0]); g.visible = false; const line = K.box([COL0 + 0.6, 0.06, 0.06], COL.ink, [COL0 / 2 + 0.3, s, -0.1]);
		const show = (p) => { p = Math.max(-11, Math.min(-1, Math.round(p))); if (p !== now) S.sfx('tok'); now = p; b.put(p); if (ar) K.drop(ar); ar = p === s ? null : W.arrow(p - s, {y: s, side: 0}); ui.read([['התחלנו ב־', `\`${num(s)}\``], ['זזנו', p === s ? '0' : `\`${p > s ? '+' : '−'}${Math.abs(p - s)}\``], ['עכשיו', `\`${num(p)}\``, p === want]]); };
		show(s); let done = false; const stop = ui.drag([b.grab], {normal: [0, 0, 1], at: [0, 0, 0], start: () => { y0 = b.at; }, on: (p, p0) => show(y0 + p.y - p0.y), end: () => { if (b.at === want) done = true; else if (b.at !== s) ui.instr(C.lab.again.t, C.lab.again); } });
		await ui.until(() => done, () => { show(want); done = true; }); stop(); ui.quiet(); ui.instr('נכון.'); S.sfx('good'); eq.set(K.ltr(`${par(s)} + ${par(v)} = ${num(want)}`)); await S.wait(1.6); if (ar) K.drop(ar); K.drop(g); K.drop(line);
	};
	ui.instr(C.lab.up.t, C.lab.up); await drive(5); eq.set(K.ltr(`${par(-3)} + (−6)`)); ui.instr(C.lab.down.t, C.lab.down); await drive(-6); eq.remove();
	// 3–5: a new dive. Tap a command to cancel it or to give it back.
	const list = [-4, -3, -5, 2]; b.put(-10); ui.read([['', 'צלילה חדשה']]); const L = W.log(list); W.L = L; await W.cam(-12.6, 2.7, {x1: COL0 + 3 * DX + 1.2, sec: 0.8}); eq = W.eq(`(−4) + (−3) + (−5) + 2 = ${num(L.end())}`, 2.05, 7.4);
	let busy = false, last = null; const flip = async (g) => { if (busy) return; const a = L.end(); g.on = !g.on; const z = L.end(); if (z > 0) { g.on = !g.on; S.sfx('bad'); ui.instr(C.lab.out.t, C.lab.out); return; } busy = true; last = [g.v, g.on]; S.sfx('tok'); eq.set(K.ltr(`${par(a)} ${g.on ? '+' : '−'} ${par(g.v)} = ${num(z)}`)); ui.read([['היינו ב־', `\`${num(a)}\``], [g.on ? 'החזרנו' : 'ביטלנו', `\`${cmd(g.v)}\``], ['עכשיו', `\`${num(z)}\``, true]]); await Promise.all([L.lay(1), b.go(z, 1)]); busy = false; };
	let only = -3, tell = null; const stop = ui.tap(() => L.items.map((g) => g.hit), (o) => { const g = L.items.find((x) => x.hit === o); if (only != null && g.v !== only) { ui.instr(tell.t, tell); return; } return flip(g); }), it = (v) => L.items.find((g) => g.v === v);
	tell = C.lab.cut; ui.instr(tell.t, tell); await ui.until(() => !it(-3).on && !busy, () => flip(it(-3))); S.sfx('good'); await S.wait(1.2);
	only = 2; tell = C.lab.cutUp; ui.instr(tell.t, tell); await ui.until(() => !it(2).on && !busy, () => flip(it(2))); S.sfx('good'); await S.wait(1.4);
	only = null; const D = K.group([SUBX, -2, 0]); K.box([3.9, 0.22, 1.6], 0x2f9e6b, [-0.5, -1.13, -0.9], {parent: D}); K.box([0.26, 2.2, 1.6], 0x2f9e6b, [-2.35, -0.14, -0.9], {parent: D}); K.cyl(0.07, 1.2, 0x44506a, [-2.35, 1.5, -0.9], {parent: D}); K.ball(0.42, 0xe8730c, [-2.35, 2.05, -0.9], {parent: D}); const dl = S.label('תחנה', [-0.4, -1.95, 0], {anchor: D, cls: 'g'}); ui.instr(C.lab.dock.t, C.lab.dock);
	await ui.until(() => L.end() === -2 && !busy, async () => { for (const g of L.items) if (g.on !== (g.v === -4 || g.v === 2)) await flip(g); }); stop(); ui.quiet(); S.sfx('good'); dl.set('הגענו'); ui.instr('הגענו לתחנה. נשארו רק הפקודות `(−4)` ו־`(+2)`.'); await S.wait(1); await ui.button('מה גילינו?');
}

async function adding(S, W) {
	W.sea({ship: -13}); W.pole(); W.cam(-9.4, 2.7, {x1: 5.6}); const b = W.sub(-8), e = W.eq('(−8) + 5'); await S.wait(3.6);
	const a = W.arrow(5, {y: -8}); await Promise.all([a.grow(1.6), b.go(-3, 1.6)]); e.set(W.K.ltr('(−8) + 5 = −3')); S.sfx('tok'); await S.wait(2);
	e.set(W.K.ltr('(−3) + (−4)')); await S.wait(0.5); const c = W.arrow(-4, {x: COL0 + DX, y: -3}); await Promise.all([c.grow(1.6), b.go(-7, 1.6)]); e.set(W.K.ltr('(−3) + (−4) = −7')); S.sfx('tok');
}
async function cancel(S, W) {
	W.sea({ship: -13}); W.pole(); W.cam(-9.4, 2.7, {x1: 5.6}); const b = W.sub(-8); let L = W.log([-5, -3]); const e = W.eq('(−8) − (−3)'); await S.wait(3.9);
	L.items[1].on = false; S.sfx('tok'); await Promise.all([L.lay(1.5), b.go(-5, 1.5)]); e.set(W.K.ltr('(−8) − (−3) = −5')); await S.wait(1.8);
	[...L.items, ...L.items.map((g) => g.link)].forEach(W.K.drop); b.put(-4); L = W.log([-7, 3]); e.set(W.K.ltr('(−4) − 3')); await S.wait(1.3); L.items[1].on = false; S.sfx('tok'); await Promise.all([L.lay(1.5), b.go(-7, 1.5)]); e.set(W.K.ltr('(−4) − 3 = −7'));
}
async function same(S, W) {
	const {K} = W; W.sea({ship: -13}); W.pole(); W.cam(-9.4, 2.7, {x0: -8.4, x1: 8.4}); const a = W.sub(-8), b = W.sub(-8, {x: 4.2, hull: 0xf4f6f9, reach: false}); b.rotation.y = Math.PI;
	// The right submarine points left, to the same pole.
	K.box([1.15, 0.09, 0.09], COL.ink, [2.58, 0, 0.5], {parent: b}); b.children.at(-1).position.set(4.2 - 1.62, 0, -0.5); const c = W.arrow(-3, {x: -6.9, y: -5}), l = W.eq('(−8) − (−3)', 2.05, -5, 'big', true), r = W.eq('(−8) + 3', 2.05, 5, 'big', true); await S.wait(1.2);
	await K.fade([c], 0.2, 0.5); c.label.el.style.textDecoration = 'line-through'; await a.go(-5, 1.6); l.set(K.ltr('(−8) − (−3) = −5')); await S.wait(1.2); const d = W.arrow(3, {x: 7.5, y: -8}); await Promise.all([d.grow(1.6), b.go(-5, 1.6)]); r.set(K.ltr('(−8) + 3 = −5')); S.sfx('good');
}
export const teach = [adding, cancel, same];

export function notes(S, W) { W.sea({ship: null}); W.pole(); W.cam(-9.4, 1.4, {x1: 5.6}); W.sub(-7); W.arrow(5, {y: -8}); W.arrow(-4, {x: COL0 + DX, y: -3}); }
export function example(S, W) { W.sea({ship: null}); W.pole(); W.cam(-9, 1.4, {x1: 3.4}); W.sub(-6); }

// ---- Questions. it.sea: {at, move, cut?, ghost?, say} one step · {crane} · {list, cuts}
const wipe = (W) => { W.token = (W.token ?? 0) + 1; (W.marks ?? []).forEach((o) => W.K.drop(o)); W.marks = []; W.b?.put(W.q.at); return W.token; };
export function view(S, W, ui, it) {
	const Q = it.sea; if (!Q) return false; W.q = Q; W.b = null; W.sea({ship: null}); W.pole(); W.token = 0;
	if (Q.list) { W.L = W.log(Q.list, {x: 2.1}); W.b = W.sub(sum(Q.list)); Q.at = sum(Q.list); W.cam(-13, 0.9, {x1: 2.1 + 4 * DX + 1.1}); return true; }
	if (Q.crane) { W.b = camera(W, Q.at); W.cam(-7.6, 4.4, {card: true, x0: -5.2, x1: 5.6}); return true; }
	W.b = W.sub(Q.at); W.card = W.K.label(`${Q.cut ? 'מבטלים' : 'פקודה'} ${W.K.ltr(Q.say)}`, [SUBX, Q.at - 1.75, 0], 'y'); W.cam(Math.min(Q.at - 2.4, -5), 0.9, {card: true, x1: Q.ghost ? 5.6 : 3.6}); return true;
}
// An underwater camera on a crane cable. Its middle line is the place.
function camera(W, y) {
	const {K, S} = W, g = K.group([-3, y, 0]); K.mesh(K.roundGeo(1.7, 1, 1, 0.2), 0xf4f6f9, [0, 0, 0], {parent: g}); const l = K.cyl(0.36, 0.5, 0x2b3a5e, [-1, 0, 0], {parent: g}); l.rotation.z = Math.PI / 2; K.box([0.5, 0.3, 0.3], 0x44506a, [0, 0.62, 0], {parent: g}); K.box([1.0, 0.09, 0.09], COL.ink, [1.4, 0, 0.5], {parent: g});
	const top = 5.4, cable = K.cyl(0.06, 1, 0x2b3a5e, [-3, 0, 0]); K.box([9, 0.4, 0.5], 0xe3a21a, [-6.6, top, 0]); K.box([0.7, 7, 0.7], 0xe3a21a, [-10.6, 2.4, 0]);
	g.at = y; g.put = (v) => { g.at = v; g.position.y = v; const a = v + 0.75; cable.scale.y = top - a; cable.position.y = (top + a) / 2; }; g.put(y); g.go = (v, sec = 1.2) => { const a = g.at; return W.anim(sec, (t) => g.put(a + (v - a) * t)); }; return g;
}
// A short arrow that shows only the direction, not the answer.
function nudge(S, W) {
	const Q = W.q; if (!W.b || W.done) return; wipe(W); const {K} = W;
	if (Q.list) return; const at = Q.at, up = Q.move > 0 || Q.crane; W.b.put(at); const a = K.add(K.arrow([COL0 - 0.6, at, 0], [COL0 - 0.6, at + (up ? 1.6 : -1.6), 0], up ? UP : DOWN, 0.16)); a.label = K.label(Q.crane ? 'קודם עד 0' : Q.cut ? 'מבטלים ירידה' : up ? 'עלייה' : 'ירידה', [COL0 + 0.1, at + (up ? 2.2 : -2.2), 0]); W.marks.push(a);
}
async function solve(S, W) {
	const Q = W.q; if (!W.b || W.done) return; W.done = true; const my = wipe(W), {K} = W, add = (o) => { W.marks.push(o); return o; };
	if (Q.list) { for (const i of Q.cuts) W.L.items[i].on = false; await Promise.all([W.L.lay(1.2), W.b.go(W.L.end(), 1.2)]); return; }
	if (Q.crane) { const a = add(W.arrow(7, {y: -4, x: 2.2})); await Promise.all([a.grow(1.5), W.b.go(3, 1.5)]); add(K.label(K.ltr('3'), [-3, 1.85, 0], 'big')); await S.wait(0.5); const b = add(W.arrow(-9, {y: 3, x: 4.4})); await Promise.all([b.grow(1.7), W.b.go(-6, 1.7)]); add(K.label(K.ltr('−6'), [-3, -4.85, 0], 'big')); return; }
	if (Q.ghost) { add(W.arrow(Q.cut, {y: Q.at, x: COL0 + 2, text: 'יואב'})); }
	W.card?.hide(); const a = add(W.arrow(Q.move, {y: Q.at, x: COL0 - 0.4, text: Q.cut ? K.ltr(`− ${cmd(Q.cut)}`) : cmd(Q.move)})); await Promise.all([a.grow(1.3), W.b.go(Q.at + Q.move, 1.3)]); if (my === W.token) S.sfx('tok');
}
export function wrong(S, W) { nudge(S, W); } export function hint(S, W) { nudge(S, W); } export function after(S, W) { return solve(S, W); }
export function end(S, W) { cover(S, W); }

// Measured on the meshes: heights of pole ticks are checked through the texture's own size and place.
export function probe(S, W) {
	const {K} = W, r = [], V = new S.THREE.Vector3(), y = (o) => +o.getWorldPosition(V).y.toFixed(4), f = (x) => +x.toFixed(3); W.sea(); const p = W.pole(), h = K.size(p)[1], top = y(p) + h / 2;
	r.push(['pole: metres shown', f(h), 18], ['pole: 0 is at sea level', f(top - (h / 18) * 4.5), 0], ['pole: −13 at −13', f(top - (h / 18) * 17.5), -13]);
	const len = (v, at) => { const a = W.arrow(v, {y: at, text: ''}), b = new S.THREE.Box3().setFromObject(a); return [f(b.min.y), f(b.max.y)]; };
	for (const [v, at] of [[5, -8], [-4, -3], [-3, -5], [4, -7], [7, -4], [-9, 3]]) { const [a, b] = len(v, at); r.push([`arrow ${v} from ${at}: start`, v > 0 ? a : b, at], [`arrow ${v} from ${at}: end`, v > 0 ? b : a, at + v]); }
	const L = W.log([-4, -3, -5, 2]), tip = (g) => { K.drop(g.hit); const b = new S.THREE.Box3().setFromObject(g); return f(g.v > 0 ? b.max.y : b.min.y); }; r.push(['log: last arrow ends at −10', tip(L.items[3]), -10]); L.items[1].on = false; L.lay(); r.push(['log without (−3): ends at −7', tip(L.items[3]), -7]); L.items[2].on = false; L.lay(); r.push(['log without (−3), (−5): ends at −2', tip(L.items[3]), -2]);
	const b = W.sub(-8); r.push(['submarine pointer at −8', y(b.ptr), -8]); b.put(-5); r.push(['submarine middle at −5', y(b.body), -5], ['submarine length 3.44 m', f(K.size(b.body)[0]), 3.44]); return r;
}
