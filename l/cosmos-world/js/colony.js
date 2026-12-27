// "The base on the ice planet": three experiment stations in the hangar and the holo-model of the
// class colony. The beats only set numbers in the scene state (BASE below) and the picture follows:
//   plates  the lab table with a metal plate and a foam plate · feel: the hands touch them (labels)
//   therm   a thermometer on each plate (the same room temperature) · melt: 'go' puts ice on both
//   wool    the second table: two ice cubes, one wrapped in a wool blanket · wmelt: 'go' · reveal: the wool lifts
//   tank    the water tank · drop: '' | 'bolt' | 'log' | 'half' | 'raft' (what has been dropped in)
//   colony  the holo-table model of the colony (it grows with the class's crystals: setCrystals)
//   land    the ship lands on the model · night 0..1 · snow: snow on the model · storm: 'go' · wall: foam walls
// Melting: ice on metal melts about six times faster than on foam (heat flows in through the metal);
// in the wool, much slower than bare. Floating: a body of density ρ floats with the fraction ρ under
// water (wood ρ ≈ 0.5: a log floats half under), iron (7.9) sinks.
import * as THREE from 'three';

export const BASE = {plates: 0, feel: 0, therm: 0, melt: '', wool: 0, wmelt: '', reveal: 0, tank: 0, drop: '', colony: 0, land: 0, night: 0, snow: 0, storm: '', wall: 0};
export const nextState = (prev, set = {}) => ({...prev, ...set});
export function blendState(a, b, k) {
	const s = {};
	for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
		const x = a[key], y = b[key];
		s[key] = typeof x === 'number' && typeof y === 'number' ? x + (y - x) * k : (k < 0.5 ? x : y) ?? y ?? x;
	}
	return s;
}

export const SPOTS = {plates: new THREE.Vector3(-5, 0, -3), wool: new THREE.Vector3(0, 0, -3), tank: new THREE.Vector3(5.5, 0, -3), colony: new THREE.Vector3(8.5, 0, 6)};
const TOP = 0.92; // table height

function canvasTex(w, h, draw) {
	const c = document.createElement('canvas'); c.width = w; c.height = h;
	draw(c.getContext('2d'), w, h);
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return {t, c};
}
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({color, roughness: 0.6, ...o});

function table(w = 3.2, d = 1.6) {
	const g = new THREE.Group();
	const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), mat(0x2b3442, {roughness: 0.5, metalness: 0.3})); top.position.y = TOP - 0.04; top.castShadow = top.receiveShadow = true; g.add(top);
	const edge = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, 0.02, d + 0.02), new THREE.MeshBasicMaterial({color: 0x5ad1ff, toneMapped: false})); edge.position.y = TOP - 0.085; g.add(edge);
	for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.08, TOP - 0.08, 0.08), mat(0x1b2028, {metalness: 0.6})); l.position.set(x * (w / 2 - 0.12), (TOP - 0.08) / 2, z * (d / 2 - 0.12)); g.add(l); }
	return g;
}
function iceCube(size = 0.34) {
	const m = new THREE.MeshPhysicalMaterial({color: 0xd8f3ff, roughness: 0.08, metalness: 0, transmission: 0.55, thickness: 0.3, transparent: true, opacity: 0.88, emissive: 0x6fc8ff, emissiveIntensity: 0.12});
	const c = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), m); c.castShadow = true; c.userData.size = size; return c;
}
function puddle() {
	const p = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshStandardMaterial({color: 0x7cc7ff, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.55}));
	p.rotation.x = -Math.PI / 2; p.scale.setScalar(0.001); return p;
}
function thermometer() {
	const g = new THREE.Group();
	const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.5, 12), new THREE.MeshStandardMaterial({color: 0xffffff, transparent: true, opacity: 0.35, roughness: 0.1}));
	glass.position.y = 0.25; g.add(glass);
	const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10), new THREE.MeshBasicMaterial({color: 0xff3b3b, toneMapped: false})); g.add(bulb);
	const red = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.3, 8), new THREE.MeshBasicMaterial({color: 0xff3b3b, toneMapped: false})); red.position.y = 0.15; g.add(red);
	return g;
}
function bolt() {
	const g = new THREE.Group(), steel = mat(0x8a929e, {metalness: 0.9, roughness: 0.3});
	const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.28, 12), steel); g.add(shaft);
	const head = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 6), steel); head.position.y = 0.16; g.add(head);
	g.rotation.z = Math.PI / 2; return g;
}
const WOOD = canvasTex(256, 64, (c, w, h) => { c.fillStyle = '#9a6a3a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { c.strokeStyle = `rgba(60,35,15,${0.15 + Math.random() * 0.25})`; c.lineWidth = 1 + Math.random() * 2; c.beginPath(); const y = Math.random() * h; c.moveTo(0, y); c.bezierCurveTo(w * 0.3, y + 6, w * 0.6, y - 6, w, y + 3); c.stroke(); } });
function log(len = 1.5, r = 0.2) {
	const g = new THREE.Group();
	const bark = new THREE.MeshStandardMaterial({map: WOOD.t, roughness: 0.85});
	const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 20), bark); body.rotation.z = Math.PI / 2; body.castShadow = true; g.add(body);
	const ring = new THREE.MeshStandardMaterial({color: 0xd9b27c, roughness: 0.8});
	for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.CircleGeometry(r * 0.98, 20), ring); e.position.x = sx * (len / 2 + 0.002); e.rotation.y = sx * Math.PI / 2; g.add(e); }
	g.userData.r = r; return g;
}
// A body dropped in at time 0: falls to the surface, then sinks to the bottom or settles where it floats.
function dropY(tau, {y0, surf, rest, sink, bottom}) {
	const g = 9.8, tf = Math.sqrt(Math.max(0, 2 * (y0 - surf) / g));
	if (tau < tf) return y0 - 0.5 * g * tau * tau;
	const u = tau - tf;
	if (sink) return Math.max(bottom, surf - u * 0.55);
	return rest + (surf - rest - 0.12) * Math.exp(-2.2 * u) * Math.cos(6 * u);
}
function label(text, w = 512, h = 128, color = '#ffffff', bg = 'rgba(11,17,30,.85)') {
	const {t, c} = canvasTex(w, h, () => {});
	const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: t, transparent: true, depthWrite: false}));
	sp.scale.set(w / 256, h / 256, 1);
	sp.setText = (txt, col = color) => {
		const g = c.getContext('2d'); g.clearRect(0, 0, w, h);
		g.fillStyle = bg; g.strokeStyle = col; g.lineWidth = 6; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 28); g.fill(); g.stroke();
		g.font = `800 ${Math.round(h * 0.46)}px Heebo, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl';
		g.fillStyle = col; g.fillText(txt, w / 2, h / 2 + 4); t.needsUpdate = true;
	};
	sp.setText(text); return sp;
}

export class ColonyWorld {
	constructor(scene) {
		const g = this.group = new THREE.Group(); scene.add(g);
		this.t = {melt: 0, wmelt: 0, drop: 0, land: 0, storm: 0}; this.last = {melt: '', wmelt: '', drop: '', storm: '', land: 0};
		this.crystals = 0; this.shownCrystals = -1;

		// ── Station 1: the plates ──
		const P = this.P = new THREE.Group(); P.position.copy(SPOTS.plates); g.add(P); P.add(table());
		this.metal = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.06, 0.9), mat(0xb8c2cf, {metalness: 1, roughness: 0.22})); this.metal.position.set(0.7, TOP + 0.03, 0); this.metal.receiveShadow = true; P.add(this.metal);
		this.foam = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 0.9), mat(0xf4f8ff, {roughness: 0.95})); this.foam.position.set(-0.7, TOP + 0.06, 0); this.foam.receiveShadow = true; P.add(this.foam);
		// foam texture dots
		const dots = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#f2f6fc'; c.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { c.fillStyle = `rgba(160,180,210,${Math.random() * 0.35})`; c.beginPath(); c.arc(Math.random() * w, Math.random() * h, 2 + Math.random() * 4, 0, 7); c.fill(); } }).t;
		this.foam.material.map = dots; this.foam.material.needsUpdate = true;
		this.ice1 = iceCube(); this.ice2 = iceCube(); P.add(this.ice1, this.ice2);
		this.pud1 = puddle(); this.pud2 = puddle(); this.pud1.position.set(0.7, TOP + 0.062, 0); this.pud2.position.set(-0.7, TOP + 0.122, 0); P.add(this.pud1, this.pud2);
		this.th1 = thermometer(); this.th2 = thermometer(); this.th1.position.set(1.12, TOP + 0.06, 0.3); this.th2.position.set(-0.28, TOP + 0.12, 0.3); P.add(this.th1, this.th2);

		// ── Station 2: the wool ──
		const W = this.W = new THREE.Group(); W.position.copy(SPOTS.wool); g.add(W); W.add(table(2.6, 1.4));
		this.bare = iceCube(0.4); this.wrapped = iceCube(0.4); W.add(this.bare, this.wrapped);
		this.bare.position.set(0.6, TOP + 0.2, 0); this.wrapped.position.set(-0.6, TOP + 0.2, 0);
		this.pud3 = puddle(); this.pud3.position.set(0.6, TOP + 0.002, 0); W.add(this.pud3);
		const knit = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#c2410c'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 16) { c.strokeStyle = (y / 16) % 2 ? '#fb923c' : '#9a3412'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 8, y + 12); c.lineTo(x + 16, y); c.stroke(); } }).t;
		knit.wrapS = knit.wrapT = THREE.RepeatWrapping; knit.repeat.set(2, 2);
		this.blanket = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({map: knit, roughness: 1, transparent: true}));
		this.blanket.scale.set(1.15, 1.25, 1.15); this.blanket.position.set(-0.6, TOP, 0); this.blanket.castShadow = true; W.add(this.blanket);

		// ── Station 3: the water tank ──
		const T = this.T = new THREE.Group(); T.position.copy(SPOTS.tank); g.add(T);
		const stand = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.4, 1.5), mat(0x1f2530, {metalness: 0.4})); stand.position.y = 0.2; T.add(stand);
		this.tankBase = 0.42; this.surf = this.tankBase + 1.0;
		const glass = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.5, 1.3), new THREE.MeshPhysicalMaterial({color: 0xcfe8ff, roughness: 0.05, transmission: 0.9, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false}));
		glass.position.y = this.tankBase + 0.75; T.add(glass);
		const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2.6, 1.5, 1.3)), new THREE.LineBasicMaterial({color: 0x9fdcff})); edges.position.copy(glass.position); T.add(edges);
		const water = new THREE.Mesh(new THREE.BoxGeometry(2.56, 1.0, 1.26), new THREE.MeshStandardMaterial({color: 0x1e7fd6, transparent: true, opacity: 0.42, roughness: 0.1, depthWrite: false}));
		water.position.y = this.tankBase + 0.5; T.add(water);
		this.waterTop = new THREE.Mesh(new THREE.PlaneGeometry(2.56, 1.26, 24, 12), new THREE.MeshStandardMaterial({color: 0x6cc4ff, transparent: true, opacity: 0.5, roughness: 0.05, metalness: 0.3, side: THREE.DoubleSide, depthWrite: false}));
		this.waterTop.rotation.x = -Math.PI / 2; this.waterTop.position.y = this.surf; T.add(this.waterTop);
		this.bolt = bolt(); this.bolt.position.set(-0.7, 3, 0); T.add(this.bolt);
		this.log = log(1.5, 0.2); this.log.position.set(0.35, 3, -0.2); T.add(this.log);
		this.half = log(0.75, 0.2); this.half.position.set(0.55, 3, 0.35); T.add(this.half);
		this.raft = new THREE.Group(); for (let i = -2; i <= 2; i++) { const l = log(1.3, 0.11); l.position.z = i * 0.22; this.raft.add(l); }
		const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.7, 8), mat(0x6b4423)); mast.position.y = 0.4; this.raft.add(mast);
		const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.22), new THREE.MeshBasicMaterial({color: 0xffc23d, side: THREE.DoubleSide, toneMapped: false})); flag.position.set(0.18, 0.64, 0); this.raft.add(flag);
		this.raft.position.set(0, 3, 0); T.add(this.raft);

		// ── The colony model on the holo table ──
		const Cn = this.C = new THREE.Group(); Cn.position.copy(SPOTS.colony); g.add(Cn);
		const base = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.7, 48), mat(0x1a2130, {metalness: 0.5, roughness: 0.4})); base.position.y = 0.35; Cn.add(base);
		const ringM = new THREE.MeshBasicMaterial({color: 0x5ad1ff, toneMapped: false});
		const ring = new THREE.Mesh(new THREE.TorusGeometry(2.62, 0.03, 8, 80), ringM); ring.rotation.x = Math.PI / 2; ring.position.y = 0.71; Cn.add(ring);
		const snowTex = canvasTex(512, 512, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2); gr.addColorStop(0, '#f8fbff'); gr.addColorStop(1, '#bcd3ee'); c.fillStyle = gr; c.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(120,150,190,${Math.random() * 0.25})`; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }).t;
		this.ground = new THREE.Mesh(new THREE.CircleGeometry(2.5, 48), new THREE.MeshStandardMaterial({map: snowTex, roughness: 0.9})); this.ground.rotation.x = -Math.PI / 2; this.ground.position.y = 0.72; this.ground.receiveShadow = true; Cn.add(this.ground);
		// a frozen river across the model, and two ice hills
		const river = new THREE.Mesh(new THREE.PlaneGeometry(5, 0.5), new THREE.MeshStandardMaterial({color: 0x3aa0ff, roughness: 0.1, metalness: 0.3, emissive: 0x0b3a6a, emissiveIntensity: 0.4})); river.rotation.x = -Math.PI / 2; river.rotation.z = 0.35; river.position.set(0, 0.725, -1.1); Cn.add(river);
		this.riverClip = river;
		for (const [x, z, r] of [[-1.7, -1.6, 0.55], [1.9, -1.5, 0.45]]) { const h = new THREE.Mesh(new THREE.ConeGeometry(r, r * 1.4, 7), mat(0xdbe9fb, {roughness: 0.7})); h.position.set(x, 0.72 + r * 0.7, z); Cn.add(h); }
		// the ship (always there)
		const ship = this.ship = new THREE.Group(), hull = mat(0xe8edf5, {metalness: 0.5, roughness: 0.35});
		const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.9, 20), hull); body.position.y = 0.45; ship.add(body);
		const nose = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.42, 20), mat(0xe11d48, {metalness: 0.4})); nose.position.y = 1.11; ship.add(nose);
		for (let i = 0; i < 3; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.3, 0.26), mat(0xe11d48)); const a = (i / 3) * Math.PI * 2; f.position.set(Math.cos(a) * 0.3, 0.15, Math.sin(a) * 0.3); f.rotation.y = -a; ship.add(f); }
		this.flame = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.6, 16), new THREE.MeshBasicMaterial({color: 0xffb347, transparent: true, opacity: 0.85, toneMapped: false})); this.flame.rotation.x = Math.PI; this.flame.position.y = -0.3; ship.add(this.flame);
		ship.position.set(-1.2, 0.72, 0.6); Cn.add(ship);
		// the parts the class builds
		this.parts = [];
		const add = (at, obj) => { obj.userData.at = at; obj.visible = false; Cn.add(obj); this.parts.push(obj); return obj; };
		const dome = new THREE.Group();
		this.domeShell = new THREE.Mesh(new THREE.SphereGeometry(0.62, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xf3f6fb, {roughness: 0.95}));
		dome.add(this.domeShell);
		this.domeGlow = new THREE.Mesh(new THREE.CircleGeometry(0.18, 20), new THREE.MeshBasicMaterial({color: 0xffc56b, toneMapped: false})); this.domeGlow.position.set(0, 0.22, 0.6); dome.add(this.domeGlow);
		this.domeLight = new THREE.PointLight(0xffb85c, 0, 3, 1.6); this.domeLight.position.set(0, 0.3, 0.9); dome.add(this.domeLight);
		dome.position.set(0.4, 0.72, 0.7); add(300, dome);
		const green = new THREE.Group();
		const gh = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.45, 0.5), new THREE.MeshPhysicalMaterial({color: 0xbff7d0, transmission: 0.7, transparent: true, opacity: 0.5, roughness: 0.1})); gh.position.y = 0.225; green.add(gh);
		for (let i = 0; i < 6; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshStandardMaterial({color: 0x22c55e, emissive: 0x14532d, emissiveIntensity: 0.5})); p.position.set(-0.32 + i * 0.13, 0.1, 0); green.add(p); }
		green.position.set(1.5, 0.72, 0.4); add(1000, green);
		const solar = new THREE.Group();
		for (let i = 0; i < 3; i++) { const pnl = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 0.32), new THREE.MeshStandardMaterial({color: 0x1d3b8a, metalness: 0.8, roughness: 0.2, emissive: 0x0a1a4a, emissiveIntensity: 0.4})); pnl.position.set(i * 0.6 - 0.6, 0.32, 0); pnl.rotation.x = -0.5; solar.add(pnl); const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.3, 6), mat(0x9aa4b2)); leg.position.set(i * 0.6 - 0.6, 0.15, 0); solar.add(leg); }
		solar.position.set(0, 0.72, 1.85); add(2500, solar);
		const rover = new THREE.Group();
		const rb = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.28), mat(0xf59e0b, {metalness: 0.4})); rb.position.y = 0.16; rover.add(rb);
		for (const [x, z] of [[0.17, 0.16], [-0.17, 0.16], [0.17, -0.16], [-0.17, -0.16]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 12), mat(0x111111)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.07, z); rover.add(w); }
		rover.position.set(-0.6, 0.72, 1.6); this.rover = add(5000, rover);
		const ant = new THREE.Group();
		const mastA = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 1.4, 8), mat(0xcbd5e1, {metalness: 0.7})); mastA.position.y = 0.7; ant.add(mastA);
		const dish = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 8, 0, Math.PI * 2, 0, Math.PI / 3), mat(0xe2e8f0, {side: THREE.DoubleSide, metalness: 0.6})); dish.position.y = 1.4; dish.rotation.x = -0.9; ant.add(dish);
		this.beacon = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({color: 0xff3b3b, toneMapped: false})); this.beacon.position.y = 1.45; ant.add(this.beacon);
		ant.position.set(-1.6, 0.72, -0.3); add(9000, ant);
		const lights = new THREE.Group();
		for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; const b = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), new THREE.MeshBasicMaterial({color: [0xffc23d, 0x5ad1ff, 0xff7ad1][i % 3], toneMapped: false})); b.position.set(Math.cos(a) * 2.35, 0.78, Math.sin(a) * 2.35); lights.add(b); }
		add(15000, lights);
		// snow over the model, inside a faint holo dome
		const N = 500, pos = new Float32Array(N * 3);
		for (let i = 0; i < N; i++) { const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 2.4; pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = 0.75 + Math.random() * 2.6; pos[i * 3 + 2] = Math.sin(a) * r; }
		this.snowGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3));
		this.snow = new THREE.Points(this.snowGeo, new THREE.PointsMaterial({color: 0xffffff, size: 0.05, transparent: true, opacity: 0.9, depthWrite: false})); Cn.add(this.snow);
		this.holo = new THREE.Mesh(new THREE.SphereGeometry(2.7, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({color: 0x5ad1ff, transparent: true, opacity: 0.06, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending}));
		this.holo.position.y = 0.72; Cn.add(this.holo);
		this.counter = label('קריסטלי המושבה: 0', 768, 128, '#7dfcff'); this.counter.position.set(0, 3.7, 0); Cn.add(this.counter);
	}

	setCrystals(n) { this.crystals = Math.max(0, Math.round(n || 0)); }
	nextPart() { return this.parts.find((p) => p.userData.at > this.crystals)?.userData.at ?? null; }

	at(name) {
		const v = (o, x, y, z) => o.localToWorld(new THREE.Vector3(x, y, z));
		switch (name) {
			case 'metal': return v(this.P, 0.7, TOP + 0.75, 0);
			case 'foam': return v(this.P, -0.7, TOP + 0.75, 0);
			case 'bare': return v(this.W, 0.6, TOP + 0.85, 0);
			case 'wrapped': return v(this.W, -0.6, TOP + 0.95, 0);
			case 'bolt': return this.bolt.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.35, 0));
			case 'log': return this.log.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.5, 0));
			case 'half': return this.half.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.5, 0));
			case 'water': return v(this.T, -1.0, this.surf + 0.65, 0.6);
			case 'inside': return v(this.C, 0.4, 1.75, 0.7);
			case 'outside': return v(this.C, -1.6, 2.2, -0.6);
			case 'colony': return v(this.C, 0, 3.1, 0);
		}
		return new THREE.Vector3(0, 1, 0);
	}

	clock(key, val, dt, run = true) {
		if (val !== this.last[key]) { this.last[key] = val; this.t[key] = 0; }
		if (val && run) this.t[key] += dt;
		return this.t[key];
	}

	update(s, t, dt) {
		// station 1: plates, ice
		this.P.visible = s.plates > 0.01;
		const m = this.clock('melt', s.melt, dt), on = !!s.melt;
		const kMetal = on ? Math.min(1, m / 5.5) : 0, kFoam = on ? Math.min(0.16, m / 34) : 0;
		for (const [ice, pud, k, x, y0] of [[this.ice1, this.pud1, kMetal, 0.7, TOP + 0.06], [this.ice2, this.pud2, kFoam, -0.7, TOP + 0.12]]) {
			ice.visible = on && k < 0.985;
			const drop = on ? Math.max(0, 1 - m / 0.5) : 1, sz = ice.userData.size;
			const sy = 1 - k, sxz = 1 - k * 0.55;
			ice.scale.set(sxz, Math.max(0.02, sy), sxz);
			ice.position.set(x, y0 + (sz * sy) / 2 + drop * 0.8, 0);
			pud.visible = on; pud.scale.setScalar(0.05 + k * 0.42);
		}
		this.th1.visible = this.th2.visible = s.therm > 0.5;
		// station 2: wool
		this.W.visible = s.wool > 0.01;
		const w = this.clock('wmelt', s.wmelt, dt), kB = s.wmelt ? Math.min(0.86, w / 7) : 0, kW = s.wmelt ? Math.min(0.12, w / 55) : 0;
		this.bare.scale.set(1 - kB * 0.5, Math.max(0.03, 1 - kB), 1 - kB * 0.5); this.bare.position.y = TOP + (0.4 * (1 - kB)) / 2;
		this.pud3.scale.setScalar(0.05 + kB * 0.45);
		this.wrapped.scale.set(1 - kW * 0.5, 1 - kW, 1 - kW * 0.5); this.wrapped.position.y = TOP + (0.4 * (1 - kW)) / 2;
		const lift = THREE.MathUtils.clamp(s.reveal, 0, 1);
		this.blanket.position.y = TOP + lift * 0.9; this.blanket.position.x = -0.6 - lift * 0.5; this.blanket.rotation.z = lift * 0.9;
		this.blanket.material.opacity = 1 - lift * 0.35;
		// station 3: the tank
		this.T.visible = s.tank > 0.01;
		const d = this.clock('drop', s.drop, dt);
		const order = ['bolt', 'log', 'half', 'raft'], idx = order.indexOf(s.drop);
		const surf = this.surf, bottom = this.tankBase + 0.06;
		// each body: visible once its drop happened; the one just dropped animates, earlier ones rest
		const rested = (i) => idx > i && s.drop !== 'raft';
		this.bolt.visible = idx >= 0;
		this.bolt.position.y = s.drop === 'bolt' ? dropY(d, {y0: surf + 1.0, surf, rest: bottom, sink: true, bottom}) : bottom;
		this.log.visible = idx >= 1 && s.drop !== 'raft';
		this.log.position.y = s.drop === 'log' ? dropY(d, {y0: surf + 1.1, surf, rest: surf, sink: false}) : surf; // half under: ρ = 0.5
		this.half.visible = s.drop === 'half' || rested(2);
		this.half.position.y = s.drop === 'half' ? dropY(d, {y0: surf + 1.1, surf, rest: surf, sink: false}) : surf;
		this.raft.visible = s.drop === 'raft';
		if (this.raft.visible) { this.raft.position.y = dropY(d, {y0: surf + 0.9, surf, rest: surf, sink: false}); this.raft.position.x = -0.8 + Math.min(1.6, Math.max(0, d - 1.5) * 0.35); }
		for (const o of [this.log, this.half, this.raft]) if (o.visible) { o.rotation.x = Math.sin(t * 1.3 + o.position.x) * 0.03; o.position.y += Math.sin(t * 1.7 + o.position.z) * 0.006; }
		const wp = this.waterTop.geometry.attributes.position;
		for (let i = 0; i < wp.count; i++) wp.setZ(i, Math.sin(wp.getX(i) * 3 + t * 2) * 0.008 + Math.cos(wp.getY(i) * 4 + t * 1.6) * 0.006);
		wp.needsUpdate = true;
		// the colony model
		this.C.visible = s.colony > 0.01;
		const L = this.clock('land', s.land > 0.5 ? 'on' : '', dt);
		const kl = s.land > 0.5 ? Math.min(1, L / 3) : 1;
		this.ship.position.y = 0.72 + (1 - kl) * (1 - kl) * 2.6;
		this.flame.visible = kl < 1; this.flame.scale.y = 0.8 + Math.sin(t * 40) * 0.2;
		for (const p of this.parts) {
			const want = this.crystals >= p.userData.at;
			if (want && !p.visible) { p.visible = true; p.userData.pop = 0; }
			if (!want) p.visible = false;
			if (p.visible && p.userData.pop < 1) { p.userData.pop = Math.min(1, p.userData.pop + dt * 1.6); const k = p.userData.pop; p.scale.setScalar(k < 1 ? 1 + Math.sin(k * Math.PI) * 0.25 : 1); }
		}
		if (this.crystals !== this.shownCrystals) { this.shownCrystals = this.crystals; this.counter.setText(`קריסטלי המושבה: ${this.crystals.toLocaleString('he-IL')}`); }
		this.counter.visible = s.colony > 0.5;
		this.rover.position.x = -0.6 + Math.sin(t * 0.4) * 0.35;
		this.beacon.material.color.setHex(Math.sin(t * 4) > 0 ? 0xff3b3b : 0x401010);
		// night, snow, storm: walls hold the warmth
		const st = this.clock('storm', s.storm, dt), storm = !!s.storm;
		const sp = this.snowGeo.attributes.position, fall = storm ? 1.6 : 0.35, wind = storm ? 0.9 : 0.05;
		for (let i = 0; i < sp.count; i++) {
			let y = sp.getY(i) - fall * dt, x = sp.getX(i) + wind * dt * (0.6 + (i % 5) * 0.1);
			if (y < 0.74 || Math.hypot(x, sp.getZ(i)) > 2.5) { y = 3.3; const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 2.3; x = Math.cos(a) * r; sp.setZ(i, Math.sin(a) * r); }
			sp.setX(i, x); sp.setY(i, y);
		}
		sp.needsUpdate = true;
		this.snow.visible = s.snow > 0.5;
		this.domeShell.scale.setScalar(s.wall > 0.5 ? 1.08 : 1); // thick insulated walls
		this.domeLight.intensity = 3 * Math.min(1, s.night);
		this.domeGlow.material.color.setHex(s.night > 0.4 ? 0xffc56b : 0x8892a6);
		this.holo.material.opacity = 0.05 + s.night * 0.06;
		this.stormK = storm ? Math.min(1, st / 4) : 0;
	}
}
