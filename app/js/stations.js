// Lessons that have a deepening station for the RayNeo glasses: l/<lesson-id>/station/.
export const STATIONS = {
	'net-force': 'עמדת העומק: שקול כוחות',
	'parallelogram': 'שתי גוררות ואונייה אחת: סרט של דקה וחצי',
	'steady-motion': 'החללית שכיבתה את המנוע: סרט קצר',
	'cosmos-world': 'מכונת הזמן: סרט של 3 דקות',
};
// Printable activities for the teacher: a public PDF inside the lesson's folder.
export const ACTIVITIES = {
	'cosmos-world': {title: 'פעילות חצר: מערכת השמש מאבנים ומקלות', note: 'PDF להדפסה: הוראות למורה, מפה, מרחקים וכרטיסים', file: 'yard/peilut-hatzer.pdf', pages: 5},
};
// One lesson only: a student who came in from a lesson's own QR sees that lesson and no other (for the
// rest of the day, on this device). The class QR clears it.
const KEY = 'ahub:only', DAY = 12 * 3600e3;
export const setOnly = (id) => { try { id ? localStorage.setItem(KEY, JSON.stringify({id, t: Date.now()})) : localStorage.removeItem(KEY); } catch {} };
export const onlyLesson = () => { try { const o = JSON.parse(localStorage.getItem(KEY)); return o?.id && Date.now() - o.t < DAY ? o.id : null; } catch { return null; } };
