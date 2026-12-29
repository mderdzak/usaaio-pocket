/** Settings you may want to edit. Only PUBLIC values belong in this file. */

/** The first date that has a Daily Set. History goes back to this day. */
export const LAUNCH_DATE = '2026-12-29'
export const EXAM_DATE = '2027-02-19'

/**
 * The Supabase project. Both values are public and safe to publish: the security rules in supabase/migrations protect the data.
 * NEVER put a key that starts with sb_secret_ or a service_role key here.
 */
export const SUPABASE_URL: string = import.meta.env.VITE_SUPABASE_URL || 'https://urrpgihozgbvsuibmrvs.supabase.co'
export const SUPABASE_KEY: string = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_PqCQPmNhwzbKcOVpoNU3JA_oncpBCjW'

/** Internal address used because Supabase expects an email. ".invalid" can never receive mail (RFC 2606). */
export const LOGIN_DOMAIN = 'users.usaaio-pocket.invalid'
