// Physics for every A+-Hub physics lesson: the motion model and the scene drawing.
// One file for the lesson player (inlined by build-player.mjs, before geo-svg.mjs) and for the
// videos (Explainer via geoSvg), so a student sees the same physics in both.
//
// Motion is closed-form, never a step-by-step engine: Remotion renders frames out of order, and
// every number a video shows must equal the exercise's own numbers (checked by build-unit.mjs).
//
// A physics figure is fig = {phys: scene}:
// scene = {
//   world:  [x0, x1, y0, y1]          metres, y up (the drawing keeps one scale)
//   ground: true                      a floor at y = 0
//   bodies: {A: {kind, x, y?, w?, h?, m?, name?, face?, skates?, color?}}
//           kind: box | cart | person | wall | scale | ball | car | truck | earth | table | balloon | hammer | nail | magnet | air | rope | none (off-screen pusher)
//                 | ramp (a slope: up: 1 rises to the right) | blob (a schematic body: an ellipse with its name inside, as drawn in a notebook)
//           x, y: bottom middle of the body (earth: top of its surface)
//   forces: [{by: 'A', on: 'B', F: 30, dir: [1, 0], at?: 'left'|'right'|'top'|'bottom'|'center'|'hand'|'feet'|[dx, dy px], atW?: [x, y] m, live?: true,
//             pair?: 1|2|3, label?: '30 N', lane?: px, shift?: [dx, dy] px, hidden?: true, grow?: true}]
//           key 'A>B'. A pair has one colour; its two forces must be equal, opposite, on different bodies.
//   arrowPx: 1.6                      px per newton (default: the largest force is 100 px)
//   motion: {type: 'pushOff', a: 'A', b: 'B', F, tc, mu}         A goes left, B right
//           {type: 'collide', a: 'A', b: 'B', va, vb, tc, gap}  a moves right into b (inelastic)
//           {type: 'pull', scales: ['S1', 'S2'], F, rise}       readings rise together to F
//           {type: 'fly', body: 'B', a, vmax}                    a balloon or rocket speeds up
//   texts:  [{at: [x, y], t: 'קרקע'}]
// }
// over = {t: seconds into the motion, hl: ['A>B', 'A'], show: ['B>A'], hide: ['A>B'], vel: true, labels: {'A>B': '?'}}

export const G = 10; // N/kg, as taught in grade 8
// Densities in kg/m³ (= g/L). Sea water as in the grade-8 notes.
export const RHO = {water: 1000, sea: 1025, steel: 7850, wood: 600, stone: 2500};
// Floating, closed form: a body of mass m (kg) and outer volume V (L) in a liquid of density rho (kg/m³).
// Returns the submerged volume (L), the buoyant force (N) and whether it floats. A body that cannot
// displace its own weight goes under; an open bowl then floods, so only its solid volume still counts.
export function floatState({m, V, rho = RHO.water, solidV = V, g = G}) {
	const need = m / (rho / 1000);               // liters of liquid with the body's weight
	if (need <= V + 1e-9) return {floats: true, sub: need, F: m * g, edge: Math.abs(need - V) < 1e-9};
	return {floats: false, sub: solidV, F: (rho / 1000) * solidV * g, edge: false};
}

// --- Motion model ------------------------------------------------------------------------------

// Two bodies push apart with force F for tc seconds (equal and opposite, third law), then slide
// to a stop with friction mu. Returns each body's displacement and velocity at time t.
export function pushOff({mA, mB, F, tc = 0.4, mu = 0.05}, t) {
	const one = (m) => {
		const a = F / m;
		if (t <= tc) return {d: 0.5 * a * t * t, v: a * t, F: t > 0 ? F : 0};
		const v0 = a * tc, d0 = 0.5 * a * tc * tc, dec = mu * G, ts = v0 / dec;
		const tau = Math.min(t - tc, ts);
		return {d: d0 + v0 * tau - 0.5 * dec * tau * tau, v: Math.max(0, v0 - dec * tau), F: 0};
	};
	const A = one(mA), B = one(mB);
	return {dA: -A.d, dB: B.d, vA: -A.v, vB: B.v, F: A.F};
}

// Where each body stops after pushing off: v0 = F·tc/m, distance = v0² / (2·mu·g) + the push part.
export function pushOffStop({mA, mB, F, tc = 0.4, mu = 0.05}) {
	return pushOff({mA, mB, F, tc, mu}, 1e6);
}

// Body a (moving right at va) hits body b (va > vb) after covering gap metres. The collision lasts
// tc seconds with one constant force on each, equal and opposite; they leave together.
export function collide({mA, mB, va, vb = 0, tc = 0.15, gap = 1}, t) {
	const t0 = gap / (va - vb); // contact time
	const vC = (mA * va + mB * vb) / (mA + mB);
	const F = (mA * (va - vC)) / tc;
	if (t <= t0) return {dA: va * t, dB: vb * t, vA: va, vB: vb, F: 0, t0, vC, Fc: F};
	const s = Math.min(t - t0, tc);
	const aA = -F / mA, aB = F / mB;
	let dA = va * t0 + va * s + 0.5 * aA * s * s;
	let dB = vb * t0 + vb * s + 0.5 * aB * s * s;
	const after = Math.max(0, t - t0 - tc);
	dA += vC * after; dB += vC * after;
	return {dA, dB, vA: s < tc ? va + aA * s : vC, vB: s < tc ? vb + aB * s : vC, F: t - t0 < tc ? F : 0, t0, vC, Fc: F};
}

// Two spring scales hooked together: the pull rises to F over `rise` seconds. Both read the same.
export function pull({F, rise = 2}, t) {
	const k = Math.min(1, Math.max(0, t / rise));
	const e = k * k * (3 - 2 * k); // smooth start and stop
	return {F: Math.round(F * e)};
}

// A balloon or rocket: constant acceleration a until vmax.
export function fly({a, vmax}, t) {
	const t1 = vmax / a;
	if (t <= t1) return {d: 0.5 * a * t * t, v: a * t};
	return {d: 0.5 * a * t1 * t1 + vmax * (t - t1), v: vmax};
}

// The state of a scene's motion at time t: offsets per body, velocities, the live force.
export function motionAt(scene, t) {
	const m = scene.motion;
	const out = {dx: {}, v: {}, F: null};
	if (!m || t == null) return out;
	if (m.tmax != null) t = Math.min(t, m.tmax); // the scene freezes here, so bodies stay in view
	const B = scene.bodies;
	if (m.type === 'pushOff') {
		const s = pushOff({mA: B[m.a].m, mB: B[m.b].m, F: m.F, tc: m.tc, mu: m.mu}, t);
		Object.assign(out, {dx: {[m.a]: s.dA, [m.b]: s.dB}, v: {[m.a]: s.vA, [m.b]: s.vB}, F: s.F});
	} else if (m.type === 'collide') {
		const s = collide({mA: B[m.a].m, mB: B[m.b].m, va: m.va, vb: m.vb, tc: m.tc, gap: m.gap}, t);
		// Real cars crumple during the crash; the drawing does not, so a stays touching b instead of overlapping.
		Object.assign(out, {dx: {[m.a]: Math.min(s.dA, s.dB + m.gap), [m.b]: s.dB}, v: {[m.a]: s.vA, [m.b]: s.vB}, F: s.F});
	} else if (m.type === 'pull') {
		out.F = pull(m, t).F;
	} else if (m.type === 'fly') {
		const s = fly(m, t);
		Object.assign(out, {dx: {[m.body]: s.d}, v: {[m.body]: s.v}});
	}
	return out;
}

// --- Checks used by the build ------------------------------------------------------------------

// Every pair: two forces, equal in size, opposite in direction, on two different bodies, and each
// one's partner is the reverse interaction (A on B with B on A). Returns a list of problems.
export function checkPhys(scene) {
	const issues = [];
	const forces = scene.forces ?? [];
	for (const f of forces) {
		for (const k of ['by', 'on']) if (!scene.bodies[f[k]]) issues.push(`force ${f.by}>${f.on}: no body ${f[k]}`);
		if (!(f.F > 0)) issues.push(`force ${f.by}>${f.on}: size must be a positive number of newtons`);
		if (f.by === f.on) issues.push(`force ${f.by}>${f.on}: a body cannot push itself`);
	}
	const pairs = {};
	for (const f of forces) if (f.pair) (pairs[f.pair] ??= []).push(f);
	for (const [p, list] of Object.entries(pairs)) {
		if (list.length !== 2) { issues.push(`pair ${p}: has ${list.length} forces, needs 2`); continue; }
		const [f, g] = list;
		if (f.F !== g.F) issues.push(`pair ${p}: ${f.F} N and ${g.F} N are not equal`);
		const [ux, uy] = unit(f.dir), [vx, vy] = unit(g.dir);
		if (Math.abs(ux + vx) > 1e-9 || Math.abs(uy + vy) > 1e-9) issues.push(`pair ${p}: directions are not opposite`);
		if (f.on === g.on) issues.push(`pair ${p}: both forces act on ${f.on}; a pair acts on two different bodies`);
		if (!(f.by === g.on && f.on === g.by)) issues.push(`pair ${p}: ${f.by}>${f.on} and ${g.by}>${g.on} are not one interaction`);
	}
	return issues;
}

const unit = ([x, y]) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };

// --- Drawing -----------------------------------------------------------------------------------

const pesc = (s) => String(s).replace(/[&<>"]/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const r1 = (n) => (Math.round(n * 10) / 10).toString();
const SIZES = {
	box: [0.8, 0.6], cart: [1, 0.5], person: [0.5, 1.6], wall: [0.3, 2.0], scale: [1.1, 0.28], ball: [0.4, 0.4],
	car: [1.8, 0.8], truck: [3, 1.5], earth: [8, 0.5], table: [1.6, 0.8], balloon: [0.9, 0.45], hammer: [0.5, 0.9], nail: [0.12, 0.6],
	ramp: [3, 1.5], blob: [0.8, 0.6],
};

export function physSvg(scene, over = {}, {ariaLabel = 'שרטוט', width = 400, height = 280} = {}) {
	const PADP = 22;
	const [x0, x1, y0, y1] = scene.world;
	const k = Math.min((width - 2 * PADP) / (x1 - x0), (height - 2 * PADP) / (y1 - y0));
	const ox = (width - k * (x1 - x0)) / 2, oy = (height - k * (y1 - y0)) / 2;
	const P = (x, y) => ({x: ox + (x - x0) * k, y: height - oy - (y - y0) * k});
	const mo = motionAt(scene, over.t);
	const set = (l) => new Set(l ?? []);
	const hl = set(over.hl), show = set(over.show), hide = set(over.hide);
	const out = [`<svg viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${pesc(ariaLabel)}" style="direction:ltr">`];
	out.push('<defs>' + [0, 1, 2, 3].map((p) => `<marker id="ah${p}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4.2" markerHeight="4.2" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="ah p${p}"/></marker>`).join('') + '<marker id="ahv" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,1 L9,5 L0,9" class="ahv"/></marker></defs>');

	if (scene.ground) {
		const a = P(x0, 0), b = P(x1, 0);
		out.push(`<line class="ground" x1="${r1(a.x)}" y1="${r1(a.y)}" x2="${r1(b.x)}" y2="${r1(b.y)}"/>`);
		for (let x = a.x + 6; x < b.x; x += 14) out.push(`<line class="ground-hatch" x1="${r1(x)}" y1="${r1(a.y)}" x2="${r1(x - 8)}" y2="${r1(a.y + 8)}"/>`);
	}

	// Body boxes in screen space (after motion), used to place forces.
	const box = {};
	for (const [id, b] of Object.entries(scene.bodies)) {
		const [dw, dh] = SIZES[b.kind] ?? [0.6, 0.6];
		const w = b.w ?? dw, h = b.h ?? dh;
		const x = b.x + (mo.dx[id] ?? 0), y = b.y ?? 0;
		const bl = P(x - w / 2, y), tr = P(x + w / 2, y + h);
		box[id] = {l: bl.x, r: tr.x, t: tr.y, b: bl.y, cx: (bl.x + tr.x) / 2, cy: (bl.y + tr.y) / 2, w: tr.x - bl.x, h: bl.y - tr.y};
		const Bx = box[id];
		if (b.kind === 'person') Object.assign(Bx, {hand: {x: Bx.cx + (b.face ?? 1) * Bx.w * 0.62, y: Bx.t + Bx.h * 0.34}, feet: {x: Bx.cx, y: Bx.b}});
		out.push(drawBody(b, box[id], hl.has(id), mo));
	}

	// Forces: to scale, one scale per figure, coloured by pair.
	// A live force shows only while it acts (during the push or the crash) once motion plays.
	const forces = (scene.forces ?? []).filter((f) => (!f.hidden || show.has(`${f.by}>${f.on}`)) && !hide.has(`${f.by}>${f.on}`) && !(f.live && over.t != null && !(mo.F > 0)));
	const maxF = Math.max(1, ...(scene.forces ?? []).map((f) => f.F));
	const px = scene.arrowPx ?? 100 / maxF;
	for (const f of forces) {
		const key = `${f.by}>${f.on}`;
		const B = box[f.on];
		const [ux, uy] = unit(f.dir);
		const sx = ux, sy = -uy; // screen direction
		let s;
		const at = f.at ?? 'center';
		if (f.atW) { const q = P(f.atW[0] + (mo.dx[f.on] ?? 0), f.atW[1]); s = {x: q.x, y: q.y}; }
		else if (Array.isArray(at)) s = {x: B.cx + at[0], y: B.cy + at[1]};
		else if (B[at]) s = {...B[at]};
		else s = {center: {x: B.cx, y: B.cy}, left: {x: B.l, y: B.cy}, right: {x: B.r, y: B.cy}, top: {x: B.cx, y: B.t}, bottom: {x: B.cx, y: B.b}}[at];
		// lane: px to the side of the arrow's own line; shift: [dx, dy] px on screen.
		const lane = f.lane ?? 0, [shx, shy] = f.shift ?? [0, 0];
		s = {x: s.x - sy * lane + shx, y: s.y + sx * lane + shy};
		// A growing force (grow: true) follows the live force of the motion, as on a spring scale.
		const F = f.grow && mo.F != null ? mo.F : f.F;
		if (F <= 0) continue;
		const len = F * px;
		const e = {x: s.x + sx * len, y: s.y + sy * len};
		const p = f.pair ?? 0;
		const on = hl.has(key);
		out.push(`<line class="force p${p}${on ? ' hl' : ''}" data-k="${pesc(key)}" x1="${r1(s.x)}" y1="${r1(s.y)}" x2="${r1(e.x)}" y2="${r1(e.y)}" marker-end="url(#ah${p})"/>`);
		// A second cue beside colour (colour-blind students): each pair has its own base mark.
		if (p === 2) out.push(`<circle class="fdot ring p2" cx="${r1(s.x)}" cy="${r1(s.y)}" r="4.2"/>`);
		else if (p === 3) out.push(`<rect class="fdot p3" x="${r1(s.x - 3.6)}" y="${r1(s.y - 3.6)}" width="7.2" height="7.2" transform="rotate(45 ${r1(s.x)} ${r1(s.y)})"/>`);
		else out.push(`<circle class="fdot p${p}" cx="${r1(s.x)}" cy="${r1(s.y)}" r="4"/>`);
		const label = over.labels?.[key] ?? f.label ?? `${f.grow && mo.F != null ? F : f.F} N`;
		if (label) {
			// Beyond the tip for a sideways arrow; beside the tip for an up or down one.
			// Sideways arrow: above its tip, inside its length. Up or down: beside the tip.
			const side = Math.abs(sx) >= Math.abs(sy);
			const lx = side ? e.x - sx * 6 : e.x + 9, ly = side ? e.y - 10 : e.y + (sy > 0 ? -4 : 12);
			const anchor = side ? (sx > 0 ? 'end' : 'start') : 'start';
			out.push(`<text class="fval p${p}${on ? ' hl-text' : ''}" x="${r1(lx)}" y="${r1(ly)}" text-anchor="${anchor}">${pesc(label)}</text>`);
		}
	}

	// Velocity arrows (dashed, thin): what moves, not what pushes.
	if (over.vel) {
		for (const [id, v] of Object.entries(mo.v)) {
			if (Math.abs(v) < 0.05) continue;
			// Beside the body, on the side it moves to, at middle height.
			const B = box[id], len = Math.min(70, Math.abs(v) * 28), dir = Math.sign(v);
			const y = B.cy + B.h * 0.15, x = dir > 0 ? B.r + 8 : B.l - 8;
			out.push(`<line class="vel" x1="${r1(x)}" y1="${r1(y)}" x2="${r1(x + dir * len)}" y2="${r1(y)}" marker-end="url(#ahv)"/>`);
		}
	}

	for (const t of scene.texts ?? []) {
		const p = P(t.at[0], t.at[1]);
		out.push(`<text class="fig-word" x="${r1(p.x)}" y="${r1(p.y)}" text-anchor="middle">${pesc(t.t)}</text>`);
	}
	out.push('</svg>');
	return out.join('');
}

function drawBody(b, B, on, mo) {
	const c = `body${on ? ' hl' : ''}`;
	const o = [];
	const name = (y) => (b.name ? `<text class="bname" x="${r1(B.cx)}" y="${r1(y)}" text-anchor="middle">${pesc(b.name)}</text>` : '');
	switch (b.kind) {
		case 'person': {
			// A simple figure: head, a torso with body, legs, and one arm reaching forward (face).
			const f = b.face ?? 1, hr = B.w * 0.3, hx = B.cx, hy = B.t + hr;
			const sh = B.t + B.h * 0.27, hip = B.t + B.h * 0.6, foot = B.b - (b.skates ? B.h * 0.07 : 0);
			const tw = B.w * 0.36;
			o.push(`<path class="${c} limb" d="M${r1(hx - tw * 0.3)},${r1(hip)} L${r1(hx - B.w * 0.26)},${r1(foot)} M${r1(hx + tw * 0.3)},${r1(hip)} L${r1(hx + B.w * 0.26)},${r1(foot)}"/>`);
			o.push(`<rect class="${c}" x="${r1(hx - tw / 2)}" y="${r1(hy + hr + 2)}" width="${r1(tw)}" height="${r1(hip - hy - hr - 2)}" rx="${r1(tw / 2)}"/>`);
			o.push(`<path class="${c} limb" d="M${r1(hx)},${r1(sh)} L${r1(hx + f * B.w * 0.62)},${r1(sh + B.h * 0.07)}"/>`);
			o.push(`<circle class="${c}" cx="${r1(hx)}" cy="${r1(hy)}" r="${r1(hr)}"/>`);
			if (b.skates) for (const s of [-1, 1]) o.push(`<line class="${c} limb" x1="${r1(hx + s * B.w * 0.26 - 7)}" y1="${r1(foot)}" x2="${r1(hx + s * B.w * 0.26 + 7)}" y2="${r1(foot)}"/><circle class="wheel" cx="${r1(hx + s * B.w * 0.26 - 4)}" cy="${r1(foot + 3.5)}" r="3"/><circle class="wheel" cx="${r1(hx + s * B.w * 0.26 + 4)}" cy="${r1(foot + 3.5)}" r="3"/>`);
			// The name sits behind the head (away from the reaching arm), so two people side by side do not collide.
			if (b.name) o.push(`<text class="bname" x="${r1(hx - f * (hr + 6))}" y="${r1(hy - hr - 6)}" text-anchor="${f > 0 ? 'end' : 'start'}">${pesc(b.name)}</text>`);
			break;
		}
		case 'wall':
			o.push(`<rect class="${c} solid" x="${r1(B.l)}" y="${r1(B.t)}" width="${r1(B.w)}" height="${r1(B.h)}"/>`);
			for (let y = B.t + 8; y < B.b; y += 14) o.push(`<line class="hatch" x1="${r1(B.l)}" y1="${r1(y)}" x2="${r1(B.r)}" y2="${r1(y - B.w * 0.6)}"/>`);
			o.push(name(B.t - 8));
			break;
		case 'scale': {
			// A spring scale (מד-כוח): a tube with ticks, a pointer at the reading, hooks at both ends.
			const reading = mo.F ?? b.reading ?? 0, max = b.max ?? 50;
			o.push(`<rect class="${c}" x="${r1(B.l)}" y="${r1(B.t)}" width="${r1(B.w)}" height="${r1(B.h)}" rx="${r1(B.h / 2)}"/>`);
			const i0 = B.l + B.w * 0.12, i1 = B.r - B.w * 0.12;
			for (let v = 0; v <= max; v += max / 5) { const x = i0 + (i1 - i0) * v / max; o.push(`<line class="tick" x1="${r1(x)}" y1="${r1(B.t + 2)}" x2="${r1(x)}" y2="${r1(B.t + B.h * 0.45)}"/>`); }
			const px = (b.flip ? i1 - (i1 - i0) * reading / max : i0 + (i1 - i0) * reading / max);
			o.push(`<line class="pointer" x1="${r1(px)}" y1="${r1(B.t - 3)}" x2="${r1(px)}" y2="${r1(B.b + 3)}"/>`);
			o.push(`<path class="${c} limb" d="M${r1(B.l)},${r1(B.cy)} l-8,0 m0,0 a4,4 0 1 1 0,0.1 M${r1(B.r)},${r1(B.cy)} l8,0"/>`);
			o.push(`<text class="reading" x="${r1(B.cx)}" y="${r1(B.t - 8)}" text-anchor="middle">${reading} N</text>`);
			if (b.name) o.push(`<text class="bname" x="${r1(B.cx)}" y="${r1(B.b + 18)}" text-anchor="middle">${pesc(b.name)}</text>`);
			break;
		}
		case 'magnet': {
			// Two halves: N and S. pole: 'NS' (N on the left) or 'SN'.
			const [a, z] = (b.pole ?? 'NS').split('');
			o.push(`<rect class="${c}" x="${r1(B.l)}" y="${r1(B.t)}" width="${r1(B.w / 2)}" height="${r1(B.h)}" rx="3"/><rect class="${c} solid" x="${r1(B.cx)}" y="${r1(B.t)}" width="${r1(B.w / 2)}" height="${r1(B.h)}" rx="3"/>`);
			for (const [x, t] of [[B.l + B.w / 4, a], [B.cx + B.w / 4, z]]) o.push(`<text class="bname" x="${r1(x)}" y="${r1(B.cy + 5)}" text-anchor="middle">${t}</text>`);
			o.push(name(B.b + 18));
			break;
		}
		case 'air':
			for (const [dx, dy, r] of [[0, 0, 0.32], [-0.3, 0.12, 0.22], [0.28, 0.15, 0.24], [-0.1, -0.22, 0.2], [0.2, -0.2, 0.18]]) o.push(`<circle class="puff" cx="${r1(B.cx + dx * B.w)}" cy="${r1(B.cy + dy * B.h)}" r="${r1(r * Math.min(B.w, B.h))}"/>`);
			o.push(name(B.b + 18));
			break;
		case 'rope':
			// A rope: horizontal by default, or hanging (vertical: true).
			if (b.vertical) o.push(`<line class="${c} limb" x1="${r1(B.cx)}" y1="${r1(B.t)}" x2="${r1(B.cx)}" y2="${r1(B.b)}"/>`);
			else o.push(`<line class="${c} limb" x1="${r1(B.l)}" y1="${r1(B.cy)}" x2="${r1(B.r)}" y2="${r1(B.cy)}"/>`);
			break;
		case 'none':
			break;
		case 'ramp': {
			const up = b.up ?? 1;
			const [lo, hi] = up > 0 ? [B.l, B.r] : [B.r, B.l];
			o.push(`<path class="${c} solid" d="M${r1(lo)},${r1(B.b)} L${r1(hi)},${r1(B.b)} L${r1(hi)},${r1(B.t)} Z"/>`);
			o.push(name(B.b + 18));
			break;
		}
		case 'blob':
			o.push(`<ellipse class="${c}" cx="${r1(B.cx)}" cy="${r1(B.cy)}" rx="${r1(B.w / 2)}" ry="${r1(B.h / 2)}"/>`);
			if (b.name) o.push(`<text class="bname in" x="${r1(B.cx)}" y="${r1(B.cy + 6)}" text-anchor="middle">${pesc(b.name)}</text>`);
			break;
		case 'ball':
			o.push(`<circle class="${c}" cx="${r1(B.cx)}" cy="${r1(B.cy)}" r="${r1(B.w / 2)}"/>`);
			o.push(name(B.t - 8));
			break;
		case 'cart': case 'car': case 'truck': {
			const wr = Math.min(B.h * 0.22, 9), base = B.b - wr * 1.6;
			if (b.kind === 'truck') {
				const cab = B.w * 0.28, f = b.face ?? 1, cabL = f > 0 ? B.r - cab : B.l;
				o.push(`<rect class="${c}" x="${r1(f > 0 ? B.l : B.l + cab + 3)}" y="${r1(B.t)}" width="${r1(B.w - cab - 3)}" height="${r1(base - B.t)}" rx="4"/>`);
				o.push(`<rect class="${c}" x="${r1(cabL)}" y="${r1(B.t + B.h * 0.3)}" width="${r1(cab)}" height="${r1(base - B.t - B.h * 0.3)}" rx="5"/>`);
			} else if (b.kind === 'car') {
				o.push(`<path class="${c}" d="M${r1(B.l)},${r1(base)} L${r1(B.l)},${r1(B.t + B.h * 0.45)} L${r1(B.l + B.w * 0.22)},${r1(B.t + B.h * 0.45)} L${r1(B.l + B.w * 0.34)},${r1(B.t)} L${r1(B.r - B.w * 0.3)},${r1(B.t)} L${r1(B.r - B.w * 0.16)},${r1(B.t + B.h * 0.45)} L${r1(B.r)},${r1(B.t + B.h * 0.5)} L${r1(B.r)},${r1(base)} Z"/>`);
			} else o.push(`<rect class="${c}" x="${r1(B.l)}" y="${r1(B.t)}" width="${r1(B.w)}" height="${r1(base - B.t)}" rx="4"/>`);
			for (const x of [B.l + B.w * 0.2, B.r - B.w * 0.2]) o.push(`<circle class="wheel" cx="${r1(x)}" cy="${r1(B.b - wr)}" r="${r1(wr)}"/>`);
			// Vehicles: the name under the ground line, where nothing crowds it.
			if (b.name) o.push(`<text class="bname" x="${r1(B.cx)}" y="${r1(B.b + 24)}" text-anchor="middle">${pesc(b.name)}</text>`);
			break;
		}
		case 'earth': {
			o.push(`<path class="${c} earth" d="M${r1(B.l)},${r1(B.b)} L${r1(B.l)},${r1(B.t + 8)} Q${r1(B.cx)},${r1(B.t - 8)} ${r1(B.r)},${r1(B.t + 8)} L${r1(B.r)},${r1(B.b)}"/>`);
			if (b.name) o.push(`<text class="bname" x="${r1(B.cx)}" y="${r1(B.b + 2)}" text-anchor="middle">${pesc(b.name)}</text>`);
			break;
		}
		case 'table': {
			const th = Math.max(5, B.h * 0.14);
			o.push(`<rect class="${c}" x="${r1(B.l)}" y="${r1(B.t)}" width="${r1(B.w)}" height="${r1(th)}" rx="2"/>`);
			o.push(`<path class="${c} limb" d="M${r1(B.l + 8)},${r1(B.t + th)} L${r1(B.l + 8)},${r1(B.b)} M${r1(B.r - 8)},${r1(B.t + th)} L${r1(B.r - 8)},${r1(B.b)}"/>`);
			if (b.name) o.push(`<text class="bname" x="${r1(B.l + 14)}" y="${r1(B.b - 6)}" text-anchor="start">${pesc(b.name)}</text>`);
			break;
		}
		case 'balloon': {
			const f = b.face ?? 1, nx = f > 0 ? B.l : B.r;
			o.push(`<ellipse class="${c}" cx="${r1(B.cx)}" cy="${r1(B.cy)}" rx="${r1(B.w / 2)}" ry="${r1(B.h / 2)}"/>`);
			o.push(`<path class="${c}" d="M${r1(nx)},${r1(B.cy - 4)} l${r1(-f * 9)},-3 l0,14 l${r1(f * 9)},-3 z"/>`);
			// Air leaving backwards: puffs whose spread grows with time.
			if (mo.v && Object.values(mo.v).some((v) => Math.abs(v) > 0)) for (let i = 1; i <= 4; i++) o.push(`<circle class="puff" cx="${r1(nx - f * (12 + i * 11))}" cy="${r1(B.cy + (i % 2 ? -3 : 3) * i * 0.6)}" r="${r1(2 + i * 1.3)}"/>`);
			o.push(name(B.t - 8));
			break;
		}
		case 'hammer': {
			o.push(`<rect class="${c}" x="${r1(B.l)}" y="${r1(B.b - B.h * 0.28)}" width="${r1(B.w)}" height="${r1(B.h * 0.28)}" rx="3"/>`);
			o.push(`<line class="${c} limb" x1="${r1(B.cx)}" y1="${r1(B.b - B.h * 0.28)}" x2="${r1(B.cx)}" y2="${r1(B.t)}"/>`);
			if (b.name) o.push(`<text class="bname" x="${r1(B.l - 10)}" y="${r1(B.b - B.h * 0.1)}" text-anchor="end">${pesc(b.name)}</text>`);
			break;
		}
		case 'nail':
			o.push(`<path class="${c}" d="M${r1(B.l - 5)},${r1(B.t)} L${r1(B.r + 5)},${r1(B.t)} L${r1(B.r + 5)},${r1(B.t + 4)} L${r1(B.r)},${r1(B.t + 4)} L${r1(B.cx)},${r1(B.b)} L${r1(B.l)},${r1(B.t + 4)} L${r1(B.l - 5)},${r1(B.t + 4)} Z"/>`);
			o.push(name(B.b + 18));
			break;
		default:
			o.push(`<rect class="${c}" x="${r1(B.l)}" y="${r1(B.t)}" width="${r1(B.w)}" height="${r1(B.h)}" rx="5"/>`);
			if (b.name) o.push(`<text class="bname in" x="${r1(B.cx)}" y="${r1(B.cy + 6)}" text-anchor="middle">${pesc(b.name)}</text>`);
	}
	return o.join('');
}
