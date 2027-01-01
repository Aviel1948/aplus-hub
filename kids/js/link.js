// The live line between the tablet and the phones that joined by QR (docs/center/PROGRAM.md §4).
// Supabase Realtime "broadcast" on the project Roi built: messages only, no tables, no settings changed.
// The anon key is public by design. The tablet is the source of truth and re-sends the full state every
// few seconds, so a phone that drops and comes back catches up by itself.
// Test without a server: ?link=local uses BroadcastChannel (two windows on the same computer).
const URL_WS = 'wss://renewkjdqwrrkdskkfxm.supabase.co/realtime/v1/websocket';
const ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJlbmV3a2pkcXdycmtkc2trZnhtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY1NTY4MTksImV4cCI6MjExMjEzMjgxOX0.8J6dEzqFJF_bsZb621aaz1YVl4buMx9hTPE8Q_BKL8k';

export const newRoom = () => [...crypto.getRandomValues(new Uint8Array(8))].map((b) => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');

export function openLink(room, {local = new URLSearchParams(location.search).get('link') === 'local'} = {}) {
	const subs = new Set(), statusSubs = new Set();
	let status = 'connecting';
	const setStatus = (s) => { if (s !== status) { status = s; statusSubs.forEach((f) => f(s)); } };
	const deliver = (m) => subs.forEach((f) => { try { f(m); } catch (e) { console.error(e); } });

	if (local) {
		const bc = new BroadcastChannel(`ahub-center-${room}`);
		bc.onmessage = (e) => deliver(e.data);
		setTimeout(() => setStatus('open'), 0);
		return {
			send: (m) => bc.postMessage(m), on: (f) => subs.add(f), onStatus: (f) => { statusSubs.add(f); f(status); },
			get status() { return status; }, close: () => bc.close(),
		};
	}

	const topic = `realtime:ahub-center-${room}`;
	let ws = null, ref = 0, joinRef = null, hb = null, closed = false, retry = 0;
	const queue = [];
	const raw = (o) => { if (ws?.readyState === 1) ws.send(JSON.stringify(o)); };
	function connect() {
		if (closed) return;
		setStatus(retry ? 'down' : 'connecting');
		ws = new WebSocket(`${URL_WS}?apikey=${ANON}&vsn=1.0.0`);
		ws.onopen = () => {
			joinRef = String(++ref);
			raw({topic, event: 'phx_join', ref: joinRef, join_ref: joinRef, payload: {config: {broadcast: {self: false, ack: false}, presence: {key: ''}, private: false}, access_token: ANON}});
			clearInterval(hb);
			hb = setInterval(() => raw({topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(++ref)}), 25000);
		};
		ws.onmessage = (e) => {
			let m; try { m = JSON.parse(e.data); } catch { return; }
			if (m.event === 'phx_reply' && m.ref === joinRef) {
				if (m.payload?.status === 'ok') { retry = 0; setStatus('open'); while (queue.length) send(queue.shift()); } else { console.warn('center link: join refused', m.payload); setStatus('down'); }
			} else if (m.event === 'broadcast' && m.topic === topic) deliver(m.payload?.payload);
			else if (m.event === 'phx_error' || m.event === 'phx_close') setStatus('down');
		};
		ws.onclose = () => { clearInterval(hb); if (closed) return; setStatus('down'); retry++; setTimeout(connect, Math.min(8000, 600 * retry)); };
		ws.onerror = () => {};
	}
	function send(m) {
		if (status !== 'open') { if (queue.length < 50) queue.push(m); return; }
		raw({topic, event: 'broadcast', ref: String(++ref), join_ref: joinRef, payload: {type: 'broadcast', event: 'm', payload: m}});
	}
	connect();
	return {
		send, on: (f) => subs.add(f), onStatus: (f) => { statusSubs.add(f); f(status); },
		get status() { return status; },
		close: () => { closed = true; clearInterval(hb); try { ws?.close(); } catch {} },
	};
}
