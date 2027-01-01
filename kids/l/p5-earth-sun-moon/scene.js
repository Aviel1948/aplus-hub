// p5-earth-sun-moon — the 3D world. One parallel light from the Sun (−x). The Earth spins about +y (north)
// and the Moon orbits it in the same sense, counter-clockwise seen from above the north pole. θ = the Moon's
// angle from the Sun line: θ = 0 new moon (between Earth and Sun), 90 first quarter, 180 full.
// The window "מה רואים מאשדוד" is a real second camera at the Earth looking at the Moon, north up, so the
// phase in it comes from the lighting itself (lit on the right when waxing, as seen from Ashdod).
import {makeKit} from '../../js/kit3d.js';

const R_E = 1.4, R_M = 0.42, ORBIT = 4.6, SUN_X = -12, R_S = 2.4;
const DAY = 29.53;
const ASHDOD = {lat: 31.8, lon: 34.65};

function earthTexture(THREE) {
	const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
	const g = c.getContext('2d');
	g.fillStyle = '#35618a'; g.fillRect(0, 0, 1024, 512);
	const X = (lon) => (lon + 180) / 360 * 1024, Yv = (lat) => (90 - lat) / 180 * 512;
	const land = (pts, col = '#7f9058') => { g.fillStyle = col; g.beginPath(); pts.forEach(([lo, la], i) => (i ? g.lineTo(X(lo), Yv(la)) : g.moveTo(X(lo), Yv(la)))); g.closePath(); g.fill(); };
	// Rough continents (recognizable, not a map): Africa, Europe+Asia, the Americas, Australia, Antarctica.
	land([[-17, 21], [-5, 36], [10, 37], [32, 31], [43, 12], [51, 11], [40, -15], [33, -27], [20, -35], [12, -18], [9, 4], [-8, 5], [-17, 14]], '#9a8a58');
	land([[-10, 36], [-9, 44], [0, 49], [5, 58], [25, 71], [60, 70], [100, 77], [140, 72], [175, 66], [160, 58], [140, 50], [122, 40], [121, 30], [109, 20], [100, 8], [80, 8], [72, 20], [57, 25], [48, 30], [36, 34], [35, 31], [28, 37], [20, 40], [12, 44], [3, 43]]);
	land([[34, 31], [36, 34], [44, 36], [56, 25], [52, 17], [43, 13], [39, 21]], '#a89464');
	land([[-168, 66], [-140, 70], [-95, 72], [-60, 60], [-53, 47], [-70, 42], [-80, 32], [-81, 25], [-97, 26], [-105, 20], [-88, 15], [-78, 8], [-117, 32], [-125, 48], [-150, 60]]);
	land([[-78, 8], [-60, 10], [-35, -6], [-40, -22], [-58, -38], [-68, -55], [-75, -45], [-71, -18], [-81, -4]], '#86955c');
	land([[114, -22], [122, -14], [136, -12], [146, -18], [153, -28], [146, -39], [135, -35], [115, -34]], '#a08c5e');
	g.fillStyle = '#e8edf2'; g.fillRect(0, Yv(-68), 1024, 512 - Yv(-68)); g.fillRect(0, 0, 1024, Yv(80));
	// soft cloud streaks
	g.globalAlpha = 0.16; g.fillStyle = '#fff';
	for (let i = 0; i < 60; i++) { const x = (i * 197) % 1024, y = 60 + (i * 89) % 400; g.beginPath(); g.ellipse(x, y, 40 + (i % 5) * 12, 6, 0, 0, 7); g.fill(); }
	g.globalAlpha = 1;
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function moonTexture(THREE) {
	const c = document.createElement('canvas'); c.width = 512; c.height = 256;
	const g = c.getContext('2d'); g.fillStyle = '#A7AFB8'; g.fillRect(0, 0, 512, 256);
	let s = 11; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
	for (let i = 0; i < 70; i++) { const x = rnd() * 512, y = 30 + rnd() * 196, r = 3 + rnd() * 16; g.fillStyle = `rgba(70,78,90,${0.25 + rnd() * 0.35})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
	g.fillStyle = 'rgba(60,66,78,.45)'; g.beginPath(); g.ellipse(150, 110, 60, 40, 0.3, 0, 7); g.fill(); g.beginPath(); g.ellipse(230, 150, 45, 30, 0, 0, 7); g.fill();
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// Same mapping as THREE.SphereGeometry's UVs (u = (lon+180)/360, v = (90−lat)/180).
function onSphere(THREE, r, lat, lon) {
	const u = (lon + 180) / 360, v = (90 - lat) / 180;
	return new THREE.Vector3(-r * Math.cos(u * 2 * Math.PI) * Math.sin(v * Math.PI), r * Math.cos(v * Math.PI), r * Math.sin(u * 2 * Math.PI) * Math.sin(v * Math.PI));
}

export async function setup(S, C) {
	const {THREE, scene} = S;
	const K = makeKit(S);
	const W = {K, content: C, theta: 0};
	S.gradient('#05081f', '#05081f');
	// Light: one parallel beam from the Sun. Almost no fill light, so night sides are really dark.
	S.hemi.intensity = 0.05; scene.environment = null; // night sides must be really dark
	S.sun.intensity = 3.2; S.sun.position.set(SUN_X, 0, 0); S.sun.target.position.set(0, 0, 0); scene.add(S.sun.target);
	Object.assign(S.sun.shadow.camera, {left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 40}); S.sun.shadow.camera.updateProjectionMatrix();

	// stars (main camera only)
	const sg = new THREE.BufferGeometry(), sp = [];
	let s = 5; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
	for (let i = 0; i < 900; i++) { const v = new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize().multiplyScalar(120 + rnd() * 40); sp.push(v.x, v.y, v.z); }
	sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
	const stars = new THREE.Points(sg, new THREE.PointsMaterial({color: 0xffffff, size: 0.5, sizeAttenuation: true, transparent: true, opacity: 0.7}));
	scene.add(stars);

	// Sun: a glowing ball with a soft halo (yellow-white, never red).
	const sun = new THREE.Mesh(new THREE.SphereGeometry(R_S, 48, 32), new THREE.MeshBasicMaterial({color: 0xFFE9A8}));
	sun.position.set(SUN_X, 0, 0); scene.add(sun);
	const hc = document.createElement('canvas'); hc.width = hc.height = 128;
	const hg = hc.getContext('2d'), gr = hg.createRadialGradient(64, 64, 10, 64, 64, 64); gr.addColorStop(0, 'rgba(255,233,168,.9)'); gr.addColorStop(1, 'rgba(255,233,168,0)'); hg.fillStyle = gr; hg.fillRect(0, 0, 128, 128);
	const halo = new THREE.Sprite(new THREE.SpriteMaterial({map: new THREE.CanvasTexture(hc), transparent: true, depthWrite: false}));
	halo.scale.setScalar(R_S * 3.2); sun.add(halo);
	W.sunMesh = sun;

	// Earth (in a holder that can travel around the Sun in the "year" segment).
	const holder = new THREE.Group(); scene.add(holder); W.holder = holder;
	const earth = new THREE.Mesh(new THREE.SphereGeometry(R_E, 64, 48), new THREE.MeshStandardMaterial({map: earthTexture(THREE), roughness: 0.85}));
	earth.castShadow = true; earth.receiveShadow = true; holder.add(earth); W.earth = earth;
	const axis = K.bar([0, -R_E - 0.6, 0], [0, R_E + 0.6, 0], 0xFFFFFF, 0.025); holder.add(axis); W.axis = axis;
	// Ashdod: a yellow dot on the surface (turns with the Earth)
	const ashPos = onSphere(THREE, R_E * 1.01, ASHDOD.lat, ASHDOD.lon);
	const dot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), new THREE.MeshBasicMaterial({color: 0xFFC928}));
	dot.position.copy(ashPos); earth.add(dot); W.ashdod = dot;
	// The Earth starts with Ashdod facing the Sun at noon: turn so Ashdod's longitude faces −x.
	W.noonRot = Math.atan2(ashPos.z, -ashPos.x) * -1;
	W.setHour = (h) => { earth.rotation.y = W.noonRot + (h - 12) / 24 * Math.PI * 2; };
	W.setHour(12);
	// day/night line: a thin white ring in the plane facing the Sun (perpendicular to x)
	const term = new THREE.Mesh(new THREE.TorusGeometry(R_E * 1.005, 0.012, 6, 96), new THREE.MeshBasicMaterial({color: 0xffffff, transparent: true, opacity: 0.8}));
	term.rotation.y = Math.PI / 2; holder.add(term); term.visible = false; W.term = term;

	// Moon (tidally locked: the same face always toward the Earth)
	const moonPivot = new THREE.Group(); holder.add(moonPivot); W.moonPivot = moonPivot;
	const moon = new THREE.Mesh(new THREE.SphereGeometry(R_M, 48, 32), new THREE.MeshStandardMaterial({map: moonTexture(THREE), roughness: 0.95}));
	// The real orbit is tilted ~5°, so the Moon usually misses Earth's shadow; our flat, not-to-scale orbit
	// would put it in shadow every full moon. So the Moon does not receive Earth's shadow; the grey cone shows it.
	moon.castShadow = false; moon.receiveShadow = false; moon.position.set(-ORBIT, 0, 0); moonPivot.add(moon); W.moon = moon;
	const mterm = new THREE.Mesh(new THREE.TorusGeometry(R_M * 1.01, 0.008, 6, 64), new THREE.MeshBasicMaterial({color: 0xffffff, transparent: true, opacity: 0.8}));
	mterm.rotation.y = Math.PI / 2; moonPivot.add(mterm); mterm.visible = false; W.mterm = mterm;
	W.setTheta = (deg) => {
		W.theta = deg;
		moonPivot.rotation.y = deg * Math.PI / 180;
		mterm.position.copy(moon.position);
		mterm.rotation.y = Math.PI / 2 - moonPivot.rotation.y;
	};
	W.setTheta(0);
	// Moon orbit line (main camera only: layer 1) and stop markers
	const ring = new THREE.Mesh(new THREE.TorusGeometry(ORBIT, 0.02, 6, 160), new THREE.MeshBasicMaterial({color: 0xffffff, transparent: true, opacity: 0.35}));
	ring.rotation.x = Math.PI / 2; ring.layers.set(1); holder.add(ring); W.ring = ring;
	W.markers = C.stops.map((st) => {
		const a = st.a * Math.PI / 180;
		const m = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), new THREE.MeshBasicMaterial({color: 0xA6E39A}));
		m.position.set(-ORBIT * Math.cos(a), 0, ORBIT * Math.sin(a)); m.layers.set(1); m.visible = false; holder.add(m);
		return m;
	});
	// Earth's shadow: a long grey see-through cylinder behind the Earth (−x is the Sun, so it points +x)
	const sh = new THREE.Mesh(new THREE.CylinderGeometry(R_E, R_E * 0.75, 9, 48, 1, true), new THREE.MeshBasicMaterial({color: 0x9AA3B8, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false}));
	sh.rotation.z = Math.PI / 2; sh.position.x = 4.5; sh.layers.set(1); sh.visible = false; holder.add(sh); W.shadowCone = sh;

	// The inset camera: at the Earth's surface toward the Moon, north up, narrow lens framing the Moon.
	const cam2 = new THREE.PerspectiveCamera(21, 1, 0.05, 300); W.cam2 = cam2;
	W.aimInset = (from = 'earth') => {
		const e = holder.position.clone(), m = moon.getWorldPosition(new THREE.Vector3());
		if (from === 'moon') { const d = e.clone().sub(m).normalize(); cam2.position.copy(m).addScaledVector(d, R_M * 1.05); cam2.up.set(0, 1, 0); cam2.lookAt(e); cam2.fov = 34; }
		else { const d = m.clone().sub(e).normalize(); cam2.position.copy(e).addScaledVector(d, R_E * 1.06); cam2.up.set(0, 1, 0); cam2.lookAt(m); cam2.fov = 21; }
		cam2.updateProjectionMatrix();
	};
	W.insetTick = null;
	W.insetOn = (title = 'מה רואים מאשדוד', from = 'earth') => {
		const ins = S.inset(cam2, {title, bg: '#05081f'});
		W.insetTick?.(); W.insetTick = S.tick(() => W.aimInset(from));
		W.ins = ins; return ins;
	};
	W.insetOff = () => { W.insetTick?.(); W.insetTick = null; S.insetOff(); W.ins = null; };

	// "Not to scale" badge, kept on every space view
	const badge = document.createElement('div'); badge.className = 'badge3d'; badge.textContent = 'לא בקנה מידה'; badge.hidden = true;
	S.canvas.parentElement.append(badge); W.badge = badge;

	// The beach (hook only), far below the space scene.
	W.beach = buildBeach(S, K);
	W.space = [stars, sun, holder];
	W.top = (sec = 1) => S.look([-2.5, 19, 13.5], [-4.6, 0, 2.2], sec);
	W.reset = () => {
		K.clear(); W.insetOff(); W.stopSpin?.(); W.stopSpin = null;
		holder.position.set(0, 0, 0); W.setHour(12); W.setTheta(0);
		term.visible = mterm.visible = sh.visible = false; W.markers.forEach((m) => { m.visible = false; });
		ring.visible = true; moon.visible = true; W.badge.hidden = false; W.beach.visible = false;
		W.space.forEach((o) => { o.visible = true; });
		S.gradient('#05081f', '#05081f');
	};
	return W;
}

function buildBeach(S, K) {
	const {THREE, scene} = S;
	const g = new THREE.Group(); g.position.y = -400; g.visible = false; scene.add(g);
	const sea = new THREE.Mesh(new THREE.PlaneGeometry(400, 300), new THREE.MeshBasicMaterial({color: 0x3a5f86}));
	sea.rotation.x = -Math.PI / 2; sea.position.z = -150; g.add(sea);
	const sand = new THREE.Mesh(new THREE.PlaneGeometry(400, 40), new THREE.MeshBasicMaterial({color: 0xd9c18e}));
	sand.rotation.x = -Math.PI / 2; sand.position.set(0, 0.05, 18); g.add(sand);
	// a sunset glow strip on the sea
	const glow = new THREE.Mesh(new THREE.PlaneGeometry(5, 200), new THREE.MeshBasicMaterial({color: 0xFFE9A8, transparent: true, opacity: 0.22}));
	glow.rotation.x = -Math.PI / 2; glow.position.set(0, 0.06, -170); g.add(glow);
	const sun = new THREE.Mesh(new THREE.CircleGeometry(6, 48), new THREE.MeshBasicMaterial({color: 0xFFE9A8})); sun.position.set(0, 5, -280); g.add(sun);
	// first-quarter moon: high in the south (to the left of someone facing the sea in the west), lit toward the Sun (right)
	const mc = document.createElement('canvas'); mc.width = mc.height = 128;
	const mg = mc.getContext('2d'); mg.fillStyle = 'rgba(233,237,242,.95)'; mg.beginPath(); mg.arc(64, 64, 56, -Math.PI / 2, Math.PI / 2); mg.closePath(); mg.fill();
	mg.strokeStyle = 'rgba(233,237,242,.18)'; mg.lineWidth = 3; mg.beginPath(); mg.arc(64, 64, 56, Math.PI / 2, Math.PI * 1.5); mg.stroke();
	const mt = new THREE.CanvasTexture(mc); mt.colorSpace = THREE.SRGBColorSpace;
	const moon = new THREE.Sprite(new THREE.SpriteMaterial({map: mt, transparent: true})); moon.scale.setScalar(9); moon.position.set(-62, 52, -200); g.add(moon);
	g.userData = {sun};
	return g;
}

// ---------- 1. Hook: sunset at Ashdod's beach, then the camera rises to space.
export async function hook(S, W) {
	W.reset(); W.badge.hidden = true;
	W.space.forEach((o) => { o.visible = false; });
	W.beach.visible = true;
	S.gradient('#3d4f9a', '#f2c88a');
	const y0 = -400;
	S.setView([0, y0 + 3, 30], [0, y0 + 6, -100]);
	const sun = W.beach.userData.sun;
	await S.anim(7, (t) => { sun.position.y = 5 - 9 * t; }, {easing: (t) => t});
	// rise: fade to space
	const veil = document.createElement('div');
	Object.assign(veil.style, {position: 'absolute', inset: 0, background: '#05081f', opacity: 0, transition: 'opacity .9s', zIndex: 2, pointerEvents: 'none'});
	S.canvas.parentElement.append(veil);
	await S.anim(1.6, (t) => S.setView([0, y0 + 3 + 60 * t * t, 30], [0, y0 + 6 + 40 * t, -100]));
	veil.style.opacity = 1; await S.wait(0.9);
	W.beach.visible = false; W.space.forEach((o) => { o.visible = true; }); S.gradient('#05081f', '#05081f');
	W.setTheta(90); W.setHour(17);
	S.setView([3.5, 2.6, 5.5], [0, 0.3, 0]);
	veil.style.opacity = 0; await S.wait(0.9); veil.remove();
	S.label('אשדוד', W.ashdod.getWorldPosition(new S.THREE.Vector3()).add(new S.THREE.Vector3(0, 0.35, 0)).toArray(), {cls: 'y'});
	await S.anim(3, (t) => S.setView([3.5 + 3 * t, 2.6 + 5 * t, 5.5 + 4 * t], [-2 * t, 0, 0]));
}

// ---------- 2. Teach
async function bodies(S, W) {
	W.reset(); S.setPanel(0);
	W.top(0.01); S.setView([-1, 15.5, 11.5], [-4.6, 0, 0.4]);
	W.setTheta(60);
	const {THREE} = S;
	S.label('שמש: מייצרת אור', [SUN_X + 3.5, 3.4, 0], {cls: 'y'});
	await S.wait(1.2);
	S.label('כדור הארץ: מחזיר אור', [0, 2.2, 0], {cls: 'plain'});
	await S.wait(1);
	const mp = W.moon.getWorldPosition(new THREE.Vector3());
	S.label('ירח: מחזיר אור', [mp.x, 1, mp.z], {cls: 'plain'});
	for (let i = 0; i < 3; i++) W.K.add(W.K.arrow([SUN_X + R_S + 0.6, 0, -1.2 + 1.2 * i], [SUN_X + R_S + 3.4, 0, -1.2 + 1.2 * i], 0xFFE9A8, 0.05));
}
async function halfLit(S, W) {
	W.reset(); S.setPanel(0); W.setTheta(120);
	S.setView([1, 4.5, 8.5], [-0.8, 0, 1]);
	W.term.visible = true; W.mterm.visible = true;
	W.K.add(W.K.arrow([-6.5, 2.2, 0], [-3.6, 2.2, 0], 0xFFC928, 0.06));
	S.label('מכאן בא האור', [-5.2, 2.75, 0], {cls: 'y'});
	await S.wait(0.4);
	S.label('חצי מואר', [-0.8, 1.9, 0.6], {cls: 'plain'}); S.label('חצי בחושך', [1.4, 1.9, 0.6], {cls: 'plain'});
	await S.anim(5, (t) => S.setView([1 + 2 * t, 4.5, 8.5 - t], [-0.8, 0, 1]));
}
async function dayNight(S, W) {
	W.reset(); S.setPanel(0); W.moon.visible = false; W.ring.visible = false; W.term.visible = true;
	S.setView([0.8, 2.4, 5.2], [0, 0.1, 0]);
	const clock = S.label('', [0, -2.1, 0], {cls: 'big'});
	S.label('ציר', [0.25, R_E + 0.75, 0], {cls: 'plain'});
	S.label('כל שעה = 15 מעלות של סיבוב', [0, 2.6, 0], {cls: 'plain'});
	S.label('אשדוד', [0, 0, 0], {cls: 'y', anchor: W.ashdod});
	for (const [h0, h1] of [[8, 17], [17, 20]]) {
		await S.anim(h0 === 8 ? 5 : 2.5, (t) => { const h = h0 + (h1 - h0) * t; W.setHour(h); clock.set(`${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}${h >= 16.8 && h < 17.6 ? ' · שקיעה' : h > 17.6 ? ' · לילה' : ' · יום'}`); }, {easing: (t) => t});
	}
}
async function yearMonth(S, W) {
	W.reset(); S.setPanel(0);
	const {THREE} = S;
	const R = 15; // Earth's path around the Sun (not to scale)
	S.setView([SUN_X, 34, 16], [SUN_X, 0, 0]);
	const path = W.K.add(new THREE.Mesh(new THREE.TorusGeometry(R, 0.05, 6, 200), new THREE.MeshBasicMaterial({color: 0xffffff, transparent: true, opacity: 0.35})));
	path.rotation.x = Math.PI / 2; path.position.x = SUN_X;
	const cnt = S.label('', [SUN_X, 4.5, 0], {cls: 'big'});
	await S.anim(5, (t) => {
		const a = Math.PI * 2 * t;
		W.holder.position.set(SUN_X + R * Math.cos(a), 0, -R * Math.sin(a));
		cnt.set(`יום ${Math.max(1, Math.round(365 * t))} מתוך 365`);
		W.setTheta((t * 360 * 12.4) % 360);
	}, {easing: (t) => t});
	W.holder.position.set(0, 0, 0);
	cnt.remove();
	// zoom to the Earth: the Moon goes around once in 29.5 days
	W.setTheta(0);
	await S.look([1.5, 11, 8], [-0.5, 0, 0.3], 1.2);
	const m = S.label('', [0, 2.6, 0], {cls: 'big'});
	await S.anim(5, (t) => { W.setTheta(360 * t); m.set(`יום ${(DAY * t).toFixed(1)} מתוך 29.5`); }, {easing: (t) => t});
}
async function whyPhases(S, W) {
	W.reset(); W.badge.hidden = false;
	S.setPanel(0.3, 'right');
	S.setView([-1, 15.5, 11.5], [-4.6, 0, 0.4]);
	const ins = W.insetOn();
	S.label('הירח תמיד חצי מואר. רואים רק חלק מהחצי הזה.', [-3, 3.2, -3], {cls: 'big'});
	W.setTheta(0);
	const lab = S.label('מולד', [-ORBIT, 1.1, 0], {cls: 'g'});
	await S.wait(4);
	await S.anim(2.5, (t) => W.setTheta(180 * t));
	lab.remove(); S.label('ירח מלא', [ORBIT, 1.1, 0], {cls: 'g'});
	void ins;
}
export const teach = [bodies, halfLit, dayNight, yearMonth, whyPhases];

// ---------- 3. Predict: top view, the Moon at 90°, the window covered with "?".
export async function predictView(S, W) {
	W.reset();
	W.setTheta(90);
	// The card covers the left 42%: a wider, higher view keeps Sun, Earth and Moon in the free part.
	S.setView([-3.5, 30, 18], [-5.6, 0, 1]);
	S.label('?', [1.2, 0.6, ORBIT + 0.4], {cls: 'y big'});
	S.label('שמש', [SUN_X, R_S + 0.8, 0], {cls: 'plain'});
}

const fmt = (x) => (Math.round(x * 10) / 10).toLocaleString('he-IL');
// ---------- 4. Experiment: drag the Moon; shadow switch; clock at Ashdod.
export async function experiment(S, W, ui) {
	const {THREE} = S; const C = W.content;
	W.reset();
	S.setPanel(0.3, 'right');
	W.top(0.6);
	const ins = W.insetOn();
	W.markers.forEach((m) => { m.visible = true; });
	const stopLbl = C.stops.map((st) => { const a = st.a * Math.PI / 180; return S.label(st.name.split(':')[0], [-(ORBIT + 1.7) * Math.cos(a), 0.3, (ORBIT + 1.7) * Math.sin(a)], {cls: 'g'}); });
	let maxA = 0;
	const show = () => {
		const th = W.theta, pct = (1 - Math.cos(th * Math.PI / 180)) / 2 * 100, days = th / 360 * DAY;
		const near = C.stops.find((s) => Math.abs(s.a - th) < 3);
		ui.counter(`ימים מהמולד: <b class="num">${fmt(days)}</b> · החלק המואר שרואים: <b class="num">${fmt(pct)}%</b>${near ? ` · <span style="color:#FFC928">${near.name}</span>` : ''}`);
		ins.setTitle(near ? `מה רואים מאשדוד · ${near.name.split(':')[0]}` : 'מה רואים מאשדוד');
	};
	W.setTheta(0); show();
	// A: drag the Moon around (snap softly to stops)
	ui.instr('גוררים את הירח במסלול, לאט, עד הירח המלא.', C.experiment.drag);
	const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
	let drag = false;
	const angleAt = (e) => { if (!S.ray(e).intersectPlane(plane, hit)) return null; let a = Math.atan2(hit.z, -hit.x) * 180 / Math.PI; if (a < 0) a += 360; return a; };
	const pd = (e) => { const p = S.pick(e, [W.moon]); const a = angleAt(e); if (p || (a != null && hit.length() > ORBIT - 1.2 && hit.length() < ORBIT + 1.2)) { drag = true; S.canvas.setPointerCapture?.(e.pointerId); pm(e); } };
	const pm = (e) => {
		if (!drag) return; let a = angleAt(e); if (a == null) return;
		const st = C.stops.find((s) => Math.abs(s.a - a) < 4); if (st) a = st.a;
		if (a > 300 && W.theta < 60) a = 0; // no jumping backwards across the new moon
		W.setTheta(a); maxA = Math.max(maxA, a < 200 ? a : maxA); show();
		if (st && st.a > 0) S.sfx?.('tok');
	};
	const pu = () => { drag = false; };
	S.canvas.addEventListener('pointerdown', pd); S.canvas.addEventListener('pointermove', pm); addEventListener('pointerup', pu);
	await new Promise((res) => {
		const t = setInterval(() => { if (maxA >= 180) { clearInterval(t); res(); } }, 150);
		const btn = ui.action('מזיזים את הירח 45° ←', async () => { const a = Math.min(180, Math.round(W.theta / 45) * 45 + 45); await S.anim(0.6, (k) => { W.setTheta(W.theta + (a - W.theta) * k); show(); }); maxA = Math.max(maxA, a); S.sfx?.('tok'); if (maxA >= 180) btn.remove(); });
		if (ui.fast) { W.setTheta(180); maxA = 180; show(); }
	});
	S.canvas.removeEventListener('pointerdown', pd); S.canvas.removeEventListener('pointermove', pm); removeEventListener('pointerup', pu);
	ui.clear(); S.sfx?.('good');
	ui.say({s: 'ירח מלא: כל הצד המואר פונה אלינו.'});
	await S.wait(1.2);

	// B: Earth's shadow — where is it?
	ui.instr('מפעילים את "הצל של כדור הארץ", ובודקים איפה הוא.', C.experiment.shadow);
	await S.anim(0.8, (k) => { W.setTheta(180 - 90 * k); show(); });
	await ui.button('הצל של כדור הארץ');
	W.shadowCone.visible = true;
	const l1 = S.label('ברבע ראשון: הירח לא בצל', [0, 1.4, ORBIT], {cls: 'y'});
	await S.wait(2.2);
	l1.remove();
	await S.anim(1.4, (k) => { W.setTheta(90 + 90 * k); show(); });
	S.label('רק כאן, וגם זה רק לפעמים: ליקוי ירח', [ORBIT, 1.4, 0], {cls: 'y'});
	await S.wait(2.4);
	await ui.button('ממשיכים ←');
	ui.clear();
	W.shadowCone.visible = false; S.clearLabels();
	stopLbl.forEach((l) => l.remove?.());

	// C: the clock at Ashdod — first quarter at 17:00: still day, the Moon above the horizon.
	ui.instr('לוחצים "שעון באשדוד", ובודקים מה רואים ב-17:00.', C.experiment.clock);
	await S.anim(0.8, (k) => { W.setTheta(180 - 90 * k); show(); });
	await ui.button('שעון באשדוד');
	const clock = S.label('', [0, 2.4, 0], {cls: 'big'});
	await S.look([5.5, 9, 13], [-1.2, 0, 2.2], 1);
	await S.anim(2, (k) => { const h = 12 + 5 * k; W.setHour(h); clock.set(`${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`); });
	ins.setBg('#7aa3d6'); ins.setTitle('מאשדוד ב-17:00: עוד אור, וחצי ירח');
	S.label('אשדוד עוד בצד המואר', [0, 0, 0], {cls: 'y', anchor: W.ashdod});
	S.label('הירח מעל האופק', [0, 1.1, ORBIT], {cls: 'g'});
	ui.counter('17:00 · אשדוד עוד ביום · הירח ברבע ראשון, מעל האופק');
	await S.wait(1.5);
	await ui.button('סיימתי ←');
	ui.clear(); S.setPanel(0);
	return {pct90: 50, days90: 7.4, full: 100};
}

// ---------- 5. Reveal: the top view at first quarter, with the shadow far from the Moon.
export function reveal(S, W) {
	W.reset(); W.setTheta(90); W.shadowCone.visible = true;
	S.setView([-1, 15.5, 11.5], [-4.6, 0, 0.4]);
}

// ---------- 6. Practice views.
export async function practiceView(S, W, ui, it) {
	W.reset();
	const v = it.view;
	if (v === 'night') { W.moon.visible = false; W.ring.visible = false; W.term.visible = true; W.setHour(23); S.label('אשדוד', [0, 0, 0], {cls: 'y', anchor: W.ashdod}); await S.look([2.5, 2.4, 4.8], [0, 0.1, 0], 0.8); return true; }
	if (v === 'spin') { W.moon.visible = false; W.ring.visible = false; W.term.visible = true; await S.look([0.8, 2.4, 5.2], [0, 0.1, 0], 0.8); W.stopSpin = S.tick((dt) => { W.earth.rotation.y += dt * 0.6; }); return true; }
	const wide = () => S.look([-3.5, 30, 18], [-5.6, 0, 1], 0.8); // the card takes the left 42%
	if (v === 'quarter') { W.setTheta(90); W.insetOn(); await wide(); return true; }
	// the window would answer the question: covered until the student answers
	if (v === 'day') { W.setTheta(90); W.setHour(17); const ins = W.insetOn('מאשדוד אחר הצהריים'); ins.setBg('#7aa3d6'); ins.cover('?'); S.label('אשדוד, 17:00', [0, 0, 0], {cls: 'y', anchor: W.ashdod}); await S.look([5.5, 9, 13], [-1.2, 0, 2.2], 0.8); return true; }
	if (v === 'astronaut') { W.setTheta(0); const ins = W.insetOn('מה רואים מהירח', 'moon'); ins.cover('?'); await wide(); S.label('האסטרונאוטית כאן', [-ORBIT, 1, 0], {cls: 'y'}); return true; }
	W.badge.hidden = true;
	return false;
}

// After the answer: open the covered window (the check, seen with the student's own eyes).
export function practiceAfter(S, W) { W.ins?.cover(null); }

// ---------- 7. End: zoom out — the three bodies far apart (the next lesson: real sizes and distances).
export async function end(S, W) {
	W.reset(); W.setTheta(135);
	await S.look([-1, 15.5, 11.5], [-4.6, 0, 0.4], 0.6);
	await S.look([-6, 50, 30], [-8, 0, 0], 3);
}
