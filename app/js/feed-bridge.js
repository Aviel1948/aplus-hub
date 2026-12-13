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
// A lesson opened with no student signed in on this device goes to the sign-in screen first (pick your
// name from the class list), and comes back here: so every lesson run is saved to a student.
// With no server (config.js empty) or ?preview (a teacher looking), it does nothing and the lesson
// works exactly as before.
import {SUPABASE_URL} from './config.js';
import {PMF} from './model.js';
import {supa, rpc, ensureStudent} from './sb.js';

// ?preview: a teacher looking at the lesson. Nothing is sent, even if a student once signed in on this device.
// Open access (code 1111 on the sign-in screen, for 12 hours): the same, for a class that cannot sign in.
const OPEN = (() => { try { const t = Number(localStorage.getItem('ahub:open')); return t > 0 && Date.now() - t < 12 * 3600e3; } catch { return false; } })();
const PREVIEW = OPEN || new URLSearchParams(location.search).has('preview');
const me = PREVIEW ? null : (() => { try { return JSON.parse(localStorage.getItem('ahub:student')); } catch { return null; } })();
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

async function start() {
	const lesson = lessonFromPath();
	if (!lesson) return;
	if (!me?.id) return toJoin(null); // nobody signed in on this device
	const c = await supa();
	const {data: {session: auth}} = await c.auth.getSession();
	if (!auth) return toJoin(me.code); // signed out on this device
	let who = await ensureStudent(me);
	if (!who) return ensureStudent.why === 'server' ? undefined : toJoin(me.code); // offline: the lesson works on its own
	let attempt = await rpc('start_attempt', {p_lesson_id: lesson}).catch(() => null);
	if (!attempt) return notOpen(); // this lesson is not open to the class
	const FEED = await feed();
	if (!FEED) return;
	const PEND = `ahub:feed-pending:${lesson}`;
	const queue = (() => { try { return JSON.parse(localStorage.getItem(PEND)) ?? []; } catch { return []; } })();
	let last = Date.now(), busy = false;
	const save = () => { try { localStorage.setItem(PEND, JSON.stringify(queue.slice(-500))); } catch {} };

	const flush = async () => {
		if (busy || !queue.length) return;
		busy = true;
		try {
			while (queue.length) {
				const batch = queue.slice(0, 50);
				try {
					await rpc('emit_events', {p_attempt_id: attempt, p_events: batch});
				} catch (e) {
					if (e.code !== '42501') break; // offline or busy: try again later
					// The lesson of the class was closed and a new one opened: sign in to it again.
					who = await ensureStudent(me);
					attempt = who ? await rpc('start_attempt', {p_lesson_id: lesson}).catch(() => null) : null;
					if (!attempt) { queue.length = 0; break; }
					continue;
				}
				queue.splice(0, batch.length); // accepted, duplicates and refused alike: the server decided
			}
		} finally { busy = false; save(); }
	};

	FEED.send = (e) => {
		const {type, t, lesson: _l, who: _w, num: _n, ...payload} = e;
		if (['concept', 'practice', 'guided'].includes(type) && payload.ms === undefined) payload.ms = Date.now() - last;
		const data = clean(type, payload);
		if (!data) return; // not an event of the database (heartbeat, onboard, paceSuggest, photo...)
		last = Date.now();
		queue.push({id: crypto.randomUUID(), type, at: new Date(t ?? Date.now()).toISOString(), data});
		save();
		if (queue.length >= 5 || ['start', 'entry', 'help', 'section', 'final', 'achievement', 'finish', 'survey'].includes(type)) flush();
		if (type === 'achievement') setTimeout(() => survey(FEED, lesson), 2500);
	};
	// Events the lesson sent before this bridge was ready (the lesson keeps its own copy).
	try {
		const early = (JSON.parse(localStorage.getItem('ahub:feed') ?? '[]') ?? []).filter((e) => e.t >= performance.timeOrigin - 1000); // this page load only (a lesson's own id may differ from its folder)
		for (const e of early) FEED.send(e);
	} catch {}
	setInterval(flush, 10000);
	addEventListener('pagehide', flush);
	addEventListener('online', flush);
	flush();

	// ── Live class: the teacher's actions, for the class and for this student ──
	try {
		const st = await rpc('session_state');
		pause(!!st?.paused);
		await c.realtime.setAuth();
		const onAction = ({payload: a}) => {
			const i = {kind: a.kind, body: a.message};
			show(i);
			window.dispatchEvent(new CustomEvent('ahub:intervention', {detail: i}));
		};
		c.channel(`session:${who.class_session_id}:control`, {config: {private: true}}).on('broadcast', {event: 'action'}, onAction).subscribe();
		c.channel(`session:${who.class_session_id}:student:${who.student_id}`, {config: {private: true}}).on('broadcast', {event: 'action'}, onAction).subscribe();
	} catch {}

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
let paused = null;
export function pause(on) {
	if (on && !paused) {
		paused = ui('ahb-pause', '<div class="ahb-big">עיניים אל המורה</div><p>הלומדה מחכה. ממשיכים כשהמורה משחרר/ת.</p>');
		document.querySelectorAll('video,audio').forEach((m) => { if (!m.paused) { m.dataset.ahbPaused = '1'; m.pause(); } });
	} else if (!on && paused) {
		paused.remove(); paused = null;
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
