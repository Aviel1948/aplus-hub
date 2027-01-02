// Shared 3D building blocks for center lessons: a wood table, thick bars and frames (1px lines vanish on
// tablets), rounded cubes, a chocolate texture with 1 cm grooves, price tags, flat grids, and a "kept"
// list so every segment can clear what it made (teach segments must be idempotent).
import {RoundedBoxGeometry} from '../vendor/RoundedBoxGeometry.js';

export function makeKit(S) {
	const {THREE, scene} = S;
	const K = {kept: []};
	K.add = (o, parent = scene) => { parent.add(o); K.kept.push(o); return o; };
	K.clear = () => {
		K.kept.forEach((o) => { o.parent?.remove(o); o.traverse?.((m) => { if (!m.geometry?.userData.keep) m.geometry?.dispose?.(); }); });
		K.kept = []; S.clearLabels();
	};

	K.table = ({w = 34, d = 22, color = '#6b4b30'} = {}) => {
		const t = new THREE.Mesh(new THREE.BoxGeometry(w, 0.5, d), new THREE.MeshStandardMaterial({map: S.woodTexture(color, 3), roughness: 0.75}));
		t.position.y = -0.25; t.receiveShadow = true; scene.add(t);
		return t;
	};

	K.bar = (a, b, color = 0xFFC928, r = 0.04) => {
		const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
		const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, A.distanceTo(B), 10), new THREE.MeshBasicMaterial({color}));
		m.position.copy(A).add(B).multiplyScalar(0.5);
		m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
		return m;
	};
	// Arrow = bar + cone head, from a to b.
	K.arrow = (a, b, color = 0xFFC928, r = 0.06) => {
		const g = new THREE.Group();
		const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), dir = B.clone().sub(A).normalize(), head = r * 5;
		const end = B.clone().addScaledVector(dir, -head);
		g.add(K.bar(a, end.toArray(), color, r));
		const c = new THREE.Mesh(new THREE.ConeGeometry(r * 2.6, head, 16), new THREE.MeshBasicMaterial({color}));
		c.position.copy(end).addScaledVector(dir, head / 2); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
		g.add(c);
		return g;
	};
	// A box frame of 12 bars. Corner = min corner [x, y, z]; size [sx, sy, sz].
	K.frame = (corner, size, color = 0xFFFFFF, r = 0.035) => {
		const g = new THREE.Group();
		const E = [[[0, 0, 0], [1, 0, 0]], [[0, 1, 0], [1, 1, 0]], [[0, 0, 1], [1, 0, 1]], [[0, 1, 1], [1, 1, 1]],
			[[0, 0, 0], [0, 1, 0]], [[1, 0, 0], [1, 1, 0]], [[0, 0, 1], [0, 1, 1]], [[1, 0, 1], [1, 1, 1]],
			[[0, 0, 0], [0, 0, 1]], [[1, 0, 0], [1, 0, 1]], [[0, 1, 0], [0, 1, 1]], [[1, 1, 0], [1, 1, 1]]];
		E.forEach(([p, q]) => g.add(K.bar(p, q, color, r)));
		g.userData.r = r;
		// The frame is built for a unit cube and scaled; bars keep their thickness via counter-scaling.
		g.setSize = (s) => {
			g.scale.set(...s);
			g.children.forEach((b) => {
				const d = new THREE.Vector3(0, 1, 0).applyQuaternion(b.quaternion);
				const ax = Math.abs(d.x) > 0.5 ? 0 : Math.abs(d.y) > 0.5 ? 1 : 2;
				const inv = s.map((v) => 1 / v); inv[ax] = 1;
				b.scale.set(1, 1, 1);
				// bars point along local y; scale radius by the inverse of the two other axes (approx: min)
				const k = Math.min(...inv.filter((_, i) => i !== ax));
				b.scale.set(k, 1, k);
			});
		};
		g.position.set(...corner); g.setSize(size);
		return g;
	};

	const geos = new Map();
	K.roundGeo = (sx, sy = sx, sz = sx, r = 0.06) => {
		const key = [sx, sy, sz, r].join(',');
		if (!geos.has(key)) geos.set(key, new RoundedBoxGeometry(sx, sy, sz, 3, r));
		return geos.get(key);
	};

	// Chocolate with grooves every 1 cm: an n-cm cube gets n×n squares on each face.
	const chocoTex = new Map();
	K.chocoMat = (n, base = '#8B5A33') => {
		const key = n + base;
		if (!chocoTex.has(key)) {
			const c = document.createElement('canvas'); c.width = c.height = 256;
			const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 256, 256);
			const step = 256 / n;
			for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
				const x = i * step, y = j * step;
				const gr = g.createLinearGradient(x, y, x + step, y + step);
				gr.addColorStop(0, 'rgba(255,225,190,.18)'); gr.addColorStop(1, 'rgba(0,0,0,.18)');
				g.fillStyle = gr; g.fillRect(x + 3, y + 3, step - 6, step - 6);
			}
			g.strokeStyle = 'rgba(40,20,6,.75)'; g.lineWidth = Math.max(3, 10 / n);
			for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * step, 0); g.lineTo(i * step, 256); g.stroke(); g.beginPath(); g.moveTo(0, i * step); g.lineTo(256, i * step); g.stroke(); }
			const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
			chocoTex.set(key, t);
		}
		return new THREE.MeshStandardMaterial({map: chocoTex.get(key), roughness: 0.45, metalness: 0.05, transparent: true});
	};
	// A chocolate cube of side n cm, its min corner at `corner`.
	K.choco = (n, corner, base) => {
		const m = new THREE.Mesh(K.roundGeo(n * 0.98, n * 0.98, n * 0.98, Math.min(0.12, n * 0.05)), K.chocoMat(n, base));
		m.position.set(corner[0] + n / 2, corner[1] + n / 2, corner[2] + n / 2);
		m.castShadow = true; m.receiveShadow = true;
		return m;
	};
	// A plain unit cube (cream by default) of side s, min corner at corner.
	K.cube = (s, corner, color = 0xF2E6C8, opacity = 1) => {
		const m = new THREE.Mesh(K.roundGeo(s * 0.94, s * 0.94, s * 0.94, s * 0.07), new THREE.MeshStandardMaterial({color, roughness: 0.75, transparent: true, opacity, depthWrite: opacity > 0.9}));
		m.position.set(corner[0] + s / 2, corner[1] + s / 2, corner[2] + s / 2);
		m.castShadow = opacity > 0.9;
		return m;
	};
	// A flat grid of cols × rows squares (side s) lying on the table, min corner at [x, z].
	K.flatGrid = (cols, rows, s, [x, z], {fill = 0xA6E39A, line = 0xFFFFFF, opacity = 0.9, y = 0.02} = {}) => {
		const g = new THREE.Group();
		const p = new THREE.Mesh(new THREE.PlaneGeometry(cols * s, rows * s), new THREE.MeshBasicMaterial({color: fill, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide}));
		p.rotation.x = -Math.PI / 2; p.position.set(cols * s / 2, 0, rows * s / 2); g.add(p);
		for (let i = 0; i <= cols; i++) g.add(K.bar([i * s, 0.01, 0], [i * s, 0.01, rows * s], line, 0.03));
		for (let j = 0; j <= rows; j++) g.add(K.bar([0, 0.01, j * s], [cols * s, 0.01, j * s], line, 0.03));
		g.position.set(x, y, z);
		return g;
	};
	// A standing price tag (white card on a pin).
	K.tag = (text, pos, {w = 1.8, h = 1} = {}) => {
		const g = new THREE.Group();
		const tex = S.textTexture([[text, 120, 128]], {w: 512, h: 256, bg: '#FFFFFF', fg: '#141a3a'});
		const card = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({map: tex, roughness: 0.9}));
		card.position.y = h / 2 + 0.6; g.add(card);
		g.add(K.bar([0, 0, 0], [0, 0.65, 0], 0x9AA3B8, 0.03));
		g.position.set(...pos);
		return g;
	};
	K.fade = (objs, to, sec = 0.6) => {
		const mats = objs.flatMap((o) => { const a = []; o.traverse((m) => { if (m.material) { m.material.transparent = true; a.push(m.material); } }); return a; });
		const from = mats.map((m) => m.opacity);
		return S.anim(sec, (t) => mats.forEach((m, i) => { m.opacity = from[i] + (to - from[i]) * t; m.depthWrite = m.opacity > 0.9; }));
	};
	return K;
}
