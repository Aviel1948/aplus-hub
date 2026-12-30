// The machine: a ring with 60 teeth on the inside, and a small gear with r teeth that rolls in it without slipping.
export const RING = 60, U = 0.05; // one tooth of radius = 0.05 world units, so the ring's radius is 3
export const gcd = (a, b) => (b ? gcd(b, a % b) : a);
export const points = (r) => RING / gcd(RING, r);  // corners of the closed star
export const laps = (r) => r / gcd(RING, r);       // times around the ring until it closes
export const lapTime = (speed) => RING / speed;    // seconds for one lap, speed in teeth per second
export const TAU = Math.PI * 2;
// a = angle travelled around the ring, hole = how far out the pen sits (0..1), dir = +1 / -1
export function place(r, a, hole = 0.9, dir = 1) {
	const c = (RING - r) * U, spin = -a * (RING - r) / r, d = hole * r * U;
	return {cx: c * Math.cos(a), cy: dir * c * Math.sin(a), spin: dir * spin, x: c * Math.cos(a) + d * Math.cos(spin), y: dir * (c * Math.sin(a) + d * Math.sin(spin))};
}
