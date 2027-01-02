// The 3D stage shared by every center lesson: renderer, light, camera moves, labels, tweens, taps,
// and the red-cyan glasses (docs/center/PROGRAM.md §6: the studied object sits on the screen plane).
// A lesson's scene.js gets this object (S) and builds its world in S.scene.
import * as THREE from 'three';
import {RoomEnvironment} from '../vendor/RoomEnvironment.js';
import {OrbitControls} from '../vendor/OrbitControls.js';
import {AnaglyphEffect} from '../vendor/effects/AnaglyphEffect.js';
import {makeSky, makePost, TEX} from './real.js';

export function makeStage(host, {bg = 0x0b1450} = {}) {
	const renderer = new THREE.WebGLRenderer({antialias: true, powerPreference: 'high-performance'});
	renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
	renderer.outputColorSpace = THREE.SRGBColorSpace;
	renderer.toneMapping = THREE.ACESFilmicToneMapping;
	renderer.toneMappingExposure = 0.9;
	renderer.shadowMap.enabled = true;
	renderer.shadowMap.type = THREE.PCFSoftShadowMap;
	host.append(renderer.domElement);

	const scene = new THREE.Scene();
	// Background: a soft vertical gradient (brand navy), drawn once on a canvas.
	const grad = (top, bottom) => {
		const c = document.createElement('canvas'); c.width = 4; c.height = 256;
		const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
		gr.addColorStop(0, top); gr.addColorStop(1, bottom); g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
		const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
	};
	scene.background = grad('#1b2a80', '#070d3d');
	const pmrem = new THREE.PMREMGenerator(renderer);
	scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
	scene.environmentIntensity = 0.35;
	const hemi = new THREE.HemisphereLight(0xdfe8ff, 0x2a2440, 0.55);
	const sun = new THREE.DirectionalLight(0xfff3dd, 2.8);
	sun.position.set(6, 10, 7); sun.castShadow = true;
	sun.shadow.mapSize.set(2048, 2048);
	Object.assign(sun.shadow.camera, {left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 40});
	sun.shadow.bias = -0.0005;
	scene.add(hemi, sun);

	const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 400);
	camera.position.set(6, 5, 8);
	const target = new THREE.Vector3();
	camera.lookAt(target);

	// Labels: HTML tags pinned to 3D points (always readable, never overlapping the UI bars).
	const labelLayer = document.createElement('div');
	labelLayer.className = 'labels';
	host.append(labelLayer);
	const labels = new Set();

	// The panel (question card) takes part of the screen: the camera view shifts so the scene is never under it.
	let panel = 0, panelSide = 'left', bottom = 0, inset = null;
	const S = {THREE, scene, camera, renderer, target, sun, hemi};
	// The realistic look (js/real.js). S.real({el, az, cover, haze}) turns it on or changes the weather.
	let sky = null, post = null;
	S.real = (o = {}) => {
		if (!sky) { sky = makeSky(S); post = makePost(S, sky); if (calmUser) post.Q.blur = false; S.sky = sky; S.post = post; renderer.toneMappingExposure = 0.85; if (W > 1) post.size(W, H); }
		sky.set(o); if (S.tier == null && W > 1) setTier(tier);
	};
	S.gradient = (top, bottom) => { if (sky) return; scene.background = grad(top, bottom); };
	// Procedural wood (a table top): stripes of grain, no image files.
	S.woodTexture = (base = '#7a5c3e', rep = 2) => {
		const c = document.createElement('canvas'); c.width = 512; c.height = 512;
		const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 512, 512);
		let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
		for (let i = 0; i < 140; i++) {
			const y = rnd() * 512, a = 0.03 + rnd() * 0.07;
			g.strokeStyle = rnd() < 0.5 ? `rgba(40,24,10,${a})` : `rgba(255,230,190,${a * 0.6})`;
			g.lineWidth = 1 + rnd() * 3; g.beginPath(); g.moveTo(0, y);
			for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + Math.sin(x / 60 + i) * 3 + (rnd() - 0.5) * 2);
			g.stroke();
		}
		for (let i = 0; i < 6; i++) { g.strokeStyle = 'rgba(30,18,8,.18)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, i * 85 + 10); g.lineTo(512, i * 85 + 10); g.stroke(); }
		const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 8; return t;
	};
	// A printed label (text on a card) as a texture: for boxes, signs.
	S.textTexture = (lines, {w = 512, h = 256, bg = '#C9A36B', fg = '#3b2a14', font = 'Heebo, system-ui'} = {}) => {
		const c = document.createElement('canvas'); c.width = w; c.height = h;
		const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
		g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl';
		lines.forEach(([txt, size, y, weight = 900, color]) => { g.font = `${weight} ${size}px ${font}`; if (color) g.fillStyle = color; g.fillText(txt, w / 2, y); g.fillStyle = fg; });
		const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
	};
	let W = 1, H = 1;
	function resize() {
		W = host.clientWidth || innerWidth; H = host.clientHeight || innerHeight;
		renderer.setSize(W, H, false);
		renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
		camera.aspect = W / H;
		// Shift the picture away from the panel (sideways) and above the bottom bar and caption, so the
		// visible part is centred in the free area.
		const sx = panel > 0 && W > H ? (panelSide === 'left' ? -1 : 1) * W * panel / 2 : 0;
		// S.sheet (js/hub.js): on an upright screen the card covers the lower half, so the picture moves up.
		const low = bottom + (S.sheet && panel > 0 && W <= H ? H * 0.54 + 14 : 0), sy = Math.min(H * (S.sheet ? 0.36 : 0.22), low / 2);
		S.free = {w: (panel > 0 && W > H ? 1 - panel : 1), h: Math.max(S.sheet ? 0.17 : 0.25, 1 - (low + (S.sheet ? 84 : 0)) / H), dy: S.sheet ? -42 : 0};
		const oy = sy + S.free.dy;
		if (sx || oy) camera.setViewOffset(W, H, sx, oy, W, H); else camera.clearViewOffset();
		camera.updateProjectionMatrix(); S.onLayout?.();
		fx?.setSize(W, H); post?.size(W, H);
		placeInset();
	}
	S.setPanel = (frac, side = 'left') => { panel = frac; panelSide = side; resize(); };
	// While a finger is down the picture must not move under it: a new bar height waits for the finger to lift.
	let held = 0, waiting = null;
	S.setBottom = (px) => { if (held > 0) { waiting = px; return; } waiting = null; if (Math.abs(px - bottom) > 4) { bottom = px; resize(); } };
	renderer.domElement.addEventListener('pointerdown', () => { held = 1; });
	for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => { held = 0; if (waiting != null) S.setBottom(waiting); });
	addEventListener('resize', resize);

	// ---- Glasses: anaglyph (red-cyan). eyeSep and the screen-plane distance come from the lesson.
	let fx = null, glassesOn = false;
	S.glasses = (on, {eyeSep = 0.08, plane = 8} = {}) => {
		glassesOn = !!on;
		if (glassesOn) { fx = new AnaglyphEffect(renderer); fx.eyeSep = eyeSep; fx.planeDistance = plane; fx.setSize(W, H); } else fx = null;
	};
	S.glassesOn = () => glassesOn;

	// ---- Orbit (free look), off unless a stage turns it on.
	const orbit = new OrbitControls(camera, renderer.domElement);
	orbit.enabled = false; orbit.enableDamping = true; orbit.enablePan = false;
	orbit.minDistance = 3; orbit.maxDistance = 30; orbit.maxPolarAngle = Math.PI * 0.49;
	S.orbit = (on, {min, max} = {}) => { orbit.enabled = on; if (min) orbit.minDistance = min; if (max) orbit.maxDistance = max; orbit.target.copy(target); };
	S.orbitOn = () => orbit.enabled;
	const orbitListeners = new Set();
	orbit.addEventListener('start', () => orbitListeners.forEach((f) => f()));
	S.onOrbit = (f) => { orbitListeners.add(f); return () => orbitListeners.delete(f); };

	// ---- Tweens: S.anim(sec, t => …) resolves when done. Easing is smooth in/out.
	const tweens = new Set();
	const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
	S.ease = ease;
	S.anim = (sec, fn, {easing = ease} = {}) => new Promise((res) => {
		if (S.fast) { fn(1); return res(); }
		const tw = {t0: performance.now(), dur: sec * 1000, fn, res, easing};
		tweens.add(tw);
	});
	S.wait = (sec) => new Promise((r) => setTimeout(r, S.fast ? 0 : sec * 1000));
	S.fast = false;

	// ---- Camera move: to a position, looking at a point.
	// The newest view wins: a later look() or setView() stops an older move that is still running.
	let view = 0;
	S.look = async (pos, at = [0, 0, 0], sec = 1.4) => {
		const my = ++view;
		const p0 = camera.position.clone(), t0 = target.clone();
		const p1 = new THREE.Vector3(...pos), t1 = new THREE.Vector3(...at);
		await S.anim(sec, (k) => { if (my !== view) return; camera.position.lerpVectors(p0, p1, k); target.lerpVectors(t0, t1, k); camera.lookAt(target); });
		orbit.target.copy(target);
	};
	S.setView = (pos, at = [0, 0, 0]) => { view++; post?.cut(); camera.position.set(...pos); target.set(...at); camera.lookAt(target); orbit.target.copy(target); };

	// ---- Labels
	S.label = (html, pos, {cls = '', anchor = null} = {}) => {
		const el = document.createElement('div');
		el.className = `lbl ${cls}`; el.innerHTML = html;
		labelLayer.append(el);
		const L = {el, pos: new THREE.Vector3(...(Array.isArray(pos) ? pos : [pos.x, pos.y, pos.z])), anchor, set(h) { el.innerHTML = h; return L; }, remove() { el.remove(); labels.delete(L); }, hide(h = true) { el.style.display = h ? 'none' : ''; return L; }};
		labels.add(L);
		return L;
	};
	S.clearLabels = () => { labels.forEach((l) => l.el.remove()); labels.clear(); };
	const v = new THREE.Vector3();
	function placeLabels() {
		for (const L of labels) {
			v.copy(L.pos); if (L.anchor) L.anchor.localToWorld(v.copy(L.pos));
			v.project(camera);
			const px = (v.x * 0.5 + 0.5) * W, py = (-v.y * 0.5 + 0.5) * H, r = inset?.rect;
			// hidden behind the camera, or under the inset window (a label must not sit on the other view)
			const off = v.z > 1 || (r && px > r.x - 40 && px < r.x + r.w + 40 && py > r.y - 20 && py < r.y + r.h + 20);
			L.el.style.visibility = off ? 'hidden' : '';
			L.el.style.transform = `translate(-50%, -50%) translate(${px}px, ${py}px)`;
		}
	}

	// ---- Taps on objects: S.onTap(objects, fn(hit)) — a short tap, not a drag.
	const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
	S.pick = (ev, objects) => {
		const r = renderer.domElement.getBoundingClientRect();
		ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
		ray.setFromCamera(ndc, camera);
		return ray.intersectObjects(objects, true)[0] ?? null;
	};
	S.ray = (ev) => {
		const r = renderer.domElement.getBoundingClientRect();
		ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
		ray.setFromCamera(ndc, camera);
		return ray.ray;
	};
	S.canvas = renderer.domElement;

	// ---- Inset: a second camera drawn into a window of the same canvas ("what you see from Ashdod").
	// Flat (no glasses effect), its own background; objects on layer 1 are seen only by the main camera.
	camera.layers.enable(1);
	S.inset = (cam, {title = '', size = 0.34, bg = '#05081f', top = 96} = {}) => {
		S.insetOff();
		const el = document.createElement('div');
		el.className = 'inset';
		el.innerHTML = `<b>${title}</b><i></i>`;
		host.append(el);
		inset = {cam, size, top, el, bg: new THREE.Color(bg)};
		cam.layers.set(0);
		placeInset();
		return {el, setTitle(t) { el.querySelector('b').textContent = t; }, setBg(c) { inset.bg.set(c); }, cover(html) { el.querySelector('i').innerHTML = html ?? ''; el.classList.toggle('covered', !!html); }};
	};
	S.insetOff = () => { if (inset) { inset.el.remove(); inset = null; } };
	function placeInset() {
		if (!inset) return;
		const W = host.clientWidth, H = host.clientHeight, side = Math.round(Math.min(W, H) * inset.size);
		inset.rect = {x: W - side - 16, y: inset.top, w: side, h: side};
		Object.assign(inset.el.style, {left: `${inset.rect.x}px`, top: `${inset.rect.y}px`, width: `${side}px`, height: `${side}px`});
		inset.cam.aspect = 1; inset.cam.updateProjectionMatrix();
	}
	function drawInset() {
		const {x, y, w, h} = inset.rect, H = host.clientHeight;
		const bg = scene.background;
		scene.background = inset.bg;
		renderer.setScissorTest(true);
		renderer.setScissor(x, H - y - h, w, h); renderer.setViewport(x, H - y - h, w, h);
		renderer.render(scene, inset.cam);
		renderer.setScissorTest(false);
		renderer.setViewport(0, 0, host.clientWidth, H);
		scene.background = bg;
	}

	// ---- Per-frame hooks
	const ticks = new Set();
	S.tick = (fn) => { ticks.add(fn); return () => ticks.delete(fn); };
	// Speed is felt: the lens opens while the viewer moves, by speed relative to the distance looked at. Measured views (narrow lens) never change.
	const calmUser = matchMedia?.('(prefers-reduced-motion: reduce)').matches, was = new THREE.Vector3(); let push = 0, base = 0;
	const lens = (dt) => {
		if (base && Math.abs(camera.fov - base - push) > 0.01) { push = 0; base = 0; } // a scene chose another lens
		const sp = camera.position.distanceTo(was) / Math.max(dt, 1e-3) / Math.max(0.5, camera.position.distanceTo(target)); was.copy(camera.position);
		if (camera.fov < 15 || S.fast || calmUser) return; const want = sp > 6 ? 0 : Math.min(14, sp * 13), b = camera.fov - push, k = push + (want - push) * Math.min(1, dt * 4); if (Math.abs(k - push) < 0.005 && want === 0) { if (push) { camera.fov = b; push = base = 0; camera.updateProjectionMatrix(); } return; } push = k; base = b; camera.fov = b + k; camera.updateProjectionMatrix();
	};
	const STEPS = [[2, true, 4], [1.5, true, 4], [1.25, true, 2], [1, true, 2], [1, false, 2], [0.8, false, 0]]; let tier = 1, slow = 0, seen = 0;
	const setTier = (t) => { tier = Math.max(0, Math.min(STEPS.length - 1, t)); const [r, ao, n] = STEPS[tier]; renderer.setPixelRatio(Math.min(r, devicePixelRatio || 1)); post.Q.ao = ao; post.Q.samples = n; S.tier = tier; resize(); };
	S.setTier = setTier;
	const watch = (ms) => { if (S.fast || document.hidden || ms > 400) return; seen++; slow += ms; if (seen < 45) return; const m = slow / seen; seen = slow = 0; if (m > 27 && tier < STEPS.length - 1) setTier(tier + (m > 55 ? 2 : 1)); };
	let lastT = 0;
	const clock = new THREE.Clock();
	function frame() {
		const dt = Math.min(0.05, clock.getDelta()), now = performance.now();
		for (const tw of tweens) {
			const k = Math.min(1, (now - tw.t0) / tw.dur);
			tw.fn(tw.easing(k));
			if (k >= 1) { tweens.delete(tw); tw.res(); }
		}
		ticks.forEach((f) => f(dt));
		if (orbit.enabled) { orbit.update(); target.copy(orbit.target); }
		if (sky) { if (lastT) watch(now - lastT); lastT = now; lens(dt); TEX.uTime.value += dt; sky.tick(S.fast ? 0 : dt, camera); }
		if (fx) fx.render(scene, camera); else if (post) post.render(dt); else renderer.render(scene, camera);
		if (inset) drawInset();
		placeLabels();
		requestAnimationFrame(frame);
	}
	resize();
	requestAnimationFrame(frame);
	S.resize = resize;
	return S;
}

// Materials the lessons share. Anaglyph-safe: no pure red or cyan in the content (PROGRAM.md §6).
export const COL = {
	yellow: 0xFFC928, white: 0xFFFFFF, cream: 0xF2E6C8, lime: 0xA6E39A, grey: 0x9AA3B8, ink: 0x141a3a,
	wood: 0x8a6d4e, card: 0xC9A36B, violet: 0xB79CFF, sand: 0xE8D6A8, navy: 0x1b2a80,
};
