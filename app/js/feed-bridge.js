// The bridge from a lesson to the database. A lesson loads it after its own scripts:
//   <script type="module" src="../../app/js/feed-bridge.js"></script>
// Every lesson already sends each action through FEED.emit(type, payload) (lessons/*-world/js/logic.js,
// units/mission/*.js). This file fills in FEED.send, so each event lands in public.events with the
// student, class, lesson and run. It also listens for the teacher's live interventions.
// Today no lesson loads it yet: gap G1 in docs/app/FOR-ROI.md.
import {SUPABASE_URL, SUPABASE_ANON_KEY} from './config.js';

const me = (() => { try { return JSON.parse(localStorage.getItem('ahub:student')); } catch { return null; } })();
const FEED = window.AHUB_FEED; // each lesson exposes its FEED object as window.AHUB_FEED (gap G1)
if (me && FEED && SUPABASE_URL) {
	const {createClient} = await import('https://esm.sh/@supabase/supabase-js@2');
	const c = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {auth: {persistSession: true}});
	const run = crypto.randomUUID();
	let session = null;
	const queue = [];
	const flush = async () => {
		if (!queue.length) return;
		const rows = queue.splice(0, queue.length);
		const {error} = await c.from('events').insert(rows);
		if (error) { queue.unshift(...rows); localStorage.setItem('ahub:feed-pending', JSON.stringify(queue.slice(-500))); }
	};
	// A live session of this class, if the teacher opened one in the last 3 hours.
	const {data: live} = await c.from('live_sessions').select('id,paused').eq('class_id', me.classId).is('ended_at', null)
		.gte('started_at', new Date(Date.now() - 3 * 36e5).toISOString()).order('started_at', {ascending: false}).limit(1);
	session = live?.[0]?.id ?? null;
	FEED.send = (e) => {
		const {type, lesson, t, who, num, ...payload} = e;
		queue.push({student_id: me.id, class_id: me.classId, lesson_id: lesson || null, session_id: session, run_id: run, type, payload, t: new Date(t).toISOString()});
		if (queue.length >= 5 || ['achievement', 'final', 'help'].includes(type)) flush();
	};
	setInterval(() => { FEED.emit('heartbeat', {sec: 30}); flush(); }, 30000);
	addEventListener('pagehide', flush);
	FEED.emit('start', {});
	if (session) {
		c.channel(`int:${session}`)
			.on('postgres_changes', {event: 'INSERT', schema: 'public', table: 'interventions', filter: `session_id=eq.${session}`}, ({new: i}) => {
				if (i.student_id && i.student_id !== me.id) return;
				window.dispatchEvent(new CustomEvent('ahub:intervention', {detail: i})); // the lesson shows it (gap G3)
			}).subscribe();
	}
}
