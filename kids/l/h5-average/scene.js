// h5-average: stacks of orange crates in a citrus grove. One crate is exactly 1 unit high, so a tower's height is its number.
import {makeKit, C as COL} from '../../js/kit.js';
const D = 2.7, LINE = COL.pink, WOOD = 0xd8a365, MOVED = 0xffd978, SHIRT = [COL.blue, COL.orange, COL.green, COL.violet, COL.pink], SKIN = [0xd9a07a, 0xa9714b, 0xe8bd98, 0x8a5a3c, 0xcf9468], DIR = [0, 0.1, 1];
const SETS = {hook: [2, 5, 5], sum: [3, 7, 5, 1], zero: [0, 4, 5], lab: [3, 8, 4, 9], ex: [7, 9, 10, 6], p0: [1, 6, 5], p1: [6, 2, 9, 3], p1b: [8, 3, 7, 10, 2], p2: [6, 0, 6], chal: [6, 6, 6, 6]};
// The engine's help text is almost white on pink (center.css .hint); make it readable here.
const dark = () => { const f = document.querySelector('#fb'); if (f) f.style.color = 'var(--in)'; };
const total = (a) => a.reduce((s, x) => s + x, 0);
export async function setup(S) {
	const K = makeKit(S), {THREE} = S, W = {K};
	Object.assign(S.sun.shadow.camera, {left: -16, right: 16, top: 16, bottom: -16, far: 70}); S.sun.position.set(-7, 18, 12); S.sun.shadow.camera.updateProjectionMatrix();
	W.room = () => { W.run = (W.run ?? 0) + 1; S.camera.near = 0.05; K.start(); W.T = []; W.rope = null; K.box([240, 0.1, 198], K.mat(0xa4cf86, {roughness: 1}), [0, -0.07, 51], {shadow: false}); K.box([240, 0.1, 7], K.mat(0xd9bd90, {roughness: 1}), [0, -0.05, 0.6], {shadow: false});
		for (const [x, r] of [[-34, 13], [-10, 10], [14, 12], [38, 14]]) { const m = K.mesh(new THREE.SphereGeometry(r, 40, 20, 0, Math.PI * 2, 0, Math.acos(0.45)), K.mat(0xbcd9a6, {roughness: 1}), [x, -r * 0.45, -44], {shadow: false}); m.scale.z = 0.3; }
		for (let row = 0; row < 2; row++) for (let i = -6; i <= 6; i++) { const x = i * 5.2 + row * 2.6, z = -11 - row * 9, g = K.tree(x, z, 1.7, row ? 0x6fb06a : 0x559a50); for (let k = 0; k < 7; k++) { const a = k * 2.4; K.ball(0.15, 0xf08a24, [Math.cos(a) * 0.75, 2 + (k % 4) * 0.35, 0.72 + 0.2 * Math.sin(a)], {parent: g}); } } };
	// Almost no perspective, a little from above: equal heights look equal.
	W.front = (box, sec = 0) => { S.camera.fov = 2; S.camera.near = 60; S.camera.far = 4000; S.camera.updateProjectionMatrix(); return K.fit(box, {dir: DIR, sec}); };
	const G = {body: K.roundGeo(0.94, 0.84, 0.94, 0.04), slat: new THREE.BoxGeometry(0.96, 0.17, 0.02), post: new THREE.BoxGeometry(0.1, 0.84, 0.03), fruit: new THREE.SphereGeometry(0.15, 14, 10)}, MAT = {dark: K.mat(0xa8713c), fruit: K.mat(0xf08a24)};
	W.crate = (color = WOOD) => { const g = K.group(), b = K.mesh(G.body, K.mat(color), [0, 0.42, 0], {parent: g}); g.body = b; for (const y of [0.28, 0.56]) K.mesh(G.slat, MAT.dark, [0, y, 0.475], {parent: g, shadow: false}).scale.y = 0.22; for (const x of [-0.42, 0.42]) K.mesh(G.post, MAT.dark, [x, 0.42, 0.485], {parent: g, shadow: false}); for (const x of [-0.29, 0, 0.29]) for (const z of [-0.25, 0.25]) K.mesh(G.fruit, MAT.fruit, [x, 0.83, z], {parent: g, shadow: false}); return g; };
	// One child with one tower. The number above is the count of crates.
	W.add = (n, x) => { const i = W.T.length, t = {x, c: [], kid: K.person(x + 1.18, -0.5, 2.5, SHIRT[i % 5], SKIN[i % 5])}; t.pad = K.box([1.25, 0.06, 1.25], 0x8d6b45, [x, -0.02, 0]); for (let k = 0; k < n; k++) { const c = W.crate(); c.position.set(x, k, 0); t.c.push(c); } t.lab = K.label('', [x, 0, 0], 'big'); W.T.push(t); W.tag(t); return t; };
	W.tag = (t) => { t.lab.set(`${t.c.length}`); t.lab.pos.set(t.x, t.c.length + 0.62, 0); };
	W.towers = (hs, {shift = 0} = {}) => hs.forEach((n, i) => W.add(n, (i - (hs.length - 1) / 2) * D + shift));
	// The same child on several days: the days stand under the towers.
	W.days = () => W.T.forEach((t, i) => { K.drop(t.kid); K.label(['יום א׳', 'יום ב׳', 'יום ג׳'][i], [t.x, -0.55, 0.6]); });
	W.h = () => W.T.map((t) => t.c.length); W.even = () => new Set(W.h()).size === 1;
	W.see = (n, top, {left = 0.5, right = 0, shift = 0, sec = 0} = {}) => W.front([[-(n - 1) / 2 * D - 0.7 - left + shift, -0.95, 0], [(n - 1) / 2 * D + 2.6 + right + shift, top + 1.2, 0]], sec);
	// Move the top crate of tower a to tower b along an arc.
	W.fly = async (c, to, sec = 0.7, up = 0) => { const p = c.position.clone(), top = Math.max(p.y, to[1]) + up + 0.5; await S.anim(sec, (t) => { const q = 1 - t; c.position.set(p.x + (to[0] - p.x) * t, q * q * p.y + 2 * q * t * (2 * top - (p.y + to[1]) / 2) + t * t * to[1], p.z + (to[2] - p.z) * t + 0.9 * Math.sin(Math.PI * t)); }); c.position.set(...to); };
	W.move = async (a, b, sec = 0.9) => { const c = a.c.pop(); W.tag(a); c.body.material.color.set(MOVED); b.c.push(c); await W.fly(c, [b.x, b.c.length - 1, 0], sec); W.tag(b); S.sfx('tok'); };
	W.step = async (sec) => { const h = W.h(), hi = h.indexOf(Math.max(...h)), lo = h.indexOf(Math.min(...h)); if (h[hi] - h[lo] < 2) return false; await W.move(W.T[hi], W.T[lo], sec); return true; };
	W.level = async (sec = 0.6) => { const run = W.run; while (run === W.run && await W.step(sec)); };
	// A rope across all the towers at height h.
	W.line = (h, text, color = LINE) => { if (W.rope) { K.drop(W.rope.bar); W.rope.lab.remove(); } const x0 = W.T[0].x - 0.95, x1 = W.T.at(-1).x + 2.5; W.rope = {h, bar: K.add(K.bar([x0, h, 0.62], [x1, h, 0.62], color, 0.06)), lab: K.label(text, [W.T.at(-1).x + 1.85, h + 0.45, 0.62], 'y')}; };
	W.sum = (text, y) => K.label(text, [(W.T[0].x + W.T.at(-1).x) / 2 + 0.3, y, 0], 'y big');
	return W;
}
export function cover(S, W) { W.room(); W.towers([2, 5, 5]); W.K.fit([[-3.9, 0, -1], [4.6, 5.6, 1]], {dir: [0.35, 0.2, 1]}); }
export async function hook(S, W) { W.room(); W.towers(SETS.hook); W.see(3, 5); const [a, b, c] = W.T; for (const t of [a, b, c]) { t.c.forEach((x) => { x.visible = false; }); t.lab.set('0'); t.lab.pos.y = 0.62; } await S.wait(1.6); for (const t of [a, b, c]) { for (let k = 0; k < t.c.length; k++) { const q = t.c[k], y = q.position.y; q.visible = true; await S.anim(0.28, (v) => { q.position.y = y + 1.6 * (1 - v); }); S.sfx('tok'); t.lab.set(`${k + 1}`); t.lab.pos.y = k + 1.62; } await S.wait(0.7); } }
async function even(S, W) { W.room(); W.towers(SETS.hook); W.see(3, 5.6); await S.wait(0.8); await W.move(W.T[1], W.T[0], 1.4); await S.wait(0.5); await W.move(W.T[2], W.T[0], 1.4); await S.wait(1.2); W.line(4, 'ממוצע 4'); S.sfx('good'); await S.wait(3.5); W.sum('<bdi dir="ltr" class="m">2 + 5 + 5 = 4 + 4 + 4</bdi>', 6.1); }
// Everything goes to one pile of rows of 4, then every child takes one crate at a time.
async function share(S, W) {
	W.room(); const hs = SETS.sum; W.towers(hs, {shift: -2.6}); W.see(4, 7.2, {shift: -2.6, right: 5.2}); const px = 5.1, slot = (i) => [px + (i % 4), Math.floor(i / 4), 0]; W.K.box([4.3, 0.06, 1.25], 0x8d6b45, [px + 1.5, -0.02, 0]); W.pile = []; await S.wait(2); const l = W.K.label('0', [px + 1.5, 4.7, 0], 'y big'); let n = 0;
	for (const t of W.T) { while (t.c.length) { const c = t.c.pop(); W.tag(t); W.pile.push(c); await W.fly(c, slot(n), 0.24, 0.6); n++; l.set(`${n}`); } S.sfx('tok'); await S.wait(0.35); } l.set('<bdi dir="ltr" class="m">3 + 7 + 5 + 1 = 16</bdi>'); await S.wait(0.9);
	while (W.pile.length) for (const t of W.T) { const c = W.pile.pop(); c.body.material.color.set(MOVED); t.c.push(c); await W.fly(c, [t.x, t.c.length - 1, 0], 0.26, 0.6); W.tag(t); } S.sfx('good'); W.line(4, 'ממוצע 4'); l.pos.y = 2.9; W.K.label('<bdi dir="ltr" class="m">16 : 4 = 4</bdi>', [px + 1.5, 1.7, 0], 'y big');
}
async function zero(S, W) { W.room(); W.towers(SETS.zero); W.see(3, 5.6); const r = W.K.line([[W.T[0].x - 0.6, 0.05, 0.63], [W.T[0].x + 0.6, 0.05, 0.63]], LINE, 0.06); await S.wait(6.6); W.K.drop(r); W.sum('<bdi dir="ltr" class="m">0 + 4 + 5 = 9</bdi>', 6.1); await W.level(1); W.line(3, 'ממוצע 3'); S.sfx('good'); await S.wait(2); W.K.label('<bdi dir="ltr" class="m">9 : 3 = 3</bdi>', [0.3, 5, 0], 'y big'); }
export const teach = [even, share, zero];
export function notes(S, W) { W.room(); W.towers([4, 4, 4]); W.T[0].c.slice(2).forEach((c) => c.body.material.color.set(MOVED)); W.see(3, 5); W.line(4, 'ממוצע 4'); }
export async function lab(S, W, ui) {
	const {K, C} = W, T = C.lab; W.room(); W.towers(SETS.lab); W.see(4, 9.4, {left: 1.7}); const run = W.run;
	// 1. A guess: the height at which all towers will be equal.
	ui.instr(T.guess.t, T.guess); let h = 1, moved = false, ok = false, go = null; const x0 = W.T[0].x - 1.35, knob = K.ball(0.36, COL.red, [x0, h, 0.7]), hit = K.ball(1, new S.THREE.MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false}), [0, 0, 0], {parent: knob, shadow: false}); hit.receiveShadow = false; const arrow = K.add(K.arrow([x0, 1.9, 0.7], [x0, 3.9, 0.7], COL.ink, 0.07));
	const set = (v) => { h = Math.max(1, Math.min(10, Math.round(v))); knob.position.y = h; W.line(h, `השערה ${h}`); ui.read([['השערה', `${h}`, moved], ['ארגזים יחד', `${total(W.h())}`]]); }; set(1); const yes = () => { ok = true; };
	let stop = ui.drag([knob], {normal: [0, 0, 1], at: [0, 0, 0.7], start: () => { arrow.visible = false; moved = true; }, on: (p) => set(p.y), end: () => { if (!go) go = ui.action('זו ההשערה שלנו', yes, {ghost: false}); }}); await ui.until(() => ok, () => { set(6); ok = true; }); stop(); go?.remove(); K.drop(knob); K.drop(arrow); const guess = h; W.line(guess, `השערה ${guess}`, 0x8a93a6);
	// 2. and 3. Crates go by hand from tower to tower; only the top one of a tower can be taken.
	const play = async () => { let c = null, from = null, busy = false; const show = () => ui.read([['מגדלים', W.h().join(', ')], ['ארגזים יחד', `${total(W.h()) + (c ? 1 : 0)}`, W.even() && !c]]); show();
		stop = ui.drag(() => (busy ? [] : W.T.flatMap((t) => t.c)), {normal: [0, 0, 1], at: [0, 0, 0.5], start: (o) => { from = W.T.find((t) => t.c.includes(o)); if (!from) return; c = from.c.pop(); W.tag(from); c.position.z = 1.1; S.sfx('tok'); }, on: (p) => { if (c) c.position.set(p.x, Math.max(0, p.y - 0.42), 1.1); }, end: async () => { if (!c) return; busy = true; const q = c, x = q.position.x, near = W.T.reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a)), to = Math.abs(near.x - x) < D * 0.75 ? near : from; if (to !== from) q.body.material.color.set(MOVED); await W.fly(q, [to.x, to.c.length, 0], 0.25); to.c.push(q); c = null; W.tag(to); S.sfx('tok'); busy = false; if (run === W.run) show(); }});
		await ui.until(() => W.even() && !c && !busy, () => W.level(0.2)); stop(); show(); S.sfx('good'); };
	ui.instr(T.level.t, T.level); await play(); W.line(6, 'ממוצע 6'); await ui.instr(T.six.t, T.six); await S.wait(1.2); W.line(6, 'היה 6', 0x8a93a6);
	const t = W.add(1, W.T.at(-1).x + D), goal = t.x; W.front([[W.T[0].x - 1.2, -0.5, 0], [goal + 2.7, 8.2, 0]], 1); await S.anim(1, (v) => { const dx = 3 * (1 - v); t.kid.position.x = goal + 1.18 + dx; t.c[0].position.x = goal + dx; t.pad.position.x = goal + dx; }); ui.instr(T.join.t, T.join); await play(); W.line(5, 'ממוצע 5'); ui.instr(T.five.t, T.five); await ui.button('מה גילינו?');
}
export function example(S, W) { W.room(); W.towers(SETS.ex); W.see(4, 10); }
// Noa stands beside her three days.
const K0 = (W) => W.K.person(W.T[0].x - 1.3, -0.5, 2.5, SHIRT[3], SKIN[1]);
export function view(S, W, ui, it) { const hs = SETS[it.see]; if (!hs) return false; W.room(); W.towers(hs); W.did = 0; if (it.see === 'chal') { W.add(0, W.T.at(-1).x + D).lab.set('?'); W.front([[W.T[0].x - 1.2, -0.5, 0], [W.T.at(-1).x + 2.7, 12.2, 0]]); W.line(6, 'ממוצע 6'); } else W.see(hs.length, Math.max(...hs), it.see === 'p2' ? {left: 1.4} : {}); if (it.see === 'p2') { W.days(); K0(W); } return true; }
// After a mistake one crate moves, to show the way. The full levelling comes only with the solution.
const nudge = async (S, W, it) => { if (!SETS[it.see] || W.did) return; W.did = 1; if (it.see === 'chal') { W.line(7, 'ממוצע 7'); return; } if (it.see === 'p2') { W.K.line([[W.T[1].x - 0.6, 0.05, 0.63], [W.T[1].x + 0.6, 0.05, 0.63]], LINE, 0.06); }
	// Where the numbers are in the question, the towers stay as they are: a line under all of them says what to add up and share.
	if (['p1', 'p1b', 'ex'].includes(it.see)) { const a = W.T[0].x - 0.6, b = W.T.at(-1).x + 1.6; W.K.line([[a, 0.3, 1.3], [a, 0.05, 1.3], [b, 0.05, 1.3], [b, 0.3, 1.3]], LINE, 0.06); W.K.label('כל הארגזים יחד', [(a + b) / 2, -0.4, 1.3], 'y'); S.sfx('tok'); return; }
	await W.step(1); };
export function wrong(S, W, ui, it) { nudge(S, W, it); } export function hint(S, W, ui, it) { dark(); nudge(S, W, it); }
export async function after(S, W, ui, it) { if (!SETS[it.see] || W.did === 2) return; const run = W.run; W.did = 2; await S.wait(0.05); if (it.see === 'chal') { const t = W.T.at(-1); for (let k = 0; k < 11; k++) { const c = W.crate(); c.position.set(t.x, k, 0); t.c.push(c); } W.tag(t); W.line(7, 'ממוצע 7'); await S.wait(1.4); } else await S.wait(1.1); if (run !== W.run) return; await W.level(0.5); if (run === W.run) { const m = W.T[0].c.length; W.line(m, `ממוצע ${m}`); } }
export function end(S, W) { cover(S, W); }
// Heights and counts, measured from the crates on the screen.
export async function probe(S, W) {
	const {THREE} = S, r = [], top = (t) => { const b = new THREE.Box3(); t.c.forEach((c) => { c.updateWorldMatrix(true, true); b.union(new THREE.Box3().setFromObject(c)); }); return t.c.length ? b.max.y : 0; };
	for (const [k, hs] of Object.entries(SETS)) { W.room(); W.towers(hs); W.T.forEach((t, i) => r.push([`${k} tower ${i} height`, top(t), hs[i], 0.03])); if (k === 'chal') continue; const m = total(hs) / hs.length; for (let i = 0; i < 60; i++) { const h = W.h(), a = h.indexOf(Math.max(...h)), b = h.indexOf(Math.min(...h)); if (a === b || h[a] === h[b]) break; const c = W.T[a].c.pop(); c.position.set(W.T[b].x, W.T[b].c.length, 0); W.T[b].c.push(c); } W.T.forEach((t, i) => r.push([`${k} levelled ${i}`, top(t), m, 0.03])); r.push([`${k} crates`, W.T.reduce((s, t) => s + t.c.length, 0), total(hs)]); W.line(m, ''); r.push([`${k} rope is in the scene`, W.rope.bar.parent ? 1 : 0, 1]); const b = new THREE.Box3().setFromObject(W.rope.bar); r.push([`${k} rope`, (b.min.y + b.max.y) / 2, m, 1e-3]); }
	return r;
}
