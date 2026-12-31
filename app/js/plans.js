// The lesson plans that sit next to each lesson (teacher only). A new plan: put the PDF in
// t/4e9dcf9c89e0/<lesson-id>/, render its pages (pdftoppm -r 140 -jpeg plan.pdf plan-p) and add it here.
// Each part is shown in /app/teacher/plan/ as page images: same tab, a back button, print and share that work on phones.
const D = 't/4e9dcf9c89e0/';
const part = (id, file, title, pages) => ({title, pdf: `${D}${id}/${file}.pdf`, pages: Array.from({length: pages}, (_, i) => `${D}${id}/${file}-p-${i + 1}.jpg`)});
export const PLANS = {
	'line-equation': [part('line-equation', 'plan', 'מערך שיעור', 3)],
	'newton-3': [part('newton-3', 'plan', 'מערך שיעור', 4)],
	'equipotential': [part('equipotential', 'plan', 'מערך שיעור', 2)],
	'coulomb': [part('coulomb', 'plan', 'מערך שיעור', 8)],
	'circuit': [part('circuit', 'plan', 'מערך שיעור', 7)],
	'newton-3b': [part('newton-3b', 'plan', 'מערך שיעור', 4)],
	'current-world': [part('current-world', 'open', 'מערך שיעור · לפני הלומדה', 9), part('current-world', 'close', 'מערך שיעור · אחרי הלומדה', 8), part('current-world', 'worksheet', 'דף עבודה לתלמידים', 4), part('current-world', 'answers', 'פתרונות לדף העבודה', 3)],
	'coulomb-world': [part('coulomb-world', 'open', 'לוח הפתיחה', 4), part('coulomb-world', 'close', 'לוח הסגירה', 4)],
	'motion-world': [part('motion-world', 'open', 'לוח הפתיחה', 4), part('motion-world', 'close', 'לוח הסגירה', 4)],
	'colony-landing': [part('colony-landing', 'open', 'לוח הפתיחה', 4), part('colony-landing', 'close', 'לוח הסגירה', 4)],
	'race-world': [part('race-world', 'open', 'לוח הפתיחה', 4), part('race-world', 'close', 'לוח הסגירה', 4)],
	'star-world': [part('star-world', 'open', 'מערך שיעור · לפני הלומדה', 9), part('star-world', 'close', 'מערך שיעור · אחרי הלומדה', 8), part('star-world', 'worksheet', 'דף עבודה לתלמידים', 3), part('star-world', 'answers', 'פתרונות לדף העבודה', 2)],
	'lightning-world': [part('lightning-world', 'open', 'מערך שיעור · לפני הלומדה', 10), part('lightning-world', 'close', 'מערך שיעור · אחרי הלומדה', 8), part('lightning-world', 'worksheet', 'דף עבודה לתלמידים', 3), part('lightning-world', 'answers', 'פתרונות לדף העבודה', 3)],
	'drop-world': [part('drop-world', 'open', 'מערך שיעור · לפני הלומדה', 6), part('drop-world', 'close', 'מערך שיעור · אחרי הלומדה', 7), part('drop-world', 'worksheet', 'דף עבודה לתלמידים', 3), part('drop-world', 'answers', 'פתרונות לדף העבודה', 2)],
	'wormhole-world': [part('wormhole-world', 'open', 'מערך שיעור · לפני הלומדה', 4), part('wormhole-world', 'close', 'מערך שיעור · אחרי הלומדה', 6), part('wormhole-world', 'worksheet', 'דף עבודה לתלמידים', 2), part('wormhole-world', 'answers', 'פתרונות לדף העבודה', 2)],
	'steady-motion': [part('steady-motion', 'guide', 'מדריך למורה ותשובות', 5), part('steady-motion', 'open', 'לוח הפתיחה', 7), part('steady-motion', 'close', 'לוח הסגירה', 6)],
};
export const planUrl = (id, i = 0) => `plan/?l=${encodeURIComponent(id)}&p=${i}`;
