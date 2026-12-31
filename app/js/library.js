// The lesson library: every lesson ever made, with the grade it is meant for, how long it takes and what
// it is about. One file for the teacher home (app/teacher/) and the open student screen (app/learn/).
// A new lesson: add it to lessons-data.js, then a line here and a cover in covers.js.
import {LESSONS} from './lessons-data.js';

// min = minutes to finish. real = the median of students who finished it in class (4 or more, up to
// 2026-12-30), rounded to 5; without it, the planned length. tags = extra words the search finds.
const META = {
	'bdac': {min: 20, about: 'תרגיל אחד לעומק: טריגונומטריה במשולש ישר־זווית, עם סרטון הסבר.', tags: 'טריגונומטריה גאומטריה משולש זווית יחס'},
	'pythagoras': {min: 20, about: 'הקשר בין הניצבים ליתר. הסבר בסרטון, תרגילים בשלוש רמות ועבודה במחברת.', tags: 'גאומטריה משולש ישר זווית יתר ניצב'},
	'line-equation': {min: 20, about: 'מה אומרים m ו־b במשוואה y = mx + b, ואיך מוצאים שיפוע.', tags: 'אלגברה פונקציה קווית שיפוע גרף'},
	'newton-3': {min: 20, about: 'צמדי כוחות בהדמיות: מחליקים, התנגשות ובלון־טיל, ותרגול בשלוש רמות.', tags: 'כוחות פעולה ותגובה מכניקה'},
	'equipotential': {min: 20, about: 'הכנה לבגרות בחשמל: מפת קווים, עבודה של השדה, שדה אחיד וכדור מוליך.', tags: 'חשמל פוטנציאל שדה חשמלי בגרות אלקטרוסטטיקה'},
	'coulomb': {min: 20, about: 'טעינה בשפשוף, במגע ובהשראה, שימור המטען, קיטוב וחוק קולון.', tags: 'חשמל מטען אלקטרוסטטיקה אלקטרונים'},
	'circuit': {min: 20, real: true, about: 'מעגל סגור ופתוח, סימנים מוסכמים, כיוון הזרם ועוצמת הזרם.', tags: 'חשמל נורה סוללה מתג אמפר'},
	'newton-3b': {min: 30, about: 'ההמשך לחוק השלישי: הסימון F₁,₂, ציור צמד כוחות וצמד במדרון. כולל מבדק על דף.', tags: 'כוחות צמד ציור מכניקה'},
	'circuit-b': {min: 30, about: 'משימת חיזוק: הפנס של יואב. שרטוט מעגל, מוליכים ומבודדים, והגשת צילום.', tags: 'חשמל פנס מוליך מבודד חזרה'},
	'newton-3-world': {min: 10, about: 'עולם תלת־ממדי בגוף ראשון: רואים את צמדי הכוחות קורים.', tags: 'כוחות מכניקה תלת ממד'},
	'capacitors-world': {min: 30, about: 'קבל לוחות ענק: מטען, קיבול C = q/V, השדה בין הלוחות וחומר דיאלקטרי.', tags: 'חשמל קבלים מטען בגרות'},
	'current-world': {min: 35, real: true, about: 'בתוך תיל נחושת ענק: אלקטרונים חופשיים, עוצמת הזרם ומהירות הסחיפה.', tags: 'חשמל אלקטרונים אמפר תיל'},
	'coulomb-world': {min: 30, about: 'במעבדת המטענים: דחייה ומשיכה, ואיך הכוח תלוי במרחק ובמטען.', tags: 'חשמל מטענים כוח חשמלי'},
	'motion-world': {min: 30, real: true, about: 'במסלול הניסויים: מקום, דרך וזמן, מהירות וגרף מקום־זמן.', tags: 'קינמטיקה v=d/t תנועה קצובה'},
	'colony-landing': {min: 45, about: 'נוחתים על כוכב קרח ובונים מושבה: בידוד חום, מוליכים וצפיפות.', tags: 'חום צפיפות מבודדים חומר ציפה'},
	'race-world': {min: 35, real: true, about: 'ברדלס, מכונית, יען וצב במרוץ אחד: משווים מהירויות וממירים יחידות.', tags: 'קינמטיקה קמש המרת יחידות'},
	'star-world': {min: 35, about: 'מסע בחיי הכוכבים: איך הם נולדים, מאירים ומסתיימים.', tags: 'חלל אסטרונומיה שמש סופרנובה'},
	'lightning-world': {min: 35, about: 'איך נוצר ברק, מה זה מטען חשמלי ואיך נשארים בטוחים בסערה.', tags: 'חשמל סערה מטען'},
	'drop-world': {min: 30, about: 'מפילים ביצה ומנסים להציל אותה: נפילה חופשית וכוח המשיכה.', tags: 'כבידה גרביטציה תאוצה'},
	'net-force': {min: 20, about: 'כמה כוחות על גוף אחד: מחברים כל צד, מחסירים, ומוצאים לאן השקול פונה.', tags: 'כוחות מכניקה חיבור חיסור'},
	'ohm-law': {min: 45, about: 'ניסוי עם נגד משתנה ומד זרם, טבלה וגרף, ומהם מגלים את חוק אוהם.', tags: 'חשמל אוהם התנגדות מתח מעבדה'},
	'wormhole-world': {min: 15, about: 'קיצור דרך ביקום: מה זה חור תולעת, ואיך מקפלים מרחב.', tags: 'חלל אסטרונומיה יקום'},
	'resistors': {min: 35, real: true, about: 'מחברים נגדים בטור ובמקביל, ומצמצמים מעגל משולב עד נגד אחד.', tags: 'חשמל נגדים התנגדות שקולה בגרות'},
	'no-motor': {min: 3, about: 'סרטון חוויה: נסיעת רכבת הרים בלילה, ואיך גובה הופך למהירות.', tags: 'אנרגיה שימור רכבת הרים סרט'},
	'parallelogram': {min: 45, about: 'שני כוחות בכיוונים שונים: מציירים מקבילית, מוצאים את השקול ומחשבים. הכול כתוב במחברת.', tags: 'כוחות מכניקה שקול כוחות וקטורים מקבילית אלכסון פיתגורס'},
	'steady-motion': {min: 45, about: 'מהי מהירות, איך נראית תנועה קצובה בגרף, ולמה גוף ממשיך לנוע גם כשאף אחד לא דוחף אותו. הכול כתוב במחברת.', tags: 'מהירות תנועה קצובה התמדה ניוטון החוק הראשון גרף מקום זמן מהירות זמן קינמטיקה חיכוך'},
	'cosmos-world': {min: 40, about: 'מכדור הארץ עד קצה היקום במהירות האור, עם משחק כיתתי ובלי כתיבה.', tags: 'חלל אסטרונומיה שנת אור שביל החלב גלקסיה מערכת השמש'},
};
// Lessons that open for everyone with a link: no class, no names, nothing recorded.
const OPEN = [{num: 24, id: 'no-motor', title: 'בלי מנוע: רכבת הרים ושימור אנרגיה', subject: 'פיזיקה', grade: 'ט׳ ומעלה', path: 'l/no-motor/', classes: [], codes: [], open: true}];

export const GRADES = [
	{id: 7, name: 'ז׳'}, {id: 8, name: 'ח׳'}, {id: 9, name: 'ט׳'}, {id: 10, name: 'י׳'}, {id: 11, name: 'י״א'}, {id: 12, name: 'י״ב'},
];
// 'י״ב · 5 יח"ל' → 12; a class title ('ח׳ משולב מקיף ט׳', 'ז׳6') works too.
export const gradeOf = (text) => {
	const t = String(text ?? '').replace(/["”]/g, '״').replace(/['’]/g, '׳').trim();
	return t.startsWith('י״ב') ? 12 : t.startsWith('י״א') ? 11 : {'ז': 7, 'ח': 8, 'ט': 9, 'י': 10}[t[0]] ?? 0;
};
export const gradeName = (id) => GRADES.find((g) => g.id === id)?.name ?? '';

export const LIBRARY = [...LESSONS, ...OPEN].map((l) => {
	const m = META[l.id] ?? {};
	return {...l, min: m.min ?? l.minutes ?? null, real: !!m.real, about: m.about ?? '', tags: m.tags ?? '', gradeId: gradeOf(l.grade), up: /ומעלה/.test(l.grade)};
}).sort((a, b) => a.num - b.num);
export const byId = (id) => LIBRARY.find((l) => l.id === id);
export const timeText = (l) => (l.min ? (l.min < 5 ? `${l.min} דק׳` : `כ־${l.min} דק׳`) : 'זמן לא ידוע');

// Search: ignores quotes, dashes and case; every typed word must appear somewhere.
const norm = (t) => String(t ?? '').toLowerCase().replace(/["'׳״‘’“”.,:·־\-–=]/g, '');
export function search(q) {
	const GRADE_WORD = {'ז': 7, 'ח': 8, 'ט': 9, 'י': 10, 'יא': 11, 'יב': 12};
	const words = String(q ?? '').split(/\s+/).map(norm).filter((w) => w && w !== 'כיתה' && w !== 'לכיתה');
	if (!words.length) return LIBRARY;
	const has = (l, w) => GRADE_WORD[w] ? l.gradeId === GRADE_WORD[w] : /^\d+$/.test(w) ? String(l.num) === w : l.hay.includes(w);
	const hits = LIBRARY.filter((l) => words.every((w) => has(l, w)));
	const inTitle = (l) => (words.every((w) => norm(l.title).includes(w)) ? 0 : 1);
	return hits.sort((a, b) => inTitle(a) - inTitle(b) || a.num - b.num);
}
for (const l of LIBRARY) l.hay = norm(`${l.title} ${l.subject} ${l.about} ${l.tags}`);
