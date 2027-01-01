// Narration for center lessons: our recorded voice (ElevenLabs via Magnific) when the clip exists,
// otherwise the device's Hebrew voice, and always a caption. Keys are hashText(line), the same as
// the world lessons (scripts/world-voice-texts.mjs), so one pipeline records both.
export const hashText = (s) => { let h = 5381; for (const ch of s) h = ((h * 33) ^ ch.codePointAt(0)) >>> 0; return h.toString(16); };

// Fractions on screen (⅚, ⁴⁄₇) read as Hebrew words, so a line without `v` still sounds right.
const VUL = {'½': [1, 2], '⅓': [1, 3], '⅔': [2, 3], '¼': [1, 4], '¾': [3, 4], '⅕': [1, 5], '⅖': [2, 5], '⅗': [3, 5], '⅘': [4, 5], '⅙': [1, 6], '⅚': [5, 6], '⅐': [1, 7], '⅛': [1, 8], '⅜': [3, 8], '⅝': [5, 8], '⅞': [7, 8], '⅑': [1, 9], '⅒': [1, 10]};
const ONE = {2: 'חצי', 3: 'שליש', 4: 'רבע', 5: 'חמישית', 6: 'שישית', 7: 'שביעית', 8: 'שמינית', 9: 'תשיעית', 10: 'עשירית'};
const MANY = {3: 'שלישים', 4: 'רבעים', 5: 'חמישיות', 6: 'שישיות', 7: 'שביעיות', 8: 'שמיניות', 9: 'תשיעיות', 10: 'עשיריות', 12: 'חלקי שתים עשרה', 24: 'חלקי עשרים וארבע'};
const FEM = ['', 'אחת', 'שתי', 'שלוש', 'ארבע', 'חמש', 'שש', 'שבע', 'שמונה', 'תשע', 'עשר'];
const MASC = ['', 'אחד', 'שני', 'שלושה', 'ארבעה', 'חמישה', 'שישה', 'שבעה', 'שמונה', 'תשעה', 'עשרה'];
export function fracWords(n, d) {
	if (n === 1 && ONE[d]) return ONE[d];
	if (!MANY[d] || n > 10) return `${n} חלקי ${d}`;
	return `${(d === 3 || d === 4 ? MASC : FEM)[n]} ${MANY[d]}`;
}
const SUPD = '⁰¹²³⁴⁵⁶⁷⁸⁹', SUBD = '₀₁₂₃₄₅₆₇₈₉';
export function spoken(t) {
	return String(t)
		.replace(/([⁰¹²³⁴⁵⁶⁷⁸⁹]+)⁄([₀₁₂₃₄₅₆₇₈₉]+)/g, (_, a, b) => fracWords(+[...a].map((c) => SUPD.indexOf(c)).join(''), +[...b].map((c) => SUBD.indexOf(c)).join('')))
		.replace(/[½⅓⅔¼¾⅕⅖⅗⅘⅙⅚⅐⅛⅜⅝⅞⅑⅒]/g, (c) => fracWords(...VUL[c]))
		.replace(/(^|\s)([בוהכלמש]{1,3})-(?=[א-ת])/g, '$1$2') // ב-⅔ → בשני שלישים
		.replace(/N\/kg/g, 'ניוטון לקילוגרם').replace(/(\d)\s?N\b/g, '$1 ניוטון') // physics units read in Hebrew
		.replace(/\s<\s/g, ' קטן מ').replace(/\s>\s/g, ' גדול מ').replace(/[\u2066-\u2069]/g, '');
}

// Long lines are shown one sentence at a time (`chunks`), in step with the voice.
const chunks = (t) => String(t).split(/(?<=[.?!:])\s+(?=[^\d])/).reduce((a, x) => { const l = a[a.length - 1]; if (l && (l + x).length < 62) a[a.length - 1] = `${l} ${x}`; else a.push(x); return a; }, []);
export function makeVoice(base, caption, {onSpeak = null, split = false} = {}) {
	let seq = 0, ready = false, index = {}, muted = false, cur = null, unlocked = false, capT = [], held = null;
	const roll = (shown, sec) => {
		capT.forEach(clearTimeout); capT = [];
		const c = chunks(shown), W = c.reduce((a, x) => a + x.length + 8, 0); let t = 0;
		c.forEach((x) => { capT.push(setTimeout(() => caption(x), t * 1000)); t += (sec * (x.length + 8)) / W; });
	};
	fetch(`${base}voice/index.json`).then((r) => (r.ok ? r.json() : {})).then((j) => { index = j; ready = true; }).catch(() => {});
	const he = () => speechSynthesis?.getVoices?.().find((v) => /^he|iw/i.test(v.lang));
	const stop = () => { capT.forEach(clearTimeout); capT = []; onSpeak?.(false); if (cur) { cur.pause?.(); cur = null; } try { speechSynthesis.cancel(); } catch {} };
	// Resolves when the line has been spoken (or after its reading time when muted / no voice).
	// `speak`: the words to read aloud when they differ from the text on screen (fractions as words).
	function say(shown, {fast = false, nocap = false, speak = null} = {}) {
		stop(); held = null;
		if (!shown) return Promise.resolve();
		caption(nocap ? null : split ? chunks(shown)[0] : shown);
		const text = speak || spoken(shown);
		const readMs = Math.max(2000, text.split(/\s+/).length * 460);
		if (ready && !(index[hashText(text)] ?? index[hashText(shown)])) (window.__unvoiced ??= []).push(text); // read by scripts/hub-shot.mjs --play
		if (fast) return new Promise((r) => setTimeout(r, 60));
		const rolling = split && !nocap;
		if (muted) { held = {shown, o: {nocap, speak}, till: Date.now() + readMs}; if (rolling) roll(shown, readMs / 1000); return new Promise((r) => setTimeout(r, readMs)); }
		const f = index[hashText(text)] ?? index[hashText(shown)]; // a line with ⅜ and no `v` is keyed by the text on screen
		return new Promise((res) => {
			let done = false;
			const my = ++seq, end = () => { if (!done) { done = true; if (my === seq) onSpeak?.(false); res(); } };
			onSpeak?.(true);
			if (f) {
				const a = new Audio(`${base}voice/${f}`);
				cur = a; if (rolling) { roll(shown, readMs / 1000); a.onloadedmetadata = () => { if (cur === a && isFinite(a.duration)) roll(shown, a.duration); }; } a.onended = end; a.onerror = () => setTimeout(end, readMs);
				a.play().catch(() => setTimeout(end, readMs));
				setTimeout(end, readMs * 3 + 4000);
			} else if (unlocked && !Object.keys(index).length && 'speechSynthesis' in window && he()) { // a recorded lesson never mixes in the device's voice
				const u = new SpeechSynthesisUtterance(text);
				u.voice = he(); u.lang = 'he-IL'; u.rate = 1.02;
				u.onend = end; u.onerror = end;
				speechSynthesis.speak(u); if (rolling) roll(shown, readMs / 1000);
				setTimeout(end, readMs * 2.5 + 3000);
			} else { if (rolling) roll(shown, readMs / 1000); setTimeout(end, readMs); }
		});
	}
	return {
		say, stop,
		unlock() { unlocked = true; try { speechSynthesis.getVoices(); } catch {} },
		setMuted(m) { muted = m; if (m) stop(); else if (held && Date.now() > held.till) say(held.shown, held.o); }, get muted() { return muted; },
	};
}

// Short sound effects, made in code (no files): a soft wooden "tok", a chime, a buzz.
let ac = null;
const ctx = () => (ac ??= new (window.AudioContext || window.webkitAudioContext)());
export function sfx(kind) {
	try {
		const c = ctx(), t = c.currentTime, g = c.createGain(); g.connect(c.destination);
		const tone = (f, d, type = 'sine', v = 0.18, at = 0) => { const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t + at); const gg = c.createGain(); gg.gain.setValueAtTime(v, t + at); gg.gain.exponentialRampToValueAtTime(0.0001, t + at + d); o.connect(gg).connect(c.destination); o.start(t + at); o.stop(t + at + d + 0.02); };
		if (kind === 'tok') { tone(520, 0.08, 'triangle', 0.22); tone(260, 0.06, 'sine', 0.12); }
		else if (kind === 'good') { tone(660, 0.18, 'sine', 0.16); tone(990, 0.28, 'sine', 0.13, 0.09); }
		else if (kind === 'bad') { tone(220, 0.22, 'triangle', 0.12); }
		else if (kind === 'lock') { tone(440, 0.06, 'square', 0.06); tone(880, 0.1, 'sine', 0.1, 0.05); }
		else if (kind === 'win') { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'sine', 0.12, i * 0.1)); }
		else if (kind === 'whoosh') { tone(300, 0.25, 'sine', 0.05); }
	} catch {}
}
