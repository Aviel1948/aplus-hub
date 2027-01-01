// Background music made in code (no files, no cost): a short song per grade that repeats with small changes.
//   4 = playful marimba   5 = kalimba over a soft pad   6 = mellow electric piano   space = slow pads
// It is quiet by design and gets quieter while the voice speaks (duck).
const N = {C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11};
const hz = (name, oct = 4) => 440 * 2 ** ((N[name[0]] + (name[1] === '#' ? 1 : name[1] === 'b' ? -1 : 0) - 9) / 12 + oct - 4);
// Each song: bpm, chords (one per bar), and a melody of eight eighth-notes per bar ('.' = rest, ' = octave up).
const SONGS = {
	4: {bpm: 104, inst: 'marimba', bass: 'pluck', gain: 0.9, chords: ['C E G', 'A C E', 'F A C', 'G B D'],
		mel: ["E . G . C' . G E", "A . C' . E' . C' .", "F . A . C' A F .", "G . B . D' . . .", "E . G . C' . E' D'", "C' . A . E . A .", "F A C' . A . F .", "G . D . G . . ."]},
	5: {bpm: 88, inst: 'kalimba', bass: 'soft', pad: true, gain: 0.85, chords: ['D F# A', 'B D F#', 'G B D', 'A C# E'],
		mel: ["F# . . A . . D' .", "F# . . D' . B . .", "G . . B . . D' .", "A . E' . C#' . . .", "D' . A . F# . . A", "B . . F# . D' . .", "G . B . D' . B .", "A . . . . . . ."]},
	6: {bpm: 76, inst: 'epiano', bass: 'soft', pad: true, gain: 0.8, chords: ['A C E G', 'F A C E', 'C E G B', 'G B D F'],
		mel: ["E' . . C' . . A .", "C' . . . A . . .", "G . B . . E' . .", "D' . . B . . . .", "E' . G' . E' . C' .", ". . A . C' . . .", "B . . G . . E .", "D . G . . . . ."]},
	space: {bpm: 60, inst: 'bell', pad: true, gain: 0.8, chords: ['A C E B', 'F A C G', 'D F A E', 'E G B D'],
		mel: ["E' . . . . . . .", ". . . . C' . . .", "A . . . . . E' .", ". . . . B . . .", ". . E' . . . . .", "G' . . . . . . .", ". . . . A . . .", "B . . . . . . ."]},
};
export function makeMusic(kind) {
	const song = SONGS[kind] ?? SONGS[4];
	let c = null, out = null, timer = null, bar = 0, next = 0, on = false, ducked = false;
	const LEVEL = 0.16 * song.gain, LOW = LEVEL * 0.3;
	function build() {
		c = new (window.AudioContext || window.webkitAudioContext)();
		out = c.createGain(); out.gain.value = 0.0001;
		const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200;
		// a small echo gives the notes a room
		const d = c.createDelay(1), fb = c.createGain(), wet = c.createGain(); d.delayTime.value = 45 / song.bpm; fb.gain.value = 0.28; wet.gain.value = 0.22;
		out.connect(lp); lp.connect(c.destination); lp.connect(d); d.connect(fb); fb.connect(d); d.connect(wet); wet.connect(c.destination);
	}
	const osc = (f, t, len, v, type = 'sine', attack = 0.004) => {
		const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f;
		g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
		o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.05);
	};
	const INST = {
		marimba: (f, t, v) => { osc(f, t, 0.55, v); osc(f * 4, t, 0.12, v * 0.28); osc(f * 10, t, 0.04, v * 0.08); },
		kalimba: (f, t, v) => { osc(f, t, 1.3, v * 0.85); osc(f * 2, t, 0.5, v * 0.2); osc(f * 5.4, t, 0.09, v * 0.1); },
		epiano: (f, t, v) => { osc(f, t, 1.7, v * 0.7, 'sine', 0.01); osc(f * 2, t, 0.8, v * 0.16, 'sine', 0.01); osc(f / 2, t, 1.2, v * 0.16, 'triangle', 0.01); },
		bell: (f, t, v) => { osc(f, t, 4, v * 0.5, 'sine', 0.03); osc(f * 2.01, t, 2.4, v * 0.14, 'sine', 0.03); },
	};
	function playBar(i, t) {
		const e = 30 / song.bpm, ch = song.chords[i % song.chords.length].split(' '), len = e * 8;
		if (song.pad) ch.forEach((n) => osc(hz(n, 3), t, len * 1.15, 0.1, 'triangle', len * 0.35));
		if (song.bass === 'pluck') [0, 3, 4, 6].forEach((k) => osc(hz(ch[k === 3 ? 2 : 0], 2), t + k * e, 0.4, 0.4, 'triangle'));
		if (song.bass === 'soft') [0, 4].forEach((k) => osc(hz(ch[0], 2), t + k * e, 1.1, 0.34, 'sine', 0.02));
		// Every fourth round is chords only: a breath, so the loop does not tire.
		const round = Math.floor(i / song.mel.length);
		if (round % 4 === 3) { if (song.inst !== 'bell') ch.forEach((n, k) => INST[song.inst](hz(n, 4), t + k * 2 * e, 0.3)); return; }
		song.mel[i % song.mel.length].split(' ').forEach((n, k) => { if (n !== '.') INST[song.inst](hz(n.replace("'", ''), n.includes("'") ? 5 : 4), t + k * e, k % 4 ? 0.42 : 0.55); });
	}
	const level = (v, s = 0.5) => { if (!c) return; out.gain.cancelScheduledValues(c.currentTime); out.gain.setTargetAtTime(Math.max(0.0001, v), c.currentTime, s / 3); };
	const M = {
		get on() { return on; },
		start() {
			if (on) return; if (!c) build(); c.resume?.(); on = true; next = c.currentTime + 0.1; level(ducked ? LOW : LEVEL, 2);
			timer = setInterval(() => { if (next < c.currentTime) next = c.currentTime + 0.05; while (next < c.currentTime + 0.6) { playBar(bar++, next); next += 240 / song.bpm; } }, 200);
		},
		stop() { on = false; clearInterval(timer); level(0, 0.4); },
		duck(d) { ducked = d; if (on) level(d ? LOW : LEVEL, d ? 0.25 : 1.2); },
	};
	// The tablet goes to another page or sleeps: the music pauses with it.
	document.addEventListener('visibilitychange', () => { if (!c) return; if (document.hidden) c.suspend(); else if (on) c.resume(); });
	return M;
}
