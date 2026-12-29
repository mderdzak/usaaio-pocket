import { useState } from 'react'
import { MISTAKES, type Mistake } from '../content/mistakes'
import { FORMULAS } from '../content/formulas'
import { prettyDay } from '../core/dates'
import { toLA, type Agg } from '../core/derive'
import { levelHistory, toNext, type Level } from '../core/level'
import { SECTIONS, sectionById, SUBTOPICS, subById, topicById, TOPICS, unitById, UNITS } from '../core/taxonomy'
import { go, useApp } from './app-state'
import { Icon, LevelLine, Page, Sheet } from './bits'
import { DIFF } from './QuestionView'
import { Setup } from './Sections'

interface Node { id: string; name: string; path?: string }
const kids = (id: string): Node[] => sectionById.get(id)?.units ?? unitById.get(id)?.topics ?? topicById.get(id)?.subs ?? []
const upOf = (id: string): string => subById.get(id)?.topic ?? topicById.get(id)?.unit ?? unitById.get(id)?.section ?? ''
const nameOf = (id: string) => (sectionById.get(id) ?? unitById.get(id) ?? topicById.get(id) ?? subById.get(id))?.name ?? ''
const ALL: Node[] = [...UNITS.map(u => ({ ...u, path: sectionById.get(u.section)!.name })), ...TOPICS.map(t => ({ ...t, path: unitById.get(t.unit)!.name })), ...SUBTOPICS.map(s => ({ ...s, path: topicById.get(s.topic)!.name }))]

export function Skills({ id }: { id?: string }) {
  const a = useApp(), [q, setQ] = useState(''), [weak, setWeak] = useState(false), [how, setHow] = useState(false), [setup, setSetup] = useState(false)
  if (id && subById.has(id)) return <SubSkill id={id} />
  const lv = (n: string): Level | Agg => a.x.agg.get(n) ?? a.x.levels.get(n)!
  const here = id && nameOf(id) ? id : ''
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean)
  let list: Node[] = words.length ? ALL.filter(n => words.every(w => `${n.name} ${n.path}`.toLowerCase().includes(w))) : here ? kids(here) : weak ? ALL.filter(n => subById.has(n.id) && lv(n.id).n > 0) : SECTIONS
  if (weak) list = [...list].sort((p, r) => (lv(p.id).n ? 0 : 1) - (lv(r.id).n ? 0 : 1) || lv(p.id).score - lv(r.id).score)
  return (
    <Page title={here ? nameOf(here) : 'Skills'} sub={here ? undefined : 'An estimate from your practice here'} back={here ? 'skills' + (upOf(here) ? '/' + upOf(here) : '') : undefined}>
      {here && <div className="card"><LevelLine l={lv(here)} /><button className="btn" onClick={() => setSetup(true)}>Practice this</button></div>}
      <label className="search"><Icon n="search" size={20} /><input type="search" placeholder="Search all skills" value={q} onChange={e => setQ(e.target.value)} aria-label="Search all skills" /></label>
      <div className="between"><label className="switch"><input type="checkbox" checked={weak} onChange={e => setWeak(e.target.checked)} /><span>Weakest first</span></label><button className="link" onClick={() => setHow(true)}>How levels work</button></div>
      {list.length ? <ul className="list card tap">{list.map(n => <li key={n.id}><button onClick={() => { setQ(''); go('skills/' + n.id) }}><span className="grow"><b>{n.name}</b>{(words.length > 0 || (weak && !here)) && n.path && <span className="small muted">{n.path}</span>}<LevelLine l={lv(n.id)} tail={topicById.has(n.id) && !a.plan.open(n.id) ? `Coming up on Day ${a.plan.dayOf(n.id)}` : undefined} /></span><Icon n="next" size={18} /></button></li>)}</ul>
        : <div className="card"><p>{words.length ? 'Nothing matches. Try a shorter word.' : 'Practice a little first. Then your weakest skills show up here.'}</p></div>}
      {how && <HowLevels onClose={() => setHow(false)} />}
      {setup && <Setup ids={[here]} last={a.x.settings.mix as never} onClose={() => setSetup(false)} />}
    </Page>
  )
}
export function HowLevels({ onClose }: { onClose: () => void }) {
  return (
    <Sheet title="How levels work" onClose={onClose}>
      <p>Every subtopic has a number from 0 to 100, worked out from your answers.</p>
      <ul className="bul">
        <li>Newer answers count more than old ones, and hard questions count more than easy ones.</li>
        <li>A guess, or an answer after a hint or example, counts for less.</li>
        <li>With fewer than 5 answers, the app is still learning about you.</li>
        <li>Mastered needs at least 8 answers, with 2 right answers to hard questions on different days.</li>
        <li>Time away never lowers a number. You just see "Needs a refresh".</li>
        <li>Topics, units and sections show the average of the parts you have started.</li>
      </ul>
      <table className="tbl"><tbody>{[['Beginner', '0 to 39'], ['Developing', '40 to 64'], ['Strong', '65 to 84'], ['Mastered', '85 to 100']].map(([n, r]) => <tr key={n}><th>{n}</th><td>{r}</td></tr>)}</tbody></table>
      <p className="muted">Levels are an estimate from practice in this app. They are not a predicted USAAIO score.</p>
      <button className="btn primary" onClick={onClose}>Got it</button>
    </Sheet>
  )
}
function SubSkill({ id }: { id: string }) {
  const a = useApp(), s = subById.get(id)!, as = a.x.bySub.get(id) ?? [], l = a.x.levels.get(id)!, [setup, setSetup] = useState(false), [how, setHow] = useState(false)
  const miss = new Map<Mistake, number>(); for (const e of as) if (e.p.mistake) miss.set(e.p.mistake, (miss.get(e.p.mistake) ?? 0) + 1)
  const top = [...miss].sort((p, q) => q[1] - p[1])[0], hist = levelHistory(toLA(as))
  return (
    <Page title={s.name} sub={topicById.get(s.topic)!.name} back={'skills/' + s.topic}>
      <div className="card"><LevelLine l={l} /><p>{toNext(toLA(as), a.today)}</p><button className="btn primary" onClick={() => setSetup(true)}>Practice this</button></div>
      {hist.length > 1 && <div className="card"><h2>Level over time</h2><LevelChart pts={hist} /></div>}
      {top && <div className="card"><h2>Most common mistake here</h2><p>{MISTAKES[top[0]]} <span className="muted">({top[1] === 1 ? 'once' : `${top[1]} times`})</span></p></div>}
      {as.length > 0 && <div className="card"><h2>Recent answers</h2><ul className="list">{as.slice(-10).reverse().map(e => <li key={e.id}><span className={'mk ' + (e.p.ok ? 'good' : 'bad')}><Icon n={e.p.ok ? 'check' : 'x'} size={18} /></span><span className="grow">{e.p.ok ? 'Right' : 'Wrong'}, {DIFF[e.p.d].toLowerCase()}{e.p.guess ? ', guessed' : ''}{e.p.help ? ', with help' : ''}{e.p.fresh && !e.p.ok ? ', does not count' : ''}</span><span className="muted small">{prettyDay(e.day)}</span></li>)}</ul></div>}
      <div className="between">{FORMULAS.some(f => f.topic === s.topic) && <button className="link" onClick={() => go('formulas/' + s.topic)}>Formulas for this topic</button>}<button className="link" onClick={() => setHow(true)}>How levels work</button></div>
      {setup && <Setup ids={[id]} last={a.x.settings.mix as never} onClose={() => setSetup(false)} />}
      {how && <HowLevels onClose={() => setHow(false)} />}
    </Page>
  )
}
/** Level after each answer. Slide a finger over it to read single values. */
function LevelChart({ pts }: { pts: { day: string; score: number }[] }) {
  const W = 320, H = 150, L = 26, R = 34, T = 12, B = 20, [sel, setSel] = useState<number | null>(null)
  const X = (i: number) => L + (W - L - R) * i / (pts.length - 1), Y = (v: number) => T + (H - T - B) * (1 - v / 100), n = pts.length - 1, at = sel ?? n
  const move = (e: React.PointerEvent<SVGSVGElement>) => { const b = e.currentTarget.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * W; setSel(Math.max(0, Math.min(n, Math.round((x - L) / (W - L - R) * n)))) }
  return (
    <figure className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Level went from ${pts[0].score} to ${pts[n].score} over the last ${pts.length} answers`} onPointerDown={move} onPointerMove={move} onPointerLeave={() => setSel(null)}>
        {[0, 40, 65, 85, 100].map(v => <g key={v}><line x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} className="grid" />{v !== 100 && <text x={L - 5} y={Y(v) + 3.5} textAnchor="end">{v}</text>}</g>)}
        {sel !== null && <line x1={X(at)} x2={X(at)} y1={T} y2={H - B} className="cross" />}
        <polyline points={pts.map((p, i) => `${X(i)},${Y(p.score)}`).join(' ')} className="ln" />
        <circle cx={X(at)} cy={Y(pts[at].score)} r="5" className="pt" />
        {sel === null && <text x={X(n) + 9} y={Y(pts[n].score) + 4} className="end">{pts[n].score}</text>}
        <text x={L} y={H - 5}>{prettyDay(pts[0].day)}</text><text x={W - R} y={H - 5} textAnchor="end">{prettyDay(pts[n].day)}</text>
      </svg>
      <figcaption className="small muted">{sel === null ? 'Level after each answer. Touch or point at the line for details.' : `Answer ${at + 1}, ${prettyDay(pts[at].day)}: level ${pts[at].score}`}</figcaption>
    </figure>
  )
}
