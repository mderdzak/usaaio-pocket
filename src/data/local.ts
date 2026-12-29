import type { Ev } from '../core/events'

interface Row { id: string; ev: Ev; synced: 0 | 1 }
const wait = <T,>(r: IDBRequest<T>) => new Promise<T>((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) })
const done = (t: IDBTransaction) => new Promise<void>((ok, no) => { t.oncomplete = () => ok(); t.onerror = () => no(t.error); t.onabort = () => no(t.error) })
export const dbName = (user: string) => `usaaio-${user}`

/** The device copy of one account, in its own database. Every call is safe: when storage fails the app keeps going in memory. */
export class LocalDb {
  private db: IDBDatabase | null = null
  /** False when this device cannot save. The app then shows a warning. */
  works = true
  readonly user: string
  private failed: (() => void) | undefined
  constructor(user: string, failed?: () => void) { this.user = user; this.failed = failed }
  private bad(e: unknown) { console.warn('Saving on this device failed', (e as Error)?.name); if (this.works) { this.works = false; this.failed?.() } }

  async open(): Promise<void> {
    try {
      const r = indexedDB.open(dbName(this.user), 1)
      r.onupgradeneeded = () => { r.result.createObjectStore('events', { keyPath: 'id' }); r.result.createObjectStore('kv') }
      this.db = await wait(r)
      // Another tab logs out and deletes the data: let go of it.
      this.db.onversionchange = () => { this.db?.close(); this.db = null }
      this.db.onclose = () => { this.db = null }
      this.works = true
    } catch (e) { this.bad(e) }
  }
  private async tx(store: 'events' | 'kv', f: (s: IDBObjectStore) => void): Promise<void> {
    try {
      if (!this.db) await this.open() // iPhones close idle databases in the background
      if (!this.db) return
      const t = this.db.transaction(store, 'readwrite'), d = done(t); f(t.objectStore(store)); await d
    } catch (e) { this.bad(e) }
  }
  async load(): Promise<Row[]> { try { if (!this.db) await this.open(); return this.db ? await wait(this.db.transaction('events').objectStore('events').getAll() as IDBRequest<Row[]>) : [] } catch (e) { this.bad(e); return [] } }
  put(evs: Ev[], synced: 0 | 1) { return this.tx('events', s => { for (const ev of evs) s.put({ id: ev.id, ev, synced }) }) }
  remove(ids: string[]) { return this.tx('events', s => { for (const id of ids) s.delete(id) }) }
  async get<T>(k: string): Promise<T | undefined> { try { if (!this.db) await this.open(); return this.db ? await wait(this.db.transaction('kv').objectStore('kv').get(k) as IDBRequest<T>) : undefined } catch (e) { this.bad(e); return undefined } }
  set(k: string, v: unknown) { return this.tx('kv', s => { if (v === undefined) s.delete(k); else s.put(v, k) }) }
  close() { this.db?.close(); this.db = null }
  async destroy(): Promise<void> {
    this.close()
    await new Promise<void>(ok => { try { const r = indexedDB.deleteDatabase(dbName(this.user)); r.onsuccess = r.onerror = r.onblocked = () => ok() } catch { ok() } })
  }
}
