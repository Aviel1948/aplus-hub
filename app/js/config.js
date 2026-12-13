// The Supabase project (EU). The publishable key is public by design: the database allows only its
// own api.* calls, and RLS protects every row. Never put a secret or service key here.
export const SUPABASE_URL = 'https://renewkjdqwrrkdskkfxm.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_etd3bxAWtZWAsHm_RKMQ1A_tsdieuyh';
// Teachers log in with a name; Supabase Auth needs an email. The login screen sends
// <username>@<TEACHER_EMAIL_DOMAIN>, or the email itself when the teacher types one.
export const TEACHER_EMAIL_DOMAIN = 'teachers.aplus-hub.app';
// The public address of the site (QR codes and links point here).
// The site's root, from where this file is served (Cloudflare or GitHub Pages), so QR codes and join links match.
export const SITE = new URL('../../', import.meta.url).href;
