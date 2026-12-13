// The lesson plans that sit next to each lesson (teacher only). A new plan: put the PDF in
// t/4e9dcf9c89e0/<lesson-id>/ and add it here. `print` is a page to print; without it the PDF is printed.
const D = 't/4e9dcf9c89e0/';
export const PLANS = {
	'line-equation': [{title: 'מערך שיעור', pdf: `${D}line-equation/plan.pdf`}],
	'newton-3': [{title: 'מערך שיעור', pdf: `${D}newton-3/plan.pdf`}],
	'equipotential': [{title: 'מערך שיעור', pdf: `${D}equipotential/plan.pdf`}],
	'coulomb': [{title: 'מערך שיעור', pdf: `${D}coulomb/plan.pdf`}],
	'circuit': [{title: 'מערך שיעור', pdf: `${D}circuit/plan.pdf`}],
	'newton-3b': [{title: 'מערך שיעור', pdf: `${D}newton-3b/plan.pdf`}],
	'current-world': [
		{title: 'לוח הפתיחה', pdf: `${D}current-world/open.pdf`, print: `${D}current-world/open.html`},
		{title: 'לוח הסגירה', pdf: `${D}current-world/close.pdf`, print: `${D}current-world/close.html`},
	],
};
