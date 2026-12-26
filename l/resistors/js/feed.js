// What the lesson tells the teacher's screen. On the site, app/js/feed-bridge.js fills in FEED.send and the
// events reach the server (it accepts a closed list of events and fields: security.validate_event).
// The same file in lessons 20, 21 and 23 (scripts/check-feed.mjs checks it).
// Skills and mistakes are named in Hebrew on purpose: the teacher's screen shows the key itself when the
// server has no name for it. A skill is at most 40 characters, a mistake at most 20.
const TEST = new URLSearchParams(location.search).has('fast'); // a test run answers by itself: never sent
const KEY = TEST ? 'ahub:feed-test' : 'ahub:feed';
const ch = !TEST && 'BroadcastChannel' in window ? new BroadcastChannel('ahub-class') : null;
export const FEED = {
	lesson: '', num: 0,
	emit(type, payload = {}) {
		let who = ''; try { who = localStorage.getItem('ahub:nick') ?? ''; } catch {}
		const e = {type, lesson: this.lesson, num: this.num, who, t: Date.now(), ...payload};
		try { const a = JSON.parse(localStorage.getItem(KEY) ?? '[]'); a.push(e); localStorage.setItem(KEY, JSON.stringify(a.slice(-300))); } catch {}
		ch?.postMessage(e);
		if (!TEST) this.send(e);
	},
	send() {},
};
// One question: miss() for every wrong answer, right() when the student got it. A solution that was shown
// to the student is not a right answer, so right() is then not called. helped(): right after help does not count as a first try.
export function ask(id, skill, type = 'practice') {
	let n = 0, help = false;
	const put = (right, mis) => FEED.emit(type, {id, skill, right, first: right && !n && !help, ...(n || (help && right) ? {second: true} : {}), ...(mis ? {mis} : {})});
	return {miss(mis) { put(false, mis); n++; }, right() { put(true); }, helped() { help = true; }};
}
export function begin(lesson, num) { FEED.lesson = lesson; FEED.num = num; window.AHUB_FEED = FEED; }
