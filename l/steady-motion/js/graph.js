// Graphs of a motion, as they look in the notebook. The same drawing is used in the film, the exercises,
// the solutions and the teacher's plan. o = {k: 'xt' | 'vt', ms: [{m, x0, c, name}], T, Y, dt, dy, segs, pts, line, w, h}
import {at, dur, cuts, secs, num} from './motion.js?v=3012-s1';
export const INK = ['#1b2a80', '#d2553a'], LET = ['א', 'ב', 'ג', 'ד'];
export function frameOf(o) {
	const w = o.w ?? 520, h = o.h ?? 310, l = 46, r = 44, t = 34, b = 38;
	return {w, h, l, t, X: (s) => l + s / o.T * (w - l - r), Y: (y) => h - b - y / o.Y * (h - t - b), tOf: (px) => (px - l) / (w - l - r) * o.T, yOf: (py) => (h - b - py) / (h - t - b) * o.Y};
}
const val = (o, q, t) => at(q.m, t, q.x0 ?? 0)[o.k === 'vt' ? 'v' : 'x'];
// The line up to the time `upto`; a jump of the speed is drawn as an upright line.
export function lineD(o, q, upto = Infinity) {
	const F = frameOf(o), end = Math.min(upto, dur(q.m)), C = cuts(q.m), p = [];
	for (let i = 0; i < q.m.length; i++) {
		const a = C[i], b = Math.min(C[i + 1], end); if (a > end) break;
		const [T, v0, v1] = q.m[i], n = v0 === v1 || o.k === 'vt' ? 1 : 18;
		for (let j = 0; j <= n; j++) { const t = a + (b - a) * j / n, y = o.k === 'vt' ? v0 + (v1 - v0) * (t - a) / T : at(q.m, t, q.x0 ?? 0).x; p.push(`${F.X(t).toFixed(1)} ${F.Y(y).toFixed(1)}`); }
	}
	return p.length ? 'M' + p.join('L') : '';
}
export function graph(o) {
	const F = frameOf(o), {w, h, l} = F, dt = o.dt ?? 1, dy = o.dy ?? 1, y0 = F.Y(0), xe = F.X(o.T), ye = F.Y(o.Y); let s = '';
	for (let t = 0; t <= o.T + 1e-6; t += dt) s += `<path class="gl" d="M${F.X(t)} ${ye}V${y0}"/>${o.bare ? '' : `<text class="gt" x="${F.X(t)}" y="${y0 + 19}">${num(t)}</text>`}`;
	for (let y = 0; y <= o.Y + 1e-6; y += dy) s += `<path class="gl" d="M${l} ${F.Y(y)}H${xe}"/>${y && !o.bare ? `<text class="gt" x="${l - 15}" y="${F.Y(y) + 5}">${num(y)}</text>` : ''}`;
	s += `<path class="ax" d="M${l} ${y0}H${xe + 16}M${xe + 10} ${y0 - 5}l7 5l-7 5M${l} ${y0}V${ye - 12}M${l - 5} ${ye - 6}l5-7l5 7"/>`;
	s += `<text class="gx" x="${l + 6}" y="${ye - 14}" text-anchor="start">${o.k === 'vt' ? 'v (m/s)' : 'x (m)'}</text><text class="gx" x="${w - 4}" y="${y0 + 19}" text-anchor="end">t (s)</text>`;
	if (o.segs) { const C = cuts(o.ms[0].m); C.slice(1).forEach((c, i) => { if (i < C.length - 2) s += `<path class="sg" d="M${F.X(c)} ${ye}V${y0}"/>`; const x = F.X((C[i] + c) / 2); s += `<circle class="sc" cx="${x}" cy="${ye + 11}" r="11"/><text class="st" x="${x}" y="${ye + 16}">${LET[i]}</text>`; }); }
	o.ms.forEach((q, i) => {
		const c = q.c ?? INK[i];
		s += `<path class="cv" data-i="${i}" style="stroke:${c}" d="${o.line === false ? '' : lineD(o, q)}"/>`;
		if (o.pts) for (const t of secs(q.m)) s += `<circle class="pt" style="fill:${c}" data-t="${t}" cx="${F.X(t)}" cy="${F.Y(val(o, q, t))}" r="5.5"/>`;
		if (q.name) { const t = dur(q.m); s += `<text class="gn" style="fill:${c}" x="${F.X(t) - 6}" y="${F.Y(val(o, q, t)) + (q.dy ?? -10)}" text-anchor="end">${q.name}</text>`; }
		s += `<circle class="cur" data-c="${i}" style="fill:${c}" r="0"/>`;
	});
	return `<svg class="graph" data-k="${o.k}" viewBox="0 0 ${w} ${h}" direction="ltr" role="img" aria-label="${o.k === 'vt' ? 'גרף מהירות-זמן' : 'גרף מקום-זמן'}">${s}</svg>`;
}
// A graph on the page follows a motion that is playing: the line grows (grow) or a dot runs along it.
export function follow(svg, o, t, grow = false) {
	const F = frameOf(o); o.ms.forEach((q, i) => {
		const u = Math.min(t, dur(q.m)), c = svg.querySelector(`[data-c="${i}"]`); if (!c) return; c.setAttribute('cx', F.X(u)); c.setAttribute('cy', F.Y(val(o, q, u))); c.setAttribute('r', 8);
		if (grow) svg.querySelector(`[data-i="${i}"]`).setAttribute('d', lineD(o, q, u));
	});
	if (grow) svg.querySelectorAll('.pt').forEach((p) => { p.style.opacity = +p.dataset.t <= t + 0.02 ? 1 : 0; });
}
// A ball on a string seen from above; the string breaks when the ball is on the right. Three possible paths.
export const spinFig = () => {
	const dot = ([t, x, y]) => `<circle class="sc" cx="${x}" cy="${y}" r="13"/><text class="st" x="${x}" y="${y + 5}">${t}</text>`;
	return `<svg class="graph" viewBox="0 0 420 300" direction="ltr" role="img" aria-label="כדור על חוט, מבט מלמעלה"><circle cx="150" cy="180" r="90" fill="none" stroke="#9aa6c8" stroke-width="2.5" stroke-dasharray="7 6"/><path d="M150 180H186M200 180H240" stroke="#1c2140" stroke-width="3"/><path d="M188 170l10 20" stroke="#d2553a" stroke-width="4"/><circle cx="150" cy="180" r="5" fill="#1c2140"/><g fill="none" stroke="#1b2a80" stroke-width="4"><path d="M240 162V36M232 49l8-13l8 13"/><path d="M239 166A90 90 0 0 0 162 91M175 84l-14 7l12 10"/><path d="M258 180H380M367 172l13 8l-13 8"/></g><circle cx="240" cy="180" r="14" fill="#E8891C" stroke="#1c2140" stroke-width="2.5"/>${[['א', 266, 50], ['ב', 158, 66], ['ג', 372, 154]].map(dot).join('')}<text class="gt" x="196" y="214">החוט נקרע</text></svg>`;
};
