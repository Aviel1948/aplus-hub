// m6-scale-x2 — the 3D world: a shop counter with two chocolate cubes (2 cm and 4 cm). The student
// enlarges a cube ×2 and ×3, fills the big one with small chocolates in layers, and doubles a box two ways.
// 1 scene unit = 1 cm. Grooves on the chocolate are 1 cm apart, so face area can be counted on the cube.
import {makeKit} from '../../js/kit3d.js';

const Y = 0xFFC928, LIME = 0xA6E39A, CREAM = 0xF2E6C8, WHITE = 0xFFFFFF;
const SMALL = [-6.5, 0, -1];          // min corner of the small (2 cm) chocolate cube
const BIG = [-2.5, 0, -2];            // min corner of the big frame (grows to the right and back)

export async function setup(S, C) {
	const K = makeKit(S);
	K.table();
	S.gradient('#20307f', '#0a1240');
	const W = {K, content: C};
	W.view = (sec = 1) => S.look([9.5, 9.5, 15], [0, 2, -0.5], sec);
	S.setView([9.5, 9.5, 15], [0, 2, -0.5]);
	return W;
}

const label = (S, html, pos, cls = 'y') => S.label(html, pos, {cls});

// ---------- 1. Hook: the shop shelf, two chocolates and two price tags; a slow push in.
export async function hook(S, W) {
	const {K} = W; K.clear();
	K.add(K.choco(2, SMALL));
	K.add(K.choco(4, BIG));
	K.add(K.tag('5 ₪', [SMALL[0] + 1, 0, SMALL[2] + 3.2]));
	K.add(K.tag('10 ₪', [BIG[0] + 2, 0, BIG[2] + 5.2]));
	label(S, '2 ס"מ', [SMALL[0] + 1, 2.6, SMALL[2] + 1]);
	label(S, '4 ס"מ', [BIG[0] + 2, 4.6, BIG[2] + 2]);
	S.setView([11, 7, 17], [-1.5, 1.6, 0]);
	await S.anim(8, (t) => S.setView([11 - 2.5 * t, 7 + 1.5 * t, 17 - 4 * t], [-1.5, 1.6, 0]), {easing: (t) => t});
}

// ---------- 2. Teach (each segment rebuilds its own start).
async function sideAreaVolume(S, W) {
	const {K, THREE} = {...W, THREE: S.THREE}; K.clear();
	const c = [-1, 0, -1];
	const cube = K.add(K.choco(2, c));
	S.setView([4.6, 4.2, 6.4], [0, 0.5, 0]);
	await S.wait(0.6);
	// side
	K.add(K.bar([c[0], 0.03, c[2] + 2.02], [c[0] + 2, 0.03, c[2] + 2.02], Y, 0.06));
	label(S, 'צלע: 2 ס"מ', [0, -0.2, 1.75]);
	await S.wait(1.4);
	// face area: a lime 2×2 grid on the front face
	const face = K.add(K.flatGrid(2, 2, 1, [0, 0], {opacity: 0.85}));
	face.rotation.x = -Math.PI / 2; face.position.set(c[0], c[1], c[2] + 2.03);
	label(S, 'שטח פאה: 4 סמ"ר', [-2.2, 1, 1.2], 'g');
	await S.wait(1.6);
	// volume: the chocolate turns see-through and 8 white 1 cm cubes fill it
	await K.fade([cube], 0.18);
	for (let k = 0; k < 2; k++) for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
		K.add(K.cube(1, [c[0] + i, k, c[2] + j], WHITE, 0.55)); S.sfx?.('tok'); await S.wait(0.12);
	}
	label(S, 'נפח: 8 סמ"ק', [0, 2.7, 0], 'big');
}
async function timesTwo(S, W) {
	const {K} = W; K.clear();
	S.setView([0.01, 10, 7.5], [0, 0, 0.5]);
	// a flat square 2 → 4 (zoom), both sides marked × 2
	const sq = K.add(K.flatGrid(1, 1, 2, [-1, -1], {opacity: 0.85}));
	await S.wait(0.6);
	await S.anim(1.4, (t) => { const s = 1 + t; sq.scale.set(s, 1, s); sq.position.set(-1 * s, 0.02, -1 * s); });
	label(S, '× 2', [0, 0.1, 2.6]); label(S, '× 2', [2.6, 0.1, 0]);
	await S.wait(1.4);
	// then a cube: three arrows × 2
	K.clear();
	S.setView([9.5, 8, 12.5], [0, 1.2, 0]);
	const fr = K.add(K.frame([-1, 0, -1], [2, 2, 2]));
	await S.wait(0.5);
	await S.anim(1.4, (t) => { const s = 2 + 2 * t; fr.position.set(-s / 2, 0, -s / 2); fr.setSize([s, s, s]); });
	K.add(K.arrow([-2, 0.05, 2.25], [2.1, 0.05, 2.25]));
	K.add(K.arrow([2.25, 0.05, 2], [2.25, 0.05, -2.1]));
	K.add(K.arrow([2.25, 0, 2.25], [2.25, 4.1, 2.25]));
	label(S, 'אורך × 2', [0, -0.5, 2.8]); label(S, 'רוחב × 2', [3, -0.4, 0]); label(S, 'גובה × 2', [3.1, 2.2, 2.4]);
}
async function squareArea(S, W) {
	const {K} = W; K.clear();
	S.setView([0.01, 11, 7], [0, 0, 0.6]);
	K.add(K.flatGrid(4, 4, 1, [-2, -2], {fill: 0x2a3aa0, opacity: 0.5}));
	const tiles = [];
	const lab = label(S, '0 ריבועים קטנים', [0, 0.2, 3], 'y big');
	for (let n = 0; n < 4; n++) {
		const t = K.add(K.flatGrid(2, 2, 1, [-6, -1], {opacity: 0.9, y: 0.05}));
		t.traverse((m) => { m.renderOrder = 2; });
		const to = [-2 + 2 * (n % 2), -2 + 2 * Math.floor(n / 2)];
		await S.anim(0.6, (k) => { t.position.x = -6 + (to[0] + 6) * k; t.position.z = -1 + (to[1] + 1) * k; });
		S.sfx?.('tok'); tiles.push(t);
		lab.set(`${n + 1} ריבועים קטנים`);
	}
	lab.set('4 ריבועים קטנים בריבוע הגדול: השטח פי 4');
	label(S, 'צלע × 2 ← שטח × 4', [0, 0.2, -3], 'big');
}
async function onToVolume(S, W) {
	const {K} = W; K.clear();
	K.add(K.choco(2, SMALL));
	K.add(K.frame(BIG, [4, 4, 4]));
	W.view(0.8);
	label(S, '?', [BIG[0] + 2, 2, BIG[2] + 2], 'big');
	label(S, 'נפח = קוביות בשכבה × מספר השכבות', [-1, 5.6, -1], 'big');
}
export const teach = [sideAreaVolume, timesTwo, squareArea, onToVolume];

// ---------- 3. Predict: the small cube and the empty big frame (nothing counted yet).
export async function predictView(S, W) {
	const {K} = W; K.clear();
	K.add(K.choco(2, SMALL));
	K.add(K.frame(BIG, [4, 4, 4]));
	label(S, '2 ס"מ', [SMALL[0] + 1, 2.6, SMALL[2] + 1]);
	label(S, '4 ס"מ', [BIG[0] + 2, 4.6, BIG[2] + 2]);
	await W.view(0.8);
}

// The live table: side, face area, surface area, volume, and "פי" against the small cube.
const table = (f) => {
	const s = 2 * f, row = (name, v, u, x) => `<span class="cell"><b>${name}</b><span class="num">${v}</span> ${u}${f > 1 ? ` <em>פי ${x}</em>` : ''}</span>`;
	return `<span class="tbl">${row('צלע', s, 'ס"מ', f)}${row('שטח פאה', s * s, 'סמ"ר', f * f)}${row('שטח פנים', 6 * s * s, 'סמ"ר', f * f)}${row('נפח', s ** 3, 'סמ"ק', f ** 3)}</span>`;
};

// ---------- 4. Experiment: enlarge ×2, fill in layers; ×3, fill; then a box doubled two ways.
export async function experiment(S, W, ui) {
	const {K} = W; const C = W.content; K.clear();
	K.add(K.choco(2, SMALL));
	label(S, 'קטנה: 2 ס"מ', [SMALL[0] + 1, 2.6, SMALL[2] + 1]);
	const fr = K.add(K.frame(BIG, [2, 2, 2], Y, 0.05));
	S.look([12, 11, 18], [0, 2.4, 0], 0.8);
	let f = 1, shown = 1, filled = [];
	const setF = async (v) => {
		const from = shown; shown = v;
		filled.forEach((m) => m.parent?.remove(m)); filled = [];
		await S.anim(0.6, (t) => { const s = 2 * (from + (v - from) * t); fr.setSize([s, s, s]); });
		ui.counter(table(v));
	};

	const grow = async (target, text, spoken) => {
		ui.instr(text, spoken);
		ui.counter(table(f));
		let res; const reached = new Promise((r) => { res = r; });
		const sl = ui.slider({label: 'הגדלה', min: 1, max: 3, step: 1, value: f, fmt: (v) => `× ${v}`, onInput: (v) => { if (v !== f) { f = v; setF(v); } if (v === target) res(); }});
		if (ui.fast) sl.set(target);
		await reached; await S.wait(0.7);
		sl.remove();
	};
	const fillLayers = async (n) => {
		ui.instr(`לוחצים "שכבה" עד שהקובייה הגדולה מלאה.`, C.experiment.layer);
		let layers = 0, busy = false, queued = 0;
		const count = () => ui.counter(`${table(n)}<span class="big-count">${layers} שכבות × ${n * n} = <b class="num">${layers * n * n}</b> קוביות קטנות</span>`);
		count();
		await new Promise((res) => {
			const layer = async () => {
				if (layers + queued >= n) return;
				if (busy) { queued++; return; }
				busy = true;
				const k = layers;
				const made = [];
				for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
					const m = K.add(K.choco(2, [BIG[0] + 2 * i, 2 * k + 3, BIG[2] + 2 * j], (i + j + k) % 2 ? '#7A4A28' : '#C99A6B'));
					made.push(m); filled.push(m);
				}
				await S.anim(0.45, (t) => made.forEach((m) => { m.position.y = 2 * k + 1 + 3 * (1 - t) ** 2; }));
				S.sfx?.('tok');
				layers++; count(); busy = false;
				if (queued) { queued--; return layer(); }
				if (layers >= n) { btn.remove(); res(); }
			};
			const btn = ui.action('שכבה', layer);
			if (ui.fast) (async () => { while (layers < n) await layer(); })();
		});
		S.sfx?.('good');
		await S.wait(1.2);
	};

	await grow(2, 'גוררים את הפס עד "× 2". מסתכלים איך כל מספר גדל.', C.experiment.grow);
	await fillLayers(2);
	ui.instr('8 קוביות קטנות בגדולה. לוחצים "ממשיכים".', {s: 'שתי שכבות של 4: 8 קוביות קטנות. פי 8.'});
	await ui.button('ממשיכים ←');
	ui.clear();
	S.look([7, 13, 22], [-1, 2.6, 0], 0.8);
	await grow(3, 'גוררים את הפס עד "× 3".', C.experiment.grow3);
	await fillLayers(3);
	ui.instr('27 קוביות קטנות. לוחצים "ממשיכים".', {s: 'שלוש שכבות של 9: 27 קוביות קטנות. פי 27.'});
	await ui.button('ממשיכים ←');
	ui.clear();

	// The box 3 × 2 × 1 of 1 cm cubes, doubled two ways.
	K.clear();
	const build = (l, w, h, x0, z0, color) => { const g = new S.THREE.Group(); for (let k = 0; k < h; k++) for (let j = 0; j < w; j++) for (let i = 0; i < l; i++) g.add(K.cube(1, [x0 + i, k, z0 + j], color)); return K.add(g); };
	build(3, 2, 1, -7.5, 0, CREAM);
	label(S, '3 × 2 × 1 = 6 סמ"ק', [-6, 1.6, 1.2]);
	S.look([4, 12, 16], [0, 1, 0.5], 0.8);
	ui.instr('לוחצים על שני הכפתורים, ובודקים מה קורה לנפח.', C.experiment.box);
	const done = {all: false, one: false};
	let groupAll = null, groupOne = null;
	await new Promise((res) => {
		const check = () => { ui.counter(`${done.all ? 'בכל הצלעות: 6 × 4 × 2 = <b class="num">48</b> סמ"ק, פי 8' : ''}${done.all && done.one ? ' · ' : ''}${done.one ? 'רק באורך: 6 × 2 × 1 = <b class="num">12</b> סמ"ק, פי 2' : ''}`); if (done.all && done.one) res(); };
		const bAll = ui.action('פי 2 בכל הצלעות', async () => {
			if (done.all) return; bAll.disabled = true;
			groupAll = build(6, 4, 2, -2.5, -3, CREAM);
			await S.anim(0.5, (t) => groupAll.scale.setScalar(0.3 + 0.7 * t)); S.sfx?.('tok');
			label(S, '6 × 4 × 2 = 48 סמ"ק · פי 8', [0.5, 2.8, -1]);
			done.all = true; check();
		});
		const bOne = ui.action('פי 2 רק באורך', async () => {
			if (done.one) return; bOne.disabled = true;
			groupOne = build(6, 2, 1, -2.5, 2.5, LIME);
			await S.anim(0.5, (t) => groupOne.scale.setScalar(0.3 + 0.7 * t)); S.sfx?.('tok');
			label(S, '6 × 2 × 1 = 12 סמ"ק · פי 2', [0.5, 1.6, 4.9], 'g');
			done.one = true; check();
		});
		if (ui.fast) { bAll.click(); setTimeout(() => bOne.click(), 30); }
	});
	await S.wait(0.8);
	await ui.button('סיימתי ←');
	ui.clear();
	return {x2: 8, x3: 27, all: 48, one: 12};
}

// ---------- 5. Reveal: the big cube, see-through, with its 8 small chocolates and three × 2 arrows.
export function reveal(S, W) {
	const {K} = W; K.clear();
	const g = new S.THREE.Group(); K.add(g);
	for (let k = 0; k < 2; k++) for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) g.add(K.choco(2, [-2 + 2 * i, 2 * k, -2 + 2 * j], (i + j + k) % 2 ? '#8B5A33' : '#C99A6B'));
	g.add(K.frame([-2.05, 0, -2.05], [4.1, 4.1, 4.1], Y, 0.05));
	g.add(K.arrow([-2, 0.05, 2.4], [2.1, 0.05, 2.4])); g.add(K.arrow([2.4, 0.05, 2], [2.4, 0.05, -2.1])); g.add(K.arrow([2.4, 0, 2.4], [2.4, 4.2, 2.4]));
	S.setView([8, 7, 10], [0, 2, 0]);
	W.stopSpin = S.tick((dt) => { g.rotation.y += dt * 0.35; });
}

// ---------- 6. Practice: only the ORIGINAL shape (never the enlarged one before the answer).
export async function practiceView(S, W, ui, it) {
	W.stopSpin?.(); W.stopSpin = null;
	const {K} = W; K.clear();
	if (it.square) {
		const n = it.square;
		K.add(K.flatGrid(n, n, 1, [-n / 2, -n / 2]));
		label(S, `${n} ס"מ`, [0, 0.1, n / 2 + 0.6]);
		await S.look([0.01, 8.5, 5.5], [0, 0, 0.4], 0.8);
		return true;
	}
	if (it.cube) {
		K.add(K.cube(1, [-0.5, 0, -0.5], CREAM));
		label(S, '1 ס"מ', [0, -0.3, 0.9]);
		await S.look([2.6, 2.4, 3.6], [0, 0.5, 0], 0.8);
		return true;
	}
	if (it.dims) {
		const [l, w, h] = it.dims;
		const g = new S.THREE.Group();
		for (let k = 0; k < h; k++) for (let j = 0; j < w; j++) for (let i = 0; i < l; i++) g.add(K.cube(1, [i - l / 2, k, j - w / 2], CREAM));
		K.add(g);
		label(S, `${l} ס"מ`, [0, -0.4, w / 2 + 0.6]); label(S, `${w} ס"מ`, [l / 2 + 0.7, -0.3, 0]); label(S, `${h} ס"מ`, [l / 2 + 0.8, h / 2, w / 2 + 0.2]);
		const m = Math.max(l, w, h);
		await S.look([m * 1.3 + 2, m * 1.2 + 2, m * 1.7 + 3], [0, h / 2, 0], 0.8);
		return true;
	}
	if (it.clay) {
		const {THREE} = S;
		const mat = new THREE.MeshStandardMaterial({color: 0xBFA58A, roughness: 0.9});
		const g = new THREE.Group();
		const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.75, 1, 8, 20), mat); body.position.y = 1.25; g.add(body);
		const head = new THREE.Mesh(new THREE.SphereGeometry(0.6, 24, 16), mat); head.position.y = 2.75; g.add(head);
		for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.8, 6, 12), mat); a.position.set(0.9 * s, 1.5, 0); a.rotation.z = 0.6 * s; g.add(a); }
		g.traverse((m) => { m.castShadow = true; });
		K.add(g);
		label(S, '2 ק"ג חימר', [0, 3.8, 0]);
		await S.look([3.5, 3.5, 6], [0, 1.6, 0], 0.8);
		return true;
	}
	return false;
}

// ---------- 7. End: the 8 chocolates, then a party hat and a can (the next lesson: other solids).
export async function end(S, W) {
	W.stopSpin?.(); const {K} = W; K.clear();
	const {THREE} = S;
	for (let k = 0; k < 2; k++) for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) K.add(K.choco(2, [-2 + 2 * i, 2 * k, -2 + 2 * j]));
	S.setView([9, 7, 12], [0, 2, 0]);
	await S.wait(1);
	const hat = K.add(new THREE.Mesh(new THREE.ConeGeometry(1.4, 3.2, 40, 1, true), new THREE.MeshStandardMaterial({color: 0xB79CFF, side: THREE.DoubleSide, roughness: 0.7})));
	hat.position.set(-5, 1.6, 1);
	const can = K.add(new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 2.8, 40), new THREE.MeshStandardMaterial({color: 0xFFC928, metalness: 0.4, roughness: 0.4})));
	can.position.set(5, 1.4, 1);
	await S.anim(0.8, (t) => { hat.scale.setScalar(t); can.scale.setScalar(t); });
}
