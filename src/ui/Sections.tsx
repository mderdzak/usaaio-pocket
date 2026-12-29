import { useMemo, useState } from 'react'
import type { Diff } from '../content/dsl'
import { prettyDay } from '../core/dates'
import { accuracy } from '../core/derive'
import { labelOf, poolOf, reachable, subsOf } from '../core/session'
import { SECTIONS, sectionById, subById, topicById, unitById, type Topic, type Unit } from '../core/taxonomy'
import { go, pct, plural, setting, useApp } from './app-state'
import { Bar, Chips, Icon, Page, Sheet } from './bits'
import { startSection } from './Practice'

interface Mix { ids: string[]; diff: 0 | Diff; len: number; up: boolean }
const broad = (id: string) => sectionById.has(id) || unitById.has(id)
const parentOf = (id: string): string | undefined => subById.get(id)?.topic ?? topicById.get(id)?.unit ?? unitById.get(id)?.section

export function Sections({ id }: { id?: string }) {
  const a = useApp(), sec = sectionById.get(id ?? '') ?? SECTIONS[0]
  const [picks, setPicks] = useState<Set<string>>(new Set()), [open, setOpen] = useState<Set<string>>(new Set()), [setup, setSetup] = useState<string[] | null>(null)
  const last = a.x.settings.mix as Mix | undefined
  const inherited = (n: string): boolean => { const p = parentOf(n); return !!p && (picks.has(p) || inherited(p)) }
  const toggle = (n: string) => setPicks(s => { const t = new Set(s); if (t.has(n)) t.delete(n); else { const kids = new Set(subsOf(n)); for (const o of [...t]) if (subsOf(o).every(z => kids.has(z))) t.delete(o); t.add(n) } return t })
  const flip = (n: string) => setOpen(s => { const t = new Set(s); if (!t.delete(n)) t.add(n); return t })
  const acc = (n: string) => pct(accuracy(subsOf(n).flatMap(s => a.x.bySub.get(s) ?? [])))
  const Check = ({ n, name }: { n: string; name: string }) => { const inh = inherited(n); return <label className="ck"><input type="checkbox" aria-label={`Add ${name} to the mix`} checked={inh || picks.has(n)} disabled={inh} onChange={() => toggle(n)} /></label> }
  const line = (n: string) => { const l = a.x.agg.get(n) ?? a.x.levels.get(n)!; return <span className="lv"><Bar v={l.n ? l.score : 0} /><span className="small muted">{l.n ? `${l.band} ${l.score} · ` : ''}{acc(n)}</span></span> }
  const topicRow = (t: Topic) => (
    <li key={t.id}>
      <div className="trow">{Check({ n: t.id, name: t.name })}<button className="grow tname" aria-expanded={open.has(t.id)} onClick={() => flip(t.id)}><span className="between"><span>{t.name}</span><Icon n={open.has(t.id) ? 'dash' : 'next'} size={18} /></span>{!a.plan.open(t.id) && <span className="tag">Coming up on Day {a.plan.dayOf(t.id)}</span>}{line(t.id)}</button></div>
      {open.has(t.id) && <ul className="subs">{t.subs.map(s => <li key={s.id} className="trow">{Check({ n: s.id, name: s.name })}<button className="grow tname" onClick={() => setSetup([s.id])}><span>{s.name}</span>{line(s.id)}</button></li>)}<li className="between pad"><button className="link" onClick={() => setSetup([t.id])}>Practice this topic</button><button className="link" onClick={() => go('skills/' + t.id)}>See skills</button></li></ul>}
    </li>)
  const unitCard = (u: Unit) => <section key={u.id} className="card"><div className="trow">{Check({ n: u.id, name: u.name })}<div className="grow"><h2>{u.name}</h2>{line(u.id)}</div><button className="btn mini" onClick={() => setSetup([u.id])}>Practice</button></div><ul className="topics">{u.topics.map(topicRow)}</ul></section>
  return (
    <Page title="Sections" sub="Extra practice, as much as you want">
      <div className="seg" role="tablist" aria-label="Section">{SECTIONS.map(s => <button key={s.id} role="tab" aria-selected={s === sec} className={s === sec ? 'on' : ''} onClick={() => go('sections/' + s.id, true)}>{s.name}</button>)}</div>
      {last?.ids?.length ? <button className="btn soft again" onClick={() => run(a, last)}><span>Practice again</span><span className="small">{labelOf(last.ids)}, {last.diff ? ['', 'easy', 'medium', 'hard'][last.diff] : 'mixed'}, {last.len || 'until I stop'}</span></button> : null}
      <section className="card"><div className="trow">{Check({ n: sec.id, name: sec.name })}<div className="grow"><h2>All of {sec.name}</h2>{line(sec.id)}</div><button className="btn mini primary" onClick={() => setSetup([sec.id])}>Practice</button></div><button className="link" onClick={() => go('skills/' + sec.id)}>See {sec.name} skills</button></section>
      {sec.units.map(unitCard)}
      <p className="small muted">Check boxes to build your own mix, also across sections.</p>
      {picks.size > 0 && <div className="mixbar"><button className="btn" onClick={() => setPicks(new Set())}>Clear</button><button className="btn primary" onClick={() => setSetup([...picks])}>Practice {plural(picks.size, 'pick')}</button></div>}
      {setup && <Setup ids={setup} last={last} onClose={() => setSetup(null)} />}
    </Page>
  )
}
function resolve(a: ReturnType<typeof useApp>, m: Mix) {
  const wide = m.ids.filter(broad), exact = m.ids.filter(i => !broad(i)).flatMap(subsOf), r = wide.length ? reachable(wide, a.plan, m.up) : { subs: [], none: false }
  // Topics picked by hand always work. If nothing in a section is open yet, use its upcoming topics.
  const none = r.none && !exact.length
  return { subs: [...new Set([...exact, ...(r.none && exact.length ? [] : r.subs)])], none }
}
function run(a: ReturnType<typeof useApp>, m: Mix) {
  setting(a.store, 'mix', m)
  startSection(a, { subs: resolve(a, m).subs, diff: m.diff, label: labelOf(m.ids) }, m.len || null)
}
export function Setup({ ids, last, onClose }: { ids: string[]; last?: Mix; onClose: () => void }) {
  const a = useApp(), [diff, setDiff] = useState<0 | Diff>(last?.diff ?? 0), [len, setLen] = useState(last?.len ?? 10), [up, setUp] = useState(last?.up ?? false)
  const mix = { ids, diff, len, up }, { subs, none } = useMemo(() => resolve(a, mix), [ids, up, a.plan]), pool = poolOf({ subs, diff, label: '' }), wide = ids.some(broad)
  const later = ids.length === 1 && topicById.has(subById.get(ids[0])?.topic ?? ids[0]) ? subById.get(ids[0])?.topic ?? ids[0] : null
  return (
    <Sheet title={labelOf(ids)} onClose={onClose}>
      {later && !a.plan.open(later) && <p className="note">Coming up on Day {a.plan.dayOf(later)} ({prettyDay(a.plan.dateOf(later))}). You can practice it now anyway.</p>}
      <Chips showLabel label="Difficulty" value={diff} options={[[0, 'Mixed'], [1, 'Easy'], [2, 'Medium'], [3, 'Hard']]} onPick={setDiff} />
      <Chips showLabel label="Length" value={len} options={[[5, '5'], [10, '10'], [20, '20'], [0, 'Keep going until I stop']]} onPick={setLen} />
      {wide && a.plan.mode !== 'all' && <label className="switch"><input type="checkbox" checked={up || none} disabled={none} onChange={e => setUp(e.target.checked)} /><span>Include upcoming topics</span></label>}
      {none && <p className="note">You have not reached any of these topics yet, so this uses the upcoming ones.</p>}
      <p className="small muted">{plural(pool.length, 'matching question')}, {pool.filter(i => i.gen).length} with new numbers each time.</p>
      <button className="btn primary big" onClick={() => run(a, mix)}>Start</button>
    </Sheet>
  )
}
