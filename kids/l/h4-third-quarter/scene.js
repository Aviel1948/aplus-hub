// h4-third-quarter: two identical water tanks in a greenhouse. A tank is H units high and holds 12 litres, so 1 litre = H / 12.
import {makeKit, C as COL} from '../../js/kit.js';
const H = 6, TW = 3, TD = 2.2, OR = 0xe9792b, VI = 0x8a63d2, WATER = 0x2492d8, DIR = [0, 0.22, 1], AX = -2.35, BX = 2.35;
export async function setup(S) {
	const K = makeKit(S), {THREE} = S, W = {K};
	S.sun.position.set(-6, 15, 12); Object.assign(S.sun.shadow.camera, {left: -14, right: 14, top: 14, bottom: -14, far: 50}); S.sun.shadow.camera.updateProjectionMatrix();
	const start0 = K.start, front0 = K.front; K.start = () => { S.camera.near = 0.3; start0(); }; K.front = (...a) => { S.camera.near = 8; return front0(...a); };
	// A mark is one line on the front glass (a full ring would look like two lines from here). loop: all the way around, for the rim.
	W.ring = (parent, color = COL.ink, r = 0.035, loop = false) => { const g = new THREE.Group(), a = TW / 2 + 0.05, b = TD / 2 + 0.05; for (const [p, q] of [[[-a, 0, b], [a, 0, b]], [[a, 0, b], [a, 0, -b]], [[a, 0, -b], [-a, 0, -b]], [[-a, 0, -b], [-a, 0, b]]].slice(0, loop ? 4 : 1)) g.add(K.bar(p, q, color, r)); parent.add(g); return g; };
	// A glass tank. level(f) = how full, 0–1. split(n) = n equal parts. at(list) = marks at any heights, as fractions.
	W.tank = (x = 0, color = OR, {pipe = true} = {}) => {
		const g = K.group([x, 0, 0]); g.x0 = x; K.box([TW + 0.5, 0.35, TD + 0.5], color, [0, -0.175, 0], {parent: g});
		const glass = K.glass(0xcfe8f5, 0.16), t = 0.04; for (const s of [-1, 1]) { K.box([TW, H, t], glass, [0, H / 2, s * (TD / 2 + t / 2)], {parent: g, shadow: false}); K.box([t, H, TD], glass, [s * (TW / 2 + t / 2), H / 2, 0], {parent: g, shadow: false}); for (const z of [-1, 1]) g.add(K.bar([s * (TW / 2 + 0.03), 0, z * (TD / 2 + 0.03)], [s * (TW / 2 + 0.03), H, z * (TD / 2 + 0.03)], 0x8fa5b8, 0.04)); }
		const rim = W.ring(g, color, 0.07, true); rim.position.y = H;
		const m = new THREE.MeshStandardMaterial({color: WATER, transparent: true, opacity: 0.8, roughness: 0.25, depthWrite: false}); g.water = K.mesh(new THREE.BoxGeometry(TW - 0.02, 1, TD - 0.02), m, [0, 0.5, 0], {parent: g, shadow: false}); g.top = K.mesh(new THREE.PlaneGeometry(TW - 0.02, TD - 0.02), new THREE.MeshStandardMaterial({color: 0x9fd9f5, transparent: true, opacity: 0.85, side: THREE.DoubleSide}), [0, 0, 0], {parent: g, shadow: false}); g.top.rotation.x = -Math.PI / 2;
		if (pipe) { K.cyl(0.13, 0.5, 0x6b7f8f, [0, H + 1.05, 0], {parent: g}); g.jet = K.cyl(0.09, 1, new THREE.MeshStandardMaterial({color: 0x7cc8ee, transparent: true, opacity: 0.85}), [0, 1, 0], {parent: g, shadow: false}); }
		g.full = 0; g.flow = (on) => { if (!g.jet) return; g.jet.visible = on; const y = g.full * H, h = H + 0.8 - y; g.jet.scale.y = h; g.jet.position.y = y + h / 2; };
		g.level = (f) => { g.full = f; const y = Math.max(0.0001, f * H); g.water.visible = g.top.visible = f > 0.0005; g.water.scale.y = y; g.water.position.y = y / 2; g.top.position.y = y + 0.005; if (g.jet?.visible) g.flow(true); return g; };
		g.marks = []; g.at = (L) => { g.marks.forEach((r) => g.remove(r)); g.marks = L.map((f) => { const r = W.ring(g); r.position.y = f * H; return r; }); return g; }; g.split = (n) => g.at(Array.from({length: n - 1}, (_, i) => (i + 1) / n));
		g.fill = async (f, sec) => { const a = g.full; g.flow(f > a); await S.anim(sec, (t) => g.level(a + (f - a) * t), {easing: (t) => t}); g.flow(false); S.sfx('tok'); };
		// A cloth over the tank, down to `open` (0 = all covered, 1 = lifted away).
		g.cloth = (open = 0) => { g.rag ??= K.box([TW + 0.3, H + 0.25, TD + 0.3], color === OR ? 0xf2b184 : 0xb9a3e3, [0, 0, 0], {parent: g}); g.rag.visible = open < 0.99; g.rag.scale.y = Math.max(0.01, 1 - open); g.rag.position.y = H + 0.12 - (H + 0.25) * (1 - open) / 2; };
		g.flow(false); g.level(0); return g;
	};
	W.pos = (g, f, dx = 0, z = TD / 2 + 0.15) => [g.position.x + dx, f * H, z];
	W.fr = (k, n) => K.fr(k, n);
	W.room = () => { K.start(); K.ground(0xddd3c0, 300); K.box([300, 40, 0.5], 0xe3f1e2, [0, 18, -26], {shadow: false}); K.box([300, 5, 0.6], 0xc2dcb6, [0, 2.5, -25.6], {shadow: false});
		// Greenhouse: hoops of the roof, benches with seedlings. Kept low and far, so the tanks stay clear.
		for (const z of [-24, -17]) { const a = []; for (let i = 0; i <= 24; i++) { const q = Math.PI * i / 24; a.push([20 * Math.cos(q), 15 * Math.sin(q), z]); } K.line(a, 0xffffff, 0.14); }
		for (const [x, z] of [[-10.5, -7.5], [0, -9.5], [10.5, -7.5]]) { K.box([7.6, 0.25, 2.6], 0xdcc6a4, [x, 1.5, z]); for (const s of [-3.4, 3.4]) K.box([0.25, 1.5, 2], 0xcbb391, [x + s, 0.75, z]); for (let i = 0; i < 6; i++) { const px = x - 3 + i * 1.2; K.cyl(0.32, 0.5, 0xd9b09c, [px, 1.88, z], {r2: 0.42}); for (const [dx, dy, r] of [[0, 0.55, 0.36], [-0.25, 0.35, 0.26], [0.26, 0.38, 0.28]]) K.ball(r, K.mat((i + (x > 0 ? 1 : 0)) % 2 ? 0xa5cda0 : 0xb5d8a6, {flatShading: true}), [px + dx, 2.1 + dy, z]); } }
		K.add(K.bar([-60, H + 1.35, 0], [60, H + 1.35, 0], 0x6b7f8f, 0.13)); };
	W.cam = (o = {}) => K.front([[o.x0 ?? -4.6, -0.4, -TD / 2], [o.x1 ?? 4.6, H + (o.top ?? 0.9), TD / 2]], {dir: DIR, ...o});
	// A yellow line at the height of the water, across both tanks.
	W.across = (f, x0, x1) => K.add(K.bar([x0, f * H, TD / 2 + 0.2], [x1, f * H, TD / 2 + 0.2], COL.yellow, 0.06));
	return W;
}
const two = (W) => { W.room(); return [W.tank(AX, OR), W.tank(BX, VI)]; };
export function cover(S, W) { const [a, b] = two(W); a.split(3).level(1); b.split(4).level(1); W.cam(); }
export async function hook(S, W) {
	const T = two(W), [a, b] = T; T.forEach((t) => t.level(1)); W.cam({top: 1.8}); await S.wait(3.2);
	// The cloth comes down before the water is low: the answer stays hidden.
	const out = S.anim(6, (t) => { a.level(1 - t * 2 / 3); b.level(1 - t * 3 / 4); }, {easing: (t) => t}); await S.wait(0.8); await S.anim(1, (t) => T.forEach((x) => x.cloth(1 - t))); S.sfx('tok'); await out; W.K.label(W.fr(1, 3), W.pos(a, 0.55), 'big'); S.sfx('tok'); await S.wait(1.4); W.K.label(W.fr(1, 4), W.pos(b, 0.55), 'big'); S.sfx('tok'); await S.wait(0.8);
}
// ---- Teaching
async function third(S, W) {
	const {K} = W; W.room(); const a = W.tank(0, OR); W.cam({x0: -4, x1: 4}); await S.wait(0.8); const L = []; for (const [i, f] of [1 / 3, 2 / 3].entries()) { a.at([1 / 3, 2 / 3].slice(0, i + 1)); S.sfx('tok'); await S.wait(0.5); } for (let i = 0; i < 3; i++) { L.push(K.label(`${i + 1}`, [0, (i + 0.5) / 3 * H, TD / 2 + 0.1], 'big')); await S.wait(0.35); } await S.wait(0.6); L.forEach((l) => l.remove()); await a.fill(1 / 3, 1.8); await S.wait(0.6);
	K.label(W.fr(1, 3), W.pos(a, 1 / 6), 'y big'); await S.wait(1.9); K.label('3 חלקים שווים', [3, 1.5, 0]); K.add(K.arrow([1.9, 1.5, TD / 2 + 0.2], [0.55, 0.78, TD / 2 + 0.3], COL.ink, 0.035)); await S.wait(3.6); K.label('חלק אחד מלא', [-3, 1.7, 0]); K.add(K.arrow([-2, 1.6, TD / 2 + 0.2], [-0.5, 1.2, TD / 2 + 0.3], COL.ink, 0.035));
}
async function names(S, W) {
	const {K} = W; W.room(); const a = W.tank(-1.4, OR).split(3).level(1 / 3); W.cam({x0: -3.6, x1: 6.2}); const l = K.label(W.fr(1, 3), [1.5, 1.6, TD / 2], 'y big'); l.el.style.fontSize = 'clamp(30px, 4.6vw, 54px)'; l.el.style.direction = 'ltr'; await S.wait(0.4); await a.fill(2 / 3, 1.3); l.set(W.fr(2, 3)); await S.wait(0.9); await a.fill(1, 1.3); l.set(`${W.fr(3, 3)} = 1`).pos.x = 2; await S.wait(2.2); l.set(W.fr(2, 3)).pos.x = 1.5; await S.anim(1, (t) => a.level(1 - t / 3));
	K.label('מונה: 2 חלקים מלאים', [4.3, 2.25, TD / 2]); await S.wait(3.4); K.label('מכנה: 3 חלקים שווים', [4.3, 0.95, TD / 2]);
}
async function smaller(S, W) {
	const {K} = W, [a, b] = two(W); W.cam(); await S.wait(1.6); a.split(2); S.sfx('tok'); await S.wait(2.2); b.split(6); S.sfx('tok'); await S.wait(1.2); await Promise.all([a.fill(1 / 2, 1.6), b.fill(1 / 6, 1.6)]); K.label(W.fr(1, 2), W.pos(a, 1 / 4), 'y big'); K.label(W.fr(1, 6), [4.5, H / 12, TD / 2], 'y big'); await S.wait(1); W.across(1 / 2, AX - TW / 2, BX + TW / 2); S.sfx('good');
}
export const teach = [third, names, smaller];
export function notes(S, W) { const [a, b] = two(W); a.split(2).level(1 / 2); b.split(6).level(1 / 6); W.cam(); W.K.label('חצי', W.pos(a, 1 / 4), 'y'); W.K.label('שישית', [4.3, H / 12, TD / 2], 'y'); }
// ---- Lab: place the rings, fill one part, bring the tanks together, then try more parts.
export async function lab(S, W, ui) {
	const {K, C} = W, {THREE} = S, BL = 3.9, [a, b] = two(W), clear = () => new THREE.MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false}), L1 = H / 12, zf = TD / 2 + 0.1; b.position.x = BL; W.T = [a, b]; W.cam({x0: -5.4, x1: 7});
	// Rings move in steps of one litre. Each part shows how many litres fit in it.
	const divide = async (g, n, from, say) => {
		const at = from.slice(), tags = []; let held = false; const rings = at.map(() => { const r = W.ring(g, COL.yellow, 0.07), h = K.mesh(new THREE.BoxGeometry(TW + 1.2, 0.95, TD + 0.3), clear(), [0, 0, 0], {parent: r, shadow: false}); h.name = 'hit'; K.ball(0.24, COL.yellow, [TW / 2 + 0.1, 0, TD / 2 + 0.05], {parent: r}); return r; }), side = g === a ? -1 : 1;
		const draw = () => { rings.forEach((r, i) => { r.position.y = at[i] * L1; }); const B = [0, ...at, 12], P = B.slice(1).map((v, i) => v - B[i]); tags.splice(0).forEach((t) => t.remove()); P.forEach((p, i) => tags.push(K.label(`${p} ליטר`, [g.position.x + side * 2.45, (B[i] + p / 2) * L1, 0], new Set(P).size === 1 ? 'y' : ''))); ui.read([['חלקים', `${n}`], ['מלמטה למעלה', `\`${P.join(', ')}\``], ['שווים', new Set(P).size === 1 ? 'כן' : 'לא', new Set(P).size === 1]]); return new Set(P).size === 1; };
		draw(); ui.instr(say.t, say); const stop = ui.drag(rings, {normal: [0, 0, 1], at: [0, 0, zf], start: () => { held = true; }, end: () => { held = false; }, on: (p, _, o) => { const i = rings.indexOf(o), v = Math.max((at[i - 1] ?? 0) + 1, Math.min((at[i + 1] ?? 12) - 1, Math.round(p.y / L1))); if (v !== at[i]) { at[i] = v; S.sfx('tok'); draw(); } }});
		const good = () => at.every((v, i) => v === (i + 1) * 12 / n); await ui.until(() => good() && !held, () => { at.forEach((_, i) => { at[i] = (i + 1) * 12 / n; }); draw(); }); stop(); S.sfx('good'); await S.wait(1); tags.forEach((t) => t.remove()); rings.forEach((r) => g.remove(r)); g.split(n);
	};
	// The float pulls the water up and down; it catches the first mark.
	const fill = async (g, n, say) => {
		const fl = K.group([g.position.x, 0, 0]), goal = 1 / n; let held = false, lv = 0; K.ball(0.34, COL.yellow, [0, 0, TD / 2 + 0.1], {parent: fl}); K.mesh(new THREE.BoxGeometry(TW + 0.4, 1.7, 0.6), clear(), [0, 0.2, TD / 2 + 0.2], {parent: fl, shadow: false}).name = 'hit'; const ar = K.add(K.arrow([g.position.x + 0.75, 0.3, zf + 0.2], [g.position.x + 0.75, goal * H, zf + 0.2], COL.ink, 0.05));
		const put = (f) => { const up = f > lv + 1e-4; lv = f; g.level(f); g.flow(up && held); fl.position.y = Math.max(0.1, f * H); ui.read([['מים במכל', `${Math.round(f * 12)} ליטר`, Math.abs(f - goal) < 1e-6]]); }; put(0); ui.instr(say.t, say);
		const stop = ui.drag([fl], {normal: [0, 0, 1], at: [0, 0, zf], start: () => { held = true; }, end: () => { held = false; g.flow(false); }, on: (p) => { let f = Math.max(0, Math.min(1, p.y / H)); if (Math.abs(f - goal) < 0.045) f = goal; put(f); }});
		await ui.until(() => Math.abs(lv - goal) < 1e-6 && !held, () => put(goal)); stop(); g.flow(false); K.drop(ar); K.drop(fl); S.sfx('good'); g.tag = K.label(W.fr(1, n), W.pos(g, goal / 2), 'y big'); await S.wait(1);
	};
	await divide(a, 3, [2, 5], C.lab.three); await fill(a, 3, C.lab.fill3); await divide(b, 4, [2, 5, 8], C.lab.four); await fill(b, 4, C.lab.fill4);
	// Bring them together: same height, same base, so the water levels can be compared.
	const near = AX + TW + 0.62; let held = false, x0 = 0, p0 = 0; ui.instr(C.lab.near.t, C.lab.near); ui.read([['כתום', 'שליש'], ['סגול', 'רבע']]); const ar = K.add(K.arrow([BL + 0.9, 5.2, zf + 0.2], [BL - 1.2, 5.2, zf + 0.2], COL.ink, 0.06)), put = (x) => { b.position.x = x; b.tag.pos.x = x; }; b.hit = K.mesh(new THREE.BoxGeometry(TW + 1, H + 1, TD), clear(), [0, H / 2, 0.2], {parent: b, shadow: false});
	const stop = ui.drag([b], {normal: [0, 0, 1], at: [0, 0, zf], start: (o, p) => { held = true; x0 = b.position.x; p0 = p.x; }, end: () => { held = false; }, on: (p) => { const x = Math.max(near, Math.min(BL + 1, x0 + p.x - p0)); put(x < near + 0.7 ? near : x); }}); await ui.until(() => b.position.x <= near + 1e-6 && !held, () => put(near)); stop(); K.drop(ar); S.sfx('good');
	const line = W.across(1 / 3, AX - TW / 2, near + TW / 2); ui.read([['כתום', 'שליש, 4 ליטר', true], ['סגול', 'רבע, 3 ליטר']]); await S.wait(2.4); await ui.button('ממשיכים');
	// More and more equal parts: one part gets smaller.
	const seen = new Set(); b.tag.pos.x = near + 2.35; ui.clear(); ui.instr(C.lab.more.t, C.lab.more); const show = (n) => { b.split(n).level(1 / n); b.tag.set(W.fr(1, n)).pos.y = H / n / 2; if (!seen.has(n)) { seen.add(n); S.sfx('tok'); } }; W.parts = show;
	const sl = ui.slider({label: 'חלקים שווים במכל הסגול', min: 2, max: 8, value: 4, onInput: show}); await ui.until(() => [2, 3, 4, 5, 6, 7, 8].every((n) => seen.has(n)), () => { for (let n = 2; n <= 8; n++) sl.set(n); }); await S.wait(0.6); S.sfx('good'); await ui.button('מה גילינו?'); sl.remove(); show(4);
}
export function example(S, W) { view(S, W, null, {see: 'amount', part: [2, 3, 12]}); }
export function view(S, W, ui, it) {
	const {K} = W; W.room(); W.T = null; if (it.see === 'read') { const [k, n] = it.part; W.T = [W.tank(0, OR).split(n).level(k / n)]; W.cam({x0: -2.6, x1: 2.6}); return true; }
	if (it.see === 'amount') { const [k, n, all] = it.part, a = W.tank(0, OR).split(n).level(k / n); W.T = [a]; K.dim([-2, 0, TD / 2], [-2, H, TD / 2], `${all} ליטר`, {side: [1, 0, 0], off: [-0.95, 0, 0]}); W.cam({x0: -3.7, x1: 3.2}); return true; }
	const a = W.tank(AX, OR), b = W.tank(BX, VI); W.T = [a, b]; if (it.see === 'pour') { a.split(3).level(1 / 3); b.split(4).level(1 / 4); K.label(W.fr(1, 3), W.pos(a, 1 / 6), 'big'); K.label(W.fr(1, 4), W.pos(b, 1 / 8), 'big'); W.cam({x0: -5.6, x1: 5.6}); return true; }
	W.tags = it.pair.map(([k, n], i) => { W.T[i].split(n).level(k / n); W.T[i].cloth(0); return K.label(W.fr(k, n), W.pos(W.T[i], 0.5), 'big'); }); W.cam({x0: -5.3, x1: 5.3}); return true;
}
async function explain(S, W, it, end) {
	if (!it.see || !W.T) return; const T = W.T, {K} = W, live = () => W.T === T && !!T[0].parent, first = T.done !== 1; T.done = 1;
	if (it.see === 'read') { if (!first) return; for (let i = 0; i < it.part[1]; i++) { if (!live()) return; K.label(`${i + 1}`, [0, (i + 0.5) / it.part[1] * H, TD / 2 + 0.1], i < it.part[0] ? 'y' : ''); S.sfx('tok'); await S.wait(0.3); } return; }
	// A miss only numbers the parts; how many litres fit in one part is shown after the answer.
	if (it.see === 'amount') { const [k, n, all] = it.part, L = T.parts ??= []; for (let i = 0; i < n; i++) { if (!live()) return; const t = end ? `${all / n} ליטר` : `${i + 1}`; if (L[i]) { if (end) L[i].set(t); } else { L[i] = K.label(t, [0, (i + 0.5) / n * H, TD / 2 + 0.1], i < k ? 'y' : ''); S.sfx('tok'); } await S.wait(0.3); } return; }
	if (it.see === 'pair') { if (!first) return; W.tags.forEach((t, i) => { const [k, n] = it.pair[i]; t.pos.set(T[i].x0 + (i ? 2.25 : -2.25), k / n / 2 * H, TD / 2); }); await S.anim(1.1, (t) => T.forEach((x) => x.cloth(t))); if (live()) W.across(Math.max(...it.pair.map(([k, n]) => k / n)), AX - TW / 2, BX + TW / 2); return; }
	if (it.see === 'pour') { if (first) { S.clearLabels(); T.forEach((t, i) => { t.split(12); K.label(`${4 - i} ליטר`, [t.x0 + (i ? 2.3 : -2.3), (4 - i) / 24 * H, TD / 2], 'y'); }); } if (end && !T.poured) { T.poured = 1; await S.wait(1.2); if (!live()) return; S.clearLabels(); await S.anim(2, (t) => { T[0].level((4 + 3 * t) / 12); T[1].level(3 * (1 - t) / 12); }); if (live()) K.label('7 ליטר מתוך 12', [AX, 3.5 / 12 * H, TD / 2 + 0.1], 'y'); } }
}
export function wrong(S, W, ui, it) { explain(S, W, it); } export function hint(S, W, ui, it) { if (it.see !== 'pair') explain(S, W, it); } export function after(S, W, ui, it) { explain(S, W, it, true); }
export function end(S, W) { const [a, b] = two(W); a.split(3).level(1 / 3); b.split(4).level(1 / 4); W.cam(); W.across(1 / 3, AX - TW / 2, BX + TW / 2); }
// Measured from the meshes: the height of the water against the height of the tank, and the gaps between marks.
export function probe(S, W) {
	const r = [], {K} = W; W.room(); const a = W.tank(AX, OR), b = W.tank(BX, VI), hi = (g) => K.size(g.water)[1], gaps = (g) => { const y = [0, ...g.marks.map((m) => m.position.y), H].sort((p, q) => p - q); return y.slice(1).map((v, i) => v - y[i]); };
	a.level(1); const full = hi(a); b.level(1); r.push(['tanks are equal: height', hi(b), full, 1e-5], ['tanks are equal: width', K.size(b.water)[0], K.size(a.water)[0], 1e-5], ['tanks are equal: depth', K.size(b.water)[2], K.size(a.water)[2], 1e-5]);
	for (const [k, n] of [[1, 3], [2, 3], [1, 4], [3, 4], [1, 2], [1, 6], [3, 5], [3, 8], [1, 8], [7, 12]]) { a.split(n).level(k / n); const g = gaps(a); r.push([`level ${k}/${n}`, hi(a) / full, k / n, 1e-5], [`${n} parts`, g.length, n], [`equal parts ${n}`, Math.max(...g) - Math.min(...g), 0, 1e-6], [`water meets mark ${k}/${n}`, Math.abs(hi(a) - g.slice(0, k).reduce((x, y) => x + y, 0)), 0, 1e-5]); }
	a.level(1 / 3); b.level(1 / 4); r.push(['third − quarter, litres', (hi(a) - hi(b)) / full * 12, 1, 1e-4]); return r;
}
