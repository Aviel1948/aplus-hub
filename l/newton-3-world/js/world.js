// The world of the lesson: a lake park at golden hour, built entirely in code (no downloaded
// models or textures), sized for phones. Everything here is scenery; the physics is in main.js.
import * as THREE from 'three';
import {Sky} from './vendor/Sky.js?v=0712-2305';
import {mergeGeometries, mergeVertices} from './vendor/BufferGeometryUtils.js?v=0712-2305';

// --- Small helpers ------------------------------------------------------------------------------

export function rng(seed) {
	return () => {
		seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}
const hash2 = (x, y) => {
	const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
	return s - Math.floor(s);
};
export function noise(x, y) {
	const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
	const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
	const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
	return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, y, oct = 5) {
	let s = 0, a = 0.5, f = 1;
	for (let i = 0; i < oct; i++) { s += a * noise(x * f, y * f); f *= 2.03; a *= 0.5; }
	return s;
}
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function canvasTex(w, h, draw, {repeat = null, srgb = true} = {}) {
	const c = document.createElement('canvas');
	c.width = w; c.height = h;
	draw(c.getContext('2d'), w, h);
	const t = new THREE.CanvasTexture(c);
	if (srgb) t.colorSpace = THREE.SRGBColorSpace;
	if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
	t.anisotropy = 4;
	return t;
}

export function glowTexture(inner = 'rgba(255,240,200,1)', outer = 'rgba(255,170,60,0)') {
	return canvasTex(128, 128, (g, w) => {
		const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
		r.addColorStop(0, inner);
		r.addColorStop(0.25, inner.replace(/[\d.]+\)$/, '0.55)'));
		r.addColorStop(1, outer);
		g.fillStyle = r;
		g.fillRect(0, 0, w, w);
	});
}

// --- The layout: where every station stands ---------------------------------------------------

export const PLACES = {
	plaza: {x: 0, z: 6, w: 22, d: 13},          // the skate plaza (concrete)
	wall: {x: 9.6, z: 6, len: 11, h: 2.5},       // the wall the student pushes (faces -x)
	skaters: {x: -3, z: 6},                       // the two skaters
	dock: {x: -14, z0: -10, z1: -25, w: 2.4, y: 0.55}, // the dock goes out into the lake along -z
	boat: {x: -11.7, z: -20.5},
	rocket: {x: 17, z: -3},
	picnic: {x: 5, z: 20},
};
const LAKE_Z = -11; // the shore line (roughly)
export const WATER_Y = -0.45; // the lake surface sits below the flat park ground

export function terrainHeight(x, z) {
	// Flat ground where the stations are, hills beyond, the lake bed below the water.
	const P = PLACES.plaza;
	const n = fbm(x * 0.035 + 7, z * 0.035 + 3, 4);
	let h = (n - 0.5) * 0.5;
	// distance outside the playing field
	const dx = Math.max(0, Math.abs(x - 2) - 30), dz = Math.max(0, z - 34);
	const out = Math.hypot(dx, dz);
	h += smooth(0, 45, out) * (6 + 16 * fbm(x * 0.02, z * 0.02, 4));
	// a gentle mound behind the rocket lawn
	h += 1.4 * Math.exp(-((x - 26) ** 2 + (z + 2) ** 2) / 60);
	// shore: the ground falls into the lake
	const shore = LAKE_Z + (fbm(x * 0.05, 1.7, 3) - 0.5) * 6;
	if (z < shore + 3) h -= smooth(shore + 3, shore - 9, z) * 3.2;
	// keep the station grounds flat
	const flat = (cx, cz, rx, rz) => smooth(1, 0.55, Math.max(Math.abs(x - cx) / rx, Math.abs(z - cz) / rz));
	const f = Math.max(
		flat(P.x, P.z, P.w / 2 + 3, P.d / 2 + 3),
		flat(PLACES.rocket.x, PLACES.rocket.z, 7, 7),
		flat(PLACES.picnic.x, PLACES.picnic.z, 6, 6),
		flat(PLACES.dock.x, -8, 4, 4),
	);
	return h * (1 - f) + 0 * f;
}

// --- Sky, sun, light ------------------------------------------------------------------------------

export function createWorld(renderer, Q) {
	const scene = new THREE.Scene();
	const sunDir = new THREE.Vector3();
	const elevation = 6.5, azimuth = 192; // low sun over the lake
	const phi = THREE.MathUtils.degToRad(90 - elevation), theta = THREE.MathUtils.degToRad(azimuth);
	sunDir.setFromSphericalCoords(1, phi, theta);

	const sky = new Sky();
	sky.scale.setScalar(4500);
	const su = sky.material.uniforms;
	su.turbidity.value = 4.5;
	su.rayleigh.value = 1.6;
	su.mieCoefficient.value = 0.006;
	su.mieDirectionalG.value = 0.86;
	su.sunPosition.value.copy(sunDir);
	if (su.cloudCoverage) { su.cloudCoverage.value = 0.32; su.cloudDensity.value = 0.45; su.cloudScale.value = 0.00022; su.cloudElevation.value = 0.45; }
	scene.add(sky);

	// Image-based light from the sky itself, so every surface picks up the warm evening colour.
	const pmrem = new THREE.PMREMGenerator(renderer);
	const envScene = new THREE.Scene();
	const sky2 = new Sky();
	sky2.scale.setScalar(4500);
	for (const k of Object.keys(su)) if (sky2.material.uniforms[k]) sky2.material.uniforms[k].value = su[k].value?.clone ? su[k].value.clone() : su[k].value;
	if (sky2.material.uniforms.showSunDisc) sky2.material.uniforms.showSunDisc.value = 0;
	envScene.add(sky2);
	const env = pmrem.fromScene(envScene, 0.02).texture;
	scene.environment = env;
	scene.environmentIntensity = 0.55;

	const fogColor = new THREE.Color(0xe8b48a);
	scene.fog = new THREE.Fog(fogColor, 60, 520);

	const sun = new THREE.DirectionalLight(0xffc48a, 3.2);
	sun.position.copy(sunDir).multiplyScalar(80);
	sun.castShadow = Q.shadows;
	if (Q.shadows) {
		sun.shadow.mapSize.set(Q.shadowSize, Q.shadowSize);
		const c = sun.shadow.camera;
		c.left = -14; c.right = 14; c.top = 14; c.bottom = -14; c.near = 1; c.far = 200;
		sun.shadow.bias = -0.0004;
		sun.shadow.normalBias = 0.03;
		sun.shadow.radius = 3;
	}
	scene.add(sun, sun.target);
	const hemi = new THREE.HemisphereLight(0x9ec4ff, 0x5a4a2a, 0.35);
	scene.add(hemi);

	const focus = new THREE.Vector3();
	function setShadowFocus(v) {
		focus.copy(v);
		sun.target.position.copy(v);
		sun.position.copy(v).addScaledVector(sunDir, 80);
	}
	setShadowFocus(new THREE.Vector3(4, 0, 6));

	// --- Terrain ---
	const T = 420, seg = Q.terrainSeg;
	const tg = new THREE.PlaneGeometry(T, T, seg, seg);
	tg.rotateX(-Math.PI / 2);
	tg.translate(0, 0, 60);
	const pos = tg.attributes.position;
	const col = new Float32Array(pos.count * 3);
	const c1 = new THREE.Color(), grassA = new THREE.Color(0x4f7a2a), grassB = new THREE.Color(0x7d8f34), dry = new THREE.Color(0xa08a4a), sand = new THREE.Color(0xc9a77a), mud = new THREE.Color(0x5c4a36), rock = new THREE.Color(0x77736c);
	for (let i = 0; i < pos.count; i++) {
		const x = pos.getX(i), z = pos.getZ(i);
		const h = terrainHeight(x, z);
		pos.setY(i, h);
		const n = fbm(x * 0.08, z * 0.08, 3), n2 = noise(x * 0.6, z * 0.6);
		c1.copy(grassA).lerp(grassB, n).lerp(dry, smooth(0.55, 0.8, fbm(x * 0.02 + 9, z * 0.02, 3)) * 0.6);
		c1.multiplyScalar(0.85 + n2 * 0.25);
		if (h < 0.1) c1.lerp(sand, smooth(0.1, -0.35, h));
		if (h < -0.4) c1.lerp(mud, smooth(-0.4, -1.5, h));
		if (h > 7) c1.lerp(rock, smooth(7, 14, h) * 0.7);
		col[i * 3] = c1.r; col[i * 3 + 1] = c1.g; col[i * 3 + 2] = c1.b;
	}
	tg.setAttribute('color', new THREE.BufferAttribute(col, 3));
	tg.computeVertexNormals();
	const detail = canvasTex(256, 256, (g, w, h) => {
		const img = g.createImageData(w, h);
		for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
			const v = 200 + 55 * (0.6 * noise(x / 6, y / 6) + 0.4 * Math.random());
			const k = (y * w + x) * 4;
			img.data[k] = img.data[k + 1] = img.data[k + 2] = v; img.data[k + 3] = 255;
		}
		g.putImageData(img, 0, 0);
	}, {repeat: [140, 140]});
	const terrain = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({vertexColors: true, map: detail, roughness: 0.96, metalness: 0}));
	terrain.receiveShadow = true;
	scene.add(terrain);

	// --- Distant mountains (a ring, hazy) ---
	const mg = new THREE.CylinderGeometry(700, 700, 1, 220, 12, true);
	const mp = mg.attributes.position;
	for (let i = 0; i < mp.count; i++) {
		const x = mp.getX(i), z = mp.getZ(i), yN = mp.getY(i) + 0.5; // 0 bottom .. 1 top
		const a = Math.atan2(z, x);
		const ridge = 40 + 150 * Math.pow(fbm(a * 3.1 + 10, 2.2, 6), 1.6) + 50 * fbm(a * 9, 4, 3);
		const r = 700 - yN * 120;
		mp.setXYZ(i, Math.cos(a) * r, -20 + yN * ridge, Math.sin(a) * r);
	}
	mg.computeVertexNormals();
	const mountains = new THREE.Mesh(mg, new THREE.MeshStandardMaterial({color: 0x6a6f86, roughness: 1, side: THREE.DoubleSide, fog: true}));
	mountains.position.z = -80;
	scene.add(mountains);

	// --- Water ---
	const waterU = {
		uTime: {value: 0}, uSun: {value: sunDir.clone()},
		uDeep: {value: new THREE.Color(0x0d3346)}, uHorizon: {value: new THREE.Color(0xffc290)}, uZenith: {value: new THREE.Color(0x4f86c6)},
		uSunCol: {value: new THREE.Color(0xffd7a0)},
		...THREE.UniformsLib.fog,
	};
	const water = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000, 1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
		uniforms: waterU, fog: true,
		vertexShader: /* glsl */`
			varying vec3 vW;
			#include <fog_pars_vertex>
			void main(){
				vec4 w = modelMatrix * vec4(position,1.);
				vW = w.xyz;
				vec4 mvPosition = viewMatrix * w;
				gl_Position = projectionMatrix * mvPosition;
				#include <fog_vertex>
			}`,
		fragmentShader: /* glsl */`
			precision highp float;
			uniform float uTime; uniform vec3 uSun, uDeep, uHorizon, uZenith, uSunCol;
			varying vec3 vW;
			#include <fog_pars_fragment>
			float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
			float n(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.-2.*f);
				return mix(mix(h(i),h(i+vec2(1,0)),u.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x), u.y); }
			float waves(vec2 p){
				float t=uTime;
				float s = 0.;
				s += 0.50*n(p*0.35 + vec2(t*0.15, t*0.09));
				s += 0.30*n(p*0.9 - vec2(t*0.22, -t*0.12));
				s += 0.14*n(p*2.3 + vec2(-t*0.35, t*0.3));
				s += 0.06*n(p*5.1 + vec2(t*0.6, t*0.5));
				return s;
			}
			void main(){
				vec2 p = vW.xz;
				float d = length(cameraPosition - vW);
				float e = 0.06 + d*0.004;
				float hc = waves(p);
				vec3 nrm = normalize(vec3(-(waves(p+vec2(e,0.))-hc)/e*0.35, 1., -(waves(p+vec2(0.,e))-hc)/e*0.35));
				nrm = normalize(mix(nrm, vec3(0,1,0), clamp(d/420., 0., 0.85)));
				vec3 v = normalize(cameraPosition - vW);
				float fr = 0.03 + 0.97*pow(1.-max(dot(nrm,v),0.), 5.);
				vec3 r = reflect(-v, nrm);
				vec3 skyc = mix(uHorizon, uZenith, clamp(r.y*2.2, 0., 1.));
				skyc += uSunCol * pow(max(dot(normalize(r*vec3(1.,0.,1.)+vec3(0.,0.02,0.)), normalize(uSun*vec3(1.,0.,1.))), 0.), 30.) * 0.35;
				float spec = pow(max(dot(r, uSun), 0.), 900.) * 60. + pow(max(dot(r, uSun), 0.), 90.) * 1.6;
				vec3 col = mix(uDeep, skyc, fr) + uSunCol*spec;
				// a darker band near the shore and the dock, where the water is shallow
				gl_FragColor = vec4(col, 1.);
				#include <tonemapping_fragment>
				#include <colorspace_fragment>
				#include <fog_fragment>
			}`,
	}));
	water.position.y = WATER_Y;
	water.renderOrder = -1;
	scene.add(water);

	// --- Grass blades (instanced, swaying) ---
	const grassU = {uTime: {value: 0}, uSun: {value: sunDir.clone()}, uCam: {value: new THREE.Vector3()}, uFar: {value: Q.grassFar}, ...THREE.UniformsLib.fog};
	{
		const N = Q.grass;
		const blade = new THREE.BufferGeometry();
		// 7 vertices: a tapered strip, y from 0 to 1
		const bp = [-0.5, 0, 0, 0.5, 0, 0, -0.4, 0.33, 0, 0.4, 0.33, 0, -0.25, 0.66, 0, 0.25, 0.66, 0, 0, 1, 0];
		blade.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3));
		blade.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6]);
		const ig = new THREE.InstancedBufferGeometry();
		ig.index = blade.index;
		ig.attributes.position = blade.attributes.position;
		const off = new Float32Array(N * 4), shp = new Float32Array(N * 4);
		const R = rng(7);
		let k = 0, tries = 0;
		const areas = [ // [cx, cz, radius, weight]
			[0, 6, 26, 3], [-14, -6, 12, 1.4], [17, -3, 14, 1.6], [5, 20, 14, 1.8], [-4, 24, 22, 1.2], [20, 18, 18, 1], [-22, 10, 16, 1],
		];
		const wsum = areas.reduce((s, a) => s + a[3], 0);
		const P = PLACES.plaza, D = PLACES.dock;
		while (k < N && tries < N * 6) {
			tries++;
			let r = R() * wsum, A = areas[0];
			for (const a of areas) { if ((r -= a[3]) <= 0) { A = a; break; } }
			const ang = R() * Math.PI * 2, rad = Math.sqrt(R()) * A[2];
			const x = A[0] + Math.cos(ang) * rad, z = A[1] + Math.sin(ang) * rad;
			const h = terrainHeight(x, z);
			if (h < WATER_Y + 0.5) continue;
			if (Math.abs(x - P.x) < P.w / 2 + 0.2 && Math.abs(z - P.z) < P.d / 2 + 0.2) continue;
			if (Math.abs(x - D.x) < 2 && z < -6) continue;
			if (Math.hypot(x - PLACES.rocket.x, z - PLACES.rocket.z) < 1.4) continue;
			if (Math.abs(x - PLACES.picnic.x) < 1.6 && Math.abs(z - PLACES.picnic.z) < 1.4) continue;
			// a path from the plaza to the dock
			if (Math.abs((z - 0) - (x + 10) * -0.6) < 0.9 && x < -8 && x > -15 && z > -8) continue;
			const clump = fbm(x * 0.25, z * 0.25, 2);
			if (R() > 0.35 + clump) continue;
			off[k * 4] = x; off[k * 4 + 1] = h; off[k * 4 + 2] = z; off[k * 4 + 3] = R() * Math.PI * 2;
			shp[k * 4] = 0.06 + R() * 0.05; shp[k * 4 + 1] = (0.18 + R() * 0.32) * (0.7 + clump * 0.8);
			shp[k * 4 + 2] = R(); shp[k * 4 + 3] = (R() - 0.5) * 0.6;
			k++;
		}
		ig.instanceCount = k;
		ig.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 4));
		ig.setAttribute('aShp', new THREE.InstancedBufferAttribute(shp, 4));
		const gm = new THREE.ShaderMaterial({
			uniforms: grassU, fog: true, side: THREE.DoubleSide,
			vertexShader: /* glsl */`
				attribute vec4 aOff; attribute vec4 aShp;
				uniform float uTime, uFar; uniform vec3 uCam;
				varying float vY; varying float vTone; varying vec3 vWp; varying float vSide;
				#include <fog_pars_vertex>
				void main(){
					float dist = distance(aOff.xz, uCam.xz);
					float fade = 1. - smoothstep(uFar*0.6, uFar, dist);
					float w = aShp.x, hgt = aShp.y * fade;
					float c = cos(aOff.w), s = sin(aOff.w);
					vec3 p = position;
					float y = p.y;
					vec3 lp = vec3(p.x*w, y*hgt, 0.);
					lp = vec3(lp.x*c, lp.y, lp.x*s);
					float wind = sin(uTime*1.7 + aOff.x*0.35 + aOff.z*0.22) * 0.5 + sin(uTime*3.1 + aOff.x*1.3) * 0.18;
					float bend = (wind*0.22 + aShp.w*0.5) * y*y * hgt;
					lp.x += bend; lp.z += bend*0.4;
					vec4 wp = vec4(aOff.xyz + lp, 1.);
					vWp = wp.xyz; vY = y; vTone = aShp.z; vSide = s;
					vec4 mvPosition = viewMatrix * wp;
					gl_Position = projectionMatrix * mvPosition;
					#include <fog_vertex>
				}`,
			fragmentShader: /* glsl */`
				uniform vec3 uSun;
				varying float vY; varying float vTone; varying vec3 vWp; varying float vSide;
				#include <fog_pars_fragment>
				void main(){
					vec3 base = mix(vec3(0.10,0.18,0.04), vec3(0.16,0.22,0.05), vTone);
					vec3 tip = mix(vec3(0.42,0.52,0.14), vec3(0.62,0.55,0.20), vTone);
					vec3 col = mix(base, tip, vY);
					vec3 v = normalize(cameraPosition - vWp);
					float back = pow(max(dot(-v, uSun), 0.), 6.) * vY;    // light through the blades
					col *= 0.75 + 0.6*vY;
					col += vec3(1.0,0.62,0.25) * back * 0.9;
					col += vec3(0.9,0.6,0.3) * 0.18 * vY;
					gl_FragColor = vec4(col, 1.);
					#include <tonemapping_fragment>
					#include <colorspace_fragment>
					#include <fog_fragment>
				}`,
		});
		const grass = new THREE.Mesh(ig, gm);
		grass.frustumCulled = false;
		scene.add(grass);
	}

	// --- Trees (instanced) ---
	{
		const R = rng(3);
		const canopyParts = [];
		for (let i = 0; i < 5; i++) {
			let g = new THREE.IcosahedronGeometry(1.25 - i * 0.08, 3);
			g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g);
			const ang = (i / 5) * Math.PI * 2;
			g.translate(i === 0 ? 0 : Math.cos(ang) * 0.95, i === 0 ? 1.0 : 0.35 + R() * 0.7, i === 0 ? 0 : Math.sin(ang) * 0.95);
			canopyParts.push(g);
		}
		const canopy = mergeGeometries(canopyParts);
		const cp = canopy.attributes.position, ccol = new Float32Array(cp.count * 3);
		const tmp = new THREE.Vector3();
		for (let i = 0; i < cp.count; i++) {
			tmp.fromBufferAttribute(cp, i);
			const d = 0.18 * (noise(tmp.x * 2.3 + 5, tmp.y * 2.3 + tmp.z * 1.7) - 0.5);
			tmp.multiplyScalar(1 + d);
			cp.setXYZ(i, tmp.x, tmp.y, tmp.z);
			const ao = 0.55 + 0.45 * smooth(-0.6, 1.8, tmp.y);
			ccol[i * 3] = ao; ccol[i * 3 + 1] = ao; ccol[i * 3 + 2] = ao;
		}
		canopy.setAttribute('color', new THREE.BufferAttribute(ccol, 3));
		canopy.computeVertexNormals();
		canopy.translate(0, 3.2, 0);
		const trunk = new THREE.CylinderGeometry(0.14, 0.24, 3.6, 7, 1);
		trunk.translate(0, 1.8, 0);
		const spots = [];
		const avoid = (x, z) => (Math.abs(x) < 13 && z > -2 && z < 15) || (Math.abs(x - PLACES.rocket.x) < 7 && Math.abs(z - PLACES.rocket.z) < 8) ||
			(Math.abs(x - PLACES.picnic.x) < 4 && Math.abs(z - PLACES.picnic.z) < 4) || (x < -9 && x > -19 && z < -2) || terrainHeight(x, z) < 0.05;
		let guard = 0;
		while (spots.length < Q.trees && guard++ < 4000) {
			const x = (R() - 0.5) * 130, z = -8 + R() * 90;
			if (avoid(x, z)) continue;
			if (Math.hypot(x - 4, z - 8) < 16 && R() < 0.75) continue;
			if (spots.some((s) => Math.hypot(s[0] - x, s[1] - z) < 4.2)) continue;
			spots.push([x, z]);
		}
		// a few trees right at the scenes, framing the shots
		spots.push([-9, -4], [13.5, 13], [-12, 14], [24, -9], [11, -8], [-1, 27], [11, 26], [-19, -4]);
		const leafMat = new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.85, color: 0xffffff});
		const barkMat = new THREE.MeshStandardMaterial({color: 0x4a3626, roughness: 1});
		const ci = new THREE.InstancedMesh(canopy, leafMat, spots.length);
		const ti = new THREE.InstancedMesh(trunk, barkMat, spots.length);
		const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3(), cc = new THREE.Color();
		spots.forEach(([x, z], i) => {
			const s = 0.85 + R() * 0.75;
			q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), R() * 6.28);
			p.set(x, terrainHeight(x, z) - 0.1, z);
			sc.set(s * (0.9 + R() * 0.25), s * (0.9 + R() * 0.35), s * (0.9 + R() * 0.25));
			m.compose(p, q, sc);
			ci.setMatrixAt(i, m); ti.setMatrixAt(i, m);
			cc.setHSL(0.2 + R() * 0.1, 0.45 + R() * 0.2, 0.2 + R() * 0.1);
			ci.setColorAt(i, cc);
		});
		for (const im of [ci, ti]) { im.castShadow = Q.shadows; im.receiveShadow = true; scene.add(im); }
	}

	// --- Fireflies / dust in the evening light ---
	const motes = (() => {
		const N = Q.motes, g = new THREE.BufferGeometry(), a = new Float32Array(N * 3), ph = new Float32Array(N);
		const R = rng(11);
		for (let i = 0; i < N; i++) {
			a[i * 3] = (R() - 0.5) * 60; a[i * 3 + 1] = 0.4 + R() * 3.5; a[i * 3 + 2] = -12 + R() * 44; ph[i] = R() * 100;
		}
		g.setAttribute('position', new THREE.BufferAttribute(a, 3));
		g.setAttribute('aPh', new THREE.BufferAttribute(ph, 1));
		const mat = new THREE.ShaderMaterial({
			uniforms: {uTime: {value: 0}, uTex: {value: glowTexture('rgba(255,230,160,1)', 'rgba(255,180,80,0)')}, uScale: {value: 1}},
			transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
			vertexShader: `attribute float aPh; uniform float uTime, uScale; varying float vA;
				void main(){ vec3 p = position; p.x += sin(uTime*0.3+aPh)*1.2; p.y += sin(uTime*0.5+aPh*1.7)*0.4; p.z += cos(uTime*0.25+aPh)*1.2;
				vec4 mv = modelViewMatrix*vec4(p,1.); gl_Position = projectionMatrix*mv; gl_PointSize = uScale*90./-mv.z; vA = 0.35+0.65*abs(sin(uTime*1.3+aPh)); }`,
			fragmentShader: `uniform sampler2D uTex; varying float vA; void main(){ vec4 t = texture2D(uTex, gl_PointCoord); gl_FragColor = vec4(t.rgb, t.a*vA*0.8); }`,
		});
		const pts = new THREE.Points(g, mat);
		pts.frustumCulled = false;
		scene.add(pts);
		return mat;
	})();

	// --- Birds far away ---
	const birds = [];
	{
		const bg = new THREE.BufferGeometry();
		bg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -0.9, 0.15, -0.2, 0, 0, -0.35, 0, 0, 0, 0.9, 0.15, -0.2, 0, 0, -0.35], 3));
		const bm = new THREE.MeshBasicMaterial({color: 0x2a2018, side: THREE.DoubleSide, fog: true});
		const R = rng(21);
		for (let i = 0; i < 9; i++) {
			const b = new THREE.Mesh(bg.clone(), bm);
			b.userData = {r: 40 + R() * 50, y: 22 + R() * 14, sp: 0.04 + R() * 0.03, ph: R() * 6, cx: -10 + R() * 30, cz: -70 + R() * 30};
			b.scale.setScalar(0.7 + R() * 0.5);
			scene.add(b); birds.push(b);
		}
	}

	function update(t, camera) {
		waterU.uTime.value = t;
		grassU.uTime.value = t;
		grassU.uCam.value.copy(camera.position);
		motes.uniforms.uTime.value = t;
		if (su.time) su.time.value = t;
		for (const b of birds) {
			const u = b.userData, a = t * u.sp + u.ph;
			b.position.set(u.cx + Math.cos(a) * u.r, u.y + Math.sin(t * 0.7 + u.ph) * 1.5, u.cz + Math.sin(a) * u.r * 0.5);
			b.rotation.y = -a;
			const f = Math.sin(t * 9 + u.ph) * 0.5;
			const p = b.geometry.attributes.position;
			p.setY(1, 0.15 + f); p.setY(4, 0.15 + f); p.needsUpdate = true;
		}
	}

	return {scene, sky, sun, sunDir, env, update, setShadowFocus, motes, fogColor};
}

// --- Built things: plaza, wall, dock, boat, rocket pad, picnic table --------------------------

export function concreteTexture() {
	return canvasTex(512, 512, (g, w, h) => {
		g.fillStyle = '#9b958c'; g.fillRect(0, 0, w, h);
		const img = g.getImageData(0, 0, w, h);
		for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
			const k = (y * w + x) * 4, n = (noise(x / 40, y / 40) - 0.5) * 40 + (noise(x / 6, y / 6) - 0.5) * 18 + (Math.random() - 0.5) * 16;
			img.data[k] += n; img.data[k + 1] += n; img.data[k + 2] += n * 0.9;
		}
		g.putImageData(img, 0, 0);
		g.strokeStyle = 'rgba(40,36,32,0.55)'; g.lineWidth = 2;
		for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / 4); g.lineTo(w, i * h / 4); g.stroke(); }
		g.strokeStyle = 'rgba(30,26,22,0.35)'; g.lineWidth = 1;
		for (let i = 0; i < 6; i++) { g.beginPath(); let x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); for (let j = 0; j < 8; j++) { x += (Math.random() - 0.5) * 40; y += (Math.random() - 0.5) * 40; g.lineTo(x, y); } g.stroke(); }
	}, {repeat: [5, 3]});
}

function muralTexture() {
	return canvasTex(2048, 512, (g, w, h) => {
		const bg = g.createLinearGradient(0, 0, w, 0);
		bg.addColorStop(0, '#1b2a4a'); bg.addColorStop(0.5, '#28305e'); bg.addColorStop(1, '#162238');
		g.fillStyle = bg; g.fillRect(0, 0, w, h);
		const R = rng(5);
		const cols = ['#ff5a3c', '#ffc23d', '#38d1c4', '#ff4f9a', '#7c6cff'];
		for (let i = 0; i < 26; i++) {
			g.fillStyle = cols[i % cols.length]; g.globalAlpha = 0.18 + R() * 0.25;
			g.beginPath(); g.arc(R() * w, R() * h, 40 + R() * 180, 0, 7); g.fill();
		}
		g.globalAlpha = 1;
		g.lineWidth = 28; g.lineCap = 'round';
		for (let i = 0; i < 5; i++) {
			g.strokeStyle = cols[(i + 2) % cols.length];
			g.beginPath(); g.moveTo(R() * w, h * (0.2 + R() * 0.6));
			g.bezierCurveTo(R() * w, R() * h, R() * w, R() * h, R() * w, R() * h); g.stroke();
		}
		// the brand, big, like a painted wall
		g.font = '900 340px Heebo, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
		g.lineWidth = 30; g.strokeStyle = '#0b1020'; g.strokeText('A+ HUB', w * 0.5, h * 0.54);
		const tg = g.createLinearGradient(0, h * 0.2, 0, h * 0.85);
		tg.addColorStop(0, '#ffe066'); tg.addColorStop(1, '#ff6a3d');
		g.fillStyle = tg; g.fillText('A+ HUB', w * 0.5, h * 0.54);
		// grime
		const img = g.getImageData(0, 0, w, h);
		for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
			const k = (y * w + x) * 4, n = 0.86 + 0.14 * noise(x / 18, y / 18) - (y > h * 0.85 ? 0.15 * (y - h * 0.85) / (h * 0.15) : 0);
			img.data[k] *= n; img.data[k + 1] *= n; img.data[k + 2] *= n;
		}
		g.putImageData(img, 0, 0);
	});
}

function woodTexture(base = '#7a5634') {
	return canvasTex(256, 256, (g, w, h) => {
		g.fillStyle = base; g.fillRect(0, 0, w, h);
		for (let y = 0; y < h; y++) {
			const v = Math.sin(y * 0.35 + noise(0, y / 7) * 5) * 14 + (noise(3, y / 2) - 0.5) * 18;
			g.fillStyle = `rgba(${v > 0 ? 255 : 0},${v > 0 ? 220 : 0},${v > 0 ? 170 : 0},${Math.abs(v) / 120})`;
			g.fillRect(0, y, w, 1);
		}
	}, {repeat: [1, 1]});
}

export function buildProps(scene, Q) {
	const props = {};
	const shadow = (o) => { o.traverse((m) => { if (m.isMesh) { m.castShadow = Q.shadows; m.receiveShadow = true; } }); return o; };

	// Plaza slab
	const P = PLACES.plaza;
	const slab = new THREE.Mesh(new THREE.BoxGeometry(P.w, 0.3, P.d), new THREE.MeshStandardMaterial({map: concreteTexture(), roughness: 0.75, metalness: 0}));
	slab.position.set(P.x, -0.12, P.z);
	slab.receiveShadow = true;
	scene.add(slab);
	// curb
	const curbMat = new THREE.MeshStandardMaterial({color: 0x8a847a, roughness: 0.9});
	for (const [w, d, x, z] of [[P.w + 0.4, 0.2, 0, -P.d / 2], [P.w + 0.4, 0.2, 0, P.d / 2], [0.2, P.d, -P.w / 2, 0], [0.2, P.d, P.w / 2, 0]]) {
		const c = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, d), curbMat);
		c.position.set(P.x + x, 0.06, P.z + z); shadow(c); scene.add(c);
	}

	// The wall with the mural
	const W = PLACES.wall;
	const wallG = new THREE.Group();
	const wallMat = new THREE.MeshStandardMaterial({color: 0xb9b2a7, roughness: 0.9, map: concreteTexture()});
	const body = new THREE.Mesh(new THREE.BoxGeometry(0.45, W.h, W.len), wallMat);
	body.position.y = W.h / 2;
	const mural = new THREE.Mesh(new THREE.PlaneGeometry(W.len - 0.3, W.h - 0.25), new THREE.MeshStandardMaterial({map: muralTexture(), roughness: 0.8}));
	mural.rotation.y = -Math.PI / 2; mural.position.set(-0.231, W.h / 2, 0);
	const cap = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.12, W.len + 0.2), curbMat);
	cap.position.y = W.h + 0.06;
	wallG.add(body, mural, cap);
	wallG.position.set(W.x, 0, W.z);
	shadow(wallG); scene.add(wallG);
	props.wall = wallG;

	// Benches and cones and lamps
	const benchMat = new THREE.MeshStandardMaterial({map: woodTexture('#8a5a32'), roughness: 0.7});
	const metal = new THREE.MeshStandardMaterial({color: 0x2b2e33, roughness: 0.4, metalness: 0.8});
	const bench = () => {
		const g = new THREE.Group();
		for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.05, 0.12), benchMat); s.position.set(0, 0.45, -0.15 + i * 0.15); g.add(s); }
		for (let i = 0; i < 2; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.1, 0.04), benchMat); s.position.set(0, 0.72 + i * 0.14, -0.26); s.rotation.x = 0.15; g.add(s); }
		for (const x of [-0.75, 0.75]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.45, 0.4), metal); l.position.set(x, 0.225, 0); g.add(l); }
		return shadow(g);
	};
	const b1 = bench(); b1.position.set(-6, 0, 13.6); b1.rotation.y = Math.PI; scene.add(b1);
	const b2 = bench(); b2.position.set(3, 0, 13.6); b2.rotation.y = Math.PI; scene.add(b2);
	const coneMat = new THREE.MeshStandardMaterial({color: 0xff6a1a, roughness: 0.6});
	for (const [x, z] of [[-8, 1.5], [-6.6, 1.5], [-5.2, 1.5], [6.5, 10.8]]) {
		const c = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 14), coneMat); c.position.set(x, 0.21, z); shadow(c); scene.add(c);
	}
	const glowTex = glowTexture();
	const lamps = [];
	const lamp = (x, z) => {
		const g = new THREE.Group();
		const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 3.6, 8), metal); post.position.y = 1.8;
		const arm = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.05), metal); arm.position.set(0.22, 3.55, 0);
		const head = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.2, 0.18, 12), metal); head.position.set(0.45, 3.48, 0);
		const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), new THREE.MeshBasicMaterial({color: 0xffe2a8}));
		bulb.position.set(0.45, 3.38, 0);
		const glow = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex, color: 0xffc070, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.9}));
		glow.scale.setScalar(1.6); glow.position.copy(bulb.position);
		g.add(post, arm, head, bulb, glow);
		g.position.set(x, 0, z);
		shadow(g); bulb.castShadow = false;
		scene.add(g); lamps.push(g);
	};
	lamp(-11.5, 0); lamp(11.5, 12.8); lamp(-11.5, 12.8); lamp(-14.2, -9.5); lamp(-12.6, -24.6);

	// The dock
	const D = PLACES.dock;
	const dock = new THREE.Group();
	const plankMat = new THREE.MeshStandardMaterial({map: woodTexture('#7b5b3e'), roughness: 0.85});
	const R = rng(9);
	const plankG = new THREE.BoxGeometry(D.w, 0.06, 0.26);
	const n = Math.round((D.z0 - D.z1) / 0.29);
	const pi = new THREE.InstancedMesh(plankG, plankMat, n);
	const m = new THREE.Matrix4(), cc = new THREE.Color();
	for (let i = 0; i < n; i++) {
		m.makeRotationY((R() - 0.5) * 0.02);
		m.setPosition(D.x + (R() - 0.5) * 0.04, D.y + (R() - 0.5) * 0.015, D.z0 - i * 0.29);
		pi.setMatrixAt(i, m);
		cc.setHSL(0.07, 0.3 + R() * 0.15, 0.55 + R() * 0.25); pi.setColorAt(i, cc);
	}
	dock.add(pi);
	const postMat = new THREE.MeshStandardMaterial({color: 0x4b3a2a, roughness: 1});
	for (let z = D.z0; z >= D.z1; z -= 3) for (const s of [-1, 1]) {
		const p = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 2.6, 8), postMat);
		p.position.set(D.x + s * (D.w / 2 - 0.05), D.y - 1.0 + (z === D.z0 ? 0 : 0.35), z); dock.add(p);
	}
	for (const s of [-1, 1]) {
		const beam = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, D.z0 - D.z1), postMat);
		beam.position.set(D.x + s * (D.w / 2 - 0.05), D.y - 0.1, (D.z0 + D.z1) / 2); dock.add(beam);
	}
	// a bollard and a rope coil at the end
	const boll = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.35, 10), postMat); boll.position.set(D.x + 0.9, D.y + 0.2, D.z1 + 0.6); dock.add(boll);
	shadow(dock); scene.add(dock);

	// The boat (a lofted hull)
	props.boat = makeBoat(shadow);
	props.boat.position.set(PLACES.boat.x, WATER_Y, PLACES.boat.z);
	props.boat.rotation.y = 0; // long axis along z
	scene.add(props.boat);

	// The rocket pad
	const pad = new THREE.Group();
	const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.05, 24), new THREE.MeshStandardMaterial({color: 0x3a3f46, roughness: 0.6, metalness: 0.5}));
	base.position.y = 0.025;
	const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 8), new THREE.MeshStandardMaterial({color: 0xdddddd, metalness: 0.9, roughness: 0.2}));
	tube.position.y = 0.3;
	for (let i = 0; i < 3; i++) {
		const leg = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.12, 0.015), metal);
		const a = i * 2.094;
		leg.position.set(Math.cos(a) * 0.07, 0.1, Math.sin(a) * 0.07); leg.rotation.z = 0.25 * Math.cos(a); leg.rotation.x = -0.25 * Math.sin(a);
		pad.add(leg);
	}
	const hose = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.012, 6, 30, Math.PI * 1.2), new THREE.MeshStandardMaterial({color: 0x2c7a3a, roughness: 0.6}));
	hose.rotation.x = Math.PI / 2; hose.position.set(0.45, 0.015, 0.1);
	const pump = new THREE.Group();
	const pb = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.7, 12), new THREE.MeshStandardMaterial({color: 0xd4302b, roughness: 0.4}));
	pb.position.y = 0.35;
	const ph = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.04, 0.04), metal); ph.position.y = 0.74;
	pump.add(pb, ph); pump.position.set(1.05, 0, 0.45);
	pad.add(base, tube, hose, pump);
	pad.position.set(PLACES.rocket.x, 0, PLACES.rocket.z);
	shadow(pad); scene.add(pad);
	props.rocket = makeRocket(shadow);
	props.rocket.position.set(PLACES.rocket.x, 0.12, PLACES.rocket.z);
	scene.add(props.rocket);

	// The picnic table and the book
	const pt = new THREE.Group();
	const tMat = new THREE.MeshStandardMaterial({map: woodTexture('#94683f'), roughness: 0.75});
	for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(2, 0.05, 0.16), tMat); b.position.set(0, 0.76, -0.34 + i * 0.17); pt.add(b); }
	for (const z of [-0.75, 0.75]) for (let i = 0; i < 2; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(2, 0.05, 0.14), tMat); b.position.set(0, 0.45, z + (i - 0.5) * 0.15); pt.add(b); }
	for (const x of [-0.75, 0.75]) for (const s of [-1, 1]) {
		const l = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.95, 0.08), tMat);
		l.position.set(x, 0.42, s * 0.42); l.rotation.x = s * 0.55; pt.add(l);
	}
	pt.position.set(PLACES.picnic.x, 0, PLACES.picnic.z);
	shadow(pt); scene.add(pt);
	props.book = makeBook(shadow);
	props.book.position.set(PLACES.picnic.x + 0.1, 0.785, PLACES.picnic.z + 0.02);
	props.book.rotation.y = 0.25;
	scene.add(props.book);
	// a backpack and a lemonade, for life
	const bag = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.18), new THREE.MeshStandardMaterial({color: 0x2c5fa8, roughness: 0.8}));
	bag.position.set(PLACES.picnic.x - 0.6, 0.68, PLACES.picnic.z + 0.75); bag.rotation.y = 0.4; shadow(bag); scene.add(bag);
	const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.12, 14), new THREE.MeshPhysicalMaterial({color: 0xfff3a0, roughness: 0.1, transmission: 0.5, thickness: 0.05}));
	cup.position.set(PLACES.picnic.x - 0.5, 0.845, PLACES.picnic.z - 0.1); scene.add(cup);
	props.lamps = lamps;
	return props;
}

function makeBoat(shadow) {
	const L = 3.4, W = 1.25, H = 0.55, NU = 28, NV = 12;
	const pos = [], idx = [];
	for (let i = 0; i <= NU; i++) {
		const s = i / NU; // 0 stern .. 1 bow
		const half = W / 2 * Math.pow(Math.sin(Math.PI * (0.18 + 0.82 * s)), 0.7) * (s < 0.1 ? 0.85 + s * 1.5 : 1);
		const depth = H * (0.85 + 0.15 * Math.sin(Math.PI * s));
		const sheer = 0.08 * Math.pow(s - 0.45, 2) * 6; // gunwale rises at the ends
		for (let j = 0; j <= NV; j++) {
			const a = Math.PI * (j / NV); // 0 .. pi across the bottom
			const x = -Math.cos(a) * half;
			const y = -Math.pow(Math.sin(a), 0.6) * depth + H + sheer;
			pos.push(x, y - 0.25, (s - 0.5) * L);
		}
	}
	for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
		const a = i * (NV + 1) + j, b = a + NV + 1;
		idx.push(a, b, a + 1, b, b + 1, a + 1);
	}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setIndex(idx);
	g.computeVertexNormals();
	const hc = new Float32Array(pos.length), white = new THREE.Color(0xf3eee4), blue = new THREE.Color(0x1f5fa6), red = new THREE.Color(0x9c2f25);
	for (let i = 0; i < pos.length / 3; i++) {
		const j = i % (NV + 1), a = Math.sin(Math.PI * j / NV); // 0 at the rims, 1 at the keel
		const c = a < 0.28 ? blue : a > 0.93 ? red : white;
		hc[i * 3] = c.r; hc[i * 3 + 1] = c.g; hc[i * 3 + 2] = c.b;
	}
	g.setAttribute('color', new THREE.BufferAttribute(hc, 3));
	const hullMat = new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.55, side: THREE.DoubleSide, map: woodTexture('#f3ede2')});
	const boat = new THREE.Group();
	const hull = new THREE.Mesh(g, hullMat);
	const seatMat = new THREE.MeshStandardMaterial({map: woodTexture('#8c6239'), roughness: 0.7});
	for (const z of [-0.8, 0.4]) { const s = new THREE.Mesh(new THREE.BoxGeometry(W * 0.92, 0.05, 0.26), seatMat); s.position.set(0, 0.2, z); boat.add(s); }
	const oarMat = new THREE.MeshStandardMaterial({color: 0x9a7048, roughness: 0.7});
	for (const s of [-1, 1]) {
		const oar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.2, 6), oarMat);
		oar.rotation.x = Math.PI / 2; oar.rotation.z = s * 0.12; oar.position.set(s * 0.5, 0.24, -0.1);
		boat.add(oar);
	}
	boat.add(hull);
	shadow(boat);
	return boat;
}

function makeRocket(shadow) {
	const g = new THREE.Group();
	const prof = [];
	const r = 0.055, Lb = 0.31;
	prof.push(new THREE.Vector2(0.012, 0), new THREE.Vector2(0.014, 0.02), new THREE.Vector2(0.03, 0.035), new THREE.Vector2(0.05, 0.06), new THREE.Vector2(r, 0.08));
	for (let i = 0; i <= 6; i++) prof.push(new THREE.Vector2(r - (i % 2) * 0.002, 0.08 + (Lb - 0.12) * i / 6));
	prof.push(new THREE.Vector2(r, Lb), new THREE.Vector2(0.045, Lb + 0.03));
	const bottle = new THREE.Mesh(new THREE.LatheGeometry(prof, 32), new THREE.MeshPhysicalMaterial({color: 0xd9f1ff, roughness: 0.05, metalness: 0, transmission: 0.85, thickness: 0.02, ior: 1.45, transparent: true, opacity: 0.9}));
	// water inside (lower part, since the bottle stands nozzle down)
	const water = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.94, r * 0.5, 0.12, 24), new THREE.MeshStandardMaterial({color: 0x3aa3ff, roughness: 0.1, transparent: true, opacity: 0.75, emissive: 0x0a2a55}));
	water.position.y = 0.1;
	const nose = new THREE.Mesh(new THREE.ConeGeometry(0.047, 0.14, 24), new THREE.MeshStandardMaterial({color: 0xe8432e, roughness: 0.35}));
	nose.position.y = Lb + 0.1;
	const band = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.002, r + 0.002, 0.07, 24), new THREE.MeshStandardMaterial({color: 0xffc23d, roughness: 0.5}));
	band.position.y = Lb - 0.06;
	g.add(bottle, water, nose, band);
	for (let i = 0; i < 3; i++) {
		const shape = new THREE.Shape();
		shape.moveTo(0, 0); shape.lineTo(0.07, -0.03); shape.lineTo(0.07, 0.02); shape.lineTo(0, 0.12);
		const fin = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, {depth: 0.004, bevelEnabled: false}), new THREE.MeshStandardMaterial({color: 0xe8432e, roughness: 0.4}));
		const a = i * 2.094;
		fin.position.set(Math.cos(a) * r * 0.9, 0.06, Math.sin(a) * r * 0.9);
		fin.rotation.y = -a;
		g.add(fin);
	}
	g.userData.water = water;
	g.scale.setScalar(1.0);
	return shadow(g);
}

function makeBook(shadow) {
	const g = new THREE.Group();
	const cover = canvasTex(256, 360, (c, w, h) => {
		const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#1d3d8f'); gr.addColorStop(1, '#0f2459');
		c.fillStyle = gr; c.fillRect(0, 0, w, h);
		c.fillStyle = '#ffc23d'; c.fillRect(20, 40, w - 40, 6);
		c.font = '900 56px Heebo, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff';
		c.direction = 'rtl'; c.fillText('פיזיקה', w / 2, 130);
		c.font = '700 26px Heebo, sans-serif'; c.fillStyle = '#ffd98a'; c.fillText('כיתה ח׳', w / 2, 175);
		c.beginPath(); c.arc(w / 2, 260, 46, 0, 7); c.strokeStyle = '#ffc23d'; c.lineWidth = 5; c.stroke();
		c.beginPath(); c.moveTo(w / 2 - 70, 260); c.lineTo(w / 2 + 70, 260); c.stroke();
	});
	const mats = [
		new THREE.MeshStandardMaterial({color: 0xf4efe2, roughness: 0.9}), new THREE.MeshStandardMaterial({color: 0x1d3d8f, roughness: 0.6}),
		new THREE.MeshStandardMaterial({map: cover, roughness: 0.55}), new THREE.MeshStandardMaterial({color: 0x15306f, roughness: 0.6}),
		new THREE.MeshStandardMaterial({color: 0xf4efe2, roughness: 0.9}), new THREE.MeshStandardMaterial({color: 0xf4efe2, roughness: 0.9}),
	];
	const b = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.045, 0.34), mats);
	b.position.y = 0.0225;
	g.add(b);
	return shadow(g);
}

// --- Space: the Earth, for the last station --------------------------------------------------------

export function createSpace() {
	const scene = new THREE.Scene();
	scene.background = new THREE.Color(0x000004);
	// stars
	const N = 4000, a = new Float32Array(N * 3), s = new Float32Array(N);
	const R = rng(42);
	for (let i = 0; i < N; i++) {
		const v = new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).normalize().multiplyScalar(900);
		a.set([v.x, v.y, v.z], i * 3); s[i] = 0.5 + Math.pow(R(), 6) * 3;
	}
	const sg = new THREE.BufferGeometry();
	sg.setAttribute('position', new THREE.BufferAttribute(a, 3));
	sg.setAttribute('aS', new THREE.BufferAttribute(s, 1));
	scene.add(new THREE.Points(sg, new THREE.ShaderMaterial({
		transparent: true, depthWrite: false,
		vertexShader: 'attribute float aS; varying float vS; void main(){ vS=aS; vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; gl_PointSize=aS*1.6; }',
		fragmentShader: 'varying float vS; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(1.,.96,.9), smoothstep(.5,0.,d)*min(1.,vS*.6)); }',
	})));
	const RAD = 10;
	const tex = canvasTex(1024, 512, (g, w, h) => {
		const img = g.createImageData(w, h);
		for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
			const lon = (x / w) * Math.PI * 2, lat = (y / h - 0.5) * Math.PI;
			const px = Math.cos(lat) * Math.cos(lon), py = Math.sin(lat), pz = Math.cos(lat) * Math.sin(lon);
			const n = fbm(px * 2.2 + 3 + pz * 0.7, py * 2.2 + pz * 1.9 + 1, 6) + 0.25 * fbm(px * 9 + pz * 3, py * 9 - pz * 2, 3);
			const k = (y * w + x) * 4;
			let r, gg, b;
			const ice = Math.abs(py) > 0.86 + (noise(x / 20, y / 20) - 0.5) * 0.06;
			if (ice) { r = 240; gg = 245; b = 250; }
			else if (n > 0.74) {
				const dry = fbm(px * 4, pz * 4 + py, 3);
				const t = Math.min(1, (n - 0.74) * 5);
				r = 38 + dry * 60 + t * 40; gg = 92 + dry * 40 + t * 10; b = 32 + dry * 20;
				if (Math.abs(py) < 0.4 && dry > 0.62) { r = 196; gg = 168; b = 112; }
				if (t > 0.8) { r += 40; gg += 30; b += 30; }
			} else { const d = Math.min(1, (0.74 - n) * 5); r = 8 + (1 - d) * 25; gg = 38 + (1 - d) * 70; b = 95 + (1 - d) * 70; }
			img.data[k] = r; img.data[k + 1] = gg; img.data[k + 2] = b; img.data[k + 3] = 255;
		}
		g.putImageData(img, 0, 0);
	});
	const cloudTex = canvasTex(1024, 512, (g, w, h) => {
		const img = g.createImageData(w, h);
		for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
			const lon = (x / w) * Math.PI * 2, lat = (y / h - 0.5) * Math.PI;
			const px = Math.cos(lat) * Math.cos(lon), py = Math.sin(lat), pz = Math.cos(lat) * Math.sin(lon);
			const n = fbm(px * 4 + 11, py * 6 + pz * 4, 5);
			const a = Math.max(0, Math.min(1, (n - 0.52) * 4));
			const k = (y * w + x) * 4;
			img.data[k] = img.data[k + 1] = img.data[k + 2] = 255; img.data[k + 3] = a * 235;
		}
		g.putImageData(img, 0, 0);
	});
	const earth = new THREE.Group();
	const ground = new THREE.Mesh(new THREE.SphereGeometry(RAD, 96, 64), new THREE.MeshStandardMaterial({map: tex, roughness: 0.8, metalness: 0}));
	const clouds = new THREE.Mesh(new THREE.SphereGeometry(RAD * 1.012, 96, 64), new THREE.MeshStandardMaterial({map: cloudTex, transparent: true, depthWrite: false, roughness: 1}));
	const atm = new THREE.Mesh(new THREE.SphereGeometry(RAD * 1.06, 64, 48), new THREE.ShaderMaterial({
		side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
		vertexShader: 'varying vec3 vN; void main(){ vN = normalize(normalMatrix*normal); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
		fragmentShader: 'varying vec3 vN; void main(){ float i = pow(clamp(0.72 - dot(vN, vec3(0.,0.,1.)), 0., 1.), 3.5); gl_FragColor = vec4(vec3(0.35,0.62,1.0)*i*3.0, 1.); }',
	}));
	// a thin bright rim on the day side, from inside the cloud layer
	const rim = new THREE.Mesh(new THREE.SphereGeometry(RAD * 1.015, 64, 48), new THREE.ShaderMaterial({
		transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
		vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
		fragmentShader: 'varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1. - max(dot(vN, vV), 0.), 4.); gl_FragColor = vec4(vec3(0.4,0.7,1.)*f*1.2, 1.); }',
	}));
	earth.add(ground, clouds, rim, atm);
	scene.add(earth);
	const sun = new THREE.DirectionalLight(0xfff2dd, 3.4);
	sun.position.set(-18, 30, 34);
	scene.add(sun, new THREE.AmbientLight(0x223355, 0.35));
	const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTexture('rgba(255,250,235,1)', 'rgba(255,200,120,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending}));
	sunGlow.position.set(-300, 500, 560); sunGlow.scale.setScalar(160);
	scene.add(sunGlow);
	return {scene, earth, clouds, RAD, update(t) { clouds.rotation.y = t * 0.004; ground.rotation.y = 0; }};
}
