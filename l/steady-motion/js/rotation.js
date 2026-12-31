// The 3D station rotation. One student of the class at a time goes to the station (a tablet and
// red-cyan glasses) and watches a deep-dive film there; everyone else keeps working and predicts
// what that student is seeing.
//
// Nothing talks to anything: the wall clock is cut into turns of PERIOD. In each turn every device
// in the live class session reads the same list of students (api.session_board, the server we already
// have) and computes the same pick, and the station plays the episode of the same turn. So the pick,
// the station and the class's question always agree, with no new server call and no new channel.
// With no live session (no sign-in, no teacher session) nobody is sent: the lesson works as before.
export const PERIOD = 2.5 * 60e3; // the film is about a minute and a half, plus the walk there and back
export const EPISODES = 1;
const hash = (s) => { let h = 5381; for (const ch of s) h = ((h * 33) ^ ch.codePointAt(0)) >>> 0; return h; };
export const turnAt = (t = Date.now()) => Math.floor(t / PERIOD);
export const episodeOf = (turn) => ((turn % EPISODES) + EPISODES) % EPISODES;
// The station: a tap in the first 20 seconds of a turn belongs to the student of the turn before (late).
export const stationTurn = (t = Date.now()) => turnAt(t) - (t % PERIOD < 20e3 ? 1 : 0);
// Who goes in a turn: the session's students in an order fixed by the session (a new student joins
// somewhere in it), one after the other. With the same list, everyone goes once before anyone again.
export function pickOf(board, turn) {
	const labels = [...new Set((board?.students ?? []).map((s) => s.label).filter(Boolean))];
	if (!board?.session || labels.length < 2) return null;
	const key = String(board.session);
	labels.sort((a, b) => hash(key + a) - hash(key + b) || (a < b ? -1 : 1));
	return labels[(turn + hash(key)) % labels.length];
}
