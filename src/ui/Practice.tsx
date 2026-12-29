import { useMemo, useState } from 'react'
import { itemById } from '../content'
import { buildMixed, nextPick, questionOf, scheduleRetry, topicOf, type Sel, type Session } from '../core/session'
import { topicById } from '../core/taxonomy'
import { go, mmss, plural, useApp, type AppState } from './app-state'
import { Icon, Page } from './bits'
import { QuestionScreen } from './QuestionView'
import type { Store } from '../data/store'

const finish = (store: Store, s: Session) => { if (s.results.length) store.add({ kind: 'session', p: { sess: s.id, src: s.src, label: s.label, n: s.results.length, right: s.results.filter(r => r.ok).length, ms: s.results.reduce((a, r) => a + r.ms, 0) } }) }
/** Ends the open session, if any, and keeps what was answered. */
export function endOpen(store: Store) { if (store.session && !over(store.session)) finish(store, store.session); store.setSession(null) }
export function startMixed(a: AppState, length: number) {
  endOpen(a.store)
  const id = crypto.randomUUID(), slots = buildMixed(a.x, a.plan, a.today, length, id)
  if (!slots.length) return
  a.store.setSession({ id, src: 'mixed', label: 'Mixed session', length, slots, i: 0, results: [], startedAt: Date.now() }); go('practice')
}
export function startSection(a: AppState, sel: Sel, length: number | null) {
  endOpen(a.store)
  const s: Session = { id: crypto.randomUUID(), src: 'section', label: sel.label, length, sel, slots: [], i: 0, results: [], startedAt: Date.now() }
  const first = nextPick(s, a.x); if (!first) return
  a.store.setSession({ ...s, slots: [first] }); go('practice')
}
const over = (s: Session) => s.i >= s.slots.length

export function Practice() {
  const a = useApp(), s = a.store.session
  const slot = s && s.slots[s.i], q = useMemo(() => slot ? questionOf(slot) : null, [slot?.key, slot?.seed])
  const [doneRow, setDone] = useState<Session | null>(null)
  const show = doneRow ?? (s && over(s) ? s : null)
  if (show) return <Summary s={show} leave={() => { a.store.setSession(null); setDone(null) }} />
  if (!s || !slot || !q || !itemById.has(slot.key)) return <Page title="Practice" back=""><div className="card"><p>No session is open.</p><button className="btn primary" onClick={() => go('')}>Go to Home</button></div></Page>
  const planned = s.length === null ? null : s.src === 'section' ? s.length : s.slots.length
  const last = planned !== null && s.i + 1 >= planned
  const end = () => { const cur = a.store.session!; finish(a.store, cur); const fin = { ...cur, i: cur.slots.length, slots: cur.slots.slice(0, cur.results.length) }; setDone({ ...fin, i: fin.slots.length }); a.store.setSession(null); window.scrollTo(0, 0) }
  const next = () => {
    const cur = a.store.session!
    if (cur.src === 'section' ? cur.length !== null && cur.i + 1 >= cur.length : cur.i + 1 >= cur.slots.length) return end()
    let n: Session = { ...cur, i: cur.i + 1, pending: undefined }
    if (cur.src === 'section' && !n.slots[n.i]) { const p = nextPick(cur, a.x); if (!p) return end(); n = { ...n, slots: [...n.slots, p] } }
    a.store.setSession(n); window.scrollTo(0, 0)
  }
  return (
    <div className="page run">
      <header className="top slim">
        <button className="iconbtn" aria-label="Leave. You can resume later" onClick={() => go('')}><Icon n="x" /></button>
        <div className="grow"><div className="small">{planned ? `${s.i + 1} of ${planned}` : `Question ${s.i + 1}`}<span className="muted"> · {s.label}</span></div>{planned && <div className="bar thin"><i style={{ width: `${100 * (s.i + (s.pending ? 1 : 0)) / planned}%` }} /></div>}</div>
        <button className="btn quiet mini" onClick={end}>{s.results.length ? 'Finish' : 'Stop'}</button>
      </header>
      <QuestionScreen key={s.id + s.i} q={q} nextLabel={last ? 'See results' : 'Next'}
        before={s.pending ? { ans: s.pending.ans, guess: s.results.at(-1)?.guess ?? false } : undefined}
        note={slot.why === 'retry' ? <p className="note">Second try, because this one was missed or guessed.</p> : slot.again ? <p className="note">You have seen every matching question. Handwritten ones are repeating now.</p> : null}
        onAnswer={g => {
          const ev = a.store.add({ kind: 'answer', p: { key: q.key, sub: q.sub, d: q.d, seed: q.seed, ok: g.ok, guess: false, help: g.help, mistake: g.mistake, ms: g.ms, ans: g.ans, src: s.src, sess: s.id, i: s.i } })
          let n: Session = { ...s, results: [...s.results, { id: ev.id, key: q.key, ok: g.ok, guess: false, ms: g.ms }], pending: { answerId: ev.id, ans: g.ans, ok: g.ok } }
          if (!g.ok) n = scheduleRetry(n, q.key)
          a.store.setSession(n)
        }}
        onGuess={() => {
          const cur = a.store.session!; if (!cur.pending) return
          a.store.add({ kind: 'mark', p: { ref: cur.pending.answerId } })
          a.store.setSession(scheduleRetry({ ...cur, results: cur.results.map(r => (r.id === cur.pending!.answerId ? { ...r, guess: true } : r)) }, q.key))
        }}
        onNext={next} />
    </div>
  )
}
function Summary({ s, leave }: { s: Session; leave: () => void }) {
  const right = s.results.filter(r => r.ok).length, ms = s.results.reduce((a, r) => a + r.ms, 0)
  const back = new Map<string, number>()
  for (const r of s.results) if (!r.ok || r.guess) { const t = topicOf(r.key); back.set(t, (back.get(t) ?? 0) + 1) }
  const a = useApp()
  return (
    <Page title="Session done" back="">
      <div className="card center">
        {s.results.length ? <><div className="hero">{right}<span> of {s.results.length}</span></div><p className="muted">right in {mmss(ms)}</p></> : <p>Nothing answered this time.</p>}
      </div>
      {back.size > 0 && <div className="card"><h2>Coming back for review</h2><ul className="list">{[...back].map(([t, n]) => <li key={t}><span className="grow">{topicById.get(t)!.name}</span><span className="muted small">{plural(n, 'question')}</span></li>)}</ul></div>}
      <div className="stack">
        <button className="btn primary" onClick={() => { leave(); if (s.src === 'mixed') startMixed(a, s.length ?? 10); else startSection(a, s.sel!, s.length) }}>Practice again</button>
        <button className="btn" onClick={() => { leave(); go('') }}>Back to Home</button>
      </div>
    </Page>
  )
}
