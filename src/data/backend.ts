import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { LOGIN_DOMAIN } from '../config/app'

export interface Me { id: string; username: string; needsCode?: boolean }
export type Fail = { error: string; seconds?: number; left?: number }
export type Res<T> = { ok: T } | Fail
export const failed = (r: Res<unknown>): r is Fail => 'error' in r

export const USERNAME = /^[A-Za-z0-9_]{3,20}$/
export const MIN_PASSWORD = 8
/** Supabase wants an email, so a username becomes an internal address that can never receive mail. It is never shown. */
const address = (username: string) => `${username.trim().toLowerCase()}@${LOGIN_DOMAIN}`
const OFFLINE = 'You seem to be offline. Connect to the internet and try again.'
const SERVER = 'Something went wrong on the server. Please try again in a minute.'
const minutes = (s?: number) => { const m = Math.max(1, Math.ceil((s ?? 60) / 60)); return `${m} ${m === 1 ? 'minute' : 'minutes'}` }

export interface KeyStore { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }
const ME = 'aio.me', AUTH = 'aio.auth'

/** Everything that talks to Supabase about the account. Passwords go straight to Supabase and are never kept. */
export class Backend {
  readonly db: SupabaseClient
  private url: string
  private key: string
  private store: KeyStore
  constructor(url: string, key: string, store: KeyStore) {
    this.url = url; this.key = key; this.store = store
    this.db = createClient(url, key, { auth: { storageKey: AUTH, storage: store, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } })
  }
  /** Who is signed in on this device. Kept apart from the session, so it also works offline. */
  me(): Me | null { try { return JSON.parse(this.store.getItem(ME) ?? 'null') } catch { return null } }
  setMe(m: Me | null) { try { if (m) this.store.setItem(ME, JSON.stringify(m)); else this.store.removeItem(ME) } catch { /* private mode */ } }

  private explain(e: { code?: string; status?: number; message?: string; name?: string }): Fail {
    if (e.name === 'AuthRetryableFetchError' || !e.status || e.status === 0) return { error: OFFLINE }
    if (e.code === 'user_already_exists' || e.code === 'email_exists') return { error: 'That username is taken. Try another one.' }
    if (e.code === 'invalid_credentials') return { error: 'Wrong username or password.' }
    if (e.code === 'weak_password') return { error: 'That password is too weak. Use at least 8 characters.' }
    if (e.code === 'same_password') return { error: 'The new password must be different from the old one.' }
    if (e.code === 'email_not_confirmed') return { error: 'The app is not fully set up yet: email confirmation is still on in Supabase.' }
    if (e.code === 'signup_disabled') return { error: 'New accounts are turned off right now.' }
    if (e.status === 429) return { error: 'Too many tries. Wait a few minutes and try again.' }
    return { error: SERVER }
  }
  private async fn(body: Record<string, string>, token?: string): Promise<Res<Record<string, string>>> {
    let r: Response
    try {
      r = await fetch(`${this.url}/functions/v1/account`, { method: 'POST', headers: { apikey: this.key, 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) })
    } catch { return { error: OFFLINE } }
    const x = await r.json().catch(() => ({}))
    if (r.ok) return { ok: x }
    const say: Record<string, string> = {
      locked: `Too many wrong tries. Wait ${minutes(x.seconds)} and try again.`,
      wrong: `Username or recovery code is wrong.${typeof x.left === 'number' ? ` ${x.left} ${x.left === 1 ? 'try' : 'tries'} left.` : ''}`,
      password: 'Use a password with 8 to 72 characters.', sign_in_again: 'Enter your password again.', signed_out: 'Please log in again.',
    }
    return { error: say[x.error] ?? SERVER, seconds: x.seconds, left: x.left }
  }

  async signUp(username: string, password: string): Promise<Res<Me>> {
    username = username.trim()
    if (!USERNAME.test(username)) return { error: 'Use 3 to 20 letters, numbers or underscores for the username.' }
    if (password.length < MIN_PASSWORD) return { error: 'Use at least 8 characters for the password.' }
    const { data, error } = await this.db.auth.signUp({ email: address(username), password, options: { data: { username } } })
    if (error) return this.explain(error)
    if (!data.session || !data.user) return { error: 'The app is not fully set up yet: email confirmation is still on in Supabase.' }
    const me: Me = { id: data.user.id, username, needsCode: true }
    this.setMe(me)
    return { ok: me }
  }
  async logIn(username: string, password: string): Promise<Res<Me>> {
    username = username.trim()
    if (!USERNAME.test(username)) return { error: 'Wrong username or password.' }
    const { data, error } = await this.db.auth.signInWithPassword({ email: address(username), password })
    if (error) return this.explain(error)
    const old = this.me(), me: Me = { id: data.user.id, username: String(data.user.user_metadata?.username ?? username) }
    if (old?.id === me.id && old.needsCode) me.needsCode = true
    this.setMe(me)
    return { ok: me }
  }
  /** Makes a new recovery code. Give the password, unless the person signed in a moment ago. */
  async newCode(password?: string): Promise<Res<string>> {
    const t = await this.fresh(password)
    if (failed(t)) return t
    const r = await this.fn({ action: 'code' }, t.ok)
    if (failed(r)) return r
    const me = this.me(); if (me) this.setMe({ id: me.id, username: me.username })
    return { ok: r.ok.code }
  }
  /** Sets a new password with the recovery code. Returns the next code. */
  async reset(username: string, code: string, password: string): Promise<Res<string>> {
    const r = await this.fn({ action: 'reset', username: username.trim(), code, password })
    return failed(r) ? r : { ok: r.ok.code }
  }
  async changePassword(current: string, next: string): Promise<Res<true>> {
    if (next.length < MIN_PASSWORD) return { error: 'Use at least 8 characters for the new password.' }
    const t = await this.fresh(current)
    if (failed(t)) return t
    const { error } = await this.db.auth.updateUser({ password: next })
    if (error) return this.explain(error)
    await this.db.auth.signOut({ scope: 'others' }).catch(() => {})
    return { ok: true }
  }
  async deleteAccount(password: string): Promise<Res<true>> {
    const t = await this.fresh(password)
    if (failed(t)) return t
    const r = await this.fn({ action: 'delete' }, t.ok)
    return failed(r) ? r : { ok: true }
  }
  private async fresh(password?: string): Promise<Res<string>> {
    const me = this.me()
    if (!me) return { error: 'Please log in again.' }
    if (password !== undefined) {
      const { data, error } = await this.db.auth.signInWithPassword({ email: address(me.username), password })
      if (error) { const x = this.explain(error); return x.error === 'Wrong username or password.' ? { error: 'That password is not right.' } : x }
      return { ok: data.session.access_token }
    }
    const { data } = await this.db.auth.getSession()
    return data.session ? { ok: data.session.access_token } : { error: 'Please log in again.' }
  }
  /** Forgets the person on this device, also without internet. */
  async logOut(): Promise<void> {
    await Promise.race([this.db.auth.signOut({ scope: 'local' }).catch(() => {}), new Promise(r => setTimeout(r, 2500))])
    this.setMe(null)
    try { this.store.removeItem(AUTH) } catch { /* private mode */ }
  }
}
