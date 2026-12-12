// Roi fills these two after creating the Supabase project. Empty → every screen runs on demo data.
// The anon key is public by design (RLS protects the data); never put the service_role key here.
export const SUPABASE_URL = '';
export const SUPABASE_ANON_KEY = '';
// Teachers log in with a name; Supabase Auth needs an email. The login screen sends
// <username>@<TEACHER_EMAIL_DOMAIN>. (Gap G4: or ask teachers for their real email.)
export const TEACHER_EMAIL_DOMAIN = 'teachers.aplus-hub.app';
// The public address of the site (QR codes and links point here).
export const SITE = 'https://aviel1948.github.io/aplus-hub/';
