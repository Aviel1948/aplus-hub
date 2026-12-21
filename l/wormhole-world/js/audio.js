// Sound, synthesised with WebAudio (no files): evening ambience, a soft music bed, and effects.
let ctx = null, master = null, musicGain = null, ambGain = null;
let muted = false, bedOff = false;

function noiseBuffer(sec = 2) {
	const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate);
	const d = b.getChannelData(0);
	let last = 0;
	for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
	return b;
}
function whiteBuffer(sec = 1) {
	const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate);
	const d = b.getChannelData(0);
	for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
	return b;
}

export const sfx = {
	start() {
		if (ctx) { ctx.resume(); return; }
		ctx = new (window.AudioContext || window.webkitAudioContext)();
		master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
		// ambience: wind + water lapping
		ambGain = ctx.createGain(); ambGain.gain.value = 0.0; ambGain.connect(master);
		const wind = ctx.createBufferSource(); wind.buffer = noiseBuffer(4); wind.loop = true;
		const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500;
		const wg = ctx.createGain(); wg.gain.value = 0.18;
		const lfo = ctx.createOscillator(); lfo.frequency.value = 0.08; const lfoG = ctx.createGain(); lfoG.gain.value = 250;
		lfo.connect(lfoG); lfoG.connect(lp.frequency); lfo.start();
		wind.connect(lp); lp.connect(wg); wg.connect(ambGain); wind.start();
		ambGain.gain.linearRampToValueAtTime(1, ctx.currentTime + 3);
		// music bed: slow warm chords
		musicGain = ctx.createGain(); musicGain.gain.value = 0.0; musicGain.connect(master);
		const rev = ctx.createConvolver(); rev.buffer = (() => {
			const b = ctx.createBuffer(2, ctx.sampleRate * 3, ctx.sampleRate);
			for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3); }
			return b;
		})();
		const revG = ctx.createGain(); revG.gain.value = 0.6; rev.connect(revG); revG.connect(musicGain);
		const chords = [[220, 277.2, 329.6, 415.3], [196, 246.9, 293.7, 370], [174.6, 220, 261.6, 329.6], [196, 246.9, 293.7, 392]];
		let ci = 0;
		const play = () => {
			if (!ctx) return;
			const t = ctx.currentTime;
			for (const f of chords[ci % chords.length]) {
				const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f / 2;
				const o2 = ctx.createOscillator(); o2.type = 'triangle'; o2.frequency.value = f / 2 * 1.003;
				const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.035, t + 2.5); g.gain.linearRampToValueAtTime(0, t + 8.5);
				o.connect(g); o2.connect(g); g.connect(rev); g.connect(musicGain);
				o.start(t); o2.start(t); o.stop(t + 9); o2.stop(t + 9);
			}
			// a soft high bell now and then
			const b = ctx.createOscillator(); b.type = 'sine'; b.frequency.value = chords[ci % 4][(ci * 3) % 4] * 2;
			const bg = ctx.createGain(); bg.gain.setValueAtTime(0, t + 1); bg.gain.linearRampToValueAtTime(0.025, t + 1.05); bg.gain.exponentialRampToValueAtTime(0.0001, t + 4);
			b.connect(bg); bg.connect(rev); b.start(t + 1); b.stop(t + 4.2);
			ci++;
		};
		play(); setInterval(play, 7000);
		musicGain.gain.linearRampToValueAtTime(0.8, ctx.currentTime + 4);
	},
	mute(on) { muted = on; if (master) master.gain.linearRampToValueAtTime(on ? 0 : 0.9, ctx.currentTime + 0.2); },
	get muted() { return muted; },
	bed(on) { bedOff = !on; if (musicGain) musicGain.gain.linearRampToValueAtTime(on ? 0.8 : 0, ctx.currentTime + 1.2); },
	duck(on) { if (musicGain && !bedOff) musicGain.gain.linearRampToValueAtTime(on ? 0.35 : 0.8, ctx.currentTime + 0.6); },
	_env(node, a, d, peak, when = 0) {
		const g = ctx.createGain(), t = ctx.currentTime + when;
		g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
		node.connect(g); g.connect(master);
		return g;
	},
	click() {
		if (!ctx) return;
		const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(900, ctx.currentTime); o.frequency.exponentialRampToValueAtTime(500, ctx.currentTime + 0.06);
		this._env(o, 0.005, 0.07, 0.12); o.start(); o.stop(ctx.currentTime + 0.1);
	},
	whoosh(dur = 1.2, up = true) {
		if (!ctx) return;
		const s = ctx.createBufferSource(); s.buffer = whiteBuffer(dur + 0.2);
		const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2;
		const t = ctx.currentTime;
		f.frequency.setValueAtTime(up ? 300 : 2400, t); f.frequency.exponentialRampToValueAtTime(up ? 2400 : 300, t + dur);
		s.connect(f); this._env(f, dur * 0.4, dur * 0.6, 0.22); s.start(); s.stop(t + dur + 0.2);
	},
	thud(power = 1) {
		if (!ctx) return;
		const o = ctx.createOscillator(); o.type = 'sine';
		const t = ctx.currentTime;
		o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.25);
		this._env(o, 0.005, 0.35, 0.5 * power); o.start(); o.stop(t + 0.45);
		const n = ctx.createBufferSource(); n.buffer = whiteBuffer(0.2);
		const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1200;
		n.connect(f); this._env(f, 0.002, 0.08, 0.25 * power); n.start();
	},
	roll(dur = 3) {
		if (!ctx) return;
		const s = ctx.createBufferSource(); s.buffer = whiteBuffer(dur + 0.5);
		const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 180; f.Q.value = 0.8;
		const g = ctx.createGain(), t = ctx.currentTime;
		g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.1); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
		s.connect(f); f.connect(g); g.connect(master); s.start(); s.stop(t + dur + 0.4);
	},
	// Thunder: a sharp crack now, then a low rolling rumble after `delay` seconds (sound is slower than light).
	thunder(delay = 0.15, power = 1) {
		if (!ctx) return;
		const t = ctx.currentTime;
		const c = ctx.createBufferSource(); c.buffer = whiteBuffer(0.6);
		const hf = ctx.createBiquadFilter(); hf.type = 'highpass'; hf.frequency.value = 1800;
		const cg = ctx.createGain(); cg.gain.setValueAtTime(0.0001, t); cg.gain.exponentialRampToValueAtTime(0.5 * Math.min(1, power + 0.3), t + 0.01); cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
		c.connect(hf); hf.connect(cg); cg.connect(master); c.start(t); c.stop(t + 0.6);
		const r = ctx.createBufferSource(); r.buffer = whiteBuffer(4.5);
		const lf = ctx.createBiquadFilter(); lf.type = 'lowpass'; lf.frequency.setValueAtTime(420, t + delay); lf.frequency.exponentialRampToValueAtTime(90, t + delay + 3.8);
		const rg = ctx.createGain(); rg.gain.setValueAtTime(0.0001, t); rg.gain.setValueAtTime(0.0001, t + delay); rg.gain.exponentialRampToValueAtTime(0.9 * power, t + delay + 0.12); rg.gain.exponentialRampToValueAtTime(0.35 * power, t + delay + 1.2); rg.gain.exponentialRampToValueAtTime(0.0001, t + delay + 4.2);
		r.connect(lf); lf.connect(rg); rg.connect(master); r.start(t); r.stop(t + delay + 4.5);
	},
	splash(power = 1) {
		if (!ctx) return;
		const s = ctx.createBufferSource(); s.buffer = whiteBuffer(1.5);
		const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 700;
		const t = ctx.currentTime;
		const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.4 * power, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
		s.connect(f); f.connect(g); g.connect(master); s.start(); s.stop(t + 1.5);
	},
	jet(dur = 0.6) {
		if (!ctx) return;
		const s = ctx.createBufferSource(); s.buffer = whiteBuffer(dur + 1);
		const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 0.6;
		const t = ctx.currentTime;
		const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.7, t + 0.02); g.gain.setValueAtTime(0.7, t + dur); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.8);
		f.frequency.setValueAtTime(2200, t); f.frequency.exponentialRampToValueAtTime(600, t + dur + 0.8);
		s.connect(f); f.connect(g); g.connect(master); s.start(); s.stop(t + dur + 1);
		this.thud(0.8);
	},
	pop() {
		if (!ctx) return;
		const o = ctx.createOscillator(); o.type = 'triangle';
		const t = ctx.currentTime;
		o.frequency.setValueAtTime(420, t); o.frequency.exponentialRampToValueAtTime(880, t + 0.08);
		this._env(o, 0.005, 0.12, 0.18); o.start(); o.stop(t + 0.2);
	},
	good() {
		if (!ctx) return;
		[523.3, 659.3, 784, 1046.5].forEach((f, i) => {
			const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f;
			this._env(o, 0.01, 0.5, 0.16, i * 0.08); o.start(ctx.currentTime + i * 0.08); o.stop(ctx.currentTime + i * 0.08 + 0.6);
		});
	},
	soft() {
		if (!ctx) return;
		[392, 349.2].forEach((f, i) => {
			const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
			this._env(o, 0.01, 0.35, 0.14, i * 0.12); o.start(ctx.currentTime + i * 0.12); o.stop(ctx.currentTime + i * 0.12 + 0.5);
		});
	},
	reveal() {
		if (!ctx) return;
		const t = ctx.currentTime;
		[0, 7, 12, 16].forEach((st, i) => {
			const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = 330 * Math.pow(2, st / 12);
			this._env(o, 0.02, 1.4, 0.09, i * 0.06); o.start(t + i * 0.06); o.stop(t + i * 0.06 + 1.6);
		});
	},
	fanfare() {
		if (!ctx) return;
		const t = ctx.currentTime;
		[[523.3, 0], [659.3, 0.12], [784, 0.24], [1046.5, 0.4], [784, 0.62], [1046.5, 0.74]].forEach(([f, w]) => {
			const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = f;
			const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200; o.connect(lp);
			this._env(lp, 0.01, 0.35, 0.08, w); o.start(t + w); o.stop(t + w + 0.45);
		});
	},
};
