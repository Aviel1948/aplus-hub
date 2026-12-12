// The bridge from a lesson to the database: one file for all lessons, so every fix applies to all.
// scripts/build-site.mjs adds it to every lesson page on the site (site/l/<id>/index.html):
//   <script type="module" src="../../app/js/feed-bridge.js"></script>
// A lesson exposes its event feed as window.AHUB_FEED = FEED (FEED.emit(type, payload)). This file:
//   1. sends every event to public.events, with the student, class, lesson, run, stage and timing;
//   2. shows the teacher's live interventions inside the lesson (message, hint, video, "come to me",
//      "eyes on me" pause);
//   3. uploads notebook photos (any image the student picks in the lesson) to the private bucket;
//   4. asks the product-market-fit question once per lesson, at its end.
// With no server (config.js empty) or no student signed in on this device, it does nothing and the
// lesson works exactly as before.
import {SUPABASE_URL, SUPABASE_ANON_KEY} from './config.js';
import {PHASES, PHASE_OF, PMF} from './model.js';

const me = (() => { try { return JSON.parse(localStorage.getItem('ahub:student')); } catch { return null; } })();

// A lesson sets window.AHUB_FEED while it loads; wait for it (module order is not guaranteed).
const feed = () => new Promise((res) => {
	let n = 0;
	const t = setInterval(() => { if (window.AHUB_FEED || ++n > 150) { clearInterval(t); res(window.AHUB_FEED ?? null); } }, 100);
});

if (me?.id && SUPABASE_URL) start();

async function start() {
	const FEED = await feed();
	if (!FEED) return;
	const {createClient} = await import('https://esm.sh/@supabase/supabase-js@2');
	const c = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {auth: {persistSession: true}});
	const {data: {session: auth}} = await c.auth.getSession();
	if (!auth) return; // signed out on this device: the student signs in again on the join screen
	const run = crypto.randomUUID();
	const PEND = 'ahub:feed-pending';
	const queue = (() => { try { return JSON.parse(localStorage.getItem(PEND)) ?? []; } catch { return []; } })();
	let lesson = null, live = null, phase = 0, last = Date.now();

	const flush = async () => {
		if (!queue.length) return;
		const rows = queue.splice(0, queue.length);
		const {error} = await c.from('events').insert(rows);
		if (error) queue.unshift(...rows);
		try { localStorage.setItem(PEND, JSON.stringify(queue.slice(-500))); } catch {}
	};

	// Every event: the stage (step + stepName) and, for an answer, how long it took (ms).
	FEED.send = (e) => {
		const {type, lesson: id, t, who, num, ...payload} = e;
		lesson = id || lesson;
		if (payload.step === undefined) payload.step = PHASE_OF[type] ?? phase;
		phase = payload.step;
		payload.stepName ??= PHASES[phase] ?? '';
		if (['concept', 'practice', 'guided'].includes(type) && payload.ms === undefined) payload.ms = Date.now() - last;
		if (type !== 'heartbeat') last = Date.now();
		queue.push({student_id: me.id, class_id: me.classId, lesson_id: lesson, session_id: live?.id ?? null, run_id: run, type, payload, t: new Date(t ?? Date.now()).toISOString()});
		if (queue.length >= 5 || ['achievement', 'final', 'help', 'photo', 'survey', 'start'].includes(type)) flush();
		if (type === 'achievement') setTimeout(() => survey(FEED, lesson), 2500);
	};
	setInterval(() => { if (!document.hidden) FEED.emit('heartbeat', {sec: 30}); flush(); }, 30000);
	addEventListener('pagehide', flush);
	addEventListener('online', flush);
	flush();

	// ── Live class: find the teacher's session (now, and every minute), listen to interventions ──
	let ch = null;
	const findLive = async () => {
		const {data} = await c.from('live_sessions').select('id,paused').eq('class_id', me.classId).is('ended_at', null)
			.gte('started_at', new Date(Date.now() - 3 * 36e5).toISOString()).order('started_at', {ascending: false}).limit(1);
		const s = data?.[0] ?? null;
		if (s?.id === live?.id) return;
		live = s;
		if (ch) { await c.removeChannel(ch); ch = null; }
		pause(!!s?.paused);
		if (!s) return;
		ch = c.channel(`int:${s.id}`)
			.on('postgres_changes', {event: 'INSERT', schema: 'public', table: 'interventions', filter: `session_id=eq.${s.id}`}, ({new: i}) => {
				if (i.student_id && i.student_id !== me.id) return;
				show(i);
				window.dispatchEvent(new CustomEvent('ahub:intervention', {detail: i}));
			})
			.on('postgres_changes', {event: 'UPDATE', schema: 'public', table: 'live_sessions', filter: `id=eq.${s.id}`}, ({new: x}) => {
				pause(!!x.paused && !x.ended_at);
				if (x.ended_at) live = null;
			})
			.subscribe();
	};
	await findLive();
	setInterval(findLive, 60000);

	// ── Notebook photos: any image the student picks in the lesson goes to the private bucket ──
	let shot = 0;
	document.addEventListener('change', async (ev) => {
		const input = ev.target;
		if (!(input instanceof HTMLInputElement) || input.type !== 'file') return;
		for (const file of input.files ?? []) {
			if (!file.type.startsWith('image/')) continue;
			const ext = (file.type.split('/')[1] || 'jpg').replace('jpeg', 'jpg');
			const path = `${me.id}/${run}-${++shot}.${ext}`;
			const {error} = await c.storage.from('notebooks').upload(path, file, {contentType: file.type, upsert: false});
			if (!error) FEED.emit('photo', {path});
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
