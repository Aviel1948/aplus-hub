// Triangles from three given parts, by exact trigonometry (pupils never see it). A = (0, 0), B on the x axis, C above.
const R = Math.PI / 180;
export const sas = (c, A, b) => [[0, 0], [c, 0], [b * Math.cos(A * R), b * Math.sin(A * R)]]; // AB, ∠A, AC
export const asa = (A, c, B) => sas(c, A, c * Math.sin(B * R) / Math.sin((A + B) * R)); // ∠A, AB, ∠B
export const sss = (a, b, c) => sas(c, Math.acos((b * b + c * c - a * a) / (2 * b * c)) / R, b); // BC, AC, AB
export const len = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
export const ang = (p, q, r) => { const a = Math.atan2(q[1] - p[1], q[0] - p[0]), b = Math.atan2(r[1] - p[1], r[0] - p[0]); let d = Math.abs(a - b) / R; return d > 180 ? 360 - d : d; }; // at p
// Turn by t degrees, mirror first if flip, then move.
export const put = (pts, {t = 0, flip = false, at = [0, 0]} = {}) => pts.map(([x, y]) => { const u = flip ? -x : x, c = Math.cos(t * R), s = Math.sin(t * R); return [u * c - y * s + at[0], u * s + y * c + at[1]]; });
