import 'fake-indexeddb/auto'
import { execSync } from 'node:child_process'
import { createClient } from '@supabase/supabase-js'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Backend, failed, type KeyStore } from '../../src/data/backend'
import { Store } from '../../src/data/store'
import { dbName } from '../../src/data/local'
import { derive, dayRec } from '../../src/core/derive'
import { buildSet } from '../../src/core/daily'
import { formulaState } from '../../src/core/groups'
import type { AnswerP } from '../../src/core/events'

/**
 * Runs against a real Supabase. By default the local one (npx supabase start).
 * For your own project: SUPABASE_TEST_URL and SUPABASE_TEST_KEY (the publishable key). It makes test accounts and deletes them.
 */
let url = process.env.SUPABASE_TEST_URL ?? '', key = process.env.SUPABASE_TEST_KEY ?? ''
if (!url) { const s = JSON.parse(execSync('npx supabase status -o json', { stdio: ['ignore', 'pipe', 'ignore'] }).toString()); url = s.API_URL; key = s.PUBLISHABLE_KEY }
const mem = (): KeyStore => { const m = new Map<string, string>(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: k => void m.delete(k) } }
const phone = () => new Backend(url, key, mem())
const tag = Math.random().toString(36).slice(2, 8), name = (s: string) => `T_${s}_${tag}`
const PW = 'correct-horse-9', made: [string, () => string][] = []
const good = <T,>(r: { ok: T } | { error: string }): T => { if ('error' in r) throw new Error(r.error); return r.ok }
async function account(n: string) { const b = phone(), me = good(await b.signUp(name(n), PW)); let pw = PW; made.push([name(n), () => pw]); return { b, me, code: good(await b.newCode()), setPw: (p: string) => { pw = p } } }
const ans = (p: Partial<AnswerP> = {}): AnswerP => ({ key: 'dot.1', sub: 'dot', d: 1, seed: 's', ok: true, guess: false, help: false, mistake: null, ms: 1000, ans: 1, src: 'mixed', sess: 'x', i: 0, ...p })
const raw = (path: string, init: RequestInit = {}, token?: string) => fetch(url + path, { ...init, headers: { apikey: key, 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...init.headers } })
const token = async (b: Backend) => (await b.db.auth.getSession()).data.session!.access_token

let A: Awaited<ReturnType<typeof account>>, B: typeof A
beforeAll(async () => { A = await account('a'); B = await account('b') })
afterAll(async () => { await Promise.all(made.map(async ([n, pw]) => { const b = phone(); if (!failed(await b.logIn(n, pw()))) good(await b.deleteAccount(pw())) })) }, 60000)

describe('sign up and log in', () => {
  it('a taken username is refused clearly, in any letter case', async () => {
    for (const n of [name('a'), name('a').toUpperCase(), name('a').toLowerCase()]) expect(await phone().signUp(n, PW)).toEqual({ error: 'That username is taken. Try another one.' })
  })
  it('bad usernames and short passwords are refused', async () => {
    for (const n of ['ab', 'a'.repeat(21), 'has space', 'a-b-c', 'é_name', 'x@y.com']) expect(failed(await phone().signUp(n, PW)), n).toBe(true)
    expect(failed(await phone().signUp(name('z'), 'short'))).toBe(true)
  })
  it('logs in with any letter case, and shows the name as typed at sign up', async () => {
    const b = phone(); expect(good(await b.logIn(name('a').toUpperCase(), PW)).username).toBe(name('a'))
    expect(await phone().logIn(name('a'), 'wrong-password')).toEqual({ error: 'Wrong username or password.' })
    expect(await phone().logIn(name('nobody'), PW)).toEqual({ error: 'Wrong username or password.' })
  })
  it('the database refuses real email addresses and address changes', async () => {
    const c = createClient(url, key, { auth: { persistSession: false } })
    expect((await c.auth.signUp({ email: `real_${tag}@example.com`, password: PW })).error).toBeTruthy()
    expect((await c.auth.signUp({ email: `ab@users.usaaio-pocket.invalid`, password: PW })).error).toBeTruthy()
    const b = phone(); await b.logIn(name('a'), PW)
    expect((await b.db.auth.updateUser({ email: `real_${tag}@example.com` })).error).toBeTruthy()
    good(await phone().logIn(name('a'), PW))
  })
})

describe('nobody can touch the data of someone else', () => {
  const id = crypto.randomUUID()
  beforeAll(async () => { const r = await A.b.db.from('events').insert({ user_id: A.me.id, id, at: 1, day: '2027-01-01', kind: 'answer', p: ans() }); expect(r.error).toBeNull() })
  it('B cannot read, change, delete or add rows for A through the API', async () => {
    const db = B.b.db
    expect((await db.from('events').select('*')).data).toEqual([])
    expect((await db.from('events').select('*').eq('user_id', A.me.id)).data).toEqual([])
    expect((await db.from('profiles').select('*')).data!.map(p => p.user_id)).toEqual([B.me.id])
    expect((await db.from('events').insert({ user_id: A.me.id, id: crypto.randomUUID(), at: 1, day: '2027-01-01', kind: 'answer', p: {} })).error).toBeTruthy()
    expect((await db.from('events').upsert({ user_id: A.me.id, id, at: 9, day: '2027-01-01', kind: 'reset', p: {} })).error).toBeTruthy()
    expect((await db.from('events').update({ at: 5 }).eq('id', id)).error).toBeTruthy()
    await db.from('events').delete().eq('id', id)
    expect((await db.from('profiles').update({ username: 'hacked' }).eq('user_id', A.me.id)).error).toBeTruthy()
    expect((await db.from('profiles').delete().eq('user_id', A.me.id)).error).toBeTruthy()
    const mine = await A.b.db.from('events').select('id,at,kind').eq('id', id); expect(mine.data).toEqual([{ id, at: 1, kind: 'answer' }])
    expect((await A.b.db.from('profiles').select('username')).data).toEqual([{ username: name('a') }])
  })
  it('without signing in nothing is readable or writable', async () => {
    for (const t of ['profiles', 'events', 'recovery_codes', 'recovery_attempts']) { const r = await raw(`/rest/v1/${t}?select=*`); expect(r.status, t).toBeGreaterThanOrEqual(400) }
    expect((await raw('/rest/v1/events', { method: 'POST', body: JSON.stringify({ user_id: A.me.id, id: crypto.randomUUID(), at: 1, day: '2027-01-01', kind: 'reset', p: {} }) })).status).toBeGreaterThanOrEqual(400)
  })
  it('recovery codes and the server helper are closed to signed in people', async () => {
    const t = await token(B.b)
    for (const x of ['recovery_codes', 'recovery_attempts']) expect((await raw(`/rest/v1/${x}?select=*`, {}, t)).status, x).toBeGreaterThanOrEqual(400)
    for (const tk of [t, undefined]) expect((await raw('/rest/v1/rpc/redeem_recovery', { method: 'POST', body: JSON.stringify({ p_name: name('a').toLowerCase(), p_hash: 'a'.repeat(64), p_new: 'b'.repeat(64) }) }, tk)).status).toBeGreaterThanOrEqual(400)
    for (const p of ['/auth/v1/admin/users', `/auth/v1/admin/users/${A.me.id}`]) expect((await raw(p, {}, t)).status).toBeGreaterThanOrEqual(400)
  })
  it('the server function does nothing without a valid session', async () => {
    for (const action of ['code', 'delete']) for (const tk of [undefined, key, 'a.b.c']) expect((await raw('/functions/v1/account', { method: 'POST', body: JSON.stringify({ action, user_id: A.me.id }) }, tk)).status, action).toBe(401)
    good(await phone().logIn(name('a'), PW))
  })
})

describe('recovery code', () => {
  it('wrong code fails, right code works once and gives a new one', async () => {
    const x = await account('rec'), n = name('rec'), old = phone(); good(await old.logIn(n, PW))
    expect(x.code).toMatch(/^([2-9A-HJ-NP-Z]{4}-){4}[2-9A-HJ-NP-Z]{4}$/)
    expect(await phone().reset(n, 'AAAA-BBBB-CCCC-DDDD-EEEE', 'new-password-1')).toMatchObject({ left: 4 })
    good(await phone().logIn(n, PW))
    expect(failed(await phone().reset(n, x.code, 'short'))).toBe(true) // does not use up the code
    const next = good(await phone().reset(n.toUpperCase(), x.code.toLowerCase().replaceAll('-', ' '), 'new-password-1')); x.setPw('new-password-1')
    expect(next).not.toBe(x.code)
    expect(failed(await phone().logIn(n, PW))).toBe(true); good(await phone().logIn(n, 'new-password-1'))
    expect((await old.db.auth.refreshSession()).error, 'other devices are signed out').toBeTruthy()
    expect(failed(await phone().reset(n, x.code, 'new-password-2')), 'used code').toBe(true)
    const last = good(await phone().reset(n, next, 'new-password-3')); x.setPw('new-password-3')
    const b = phone(); good(await b.logIn(n, 'new-password-3'))
    expect(await b.newCode('not my password')).toEqual({ error: 'That password is not right.' })
    good(await b.newCode('new-password-3')); expect(failed(await phone().reset(n, last, 'new-password-4')), 'replaced code').toBe(true)
  })
  it('5 wrong tries lock it, even for the right code, and unknown names look the same', async () => {
    const x = await account('lock'), n = name('lock')
    for (const who of [n, name('ghost')]) {
      const seen = []; for (let i = 0; i < 6; i++) seen.push(await phone().reset(who, 'WRONG', 'new-password-1') as { left?: number; seconds?: number })
      expect(seen.slice(0, 4).map(s => s.left)).toEqual([4, 3, 2, 1]); expect(seen[4].seconds).toBe(900); expect(seen[5].seconds).toBeGreaterThan(800)
    }
    expect(await phone().reset(n, x.code, 'new-password-1')).toMatchObject({ error: 'Too many wrong tries. Wait 15 minutes and try again.' }); good(await phone().logIn(n, PW))
  })
  it('tries at the same moment cannot get around the limit', async () => {
    await account('race'); const r = await Promise.all(Array.from({ length: 12 }, () => phone().reset(name('race'), 'WRONG', 'new-password-1')))
    expect(r.filter(z => failed(z) && typeof z.left === 'number').length).toBe(4)
  })
  it('change password needs the current one', async () => {
    const x = await account('chg'); expect(await x.b.changePassword('nope-nope', 'another-pass-1')).toEqual({ error: 'That password is not right.' })
    good(await x.b.changePassword(PW, 'another-pass-1')); x.setPw('another-pass-1'); expect(failed(await phone().logIn(name('chg'), PW))).toBe(true); good(await phone().logIn(name('chg'), 'another-pass-1'))
  })
})

describe('sync', () => {
  const online = (v: boolean) => Object.defineProperty(globalThis.navigator, 'onLine', { value: v, configurable: true })
  // Two devices in one test process share the fake IndexedDB, so each one gets its own database name.
  const device = async (n: string, dev: string) => { const b = phone(), me = good(await b.logIn(name(n), PW)), s = new Store(me.id, b); Object.assign(s.local, { user: `${me.id}-${dev}` }); await s.open(); return { b, s } }
  it('answers given offline are kept through a restart, then sync, and merge from two devices', async () => {
    await account('sync'); const p = await device('sync', '1'), q = await device('sync', '2')
    online(false)
    for (let i = 0; i < 6; i++) p.s.add({ kind: 'answer', p: ans({ i, sess: 'p' }) })
    for (let i = 0; i < 4; i++) q.s.add({ kind: 'answer', p: ans({ i, sess: 'q', key: 'dot.2' }) })
    await p.s.sync(); expect(p.s.state).toBe('waiting'); expect(p.s.pending).toBe(6)
    await new Promise(r => setTimeout(r, 50)); p.s.close()
    const p2 = new Store(p.s.user, p.b); Object.assign(p2.local, { user: p.s.local.user }); await p2.open(); expect(p2.pending).toBe(6)
    online(true)
    await p2.sync(); await q.s.sync(); await p2.sync(); await q.s.sync()
    expect([p2.state, q.s.state, p2.pending, q.s.pending]).toEqual(['synced', 'synced', 0, 0])
    expect(p2.events.size).toBe(10); expect(derive(p2.events.values(), '2027-01-08')).toEqual(derive(q.s.events.values(), '2027-01-08'))
    expect((await p.b.db.from('events').select('id')).data!.length).toBe(10)
    p2.close(); q.s.close()
  })
  it('the same Daily Set done on both devices: finished first counts', async () => {
    await account('both'); const p = await device('both', '1'), q = await device('both', '2'), set = buildSet('2027-01-05')
    online(false)
    const play = (s: Store, run: string, start: number, end: number, score: number) => { s.now = () => new Date(2027, 0, 5, 10, start).getTime(); s.add({ kind: 'set_start', p: { run, redo: false, set } }); set.main.forEach((x, i) => s.add({ kind: 'answer', p: ans({ key: x.key, sub: x.sub, d: x.d, src: 'daily', sess: run, i, ok: i < score }) })); s.now = () => new Date(2027, 0, 5, 10, end).getTime(); s.add({ kind: 'set_finish', p: { run, date: set.date, score, ms: 1 } }) }
    play(p.s, 'P', 0, 30, 9); play(q.s, 'Q', 5, 15, 6)
    online(true); await p.s.sync(); await q.s.sync(); await p.s.sync()
    for (const s of [p.s, q.s]) { const x = derive(s.events.values(), '2027-01-05'), r = dayRec(x, '2027-01-05', '2027-01-05'); expect(r.first!.run).toBe('Q'); expect(r.first!.finish!.score).toBe(6); expect(r.redos.length).toBe(1); expect(x.answers.length).toBe(10); expect(x.streak).toBe(1); expect(r.first!.set).toEqual(JSON.parse(JSON.stringify(set))) }
    p.s.close(); q.s.close()
  })
  it('Formula Groups: done offline on two phones, synced twice, counted once, and closed to other people', async () => {
    const acc = await account('fg'), p = await device('fg', '1'), q = await device('fg', '2')
    online(false)
    const play = (s: Store, sess: string, group: number, ids: string[], miss: string) => {
      ids.forEach((c, i) => s.add({ kind: 'session', p: { src: 'formula', sess, label: c, n: 1, right: c === miss ? 0 : 1, ms: 1, f: { t: 'concept', i, c, recall: 'all', ok: c !== miss, v: 0, seed: 'x', sig: i, given: ['1'] } } }))
      s.add({ kind: 'session', p: { src: 'formula', sess, label: `Formula Group ${group}`, n: 4, right: 3, ms: 4, f: { t: 'end', group, counts: true } } })
    }
    play(p.s, 'P', 3, ['variance', 'binomial', 'map', 'hoeffding'], 'map'); await new Promise(r => setTimeout(r, 10)); play(q.s, 'Q', 1, ['projection', 'directional', 'descent', 'lagrange'], '')
    await p.s.sync(); expect(p.s.pending).toBe(5)
    online(true); for (let i = 0; i < 2; i++) { await p.s.sync(); await q.s.sync() } await p.s.sync()
    const rows = (await p.b.db.from('events').select('id,kind')).data!; expect(rows.length).toBe(10); expect(new Set(rows.map(r => r.kind))).toEqual(new Set(['session']))
    const [x, y] = [p.s, q.s].map(s => { const d = derive(s.events.values(), '2030-01-01'); expect(d.sessions).toEqual([]); expect(d.answers).toEqual([]); return formulaState(d.formula, d.settings, '2030-01-01') })
    expect(x).toEqual(y); expect(x.done!.group).toBe(1); expect(x.next).toMatchObject({ group: 2, extra: ['map'] })
    expect((await B.b.db.from('events').select('id').eq('user_id', acc.me.id)).data).toEqual([])
    expect((await raw('/rest/v1/events', { method: 'POST', body: JSON.stringify({ user_id: acc.me.id, id: crypto.randomUUID(), at: 1, day: '2027-01-01', kind: 'session', p: {} }) }, await token(B.b))).status).toBe(403)
    await p.s.reset(); await q.s.sync(); for (const s of [p.s, q.s]) expect(derive(s.events.values(), '2030-01-01').formula).toEqual([])
    p.s.close(); q.s.close()
  })
  it('one bad event does not block the others, and more than one page syncs', async () => {
    await account('many'); const p = await device('many', '1'), q = await device('many', '2')
    p.s.add({ kind: 'answer', p: ans({ seed: Array.from({ length: 9000 }, () => Math.random().toString(36)).join('') }) })
    for (let i = 0; i < 620; i++) p.s.add({ kind: 'answer', p: ans({ i }) })
    await p.s.sync(); expect(p.s.pending).toBe(1); await q.s.sync(); expect(q.s.events.size).toBe(620); p.s.close(); q.s.close()
  })
  it('reset clears the account and other devices follow', async () => {
    await account('rst'); const p = await device('rst', '1'), q = await device('rst', '2')
    p.s.add({ kind: 'settings', p: { k: 'theme', v: 'dark' } }); p.s.add({ kind: 'answer', p: ans() }); await p.s.sync(); await q.s.sync()
    online(false); q.s.add({ kind: 'answer', p: ans({ i: 1 }) }); online(true); await new Promise(r => setTimeout(r, 20))
    await p.s.reset(); p.s.add({ kind: 'answer', p: ans({ key: 'dot.3' }) }); await new Promise(r => setTimeout(r, 5)); await p.s.sync(); await q.s.sync(); await p.s.sync()
    for (const s of [p.s, q.s]) { const x = derive(s.events.values(), '2027-01-08'); expect(x.answers.map(a => a.p.key)).toEqual(['dot.3']); expect(x.settings.theme).toBe('dark') }
    p.s.close(); q.s.close()
  })
  it('a session that ended asks for a new log in and keeps the answers', async () => {
    const x = await account('end'), s = new Store(x.me.id, x.b); await s.open(); s.add({ kind: 'answer', p: ans() })
    await x.b.db.auth.signOut({ scope: 'local' }); await s.sync(); expect(s.state).toBe('signin'); expect(s.pending).toBe(1)
    good(await x.b.logIn(name('end'), PW)); await s.sync(); expect(s.state).toBe('synced'); s.close()
  })
  it('logging out removes the data, so the next person on the device sees nothing', async () => {
    const x = await account('out'), s = new Store(x.me.id, x.b); await s.open(); s.add({ kind: 'answer', p: ans() }); await s.sync()
    await x.b.logOut(); await s.wipe()
    expect(x.b.me()).toBeNull(); expect((await indexedDB.databases()).map(d => d.name)).not.toContain(dbName(x.me.id))
    const me = good(await x.b.logIn(name('b'), PW)), t = new Store(me.id, x.b); await t.open(); await t.sync(); expect(t.events.size).toBe(0); t.close()
    const again = new Store(x.me.id, x.b); await again.open(); await again.sync(); expect(again.state, 'wrong session never syncs').toBe('signin'); expect(again.events.size).toBe(0); again.close()
  })
})

describe('deleting an account', () => {
  it('needs the password, removes login and data, frees the username, and leaves others alone', async () => {
    const x = await account('del'), n = name('del'); await x.b.db.from('events').insert({ user_id: x.me.id, id: crypto.randomUUID(), at: 1, day: '2027-01-01', kind: 'reset', p: {} })
    const t = await token(x.b)
    expect(await x.b.deleteAccount('wrong-password')).toEqual({ error: 'That password is not right.' }); good(await phone().logIn(n, PW))
    good(await x.b.deleteAccount(PW))
    expect(failed(await phone().logIn(n, PW))).toBe(true)
    const r = await raw('/rest/v1/events?select=*', {}, t); expect(r.ok ? await r.json() : []).toEqual([])
    expect(failed(await phone().reset(n, x.code, 'new-password-1'))).toBe(true)
    const y = phone(); const me = good(await y.signUp(n, PW)); expect((await y.db.from('events').select('*')).data).toEqual([]); expect(me.id).not.toBe(x.me.id)
    expect((await A.b.db.from('events').select('id')).data!.length).toBe(1)
  })
})
