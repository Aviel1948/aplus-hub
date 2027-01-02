// The demo's "server": what must survive a page change and a sign-out (secrets, heroes, names added). This browser only.
const KEY = 'ahub:demo-server';
export function demoStore(change) { let d = {}; try { d = JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch {} if (change) { change(d); try { localStorage.setItem(KEY, JSON.stringify(d)); } catch {} } return d; }
