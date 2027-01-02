import { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { SUPABASE_KEY, SUPABASE_URL } from '../config/app'
import { localDay, msToMidnight, type Day } from '../core/dates'
import { derive, dueKeys, type Derived } from '../core/derive'
import { formulaState, type FState } from '../core/groups'
import { makePlan, type Plan } from '../core/plan'
import { active, topicOf } from '../core/session'
import { Backend, type KeyStore } from '../data/backend'
import type { Store } from '../data/store'

const memory = new Map<string, string>()
/** localStorage, or memory when the browser blocks it. */
export const keys: KeyStore = {
  getItem: k => { try { return localStorage.getItem(k) ?? memory.get(k) ?? null } catch { return memory.get(k) ?? null } },
  setItem: (k, v) => { memory.set(k, v); try { localStorage.setItem(k, v) } catch { /* memory only */ } },
  removeItem: k => { memory.delete(k); try { localStorage.removeItem(k) } catch { /* memory only */ } },
}
export const configured = /^https?:\/\//.test(SUPABASE_URL) && SUPABASE_KEY.length > 20
export const api = configured ? new Backend(SUPABASE_URL, SUPABASE_KEY, keys) : (null as unknown as Backend)

/** Today's calendar date. Moves on by itself at midnight and when the app is opened again. */
export function useToday(): Day {
  const [day, setDay] = useState(localDay)
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>
    const check = () => { clearTimeout(t); setDay(localDay()); t = setTimeout(check, Math.min(msToMidnight() + 50, 60 * 60 * 1000)) }
    check()
    document.addEventListener('visibilitychange', check); window.addEventListener('focus', check); window.addEventListener('pageshow', check)
    return () => { clearTimeout(t); document.removeEventListener('visibilitychange', check); window.removeEventListener('focus', check); window.removeEventListener('pageshow', check) }
  }, [])
  return day
}
export interface AppState { store: Store; username: string; today: Day; x: Derived; plan: Plan; due: number; fg: FState; signOut: () => Promise<void> }
export const Ctx = createContext<AppState>(null as unknown as AppState)
export const useApp = () => useContext(Ctx)
export function useAppState(store: Store, username: string, signOut: () => Promise<void>): AppState {
  const today = useToday(), v = useSyncExternalStore(store.subscribe, store.getVersion)
  const n = store.events.size
  const x = useMemo(() => derive(store.events.values(), today), [store, today, n, v])
  const plan = useMemo(() => makePlan(x.settings, today), [x, today])
  const due = useMemo(() => dueKeys(x, today, k => active(k) && plan.open(topicOf(k))).length, [x, today, plan])
  const fg = useMemo(() => formulaState(x.formula, x.settings, today), [x, today])
  return { store, username, today, x, plan, due, fg, signOut }
}
export const setting = (s: Store, k: string, v: unknown) => { s.add({ kind: 'settings', p: { k, v } }) }

// ---- tiny router on the part of the address after # ----
const path = () => location.hash.replace(/^#\/?/, '')
const sub = (f: () => void) => { window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f) }
export const useRoute = () => useSyncExternalStore(sub, path).split('/').map(decodeURIComponent)
export const go = (to: string, replace = false) => { if (replace) location.replace('#/' + to); else location.hash = '#/' + to; window.scrollTo(0, 0) }

export const mmss = (ms: number) => { const s = Math.round(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }
export const pct = (x: number | null) => (x === null ? 'No answers yet' : `${Math.round(x * 100)}% right`)
export const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`
