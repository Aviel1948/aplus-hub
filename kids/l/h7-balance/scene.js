// h7-balance: a table balance on a market counter. Blue box = x (unknown, all alike), brass weight = 1 kg.
// The tilt is worked out from the real weights on each pan. Equal arms, so level pans mean equal weight.
import {makeKit, C as COL} from '../../js/kit.js';
import {RoundedBoxGeometry} from '../../vendor/RoundedBoxGeometry.js';
import {mergeGeometries} from '../../vendor/BufferGeometryUtils.js';
export const sky = {el: 46, az: -34, cover: 0.4, haze: 2.4};
const BOX = 0x2457a0, BRASS = 0xe09a3a, IRON = 0x2d4a2c, ARM = 3.35, PANW = 5.5, PY = 2.05, B = 1.1, WR = 0.27, WH = 0.44, EQY = 5.15;
const expr = (b, w) => (b ? `${b === 1 ? '' : b}x${w ? ` + ${w}` : ''}` : `${w}`);

export async function setup(S) {
	const K = makeKit(S), {THREE} = S, W = {K, S}; S.camera.near = 1;
	// A new view must win over a camera move that is still running from the step before (the card opening or closing).
	const fit = K.fit; K.fit = (box, o = {}) => { const r = fit(box, o); if (!o.sec) { const p = S.camera.position.toArray(), a = S.target.toArray(); S.anim(0.6, () => S.setView(p, a)); } return r; };
	const face = (t, bg, fg, size) => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 128, 128); g.fillStyle = fg; g.font = `italic 900 ${size}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'ltr'; g.fillText(t, 64, 66); const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; return x; };
	const xMap = face('x', '#ffffff', '#173f86', 112);
	const V2 = (a) => a.map((p) => new THREE.Vector2(...p)), soft = (w, h, d, r = 0.04, n = 2) => new RoundedBoxGeometry(w, h, d, n, r), at = (g, x, y, z) => { g.translate(x, y, z); return g.index ? g.toNonIndexed() : g; };
	// A copy of a real material keeps its surface (Material.clone drops it).
	const twin = (m) => { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; c.userData = m.userData; return c; };
	// The slate: matt, with the haze a wet cloth leaves.
	const slate = (() => { const c = document.createElement('canvas'); c.width = 1024; c.height = 192; const g = c.getContext('2d'), R = K.model.rng(5); g.fillStyle = '#2b3a2c'; g.fillRect(0, 0, 1024, 192); g.lineCap = 'round'; for (let i = 0; i < 90; i++) { const x = R() * 1024, y = R() * 192, l = 80 + R() * 240; g.strokeStyle = `rgba(214,226,216,${0.008 + R() * 0.02})`; g.lineWidth = 14 + R() * 30; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 30 + R() * 60, x + l, y - 14 + R() * 28); g.stroke(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
	// Fruit in a crate: two layers, each fruit turned its own way. One draw call for the fruit, one for the stems.
	const fruits = (kind, r, [x, y, z], seed) => {
		const src = K.model.fruit(kind, r), R = K.model.rng(seed), pts = []; for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + Math.PI * i / 12, top = Math.exp(-(((a - Math.PI / 2) / 0.42) ** 2)); pts.push(new THREE.Vector2(Math.max(0.0001, r * Math.cos(a)), r * 0.94 * Math.sin(a) - r * 0.14 * top)); }
		const L = []; for (const [n, m, up] of [[5, 3, 0], [4, 2, 1]]) for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) L.push([(i - (n - 1) / 2) * r * 2.02 + (R() - 0.5) * r * 0.2, up * r * 1.42, (j - (m - 1) / 2) * r * 1.92 + (R() - 0.5) * r * 0.2]);
		const body = new THREE.InstancedMesh(new THREE.LatheGeometry(pts, 20), src.mat, L.length), stem = new THREE.InstancedMesh(new THREE.CylinderGeometry(r * 0.03, r * 0.05, r * 0.34, 6).translate(0, r * 0.86, 0), K.mat(0x54452a, {kind: 'bark'}), L.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
		L.forEach((p, i) => { const k = 0.93 + R() * 0.1; m4.compose(new THREE.Vector3(...p), q.setFromEuler(e.set((R() - 0.3) * 1.1, R() * 6.28, (R() - 0.5) * 1.1)), new THREE.Vector3(k, k, k)); body.setMatrixAt(i, m4); stem.setMatrixAt(i, m4); }); for (const o of [body, stem]) { o.position.set(x, y, z); o.receiveShadow = true; K.add(o); }
	};
	W.market = () => {
		K.start(); S.camera.near = 1; W.done = false; W.tok = (W.tok ?? 0) + 1;
		// Counter: thick worn boards, and painted boards below its edge.
		for (let i = 0; i < 5; i++) K.mesh(soft(64, 0.5, 1.78, 0.05), K.mat([0x9f733c, 0xab7e42, 0x946a38, 0xa67840, 0x9a703a][i], {kind: 'wood'}), [(i % 2) * 7 - 3, -0.25, -3.6 + i * 1.81]);
		K.mesh(soft(64, 0.62, 0.3, 0.05), K.mat(0x7d5634, {kind: 'wood'}), [0, -0.8, 4.35]); const bd = []; for (let i = -16; i <= 16; i++) bd.push(at(soft(1.87, 30, 0.2, 0.05), i * 1.9, -16, 4.2)); K.mesh(new THREE.PlaneGeometry(62, 30), K.mat(0x141b12, {kind: 'paint'}), [0, -16, 4.18], {shadow: false}); K.mesh(mergeGeometries(bd), K.mat(0x34482f, {kind: 'paint', relief: 0.5}));
		// Back wall of dressed stone.
		const R = K.model.rng(3), st = []; for (let j = 0; j < 13; j++) for (let i = -8; i <= 8; i++) { const w = 3.5, h = 1.6, z = R() * 0.14; st.push(at(soft(w - 0.07, h - 0.07, 0.8, 0.05, 1), i * w + (j % 2) * w / 2, -4 + j * h, z)); } K.mesh(mergeGeometries(st), K.mat(0xb89a6c, {kind: 'stone', relief: 0.3}), [0, 0, -11.2]); K.mesh(new THREE.PlaneGeometry(70, 24), K.mat(0x9a825c, {kind: 'concrete'}), [0, 6, -11.1], {shadow: false});
		// The stall's blackboard hangs on ropes: the equation is written over it.
		const fw = K.mat(0x6f4a2b, {kind: 'wood'}); for (const y of [-1.29, 1.29]) K.mesh(soft(14, 0.24, 0.26, 0.05), fw, [0, 4.5 + y, -3.9]); for (const x of [-6.88, 6.88]) K.mesh(soft(0.24, 2.5, 0.26, 0.05), fw, [x, 4.5, -3.9]); K.mesh(new THREE.PlaneGeometry(13.6, 2.44), new THREE.MeshStandardMaterial({map: slate, roughness: 0.95}), [0, 4.5, -3.88], {shadow: false});
		for (const x of [-5.6, 5.6]) { K.mesh(new THREE.CylinderGeometry(0.05, 0.05, 6.4, 10), K.mat(0xb09a72, {kind: 'rope'}), [x, 9.1, -3.9]); K.mesh(new THREE.TorusGeometry(0.1, 0.03, 8, 20), K.mat(0x8d8f92, {kind: 'steel'}), [x, 5.92, -3.9]); }
		// Crates of fruit on the counter and on shelves, all behind the balance.
		const crate = (x, y, kind, seed) => { const c = K.add(K.model.crate(4.5, 1.7, 2.7, {color: 0xb58a55})); c.position.set(x, y, -7.4); c.traverse((o) => { o.castShadow = false; }); fruits(kind, 0.43, [x, y + 1.42, -7.4], seed); };
		[[-10.4, 0, 'orange'], [-15.4, 0, 'tomato'], [10.4, 0, 'apple'], [15.4, 0, 'plum'], [-20.4, 0, 'apple'], [20.4, 0, 'orange'], [-13, 3.75, 'plum'], [13, 3.75, 'orange']].forEach(([x, y, k], i) => crate(x, y, k, i + 2)); K.mesh(soft(50, 0.3, 4, 0.06), K.mat(0x7d5634, {kind: 'wood'}), [0, -0.16, -7]); for (const s of [-1, 1]) { K.mesh(soft(10.6, 0.28, 3.2, 0.06), K.mat(0x8f6540, {kind: 'wood'}), [s * 13.2, 3.6, -7.6]); for (const d of [-4.6, 4.6]) K.mesh(soft(0.3, 3.5, 0.3, 0.05), K.mat(0x7d5634, {kind: 'wood'}), [s * 13.2 + d, 1.75, -8.9]); }
		// Canvas awning: it sags between its bars, and its edge hangs in scallops.
		const cl = [], ca = new THREE.Color(0xe8dcc0), cb = new THREE.Color(0x2f5a3c); for (let i = -14; i <= 14; i++) { const c = i % 2 ? ca : cb, top = new THREE.PlaneGeometry(2, 6.4, 6, 12), v = new THREE.PlaneGeometry(2, 1.7, 14, 8); for (const g of [top, v]) { const P = g.attributes.position, C = new Float32Array(P.count * 3); for (let n = 0; n < P.count; n++) { const x = P.getX(n), X = x + i * 2; if (g === top) { const k = P.getY(n) / 6.4 + 0.5; P.setXYZ(n, X, 10.9 + k * 2.6 - 0.35 * Math.sin(Math.PI * k) + 0.07 * Math.sin(X * 1.3), -4.6 - k * 5.8); } else { const k = 0.5 - P.getY(n) / 1.7, dp = 1.0 + 0.62 * Math.sqrt(Math.max(0, 1 - x * x)); P.setXYZ(n, X, 10.9 + 0.07 * Math.sin(X * 1.3) - k * dp, -4.6 + 0.12 * k * Math.sin(X * 2.1) + 0.05 * k); } C.set([c.r, c.g, c.b], n * 3); } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); cl.push(g); } } const cm = mergeGeometries(cl); cm.computeVertexNormals(); K.mesh(cm, K.mat(0xffffff, {kind: 'fabric', grain: 2.5, relief: 0.35, vertexColors: true, side: THREE.DoubleSide}), [0, 0, 0], {shadow: false}); const bar = K.mesh(new THREE.CylinderGeometry(0.1, 0.1, 60, 16), K.mat(0x8d8f92, {kind: 'steel'}), [0, 10.92, -4.75], {shadow: false}); bar.rotation.z = Math.PI / 2;
	};
	// The box: blue board with a lid that overlaps it, and a paper label. Parts 0 and 1 are its skin (they turn to glass in the check).
	const boxG = soft(B - 0.05, B - 0.05, B - 0.05, 0.035, 3), lidG = soft(B - 0.02, 0.26, B - 0.02, 0.035, 3), tagG = new THREE.PlaneGeometry(0.62, 0.62), BP = V2([[0.001, 0], [0.245, 0], [0.262, 0.008], [WR, 0.022], [WR, 0.25], [0.262, 0.268], [0.235, 0.278], [0.13, 0.285], [0.1, 0.3], [0.094, 0.318], [0.1, 0.335], [0.145, 0.352], [0.158, 0.38], [0.152, 0.412], [0.12, 0.434], [0.001, WH]]), wG = new THREE.LatheGeometry(BP, 40), kgG = new THREE.CylinderGeometry(WR + 0.003, WR + 0.003, 0.2, 16, 1, true, -0.55, 1.1);
	for (const g of [boxG, lidG, tagG, wG, kgG]) g.userData.keep = true;
	const kgMap = (() => { const c = document.createElement('canvas'); c.width = 192; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#4a3208'; g.font = '800 84px Heebo, system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'ltr'; g.fillText('1 kg', 96, 68); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
	W.boxMesh = () => { const g = new THREE.Group(); K.mesh(boxG, K.mat(BOX, {kind: 'card'}), [0, B / 2, 0], {parent: g}); K.mesh(lidG, K.mat(0x174388, {kind: 'card'}), [0, B - 0.155, 0], {parent: g}); const l = K.mesh(tagG, new THREE.MeshStandardMaterial({map: xMap, roughness: 0.85}), [0, 0.45, B / 2 + 0.002], {parent: g, shadow: false}); g.kind = 'b'; g.tag = l; return g; };
	W.weightMesh = () => { const g = new THREE.Group(); K.mesh(wG, K.mat(BRASS, {kind: 'metal'}), [0, 0, 0], {parent: g}); K.mesh(kgG, new THREE.MeshStandardMaterial({map: kgMap, transparent: true, depthWrite: false, roughness: 0.6}), [0, 0.136, 0], {parent: g, shadow: false}); g.kind = 'w'; return g; };
	W.balance = ({L, R, x}, {eq = true} = {}) => {
		const root = K.group(), steel = K.mat(0xb3afa8, {kind: 'steel', relief: 0.15}), iron = K.mat(IRON, {kind: 'paint', relief: 0.5}), brass = K.mat(BRASS, {kind: 'steel', relief: 0.2}), M = {x, side: {}, th: 0, token: 0}, LOW = 0.74;
		const plate = (w, d, r) => { const h = new THREE.Shape(), a = w / 2, b = d / 2; h.moveTo(-a + r, -b); h.lineTo(a - r, -b); h.absarc(a - r, -b + r, r, -Math.PI / 2, 0); h.lineTo(a, b - r); h.absarc(a - r, b - r, r, 0, Math.PI / 2); h.lineTo(-a + r, b); h.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); h.lineTo(-a, -b + r); h.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); return h; }, flat = (sh, depth, bev) => { const g = new THREE.ExtrudeGeometry(sh, {depth, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 4, curveSegments: 12}); g.rotateX(-Math.PI / 2); return g; };
		// Cast base on four feet, a stepped foot and a pillar that carries the beam.
		K.mesh(flat(plate(3.3, 1.9, 0.3), 0.14, 0.05), iron, [0, 0.13, 0], {parent: root}); for (const x of [-1.35, 1.35]) for (const z of [-0.68, 0.68]) K.mesh(new THREE.LatheGeometry(V2([[0.001, 0], [0.13, 0], [0.16, 0.03], [0.13, 0.1], [0.001, 0.1]]), 24), brass, [x, 0, z], {parent: root});
		const pil = new THREE.Shape(V2([[-0.62, 0], [0.62, 0], [0.5, 0.12], [0.34, 0.3], [0.26, 0.7], [0.27, 1.0], [0.2, 1.12], [-0.2, 1.12], [-0.27, 1.0], [-0.26, 0.7], [-0.34, 0.3], [-0.5, 0.12]])), pg = new THREE.ExtrudeGeometry(pil, {depth: 0.5, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 4}); K.mesh(pg, iron, [0, 0.31, -0.42], {parent: root});
		// Two equal beams, one above the other, turn together: that is what keeps both pans flat. Each pan hangs on a pin at ARM from the middle.
		const pin = (r, l, to, p, m = brass) => { const o = K.mesh(new THREE.CylinderGeometry(r, r, l, 24), m, p, {parent: to}); o.rotation.x = Math.PI / 2; return o; }, lever = (y, h0, h1, t) => { const b = new THREE.Group(); b.position.set(0, y, 0.5); root.add(b); const s = new THREE.Shape(); s.moveTo(-ARM, -h1); s.quadraticCurveTo(-1.2, -h0 * 0.9, 0, -h0); s.quadraticCurveTo(1.2, -h0 * 0.9, ARM, -h1); s.absarc(ARM, 0, h1, -Math.PI / 2, Math.PI / 2); s.quadraticCurveTo(1.2, h0 * 0.9, 0, h0); s.quadraticCurveTo(-1.2, h0 * 0.9, -ARM, h1); s.absarc(-ARM, 0, h1, Math.PI / 2, Math.PI * 1.5); const g = new THREE.ExtrudeGeometry(s, {depth: t, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3, curveSegments: 20}); g.translate(0, 0, -t / 2); K.mesh(g, steel, [0, 0, 0], {parent: b}); for (const x of [-ARM, ARM]) pin(0.06, t + 0.14, b, [x, 0, 0]); return b; };
		const beam = lever(1.2, 0.19, 0.11, 0.12), link = lever(LOW, 0.09, 0.07, 0.08); pin(0.13, 0.3, beam, [0, 0, 0]); pin(0.07, 0.26, link, [0, 0, 0]); M.beam = beam;
		const nd = K.mesh(new THREE.ExtrudeGeometry(new THREE.Shape(V2([[-0.07, 0], [0.07, 0], [0.045, 1.6], [0.012, 2.5], [-0.012, 2.5], [-0.045, 1.6]])), {depth: 0.03, bevelEnabled: false}), K.mat(0x20242c, {kind: 'paint'}), [0, 0, -0.14], {parent: beam}); M.needle = nd;
		// The dial: a white enamel sector with a mark in the middle, on a thin post.
		const sec = (r0, r1, a) => { const s = new THREE.Shape(); s.absarc(0, 0, r1, Math.PI / 2 - a, Math.PI / 2 + a); s.absarc(0, 0, r0, Math.PI / 2 + a, Math.PI / 2 - a, true); return new THREE.ExtrudeGeometry(s, {depth: 0.05, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3, curveSegments: 32}); }; K.mesh(sec(2.26, 2.74, 0.27), brass, [0, 1.2, 0.18], {parent: root}); K.mesh(sec(2.3, 2.7, 0.255), K.mat(0xf3efe2, {kind: 'plastic'}), [0, 1.2, 0.2], {parent: root}); for (let i = -4; i <= 4; i++) { const a = i * 0.055, l = i ? 0.1 : 0.24, t = K.box([i ? 0.02 : 0.045, l, 0.02], new THREE.MeshBasicMaterial({color: COL.ink}), [Math.sin(a) * (2.66 - l / 2), 1.2 + Math.cos(a) * (2.66 - l / 2), 0.275], {parent: root, shadow: false}); t.rotation.z = -a; } K.mesh(new THREE.CylinderGeometry(0.05, 0.07, 2.2, 20), iron, [0, 2.45, 0.05], {parent: root});
		// Pans: a pressed steel tray whose floor is y = 0, a low rim, a collar and a fork down to both beams.
		for (const s of ['L', 'R']) { const g = new THREE.Group(); root.add(g); const tray = K.mat(0xc6c1b8, {kind: 'steel', relief: 0.1}); K.mesh(flat(plate(PANW - 0.1, 1.94, 0.3), 0.04, 0.03), tray, [0, -0.07, 0], {parent: g}); const rim = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(plate(PANW - 0.05, 2, 0.32).getSpacedPoints(90).slice(0, -1).map((p) => new THREE.Vector3(p.x, 0, p.y)), true), 180, 0.045, 10, true); K.mesh(rim, tray, [0, 0.005, 0], {parent: g}); K.mesh(new THREE.LatheGeometry(V2([[0.5, -0.07], [0.46, -0.11], [0.2, -0.17], [0.13, -0.3], [0.001, -0.3]]), 36), iron, [0, 0, 0.3], {parent: g}); for (const z of [0.38, 0.62]) K.mesh(soft(0.15, 1.18, 0.05, 0.02), steel, [0, -0.83, z], {parent: g}); M.side[s] = {g, items: [], s}; }
		M.add = (s, kind) => { const m = kind === 'b' ? W.boxMesh() : W.weightMesh(); m.side = s; M.side[s].g.add(m); M.side[s].items.push(m); return m; };
		for (const [s, [b, w]] of [['L', L], ['R', R]]) { for (let i = 0; i < b; i++) M.add(s, 'b'); for (let i = 0; i < w; i++) M.add(s, 'w'); }
		M.n = (s, k) => M.side[s].items.filter((m) => m.kind === k).length; M.kg = (s) => M.n(s, 'b') * x + M.n(s, 'w'); M.level = () => M.kg('L') === M.kg('R');
		// Boxes stand nearest the middle, weights beside them in rows; places are fixed by count, so nothing overlaps.
		M.lay = (sec = 0) => { const mv = []; for (const s of ['L', 'R']) { const it = M.side[s].items, bs = it.filter((m) => m.kind === 'b'), ws = it.filter((m) => m.kind === 'w'), cols = bs.length > 3 ? 3 : Math.max(bs.length, 0), bw = cols * B, free = PANW - 0.3 - bw, wc = Math.max(1, Math.min(5, Math.floor(free / 0.62))), used = bw + (ws.length ? 0.16 + Math.min(wc, ws.length) * 0.62 : 0), d = s === 'L' ? 1 : -1, x0 = -used / 2;
			bs.forEach((m, i) => { const row = Math.floor(i / 3), n = Math.min(3, bs.length - row * 3); mv.push([m, d * (x0 + (i % 3) * B + B / 2 + (row ? (cols - n) * B / 2 : 0)), row * B]); }); ws.forEach((m, i) => mv.push([m, d * (x0 + bw + 0.16 + (i % wc) * 0.62 + 0.31), Math.floor(i / wc) * WH])); }
			const from = mv.map(([m]) => m.position.clone()), f = (t) => mv.forEach(([m, px, py], i) => { m.position.set(from[i].x + (px - from[i].x) * t, from[i].y + (py - from[i].y) * t, from[i].z * (1 - t)); }); if (!sec) { f(1); return Promise.resolve(); } return S.anim(sec, f); };
		M.pose = (th) => { M.th = th; beam.rotation.z = link.rotation.z = -th; M.side.L.g.position.set(-ARM * Math.cos(th), PY + ARM * Math.sin(th), 0); M.side.R.g.position.set(ARM * Math.cos(th), PY - ARM * Math.sin(th), 0); };
		M.target = () => Math.max(-0.17, Math.min(0.17, (M.kg('R') - M.kg('L')) * 0.05));
		M.settle = (sec = 1.3) => { const my = ++M.token, a = M.th, b = M.target(); if (Math.abs(a - b) < 1e-6) { M.pose(b); return S.wait(0.2); } return S.anim(sec, (t) => { if (my === M.token) M.pose(b + (a - b) * Math.cos(t * Math.PI * 3.5) * (1 - t) ** 1.6); if (t >= 1 && my === M.token) M.pose(b); }, {easing: (t) => t}); };
		M.text = () => { if (!M.lab) return; M.lab[0].set(K.ltr(expr(M.n('L', 'b'), M.n('L', 'w')))); M.lab[2].set(K.ltr(expr(M.n('R', 'b'), M.n('R', 'w')))); const ok = M.level(); M.lab[1].set(K.ltr(ok ? '=' : '≠')); M.lab[1].el.className = `lbl big ${ok ? 'y' : 'bad'}`; };
		if (eq) { M.lab = [-ARM, 0, ARM].map((px) => K.label('', [px, EQY, 0], 'big')); M.text(); }
		// Takes n things of one kind off a pan: they slide out to the side and fade.
		M.take = async (s, kind, n = 1, sec = 0.7, pickd = null) => { const A = M.side[s].items, out = pickd ?? A.filter((m) => m.kind === kind).slice(-n); M.side[s].items = A.filter((m) => !out.includes(m)); const from = out.map((m) => m.position.clone()), d = s === 'L' ? -1 : 1; out.forEach((m) => m.traverse((c) => { if (c.isMesh) { c.material = twin(c.material); c.material.transparent = true; c.castShadow = false; } })); M.text(); S.sfx('tok'); const go = S.anim(sec, (t) => out.forEach((m, i) => { m.position.set(from[i].x + d * 2.4 * t, from[i].y + 1.1 * Math.sin(t * Math.PI * 0.6), from[i].z + 1.2 * t); m.traverse((c) => { if (c.isMesh) c.material.opacity = 1 - t; }); })).then(() => out.forEach((m) => m.removeFromParent())); await Promise.all([go, M.lay(0.5), M.settle(1.4)]); return out; };
		// Marks what is about to leave.
		M.glow = (list, on = true) => list.forEach((m) => m.traverse((c) => { if (c.isMesh && c.material.emissive) { if (!c.own) { c.material = twin(c.material); c.own = true; } c.material.emissive.set(on ? (m.kind === 'b' ? 0x4aa3ff : 0xffb300) : 0); c.material.emissiveIntensity = on ? 0.5 : 0; } }));
		M.last = (s, k, n) => M.side[s].items.filter((m) => m.kind === k).slice(-n);
		W.twin = twin; M.lay(); M.pose(M.target()); return M;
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
	open.forEach((g) => { g.tag.visible = false; g.inside = [0, 1, 2, 3].map((i) => { const w = W.weightMesh(); w.scale.setScalar(0.85); w.position.set(i % 2 ? 0.25 : -0.25, 0.04 + (i > 1 ? 0.4 : 0), 0); g.add(w); return w; }); const skin = g.children.slice(0, 2); skin.forEach((m) => { m.material = W.twin(m.material); m.castShadow = false; K.alpha(m, 0.99); }); S.anim(1, (t) => skin.forEach((m) => { m.material.opacity = 1 - 0.78 * t; m.material.depthWrite = false; })); }); S.sfx('tok'); await S.wait(3.2);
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
