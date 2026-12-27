// The building blocks of the sky, shared by the lesson (cosmos.js) and the glasses film
// (src/lightride): textures drawn by code (no downloads), the Earth with its real continents, the
// eight planets, the Sun, spiral galaxies and star fields. Everything is seeded, so a film frame is
// always drawn the same way.
import * as THREE from 'three';

export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = (k) => { const u = clamp(k); return u * u * (3 - 2 * u); };
export const mulberry = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

export function canvasTex(w, h, draw, srgb = true) {
	const c = document.createElement('canvas'); c.width = w; c.height = h;
	draw(c.getContext('2d', {willReadFrequently: true}), w, h);
	const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const memo = (f) => { let v; return () => (v ??= f()); };

// ---- value noise (tileable in x with period px) -------------------------------------------------
const HASH = (() => { const r = mulberry(77), a = new Float32Array(65536); for (let i = 0; i < 65536; i++) a[i] = r(); return a; })();
const hsh = (x, y, s) => HASH[(x * 374761 + y * 668265 + s * 69069) & 65535];
function vnoise(x, y, s, px) {
	const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi;
	fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
	const m = (v) => (px ? ((v % px) + px) % px : v & 1023), a = m(xi), b = m(xi + 1);
	return (hsh(a, yi, s) * (1 - fx) + hsh(b, yi, s) * fx) * (1 - fy) + (hsh(a, yi + 1, s) * (1 - fx) + hsh(b, yi + 1, s) * fx) * fy;
}
export function fbm(x, y, s = 0, oct = 5, px = 0) { let v = 0, a = 0.5, n = 0; for (let o = 0; o < oct; o++) { v += a * vnoise(x, y, s + o * 13, px); n += a; a *= 0.5; x *= 2; y *= 2; px *= 2; } return v / n; }
function pixels(w, h, f) {
	return (g) => {
		const im = g.createImageData(w, h), d = im.data;
		for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const c = f(x / w, y / h, x, y); d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = c[3] ?? 255; }
		g.putImageData(im, 0, 0);
	};
}
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const ramp = (stops, k) => { k = clamp(k); for (let i = 1; i < stops.length; i++) if (k <= stops[i][0]) return mix(stops[i - 1][1], stops[i][1], (k - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0])); return stops.at(-1)[1]; };

// ---- soft lights --------------------------------------------------------------------------------
const radial = (n, stops) => memo(() => canvasTex(n, n, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); for (const [k, a] of stops) r.addColorStop(k, `rgba(255,255,255,${a})`); g.fillStyle = r; g.fillRect(0, 0, w, w); }));
export const GLOW = radial(256, [[0, 1], [0.12, 0.72], [0.3, 0.26], [0.6, 0.06], [1, 0]]);
export const SOFT = radial(64, [[0, 1], [0.35, 0.55], [1, 0]]);
export const FLARE = memo(() => canvasTex(256, 256, (g, w) => {
	const c = w / 2, r = g.createRadialGradient(c, c, 0, c, c, c * 0.5); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.15, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)');
	g.fillStyle = r; g.fillRect(0, 0, w, w);
	for (const [dx, dy] of [[1, 0], [0, 1]]) { const l = g.createLinearGradient(c - dx * c, c - dy * c, c + dx * c, c + dy * c); l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(0.5, 'rgba(255,255,255,.9)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(dx ? 0 : c - 1.2, dy ? 0 : c - 1.2, dx ? w : 2.4, dy ? w : 2.4); }
}));
export function sprite(tex, size, {color = 0xffffff, opacity = 1} = {}) {
	const s = new THREE.Sprite(new THREE.SpriteMaterial({map: tex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false}));
	s.scale.setScalar(size); return s;
}
// Round points with their own colour and size. px: size in screen pixels; otherwise in world units.
export function points(n, f, {px = false, opacity = 1, scale = 1} = {}) {
	const p = new Float32Array(n * 3), c = new Float32Array(n * 3), z = new Float32Array(n), col = new THREE.Color();
	for (let i = 0; i < n; i++) { const q = f(i); p[i * 3] = q[0]; p[i * 3 + 1] = q[1]; p[i * 3 + 2] = q[2]; col.set(q[3]); const b = q[5] ?? 1; c[i * 3] = col.r * b; c[i * 3 + 1] = col.g * b; c[i * 3 + 2] = col.b * b; z[i] = q[4] ?? 1; }
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('col', new THREE.BufferAttribute(c, 3)); g.setAttribute('sz', new THREE.BufferAttribute(z, 1));
	const m = new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false, uniforms: {op: {value: opacity}, k: {value: scale}, vh: {value: 1080}},
		vertexShader: `attribute vec3 col; attribute float sz; varying vec3 vC; varying float vA; uniform float k, vh;
			void main(){ vC = col; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
				float s = ${px ? 'sz * k * vh / 1080.0' : 'sz * k * projectionMatrix[1][1] * vh * 0.5 / max(-mv.z, 0.001)'}; vA = min(1.0, s * s / 2.2); gl_PointSize = clamp(s, 1.5, 160.0); }`,
		fragmentShader: `uniform float op; varying vec3 vC; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = max(0.0, 1.0 - d); a = a * a * (1.0 + a); gl_FragColor = vec4(vC * a * vA * op, 1.0); #include <colorspace_fragment>
			}`.replace(' #include', '\n#include')});
	const o = new THREE.Points(g, m); o.frustumCulled = false; o.onBeforeRender = (r) => { m.uniforms.vh.value = r.domElement.height; };
	return o;
}

// ---- the Earth: its real continents (rough outlines, longitude and latitude) --------------------
const LAND = [
	[-17,15,-16,22,-9,32,-6,35.5,10,37,11,33.5,20,31,25,32,32,31,34,27.5,37,21,39.5,15.5,43,11.5,51,12,49,6,44,1,39.5,-5,40.7,-14.5,35.5,-22,32.5,-27,27,-34,18.5,-34.5,15,-27,12,-17,13.5,-9,9,-1,9.5,4,4,6.3,-4,5,-8,4.5,-13.5,9],
	[-9,37,-9,43,-1.5,43.5,-4.5,48.5,2,51,8,54,8,57,10.5,57.5,11,54,20,54.5,24,59,30,60,22,60.5,21.5,63,25,65.5,18,61,17,57,13,55.5,11,59,5.5,59,6,62.5,14,68,25,71,40,67,44,68.5,60,69,68,73,80,73,104,77.5,113,74,130,71,140,72.5,160,70,180,69,178,65,170,60,163,58,157,51.5,156,57,163,62,155,59.5,142,59,135,54.5,141,52,135,44,128,39.5,129,35.5,126,34.5,125,39.5,118,39,122,37,119,35,122,30,116,23,108,21.5,109,12,105,9,100,13.5,99,9,103.5,1.5,98,8,98,16,94,16,91,22.5,86,20,80,15,80,11,77.5,8,73,17,72.5,21,67,24.5,57,25.5,51,28,48,30,51,25,56,26,59.5,22.5,52,16,43.5,12.7,39,21,35,28,32.3,31,34.5,31.8,36,36.5,27,37,26.5,40,33,42,41,41,37,46,31,46,28,42,23.5,40.5,24,38,22.5,36.5,19.5,41,13.5,45.5,18.5,40,16,38,12,42,8.5,44.3,3,43,3,41.5,-0.5,38.5,-2,36.8,-5.5,36],
	[-5,50,1,51,1.5,53,-2,56,-2,57.7,-5,58.6,-6,56,-3,54,-4.5,52], [-10,52,-6,52.3,-6,55,-8,55.2,-10,54], [-24,65,-19,63.4,-14,65,-17,66.5,-22,66.3],
	[-168,66,-156,71,-128,70,-110,68,-95,68,-93,61,-82,55,-79,52,-78,58,-77,62.5,-65,59,-56,52.5,-66,50,-61,46,-70,43.5,-74,40,-76,35,-81,31,-80,25.5,-83,29.5,-90,29.5,-97,27.5,-97.5,22,-94,18,-90.5,21,-87,21.3,-88.5,16,-83.5,15,-82,9,-77.5,8,-80,7.5,-87,12.5,-95,16,-105.5,20,-112,28.5,-114.5,31.5,-110,23,-115,29,-117.5,33.5,-124,40,-124,48,-132,55,-140,60,-150,60.5,-162,55,-158,58.5,-166,61],
	[-45,60,-53,66,-57,74.5,-70,77,-60,82,-30,83.5,-18,78,-22,70.5,-38,65.5], [-65,62,-78,64.5,-73,68,-88,71,-80,73.7,-68,70.5,-62,66], [-117,70,-105,69,-105,73,-116,73], [-90,77,-78,76.5,-64,82,-80,83,-95,81],
	[-77,8,-72,12,-62,10.5,-51,4.5,-50,0,-44,-2.5,-35,-6,-39,-14,-41,-22,-48,-26,-54,-34,-58,-35,-57.5,-38,-62,-39,-65,-43,-68,-50,-66,-55,-74,-52,-73.5,-42,-71,-30,-70.5,-18.5,-76,-14,-81,-5,-80,1],
	[114,-22,122,-18,129,-15,136,-12,136,-15,140.5,-17.5,142.5,-10.8,146,-19,153,-26,150,-37.5,144,-38.5,138,-35,131,-31.5,123.5,-34,115.5,-34.5], [145,-41,148,-41,147,-43.5],
	[173,-35,178,-38,175,-41.5], [173,-41,171,-44.5,167,-46,170,-43], [49,-12,50,-16,47,-25,44,-23,44.5,-16.5], [95,5.5,104,-2,105.5,-6,101,-2.5], [105,-6.5,114,-7.5,114,-8.6,106,-7.5],
	[109,1,117,7,118.5,1,115,-4,110,-2], [119,-5,120,1,125,1.5,121,-1,122.5,-5], [131,-1,141,-2.7,147.5,-6,150.5,-10.5,143,-8.5,138,-8], [130,31.5,135,33.5,140,35,142,39.5,141,41.5,139,38,132,35], [140,42,145,43.5,142,45.5],
	[120.5,18.5,122,14,126,7,122,7,120,15], [80,9.5,81.8,7,80,6], [-85,22,-74,20,-77,20,-83,23], [-74,19.8,-68.5,18.5,-74,18.2],
];
const SEA = [[47,45,53,46,54,37,49,37.5,50,40], [-88,47,-84,46.5,-82,43,-87,42]];
const DESERT = [[8,24,30,8], [47,24,12,8], [62,41,14,5], [88,41,16,5], [104,43,12,4], [132,-25,14,7], [-111,32,8,6], [21,-24,6,5], [-69,-23,3,7], [-68,-44,4,6], [68,28,5,4], [57,32,8,5]];
const landMask = memo(() => { // the outlines, softened, then roughened with noise into coastlines
	const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H;
	const g = c.getContext('2d', {willReadFrequently: true}); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.filter = 'blur(2.5px)';
	const poly = (p, col) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo((p[i] + 180) / 360 * W, (90 - p[i + 1]) / 180 * H); g.closePath(); g.fill(); };
	LAND.forEach((p) => poly(p, '#fff')); SEA.forEach((p) => poly(p, '#000'));
	const d = g.getImageData(0, 0, W, H).data, m = new Float32Array(W * H);
	for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = d[(y * W + x) * 4] / 255; const lat = 90 - y / H * 180; v += (fbm(x / 14, y / 14, 3, 4, 0) - 0.5) * 0.75 * (v > 0.02 || lat < -60 ? 1 : 0); if (lat < -69) v += (-69 - lat) / 4; m[y * W + x] = v; }
	return {m, W, H};
});
const landAt = (x, y, w, h) => { const {m, W, H} = landMask(); return m[Math.min(H - 1, Math.floor(y / h * H)) * W + Math.min(W - 1, Math.floor(x / w * W))]; };
export const EARTH = memo(() => canvasTex(1024, 512, pixels(1024, 512, (u, v, x, y) => {
	const l = landAt(x, y, 1024, 512), lat = 90 - v * 180, lon = u * 360 - 180, al = Math.abs(lat), n = fbm(x / 10, y / 10, 21, 4), n2 = fbm(x / 40, y / 40, 9, 3);
	let c;
	if (l > 0.5) {
		let dry = 0; for (const [a, b, ra, rb] of DESERT) dry = Math.max(dry, Math.exp(-(((lon - a) / ra) ** 2 + ((lat - b) / rb) ** 2) * 1.1));
		const green = mix([34, 74, 30], [92, 108, 52], clamp((al - 6) / 34 + (n2 - 0.5))), cold = clamp((al - 52) / 16);
		c = mix(mix(green, [98, 100, 78], cold), [196, 158, 104], clamp(dry * 1.35 + (n2 - 0.5) * 0.5));
		c = c.map((q) => q * (0.78 + 0.44 * n));
		const snow = clamp((al - 66 + (n - 0.5) * 14) / 6) * (lat < 0 || (lon > -75 && lon < -10) || al > 74 ? 1 : 0.35); c = mix(c, [236, 242, 248], snow);
	} else { c = mix([12, 52, 120], [30, 112, 150], clamp((l - 0.05) * 2.4)); c = c.map((q) => q * (0.9 + 0.2 * n2)); const ice = clamp((lat - 80 + (n - 0.5) * 8) / 4); c = mix(c, [228, 238, 246], ice); }
	return c;
})));
export const EARTH_ROUGH = memo(() => canvasTex(512, 256, pixels(512, 256, (u, v, x, y) => { const q = landAt(x, y, 512, 256) > 0.5 ? 235 : 150; return [q, q, q]; }), false));
export const EARTH_NIGHT = memo(() => canvasTex(1024, 512, (g, w, h) => {
	const r = mulberry(5); g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
	const HOT = [[8, 48, 16, 8], [35, 32, 3, 3], [77, 23, 10, 9], [115, 32, 9, 9], [138, 36, 5, 4], [-80, 39, 14, 7], [-120, 37, 4, 6], [-47, -22, 6, 6], [28, -27, 5, 4], [6, 8, 6, 3], [31, 29, 2, 4], [110, -7, 6, 2], [50, 27, 5, 4], [147, -36, 6, 4]];
	for (let i = 0; i < 26000; i++) { const x = r() * w, y = h * (0.1 + 0.75 * r()); if (landAt(x, y, w, h) < 0.52) continue; const lon = x / w * 360 - 180, lat = 90 - y / h * 180; let k = 0.03; for (const [a, b, ra, rb] of HOT) k = Math.max(k, Math.exp(-(((lon - a) / ra) ** 2 + ((lat - b) / rb) ** 2))); if (r() > k) continue; g.fillStyle = `rgba(255,${185 + r() * 50},${110 + r() * 60},${0.35 + r() * 0.6})`; const s = r() > 0.93 ? 2 : 1; g.fillRect(x, y, s, s); }
}));
export const EARTH_CLOUDS = memo(() => canvasTex(1024, 512, pixels(1024, 512, (u, v) => {
	const lat = Math.abs(v - 0.5) * 2, w = fbm(u * 6, v * 5, 41, 3, 6), n = fbm(u * 10 + w * 1.6, v * 12 + w * 2.2, 51, 6, 0), n0 = fbm((u - 1) * 10 + w * 1.6, v * 12 + w * 2.2, 51, 6, 0), k = clamp((u - 0.94) / 0.06), q = n * (1 - k) + n0 * k;
	const belt = 0.5 + 0.1 * Math.cos(lat * 9) - 0.08 * Math.exp(-(((lat - 0.28) / 0.12) ** 2)); return [255, 255, 255, 255 * clamp((q - 1 + belt) * 4.2) * 0.92];
})));
// The atmosphere's blue rim. sun: direction to the Sun (world).
export function rim(r, color, pw, k, sun) {
	return new THREE.Mesh(new THREE.SphereGeometry(r, 64, 32), new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: {col: {value: new THREE.Color(color)}, sun: {value: sun}},
		vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
		fragmentShader: `uniform vec3 col, sun; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - max(dot(vN, vV), 0.0), ${pw.toFixed(1)}); float lit = 0.06 + 0.94 * smoothstep(-0.35, 0.5, dot(vN, sun)); gl_FragColor = vec4(col * f * lit * ${k.toFixed(2)}, 1.0); }`}));
}
export function makeEarth(R, sun, {seg = 96} = {}) {
	const g = new THREE.Group(), tilt = new THREE.Group(); tilt.rotation.z = 0.41; g.add(tilt);
	const mat = new THREE.MeshStandardMaterial({map: EARTH(), roughnessMap: EARTH_ROUGH(), roughness: 1, metalness: 0, emissiveMap: EARTH_NIGHT(), emissive: 0xffffff, emissiveIntensity: 1.5});
	mat.onBeforeCompile = (sh) => { sh.uniforms.sunW = {value: sun};
		sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWN;').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvWN = normalize(mat3(modelMatrix) * objectNormal);');
		sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWN; uniform vec3 sunW;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= smoothstep(0.08, -0.16, dot(normalize(vWN), sunW));'); };
	const ball = new THREE.Mesh(new THREE.SphereGeometry(R, seg, seg / 2), mat); tilt.add(ball);
	const clouds = new THREE.Mesh(new THREE.SphereGeometry(R * 1.011, seg, seg / 2), new THREE.MeshStandardMaterial({map: EARTH_CLOUDS(), transparent: true, depthWrite: false, roughness: 1})); tilt.add(clouds);
	g.add(rim(R * 1.035, 0x5ab4ff, 2.8, 1.1, sun));
	g.spin = (a) => { ball.rotation.y = a; clouds.rotation.y = a * 1.15; };
	return Object.assign(g, {ball, clouds});
}

// ---- the other planets --------------------------------------------------------------------------
const bands = (stops, {turb = 0.05, freq = 1, seed = 1, spot = null} = {}) => memo(() => canvasTex(512, 256, pixels(512, 256, (u, v) => {
	const w = fbm(u * 8, v * 14, seed, 4, 8), k = v + (w - 0.5) * turb, f = fbm(u * 6, v * 60, seed + 5, 3, 6);
	let c = ramp(stops, (k * freq) % 1).map((q) => q * (0.9 + 0.2 * f));
	if (spot) { const d = ((u - spot[0]) / 0.045) ** 2 + ((v - spot[1]) / 0.045) ** 2; c = mix(c, spot[2], clamp(1.4 - d)); }
	return c;
})));
const rocky = (a, b, c2, seed, cap = 0) => memo(() => canvasTex(512, 256, pixels(512, 256, (u, v) => {
	const n = fbm(u * 8, v * 6, seed, 6, 8), m = fbm(u * 24, v * 16, seed + 3, 4, 24); let c = mix(a, b, clamp((n - 0.3) * 2.4)); c = mix(c, c2, clamp((m - 0.55) * 3)); c = c.map((q) => q * (0.85 + 0.3 * m));
	const lat = Math.abs(v - 0.5) * 2; return cap ? mix(c, [240, 242, 246], clamp((lat - cap + (m - 0.5) * 0.12) * 18)) : c;
})));
// Craters: a dark floor, a bright rim on the sunny side, a few with rays. Stretched near the poles, as the map needs.
const cratered = (base, seed, n) => memo(() => canvasTex(1024, 512, (g, w, h) => {
	const r = mulberry(seed); g.imageSmoothingQuality = 'high'; g.drawImage(base().image, 0, 0, w, h);
	for (let i = 0; i < n; i++) {
		const y = h * (0.08 + 0.84 * r()), x = w * r(), R = 0.9 + 11 * r() ** 9 + 1.6 * r(), sx = 1 / Math.max(0.3, Math.sin(y / h * Math.PI));
		for (const o of [0, -w, w]) { g.save(); g.translate(x + o, y); g.scale(sx, 1);
			if (i % 60 === 7) { g.strokeStyle = 'rgba(240,238,232,0.13)'; for (let k = 0; k < 22; k++) { const a = k * 0.2856 + 0.1 * Math.sin(k * 7 + i); g.lineWidth = 1.4; g.beginPath(); g.moveTo(Math.cos(a) * 5, Math.sin(a) * 5); g.lineTo(Math.cos(a) * (30 + 26 * Math.sin(k * 3.7) ** 2), Math.sin(a) * (30 + 26 * Math.sin(k * 3.7) ** 2)); g.stroke(); } }
			g.fillStyle = 'rgba(52,50,52,0.2)'; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill();
			g.lineWidth = Math.max(0.8, R * 0.2); g.strokeStyle = 'rgba(244,240,232,0.34)'; g.beginPath(); g.arc(0, 0, R, 0.2, 2.9); g.stroke(); g.strokeStyle = 'rgba(20,18,22,0.26)'; g.beginPath(); g.arc(0, 0, R, 3.4, 6); g.stroke(); g.restore(); }
	}
}));
export const TEX = {
	mercury: cratered(rocky([92, 86, 80], [160, 150, 138], [70, 64, 60], 61), 62, 380), moon: cratered(rocky([118, 118, 122], [196, 194, 190], [96, 96, 102], 71), 72, 900), mars: rocky([120, 58, 34], [204, 112, 66], [92, 48, 36], 81, 0.88),
	venus: bands([[0, [214, 186, 132]], [0.3, [240, 220, 172]], [0.55, [222, 190, 134]], [0.8, [244, 226, 184]], [1, [208, 178, 126]]], {turb: 0.35, seed: 15}),
	jupiter: bands([[0, [120, 104, 92]], [0.18, [206, 186, 160]], [0.3, [158, 104, 72]], [0.38, [232, 218, 196]], [0.52, [240, 230, 212]], [0.6, [166, 108, 74]], [0.68, [222, 200, 172]], [0.82, [180, 148, 120]], [1, [112, 98, 90]]], {turb: 0.045, seed: 25, spot: [0.62, 0.64, [196, 84, 56]]}),
	saturn: bands([[0, [150, 128, 92]], [0.25, [222, 196, 144]], [0.45, [240, 220, 172]], [0.6, [214, 186, 134]], [0.8, [228, 204, 156]], [1, [146, 124, 90]]], {turb: 0.02, seed: 35}),
	uranus: bands([[0, [150, 208, 214]], [0.5, [172, 226, 230]], [1, [146, 204, 212]]], {turb: 0.02, seed: 45}),
	neptune: bands([[0, [40, 74, 170]], [0.35, [62, 108, 214]], [0.55, [52, 92, 198]], [0.75, [74, 122, 224]], [1, [36, 66, 158]]], {turb: 0.06, seed: 55, spot: [0.4, 0.6, [28, 50, 130]]}),
	earth: EARTH,
};
const RINGS = memo(() => canvasTex(512, 4, pixels(512, 4, (u) => { const gap = u > 0.66 && u < 0.71 ? 0.05 : 1, f = fbm(u * 60, 0.5, 91, 3); const k = 190 + 60 * f; return [k, k * 0.88, k * 0.68, 255 * gap * clamp(0.25 + 1.1 * f) * clamp(u * 9) * clamp((1 - u) * 14)]; })));
export function makePlanet(name, r) {
	const g = new THREE.Group(), m = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 24), new THREE.MeshStandardMaterial({map: TEX[name](), roughness: 0.9, metalness: 0})); g.add(m); g.ball = m;
	if (name === 'saturn') {
		const rg = new THREE.RingGeometry(r * 1.25, r * 2.25, 128, 1), p = rg.attributes.position, uv = rg.attributes.uv;
		for (let i = 0; i < p.count; i++) uv.setXY(i, (Math.hypot(p.getX(i), p.getY(i)) / r - 1.25), 0.5);
		const ring = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({map: RINGS(), transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false})); ring.rotation.x = -Math.PI / 2; const t = new THREE.Group(); t.rotation.z = 0.42; t.rotation.x = 0.12; t.add(ring); g.add(t);
	}
	return g;
}

// ---- the Sun: a boiling surface and a corona ----------------------------------------------------
const NOISE = `float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
	float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
	float f3(vec3 p){ return n3(p) * 0.5 + n3(p * 2.1) * 0.27 + n3(p * 4.3) * 0.15 + n3(p * 8.7) * 0.08; }`;
export function makeSun(r, {tint = [1, 0.62, 0.2], hot = [1, 0.95, 0.72], glow = 0xffa640} = {}) {
	const g = new THREE.Group(), u = {t: {value: 0}, a: {value: V3(...tint)}, b: {value: V3(...hot)}};
	g.add(new THREE.Mesh(new THREE.SphereGeometry(r, 64, 32), new THREE.ShaderMaterial({uniforms: u, fog: false, toneMapped: false,
		vertexShader: 'varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ vP = normalize(position); vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
		fragmentShader: `uniform float t; uniform vec3 a, b; varying vec3 vP; varying vec3 vN; varying vec3 vV; ${NOISE}
			void main(){ float q = f3(vP * 5.0 + f3(vP * 3.0 + t * 0.05) * 1.6 + t * 0.03); float fine = n3(vP * 34.0 + t * 0.2); float mu = max(dot(vN, vV), 0.0);
				float k = smoothstep(0.25, 0.72, q) * 0.8 + fine * 0.22; vec3 c = mix(a * 0.85, b, k) * (0.62 + 0.5 * pow(mu, 0.5)); c += a * pow(1.0 - mu, 3.0) * 0.6; gl_FragColor = vec4(c, 1.0); }`})));
	g.glow = sprite(GLOW(), r * 6.4, {color: glow, opacity: 0.9}); g.add(g.glow, g.flare = sprite(FLARE(), r * 9, {color: 0xffe2b0, opacity: 0.28}));
	g.tick = (t) => { u.t.value = t; }; return g;
}

// ---- spiral galaxies ----------------------------------------------------------------------------
// A face-on picture: a warm bar and bulge, blue arms with pink star nurseries and dark dust lanes.
const PITCH = 3.1;
const armAt = (a, r, n) => 0.5 + 0.5 * Math.cos(n * (a - PITCH * Math.log(r * 9 + 0.35)));
export function galaxyTex(size, seed, {arms = 2, bar = 1, blue = 1} = {}) {
	return canvasTex(size, size, pixels(size, size, (u, v) => {
		const x = (u - 0.5) * 2, y = (v - 0.5) * 2, r = Math.hypot(x, y); if (r > 1) return [0, 0, 0, 255];
		const a = Math.atan2(y, x), n = fbm(u * 14, v * 14, seed, 5), n2 = fbm(u * 46, v * 46, seed + 9, 3);
		const main = armAt(a, r, arms) ** 2.2, sub = armAt(a + 0.8, r, arms * 2) ** 3 * 0.45, dust = armAt(a + 0.32, r, arms) ** 9;
		const disc = Math.exp(-r * 3.1) * clamp((1 - r) * 4), armK = clamp(r * 5 - 0.5);
		let b = disc * (0.32 + (main + sub) * (0.55 + 1.5 * (n - 0.28)) * armK * 1.9);
		b *= 1 - clamp(dust * 0.75 * armK * (0.5 + n)) * 0.85;
		const bx = x * Math.cos(0.5) + y * Math.sin(0.5), by = -x * Math.sin(0.5) + y * Math.cos(0.5), core = Math.exp(-(bx * bx * (bar ? 26 : 60) + by * by * (bar ? 110 : 60))) * 1.25 + Math.exp(-r * 22) * 1.3;
		const pink = clamp((n2 - 0.68) * 7) * main * armK * disc * 3.4;
		const w = clamp(1 - r * 2.6); const cold = [120 + 40 * (1 - blue), 160, 255], warm = [255, 206, 142], c = mix(cold, warm, w);
		return [c[0] * b * 1.25 + 255 * core + 255 * pink, c[1] * b * 1.25 + 224 * core + 84 * pink, c[2] * b * 1.25 + 172 * core + 150 * pink, 255];
	}));
}
export function makeGalaxy(R, {seed = 1, n = 16000, tex = 1024, arms = 2, bar = 1, blue = 1, star = 1} = {}) {
	const g = new THREE.Group(), r = mulberry(seed * 991), T = galaxyTex(tex, seed, {arms, bar, blue});
	const disc = new THREE.Mesh(new THREE.PlaneGeometry(2 * R, 2 * R), new THREE.MeshBasicMaterial({map: T, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false}));
	disc.rotation.x = -Math.PI / 2; g.add(disc);
	const pts = points(n, () => {
		let rr, a; for (let i = 0; i < 12; i++) { rr = -Math.log(1 - r() * 0.95) / 3.1; a = r() * 6.2832; if (rr < 0.99 && (rr < 0.12 || r() < 0.12 + armAt(a, rr, arms) ** 2.2)) break; }
		rr = Math.min(rr, 0.99); const thick = (0.012 + 0.085 * Math.exp(-rr * 14)) * R, h = (r() + r() + r() - 1.5) * thick * 1.4, w = clamp(1 - rr * 2.6), q = r();
		const col = w > 0.45 || q > 0.75 ? 0xffd9a6 : q > 0.72 ? 0xff9ac0 : q > 0.4 ? 0xcfdcff : 0x9fc0ff;
		return [Math.cos(a) * rr * R, h, Math.sin(a) * rr * R, col, (r() ** 6 * 0.022 + 0.0045) * R * star, (0.5 + 0.7 * r()) * (0.05 + 0.95 * clamp((rr - 0.06) / 0.36) ** 1.5)]; // y of the picture runs with z
	});
	g.add(pts); g.add(g.core = sprite(GLOW(), R * 0.62, {color: 0xffcf94, opacity: 0.2}));
	return Object.assign(g, {disc, pts});
}
// Small pictures of many kinds of galaxies, for a sky full of them.
export const FIELD = memo(() => [[1, 2, 1], [2, 2, 0], [3, 3, 0], [4, 4, 1]].map(([s, arms, bar]) => galaxyTex(160, 100 + s, {arms, bar})).concat([
	canvasTex(96, 96, pixels(96, 96, (u, v) => { const x = (u - 0.5) * 2, y = (v - 0.5) * 2, b = Math.exp(-(x * x * 14 + y * y * 22)) + Math.exp(-Math.hypot(x, y) * 14) * 0.7; const k = clamp((1 - Math.hypot(x, y)) * 3); return [255 * b * k, 214 * b * k, 158 * b * k]; }))]));
// n galaxies as tilted quads: place(i, rnd) → [x, y, z, size, tint?]
export function galaxyField(n, seed, place) {
	const g = new THREE.Group(), r = mulberry(seed), T = FIELD(), per = T.map(() => []);
	for (let i = 0; i < n; i++) per[Math.floor(r() ** 1.2 * T.length)].push(place(i, r));
	const q = new THREE.Quaternion(), e = new THREE.Euler(), m = new THREE.Matrix4(), c = new THREE.Color(), geo = new THREE.PlaneGeometry(1, 1);
	per.forEach((L, k) => {
		if (!L.length) return;
		const im = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({map: T[k], transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false}), L.length);
		L.forEach((p, i) => { e.set(r() * 6.28, r() * 6.28, r() * 6.28); q.setFromEuler(e); m.compose(V3(p[0], p[1], p[2]), q, V3(p[3], p[3], p[3])); im.setMatrixAt(i, m); im.setColorAt(i, c.set(p[4] ?? [0xffffff, 0xffe2c0, 0xcfe0ff, 0xffc6a0][Math.floor(r() * 4)]).multiplyScalar(0.8 + 0.6 * r())); });
		im.frustumCulled = false; g.add(im);
	});
	return g;
}

// ---- our night sky: the Milky Way as a band (an equirectangular picture) and crisp stars ---------
export const SKYTEX = memo(() => canvasTex(2048, 1024, (g, w, h) => {
	pixels(512, 256, (u, v) => {
		const lat = (v - 0.5) * 2, n = fbm(u * 16, v * 10, 31, 5, 16), n2 = fbm(u * 32, v * 22, 37, 4, 32), c = Math.exp(-((Math.min(u, 1 - u) / 0.16) ** 2)); // the centre of the galaxy at u = 0
		const band = Math.exp(-(((lat + (n - 0.5) * 0.1) / (0.09 + 0.07 * c)) ** 2)), dust = clamp((n2 - 0.44) * 4.5) * Math.exp(-((lat / 0.055) ** 2)) * 0.95;
		const b = band * (0.34 + 0.62 * c + 0.95 * (n - 0.35)) * (1 - dust) * 0.6; const k = mix([92, 112, 168], [214, 172, 134], clamp(c * 1.2 * band));
		return [1 + k[0] * b, 1 + k[1] * b, 4 + k[2] * b];
	})(g);
	const tmp = document.createElement('canvas'); tmp.width = 512; tmp.height = 256; tmp.getContext('2d').drawImage(g.canvas, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(tmp, 0, 0, 512, 256, 0, 0, w, h);
	void h;
}));
export function makeSky(R, {stars = 5000, seed = 9} = {}) {
	const g = new THREE.Group(), r = mulberry(seed), C = [0xffffff, 0xcfe0ff, 0xfff0d8, 0xffd2a8, 0xa8c8ff];
	const ball = new THREE.Mesh(new THREE.SphereGeometry(R, 64, 32), new THREE.MeshBasicMaterial({map: SKYTEX(), side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false})); ball.renderOrder = -3; g.add(ball);
	const st = points(stars, (i) => { const u = i % 5 < 2 ? (r() + r() + r() - 1.5) * 0.26 : r() * 2 - 1, a = r() * 6.2832, q = Math.sqrt(1 - u * u), d = R * 0.93; return [q * Math.cos(a) * d, u * d, q * Math.sin(a) * d, C[i % 5], 1.6 + 5.5 * r() ** 9 + r(), 0.35 + 0.65 * r()]; }, {px: true}); st.renderOrder = -2; g.add(st);
	g.fade = (k) => { ball.material.color.setScalar(k); st.material.uniforms.op.value = k; g.visible = k > 0.003; };
	return g;
}
