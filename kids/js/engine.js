// The center lesson engine (docs/center/PROGRAM.md §3): the same 8 stages in every lesson.
//   0 opening (QR to join, who is in, glasses)  1 hook  2 teach (segments, back/again)  3 predict (each
//   player locks alone)  4 experiment (the scene)  5 reveal (picks vs. result, why)  6 practice (ladder,
//   second try, feedback stays)  7 end (pluses per player, evidence card, next lesson).
// A lesson folder gives two modules:
//   content.js — pure data (texts, questions, numbers). Every spoken line is an object with `s`.
//   scene.js   — the 3D world: setup(S, C) → W, and hook/teach[i]/predictView/experiment/reveal/practiceView/end.
// Open mode (the student screen, app/learn/): a lesson with C.write opened without ?kid. No names and no
// phones; an opening that says the time and how much writing there is, music and colours by grade, a
// notebook (js/notebook.js), and "go on from where I stopped" on this device.
// Phones that scan the QR get the predict and practice cards (center/join/), the tablet keeps the truth.
import {makeStage} from './stage3d.js';
import {makeVoice, sfx} from './voice.js';
import {openLink, newRoom} from './link.js';
import {load, label, record, addKid} from './store.js';
import {PLUSONS, plusonSvg} from './plusons.js';
import {notebook, LEVELS, pencils} from './notebook.js';
import {makeMusic} from './music.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const $ = (sel, root = document) => root.querySelector(sel);
const BRAND = new URL('../brand/', import.meta.url).href, LOGO = `<img class="brand" src="${BRAND}logo-blue.svg" alt="A⁺-Hub, המרכז למתמטיקה ופיזיקה">`, PLUS = `<img class="plus" src="${BRAND}plus.svg" alt="">`; // same brand rule as js/hub.js
const h = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; };
const P = (id) => PLUSONS.find((p) => p.id === id) ?? PLUSONS[0];
const LEVEL = {easy: 'קל', mid: 'בינוני', hard: 'אתגר', review: 'חזרה'};
const STAGES = ['פתיחה', 'מה קורה פה?', 'לומדים', 'ניחוש', 'ניסוי', 'מה גילינו', 'תרגול', 'סיום'];
const GLASSES = '<svg viewBox="0 0 60 28" aria-hidden="true"><path d="M2 8h56" stroke="#fff" stroke-width="3" stroke-linecap="round"/><rect x="4" y="8" width="22" height="16" rx="6" fill="#ff5a6e" stroke="#fff" stroke-width="2.5"/><rect x="34" y="8" width="22" height="16" rx="6" fill="#43d6ff" stroke="#fff" stroke-width="2.5"/><path d="M26 13q4-4 8 0" fill="none" stroke="#fff" stroke-width="2.5"/></svg>';
const NOTE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V5.5L19 3.5V16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><ellipse cx="6.6" cy="18" rx="3" ry="2.4" fill="currentColor"/><ellipse cx="16.6" cy="16" rx="3" ry="2.4" fill="currentColor"/></svg>';
const PEN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.2-5L16 4.2a2 2 0 0 1 2.8 0l1 1a2 2 0 0 1 0 2.8L9 18.8z" fill="currentColor"/></svg>';
export const plusRow = (n) => `<span class="plus-row" aria-label="${n} מתוך 3">${[0, 1, 2].map((i) => `<span class="${i < n ? '' : 'off'}">${window.AHI?.svg('plus') ?? '+'}</span>`).join('')}</span>`;

// Pluses (stars): 1 = finished; 2 = at least 70% right on the first try; 3 = also solved the challenge.
export function starsOf(answers, items) {
	if (!items.length) return 1;
	const first = answers.filter((a) => a && a.firstOk).length;
	const pct = Math.round((first / items.length) * 100);
	const hardIx = items.map((it, i) => (it.level === 'hard' ? i : -1)).filter((i) => i >= 0);
	const hardOk = hardIx.length && hardIx.every((i) => answers[i]?.ok);
	const stars = 1 + (pct >= 70 ? 1 : 0) + (pct >= 70 && hardOk ? 1 : 0);
	return {stars, pct};
}

export async function runLesson({content: C, scene: SC, base = './'}) {
	const params = new URLSearchParams(location.search);
	let stage = 0;
	const FAST0 = params.has('fast'); let JUMP = +params.get('jump') || 0;
	const OPEN = !!C.write && !params.has('kid');
	if (OPEN) { document.documentElement.dataset.open = ''; document.documentElement.dataset.grade = C.grade; }
	const F = () => FAST0 || stage < JUMP;
	let D = load();
	const owner = D.kids.find((k) => k.id === params.get('kid')) ?? null;
	const grade = owner?.grade ?? C.grade;
	const backUrl = () => OPEN ? `../../../app/learn/?g=${C.grade}` : `../../?g=${grade}${owner ? `&kid=${owner.id}` : ''}${params.has('link') ? `&link=${params.get('link')}` : ''}`;

	// ---- Layout
	document.body.insertAdjacentHTML('beforeend', `
		<div id="world"></div>
		<div id="hud"><button class="chip btn-i" id="exit" aria-label="יציאה">✕</button><div class="players" id="players"></div><button class="chip" id="qrBtn">${window.AHI?.svg('phone') ?? ''} הצטרפות</button><span class="sp"></span>
			<div class="steps" id="steps">${STAGES.map(() => '<i></i>').join('')}</div><button class="chip btn-i" id="glassBtn" aria-label="משקפיים" hidden>${GLASSES}</button><button class="chip btn-i" id="muteBtn" aria-label="קול">${window.AHI?.svg('sound') ?? ''}</button><button class="chip btn-i" id="musBtn" aria-label="מוזיקה" ${OPEN ? '' : 'hidden'}>${NOTE}</button></div>
		<div id="cap"></div>
		<div id="card"></div>
		<div id="bar"><div class="instr"><span class="ico">${window.AHI?.svg('point') ?? ''}</span><span id="instr"></span></div><div class="acts" id="acts"></div></div>`);
	const bar = $('#bar'), card = $('#card'), cap = $('#cap');
	let S = null;
	const setBarH = () => { document.documentElement.style.setProperty('--barH', `${bar.offsetHeight}px`); S?.setBottom?.(bar.offsetHeight + 70); };
	new ResizeObserver(setBarH).observe(bar);

	S = makeStage($('#world'));
	setBarH();
	Object.defineProperty(S, 'fast', {get: F}); S.sfx = (k) => { if (!F()) sfx(k); };
	// Daylight by grade; a lesson in space (C.night) keeps its own sky.
	if (OPEN && !C.night) { const [a, b] = {4: ['#58b7f2', '#e9f8ff'], 5: ['#46bfae', '#eafbf4'], 6: ['#8b7be6', '#f3eeff']}[C.grade] ?? []; if (a) { S.gradient(a, b); if (!C.ownSky) S.gradient = () => {}; } }
	const music = OPEN ? makeMusic(C.night ? 'space' : C.grade) : null;
	const voice = makeVoice(base, (t) => { if (t == null) { cap.style.opacity = 0; return; } cap.innerHTML = `<span>${esc(t)}</span>`; cap.style.opacity = 1; }, {split: OPEN, onSpeak: (v) => music?.duck(v)});
	// nocap: the words are already on the card, so no caption (no duplicate on screen).
	const say = (o, {nocap = false} = {}) => voice.say(typeof o === 'string' ? o : o?.s, {fast: F(), nocap, speak: o?.v});
	const quiet = () => { voice.stop(); cap.style.opacity = 0; };
	$('#muteBtn').onclick = () => { voice.setMuted(!voice.muted); $('#muteBtn').innerHTML = window.AHI?.svg(voice.muted ? 'mute' : 'sound') ?? ''; };
	$('#musBtn').onclick = () => { if (music.on) music.stop(); else music.start(); $('#musBtn').classList.toggle('off', !music.on); };
	const note = (title, lines, page) => notebook({card, acts, instr, say, quiet, sfx, fast: F, setPanel: S.setPanel, setBar: setBarH}, {title, lines, page});
	// "Go on from where I stopped": this device only, 21 days, open mode only.
	const KEY = `ahub:open:${C.id}`, OFF = !OPEN || FAST0 || JUMP;
	const saved = (() => { if (OFF) return null; try { const v = JSON.parse(localStorage.getItem(KEY)); return v && Date.now() - v.at < 21 * 864e5 ? v : null; } catch { return null; } })();
	const keep = (o) => { if (OFF) return; try { localStorage.setItem(KEY, JSON.stringify({at: Date.now(), ...o})); } catch {} };
	const forget = () => { try { localStorage.removeItem(KEY); } catch {} };
	let back = null;
	// The shared screen at the center (app/learn/?hub=1): nobody touched it for 6 minutes, so ask, then go back to the lesson list.
	const HUB = OPEN && !FAST0 && (() => { try { return localStorage.getItem('ahub:hub') === '1'; } catch { return false; } })();
	if (HUB) {
		let last = Date.now(), box = null;
		for (const e of ['pointerdown', 'pointermove', 'keydown']) addEventListener(e, () => { last = Date.now(); box?.remove(); box = null; }, {passive: true});
		setInterval(() => {
			const q = Date.now() - last;
			if (q > 390e3) location.href = backUrl();
			else if (q > 360e3 && !box) { box = h('<div class="over soft"><div class="start"><h1>עוד כאן?</h1><p class="ask">נוגעים במסך כדי להמשיך.</p></div></div>'); document.body.append(box); }
		}, 2000);
	}
	$('#exit').onclick = () => { if (OPEN) location.href = backUrl(); else if (confirm('לצאת מהלומדה? ההתקדמות של הפעם לא תישמר.')) location.href = backUrl(); };

	// Glasses: only lessons where depth is the concept (C.glasses).
	let glasses = params.get('glasses') === 'anaglyph';
	const applyGlasses = () => { S.glasses(glasses, {eyeSep: C.eyeSep ?? 0.08, plane: C.plane ?? 8}); $('#glassBtn').classList.toggle('on', glasses); };
	if (C.glasses && !OPEN) { $('#glassBtn').hidden = false; $('#glassBtn').onclick = () => { glasses = !glasses; applyGlasses(); }; }

	// ---- Bar helpers
	const instr = (text) => { $('#instr').textContent = text ?? ''; };
	const acts = $('#acts');
	const clearActs = () => { acts.innerHTML = ''; bar.querySelectorAll('.ctl,.counter').forEach((e) => e.remove()); };
	const button = (text, {ghost = false, cls = ''} = {}) => new Promise((res) => {
		const b = h(`<button class="btn ${ghost ? 'ghost' : ''} small ${cls}">${text}</button>`);
		b.onclick = () => { sfx('tok'); res(b); };
		acts.append(b);
		if (F() && !ghost) setTimeout(() => b.click(), 20);
	});
	const choice = (list) => new Promise((res) => {
		list.forEach(([text, val, ghost]) => {
			const b = h(`<button class="btn ${ghost ? 'ghost' : ''} small">${text}</button>`);
			b.onclick = () => { sfx('tok'); res(val); };
			acts.append(b);
		});
		if (F()) setTimeout(() => res(list.find((x) => !x[2])?.[1] ?? list[0][1]), 20);
	});
	const setStep = (i) => $('#steps').querySelectorAll('i').forEach((e, j) => { e.className = j < i ? 'done' : j === i ? 'now' : ''; });

	// UI handed to scene.experiment
	const ui = {
		instr: (text, spoken) => { instr(text); if (spoken) say(spoken); },
		say: (o) => say(o),
		counter(html) { let c = bar.querySelector('.counter'); if (!c) { c = h('<div class="counter"></div>'); bar.append(c); } c.innerHTML = html; setBarH(); broadcast({live: c.textContent}); },
		clear: () => { clearActs(); setBarH(); },
		// a one-time button: gone once pressed (scenes chain several in one bar)
		button: (text, o) => button(text, o).then((b) => { b.remove(); setBarH(); return b; }),
		// A button that stays and calls fn on every press (until ui.clear or el.remove()).
		action(text, fn, {ghost = true} = {}) { const b = h(`<button class="btn ${ghost ? 'ghost' : ''} small">${text}</button>`); b.onclick = () => { sfx('tok'); fn(); }; acts.append(b); return b; },
		choice,
		slider({label: lab, min, max, step = 1, value = min, fmt = (v) => v, onInput}) {
			const c = h(`<div class="ctl"><span>${esc(lab)}</span><input type="range" min="${min}" max="${max}" step="${step}" value="${value}"><b class="num"></b></div>`);
			bar.append(c); setBarH();
			const r = c.querySelector('input'), b = c.querySelector('b');
			const f = () => { b.textContent = fmt(+r.value); onInput?.(+r.value); };
			r.addEventListener('input', f); f();
			return {el: c, input: r, set(v) { r.value = v; f(); }, remove() { c.remove(); setBarH(); }};
		},
		sfx, get fast() { return F(); }, card, setPanel: S.setPanel,
	};

	// ---- Players: the tablet owner, and phones that joined by QR.
	const tabPlayer = {pid: 'tab', kid: owner?.id ?? null, name: owner ? label(owner) : 'אורח/ת', avatar: owner?.avatar ?? 'pushi', device: 'tablet', lock: null, answers: [], done: false};
	const players = [tabPlayer];
	const drawPlayers = () => {
		$('#players').innerHTML = players.map((p) => `<span class="pl" title="${esc(p.name)}">${plusonSvg(P(p.avatar))}${stage === 3 && p.lock ? `<span class="lk">${window.AHI?.svg('lock') ?? ''}</span>` : ''}</span>`).join('');
		$('#plist')?.replaceChildren(...players.map((p) => h(`<span class="p">${plusonSvg(P(p.avatar))}${esc(p.name)}${p.device === 'phone' ? ' · טלפון' : ''}</span>`)));
		if (stage === 3) lockCount?.();
	};

	// ---- The live line to phones
	const room = newRoom();
	const link = OPEN ? {send() {}, on() {}, onStatus() {}} : openLink(room);
	const joinUrl = new URL(`../../join/?r=${room}${params.get('link') === 'local' ? '&link=local' : ''}`, location.href).href;
	window.__joinUrl = joinUrl;
	const roster = () => D.kids.filter((k) => k.grade === grade).map((k) => ({id: k.id, name: label(k), avatar: k.avatar}));
	let phase = {};
	function stateMsg() {
		return {t: 'state', lesson: {id: C.id, title: C.title}, stage, stageName: STAGES[stage], grade, gradeHe: C.gradeHe,
			roster: roster(), taken: players.map((p) => p.kid).filter(Boolean),
			players: players.map((p) => ({pid: p.pid, name: p.name, avatar: p.avatar, locked: !!p.lock})),
			predict: stage === 3 ? {q: C.predict.q.s ?? C.predict.q, options: C.predict.options.map((o) => ({k: o.k, t: o.t})), fig: C.predict.fig ?? null} : null,
			practice: stage === 6 ? C.practice.map((it) => ({level: it.level, q: it.q.s ?? it.q, options: it.options, answer: it.answer, fb: it.fb ?? {}, why: it.why?.s ?? it.why ?? '', fig: it.fig ?? null})) : null,
			reveal: stage >= 5 ? {answer: C.predict.answer} : null,
			end: stage === 7 ? phase.end ?? null : null,
			open: stage <= 4, ...phase.extra};
	}
	const broadcast = (extra) => { phase.extra = extra ?? phase.extra; link.send(stateMsg()); };
	setInterval(() => link.send(stateMsg()), 4000);
	link.on((m) => {
		if (!m || m.to === 'phone') return;
		const p = players.find((x) => x.pid === m.pid);
		if (m.t === 'hello') { link.send(stateMsg()); return; }
		if (m.t === 'join' && !p) {
			if (stage > 4) return; // joining closes after the experiment
			let kid = null;
			if (m.kid) kid = D.kids.find((k) => k.id === m.kid && k.grade === grade);
			else if (m.newKid) {
				const r = addKid(D, {...m.newKid, grade, hue: P(m.newKid.avatar).hue});
				kid = r.kid ?? r.clash ?? null; D = load();
			}
			if (!kid || players.some((x) => x.kid === kid.id)) { link.send({t: 'refuse', pid: m.pid, why: 'השם הזה כבר בלומדה. בוחרים שם אחר.'}); return; }
			players.push({pid: m.pid, kid: kid.id, name: label(kid), avatar: kid.avatar, device: 'phone', lock: null, answers: [], done: false});
			sfx('good'); drawPlayers(); link.send(stateMsg());
			return;
		}
		if (!p) return;
		if (m.t === 'lock' && stage === 3 && !p.lock) { p.lock = m.k; sfx('lock'); drawPlayers(); link.send(stateMsg()); }
		if (m.t === 'ans' && stage === 6) { p.answers[m.i] = {ok: !!m.ok, firstOk: !!m.firstOk}; }
		if (m.t === 'done' && stage === 6) { p.done = true; drawPlayers(); waitingFor?.(); }
		if (m.t === 'bye') { const i = players.indexOf(p); if (i > 0 && stage <= 4) { players.splice(i, 1); drawPlayers(); } }
	});
	let lockCount = null, waitingFor = null;

	// Open mode: a bright birch table instead of the dark kiosk wood.
	if (OPEN && !C.night) S.renderer.toneMappingExposure = 1.12;
	if (OPEN) { const wood = S.woodTexture; S.woodTexture = (c, r) => wood(c === '#6b4b30' ? '#e3c497' : c, r); }
	// ---- Build the world
	const W = await SC.setup(S, C);
	const begin = () => { voice.unlock(); };

	// =============== 0. Opening
	setStep(0);
	async function showQr(el) {
		try {
			const {default: QR} = await import('../vendor/qrcode.js');
			el.innerHTML = await QR.toString(joinUrl, {type: 'svg', margin: 1, errorCorrectionLevel: 'M'});
		} catch { el.textContent = ''; }
	}
	if (OPEN) { $('#qrBtn').hidden = true; $('#players').hidden = true; }
	const wl = LEVELS[C.write?.level] ?? LEVELS.little;
	const opening = OPEN ? h(`<div class="over"><div class="start">${LOGO}
		<div class="g">כיתה ${esc(C.gradeHe)} · ${C.subject === 'physics' ? 'פיזיקה' : 'מתמטיקה'}</div>
		<h1>${esc(C.write.title ?? C.title)}</h1><p class="ask">${esc(C.write.ask ?? '')}</p>
		<div class="facts"><div><b>כ־${C.write.minutes ?? C.minutes} דקות</b><span>${esc(C.write.doing ?? 'סרטון, ניסוי ושאלות')}</span></div><div>${pencils(wl.n)}<b>${wl.name}</b><span>${wl.about}</span></div><div><b>מה מכינים?</b><span>${esc(C.write.tools ?? 'מחברת ועיפרון')}</span></div></div>
		<div class="row"><button class="btn" id="go">מתחילים</button>${saved ? '<button class="btn ghost" id="goOn">ממשיכים מאיפה שעצרתי</button>' : ''}</div></div></div>`) : h(`<div class="over"><div class="box">
		<p class="sub">כיתה ${esc(C.gradeHe ?? '')} · ${C.subject === 'physics' ? 'פיזיקה' : 'מתמטיקה'} · כ-${C.minutes ?? 8} דקות</p>
		<h1>${esc(C.title)}</h1>
		<div class="open-grid">
			<div class="panel-d"><h3>מי משחק?</h3><div class="plist" id="plist"></div>
				<p class="sub" style="font-size:18px">חבר/ה יושב/ת לידך? סורקים את הקוד בטלפון ומצטרפים. כל אחד עונה בטלפון שלו.</p>
				${C.glasses ? `<h3>משקפי תלת-ממד</h3><div class="gl"><button class="btn ghost small" data-g="1">${GLASSES} עם משקפיים</button><button class="btn ghost small" data-g="0">בלי משקפיים</button></div>` : ''}</div>
			<div class="panel-d" id="qrPanel"><h3>סורקים כדי להצטרף</h3><div class="qr" id="qrBox"></div><p class="sub" id="linkState" style="font-size:16px"></p></div>
		</div>
		<div><button class="btn" id="go">מתחילים ←</button></div></div></div>`);
	document.body.append(opening);
	drawPlayers();
	if (!OPEN) showQr($('#qrBox', opening));
	link.onStatus((s) => {
		const e = $('#linkState'); if (e) e.textContent = s === 'open' ? 'מחכים לטלפונים…' : s === 'down' ? 'אין חיבור לרשת. אפשר לשחק בטאבלט לבד.' : 'מתחבר…';
		$('#qrPanel', opening)?.toggleAttribute('hidden', s === 'down');
		$('#qrBtn').hidden = OPEN || s === 'down';
	});
	opening.querySelectorAll('[data-g]').forEach((b) => b.onclick = () => { glasses = b.dataset.g === '1'; opening.querySelectorAll('[data-g]').forEach((x) => x.classList.toggle('on', x === b)); opening.querySelectorAll('[data-g]').forEach((x) => { x.style.borderColor = x === b ? '#FFC928' : ''; }); });
	if (OPEN) bar.style.display = 'none'; instr('בודקים מי משחק, ולוחצים "מתחילים".');
	link.send(stateMsg());
	await new Promise((r) => { if (saved) $('#goOn', opening)?.addEventListener('click', () => { back = saved; JUMP = saved.stage; r(); }); $('#go', opening).onclick = () => { forget(); r(); }; if (F()) setTimeout(r, 10); });
	begin(); opening.remove(); applyGlasses(); bar.style.display = ''; setBarH(); if (!FAST0) music?.start();
	if (back) { const veil = h('<div class="over"><h1>חוזרים למקום…</h1></div>'); document.body.append(veil); const t = setInterval(() => { if (!F()) { veil.remove(); clearInterval(t); } }, 60); }
	// The QR stays reachable from the top bar until the experiment ends.
	$('#qrBtn').onclick = async () => {
		if (stage > 4) return;
		const o = h(`<div class="over"><div class="box" style="max-width:420px"><h1 style="font-size:30px">סורקים כדי להצטרף</h1><div class="qr" id="q2"></div><div><button class="btn">חזרה</button></div></div></div>`);
		document.body.append(o); await showQr($('#q2', o)); o.querySelector('button').onclick = () => o.remove();
	};

	// =============== 1. Hook
	stage = 1; setStep(1); broadcast();
	clearActs(); instr(C.hook.instr ?? 'מסתכלים ומקשיבים.');
	await Promise.all([SC.hook?.(S, W, ui), say(C.hook)]);
	instr('מוכנים? לוחצים "ממשיכים".');
	await button('ממשיכים ←');

	// =============== 2. Teach: segments; "again" and "back" re-run a segment from its own start.
	stage = 2; setStep(2); broadcast();
	for (let i = 0; i < C.teach.length;) {
		const seg = C.teach[i];
		clearActs(); instr(seg.instr ?? `לומדים · חלק ${i + 1} מתוך ${C.teach.length}: ${seg.title}`);
		await Promise.all([SC.teach?.[i]?.(S, W, ui), say(seg)]);
		instr(i < C.teach.length - 1 ? 'הבנתם? ממשיכים לחלק הבא. אפשר גם לשמוע שוב.' : 'זה כל ההסבר. ממשיכים לניחוש.');
		const v = await choice([...(i > 0 ? [['→ הקודם', 'back', true]] : []), ['שוב', 'again', true], [i < C.teach.length - 1 ? 'הבא ←' : 'לניחוש ←', 'next']]);
		quiet();
		if (v === 'next') i++; else if (v === 'back') i--;
	}

	if (OPEN && C.write.teach) { await S.look(W.home?.pos ?? S.camera.position.toArray(), W.home?.at ?? S.target.toArray(), 0.4); await note('המחברת שלי', C.write.teach); clearActs(); }
	keep({stage: 3});

	// =============== 3. Predict: everyone locks alone; the tablet shows only how many locked.
	stage = 3; setStep(3);
	clearActs(); S.setPanel(0.42);
	await SC.predictView?.(S, W, ui);
	const Q = C.predict;
	card.className = 'show';
	card.innerHTML = `<div class="lvl">ניחוש · אין טעות בניחוש</div><h2>${esc(Q.q.s ?? Q.q)}</h2>${Q.figTablet ? `<div class="fig">${Q.figTablet}</div>` : ''}
		<div class="opts ${Q.options.some((o) => o.t.length > 8) ? 'one' : ''}">${Q.options.map((o) => `<button class="opt ${o.t.length > 8 ? 'txt' : ''}" data-k="${esc(o.k)}"><span class="num">${esc(o.t)}</span></button>`).join('')}</div>
		<div class="waiting" id="lockInfo"></div>`;
	instr(Q.instr ?? 'בוחרים תשובה ולוחצים "נועלים". אחרי הנעילה אי אפשר לשנות.');
	broadcast(); say(Q.q, {nocap: true});
	let pick = null;
	card.querySelectorAll('[data-k]').forEach((b) => b.onclick = () => { if (tabPlayer.lock) return; pick = b.dataset.k; card.querySelectorAll('.opt').forEach((x) => x.classList.toggle('sel', x === b)); lockBtn.disabled = false; sfx('tok'); });
	const lockBtn = h('<button class="btn small" disabled>נועלים</button>');
	acts.append(lockBtn);
	lockCount = () => {
		const n = players.filter((p) => p.lock).length;
		const e = $('#lockInfo'); if (e) e.textContent = players.length > 1 ? `${n} מתוך ${players.length} נעלו.` : '';
	};
	lockCount();
	await new Promise((res) => {
		lockBtn.onclick = () => {
			tabPlayer.lock = pick; sfx('lock'); lockBtn.remove(); drawPlayers(); broadcast();
			card.querySelectorAll('.opt').forEach((x) => { x.disabled = true; });
			const check = () => { if (players.every((p) => p.lock)) res(); };
			const t = setInterval(() => { check(); }, 400);
			check();
			if (players.length > 1) {
				instr('נעלת. מחכים שכולם ינעלו.');
				setTimeout(() => { if (!players.every((p) => p.lock)) button('ממשיכים בלי לחכות', {ghost: true}).then(() => { clearInterval(t); res(); }); }, F() ? 0 : 20000);
			}
		};
		if (F()) { pick = back?.lock ?? Q.options[0].k; lockBtn.disabled = false; setTimeout(() => lockBtn.click(), 10); }
	});
	quiet();
	card.className = ''; S.setPanel(0); clearActs();

	// =============== 4. Experiment (the scene drives it, through ui)
	stage = 4; setStep(4); broadcast(); if (stage >= JUMP) keep({stage: 4, lock: tabPlayer.lock});
	const result = await SC.experiment(S, W, ui);
	clearActs(); quiet();

	// =============== 5. Reveal: each option with the avatars who chose it; the right one lights up.
	stage = 5; setStep(5); broadcast();
	SC.reveal?.(S, W, ui, result);
	const right = Q.options.find((o) => o.k === Q.answer), got = Q.options.find((o) => o.k === tabPlayer.lock);
	// Alone on a tablet: a card beside the world, so the result itself stays in view.
	const rv = OPEN ? h(`<div class="found"><h2>${esc(C.reveal.title ?? 'מה גילינו?')}</h2>
		${got === right ? `<div class="g1 ok"><span>ניחשתם נכון</span><b class="num">${esc(right.t)}</b></div>` : `<div class="g1"><span>הניחוש שלכם</span><b class="num">${esc(got?.t ?? '')}</b></div><div class="g1 ok"><span>התשובה</span><b class="num">${esc(right.t)}</b></div>`}
		<p id="whyTxt"></p></div>`) : h(`<div class="over" style="background:rgba(7,13,61,.82)"><div class="box">
		<h1>${esc(C.reveal.title ?? 'מה גילינו?')}</h1>
		<div class="cols">${Q.options.map((o) => `<div class="col ${o.k === Q.answer ? 'right' : ''}"><div class="bar">${players.filter((p) => p.lock === o.k).map((p) => plusonSvg(P(p.avatar))).join('')}</div><div class="v num">${esc(o.t)}</div></div>`).join('')}</div>
		<p class="sub" id="whyTxt"></p></div></div>`);
	if (OPEN) { S.setPanel(0.42); card.className = 'show'; card.innerHTML = ''; card.append(rv); } else document.body.append(rv);
	sfx('win');
	const mine = Q.options.find((o) => o.k === tabPlayer.lock);
	const whyMine = mine && mine.k !== Q.answer ? C.reveal.byOption?.[mine.k] : null;
	$('#whyTxt', rv).textContent = whyMine?.s ?? whyMine ?? '';
	instr('מקשיבים להסבר: למה זאת התשובה.');
	await say(C.reveal);
	if (whyMine) await say(whyMine, {nocap: true});
	instr(OPEN ? (C.write.result ? 'עכשיו כותבים במחברת מה גילינו.' : 'עכשיו תורך: כמה שאלות.') : 'עכשיו תרגול קצר. כל אחד עונה לבד.');
	await button(OPEN && C.write.result ? 'למחברת ←' : 'לתרגול ←');
	rv.remove(); quiet(); clearActs(); if (OPEN) { card.className = ''; S.setPanel(0); }
	if (OPEN && C.write.result) { await note('מה גיליתי בניסוי', C.write.result); clearActs(); }

	// =============== 6. Practice: ladder; a miss opens feedback that stays, then a second try.
	stage = 6; setStep(6); broadcast();
	const items = C.practice;
	S.setPanel(0.42);
	for (let i = 0; i < items.length; i++) {
		const it = items[i];
		if (back?.answers?.[i]) { tabPlayer.answers[i] = back.answers[i]; continue; }
		const paper = OPEN && it.paper;
		const shown = await SC.practiceView?.(S, W, ui, it, i);
		const ans = {ok: false, firstOk: false};
		const sol = () => (paper && it.sol ? `<div class="sol">כך זה נראה במחברת: <span class="num">${esc(it.sol)}</span></div>` : '');
		let tries = 0;
		const drawQ = () => {
			card.className = 'show';
			card.innerHTML = `<div class="lvl">שאלה ${i + 1} מתוך ${items.length} · <b>${LEVEL[it.level] ?? ''}</b></div>
				<h2>${esc(it.q.s ?? it.q)}</h2>${it.fig && !shown ? `<div class="fig">${it.fig}</div>` : ''}
				<div class="opts ${it.options.some((o) => String(o).length > 8) ? 'one' : ''}">${it.options.map((o, k) => `<button class="opt ${String(o).length > 8 ? 'txt' : ''}" data-i="${k}"><span class="num">${esc(o)}</span></button>`).join('')}</div><div id="fbBox"></div>`;
			// Solve on paper first: the answers appear only after "פתרתי במחברת".
			if (paper) card.querySelector('.opts').insertAdjacentHTML('beforebegin', `<div class="onpaper">${PEN}<span>${esc(typeof it.paper === 'string' ? it.paper : 'פותרים במחברת: כותבים תרגיל ותשובה.')}</span></div>`);
		};
		drawQ();
		instr('בוחרים תשובה.');
		say(it.q, {nocap: true});
		if (paper) {
			const op = card.querySelector('.opts'); op.style.display = 'none';
			instr('קודם פותרים במחברת. אחר כך בוחרים תשובה.');
			await new Promise((res) => {
				const wait = F() ? 0 : it.wait ?? 25, b = h(`<button class="btn small wait" disabled style="--w:${wait}s">פתרתי במחברת</button>`);
				b.onclick = () => { sfx('tok'); b.remove(); res(); }; acts.append(b);
				setTimeout(() => { b.disabled = false; b.classList.remove('wait'); if (F()) b.click(); }, wait * 1000);
			});
			op.style.display = ''; instr('איזו תשובה יצאה לכם? בוחרים אותה.');
		}
		await new Promise((res) => {
			const wire = () => card.querySelectorAll('[data-i]').forEach((b) => b.onclick = async () => {
				const k = +b.dataset.i;
				tries++;
				card.querySelectorAll('.opt').forEach((x) => { x.disabled = true; });
				const fb = $('#fbBox');
				if (k === it.answer) {
					b.classList.add('ok'); sfx('good');
					ans.ok = true; if (tries === 1) ans.firstOk = true;
					fb.innerHTML = `<div class="fb ok">${OPEN ? PLUS : ''}${tries === 1 ? 'נכון!' : 'נכון, בניסיון השני.'} ${esc(it.why?.s ?? it.why ?? '')}${sol()}</div>`;
					instr(paper ? 'משווים למחברת, ומתקנים אם צריך.' : 'נכון! ממשיכים.'); if (OPEN) say(it.why ?? '', {nocap: true}); fb.scrollIntoView({block: 'nearest'});
					SC.practiceAfter?.(S, W, ui, it, true);
					await button(i < items.length - 1 ? 'הבא ←' : 'סיימתי ←');
					clearActs(); res();
				} else if (tries === 1) {
					b.classList.add('no'); sfx('bad');
					fb.innerHTML = `<div class="fb no">${esc(it.fb?.[k] ?? 'לא בדיוק. קוראים שוב את השאלה ומנסים עוד פעם.')}</div>`; fb.scrollIntoView({block: 'nearest'});
					instr('קוראים את ההסבר, ולוחצים "הבנתי, לנסות שוב".');
					say(it.fb?.[k] ?? '', {nocap: true});
					await button('הבנתי, לנסות שוב');
					clearActs(); quiet();
					card.querySelectorAll('.opt').forEach((x) => { if (!x.classList.contains('no')) x.disabled = false; });
					instr('ניסיון שני. ההסבר נשאר כאן למטה.');
				} else {
					b.classList.add('no'); sfx('bad');
					card.querySelector(`[data-i="${it.answer}"]`).classList.add('ok');
					fb.innerHTML = `<div class="fb no">התשובה היא <b class="num">${esc(it.options[it.answer])}</b>. ${esc(it.why?.s ?? it.why ?? '')}${sol()}</div>`; fb.scrollIntoView({block: 'nearest'});
					instr('זאת התשובה הנכונה. קוראים, וממשיכים.');
					SC.practiceAfter?.(S, W, ui, it, false);
					say(it.why ?? '', {nocap: true});
					await button(i < items.length - 1 ? 'הבא ←' : 'סיימתי ←');
					clearActs(); res();
				}
			});
			wire();
			if (F()) setTimeout(() => card.querySelector(`[data-i="${it.answer}"]`)?.click(), 10);
		});
		quiet();
		tabPlayer.answers[i] = ans; if (stage >= JUMP) keep({stage: 6, lock: tabPlayer.lock, answers: tabPlayer.answers});
	}
	tabPlayer.done = true;
	card.className = ''; S.setPanel(0);
	// Wait for phones still answering (or go on).
	if (players.some((p) => !p.done)) {
		instr('מחכים לחברים שעוד עונים בטלפון.');
		await new Promise((res) => {
			waitingFor = () => { if (players.every((p) => p.done)) res(); };
			button('ממשיכים בלי לחכות', {ghost: true}).then(res);
			waitingFor();
		});
		clearActs();
	}

	if (OPEN && C.write.end) { clearActs(); await note('המשפט שלוקחים מהלומדה', C.write.end); clearActs(); }

	// =============== 7. End: pluses per player, saved under each name; evidence card; next lesson.
	stage = 7; setStep(7);
	const scores = players.map((p) => ({p, ...starsOf(p.answers, items)}));
	D = load();
	for (const s of scores) if (s.p.kid) record(D, s.p.kid, C.id, {stars: s.stars, pct: s.pct});
	phase.end = {scores: scores.map((s) => ({pid: s.p.pid, name: s.p.name, stars: s.stars, pct: s.pct})), card: C.end.card, next: C.end.next?.title ?? ''};
	broadcast();
	await SC.end?.(S, W, ui, result);
	sfx('win');
	forget();
	const end = OPEN ? h(`<div class="over"><div class="start">${LOGO}
		<h1>${esc(C.end.title ?? 'סיימתם. כל הכבוד!')}</h1>
		<div class="score">${plusRow(scores[0].stars).replace('plus-row"', 'plus-row" style="font-size:52px"')}<span class="sub">${items.filter((_, i) => tabPlayer.answers[i]?.ok).length} מתוך ${items.length} תשובות נכונות</span></div>
		<div class="evid"><h2>${window.AHI?.svg('note') ?? ''} מה לקחנו מכאן</h2><p>${esc(C.end.card)}</p></div>
		${C.end.home ? `<p class="ask">${esc(C.end.home)}</p>` : ''}
		<div class="nextl"><button class="btn" id="toMap">בוחרים עוד לומדה</button><button class="btn ghost" id="again">עוד פעם מההתחלה</button></div></div></div>`) : h(`<div class="over"><div class="box">
		<h1>כל הכבוד!</h1>
		<div class="scores">${scores.map((s) => `<div class="score">${plusonSvg(P(s.p.avatar)).replace('<svg ', '<svg class="av" ')}<span class="n">${esc(s.p.name)}</span>${plusRow(s.stars)}<span class="sub" style="font-size:16px">${s.pct}% נכון בניסיון הראשון</span></div>`).join('')}</div>
		<div class="evid"><h2>${window.AHI?.svg('note') ?? ''} קלף ראיה</h2><p>${esc(C.end.card)}</p></div>
		${C.end.next ? `<p class="teaser">הלומדה הבאה: <b>${esc(C.end.next.title)}</b>. ${esc(C.end.next.s ?? '')}</p>` : ''}
		<div class="gl"><button class="btn" id="toMap">חזרה למפה ←</button><button class="btn ghost" id="again">עוד פעם</button></div></div></div>`);
	document.body.append(end);
	instr('');
	bar.style.display = 'none';
	await say({s: C.end.say ?? `כל הכבוד. ${C.end.next?.s ?? ''}`});
	$('#toMap', end).onclick = () => { link.send({t: 'over', to: 'phone'}); location.href = backUrl(); };
	$('#again', end).onclick = () => location.reload();
	window.__lesson = {done: true, scores: phase.end.scores, result};
	setTimeout(() => { link.send({t: 'over', to: 'phone'}); location.href = backUrl(); }, F() ? 1e9 : 150000);
}
