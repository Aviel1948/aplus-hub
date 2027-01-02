// The lesson engine of the open math screen (docs/center/hub, spec 2026-12-31). About 18 minutes, one topic.
//   grades 4–6: story + guess, one recall question, teach, lab, example, practice, close
//   grades 7–9: story + guess, one recall question, lab, teach, example, practice, close   (try first, then explain)
//   kind: 'drill' (any grade, 10-13 minutes, mostly writing): teach, example, practice (the recall question is its first), close. No guess and no lab.
// A lesson never opens with a question (owner, 2027-01-02): the story or the explanation comes first.
// A lesson folder: content.js = data only (schema: docs/center/hub/LESSON.md), scene.js = the 3D world.
// Every step builds its own scene from zero, so any step can be opened directly and "again" always works.
// Query: ?at=practice:2 open one step · ?still no waiting, no auto answers (pictures) · ?bot=right|wrong|help plays alone.
import {makeStage} from './stage3d.js';
import {makeVoice, sfx} from './voice.js';
import {makeMusic} from './music.js';
import {math, esc, sameNum, parseNum, isLowest} from './mathtext.js';
import {FEED, begin} from './feed.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
// Brand (docs/center/hub/LESSON.md, "Branding"): the full logo opens and closes a lesson; the plus appears only where something was added (a right answer, a finished part, a finished lesson), never beside a number.
const BRAND = new URL('../brand/', import.meta.url).href, LOGO = `<img class="brand" src="${BRAND}logo-blue.svg" alt="A⁺-Hub, המרכז למתמטיקה ופיזיקה">`, PLUS = `<img class="plus" src="${BRAND}plus.svg" alt="">`;
const h = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; };
const HEB = {4: 'ד׳', 5: 'ה׳', 6: 'ו׳', 7: 'ז׳', 8: 'ח׳', 9: 'ט׳'};
const WR = {little: [1, 'קצת כתיבה'], mid: [2, 'כתיבה בינונית'], lots: [3, 'הרבה כתיבה']};
const I = {
	pen: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.2-5L16 4.2a2 2 0 0 1 2.8 0l1 1a2 2 0 0 1 0 2.8L9 18.8z" fill="currentColor"/></svg>',
	x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
	note: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V5.5L19 3.5V16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><ellipse cx="6.6" cy="18" rx="3" ry="2.4" fill="currentColor"/><ellipse cx="16.6" cy="16" rx="3" ry="2.4" fill="currentColor"/></svg>',
	snd: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L13 19V5L7.500 9.5z" fill="currentColor"/><path d="M16 9q2.500 3 0 6M18.500 6.500q4.500 5.500 0 11" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/></svg>',
	mute: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L13 19V5L7.500 9.5z" fill="currentColor"/><path d="M16.500 9.500l5 5M21.500 9.500l-5 5" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/></svg>',
	del: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5h11v14H9l-6-7z" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linejoin="round"/><path d="M12 9.500l5 5M17 9.500l-5 5" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/></svg>',
	clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.500" fill="none" stroke="currentColor" stroke-width="2.400"/><path d="M12 7.500V12l3 2" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/></svg>',
};
const SKY = {4: ['#7cc6f5', '#eef9ff'], 5: ['#8fd0ec', '#fff3f6'], 6: ['#a9b8f4', '#f6f2ff'], 7: ['#a8d8d4', '#f3faf8'], 8: ['#9cc3ee', '#f2f7fd'], 9: ['#aab4dc', '#f4f5fb']};
export const textOf = (o) => (typeof o === 'string' ? o : o?.t ?? o?.s ?? '');

export async function runHub({content: C, scene: SC, base = './'}) {
	const Q = new URLSearchParams(location.search), BOT = Q.get('bot'), STILL = Q.has('still'), ACT = Q.get('act'), FAST = !!BOT || STILL;
	const young = C.grade <= 6, html = document.documentElement;
	html.dataset.grade = C.grade; html.dataset.age = young ? 'young' : 'old';
	const HUB = (() => { try { return localStorage.getItem('ahub:hub') === '1'; } catch { return false; } })();
	const home = () => `../../../app/learn/?g=${C.grade}${HUB ? '&hub=1' : ''}`;
	const log = window.__hub = {id: C.id, step: '', results: [], errors: [], wait: '', done: false};
	// What the teacher's screen hears (app/js/feed-bridge.js sends it, only for a pupil who signed in). A test run, a picture or a single step is never sent (?report: scripts/signin-test.mjs, against a made-up server).
	const LIVE = (!FAST || Q.has('report')) && !STILL && !ACT && !Q.has('at') && !Q.has('fast'), tell0 = (type, data) => { if (LIVE) FEED.emit(type, data); };
	if (LIVE) begin(C.id, 0);
	const PLACE = (id) => { const [k, n] = id.split(':'); return {hook: 'open', warm: 'entry', lab: 's1', teach: `c${+n + 1}`, notes: 'c1·1', example: 'ex1', practice: 'practice', exit: 'end'}[k]; };
	addEventListener('error', (e) => log.errors.push(String(e.message))); addEventListener('unhandledrejection', (e) => log.errors.push(String(e.reason?.stack ?? e.reason)));

	// ---- The steps
	const STEPS = [];
	const add = (id, group, run) => STEPS.push({id, group, run});
	const DRILL = C.kind === 'drill', gi = DRILL ? {teach: 0, example: 1, practice: 2, exit: 3} : {teach: young ? 2 : 3, example: 4, practice: 5, exit: 6};
	const G = DRILL ? ['איך עושים', 'דוגמה', 'תרגול', 'סיום'] : young ? ['השאלה', 'נזכרים', 'לומדים', 'ניסוי', 'דוגמה', 'תרגול', 'סיום'] : ['השאלה', 'נזכרים', 'ניסוי', 'לומדים', 'דוגמה', 'תרגול', 'סיום'];

	document.body.insertAdjacentHTML('beforeend', `<div id="world"></div>
		<header id="hud"><button class="ib" id="exit" aria-label="יציאה">${I.x}</button><ol id="steps">${G.map((g) => `<li>${g}</li>`).join('')}</ol><button class="ib" id="snd" aria-label="קול"></button><button class="ib" id="mus" aria-label="מוזיקה">${I.note}</button></header>
		<div id="cap" aria-live="polite"></div><section id="card" hidden></section>
		<footer id="bar"><p id="instr"></p><div id="ctl"></div><div id="acts"></div></footer>`);
	const bar = $('#bar'), card = $('#card'), cap = $('#cap'), acts = $('#acts'), ctl = $('#ctl');
	const S = makeStage($('#world')); S.sheet = true;  window.__stage = S;
	S.renderer.toneMappingExposure = 1.12; S.hemi.intensity = 0.9;
	S.real(SC.sky ?? {}); // the realistic look: sun, sky, air (js/real.js). A scene may export `sky` = {el, az, cover, haze, indoor}
	Object.defineProperty(S, 'fast', {get: () => FAST}); S.sfx = (k) => { if (!FAST) sfx(k); };
	const setBar = () => { const b = bar.offsetHeight; html.style.setProperty('--barH', `${b}px`); S.setBottom(b + (cap.textContent ? 60 : 10)); };
	new ResizeObserver(setBar).observe(bar); setBar();

	const music = makeMusic(C.grade <= 6 ? C.grade : 6);
	const voice = makeVoice(base, (t) => { cap.innerHTML = t == null ? '' : `<span>${math(t)}</span>`; }, {split: true, onSpeak: (v) => music.duck(v)});
	const say = (o, {nocap = false} = {}) => { const s = typeof o === 'string' ? o : o?.s; return s && !STILL ? voice.say(s, {fast: FAST, nocap, speak: o?.v}) : Promise.resolve(); };
	const quiet = () => { voice.stop(); cap.innerHTML = ''; };
	const drawSnd = () => { $('#snd').innerHTML = voice.muted ? I.mute : I.snd; $('#snd').classList.toggle('off', voice.muted); };
	if (!young) voice.setMuted(true); drawSnd();
	$('#snd').onclick = () => { voice.setMuted(!voice.muted); drawSnd(); };
	const musicOn = (on) => { if (on && !FAST && !musicOff) music.start(); else if (music.on) music.stop(); $('#mus').classList.toggle('off', musicOff); };
	let musicOff = false, wantMusic = false;
	$('#mus').onclick = () => { musicOff = !musicOff; musicOn(wantMusic); };
	const song = (on) => { wantMusic = on; musicOn(on); };

	// ---- Bar and card helpers
	const instr = (t) => { $('#instr').innerHTML = math(t ?? ''); };
	const clear = () => { acts.innerHTML = ''; ctl.innerHTML = ''; setBar(); };
	const btn = (text, {ghost = false, off = false} = {}) => { const b = h(`<button class="btn${ghost ? ' ghost' : ''}">${math(text)}</button>`); b.disabled = off; acts.append(b); setBar(); return b; };
	const press = (text, o) => new Promise((res) => { const b = btn(text, o); b.onclick = () => { S.sfx('tok'); b.remove(); setBar(); res(b); }; if (BOT && !o?.ghost) setTimeout(() => b.click(), 5); });
	const pick = (list) => new Promise((res) => { const B = list.map(([t, v, ghost]) => { const b = btn(t, {ghost}); b.onclick = () => { S.sfx('tok'); B.forEach((x) => x.remove()); setBar(); res(v); }; return b; }); if (BOT) setTimeout(() => B[list.findIndex((x) => !x[2])].click(), 5); });
	const openCard = (inner, {wide = false, flat = false} = {}) => { html.dataset.flat = flat ? '1' : ''; card.hidden = false; card.className = wide ? 'wide' : ''; card.innerHTML = inner; S.setPanel(flat ? 0 : 0.44); card.scrollTop = 0; };
	const closeCard = () => { card.hidden = true; card.innerHTML = ''; html.dataset.flat = ''; S.setPanel(0); };
	const show = (el) => el?.scrollIntoView?.({block: 'nearest', behavior: FAST ? 'auto' : 'smooth'});

	// ---- What the scene gets. Every control has an `auto`, so the bot can finish the lab.
	const ui = {
		S, sfx: S.sfx, say, instr: (t, o) => { instr(t); if (o) { const same = (x) => String(x ?? '').replace(/[^א-ת]/g, ''), a = same(t); return say(o, {nocap: o.t === t || a === same(typeof o === 'string' ? o : o.s)}); } }, clear, quiet, get fast() { return FAST; }, get bot() { return !!BOT; }, young,
		button: press, choice: pick,
		// A button that stays; fn on every press. Returns the element.
		action(t, fn, {ghost = true} = {}) { const b = btn(t, {ghost}); b.onclick = () => { S.sfx('tok'); fn(); }; return b; },
		// A live readout: cells = [[name, value], …]; values are math text.
		read(cells) { let r = $('.read', ctl); if (!r) { r = h('<div class="read"></div>'); ctl.append(r); } r.innerHTML = cells.map(([n, v, on]) => `<span class="${on ? 'on' : ''}">${n ? `<i>${math(n)}</i>` : ''}<b>${math(v)}</b></span>`).join(''); setBar(); },
		slider({label, min, max, step = 1, value = min, fmt = (v) => `${v}`, onInput}) {
			const c = h(`<label class="sl"><span>${math(label)}</span><input type="range" min="${min}" max="${max}" step="${step}" value="${value}"><b></b></label>`); ctl.append(c); setBar();
			const r = $('input', c), f = () => { $('b', c).innerHTML = math(fmt(+r.value)); onInput?.(+r.value); }; r.oninput = f; f();
			return {el: c, get value() { return +r.value; }, set(v) { r.value = v; f(); }, lock(on = true) { r.disabled = on; }, remove() { c.remove(); setBar(); }};
		},
		// Waits until cond() is true. auto() is what the bot does instead of a person.
		async until(cond, auto) { if (BOT) await auto?.(); while (!cond()) { if (STILL) return new Promise(() => {}); await new Promise((r) => setTimeout(r, FAST ? 5 : 80)); } },
		// Drag objects: on(point, startPoint, object) gets the point on a plane through `at` facing `normal`.
		drag(objects, {normal = [0, 1, 0], at = [0, 0, 0], start, on, end}) {
			const {THREE} = S, el = S.canvas, pl = new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(...normal).normalize(), new THREE.Vector3(...at)); let cur = null, p0 = null;
			const pt = (e) => S.ray(e).intersectPlane(pl, new THREE.Vector3());
			const list = () => (typeof objects === 'function' ? objects() : objects);
			const dn = (e) => { const hit = S.pick(e, list()); if (!hit) return; let o = hit.object; while (o && !list().includes(o)) o = o.parent; cur = o; p0 = pt(e); try { el.setPointerCapture(e.pointerId); } catch {} start?.(cur, p0); };
			const mv = (e) => { if (!cur) return; const p = pt(e); if (p) on?.(p, p0, cur); };
			const up = () => { if (!cur) return; const o = cur; cur = null; end?.(o); };
			el.addEventListener('pointerdown', dn); el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
			const stop = () => { el.removeEventListener('pointerdown', dn); el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); cleanups.delete(stop); };
			cleanups.add(stop); return stop;
		},
		// Short taps on objects: fn(object).
		tap(objects, fn) {
			const el = S.canvas; let d = null; const list = () => (typeof objects === 'function' ? objects() : objects);
			const dn = (e) => { d = [e.clientX, e.clientY]; }; const up = (e) => { if (!d || Math.hypot(e.clientX - d[0], e.clientY - d[1]) > 14) return; const hit = S.pick(e, list()); if (!hit) return; let o = hit.object; while (o && !list().includes(o)) o = o.parent; fn(o, hit); };
			el.addEventListener('pointerdown', dn); el.addEventListener('pointerup', up);
			const stop = () => { el.removeEventListener('pointerdown', dn); el.removeEventListener('pointerup', up); cleanups.delete(stop); }; cleanups.add(stop); return stop;
		},
		guess: () => M.guess,
	};
	const cleanups = new Set();
	const fresh = () => { [...cleanups].forEach((f) => f()); S.orbit(false); quiet(); clear(); closeCard(); };

	// ---- Notebook: one line at a time, read aloud, waits for "כתבתי".
	const nl = (l, now) => `<div class="nl ${l.head ? 'head' : ''} ${l.big ? 'big' : ''} ${now ? 'now' : ''}">${l.t ? `<p>${math(l.t)}</p>` : ''}${l.fig ? `<div class="nfig">${l.fig}</div>` : ''}${l.table ? `<table><tr>${l.table.head.map((x) => `<th>${math(x)}</th>`).join('')}</tr>${l.table.rows.map((r) => `<tr>${r.map((x) => `<td>${math(x)}</td>`).join('')}</tr>`).join('')}</table>` : ''}</div>`;
	const copySec = (l) => Math.min(24, Math.max(3, Math.round((l.t?.length ?? 0) * (young ? 0.3 : 0.2) + (l.fig ? 8 : 0) + (l.table ? 4 + l.table.rows.length * 3 : 0))));
	async function notebook(title, lines, page = []) {
		for (let i = 0; i < lines.length; i++) {
			openCard(`<div class="paper"><h3>${I.pen}${math(title)}</h3>${[...page, ...lines.slice(0, i)].map((l) => nl(l)).join('')}${nl(lines[i], true)}</div>`); card.classList.add('note'); show($('.now', card));
			instr(lines[i].fig && !lines[i].t ? 'מעתיקים את השרטוט למחברת.' : lines[i].table ? 'מעתיקים את הטבלה למחברת.' : 'מעתיקים למחברת את השורה המסומנת.');
			say(lines[i].s ? lines[i] : textOf(lines[i]), {nocap: true}); clear();
			await wrote(copySec(lines[i])); tell0('copy', {id: `${log.step}-${title === 'פתרון לדוגמה' ? 'e' : 'n'}${i}`.slice(0, 60)}); quiet();
		}
	}
	// "כתבתי" opens after a short copying time; the hub's idle clock allows 8 minutes here.
	const wrote = (sec, text = 'כתבתי') => new Promise((res) => { log.wait = 'write'; const b = btn(text, {off: !FAST}); b.classList.add('wait'); b.style.setProperty('--w', `${sec}s`); setTimeout(() => { b.disabled = false; b.classList.remove('wait'); }, FAST ? 0 : sec * 1000); b.onclick = () => { S.sfx('tok'); b.remove(); log.wait = ''; res(); }; if (BOT) setTimeout(() => b.click(), 10); });

	// ---- Questions. kind: choice | num. Returns {first, ok, helped}.
	// num: fields [{label, unit, a, form: 'int'|'dec'|'frac', neg, tol, lowest, traps: {'48': 'why'}}]; unordered: any order.
	async function ask(it, {tag = '', key = ''} = {}) {
		clear(); log.step = key; quiet(); openCard('', {flat: !!it.flat});
		const view = it.flat ? null : await SC.view?.(S, W, ui, it, key);
		const ord = it.kind === 'choice' ? shuffle(it.options.map((_, i) => i), `${C.id}${key}`, it.keep) : null;
		const fld = (f, i) => `<div class="fld" data-f="${i}">${f.label ? `<span>${/[א-ת]/.test(f.label) ? math(f.label) : `<bdi dir="ltr">${math(f.label)}</bdi>`}</span>` : ''}<button class="box${f.form === 'frac' ? ' fbox' : ''}" data-b="${i}">${f.form === 'frac' ? `${f.mixed ? '<i data-p="w"></i>' : ''}<span class="fr"><b data-p="n"></b><b data-p="d"></b></span>` : '<i data-p="v"></i>'}</button>${f.unit ? `<em>${math(f.unit)}</em>` : ''}</div>`;
		card.innerHTML = `${tag ? `<div class="tag">${math(tag)}</div>` : ''}<h2>${math(textOf(it.q))}</h2>${it.fig && !view ? `<div class="fig">${it.fig}</div>` : ''}
			${it.paper ? `<div class="onpaper">${I.pen}<span>${math(typeof it.paper === 'string' ? it.paper : 'פותרים במחברת, ואז מקלידים כאן.')}</span></div>` : ''}
			${ord ? `<div class="opts ${it.options.some((o) => String(o).length > 14) ? 'one' : ''}">${ord.map((k) => `<button class="opt" data-k="${k}">${math(it.options[k])}</button>`).join('')}</div>` : `<div class="flds">${it.fields.map(fld).join('')}</div>`}<div class="fbk" id="fb"></div>`;
		say(it.q.s ? it.q : textOf(it.q), {nocap: true});
		let tries = 0, helped = false; const fb = $('#fb', card);
		const heard = (right, v) => tell0('practice', {id: key.slice(0, 60), ...(it.skill ? {skill: it.skill.slice(0, 40)} : {}), right, first: right && tries === 1 && !helped, ...(tries > 1 || (right && helped) ? {second: true} : {}), ...(v == null ? {} : {option: [].concat(v).join(' ; ').slice(0, 60)})});
		const tell = (cls, inner, o) => { fb.className = `fbk ${cls}`; fb.innerHTML = inner; show(fb); return say(o, {nocap: true}); };
		const steps = () => (it.sol ? `<ol class="sol">${it.sol.map((l) => `<li>${math(textOf(l))}</li>`).join('')}</ol>` : '');
		// After the answer: compare with the notebook and tick what is there.
		const compare = async () => {
			if (!it.paper || !it.checks) { await press('ממשיכים'); return; }
			fb.insertAdjacentHTML('beforeend', `<div class="chk"><p>משווים למחברת. מה יש אצלכם?</p>${it.checks.map((c) => `<button aria-pressed="false">${math(c)}</button>`).join('')}</div>`); show(fb.lastElementChild);
			const K = $$('.chk button', fb), b = btn('יש לי הכול', {off: true}), upd = () => { b.disabled = !K.every((x) => x.getAttribute('aria-pressed') === 'true'); };
			K.forEach((x) => { x.onclick = () => { x.setAttribute('aria-pressed', x.getAttribute('aria-pressed') !== 'true'); S.sfx('tok'); upd(); }; }); instr('מסמנים מה יש במחברת. אם חסר משהו, משלימים עכשיו.');
			if (BOT) K.forEach((x) => x.click()); await new Promise((r) => { b.onclick = () => { S.sfx('tok'); b.remove(); r(); }; if (BOT) b.click(); });
		};
		const res = await new Promise((done) => {
			const help = it.hint ? btn('לא יודעים עדיין', {ghost: true}) : null;
			if (help) help.onclick = () => { S.sfx('tok'); helped = true; tell0('help', {exercise: key.slice(0, 60), kind: 'hint'}); help.remove(); setBar(); tell('hint', `<p>${math(textOf(it.hint))}</p>`, it.hint); SC.hint?.(S, W, ui, it, key); };
			const good = async () => { heard(true); help?.remove(); S.sfx('good'); const first = tries === 1 && !helped; tell('ok', `<p>${PLUS}<b>${first ? 'נכון.' : 'נכון, הצלחתם.'}</b> ${math(textOf(it.why))}</p>${steps()}`, it.why); SC.after?.(S, W, ui, it, true, key); instr('נכון.'); await compare(); done({first, ok: true, helped}); };
			const miss = async (note, value) => {
				heard(false, value);
				S.sfx('bad'); SC.wrong?.(S, W, ui, it, value, key);
				if (tries === 1) { tell('no', `<p>${math(textOf(note))}</p>`, note); instr('קוראים את הרמז ומנסים שוב.'); return true; }
				help?.remove(); tell('no', `<p><b>הפתרון:</b> ${math(textOf(it.why))}</p>${steps()}`, it.why); SC.after?.(S, W, ui, it, false, key); instr('עוברים על הפתרון, שלב אחרי שלב.'); await compare(); done({first: false, ok: false, helped}); return false;
			};
			if (ord) {
				instr('בוחרים תשובה.');
				const B = $$('.opt', card);
				B.forEach((b) => { b.onclick = async () => { const k = +b.dataset.k; tries++; B.forEach((x) => { x.disabled = true; }); if (k === it.answer) { b.classList.add('ok'); good(); } else { b.classList.add('no'); if (tries > 1) B.find((x) => +x.dataset.k === it.answer).classList.add('ok'); if (await miss(it.fb?.[k] ?? it.hint ?? it.why, k)) B.forEach((x) => { x.disabled = x.classList.contains('no'); }); } }; });
				if (ACT) setTimeout(() => { const good = B.find((x) => +x.dataset.k === it.answer), bads = B.filter((x) => x !== good); if (ACT === 'help') help?.click(); if (ACT === 'right') good.click(); if (ACT === 'wrong' || ACT === 'miss2') bads[0].click(); if (ACT === 'miss2') setTimeout(() => (bads[1] ?? good).click(), 60); }, 30);
				if (BOT) { const go = (k) => B.find((x) => +x.dataset.k === k).click(), bad = it.options.findIndex((_, k) => k !== it.answer); if (BOT === 'help') help?.click(); if (BOT === 'wrong') { go(bad); setTimeout(() => { const other = it.options.findIndex((_, k) => k !== it.answer && k !== bad); go(other < 0 ? it.answer : other); }, 30); } else go(it.answer); }
			} else {
				instr(it.fields.length > 1 ? 'נוגעים בכל משבצת ומקלידים.' : 'מקלידים את התשובה ולוחצים ״בודקים״.');
				const V = it.fields.map(() => ({v: '', w: '', n: '', d: ''})), lock = new Set(); let at = 0, part = it.fields[0].form === 'frac' ? (it.fields[0].mixed ? 'w' : 'n') : 'v';
				const str = (i) => (it.fields[i].form === 'frac' ? (V[i].n || V[i].d ? `${V[i].w ? `${V[i].w} ` : ''}${V[i].n}/${V[i].d}` : V[i].w) : V[i].v);
				const paint = () => { it.fields.forEach((f, i) => { const box = $(`[data-b="${i}"]`, card); box.classList.toggle('on', i === at && !lock.has(i)); $$('[data-p]', box).forEach((p) => { const x = V[i][p.dataset.p]; p.textContent = x.replace('-', '−'); p.classList.toggle('cur', i === at && p.dataset.p === part && !lock.has(i)); }); }); chk.disabled = it.fields.some((_, i) => !parseNum(str(i))); };
				let seen = false; const go = (i, p) => { if (lock.has(i)) return; at = i; part = p ?? (it.fields[i].form === 'frac' ? (it.fields[i].mixed ? 'w' : 'n') : 'v'); pad(); paint(); if (seen) show($(`[data-b="${i}"]`, card)); seen = true; };
				$$('.box', card).forEach((b) => { b.onclick = (e) => go(+b.dataset.b, e.target.dataset?.p); });
				const keys = h('<div class="pad" dir="ltr"></div>'); $('.flds', card).after(keys);
				const pad = () => { const f = it.fields[at], x = []; if (f.form === 'dec') x.push('.'); if (f.neg) x.push('−'); keys.innerHTML = [...'1234567890', ...x].map((k) => `<button data-c="${k}">${k}</button>`).join('') + `<button data-c="del" aria-label="מחיקה">${I.del}</button>`; };
				const type = (c) => { const o = V[at]; if (lock.has(at)) return; if (c === 'del') o[part] = o[part].slice(0, -1); else if (c === '−') o[part] = o[part].startsWith('-') ? o[part].slice(1) : `-${o[part]}`; else if (c === '.' && o[part].includes('.')) return; else if (o[part].length < 8) o[part] += c; fb.className = 'fbk' + (fb.classList.contains('ok') ? '' : ` ${fb.className.replace('fbk', '').trim()}`); paint(); };
				keys.onclick = (e) => { const b = e.target.closest('[data-c]'); if (b) { S.sfx('tok'); type(b.dataset.c); } };
				const next = () => { const f = it.fields[at]; if (f.form === 'frac' && part !== 'd') return go(at, part === 'w' ? 'n' : 'd'); for (let k = 1; k <= it.fields.length; k++) { const j = (at + k) % it.fields.length; if (!lock.has(j) && !parseNum(str(j))) return go(j); } if (!chk.disabled) chk.click(); };
				const onKey = (e) => { if (/^[0-9]$/.test(e.key)) type(e.key); else if (e.key === '.' && it.fields[at].form === 'dec') type('.'); else if (e.key === '-' && it.fields[at].neg) type('−'); else if (e.key === 'Backspace') type('del'); else if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); next(); } };
				const chk = btn('בודקים', {off: true}); addEventListener('keydown', onKey); const fin = () => { removeEventListener('keydown', onKey); cleanups.delete(fin); keys.remove(); chk.remove(); setBar(); }; cleanups.add(fin);
				chk.onclick = async () => {
					tries++; const T = it.fields.map((_, i) => str(i)); let ok = it.fields.map((f, i) => sameNum(T[i], f));
					if (it.unordered) { const left = it.fields.map((f) => f); ok = T.map((t) => { const j = left.findIndex((f) => sameNum(t, f)); if (j < 0) return false; left.splice(j, 1); return true; }); }
					const low = it.fields.findIndex((f, i) => ok[i] && f.lowest && !isLowest(T[i]));
					if (ok.every(Boolean) && low >= 0) { tries--; tell('hint', '<p>השבר שווה לתשובה, ועוד אפשר לצמצם אותו. מצמצמים וכותבים שוב.</p>', 'השבר שווה לתשובה, ועוד אפשר לצמצם אותו.'); return; }
					ok.forEach((o, i) => { const b = $(`[data-b="${i}"]`, card); b.classList.toggle('good', o); b.classList.toggle('bad', !o); if (o && !it.unordered) lock.add(i); });
					if (ok.every(Boolean)) { fin(); good(); return; }
					const i = ok.indexOf(false), f = it.fields[i], key2 = Object.keys(f.traps ?? {}).find((k) => sameNum(T[i], {a: k, tol: f.tol}));
					if (tries > 1) { fin(); it.fields.forEach((g, j) => { if (!ok[j] || it.unordered) { put(j, g.a); lock.add(j); const b = $(`[data-b="${j}"]`, card); b.classList.remove('bad'); b.classList.add('good'); } }); paint(); }
					const again = await miss(key2 ? f.traps[key2] : it.hint ?? it.why, T);
					if (again) { V[i] = {v: '', w: '', n: '', d: ''}; if (it.unordered) ok.forEach((o, j) => { if (!o) V[j] = {v: '', w: '', n: '', d: ''}; }); setTimeout(() => $$('.box.bad', card).forEach((b) => b.classList.remove('bad')), FAST ? 0 : 900); go(i); }
				};
				const put = (i, a) => { const s = String(a), f = it.fields[i]; if (f.form === 'frac') { const m = s.match(/^(?:(-?\d+)\s+)?(-?\d+)\/(\d+)$/); V[i] = m ? {v: '', w: m[1] ?? '', n: m[2], d: m[3]} : {v: '', w: f.mixed ? s : '', n: f.mixed ? '' : s, d: f.mixed ? '' : '1'}; } else V[i].v = s; };
				pad(); paint();
				if (ACT) setTimeout(() => { const fill = (f) => { it.fields.forEach((g, i) => { if (!lock.has(i)) put(i, f(g)); }); paint(); chk.click(); }, trap = (g) => Object.keys(g.traps ?? {})[0] ?? '9999'; if (ACT === 'help') help?.click(); if (ACT === 'right') fill((g) => g.a); if (ACT === 'wrong' || ACT === 'miss2') fill(trap); if (ACT === 'miss2') setTimeout(() => fill((g) => (g.form === 'frac' ? '97/98' : '9998')), 60); }, 30);
				if (BOT) { const fill = (f) => { it.fields.forEach((g, i) => { if (!lock.has(i)) put(i, f(g, i)); }); paint(); chk.click(); }; if (BOT === 'help') help?.click(); if (BOT === 'wrong') { fill((g) => Object.keys(g.traps ?? {})[0] ?? '9999'); setTimeout(() => fill((g) => (g.form === 'frac' ? '97/98' : '9998')), 30); } else fill((g) => g.a); }
			}
		});
		log.results.push({key, ...res, skill: it.skill ?? ''}); return res;
	}
	// Same order for the same question, so a picture and a text check see the same thing.
	function shuffle(a, seed, keep) { if (keep) return a; let n = 7; for (const c of seed) n = (n * 31 + c.charCodeAt(0)) >>> 0; const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { n = (n * 1103515245 + 12345) >>> 0; const j = n % (i + 1); [r[i], r[j]] = [r[j], r[i]]; } return r; }

	// ---- Memory on this device: where I stopped (not on the shared hub screen: the next pupil starts clean).
	const WHO = (() => { try { const k = JSON.parse(localStorage.getItem('ahub:student'))?.key; return k ? `:${k.slice(0, 8)}` : ''; } catch { return ''; } })(); // brothers on one tablet: each has a place of their own
	const KEY = `ahub:hub2:${C.id}${WHO}`, MEM = !HUB && !FAST && !Q.has('at');
	let M = {step: 0, guess: null, miss: []};
	const saved = (() => { if (!MEM) return null; try { const v = JSON.parse(localStorage.getItem(KEY)); return v && Date.now() - v.at < 21 * 864e5 && v.step > 0 && v.n === 2 ? v : null; } catch { return null; } })();
	const keep = () => { if (MEM) try { localStorage.setItem(KEY, JSON.stringify({...M, at: Date.now(), n: 2})); } catch {} };
	const forget = () => { try { localStorage.removeItem(KEY); } catch {} };
	const mark = (it, r) => { if (!r.first && it.skill && !M.miss.includes(it.skill)) M.miss.push(it.skill); };

	// ---- Build the list of steps
	const rec = C.recall ?? 0, PN = C.practice.length + (DRILL ? 1 : 0), recall = (group, tag) => add(`warm:${rec}`, group, async () => { const it = C.warm[rec]; mark(it, await ask(it, {tag, key: `warm:${rec}`})); });
	if (!DRILL) add('hook', 0, async () => {
		song(true); instr(C.hook.instr ?? 'מסתכלים ומקשיבים.'); await Promise.all([SC.hook(S, W, ui), say(C.hook)]); quiet();
		const g = C.hook.guess; openCard(`<div class="tag">ניחוש. אין כאן טעות</div><h2>${math(textOf(g.q))}</h2><div class="opts ${g.options.some((o) => String(o).length > 14) ? 'one' : ''}">${g.options.map((o, k) => `<button class="opt" data-k="${k}">${math(o)}</button>`).join('')}</div><div class="onpaper">${I.pen}<span>רושמים את הניחוש במחברת.</span></div>`);
		instr('בוחרים ניחוש.'); say(g.q.s ? g.q : textOf(g.q), {nocap: true});
		await new Promise((r) => { const B = $$('.opt', card); B.forEach((b) => { b.onclick = () => { B.forEach((x) => x.classList.toggle('sel', x === b)); S.sfx('tok'); M.guess = +b.dataset.k; if (!acts.children.length) { const c = btn('זה הניחוש שלי'); c.onclick = () => { S.sfx('lock'); c.remove(); r(); }; if (BOT) c.click(); } }; }); if (BOT) B[0].click(); });
	});
	if (!DRILL) recall(1, 'נזכרים: שאלה אחת');
	const teach = () => C.teach.forEach((t, i) => add(`teach:${i}`, gi.teach, async () => {
		for (;;) { song(false); instr(t.title); await Promise.all([SC.teach[i](S, W, ui), say(t)]); const v = await pick([['שוב', 'again', true], ['הבנתי, ממשיכים', 'next']]); quiet(); if (v === 'next') break; fresh(); }
	}));
	const notes = () => add('notes', gi.teach, async () => { await SC.notes?.(S, W, ui); await notebook(C.notesTitle ?? 'המחברת שלי', C.notes); });
	const lab = () => add('lab', young ? 3 : 2, async () => {
		song(young); await SC.lab(S, W, ui); quiet(); clear(); const g = C.hook.guess, f = C.lab.found, right = g.answer;
		if (f) { openCard(`<div class="tag">מה גילינו</div><h2>${math(textOf(f))}</h2>${M.guess != null && right != null ? `<div class="gs ${M.guess === right ? 'ok' : ''}"><span>${M.guess === right ? 'הניחוש שלכם נכון' : 'הניחוש שלכם'}</span><b>${math(g.options[M.guess])}</b></div>${M.guess === right ? '' : `<div class="gs ok"><span>התשובה</span><b>${math(g.options[right])}</b></div>`}` : ''}${f.more ? `<p class="more">${math(f.more)}</p>` : ''}`); instr('קוראים מה גילינו.'); await say(f, {nocap: true}); await press('ממשיכים'); }
	});
	if (DRILL) { teach(); notes(); } else if (young) { teach(); notes(); lab(); } else { lab(); teach(); notes(); }
	add('example', gi.example, async () => {
		song(false); const E = C.example; await SC.example?.(S, W, ui);
		const head = [{t: E.title, head: true}]; await notebook('פתרון לדוגמה', [...head, ...E.lines]);
		mark(E.gap, await ask(E.gap, {tag: 'השורה האחרונה שלכם', key: 'example'}));
	});
	let streak = 0; if (DRILL) recall(gi.practice, `תרגול 1 מתוך ${PN}`);
	C.practice.forEach((it, i) => add(`practice:${i}`, gi.practice, async () => {
		if (it.skip && streak >= 2 && !Q.has('at') && !FAST) return;
		const tag = `תרגול ${i + 1 + PN - C.practice.length} מתוך ${PN}`, r = await ask(it, {tag, key: `practice:${i}`}); mark(it, r); streak = r.first ? streak + 1 : 0;
		if (!r.ok && it.twin) { const r2 = await ask(it.twin, {tag: 'תרגיל דומה, עכשיו לבד', key: `twin:${i}`}); if (r2.first) M.miss = M.miss.filter((s) => s !== it.skill); }
	}));
	add('exit', gi.exit, async () => {
		mark(C.exit, await ask(C.exit, {tag: 'שאלה אחת מהזיכרון', key: 'exit'})); fresh(); await SC.end?.(S, W, ui);
			if (DRILL) { openCard(`<div class="paper"><h3>${I.pen}המשפט של הלומדה</h3><div class="nl big now"><p>${math(textOf(C.sentence))}</p></div></div>`); card.classList.add('note'); instr('מעתיקים למחברת את המשפט.'); say(C.sentence, {nocap: true}); await wrote(copySec({t: textOf(C.sentence)})); quiet(); return; }
		openCard(`<div class="paper"><h3>${I.pen}המשפט שלי</h3><div class="nl now"><p>${math(textOf(C.own))}</p></div></div>`); card.classList.add('note'); instr('כותבים במחברת משפט אחד, במילים שלכם.'); say(C.own, {nocap: true}); await wrote(20); quiet();
		openCard(`<div class="paper"><h3>${I.pen}המשפט שלי</h3><div class="nl"><p>${math(textOf(C.own))}</p></div><div class="nl big now"><p>${math(textOf(C.sentence))}</p></div></div>`); card.classList.add('note'); instr('משווים למשפט שלנו ומוסיפים מה שחסר.'); say(C.sentence, {nocap: true}); await press('ממשיכים'); quiet();
	});
	async function finish() {
		song(false); forget(); fresh(); log.step = 'end'; tell0('finish'); try { localStorage.setItem('ahub:hubdone', JSON.stringify([...(JSON.parse(localStorage.getItem('ahub:hubdone')) ?? []), {id: C.id, at: Date.now(), k: WHO.slice(1)}].slice(-500))); } catch {}
		const o = h(`<div class="over end"><div class="sheet"><header>${LOGO}<h1>${PLUS}<span>${esc(C.endTitle ?? 'סיימתם את הלומדה')}</span></h1></header><p class="sen">${math(textOf(C.sentence))}</p>
			<div class="two"><div><h2>פותרים בשולחן</h2><ol class="tbl">${C.table.map((x) => `<li>${math(x.q)}<span class="an" hidden>${math(x.a)}</span></li>`).join('')}</ol></div>
			<div class="tch"><h2>קחו את המחברת למורה</h2><p><b>הנושא:</b> ${math(C.topic)}${C.part ? ` (${math(C.part)})` : ''}</p><p><b>${M.miss.length ? 'כדאי לחזור על:' : 'מה הלך טוב:'}</b> ${math(M.miss.length ? M.miss.join(', ') : 'כל השאלות, כבר בפעם הראשונה')}</p><p><b>שאלה לשאול:</b> ${math(C.teacherAsk)}</p><button class="lnk" id="ans">למורה: התשובות</button></div></div>
			<div class="row">${C.challenge ? '<button class="btn ghost" id="chal">שאלת אתגר</button>' : ''}<button class="btn" id="home">עוד לומדה</button><button class="btn ghost" id="again">מההתחלה</button></div></div></div>`);
		document.body.append(o); S.sfx('win'); $('#ans', o).onclick = () => $$('.an', o).forEach((e) => { e.hidden = !e.hidden; }); $('#home', o).onclick = () => { location.href = home(); }; $('#again', o).onclick = () => location.replace(location.pathname);
		const ch = $('#chal', o); if (ch) ch.onclick = async () => { o.hidden = true; await ask(C.challenge, {tag: 'אתגר', key: 'challenge'}); fresh(); ch.remove(); o.hidden = false; if (BOT) log.done = true; };
		if (BOT && ch) ch.click(); else log.done = true;
	}

	const W = await SC.setup(S, C); W.C = C; window.__S = S; window.__W = W; log.probe = () => SC.probe?.(S, W) ?? []; log.steps = STEPS.map((s) => s.id);

	// ---- The shared screen: ask after 3 quiet minutes (8 while writing), then go home. The next pupil starts clean.
	if (HUB && !FAST) { let last = Date.now(), box = null; ['pointerdown', 'keydown', 'input'].forEach((e) => addEventListener(e, () => { last = Date.now(); box?.remove(); box = null; }, true)); setInterval(() => { const q = Date.now() - last - (log.wait === 'write' || $('.onpaper', card) ? 300e3 : 0) - (wantMusic && !young ? 0 : 0); if (q > 210e3) location.href = `${home()}&bye=1`; else if (q > 180e3 && !box) { box = h('<div class="over soft"><div class="sheet"><h1>עוד כותבים?</h1><p class="sen">נוגעים במסך כדי להמשיך.</p></div></div>'); document.body.append(box); } }, 1000); }
	$('#exit').onclick = () => { location.href = home(); };

	// ---- Opening
	let i = 0;
	if (Q.has('at')) { i = STEPS.findIndex((s) => s.id === Q.get('at')); if (Q.get('at') === 'end') i = STEPS.length; if (Q.get('at') === 'challenge') { await ask(C.challenge, {tag: 'אתגר', key: 'challenge'}); return; } if (Q.get('at').startsWith('twin:')) { await ask(C.practice[+Q.get('at').slice(5)].twin, {tag: 'תרגיל דומה, עכשיו לבד', key: Q.get('at')}); return; } M.guess = 0; }
	else {
		const [n, wn] = WR[C.writing]; bar.hidden = true; S.setPanel(0.54, 'right'); SC.cover?.(S, W, ui);
		const o = h(`<div class="over open"><div class="sheet">${LOGO}<p class="gr">כיתה ${HEB[C.grade]}</p><p class="tpc"><b>${math(C.topic)}</b>${C.part ? `<span>${math(C.part)}</span>` : ''}</p><h1>${math(C.title)}</h1><p class="ask">${math(C.ask)}</p><ul class="facts"><li>${I.clock}כ־${C.minutes} דקות</li><li>${I.pen.repeat(n)}${wn}</li><li>${math(C.tools)}</li></ul><div class="row"><button class="btn big" id="go">מתחילים</button>${saved ? '<button class="btn ghost big" id="on">ממשיכים מאיפה שעצרתי</button>' : ''}</div></div></div>`);
		document.body.append(o); log.step = 'open'; if (STILL) return;
		await new Promise((r) => { $('#go', o).onclick = () => { forget(); r(); }; if (saved) $('#on', o).onclick = () => { M = {step: saved.step, guess: saved.guess, miss: saved.miss ?? []}; i = Math.min(saved.step, STEPS.length - 1); r(); }; if (BOT) r(); });
		voice.unlock(); o.remove(); bar.hidden = false; S.setPanel(0);
	}
	if (!i) tell0('start');
	for (; i < STEPS.length; i++) {
		const s = STEPS[i]; M.step = i; keep(); log.step = s.id; if (LIVE) window.AHUB_PLACE = PLACE(s.id); fresh(); $$('#steps li').forEach((e, k) => { e.className = k < s.group ? 'done' : k === s.group ? 'now' : ''; });
		if (!s.id.startsWith('lab') && s.id !== 'hook') song(false);
		await s.run(); if (Q.has('at') && !Q.has('on')) { log.done = true; return; }
	}
	await finish();
}
