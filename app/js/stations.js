// Lessons that have a deepening station for the RayNeo glasses: l/<lesson-id>/station/.
export const STATIONS = {
	'net-force': 'עמדת העומק: שקול כוחות',
	'cosmos-world': 'מכונת הזמן: סרט של 3 דקות',
};
// One lesson only: a student who came in from a lesson's own QR sees that lesson and no other (for the
// rest of the day, on this device). The class QR clears it.
const KEY = 'ahub:only', DAY = 12 * 3600e3;
export const setOnly = (id) => { try { id ? localStorage.setItem(KEY, JSON.stringify({id, t: Date.now()})) : localStorage.removeItem(KEY); } catch {} };
export const onlyLesson = () => { try { const o = JSON.parse(localStorage.getItem(KEY)); return o?.id && Date.now() - o.t < DAY ? o.id : null; } catch { return null; } };
