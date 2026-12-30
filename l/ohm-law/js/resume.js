// Leave the lesson and come back: every finished step is kept on this device, per lesson and per student.
// The same file in lessons 20, 21, 23 and 26. A lesson wraps each step: await P.once('video-2', () => play(…)).
// On a return the finished steps are skipped, so the student is back at the step they were in.
// P.data is the lesson's own record (answers, measurements), saved with the steps.
// Two students on one tablet never share progress: the key holds the student's id (or the name they typed).
const Q = new URLSearchParams(location.search);
const OFF = Q.has('fast') && !Q.has('keep'); // a test run keeps nothing (?fast&keep tests the saving)
const DAYS = 21;
const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
function who() {
	try { const s = JSON.parse(get('ahub:student')); if (s?.id) return s.id; } catch {}
	const n = (get('ahub:nick') ?? '').trim();
	return n ? `n-${n}` : 'guest';
}
export function progress(lesson) {
	let done = new Set(), data = {};
	const key = () => `ahub:prog:${lesson}:${who()}`;
	const read = () => { if (OFF) return null; try { const p = JSON.parse(get(key())); return p && p.done?.length && Date.now() - p.at < DAYS * 864e5 ? p : null; } catch { return null; } };
	const P = {
		get data() { return data; },
		has: () => !!read(),
		load() { const p = read(); done = new Set(p?.done ?? []); data = p?.data ?? {}; return !!p; },
		save() { if (OFF) return; try { localStorage.setItem(key(), JSON.stringify({done: [...done], data, at: Date.now()})); } catch {} },
		clear() { done = new Set(); data = {}; try { localStorage.removeItem(key()); } catch {} },
		done: (id) => done.has(id),
		mark(id) { done.add(id); P.save(); },
		async once(id, fn) { if (done.has(id)) return false; await fn(); P.mark(id); return true; },
		// The start button says "continue", with "start over" next to it.
		offer(btn, label = btn.textContent) {
			btn.dataset.label ??= label;
			const old = document.getElementById('startover'), on = P.has();
			btn.textContent = on ? 'ממשיכים מאיפה שעצרתי ▶' : btn.dataset.label;
			if (!on) { old?.remove(); return; }
			if (old) return;
			const b = Object.assign(document.createElement('button'), {type: 'button', id: 'startover', className: 'b', textContent: 'להתחיל מההתחלה'});
			b.onclick = () => { P.clear(); P.offer(btn); };
			btn.after(b);
		},
	};
	return P;
}
