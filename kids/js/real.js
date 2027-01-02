// The realistic look of the math lessons: everything is computed in code, no image files.
//   noise3()          one tiling 3D noise volume, the source of every surface and cloud
//   makeSky(S)        sun, scattered light of the air (Preetham), volumetric clouds, light for the scene
//   makePost(S)       air between near and far, contact shadow, motion blur with depth, sun glow, tone mapping
//   surface(kind, …)  physically based materials: colour, roughness, metalness and relief, per real material
// Math rule: relief is shading only. Outlines and sizes never change, so what is measured stays exact.
import * as THREE from 'three';
import {Sky} from '../vendor/Sky.js';
import {RoomEnvironment} from '../vendor/RoomEnvironment.js';

// ---- Noise volume: R soft fbm, G round cells (cloud puffs, pores), B finer, A finest. Tiles in all directions, has mipmaps.
let VOL = null;
export function noise3() {
	if (VOL) return VOL;
	const N = 64, d = new Uint8Array(N * N * N * 4); let s = 1234567; const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);
	const lattice = (c) => { const g = new Float32Array(c * c * c); for (let i = 0; i < g.length; i++) g[i] = rnd(); return g; };
	const axis = (c) => { const r = []; for (let i = 0; i < N; i++) { const x = (i / N) * c, a = Math.floor(x), f = x - a; r.push([a % c, (a + 1) % c, f * f * f * (f * (f * 6 - 15) + 10)]); } return r; };
	const value = (c) => { const g = lattice(c), A = axis(c), o = new Float32Array(N * N * N); let n = 0; for (let z = 0; z < N; z++) { const [z0, z1, w] = A[z]; for (let y = 0; y < N; y++) { const [y0, y1, v] = A[y], a = (z0 * c + y0) * c, b = (z0 * c + y1) * c, e = (z1 * c + y0) * c, f = (z1 * c + y1) * c; for (let x = 0; x < N; x++) { const [x0, x1, u] = A[x], L = (i) => g[i + x0] + (g[i + x1] - g[i + x0]) * u, p = L(a) + (L(b) - L(a)) * v, q = L(e) + (L(f) - L(e)) * v; o[n++] = p + (q - p) * w; } } } return o; };
	const cells = (c) => { const P = new Float32Array(c * c * c * 3).map(() => rnd()), o = new Float32Array(N * N * N); let n = 0; for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = x / N * c, Y = y / N * c, Z = z / N * c, i = X | 0, j = Y | 0, k = Z | 0; let m = 9; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let e = -1; e < 2; e++) { const q = (((k + e + c) % c) * c * c + ((j + b + c) % c) * c + ((i + a + c) % c)) * 3, dx = i + a + P[q] - X, dy = j + b + P[q + 1] - Y, dz = k + e + P[q + 2] - Z, D = dx * dx + dy * dy + dz * dz; if (D < m) m = D; } o[n++] = 1 - Math.min(1, Math.sqrt(m)); } return o; };
	const v4 = value(4), v8 = value(8), v16 = value(16), v32 = value(32), w4 = cells(4), w8 = cells(8);
	for (let i = 0; i < N * N * N; i++) { d[i * 4] = 255 * (v4[i] * 0.55 + v8[i] * 0.28 + v16[i] * 0.17); d[i * 4 + 1] = 255 * (w4[i] * 0.66 + w8[i] * 0.34); d[i * 4 + 2] = 255 * (v16[i] * 0.6 + v32[i] * 0.4); d[i * 4 + 3] = 255 * rnd(); }
	const t = new THREE.Data3DTexture(d, N, N, N); Object.assign(t, {format: THREE.RGBAFormat, type: THREE.UnsignedByteType, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, wrapR: THREE.RepeatWrapping, generateMipmaps: true, unpackAlignment: 1}); t.needsUpdate = true; return (VOL = t);
}
const FULL = new THREE.BufferGeometry(); FULL.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const ORTHO = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const pass = (frag, uniforms, o = {}) => { const m = new THREE.ShaderMaterial({uniforms, glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, vertexShader: 'out vec2 uv0; void main(){ uv0 = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `precision highp float; precision highp sampler3D; in vec2 uv0; out vec4 O; ${frag}`, ...o}); const q = new THREE.Mesh(FULL, m); q.frustumCulled = false; const s = new THREE.Scene(); s.add(q); return {scene: s, u: uniforms, mat: m}; };

// ---- Sky
export function makeSky(S) {
	const {renderer, scene, sun, hemi} = S, sky = new Sky(), U = sky.material.uniforms;
	// Cloud map: azimuth × elevation (finer near the horizon). Red: sunlight that reached the droplets, green: sky light, alpha: cover.
	const CW = 2560, CH = 768, TX = 8, TY = 4, rt = () => new THREE.WebGLRenderTarget(CW, CH, {type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping}), A = rt(), B = rt();
	const C = pass(`uniform sampler3D uN; uniform vec3 uSun; uniform float uT, uCover;
		const float LO = 1400., HI = 3000.;
		float dens(vec3 p, bool fine){ float h = (p.y - LO) / (HI - LO); if (h < 0. || h > 1.) return 0.; vec3 q = p + vec3(uT * 9., 0., uT * 4.);
			float cov = texture(uN, vec3(q.xz / 21000., .37)).r, big = texture(uN, q / vec3(5200., 4200., 5200.)).g; float c = smoothstep(1. - uCover - .1, 1. - uCover + .2, cov * .72 + big * .42);
			float prof = smoothstep(0., .07, h) * smoothstep(1., .25, h / mix(.35, 1., c)); float d = c * prof - (1. - big) * .42; if (d <= 0.) return 0.;
			if (fine) { float e = texture(uN, q / vec3(1150.)).g * .62 + texture(uN, q / vec3(430.)).g * .38; d -= (1. - e) * .36 * (1. - d * .6); } return clamp(d * 2.6, 0., 1.); }
		void main(){ float az = uv0.x * 6.2831853, el = uv0.y * uv0.y * 1.5708; vec3 d = vec3(cos(el) * cos(az), sin(el), cos(el) * sin(az)); O = vec4(0.); if (d.y < .035) return;
			float t0 = LO / d.y, t1 = HI / d.y, n = mix(64., 40., d.y), dt = min((t1 - t0) / n, 260.), T = 1., sunL = 0., skyL = 0.; float j = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453), t = t0 + dt * j, cs = dot(d, uSun);
			float ph = mix(.75 / pow(1.49 - 1.4 * cs, 1.5) * .34, .55, .55);
			for (int i = 0; i < 64; i++) { if (float(i) > n || t > t1 || T < .02) break; vec3 p = d * t; float k = dens(p, true); if (k > .01) { float s = 0., st = 70.; vec3 q = p; for (int l = 0; l < 5; l++) { q += uSun * st; s += dens(q, l < 2) * st; st *= 1.55; }
				float be = exp(-s * .011) * .8 + exp(-s * .0028) * .24, pw = 1. - exp(-k * 7.), h = (p.y - LO) / (HI - LO), ex = k * .0135, a = 1. - exp(-ex * dt); sunL += T * a * be * ph * 2. * mix(.62, 1., pw); skyL += T * a * (.42 + .58 * h); T *= 1. - a; } t += dt; }
			O = vec4(sunL, skyL, 0., (1. - T)); O *= smoothstep(.035, .11, d.y); }`, {uN: {value: null}, uSun: {value: new THREE.Vector3()}, uT: {value: 0}, uCover: {value: 0.5}});
	sky.material.fragmentShader = sky.material.fragmentShader.replace('void main() {', `uniform sampler2D uCA, uCB; uniform float uMix, uTurn; uniform vec3 uSunC, uSkyC, uLand; uniform float uGain; uniform vec4 uLens; uniform mat3 uLensM; uniform vec2 uRes;
		void main() {`).replace(/gl_FragColor = vec4\( texColor, 1\.0 \);/, `{ float el = asin(clamp(direction.y, 0., 1.)), az = atan(direction.z, direction.x) / 6.2831853 + uTurn; vec2 q = vec2(fract(az), sqrt(el / 1.5708)); vec4 c = vec4(0.); for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) { vec2 o = q + vec2(float(x) / 2560., float(y) / 768.) * 1.35; float k = (x == 0 ? 2. : 1.) * (y == 0 ? 2. : 1.) / 16.; c += k * mix(textureLod(uCA, o, 0.), textureLod(uCB, o, 0.), uMix); } vec3 col = uSunC * c.r + uSkyC * c.g; float far = exp(-.055 / max(direction.y, .02)); col = mix(texColor * c.a, col, far); texColor = mix(texColor, min(texColor, vec3(40.)), 1.) * (1. - c.a) + col; }
			texColor *= uGain; texColor = mix(texColor, uLand, smoothstep(.0, -.03, direction.y)); gl_FragColor = vec4(min(texColor, vec3(60.)), 1.0);`);
	sky.material.fragmentShader = sky.material.fragmentShader.replace('vec3 direction = normalize( vWorldPosition - cameraPosition );', 'vec3 direction = normalize( vWorldPosition - cameraPosition ); if (uLens.x > 0.) { vec2 sc = (gl_FragCoord.xy / uRes) * 2. - 1.; direction = normalize(uLensM * vec3(sc.x * uLens.y, sc.y * uLens.x + uLens.z, -1.)); }');
	Object.assign(U, {uLens: {value: new THREE.Vector4()}, uLensM: {value: new THREE.Matrix3()}, uRes: {value: new THREE.Vector2(1, 1)}, uCA: {value: A.texture}, uCB: {value: B.texture}, uMix: {value: 0}, uTurn: {value: 0}, uSunC: {value: new THREE.Color()}, uSkyC: {value: new THREE.Color()}, uLand: {value: new THREE.Color(0.2, 0.22, 0.16)}, uGain: {value: 1}});
	sky.scale.setScalar(3000); sky.frustumCulled = false; sky.renderOrder = -10; U.cloudCoverage.value = 0; sky.material.depthTest = true;
	const envScene = new THREE.Scene(), envSky = new THREE.Mesh(sky.geometry, sky.material); envSky.scale.setScalar(50); const pm = new THREE.PMREMGenerator(renderer); let env = null, job = null, front = 0, time = 0, age = 0;
	const sunDir = new THREE.Vector3(), R = {sunDir, sunColor: new THREE.Color(), air: new THREE.Color(), sky, U, cover: 0.5, live: true};
	scene.add(sky); scene.background = null;
	const tile = (T, i) => { const w = CW / TX, h = CH / TY, x = (i % TX) * w, y = Math.floor(i / TX) * h, old = renderer.getRenderTarget(), ac = renderer.autoClear; renderer.autoClear = false; T.scissorTest = true; T.scissor.set(x, y, w, h); T.viewport.set(0, 0, CW, CH); renderer.setRenderTarget(T); renderer.render(C.scene, ORTHO); renderer.setRenderTarget(old); renderer.autoClear = ac; };
	// elevation and azimuth of the sun in degrees; cover 0–1; haze 1 (clear) – 10.
	R.set = ({el = 42, az = 48, cover = 0.5, haze = 2.2, land = null, indoor = false} = {}) => { R.indoor = indoor;
		const e = el * Math.PI / 180, a = az * Math.PI / 180; sunDir.set(Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)); R.cover = cover;
		Object.assign(U.sunPosition, {value: sunDir.clone()}); U.turbidity.value = haze; U.rayleigh.value = 1.35; U.mieCoefficient.value = 0.0035; U.mieDirectionalG.value = 0.78; U.uLand.value.set(land ?? 0x6f7350);
		// Sunlight after its way through the air: blue is scattered out first, so a low sun is warm.
		const m = 1 / (Math.sin(e) + 0.15 * (93.885 - (90 - el)) ** -1.253), t = [0.0058 * 8.4, 0.01356 * 8.4, 0.0303 * 8.4].map((b) => Math.exp(-b * m - 0.02 * haze * m)); const top = Math.max(...t); R.sunColor.setRGB(t[0] / top, t[1] / top, t[2] / top);
		sun.color.copy(R.sunColor); sun.intensity = 3.5 * top; U.uSunC.value.copy(R.sunColor).multiplyScalar(1.45 * top); U.uSkyC.value.setRGB(0.34, 0.43, 0.56); R.air.setRGB(0.50, 0.62, 0.78).lerp(R.sunColor, 0.18); U.uGain.value = 0.92;
		C.u.uN.value = noise3(); C.u.uSun.value.copy(sunDir); C.u.uCover.value = cover; hemi.intensity = 0;
		U.showSunDisc.value = 0; for (let i = 0; i < TX * TY; i++) { tile(A, i); tile(B, i); } front = 0; U.uMix.value = 0; job = null; age = 0;
		U.uLens.value.x = 0; envScene.add(envSky); env?.dispose(); if (indoor) { const ro = new RoomEnvironment(); env = pm.fromScene(ro, 0.04); ro.dispose?.(); } else env = pm.fromScene(envScene, 0.02, 0.1, 200); scene.environment = env.texture; scene.environmentIntensity = indoor ? 0.55 : 0.82; U.showSunDisc.value = 1; U.uLand.value.copy(R.air); R.placeSun(); // light comes from real ground; what is seen past its edge is far haze
	};
	// Shadow map follows what is looked at.
	R.placeSun = (at = [0, 0, 0], r = 12) => { sun.position.set(...at).addScaledVector(sunDir, r * 3); sun.target.position.set(...at); sun.target.parent ?? scene.add(sun.target); sun.target.updateMatrixWorld(); Object.assign(sun.shadow.camera, {left: -r, right: r, top: r, bottom: -r, near: r * 0.5, far: r * 6}); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.normalBias = r * 0.0022; sun.shadow.bias = -0.0003; sun.shadow.radius = 2.5; };
	// Clouds live: a new state is computed one tile per frame, then blended in.
	const f3 = new THREE.Vector3(), r3 = new THREE.Vector3(), Y3 = new THREE.Vector3(0, 1, 0);
	R.tick = (dt, cam) => { sky.position.copy(cam.position);
		if (cam.fov < 10) { cam.getWorldDirection(f3); f3.y = 0; if (f3.lengthSq() < 1e-4) f3.set(0, 0, -1); f3.normalize(); r3.crossVectors(f3, Y3).normalize(); U.uLensM.value.set(r3.x, 0, -f3.x, r3.y, 1, -f3.y, r3.z, 0, -f3.z); U.uLens.value.set(0.4, 0.4 * cam.aspect, 0.3, 0); renderer.getDrawingBufferSize(U.uRes.value); } else U.uLens.value.x = 0; time += dt; if (!R.live) return; age += dt; if (!job && age > 0.5) { job = {i: 0, k: 0}; C.u.uT.value = time + 7; } if (!job) return; const back = front ? A : B; if (job.i < TX * TY) tile(back, job.i++); else { job.k = Math.min(1, job.k + dt / 7); U.uMix.value = front ? 1 - job.k : job.k; if (job.k >= 1) { front = 1 - front; job = null; age = 0; } } };
	return R;
}

// A single cloud with volume, size [w, h, d]. Marched inside its box; lit by the sun through its own depth.
export function puff(size, sky, seed = 1) {
	const m = new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: THREE.FrontSide, uniforms: {uN: {value: noise3()}, uB: {value: new THREE.Vector3(...size).multiplyScalar(0.5)}, uSun: {value: sky.sunDir}, uSunC: {value: sky.sunColor}, uSeed: {value: seed * 0.37}, uTime: TEX.uTime, uO: {value: 1}, uInv: {value: new THREE.Matrix4()}},
		vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
		fragmentShader: `precision highp sampler3D; varying vec3 vP; uniform sampler3D uN; uniform vec3 uB, uSun, uSunC; uniform float uSeed, uTime, uO; uniform mat4 uInv;
			float dn(vec3 p){ vec3 u = p / uB; float base = smoothstep(-.95, -.55, u.y); float l = length(vec3(u.x, (u.y + .25) * mix(1.5, .95, smoothstep(-.3, .6, u.y)), u.z)); vec3 q = p / uB.x * .62 + uSeed + vec3(uTime * .004, 0., 0.); float b = texture(uN, q * .8).g, e = texture(uN, q * 2.1).g, f = texture(uN, q * 4.7).g; return clamp(((1. - l) * 1.15 + (b - .55) * 1.05 - (1. - e) * .3 - (1. - f) * .16) * 4.6 + .25 * smoothstep(.75, .35, l), 0., 1.) * base; }
			void main(){ vec3 ro = (uInv * vec4(cameraPosition, 1.)).xyz, rd = normalize(vP - ro), i = 1. / rd, t0 = (-uB - ro) * i, t1 = (uB - ro) * i, a = min(t0, t1), b = max(t0, t1); float n = max(max(a.x, a.y), max(a.z, 0.)), f = min(b.x, min(b.y, b.z)); if (f <= n) discard; float dt = (f - n) / 40., T = 1., j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), t = n + dt * j; vec3 C = vec3(0.); float K = 17. / uB.x;
				for (int k = 0; k < 40; k++) { vec3 p = ro + rd * t; float d = dn(p); if (d > .01) { float s = 0., st = uB.y * .16; vec3 q = p; for (int l = 0; l < 4; l++) { q += uSun * st; s += dn(q) * st; st *= 1.5; } float be = exp(-s * K * .5) * .75 + exp(-s * K * .12) * .3, al = 1. - exp(-d * K * 1.5 * dt); C += T * al * (uSunC * be * 2.1 * (1. - .5 * exp(-d * 6.)) + vec3(.34, .43, .56) * (.55 + .45 * (p.y / uB.y * .5 + .5))); T *= 1. - al; if (T < .02) break; } t += dt; }
				float A = 1. - T; if (A < .004) discard; gl_FragColor = vec4(C / A, A * uO); }`});
	const o = new THREE.Mesh(new THREE.BoxGeometry(...size), m); o.onBeforeRender = () => { m.uniforms.uInv.value.copy(o.matrixWorld).invert(); m.uniformsNeedUpdate = true; }; o.renderOrder = 5; return o;
}

// ---- Picture after the scene
export function makePost(S, sky) {
	const {renderer, scene, camera} = S; let W = 2, H = 2, rt = null, ao = null; const Q = {ao: true, blur: true, samples: 4};
	const depthFn = 'uniform sampler2D uD; uniform mat4 uIP; vec3 vpos(vec2 uv){ float d = textureLod(uD, uv, 0.).r; vec4 p = uIP * vec4(uv * 2. - 1., d * 2. - 1., 1.); return p.xyz / p.w; }';
	const AO = pass(`${depthFn} uniform vec2 uPx; uniform float uR, uF;
		void main(){ float d = textureLod(uD, uv0, 0.).r; if (d > .999999) { O = vec4(1.); return; } vec3 p = vpos(uv0), dx = vpos(uv0 + vec2(uPx.x * 3., 0.)) - p, dx2 = p - vpos(uv0 - vec2(uPx.x * 3., 0.)), dy = vpos(uv0 + vec2(0., uPx.y * 3.)) - p, dy2 = p - vpos(uv0 - vec2(0., uPx.y * 3.)); if (abs(dx2.z) < abs(dx.z)) dx = dx2; if (abs(dy2.z) < abs(dy.z)) dy = dy2; vec3 n = normalize(cross(dx, dy));
			float r = uR * uF / -p.z, a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2831853, s = 0.; r = min(r, .12);
			for (int i = 0; i < 12; i++) { float k = (float(i) + .5) / 12., t = a + float(i) * 2.39996; vec2 o = vec2(cos(t), sin(t)) * k * r * vec2(uPx.x / uPx.y, 1.); vec3 v = vpos(uv0 + o) - p; float l = length(v); s += max(0., dot(n, v / max(l, 1e-5)) - .06) * smoothstep(uR * 1.6, uR * .2, l); }
			O = vec4(clamp(1. - s / 12. * 2.1, 0., 1.)); }`, {uD: {value: null}, uIP: {value: new THREE.Matrix4()}, uPx: {value: new THREE.Vector2()}, uR: {value: 0.5}, uF: {value: 1}});
	const F = pass(`${depthFn} uniform sampler2D uC, uA; uniform vec2 uPx; uniform mat4 uCur, uPrev; uniform vec3 uAir, uSun2; uniform float uNear, uFar, uMB, uAO, uSunOn; uniform vec2 uSunUV;
		#include <common>
		vec3 shade(vec2 uv){ return textureLod(uC, uv, 0.).rgb; }
		void main(){ float d = textureLod(uD, uv0, 0.).r; vec3 p = vpos(uv0); vec3 c; vec2 vel = vec2(0.);
			if (uMB > 0.) { vec4 w = uCur * vec4(p, 1.), q = uPrev * w; vel = clamp((uv0 - (q.xy / q.w * .5 + .5)) * uMB, -.06, .06); }
			if (dot(vel, vel) > 1e-6) { float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); c = vec3(0.); for (int i = 0; i < 12; i++) c += shade(uv0 - vel * ((float(i) + j) / 12. - .5)); c /= 12.; } else c = shade(uv0);
			if (d < .999999) { if (uAO > 0.) { float a = 0., w = 0., z = p.z; for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) { vec2 u = uv0 + vec2(x, y) * uPx * 2.; float k = exp(-abs(vpos(u).z - z) / (abs(z) * .01 + 1e-4)); a += textureLod(uA, u, 0.).r * k; w += k; } c *= mix(1., a / max(w, 1e-4), uAO); }
				float f = 1. - exp(-max(0., length(p) - uNear) / uFar); c = mix(c, uAir, f * .93); }
			if (uSunOn > 0.) { vec2 s = (uv0 - uSunUV) * vec2(uPx.y / uPx.x, 1.); float l = length(s); c += uSun2 * uSunOn * (.16 * exp(-l * 5.) + .25 * exp(-l * 22.)); }
			float lu = dot(c, vec3(.2126, .7152, .0722)); c = max(vec3(0.), mix(vec3(lu), c, 1.1)); c = c * mix(.80, 1.08, smoothstep(0., .75, lu)); vec2 v = uv0 - .5; c *= 1. - dot(v, v) * .22; gl_FragColor = vec4(c, 1.);
			#include <tonemapping_fragment>
			#include <colorspace_fragment>
			gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.; }`, {uC: {value: null}, uA: {value: null}, uD: {value: null}, uIP: {value: new THREE.Matrix4()}, uPx: {value: new THREE.Vector2()}, uCur: {value: new THREE.Matrix4()}, uPrev: {value: new THREE.Matrix4()}, uAir: {value: new THREE.Color()}, uSun2: {value: new THREE.Color()}, uNear: {value: 10}, uFar: {value: 400}, uMB: {value: 0}, uAO: {value: 1}, uSunOn: {value: 0}, uSunUV: {value: new THREE.Vector2()}});
	F.mat.fragmentShader = F.mat.fragmentShader.replace('out vec4 O;', 'layout(location = 0) out highp vec4 pc_fragColor;\n#define gl_FragColor pc_fragColor\n');
	const prev = new THREE.Matrix4(), cur = new THREE.Matrix4(), v = new THREE.Vector3(); let have = false; const P = {Q, near: null, far: 400, unit: 10};
	P.size = (w, h) => { const r = renderer.getPixelRatio(); W = Math.max(2, Math.round(w * r)); H = Math.max(2, Math.round(h * r)); rt?.dispose(); rt?.depthTexture.dispose(); ao?.dispose(); rt = new THREE.WebGLRenderTarget(W, H, {type: THREE.HalfFloatType, samples: Q.samples, depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType)}); ao = new THREE.WebGLRenderTarget(W >> 1, H >> 1, {type: THREE.UnsignedByteType, depthBuffer: false}); have = false; };
	P.cut = () => { have = false; }; // a jump to another view is not a movement
	P.render = (dt) => {
		const near0 = camera.near; if (camera.fov < 10) { const n = camera.position.distanceTo(S.target) * 0.6; if (camera.near < n) { camera.near = n; camera.updateProjectionMatrix(); } }
		renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, camera);
		const ip = camera.projectionMatrixInverse; cur.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); const dist = camera.position.distanceTo(S.target);
		if (Q.ao) { AO.u.uD.value = rt.depthTexture; AO.u.uIP.value.copy(ip); AO.u.uPx.value.set(1 / W, 1 / H); AO.u.uR.value = P.unit * 0.055; AO.u.uF.value = camera.projectionMatrix.elements[5] * 0.5; renderer.setRenderTarget(ao); renderer.render(AO.scene, ORTHO); }
		const u = F.u; u.uC.value = rt.texture; u.uA.value = ao.texture; u.uD.value = rt.depthTexture; u.uIP.value.copy(ip); u.uPx.value.set(1 / W, 1 / H); u.uCur.value.copy(camera.matrixWorld); u.uPrev.value.copy(prev); u.uMB.value = have && Q.blur ? Math.min(1, 0.6 / 60 / Math.max(dt, 1 / 240)) : 0; u.uAO.value = Q.ao ? 0.9 : 0; u.uAir.value.copy(sky.air); u.uNear.value = P.near ?? dist * 1.25; u.uFar.value = sky.indoor ? 1e9 : P.far * P.unit / 10; u.uSun2.value.copy(sky.sunColor);
		v.copy(camera.position).addScaledVector(sky.sunDir, 1000).project(camera); const on = v.z < 1 && camera.fov > 15; u.uSunUV.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5); u.uSunOn.value = on ? Math.max(0, 1 - Math.max(Math.abs(v.x), Math.abs(v.y)) / 1.6) : 0;
		renderer.setRenderTarget(null); renderer.render(F.scene, ORTHO); prev.copy(cur); have = true; if (camera.near !== near0) { camera.near = near0; camera.updateProjectionMatrix(); }
	};
	return P;
}

// ---- Surfaces. p: position on the object in "view tenths", so grain has a believable size in every lesson.
export const TEX = {uN: {value: null}, uS: {value: 1}, uTime: {value: 0}};
const N3 = 'vec4 nz(vec3 p){ return texture(uN, p); } float hs(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }';
const KINDS = {
	// a: colour factor, r: roughness, m: metalness, h: relief (view tenths)
	wood: 'vec3 q = p.xyz + seed; float w = nz(q * vec3(.05, .22, .22)).r; float ring = length(q.yz * vec2(1., 1.25) + vec2(3.1, 1.7) + (w - .5) * 1.5) * 3.1; float g = fract(ring); g = smoothstep(0., .75, g) * (1. - smoothstep(.86, 1., g)); float f = nz(q * vec3(.16, 2.3, 2.3)).b, f2 = nz(q * vec3(.5, 7., 7.)).b; a = mix(vec3(.66, .58, .5), vec3(1.1, 1.09, 1.06), g * .55 + f * .45) * (.9 + .2 * f2); r = .52 + .22 * f + .08 * (1. - g); h = f * .012 + f2 * .008 + g * .004;',
	planks: 'vec3 q = p; float bw = .95, row = floor(q.z / bw), sx = q.x + row * 3.7, col = floor(sx / 6.5); float id = hs(vec2(row, col)); vec2 e = vec2(fract(sx / 6.5) * 6.5, fract(q.z / bw) * bw); float gap = smoothstep(.0, .022, min(min(e.x, 6.5 - e.x), min(e.y, bw - e.y))); q += id * 17.; float w = nz(q * vec3(.05, .2, .22)).r; float g = fract(length(q.yz + (w - .5) * 1.6 + 2.) * 2.6); g = smoothstep(0., .75, g) * (1. - smoothstep(.86, 1., g)); float f = nz(q * vec3(.15, 2.2, 2.2)).b; a = mix(vec3(.66, .6, .53), vec3(1.08, 1.06, 1.03), g * .5 + f * .5) * (.84 + .3 * id) * mix(.3, 1., gap); r = .44 + .25 * f; h = f * .01 + gap * .03;',
	metal: 'vec3 q = p + seed; float s = nz(q * vec3(.1, 5., 5.)).b, k = nz(q * .35).r; a = vec3(.93 + .1 * s); r = .24 + .16 * s + .16 * k; m = 1.; h = s * .003;',
	steel: 'vec3 q = p + seed; float k = nz(q * .5).r, s = nz(q * 3.).b; a = vec3(.95 + .08 * k); r = .18 + .2 * k + .05 * s; m = 1.; h = s * .002;',
	paint: 'vec3 q = p + seed; float k = nz(q * .22).r, s = nz(q * 2.6).b, t = nz(q * 7.).b; a = vec3(.95 + .1 * k); r = .4 + .2 * k + .06 * s; h = s * .004 + t * .002;',
	plastic: 'vec3 q = p + seed; float k = nz(q * .3).r, t = nz(q * 8.).b; a = vec3(.97 + .06 * k); r = .3 + .16 * k; h = t * .0022;',
	fabric: 'vec3 q = p * 9.; float u = sin(q.x * 6.283 + sin(q.y * 6.283) * .4), v2 = sin(q.y * 6.283), w2 = sin(q.z * 6.283); float k = nz(p * .3 + seed).r, s = nz(p * 3.).b; float t = (u * v2 + v2 * w2 + w2 * u) * .33; a = vec3(.86 + .14 * t + .2 * (k - .5) + .16 * (s - .5)); r = .93; h = t * .007 + (k - .5) * .1;',
	card: 'vec3 q = p + seed; float k = nz(q * .3).r, s = nz(q * vec3(5., 1.3, 5.)).b, fl = sin((p.x + p.z) * 22.); a = vec3(.9 + .12 * k + .14 * (s - .5) + .016 * fl) * mix(vec3(1.), vec3(1.04, .99, .92), k); r = .84 + .1 * s; h = s * .006 + fl * .0016;',
	paper: 'float s = nz(p * 4. + seed).b, k = nz(p * .3).r; a = vec3(.97 + .03 * k + .03 * (s - .5)); r = .88; h = s * .0035;',
	concrete: 'vec3 q = p + seed; float k = nz(q * .14).r, c = nz(q * .9).g, s = nz(q * 4.).b, po = smoothstep(.74, .86, nz(q * 1.7).g); a = vec3(.8 + .28 * k + .12 * (s - .5) + .05 * c) * (1. - .28 * po); r = .8 + .14 * s; h = s * .009 - po * .03 + k * .02;',
	plaster: 'vec3 q = p + seed; float k = nz(q * .1).r, s = nz(q * 2.2).b, c = nz(q * .55).r; a = vec3(.93 + .1 * k + .03 * (s - .5)); r = .9; h = s * .01 + c * .02;',
	stone: 'vec3 q = p + seed; float k = nz(q * .11).r, k2 = nz(q * vec3(.3, .9, .3)).r, c = nz(q * .7).g, s = nz(q * 2.9).b, t = nz(q * 8.).b; a = mix(vec3(.62, .6, .57), vec3(1.2, 1.16, 1.08), k * .45 + k2 * .55) * (.74 + .3 * s + .2 * t); r = .78 + .18 * s; h = c * .16 + k2 * .12 + s * .05 + t * .012;',
	snow: 'vec3 q = p + seed; float k = nz(q * .2).r, s = nz(q * 5.).b; a = vec3(.94 + .06 * k); r = .62 + .2 * s - step(.985, nz(q * 9.).a) * .4; h = k * .16 + s * .008;',
	asphalt: 'vec3 q = p; float c = nz(q * 1.9).g, s = nz(q * 6.).b, k = nz(q * .09).r; a = vec3(.66 + .5 * k) * (.7 + .5 * c + .3 * (s - .5)); r = .82 + .14 * s - .12 * k; h = c * .04 + s * .012;',
	brick: 'vec3 n0 = abs(nObj); vec2 u = n0.y > .6 ? p.xz : (n0.x > n0.z ? p.zy : p.xy); u /= vec2(1.15, .42); float rw = floor(u.y); u.x += mod(rw, 2.) * .5; vec2 i2 = vec2(floor(u.x), rw), e = fract(u); float id = hs(i2), s = nz(p * 2.6).b, c = nz(p * 1.1).g; vec2 b = smoothstep(vec2(.0, .0), vec2(.045, .12), e) * smoothstep(vec2(.0, .0), vec2(.045, .12), 1. - e); float mo = b.x * b.y; vec3 bk = mix(vec3(.72, .66, .62), vec3(1.16, 1.06, 1.), id) * (.82 + .3 * s); a = mix(vec3(1.35, 1.5, 1.6) * (.8 + .2 * s), bk, mo); r = .88; h = mo * .05 + s * .014 - c * .01;',
	grass: 'vec3 q = p; float k = nz(q * .045).r, k2 = nz(q * .23 + .3).r, s = nz(q * vec3(2.6, 1., 2.6)).b, t = nz(q * vec3(7.5, 1., 7.5)).b, di = smoothstep(.62, .74, nz(q * .12 + .7).r); vec3 c1 = mix(vec3(.5, .62, .36), vec3(.98, 1.02, .66), s * .55 + t * .45); c1 *= mix(vec3(.82, .9, .8), vec3(1.16, 1.06, .84), k); c1 = mix(c1, vec3(1.25, .86, .62) * (.6 + .5 * t), di * .35); a = c1 * (.84 + .36 * k2) * vec3(.74, .56, .62); r = .92; h = s * .07 + t * .045;',
	soil: 'vec3 q = p; float k = nz(q * .1).r, c = nz(q * .8).g, s = nz(q * 3.4).b; a = vec3(.7 + .5 * k) * (.72 + .5 * s) * (.8 + .3 * c); r = .94; h = c * .09 + s * .03;',
	sand: 'vec3 q = p; float k = nz(q * .07).r, s = nz(q * 7.).b, w = sin((q.x * .9 + q.z * .5 + (nz(q * .12).r - .5) * 9.) * 3.4); float g = step(.93, nz(q * 11.).a); a = vec3(.93 + .14 * k + .1 * (s - .5) + .03 * w) + g * .12; r = .9 - g * .4; h = w * .022 + s * .01;',
	leaf: 'vec3 q = p + seed; float k = nz(q * .8).r, s = nz(q * 3.).b; a = mix(vec3(.7, .8, .55), vec3(1.25, 1.15, .8), k) * (.85 + .3 * s); r = .55 + .2 * s; h = s * .012;',
	bark: 'vec3 q = p + seed; float f = nz(q * vec3(2.2, .32, 2.2)).g, s = nz(q * vec3(5., 1.4, 5.)).b; a = mix(vec3(.5, .46, .42), vec3(1.25, 1.18, 1.1), f) * (.8 + .36 * s); r = .92; h = f * .1 + s * .02;',
	skin: 'vec3 q = p + seed; float k = nz(q * .6).r, s = nz(q * 9.).b; a = mix(vec3(1.06, .93, .9), vec3(.98, 1., 1.), k); r = .5 + .1 * s; h = s * .002;',
	rubber: 'vec3 q = p + seed; float s = nz(q * 5.).b, k = nz(q * .4).r; a = vec3(.9 + .2 * k); r = .74 + .14 * s; h = s * .007;',
	rope: 'float tw = sin((p.y * 7. + atan(p.z, p.x)) * 3.); float s = nz(p * 5. + seed).b; a = vec3(.8 + .2 * tw + .24 * (s - .5)); r = .92; h = tw * .03 + s * .012;',
	food: 'vec3 q = p + seed; float k = nz(q * .5).r, c = nz(q * 1.4).g, s = nz(q * 5.).b; a = mix(vec3(.8, .68, .52), vec3(1.14, 1.12, 1.08), k * .65 + s * .35) * (.92 + .12 * c); r = .6 + .24 * s; h = c * .02 + s * .01;',
	tile: 'vec3 n0 = abs(nObj); vec2 u = n0.y > .6 ? p.xz : (n0.x > n0.z ? p.zy : p.xy); u /= 1.9; vec2 i2 = floor(u), e = fract(u); float id = hs(i2), k = nz(p * .5 + id * 9.).r; vec2 b = smoothstep(0., .012, e) * smoothstep(0., .012, 1. - e); float g = b.x * b.y; a = vec3(.93 + .08 * id + .08 * (k - .5)) * mix(.68, 1., g); r = mix(.9, .2 + .14 * k, g); h = g * .02;',
};
export const kinds = Object.keys(KINDS);
export function surface(kind, color, o = {}) {
	const {relief = 1, grain = 1, sway = 0, ...rest} = o, M = new THREE.MeshStandardMaterial({color, ...rest}), u = {uSeed: {value: 0}, uAx: {value: 0}, uG: {value: grain}, uRel: {value: relief}};
	TEX.uN.value ??= noise3(); M.userData.kind = kind; M.userData.u = u;
	M.onBeforeCompile = (s) => {
		Object.assign(s.uniforms, TEX, u);
		s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP; varying vec3 vON; uniform float uS, uG, uTime;').replace('#include <begin_vertex>', `#include <begin_vertex>
			{ mat4 mm = modelMatrix;
			#ifdef USE_INSTANCING
				mm = mm * instanceMatrix;
			#endif
			vOP = position * vec3(length(mm[0].xyz), length(mm[1].xyz), length(mm[2].xyz)) * uS * uG; vON = normal; }
			${sway ? `{ vec4 wp = modelMatrix * vec4(transformed, 1.); transformed.x += sin(uTime * 1.6 + wp.x * .7 + wp.z) * ${sway.toFixed(4)} * max(0., transformed.y); }` : ''}`);
		s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nprecision highp sampler3D; varying vec3 vOP; varying vec3 vON; uniform sampler3D uN; uniform float uS, uSeed, uAx, uRel; ${N3}
			vec3 sfA; float sfR, sfM, sfH; void surf(){ vec3 p = vOP; if (uAx > 1.5) p = p.zxy; else if (uAx > .5) p = p.yzx; float seed = uSeed; vec3 nObj = vON; vec3 a = vec3(1.); float r = .6, m = 0., h = 0.; ${KINDS[kind] ?? KINDS.paint} sfA = a; sfR = r; sfM = m; sfH = h; }`)
			.replace('#include <color_fragment>', '#include <color_fragment>\nsurf(); diffuseColor.rgb *= sfA;')
			.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(sfR, .05, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = sfM;')
			.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
			{ vec3 sp = -vViewPosition, sx = dFdx(sp), sy = dFdy(sp), R1 = cross(sy, normal), R2 = cross(normal, sx); float dt = dot(sx, R1) * faceDirection, hh = sfH * uRel / uS; vec2 dh = vec2(dFdx(hh), dFdy(hh)); vec3 gr = sign(dt) * (dh.x * R1 + dh.y * R2); vec3 nn = normalize(abs(dt) * normal - gr); normal = normalize(mix(normal, nn, .85)); }`);
	};
	if (kind === 'leaf') { const f = M.onBeforeCompile; M.onBeforeCompile = (s, r) => { f(s, r); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\nnormal *= faceDirection;\n#endif').replace('#include <opaque_fragment>', '#if NUM_DIR_LIGHTS > 0\n{ float back = pow(clamp(dot(normalize(-vViewPosition), directionalLights[0].direction), 0., 1.), 3.); outgoingLight += diffuseColor.rgb * vec3(1.1, 1.2, .5) * directionalLights[0].color * back * .16; }\n#endif\n#include <opaque_fragment>'); }; }
	// three's own clone() would drop the surface code
	M.clone = () => { const c = surface(kind, color, o), u2 = c.userData.u; THREE.MeshStandardMaterial.prototype.copy.call(c, M); c.userData = {...M.userData, kind, u: u2}; return c; };
	M.customProgramCacheKey = () => `real:${kind}:${sway}`;
	return M;
}
// Per object: its own place in the grain, and the grain along its longest side.
export function dress(mesh) {
	const g = mesh.geometry; let ax = 0; if (g) { g.boundingBox ?? g.computeBoundingBox(); const s = g.boundingBox.getSize(new THREE.Vector3()).multiply(mesh.scale); ax = s.y > s.x * 1.15 && s.y >= s.z ? 1 : s.z > s.x * 1.15 && s.z > s.y ? 2 : 0; }
	const seed = (mesh.id * 7.31) % 23; mesh.userData.real = true;
	mesh.onBeforeRender = (_r, _s, _c, _g, m) => { const u = m.userData?.u; if (!u) return; u.uSeed.value = seed; u.uAx.value = /wood|metal|bark|rope/.test(m.userData.kind) && m.userData.kind !== 'bark' && m.userData.kind !== 'rope' ? ax : 0; m.uniformsNeedUpdate = true; };
	return mesh;
}
