// h8-mean-pull: a clean-up day on a river bank. Crates and people: 1 unit = 1 m. The beam: 1 unit = 1 step of the number line.
// The beam obeys its data: torque = sum of (value − support) over the real sacks, and the heavier side goes down until it touches the ground.
// Yellow = support = mean, green = median, orange = the far value, blue = all the other values.
import {makeKit, C as COL} from '../../js/kit.js';
const DATA = [2, 3, 3, 4, 28], SACK = COL.blue, FAR = COL.orange, Y0 = 3.6, TH = 1.3, DEG = Math.PI / 180;
export async function setup(S) {
	await Promise.all([700, 800, 900].map((w) => document.fonts.load(`${w} 40px Heebo`, 'אב12').catch(() => {})));
	const K = makeKit(S), {THREE} = S, W = {K, S, off: []};
	const start0 = K.start, front0 = K.front; K.start = () => { W.off.forEach((f) => f()); W.off = []; S.camera.near = 0.5; start0(); }; K.front = (b, o) => { S.camera.near = 60; return front0(b, o); };
	const sunFor = (r, p) => { Object.assign(S.sun.shadow.camera, {left: -r, right: r, top: r, bottom: -r, far: r * 5}); S.sun.shadow.camera.updateProjectionMatrix(); S.sun.position.set(...p); };
	// k: how large the scenery is. front: straight view, so the ground gets a cut face.
	W.room = ({k = 1, front = false, x = 0} = {}) => { K.start(); const g = K.group([x, 0, 0]); g.scale.setScalar(k); const add = (m) => g.attach(m);
		const gr = K.ground(0xa5c884, 900); gr.position.x = x; const river = K.mesh(new THREE.PlaneGeometry(500, 7), K.mat(0x86c3dc, {roughness: 0.35}), [0, 0.02, -13], {parent: g, shadow: false}); river.rotation.x = -Math.PI / 2; const bank = K.mesh(new THREE.PlaneGeometry(500, 9), K.mat(0xd9c79a, {roughness: 1}), [0, 0.01, -12.6], {parent: g, shadow: false}); bank.rotation.x = -Math.PI / 2;
		for (const [px, pz, r, c] of [[-40, -70, 20, 0x8fbb93], [6, -82, 27, 0x9cc69d], [46, -74, 23, 0x88b58e]]) { const m = K.mesh(new THREE.SphereGeometry(r, 40, 20), K.mat(c, {roughness: 1}), [px, -r * 0.6, pz], {parent: g, shadow: false}); m.scale.set(1.5, 1, 0.6); }
		if (!front) for (const [px, pz, s] of [[-9, -18.5, 2.3], [-5.5, -20, 2.8], [-14, -19, 2.6], [8.5, -18.6, 2.5], [12.5, -20, 2.9], [17, -19, 2.3], [2.5, -22, 2.4]]) add(Object.assign(K.tree(px, pz, s, pz % 2 ? 0x6fa070 : 0x86b27a)));
		if (front) { K.box([900, 60, 0.2], 0xa98a5d, [x, -30.3, 6], {shadow: false}); K.box([900, 0.5, 0.3], 0x86b268, [x, -0.25, 6], {shadow: false}); sunFor(26, [x - 12, 30, 34]); } else sunFor(8, [-5, 11, 9]); return g; };
	// Real 1.5-litre bottles in a real crate (80 × 50 cm, 8 × 4 places).
	W.crate = (n, x, z = 0) => { const g = K.group([x, 0, z]), c = 0x9a7247; g.n = n; K.box([0.86, 0.03, 0.5], c, [0, 0.03, 0], {parent: g}); for (const s of [-1, 1]) { K.box([0.86, 0.17, 0.025], 0xb98d5b, [0, 0.11, s * 0.25], {parent: g}); K.box([0.025, 0.17, 0.5], 0xb98d5b, [s * 0.43, 0.11, 0], {parent: g}); } g.bottles = Array.from({length: n}, (_, i) => { const b = new THREE.Group(); b.position.set(-0.35 + (i % 8) * 0.1, 0.05, 0.16 - Math.floor(i / 8) * 0.107); g.add(b); const m = new THREE.MeshStandardMaterial({color: [0x9fd6c9, 0xa9cdea, 0xc5e3b4][i % 3], transparent: true, opacity: 0.85, roughness: 0.25}); K.cyl(0.043, 0.22, m, [0, 0.11, 0], {parent: b}); K.cyl(0.043, 0.06, m, [0, 0.25, 0], {parent: b, r2: 0.016}); K.cyl(0.018, 0.025, [0x2f7fe0, 0xffffff, 0x2f9e6b][i % 3], [0, 0.29, 0], {parent: b}); return b; });
		g.cover = K.box([0.92, 0.42, 0.58], 0x6f7f9c, [0, 0.24, 0], {parent: g}); g.open = async () => { g.opened = true; const q = g.cover; await S.anim(0.5, (t) => { q.position.y = 0.24 + 1.2 * t; q.rotation.x = -0.9 * t; }); q.visible = false; g.num = K.label(`${n}`, [x, 0.62, z + 0.1], n > 20 ? 'y big' : 'big'); S.sfx('tok'); }; return g; };
	W.friends = () => { W.room(); W.crates = DATA.map((n, i) => W.crate(n, (i - 2) * 1.35, 0.55)); W.people = DATA.map((n, i) => { const p = K.person((i - 2) * 1.35, -0.35, [1.55, 1.62, 1.5, 1.66, 1.58][i], [0x5b8dc9, 0x6aa88f, 0x8a7fc0, 0x5fa3b8, COL.orange][i], [0xd9a07a, 0xb97c55, 0xe3b08c, 0x8f5d3f, 0xd0966d][i]); return p; }); K.box([0.09, 2.5, 0.09], 0x8a6242, [-4.75, 1.25, -0.9]); W.sign = K.sign('ממוצע: 8 בקבוקים', [-4.75, 2.2, -0.83], {w: 2.9, hh: 0.8, size: 92}); K.fit([[-6.2, 0, -0.9], [3.4, 2.6, 1.1]], {dir: [0.05, 0.3, 1], pad: 0.96}); };
	// The number beam. p = where the support stands; value v sits exactly at x = v when the beam is level.
	W.beam = (data, {p = 15, len = 30, far = data.length - 1, few = innerWidth < 720, print = []} = {}) => {
		const mark = few ? new Set([...data, ...print]) : null; // few: big numbers only under the sacks and at every 5
		const g = K.group([p, Y0, 0]); g.p = p; g.th = 0; g.data = [...data]; const body = g.body = new THREE.Group(); g.add(body); body.position.x = -p;
		const cv = document.createElement('canvas'); cv.width = 2048; cv.height = Math.round(2048 * TH / (len + 2)); const c = cv.getContext('2d'), u = 2048 / (len + 2); c.fillStyle = '#efd9ae'; c.fillRect(0, 0, 2048, cv.height); c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'ltr'; c.fillStyle = '#17223f'; for (let v = 0; v <= len; v++) { const five = v % 5 === 0; c.fillRect((v + 1) * u - (five ? 2.5 : 1.5), 0, five ? 5 : 3, five ? 20 : 14); if (few && !mark.has(v) && (!five || [...mark].some((q) => Math.abs(q - v) < 2))) continue; c.font = `${five || few ? 900 : 700} ${u * (few ? 0.86 : five ? 0.72 : 0.56)}px Heebo, system-ui`; c.fillText(v, (v + 1) * u, cv.height * 0.64); }
		const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; g.plank = K.box([len + 2, TH, 1.6], 0xd7ad72, [len / 2, TH / 2, 0], {parent: body}); K.mesh(new THREE.PlaneGeometry(len + 2, TH), new THREE.MeshBasicMaterial({map: tx, toneMapped: false}), [len / 2, TH / 2, 0.82], {parent: body, shadow: false});
		g.sacks = data.map((v, i) => { const s = new THREE.Group(); body.add(s); s.v = v; s.skin = K.mesh(K.roundGeo(0.92, 0.96, 1.1, 0.2), i === far ? FAR : SACK, [0, 0.48, 0], {parent: s}); const tie = K.cyl(0.14, 0.16, 0x17223f, [0, 1.0, 0], {parent: s}); tie.scale.z = 1.4; return s; });
		g.lay = () => { const n = {}; g.sacks.forEach((s, i) => { s.v = g.data[i]; const k = Math.round(s.v * 10); n[k] = (n[k] ?? 0) + 1; s.level = n[k] - 1; s.position.set(s.v, TH + s.level * 1.12, 0); }); g.flag?.place(); }; g.lay();
		// Support: a yellow wedge, its tip exactly under the beam.
		g.wedge = K.group([p, 0, 0]); const w = K.poly([[-1.5, 0], [1.5, 0], [0, Y0]], K.mat(COL.yellow), {depth: 1.8, z: -0.9}); K.kept.pop(); g.wedge.add(w); K.box([3.6, 0.35, 2.4], 0xb98420, [0, 0.17, 0], {parent: g.wedge});
		g.torque = () => g.sacks.reduce((a, s) => a + (s.v - g.p), 0); // equal sacks: each pulls with its signed distance
		g.target = () => { const t = g.torque(), arm = t > 0 ? len + 1 - g.p : g.p + 1, lim = Math.asin(Math.min(0.5, Y0 / arm)); return -Math.sign(t) * Math.min(lim, Math.abs(t) * 0.9 * DEG); };
		g.pose = () => { body.rotation.z = 0; g.rotation.z = g.th; }; g.settle = () => { g.th = g.target(); g.pose(); };
		g.support = (q) => { g.p = q; g.position.x = q; body.position.x = -q; g.wedge.position.x = q; if (S.fast) g.settle(); }; g.move = (i, v) => { g.data[i] = v; g.lay(); if (S.fast) g.settle(); }; g.mean = () => g.data.reduce((a, b) => a + b, 0) / g.data.length; g.settle();
		let on = true; W.off.push(S.tick((dt) => { if (!on) return; const t = g.target(); if (Math.abs(t - g.th) < 1e-5) { g.th = t; } else g.th += (t - g.th) * Math.min(1, (dt || 0.016) * 4.5); g.pose(); })); g.freeze = () => { on = false; }; g.level = () => Math.abs(g.torque()) < 1e-6;
		g.tag = (i, t, cls = 'plain') => { const s = g.sacks[i]; return S.label(t, [0, 1.75, 0], {cls, anchor: s}); };
		// Green flag on the middle sack in order.
		g.addFlag = (text = null) => { const f = new THREE.Group(); K.cyl(0.07, 3, COL.ink, [0, 1.5, 0], {parent: f}); K.box([1.9, 1, 0.08], COL.green, [0.95, 2.5, 0], {parent: f}); body.add(f); f.place = () => { const o = [...g.sacks].sort((a, b) => a.v - b.v || a.level - b.level), m = o[Math.floor((o.length - 1) / 2)], top = g.sacks.filter((s) => s.v === m.v).length; f.v = m.v; f.position.set(m.v, TH + top * 1.12, -0.3); }; g.flag = f; f.place(); if (text) f.label = S.label(text, [0.9, 3.75, 0], {cls: '', anchor: f}), green(f.label); return f; };
		return g; };
	W.bcam = ({top = 10, ...o} = {}) => K.front([[-1.4, -0.6, 0], [31.4, top, 0]], {pad: 0.95, ...o});
	return W;
}
const green = (l) => { l.el.style.cssText += ';background:#23784f;color:#fff;font-weight:900'; return l; };
const num = (v) => (Math.abs(v - Math.round(v)) < 1e-9 ? `${Math.round(v)}` : v.toFixed(1));
export function cover(S, W) { W.room({k: 3.2, front: false}); S.sun.position.set(0, 30, 30); Object.assign(S.sun.shadow.camera, {left: -24, right: 24, top: 24, bottom: -24, far: 90}); S.sun.shadow.camera.updateProjectionMatrix(); W.b = W.beam(DATA, {p: 8}); W.K.fit([[-1, 0, -1], [31, 9, 1]], {dir: [-1.15, 0.34, 1], pad: 0.99}); }
export async function hook(S, W) { W.friends(); const {K} = W; W.sign.scale.setScalar(0.001); await S.wait(5); await S.anim(0.6, (t) => W.sign.scale.setScalar(Math.max(0.001, t))); S.sfx('tok'); await S.wait(3.6); for (const c of W.crates) { await S.anim(0.25, (t) => { c.cover.position.y = 0.24 + 0.1 * Math.sin(Math.PI * t); }); } K.label('?', [0, 0.72, 0.9], 'y big'); await S.wait(0.5); }
export async function lab(S, W, ui) {
	const {K, C} = W; W.friends(); ui.instr(C.lab.open.t, C.lab.open); const openOne = async (c) => { if (c.opened) return; c.opened = true; await c.open(); };
	let stop = ui.tap(() => W.crates.filter((c) => !c.opened), openOne); await ui.until(() => W.crates.every((c) => c.num), async () => { for (const c of W.crates) await openOne(c); }); stop(); S.sfx('good'); ui.instr(C.lab.open2.t, C.lab.open2); await ui.button('שמים על קורה');
	// Slide the support until the beam is level.
	W.room({k: 3.2, front: true, x: 15}); const b = W.b = W.beam(DATA, {p: 15}); W.bcam(); ui.instr(C.lab.hold.t, C.lab.hold); const tg = [0, 2, 3, 4].map((i) => b.tag(i, `${DATA[i]}`));
	const sides = () => { const L = DATA.filter((v) => v < b.p).reduce((a, v) => a + b.p - v, 0), R = DATA.filter((v) => v > b.p).reduce((a, v) => a + v - b.p, 0); ui.read([['התמיכה על', `${b.p}`], ['מרחקים משמאל', `${L}`, L === R], ['מרחקים מימין', `${R}`, L === R]]); }; sides();
	const grab = K.box([6.5, 5.6, 2], new S.THREE.MeshBasicMaterial({visible: false}), [15, 2, 2]); let hold = false, dx = 0, ar = K.add(K.arrow([12.6, 1.6, 2], [9.4, 1.6, 2], COL.ink, 0.13)); const unar = () => { if (ar) { K.drop(ar); ar = null; } };
	const sup = (q) => { q = Math.max(2, Math.min(28, Math.round(q))); if (q === b.p) return; b.support(q); grab.position.x = q; S.sfx('tok'); sides(); };
	stop = ui.drag([grab], {normal: [0, 0, 1], start: (_, p) => { hold = true; dx = b.p - (p?.x ?? b.p); unar(); }, on: (p) => sup(p.x + dx), end: () => { hold = false; }}); await ui.until(() => b.level() && !hold, () => { unar(); sup(8); }); stop(); K.drop(grab); S.sfx('good'); W.mean = K.label('ממוצע 8', [8, 1.5, 2], 'y'); W.mean.el.style.border = '2px solid #17223f'; await S.wait(0.8);
	// The middle sack in order.
	ui.instr(C.lab.mid.t, C.lab.mid); let found = false; stop = ui.tap(() => b.sacks, (s) => { if (s.v === 3) { found = true; } else { S.sfx('bad'); ui.instr(C.lab.no.t, C.lab.no); } }); await ui.until(() => found, () => { found = true; }); stop(); tg.forEach((t) => t.remove()); b.addFlag('חציון 3'); S.sfx('good'); await S.wait(1);
	// Pull the far sack in: the support follows the mean, the flag stays.
	ui.instr(C.lab.far.t, C.lab.far); const show = () => { const m = b.mean(); W.mean.set(`ממוצע ${num(m)}`); W.mean.pos.x = m; ui.read([['השק הכתום', `${b.data[4]}`], ['ממוצע', num(m), m === 5], ['חציון', `${b.flag.v}`]]); }; show();
	const big = K.box([4.4, 4.4, 2], new S.THREE.MeshBasicMaterial({visible: false}), [28, Y0 + TH + 0.6, 2]); ar = K.add(K.arrow([26.8, 8.4, 2], [23.6, 8.4, 2], COL.ink, 0.13)); const far = (v) => { v = Math.max(8, Math.min(30, Math.round(v))); if (v === b.data[4]) return; b.move(4, v); b.support(b.mean()); big.position.x = v; S.sfx('tok'); show(); };
	stop = ui.drag([big, b.sacks[4]], {normal: [0, 0, 1], start: (_, p) => { hold = true; dx = b.data[4] - (p?.x ?? b.data[4]); unar(); }, on: (p) => far(p.x + dx), end: () => { hold = false; }}); await ui.until(() => b.data[4] === 13 && !hold, () => { unar(); far(13); }); stop(); K.drop(big); S.sfx('good'); ui.instr(C.lab.done.t, C.lab.done); await ui.button('מה גילינו?');
}
// 1: the distances from 8, one bar for every sack; both sides add up to 20.
async function balance(S, W) {
	const {K} = W; W.room({k: 3.2, front: true, x: 15}); const b = W.b = W.beam(DATA, {p: 8}), P = 8; W.bcam({top: 14.2}); W.K.label('8', [8, 1.5, 2], 'y big'); await S.wait(2.8); W.bars = []; const y0 = Y0 + TH + 3.1;
	for (const [k, i] of [0, 1, 2, 3].entries()) { const y = y0 + k * 1.35, bar = K.add(K.arrow([P, y, 1], [DATA[i], y, 1], SACK, 0.13)); W.bars.push([DATA[i], P]); bar.v = DATA[i] - P; K.label(`${P - DATA[i]}`, [(P + DATA[i]) / 2, y + 0.06, 1.4], '').el.style.cssText += ';font-size:clamp(11px,1.8vw,20px);padding:0 7px'; S.sfx('tok'); await S.wait(0.95); }
	K.dash([P, Y0 + TH, 0.9], [P, y0 + 5.4, 0.9], COL.ink, 0.05, 16); await S.wait(0.5); K.label('ביחד 20', [4.6, y0 + 5.9, 1.4], 'big'); await S.wait(1.4); K.add(K.arrow([P, y0, 1], [28, y0, 1], FAR, 0.16)); K.label('20', [18, y0 + 0.1, 1.4], 'big'); S.sfx('tok'); await S.wait(3); K.label(K.ltr('6 + 5 + 5 + 4 = 20'), [19, y0 + 4.2, 1.4], 'y big');
}
// 2: in order, pairs leave from the two ends.
const line = (W, nums, y, {far = true} = {}) => { const {K} = W, n = nums.length; return nums.map((v, i) => { const g = K.group([(i - (n - 1) / 2) * 2.6, y, 0]); g.v = v; g.skin = K.mesh(K.roundGeo(1.7, 1.7, 1.4, 0.3), far && i === n - 1 ? FAR : SACK, [0, 0.85, 0], {parent: g}); g.tag = W.S.label(`${v}`, [0, 0.85, 0.9], {cls: 'big', anchor: g}); return g; }); };
const leave = (S, a, b) => S.anim(0.7, (t) => { a.position.y = a.y0 + 1.6 * t; b.position.y = b.y0 + 1.6 * t; [a, b].forEach((g) => { g.scale.setScalar(1 - 0.45 * t); }); });
async function middle(S, W) {
	const {K} = W; W.room({k: 1.4, front: true}); K.box([17.5, 0.5, 2.6], 0xb98d5b, [0, 5, -0.2]); K.box([17.5, 0.5, 2.6], 0xb98d5b, [0, 0.25, -0.2]); for (const s of [-1, 1]) K.box([0.4, 5.3, 2.4], 0x9a7247, [s * 8.6, 2.65, -0.3]); K.front([[-8.8, -1.4, 0], [8.8, 10.2, 0]], {pad: 0.95}); const a = line(W, DATA, 5.25); a.forEach((g) => { g.y0 = 5.25; }); W.row = a; await S.wait(2.2); await leave(S, a[0], a[4]); S.sfx('tok'); await S.wait(0.5); await leave(S, a[1], a[3]); S.sfx('tok'); a[2].skin.material.color.set(COL.green); green(K.label('חציון 3', [0, 8.5, 0.5], 'big')); await S.wait(3); a[4].tag.set('100'); a[4].tag.el.style.background = '#ffe3c6'; S.sfx('tok'); await S.wait(4.2);
	const e = line(W, [2, 3, 3, 5, 9, 28], 0.5); e.forEach((g) => { g.y0 = 0.5; }); W.even = e; await S.wait(1.2); await leave(S, e[0], e[5]); await leave(S, e[1], e[4]); [e[2], e[3]].forEach((g) => g.skin.material.color.set(COL.green)); S.sfx('tok'); green(K.label(K.ltr('(3 + 5) : 2 = 4'), [0, 3.6, 0.5], 'big'));
}
// 3: the value that repeats, and the whole width of the data.
async function spread(S, W) {
	const {K} = W; W.room({k: 3.2, front: true, x: 15}); const b = W.b = W.beam(DATA, {p: 8}); W.bcam({top: 11}); await S.wait(3); [1, 2].forEach((i) => b.sacks[i].skin.material.color.set(COL.violet)); const l = K.label('שכיח 3', [3, Y0 + TH + 3.1, 1], 'big'); l.el.style.cssText += ';background:#8a63d2;color:#fff'; S.sfx('tok'); await S.wait(4.6); const y = Y0 + TH + 4.9; W.rng = K.dim([2, y, 1], [28, y, 1], '', {r: 0.12, tick: 0.5}); W.rng.label.remove(); K.label(K.ltr('28 − 2 = 26'), [15, y + 1.1, 1], 'y big'); K.dash([2, Y0 + TH + 1.2, 1], [2, y, 1], COL.ink, 0.05, 8); K.dash([28, Y0 + TH + 1.2, 1], [28, y, 1], COL.ink, 0.05, 8); K.label('טווח 26', [15, y - 1.1, 1], ''); S.sfx('tok');
}
export const teach = [balance, middle, spread];
const stand = (W, data, p, o) => { W.room({k: 3.2, front: true, x: 15}); W.b = W.beam(data, {p, few: true, ...o}); W.bcam({top: 9}); return W.b; };
export function notes(S, W) { const b = stand(W, DATA, 8); b.addFlag('חציון 3'); W.K.label('ממוצע 8', [8, 1.5, 2], 'y'); }
export function example(S, W) { stand(W, [3, 4, 5, 5, 28], 9); W.K.label('ממוצע 9', [9, 1.5, 2], 'y'); }
export function view(S, W, ui, it) { W.done = false; if (it.see === 'bus') { example(S, W); return true; } if (it.see === 'hold') { stand(W, [4, 6, 7, 23], 15, {print: []}); return true; } if (it.see === 'move') { const b = stand(W, [5, 6, 6, 7, 16], 8, {print: [26]}); b.addFlag('חציון 6'); W.m = W.K.label('ממוצע 8', [8, 1.5, 2], 'y'); return true; } return false; }
// A wrong place for the support: the beam really tips over from there.
export function wrong(S, W, ui, it, value) { if (it.flat) return; if (it.see === 'hold') { const v = parseFloat(value?.[0]); if (v >= 1 && v <= 29) W.b.support(v); return; } return hint(S, W, ui, it); }
export function hint(S, W, ui, it) { if (it.flat || W.done) return; const b = W.b; if (it.see === 'move') { if (!W.far) { W.K.add(W.K.arrow([17, Y0 + TH + 2.8, 1], [25.5, Y0 + TH + 2.8, 1], FAR, 0.13)); } return; } if (it.see === 'bus') { [b.sacks[0], b.sacks[4]].forEach((s) => s.skin.material.color.set(COL.grey)); } }
export async function after(S, W, ui, it) {
	if (it.flat || W.done) return; W.done = true; const b = W.b, {K} = W; if (it.see === 'hold') { b.support(10); K.label('ממוצע 10', [10, 1.5, 2], 'y'); return; } if (it.see === 'bus') { b.addFlag('חציון 5'); return; }
	await S.anim(1.6, (t) => { const v = 16 + 10 * t; b.move(4, v); b.support(b.mean()); W.m.pos.x = b.p; W.m.set(`ממוצע ${num(Math.round(b.mean() * 10) / 10)}`); }); b.move(4, 26); b.support(b.mean());
}
export function end(S, W) { cover(S, W); }
export function probe(S, W) {
	const {K} = W, r = [], wx = (o) => { o.updateWorldMatrix(true, false); return o.getWorldPosition(new S.THREE.Vector3()).x; }, moment = (b) => +b.sacks.reduce((a, s) => a + wx(s) - wx(b.wedge), 0).toFixed(3);
	W.friends(); r.push(['bottles in all', W.crates.reduce((a, c) => a + c.bottles.length, 0), 40], ['crates with 8 or more', W.crates.filter((c) => c.bottles.length >= 8).length, 1]);
	let b = stand(W, DATA, 8); r.push(['level at 8', +b.rotation.z.toFixed(6), 0], ['moment at 8, from the sacks', moment(b), 0], ['left distances', +b.sacks.filter((s) => wx(s) < 8).reduce((a, s) => a + 8 - wx(s), 0).toFixed(3), 20], ['right distance', +(wx(b.sacks[4]) - 8).toFixed(3), 20]); b.support(7); b.settle(); r.push(['at 7 the right side goes down', Math.sign(b.rotation.z), -1]); b.support(9); b.settle(); r.push(['at 9 the left side goes down', Math.sign(b.rotation.z), 1]);
	b = stand(W, DATA, 15); b.settle(); b.body.updateWorldMatrix(true, true); r.push(['the end never goes under the ground', b.plank.localToWorld(new S.THREE.Vector3(-16, -TH / 2, 0)).y > -0.05, true]);
	b = stand(W, [2, 3, 3, 4, 13], 5); b.addFlag(); r.push(['lab end: level at 5', moment(b), 0], ['lab end: flag at 3', wx(b.flag), 3]); b = stand(W, [3, 4, 5, 5, 28], 9); b.addFlag(); r.push(['bus: level at 9', moment(b), 0], ['bus: flag', wx(b.flag), 5]); b = stand(W, [4, 6, 7, 23], 10); r.push(['question 1', moment(b), 0]); b = stand(W, [5, 6, 6, 7, 16], 8); r.push(['question 2 before', moment(b), 0]); b.move(4, 26); b.support(10); b.settle(); b.addFlag(); r.push(['question 2 after', moment(b), 0], ['question 2 flag', wx(b.flag), 6]);
	return r;
}
