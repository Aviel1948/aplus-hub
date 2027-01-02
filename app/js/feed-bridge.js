// The bridge from a lesson to the database: one file for all lessons, so every fix applies to all.
// Every lesson page on the site loads it:
//   <script type="module" src="../../app/js/feed-bridge.js"></script>
// A lesson exposes its event feed as window.AHUB_FEED = FEED (FEED.emit(type, payload)). This file:
//   1. sends the lesson's events to the server (api.emit_events), in batches, inside one run of the
//      lesson (api.start_attempt). Only the closed list of events below is sent, each with only its
//      own fields: the server computes pluses, stars, first try, guesses and minutes itself, and
//      refuses anything else. No heartbeat: time comes from the gaps between real events;
//   2. shows the teacher's live interventions inside the lesson (message, hint, video, "come to me",
//      "eyes on me" pause);
//   3. uploads notebook photos (any image the student picks in the lesson) to the private bucket;
//   4. asks the product-market-fit question once per lesson, at its end.
// An open lesson with nobody on the device asks for a name and a grade first (app/learn/?next=). Another lesson
// opened with no student signed in on this device goes to the sign-in screen first (pick your
// name from the class list), and comes back here: so every lesson run is saved to a student.
// With no server (config.js empty) or ?preview (a teacher looking), it does nothing and the lesson
// works exactly as before.
import {SUPABASE_URL} from './config.js';
import {PMF} from './model.js';
import {supa, rpc, ensureStudent, ensureSignedIn} from './sb.js';
import * as Quiz from './class-quiz.js';

// ?preview: a teacher looking at the lesson. Nothing is sent, even if a student once signed in on this device.
// Open access (code 1111 on the sign-in screen, for 12 hours): the same, for a class that cannot sign in.
const OPEN = (() => { try { const t = Number(localStorage.getItem('ahub:open')); return t > 0 && Date.now() - t < 12 * 3600e3; } catch { return false; } })();
const PREVIEW = OPEN || new URLSearchParams(location.search).has('preview');
const has = (k) => { try { return !!(localStorage.getItem(k) ?? sessionStorage.getItem(k)); } catch { return false; } };
const TEACHER = has('ahub:teacher-session'), RUN = /[?&](bot|still|at|act|fast)\b/.test(location.search) && !/[?&]report\b/.test(location.search); // a teacher looking, or a test run
const me = PREVIEW ? null : (() => { try { return JSON.parse(localStorage.getItem('ahub:student')); } catch { return null; } })();
// The math lessons (kids/l/) are open to everyone, and every lesson is open to a pupil who came in with a name and a grade (app/js/open.js).
const FREE = /\/kids\/l\//.test(location.pathname) || !!me?.key;
// To the sign-in screen, and back to this lesson after it.
function toJoin(code) {
	const u = new URL('../join/', import.meta.url);
	if (code) u.searchParams.set('c', code);
	u.searchParams.set('next', location.pathname + location.search);
	location.replace(u.href);
}

// The events the database accepts, and the fields of each (security.validate_event). A new event
// type is a database change first (see docs: "adding a lesson"), never a lesson-only change.
export const FIELDS = {
	start: ['level'], entry: ['score', 'right', 'level'], answer: ['exercise', 'step', 'option', 'try'],
	concept: ['exercise', 'step', 'option', 'try', 'first', 'right', 'second', 'ms', 'rapid', 'mis', 'skill', 'id', 'level', 'track'],
	practice: ['exercise', 'step', 'option', 'try', 'first', 'right', 'second', 'ms', 'rapid', 'mis', 'skill', 'id', 'level', 'track'],
	guided: ['item', 'clean'], copy: ['id', 'sec'], pace: ['pace', 'by'], help: ['exercise', 'step', 'kind'],
	section: ['section', 'first', 'level'], level: ['from', 'to'], card: ['pluson', 'name', 'rarity', 'bonus'], bonus: ['good'],
	submit: ['photos'], final: ['sec', 'self', 'photos', 'version'], badge: ['mis'], achievement: ['code', 'sections'], finish: [], survey: ['q', 'a'],
};
const plain = (v) => (typeof v === 'string' ? v.length <= 64 : typeof v === 'number' ? Number.isFinite(v) : typeof v === 'boolean');
export function clean(type, payload) {
	const keep = FIELDS[type];
	if (!keep) return null;
	const out = {};
	for (const k of keep) if (payload[k] !== undefined && plain(payload[k])) out[k] = payload[k];
	if (type === 'pace' && !['slow', 'normal', 'fast'].includes(out.pace)) return null;
	return out;
}

// A lesson sets window.AHUB_FEED while it loads; wait for it (module order is not guaranteed).
const feed = () => new Promise((res) => {
	let n = 0;
	const t = setInterval(() => { if (window.AHUB_FEED || ++n > 150) { clearInterval(t); res(window.AHUB_FEED ?? null); } }, 100);
});
const lessonFromPath = () => /\/l\/([a-z0-9-]+)\//.exec(location.pathname)?.[1] ?? null;

if (SUPABASE_URL && !PREVIEW) start().catch(() => {});

function notYet() { toast('העבודה בלומדה הזו עוד לא נשמרת אצל המורה'); }
async function start() {
	const lesson = lessonFromPath();
	if (!lesson) return;
	if (!me) { // nobody on this device yet: a name first, then back to this lesson
		if (!FREE) return toJoin(null);
		if (TEACHER || RUN) return;
		const u = new URL('../learn/', import.meta.url); u.searchParams.set('next', location.pathname); return location.replace(u.href);
	}
	// From here on everything the pupil does is kept on the device first, and sent when the server answers.
	// What is waiting belongs to one pupil: on a shared tablet it must never go out under the next pupil's name.
	const PEND = `ahub:feed-pending:${lesson}:${me.key ?? me.id}`;
	const queue = (() => { try { return JSON.parse(localStorage.getItem(PEND)) ?? []; } catch { return []; } })();
	let last = Date.now(), busy = false, soonT = 0, c = null, who = null, attempt = null;
	const save = () => { try { queue.length ? localStorage.setItem(PEND, JSON.stringify(queue.slice(-1500))) : localStorage.removeItem(PEND); } catch {} };
	const connect = async () => { // → 'ok' | 'later' | 'out' (sign in again) | 'closed' (not open to the class)
		attempt = null;
		try { c = await supa(); await ensureSignedIn(); } catch { return 'later'; }
		who = await ensureStudent(me);
		if (!who) return ensureStudent.why === 'server' ? 'later' : 'out';
		try { attempt = await rpc('start_attempt', {p_lesson_id: lesson}); } catch (e) { if (/^(42501|22023)$/.test(e.code ?? '')) return 'closed'; }
		return attempt ? 'ok' : 'later';
	};
	const flush = async () => {
		if (busy || !queue.length || !attempt) return;
		busy = true;
		try {
			while (queue.length) {
				const batch = queue.slice(0, 50);
				try {
					await rpc('emit_events', {p_attempt_id: attempt, p_events: batch});
				} catch (e) {
					if (/^(22|23|54)/.test(e.code ?? '')) { queue.splice(0, batch.length); continue; } // the server will never take these
					if (e.code !== '42501') break; // offline or busy: try again later
					// The class session changed (every few hours): sign in to the new one and go on.
					const r = await connect();
					if (r === 'ok') { listen(who); continue; }
					if (r === 'later') up(); else if (!me.key) queue.length = 0;
					break;
				}
				queue.splice(0, batch.length); // accepted, duplicates and refused alike: the server decided
				save();
			}
		} finally { busy = false; save(); }
	};

	let FEED = null;
	const take = (e) => {
		const {type, t, lesson: _l, who: _w, num: _n, ...payload} = e;
		if (['concept', 'practice', 'guided'].includes(type) && payload.ms === undefined) payload.ms = Date.now() - last;
		const data = clean(type, payload);
		if (!data) return; // not an event of the database (heartbeat, onboard, paceSuggest, photo...)
		last = Date.now();
		queue.push({id: crypto.randomUUID(), type, at: new Date(t ?? Date.now()).toISOString(), data});
		save();
		// Sent right away: the teacher's live screen follows the class as it happens.
		// An open pupil has no live screen, so the answers go together every few seconds and 500 pupils are an easy load.
		if ((me.key ? ['start', 'final', 'achievement', 'finish', 'survey'] : ['start', 'entry', 'help', 'section', 'final', 'achievement', 'finish', 'survey']).includes(type)) flush();
		else if (!me.key) { clearTimeout(soonT); soonT = setTimeout(flush, 400); }
		if (type === 'achievement') setTimeout(() => survey(FEED, lesson), 2500);
	};
	feed().then((F) => { if (!F) { take({type: 'start', t: performance.timeOrigin}); addEventListener('ahub:finish', () => take({type: 'finish', t: Date.now()}), {once: true}); return; } F.send = take; // a lesson with no feed of its own: at least who came, and who finished
	// Events the lesson sent before this bridge was ready (the lesson keeps its own copy).
	try {
		const early = (JSON.parse(localStorage.getItem('ahub:feed') ?? '[]') ?? []).filter((e) => e.t >= performance.timeOrigin - 1000); // this page load only (a lesson's own id may differ from its folder)
		for (const e of early) take(e);
	} catch {} FEED = F; });
	save();
	setInterval(flush, me.key ? 8000 : 5000);
	document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
	addEventListener('pagehide', flush);
	addEventListener('online', () => { if (attempt) flush(); else { clearTimeout(upT); up(); } });
	let gap = 12000, upT = 0, lived = false;
	async function up() {
		const r = await connect();
		if (r === 'ok') { gap = 12000; await flush(); if (!lived && !me.key) { lived = true; live(); } return; }
		if (r === 'later') { clearTimeout(upT); upT = setTimeout(up, gap * (.7 + Math.random() * .6)); gap = Math.min(gap * 1.7, 180000); return; }
		if (r === 'out') return FREE ? notYet() : toJoin(me.code);
		if (!me.key) { queue.length = 0; save(); }
		FREE ? notYet() : notOpen(); // this lesson is not open to the class
	}
	up();
	// ── The class game (lessons with a quest, e.g. the colony): the server checks the answers
	// already sent, rolls the capsule and keeps every crystal. Events are sent first, since a capsule
	// is earned by a right answer the server has seen.
	const drain = async () => { for (let i = 0; i < 40 && queue.length; i++) { await flush(); if (queue.length) await new Promise((r) => setTimeout(r, 150)); } };
	const quest = () => { window.AHUB_QUEST = {
		async open(pick) { await drain(); return rpc('quest_open', {p_attempt_id: attempt, p_pick: pick}); },
		async target(logId, label) { return rpc('quest_target', {p_attempt_id: attempt, p_log_id: logId, p_label: label}); },
		async board() { return rpc('quest_board'); },
	};
	window.dispatchEvent(new CustomEvent('ahub:quest-ready')); };

	// ── Live class: the teacher's actions, for the class and for this student ──
	// The channels follow the session the student is in (it can change when they sign in again).
	let chans = [], on = null;
	const onAction = ({payload: a}) => {
		const i = {kind: a.kind, body: a.message};
		show(i);
		window.dispatchEvent(new CustomEvent('ahub:intervention', {detail: i}));
	};
	async function listen(w) {
		if (me.key || !w?.class_session_id || on === w.class_session_id) return; // no live screen for open pupils
		on = w.class_session_id;
		try {
			for (const ch of chans) c.removeChannel(ch);
			await c.realtime.setAuth();
			chans = [
				c.channel(`session:${w.class_session_id}:control`, {config: {private: true}}).on('broadcast', {event: 'action'}, onAction).on('broadcast', {event: 'quiz'}, ({payload}) => Quiz.handle(payload)).subscribe(),
				c.channel(`session:${w.class_session_id}:student:${w.student_id}`, {config: {private: true}}).on('broadcast', {event: 'action'}, onAction).subscribe(),
				c.channel(`session:${w.class_session_id}:league`, {config: {private: true}}).on('broadcast', {event: 'state'}, ({payload}) => { if (!FREE) League.update(payload); }).on('broadcast', {event: 'quest'}, ({payload}) => window.dispatchEvent(new CustomEvent('ahub:quest', {detail: payload}))).subscribe(),
			];
			if (!FREE) League.load(await rpc('session_board').catch(() => null));
		} catch {}
	}
	// The server is the truth for "eyes on me": checked on load, when the tab comes back, and every
	// few seconds while paused, so a missed "resume" never leaves a student stuck.
	async function live() {
	quest();
	const check = async () => { try { const st = await rpc('session_state'); pause(!!st?.paused, true); } catch {} Quiz.sync(); };
	pauseCheck = check;
	await check();
	listen(who);
	document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { check(); ping(true); } });

	// ── "I am here": where the student is in the lesson (window.AHUB_PLACE, set by the lesson), sent when
	// it changes and every 15 seconds while the lesson is on screen. One row is updated, no event is written. ──
	let lastPlace, lastPing = 0;
	const ping = async (force) => {
		if (document.visibilityState !== 'visible' || !attempt) return;
		const place = typeof window.AHUB_PLACE === 'string' ? window.AHUB_PLACE : null;
		if (!force && place === lastPlace && Date.now() - lastPing < 15000) return;
		lastPlace = place; lastPing = Date.now();
		try { await rpc('ping', {p_attempt_id: attempt, p_place: place}); } catch {}
	};
	setInterval(() => ping(false), 2000);
	ping(true);

	// ── The help button: always there, so a student can ask the teacher for help (and only then is
	// "asked for help" shown on the live screen). ──
	if (!FREE) helpButton(() => take({type: 'help', t: Date.now(), kind: 'hand'}));

	// ── Notebook photos: any image the student picks goes to the private bucket, under the key the
	// server gives for this run; the server checks the file is there and gives the pluses once. ──
	document.addEventListener('change', async (ev) => {
		const input = ev.target;
		if (!(input instanceof HTMLInputElement) || input.type !== 'file') return;
		for (const file of input.files ?? []) {
			if (!['image/jpeg', 'image/png', 'image/webp', 'image/heic'].includes(file.type) || file.size > 8 * 1024 * 1024) continue;
			try {
				const r = (await rpc('request_submission', {p_attempt_id: attempt, p_content_type: file.type, p_bytes: file.size}))?.[0];
				if (!r) continue;
				const {error} = await c.storage.from('notebooks').upload(r.object_key, file, {contentType: file.type, upsert: false});
				if (!error) await rpc('confirm_my_submission', {p_submission_id: r.submission_id});
			} catch {}
		}
	}, true);
	}
}

// ── What the student sees ─────────────────────────────────────────────────
const CSS = `
.ahb-ov{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;background:rgba(6,12,30,.55);backdrop-filter:blur(3px);font-family:system-ui,'Heebo',sans-serif;direction:rtl}
.ahb-card{background:#0f1d3d;color:#eef3ff;border:2px solid #5ee0c0;border-radius:20px;padding:22px 24px;max-width:min(440px,90vw);box-shadow:0 18px 50px rgba(0,0,0,.45);display:grid;gap:12px;text-align:center}
.ahb-card h3{margin:0;font-size:1.3rem}.ahb-card p{margin:0;font-size:1.1rem;line-height:1.5}
.ahb-k{font-size:.85rem;opacity:.8}
.ahb-card button{font:inherit;font-weight:700;border:0;border-radius:12px;padding:12px 16px;background:#5ee0c0;color:#062018;cursor:pointer}
.ahb-card button.alt{background:transparent;color:#eef3ff;border:1.5px solid rgba(238,243,255,.4)}
.ahb-pause{background:rgba(6,12,30,.92)}.ahb-pause .ahb-card{border-color:#ffd166}
.ahb-pause .ahb-big{font-size:2.2rem;font-weight:800}`;
function ui(cls, html) {
	if (!document.getElementById('ahb-css')) document.head.append(Object.assign(document.createElement('style'), {id: 'ahb-css', textContent: CSS}));
	const ov = document.createElement('div');
	ov.className = `ahb-ov ${cls}`;
	ov.setAttribute('role', 'dialog');
	ov.setAttribute('aria-modal', 'true');
	ov.innerHTML = `<div class="ahb-card">${html}</div>`;
	document.body.append(ov);
	return ov;
}
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (ch) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[ch]));
const TITLE = {message: 'הודעה מהמורה', hint: 'רמז מהמורה', video: 'המורה מציע/ה לצפות שוב', come: 'המורה קורא/ת לך'};
export function show(i) {
	if (i.kind === 'pause') return pause(true);
	if (i.kind === 'resume') return pause(false);
	const body = i.kind === 'come' ? 'בוא/י אל המורה, בבקשה.'
		: i.kind === 'video' ? `חזרו להסבר של "${esc(i.body)}" וצפו בו שוב.`
		: esc(i.body || (i.kind === 'hint' ? 'קראו שוב את השאלה, ונסו לפתור צעד אחר צעד.' : ''));
	const ov = ui('', `<div class="ahb-k">A⁺-Hub · כיתה חיה</div><h3>${TITLE[i.kind] ?? 'מהמורה'}</h3><p>${body}</p><button type="button">הבנתי</button>`);
	ov.querySelector('button').onclick = () => ov.remove();
	try { navigator.vibrate?.(60); } catch {}
}
let paused = null, pauseCheck = null, pollT = 0, pausedAt = 0, forgotten = false;
const MAX_PAUSE = 15 * 60 * 1000; // a pause the teacher forgot lets go by itself
// fromServer: the state read from the server (not a fresh "pause" from the teacher just now).
export function pause(on, fromServer = false) {
	if (on && !fromServer) forgotten = false;
	if (on && paused && Date.now() - pausedAt > MAX_PAUSE) { on = false; forgotten = true; }
	if (on && fromServer && forgotten) on = false;
	if (on && !paused) {
		pausedAt = Date.now();
		clearInterval(pollT); pollT = setInterval(() => pauseCheck?.(), 8000);
		paused = ui('ahb-pause', '<div class="ahb-big">עיניים אל המורה</div><p>הלומדה מחכה. ממשיכים כשהמורה משחרר/ת.</p>');
		document.querySelectorAll('video,audio').forEach((m) => { if (!m.paused) { m.dataset.ahbPaused = '1'; m.pause(); } });
	} else if (!on && paused) {
		paused.remove(); paused = null; clearInterval(pollT);
		document.querySelectorAll('[data-ahb-paused]').forEach((m) => { delete m.dataset.ahbPaused; m.play?.().catch(() => {}); });
	}
}
// The lesson is not one of the class's lessons: say so once, so nobody thinks the work is saved.
function notOpen() {
	const ov = ui('', '<div class="ahb-k">A⁺-Hub</div><h3>הלומדה הזו לא שמורה</h3><p>היא לא בין הלומדות של הכיתה שלך, ולכן מה שתעשו בה לא יישמר. בקשו מהמורה לשייך אותה לכיתה.</p><button type="button">הבנתי</button>');
	ov.querySelector('button').onclick = () => ov.remove();
}
// The PMF question, once per lesson per student: event "survey" {q: 'pmf', a: 0 | 1 | 2}.
export function survey(FEED, lesson) {
	const key = `ahub:pmf:${lesson}`;
	try { if (localStorage.getItem(key)) return; } catch {}
	const ov = ui('', `<div class="ahb-k">שאלה אחת קצרה</div><h3>${esc(PMF.q)}</h3>${PMF.a.map((t, j) => `<button type="button" class="${j ? 'alt' : ''}" data-j="${j}">${esc(t)}</button>`).join('')}<button type="button" class="alt" data-skip>לא עכשיו</button>`);
	ov.onclick = (ev) => {
		const b = ev.target.closest('button');
		if (!b) return;
		if (b.dataset.j !== undefined) FEED.emit('survey', {q: 'pmf', a: +b.dataset.j});
		try { localStorage.setItem(key, '1'); } catch {}
		ov.remove();
	};
}

// ── Floating help button ──────────────────────────────────────────────────
const CSS2 = `
.ahb-dock{position:fixed;bottom:calc(var(--ahb-b,12px) + env(safe-area-inset-bottom,0px));right:calc(8px + env(safe-area-inset-right,0px));z-index:6;display:flex;gap:6px;align-items:center;font-family:system-ui,'Heebo',sans-serif;direction:rtl}
.ahb-help,.ahb-lg{font:inherit;font-weight:800;width:44px;height:44px;padding:0;border-radius:50%;background:rgba(20,36,77,.88);color:#fff;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,.35);display:grid;place-items:center;line-height:1;position:relative;-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}
.ahb-help{border:2px solid #ffd166;font-size:20px}
.ahb-help.sent{background:#ffd166;color:#14244d;font-size:18px}
.ahb-help:disabled{cursor:default}
.ahb-lg{border:2px solid #5ee0c0;font-size:15px}
.ahb-lg b{position:absolute;top:-6px;left:-6px;min-width:20px;height:20px;border-radius:10px;background:#5ee0c0;color:#062018;font-size:12px;display:grid;place-items:center;padding:0 4px}
.ahb-lg[hidden]{display:none}
.ahb-lgp{position:fixed;bottom:calc(var(--ahb-b,12px) + 54px + env(safe-area-inset-bottom,0px));right:10px;width:min(300px,86vw);z-index:2147482001;background:#0f1d3d;color:#eef3ff;border:2px solid #5ee0c0;border-radius:18px;padding:14px;font-family:system-ui,'Heebo',sans-serif;direction:rtl;box-shadow:0 18px 50px rgba(0,0,0,.45)}
.ahb-lgp h4{margin:0 0 8px;font-size:17px;display:flex;justify-content:space-between;align-items:center}
.ahb-lgp h4 button{font:inherit;background:none;border:0;color:#eef3ff;font-size:20px;cursor:pointer}
.ahb-lgp ol{list-style:none;margin:0;padding:0;display:grid;gap:4px}
.ahb-lgp li{display:flex;gap:8px;align-items:center;padding:5px 8px;border-radius:10px;background:rgba(255,255,255,.05)}
.ahb-lgp li.me{background:#5ee0c0;color:#062018;font-weight:800}
.ahb-lgp li b{min-width:22px;text-align:center}.ahb-lgp li span{flex:1}.ahb-lgp li i{font-style:normal;font-variant-numeric:tabular-nums}
.ahb-goal{margin-top:10px;font-size:13px}.ahb-bar{height:10px;border-radius:9px;background:rgba(255,255,255,.12);overflow:hidden;margin-top:4px}.ahb-bar i{display:block;height:100%;background:linear-gradient(90deg,#5ee0c0,#ffd166)}
.ahb-toast{position:fixed;top:14px;left:50%;transform:translate(-50%,-20px);opacity:0;z-index:2147482002;background:#ffd166;color:#14244d;font-weight:800;font-family:system-ui,'Heebo',sans-serif;direction:rtl;padding:9px 16px;border-radius:999px;box-shadow:0 8px 24px rgba(0,0,0,.35);transition:.35s;pointer-events:none;white-space:nowrap}
.ahb-toast.on{opacity:1;transform:translate(-50%,0)}
@media print{.ahb-dock,.ahb-lgp,.ahb-toast{display:none}}`;
let dock = null;
function getDock() {
	if (dock) return dock;
	if (!document.getElementById('ahb-css2')) document.head.append(Object.assign(document.createElement('style'), {id: 'ahb-css2', textContent: CSS2}));
	dock = document.createElement('div');
	dock.className = 'ahb-dock';
	document.body.append(dock);
	const lift = () => { const bar = document.querySelector('#bar'); const h = bar && getComputedStyle(bar).position === 'fixed' ? bar.offsetHeight : 0; dock.style.setProperty('--ahb-b', `${12 + h}px`); };
	lift(); setInterval(lift, 1500);
	return dock;
}
export function helpButton(send) {
	const b = Object.assign(document.createElement('button'), {type: 'button', className: 'ahb-help'});
	b.setAttribute('aria-label', 'מבקשים עזרה מהמורה');
	const idle = () => { b.classList.remove('sent'); b.disabled = false; b.innerHTML = '✋'; b.title = 'צריך/ה עזרה'; };
	idle();
	b.onclick = () => {
		send();
		b.classList.add('sent'); b.disabled = true; b.innerHTML = '✓'; b.title = 'המורה יודע/ת';
		toast('✋ המורה יודע/ת שצריך עזרה');
		try { navigator.vibrate?.(40); } catch {}
		setTimeout(idle, 60000); // once a minute at most
	};
	getDock().append(b);
}
function toast(text) {
	if (!document.getElementById('ahb-css2')) getDock();
	const t = Object.assign(document.createElement('div'), {className: 'ahb-toast', textContent: text});
	document.body.append(t);
	requestAnimationFrame(() => t.classList.add('on'));
	setTimeout(() => { t.classList.remove('on'); setTimeout(() => t.remove(), 400); }, 2600);
}

// ── The class league: everyone in the class lesson sees the race (names as the class list shows them,
// pluses only), a toast when someone passes you or you pass someone, and the class's shared goal. ──
const League = (() => {
	const rows = new Map(); let me = null, pill = null, panel = null, lastRank = 0, ready = false, lastToast = 0;
	const sorted = () => [...rows.values()].sort((a, b) => b.plus - a.plus || a.label.localeCompare(b.label, 'he'));
	const rankOf = (list) => list.findIndex((r) => r.label === me) + 1;
	const say = (t) => { if (Date.now() - lastToast > 4000) { lastToast = Date.now(); toast(t); } };
	function draw() {
		if (!me || rows.size < 2) { if (pill) pill.hidden = true; return; }
		const list = sorted(), rank = rankOf(list);
		if (!pill) {
			pill = Object.assign(document.createElement('button'), {type: 'button', className: 'ahb-lg'});
			pill.onclick = () => { panel ? close() : open(); };
			getDock().prepend(pill);
		}
		pill.hidden = false;
		pill.innerHTML = rank ? `🏆<b>${rank}</b>` : '🏆';
		pill.title = rank ? `ליגת הכיתה: מקום ${rank} מתוך ${list.length}` : 'ליגת הכיתה';
		pill.setAttribute('aria-label', pill.title);
		if (panel) fill();
	}
	const total = () => [...rows.values()].reduce((n, r) => n + (r.plus || 0), 0);
	const goal = () => Math.max(500, Math.ceil((rows.size * 150) / 250) * 250);
	function fill() {
		const list = sorted(), top = list.slice(0, 8), rank = rankOf(list);
		const mine = rank > 8 ? list[rank - 1] : null;
		const li = (r, i) => `<li class="${r.label === me ? 'me' : ''}"><b>${i + 1 <= 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</b><span>${esc(r.label)}</span><i>${r.plus || 0}+</i></li>`;
		const t = total(), g = goal();
		panel.innerHTML = `<h4>🏆 ליגת הכיתה <button type="button" aria-label="סגירה">×</button></h4><ol>${top.map(li).join('')}${mine ? `<li style="opacity:.6;justify-content:center">⋯</li>${li(mine, rank - 1)}` : ''}</ol>
			<div class="ahb-goal">💪 יעד משותף לכיתה: <b>${t}</b> מתוך ${g} פלוסים${t >= g ? ' · הושג! 🎉' : ''}<div class="ahb-bar"><i style="width:${Math.min(100, Math.round((100 * t) / g))}%"></i></div></div>`;
		panel.querySelector('button').onclick = close;
	}
	function open() { panel = document.createElement('div'); panel.className = 'ahb-lgp'; document.body.append(panel); fill(); }
	function close() { panel?.remove(); panel = null; }
	window.AHUB_LEAGUE = () => (ready && me && rows.size >= 2 ? {me, list: sorted().map((r) => ({label: r.label, plus: r.plus || 0})), total: total(), goal: goal()} : null);
	return {
		load(b) {
			if (!b) return;
			me = b.me ?? me;
			for (const r of b.students ?? []) rows.set(r.label, {label: r.label, plus: r.plus || 0});
			lastRank = rankOf(sorted()); ready = true; draw();
		},
		update(x) {
			if (!x?.label) return;
			const before = rows.get(x.label)?.plus ?? 0, goalWas = total() >= goal();
			rows.set(x.label, {label: x.label, plus: x.plus || 0});
			const list = sorted(), rank = rankOf(list);
			if (ready && me && rank) {
				if (x.label !== me && (x.plus || 0) > before && rank > lastRank) say(`⚡ ${x.label} עקף/ה אותך! קדימה!`);
				else if (x.label === me && rank < lastRank) say(rank === 1 ? '👑 את/ה במקום הראשון!' : `🚀 עלית למקום ${rank}!`);
				if (!goalWas && total() >= goal()) say('🎉 הכיתה הגיעה ליעד המשותף!');
			}
			if (rank) lastRank = rank;
			draw();
		},
	};
})();
