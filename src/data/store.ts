import { localDay } from '../core/dates'
import type { Ev } from '../core/events'
import type { FSession } from '../core/groups'
import type { Session } from '../core/session'
import type { Backend } from './backend'
import { LocalDb } from './local'

export type SyncState = 'synced' | 'waiting' | 'syncing' | 'signin'
type NewEv = Ev extends infer E ? (E extends Ev ? Pick<E, 'kind' | 'p'> : never) : never
const online = () => typeof navigator === 'undefined' || navigator.onLine !== false

/** The progress of the signed in person: saved on the device first, then synced to the account. */
export class Store {
  events = new Map<string, Ev>()
  session: Session | null = null
  /** The open Formula Groups session. Kept apart, so it never touches an open practice session. */
  formula: FSession | null = null
  state: SyncState = 'waiting'
  private unsynced = new Set<string>()
  private stuck = new Set<string>()
  private cursor = 0
  private subs = new Set<() => void>()
  private running: Promise<void> | null = null
  private timer: ReturnType<typeof setTimeout> | undefined
  private closed = false
  /** Changes whenever the screens should update. */
  version = 0
  readonly local: LocalDb
  readonly user: string
  private api: Backend
  now: () => number = () => Date.now()

  constructor(user: string, api: Backend) { this.user = user; this.api = api; this.local = new LocalDb(user, () => this.changed()) }
  subscribe = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f) } }
  getVersion = () => this.version
  private changed() { this.version++; for (const f of this.subs) f() }
  get pending() { return this.unsynced.size }

  async open(): Promise<void> {
    await this.local.open()
    await this.reload()
    this.cursor = (await this.local.get<number>('cursor')) ?? 0
    this.session = (await this.local.get<Session>('session')) ?? null
    this.formula = (await this.local.get<FSession>('formula')) ?? null
    this.changed()
  }
  /** Reads events that another tab may have added. */
  private async reload() {
    for (const r of await this.local.load()) { if (!this.events.has(r.id)) { this.events.set(r.id, r.ev); if (!r.synced) this.unsynced.add(r.id) } }
  }
  /** Saves something the person did. The screen updates at once, storage and syncing follow. */
  add(e: NewEv): Ev {
    const at = this.now(), ev = { id: crypto.randomUUID(), at, day: localDay(new Date(at)), ...e } as Ev
    this.events.set(ev.id, ev); this.unsynced.add(ev.id)
    void this.local.put([ev], 0)
    if (this.state === 'synced') this.state = 'waiting'
    this.changed(); this.soon()
    return ev
  }
  setSession(s: Session | null) { this.session = s; void this.local.set('session', s ?? undefined); this.changed() }
  setFormula(s: FSession | null) { this.formula = s; void this.local.set('formula', s ?? undefined); this.changed() }
  /** Syncs shortly after the last change, so a quick run of answers is sent together. */
  private soon() { clearTimeout(this.timer); this.timer = setTimeout(() => void this.sync(), 1500) }

  sync(): Promise<void> {
    if (this.running) return this.running
    this.running = this.doSync().catch(() => { this.state = 'waiting' }).finally(() => { this.running = null; if (!this.closed) this.changed() })
    return this.running
  }
  private async doSync(): Promise<void> {
    if (this.closed) return
    await this.reload()
    if (!online()) { this.state = 'waiting'; return }
    const { data, error } = await this.api.db.auth.getSession()
    if (!data.session || data.session.user.id !== this.user) { this.state = error ? 'waiting' : 'signin'; return }
    this.state = 'syncing'; this.changed()
    // Send. Events have fixed ids, so sending one twice changes nothing.
    const ids = [...this.unsynced].filter(i => !this.stuck.has(i))
    for (let i = 0; i < ids.length; i += 100) {
      const part = ids.slice(i, i + 100).map(x => this.events.get(x)!).filter(Boolean)
      const err = await this.push(part)
      if (err && /^2[23]/.test(err)) { for (const e of part) if (await this.push([e])) this.stuck.add(e.id) }
      else if (err) { this.state = 'waiting'; return }
    }
    // Get everything newer than the last event we know.
    for (;;) {
      const r = await this.api.db.from('events').select('id,seq,at,day,kind,p').gt('seq', this.cursor).order('seq').limit(500)
      if (r.error) { this.state = 'waiting'; return }
      if (!r.data.length || this.closed) break
      const fresh: Ev[] = []
      for (const { seq, ...e } of r.data) { this.cursor = Math.max(this.cursor, Number(seq)); if (!this.events.has(e.id)) { const ev = { ...e, at: Number(e.at) } as unknown as Ev; this.events.set(ev.id, ev); fresh.push(ev) } }
      if (fresh.length) { await this.local.put(fresh, 1); this.changed() }
      await this.local.set('cursor', this.cursor)
      if (r.data.length < 500) break
    }
    this.state = this.unsynced.size ? 'waiting' : 'synced'
  }
  private async push(evs: Ev[]): Promise<string | null> {
    if (!evs.length) return null
    const rows = evs.map(e => ({ user_id: this.user, id: e.id, at: e.at, day: e.day, kind: e.kind, p: e.p }))
    const { error } = await this.api.db.from('events').upsert(rows, { onConflict: 'user_id,id', ignoreDuplicates: true })
    if (error) return error.code || 'net'
    for (const e of evs) this.unsynced.delete(e.id)
    await this.local.put(evs, 1)
    return null
  }
  /** Clears all progress and keeps the settings. Other devices follow when they sync. */
  async reset(): Promise<void> {
    const at = Math.max(this.now(), ...[...this.events.values()].map(e => e.at))
    this.setSession(null); this.setFormula(null)
    const gone = [...this.events.values()].filter(e => e.kind !== 'settings' && e.kind !== 'reset').map(e => e.id)
    for (const id of gone) { this.events.delete(id); this.unsynced.delete(id) }
    await this.local.remove(gone)
    const real = this.now; this.now = () => at
    this.add({ kind: 'reset', p: {} }); this.now = real
    await this.sync()
    await this.api.db.from('events').delete().eq('user_id', this.user).lte('at', at).in('kind', ['answer', 'mark', 'set_start', 'set_finish', 'session'])
    this.changed()
  }
  close() { this.closed = true; clearTimeout(this.timer); this.local.close() }
  /** Removes this person's data from the device. */
  async wipe() { this.closed = true; clearTimeout(this.timer); await this.running; await this.local.destroy() }
}
