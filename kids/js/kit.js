// Building blocks for the open math lessons (js/hub.js), on top of kit3d.js.
// Rules: real sizes in real units; anything measured is shown with K.front (almost no perspective);
// K.start() at the top of every step; K.fit() instead of hand-placed cameras, so nothing hides under the card.
import {makeKit as base} from './kit3d.js';
import {surface, dress, puff, TEX} from './real.js';
import * as MODEL from './models.js';
import * as WATER from './water.js';
export const C = {ink: 0x17223f, white: 0xffffff, yellow: 0xFFC928, orange: 0xef7d22, blue: 0x2f7fe0, green: 0x2f9e6b, pink: 0xdb5585, violet: 0x8a63d2, sand: 0xead9b5, wood: 0xc99a62, grass: 0x8cc874, road: 0x6b7385, card: 0xc79a63, water: 0x4db3dc, grey: 0xaab4c6, red: 0xd2453b};
export function makeKit(S) {
	const {THREE, scene, camera} = S, K = base(S), V = (a) => new THREE.Vector3(...a);
	const clear0 = K.clear; let fitted = null;
	const real = () => !!S.sky; K.real = real; K.model = MODEL; K.water = WATER;
	K.start = () => { clear0(); camera.fov = 40; fitted = null; camera.updateProjectionMatrix(); S.insetOff(); };
	// A real material by name: K.mat(color, {kind: 'wood'}); see KINDS in js/real.js. Without a name: painted wood or metal.
	K.mat = (color, {kind = 'paint', ...o} = {}) => real() && !o.map && !o.emissive ? surface(kind, color, o) : new THREE.MeshStandardMaterial({color, roughness: 0.78, ...o});
	K.glass = (color = C.blue, opacity = 0.28) => new THREE.MeshStandardMaterial({color, transparent: true, opacity, roughness: 0.3, side: THREE.DoubleSide, depthWrite: false});
	K.mesh = (geo, mat, pos = [0, 0, 0], {parent = null, shadow = true} = {}) => { const m = new THREE.Mesh(geo, typeof mat === 'number' ? K.mat(mat) : mat); m.position.set(...pos); m.castShadow = shadow; m.receiveShadow = true; if (real()) dress(m); return parent ? (parent.add(m), m) : K.add(m); };
	// Centre-based box; corner-based: K.slab(corner, size).
	K.box = (size, mat, pos, o) => K.mesh(new THREE.BoxGeometry(...size), mat, pos, o);
	K.slab = (c, s, mat, o) => K.box(s, mat, [c[0] + s[0] / 2, c[1] + s[1] / 2, c[2] + s[2] / 2], o);
	K.cyl = (r, hh, mat, pos, o = {}) => K.mesh(new THREE.CylinderGeometry(o.r2 ?? r, r, hh, 48), mat, pos, o);
	K.ball = (r, mat, pos, o) => K.mesh(new THREE.SphereGeometry(r, 32, 22), mat, pos, o);
	K.group = (pos = [0, 0, 0]) => { const g = new THREE.Group(); g.position.set(...pos); return K.add(g); };
	K.ground = (color = C.grass, size = 120, y = 0, {back = null} = {}) => { if (real() && back != null) { const d = size / 2 + back, g = new THREE.PlaneGeometry(size, d, 120, 60), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const v = P.getY(i) + d / 2, e = Math.max(0, (v - d + 7) / 7); P.setZ(i, -1.6 * e * e + e * (MODEL.fbm(P.getX(i) * 0.2, v * 0.2, 3) - 0.5) * 2.2); } g.computeVertexNormals(); const m = K.mesh(g, K.mat(color, {kind: 'grass'}), [0, y - 0.01, size / 2 - d / 2], {shadow: false}); m.rotation.x = -Math.PI / 2; return m; } const m = K.mesh(new THREE.PlaneGeometry(size, size), K.mat(color, real() ? {kind: 'grass'} : {roughness: 1}), [0, y - 0.01, 0], {shadow: false}); m.rotation.x = -Math.PI / 2; return m; };
	// A flat polygon from [x, y] points, standing (xy plane) or lying (up: true → x, −z).
	K.poly = (pts, mat, {up = false, z = 0, depth = 0} = {}) => { const sh = new THREE.Shape(pts.map((p) => new THREE.Vector2(...p))), g = depth ? new THREE.ExtrudeGeometry(sh, {depth, bevelEnabled: false}) : new THREE.ShapeGeometry(sh), m = K.mesh(g, mat); if (up) m.rotation.x = -Math.PI / 2; if (up) m.position.y = z; else m.position.z = z; return m; };
	// Dimension line: a bar with end ticks and a label. `off` moves the label.
	K.dim = (a, b, text, {color = C.ink, off = [0, 0, 0], cls = '', r = 0.03, tick = 0.16, side = [0, 1, 0]} = {}) => { const g = new THREE.Group(), A = V(a), B = V(b), s = V(side).normalize().multiplyScalar(tick); g.add(K.bar(a, b, color, r)); for (const p of [A, B]) g.add(K.bar(p.clone().sub(s).toArray(), p.clone().add(s).toArray(), color, r)); K.add(g); const M = A.add(B).multiplyScalar(0.5).add(V(off)); g.label = S.label(text, M.toArray(), {cls}); return g; };
	K.line = (pts, color = C.ink, r = 0.04) => { const g = new THREE.Group(); for (let i = 1; i < pts.length; i++) g.add(K.bar(pts[i - 1], pts[i], color, r)); return K.add(g); };
	K.dash = (a, b, color = C.ink, r = 0.03, n = 12) => { const g = new THREE.Group(), A = V(a), B = V(b); for (let i = 0; i < n; i++) g.add(K.bar(A.clone().lerp(B, (i + 0.15) / n).toArray(), A.clone().lerp(B, (i + 0.7) / n).toArray(), color, r)); return K.add(g); };
	// Right-angle mark at p between unit directions u and v.
	K.right = (p, u, v, s = 0.3, color = C.ink, r = 0.025) => { const P = V(p), U = V(u).normalize().multiplyScalar(s), W = V(v).normalize().multiplyScalar(s); return K.line([P.clone().add(U).toArray(), P.clone().add(U).add(W).toArray(), P.clone().add(W).toArray()], color, r); };
	// Angle arc in the xy plane, degrees.
	K.arc = (p, r, a0, a1, color = C.orange, t = 0.04) => { const n = Math.max(6, Math.round(Math.abs(a1 - a0) / 5)), pts = Array.from({length: n + 1}, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [p[0] + r * Math.cos(a), p[1] + r * Math.sin(a), p[2] ?? 0]; }); return K.line(pts, color, t); };
	// Stacked fraction for 3D labels.
	K.fr = (a, b) => `<span class="fr"><b>${a}</b><b>${b}</b></span>`; K.ltr = (t) => `<bdi dir="ltr" class="m">${t}</bdi>`;
	K.label = (t, p, cls = '') => S.label(t, p, {cls});
	// See-through on a material that was opaque (three.js needs a rebuild for that). o: 0–1.
	K.alpha = (obj, o) => obj.traverse((m) => [m.material].flat().forEach((x) => { if (!x) return; if (!x.transparent) { x.transparent = true; x.needsUpdate = true; } x.opacity = o; x.depthWrite = o > 0.95; }));
	K.drop = (o) => { o.parent?.remove(o); K.kept = K.kept.filter((x) => x !== o); o.label?.remove(); };
	K.puff = (pos, size, seed = 1) => { const o = K.add(puff(size, S.sky, seed)); o.position.set(...pos); return o; };
	// Scenery, kept plain: it gives scale and never covers the math.
	K.tree = (x, z, s = 1, c = 0x5fa85a) => { if (real()) { const t = MODEL.tree(s, 0x6f9a3e, Math.abs(Math.round(x * 3 + z * 5))); t.position.set(x, 0, z); t.rotation.y = x * 2.1 + z; return K.add(t); } const g = K.group([x, 0, z]); K.cyl(0.1 * s, 0.9 * s, 0x8a6242, [0, 0.45 * s, 0], {parent: g}); for (const [y, r] of [[1.25, 0.62], [1.85, 0.45]]) K.ball(r * s, K.mat(c, {flatShading: true}), [0, y * s, 0], {parent: g}); return g; };
	K.person = (x, z, hh = 1.6, shirt = C.orange, skin = 0xd9a07a) => { if (real()) { const n = Math.abs(Math.round(x * 7 + z * 3)), p = MODEL.person(hh, {shirt, skin: [0xc98f68, 0xa9714c, 0xdba880][n % 3], hair: [0x2e2018, 0x4a2f20, 0x15110f][(n >> 1) % 3], pants: [0x2b3a5e, 0x3c4048, 0x5a4a38][(n >> 2) % 3], long: n % 2 === 0}); p.position.set(x, 0, z); return K.add(p); } const g = K.group([x, 0, z]), u = hh / 8; for (const d of [-1, 1]) { K.cyl(u * 0.42, u * 3.7, 0x2b3a5e, [d * u * 0.55, u * 1.85, 0], {parent: g}); const a = K.cyl(u * 0.3, u * 2.9, shirt, [d * u * 1.35, u * 5, 0], {parent: g}); a.rotation.z = d * 0.16; } K.mesh(K.roundGeo(u * 2.2, u * 3.1, u * 1.3, u * 0.5), shirt, [0, u * 5, 0], {parent: g}); K.ball(u * 0.85, skin, [0, u * 7.25, 0], {parent: g}); K.ball(u * 0.9, 0x3a2a20, [0, u * 7.45, -u * 0.18], {parent: g}); return g; };
	K.sky = (top, bottom) => S.gradient(top, bottom);
	K.sign = (text, pos, {w = 2, hh = 1, size = 110, bg = '#ffffff', fg = '#17223f', rotY = 0} = {}) => { const m = K.mesh(new THREE.PlaneGeometry(w, hh), new THREE.MeshStandardMaterial({map: S.textTexture([[text, size, 128]], {w: Math.round(256 * w / hh), h: 256, bg, fg}), roughness: 0.9, side: THREE.DoubleSide}), pos); m.rotation.y = rotY; return m; };

	// ---- Camera. box = [[x0,y0,z0],[x1,y1,z1]] is kept inside the free part of the screen, now and when the card opens.
	const corners = ([a, b]) => { const r = []; for (const x of [a[0], b[0]]) for (const y of [a[1], b[1]]) for (const z of [a[2], b[2]]) r.push(new THREE.Vector3(x, y, z)); return r; };
	const place = (F) => {
		const P = corners(F.box), at = V(F.box[0]).add(V(F.box[1])).multiplyScalar(0.5), d = V(F.dir).normalize(), cam = new THREE.PerspectiveCamera(camera.fov, camera.aspect, 0.05, 4000), v = new THREE.Vector3(), f = S.free ?? {w: 1, h: 0.8};
		let lo = 0.1, hi = 3000; for (let i = 0; i < 44; i++) { const m = (lo + hi) / 2; cam.position.copy(at).addScaledVector(d, m); cam.lookAt(at); cam.updateMatrixWorld(); cam.updateProjectionMatrix(); const ok = P.every((p) => { v.copy(p).applyMatrix4(cam.matrixWorldInverse); if (v.z > -0.1) return false; v.copy(p).project(cam); return Math.abs(v.x) <= f.w * F.pad && Math.abs(v.y) <= f.h * F.pad; }); if (ok) hi = m; else lo = m; }
		return [at.clone().addScaledVector(d, hi).toArray(), at.toArray()];
	};
	K.fit = (box, {dir = [0.55, 0.5, 1], pad = 0.9, sec = 0} = {}) => { if (real()) { const u = Math.max(box[1][0] - box[0][0], box[1][1] - box[0][1], box[1][2] - box[0][2]), c = box[0].map((v, i) => (v + box[1][i]) / 2); TEX.uS.value = 10 / u; S.post.unit = u; S.sky.placeSun(c, u * 1.25); } fitted = {box, dir, pad}; camera.far = 4000; camera.updateProjectionMatrix(); const [p, a] = place(fitted); if (sec) return S.look(p, a, sec); S.setView(p, a); return Promise.resolve(); };
	// Straight from the front (or `dir`) with almost no perspective: for lengths, angles, graphs.
	K.front = (box, {dir = [0, 0, 1], pad = 0.9, sec = 0} = {}) => { camera.fov = 6; camera.updateProjectionMatrix(); return K.fit(box, {dir, pad, sec}); };
	K.top = (box, o = {}) => K.front(box, {dir: [0, 1, 0.0001], ...o});
	K.free = () => { fitted = null; };
	S.onLayout = () => { if (fitted && !S.orbitOn()) { const [p, a] = place(fitted); S.look(p, a, 0.5); } };
	// World size of a mesh, for the geometry checks (scene.probe).
	K.size = (o) => { o.updateWorldMatrix(true, true); const b = new THREE.Box3().setFromObject(o), s = b.getSize(new THREE.Vector3()); return [s.x, s.y, s.z]; };
	return K;
}
