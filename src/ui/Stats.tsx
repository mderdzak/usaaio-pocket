import { useMemo } from 'react'
import { prettyDay } from '../core/dates'
import { accuracy } from '../core/derive'
import { subsOf } from '../core/session'
import { TOPICS } from '../core/taxonomy'
import { go, mmss, pct, plural, setting, useApp } from './app-state'
import { Bar, Icon, Page } from './bits'
import { startSection } from './Practice'

export const MoreTabs = ({ on }: { on: 'stats' | 'settings' }) => <div className="seg two" role="tablist" aria-label="More">{(['stats', 'settings'] as const).map(t => <button key={t} role="tab" aria-selected={t === on} className={t === on ? 'on' : ''} onClick={() => go(t, true)}>{t === 'stats' ? 'Stats' : 'Settings'}</button>)}</div>
export function Stats() {
  const a = useApp(), { x } = a
  const rows = useMemo(() => TOPICS.map(t => { const as = t.subs.flatMap(s => x.bySub.get(s.id) ?? []); return { t, n: as.length, acc: accuracy(as), l: x.agg.get(t.id)! } }).filter(r => r.n), [x])
  const weak = [...rows].filter(r => r.l.n).sort((p, q) => p.l.score - q.l.score).slice(0, 3), onTime = x.onTime.size
  return (
    <Page title="You">
      <MoreTabs on="stats" />
      <dl className="facts"><div><dd>{x.answers.length}</dd><dt>answers</dt></div><div><dd>{x.answers.length ? Math.round(100 * accuracy(x.answers)!) + '%' : '0'}</dd><dt>right</dt></div><div><dd>{x.streak}</dd><dt>day streak</dt></div><div><dd>{onTime}</dd><dt>sets on time</dt></div></dl>
      {rows.length === 0 && <div className="card"><p>Answer a few questions and your stats appear here.</p><button className="btn primary" onClick={() => go('')}>Go to Home</button></div>}
      {weak.length > 0 && <section className="card"><h2>{weak.length === 1 ? 'Weakest topic' : `${weak.length} weakest topics`}</h2><ul className="list">{weak.map(r => <li key={r.t.id}><button className="grow plainbtn" onClick={() => go('skills/' + r.t.id)}>{r.t.name}</button><span className="muted small">{r.l.band} {r.l.score}</span></li>)}</ul>
        <button className="btn primary" onClick={() => { const ids = weak.map(r => r.t.id); setting(a.store, 'mix', { ids, diff: 0, len: 10, up: false }); startSection(a, { subs: ids.flatMap(subsOf), diff: 0, label: 'Weakest topics' }, 10) }}>Practice these</button></section>}
      {rows.length > 0 && <section className="card"><h2>Accuracy by topic</h2><ul className="accs">{rows.map(r => <li key={r.t.id}><div className="between"><span>{r.t.name}</span><span className="small">{pct(r.acc)}</span></div><Bar v={100 * r.acc!} /><span className="small muted">{plural(r.n, 'answer')}</span></li>)}</ul></section>}
      {x.sessions.length > 0 && <section className="card"><h2>Recent sessions</h2><ul className="list">{x.sessions.slice(0, 12).map((s, i) => <li key={i}><Icon n={s.src === 'daily' ? 'cal' : s.src === 'mixed' ? 'half' : 'grid'} size={18} /><span className="grow">{s.src === 'daily' ? `Daily Set ${prettyDay(s.label.slice(-10))}` : s.label}<span className="small muted">{prettyDay(s.day)}, {mmss(s.ms)}</span></span><b>{s.right} of {s.n}</b></li>)}</ul></section>}
    </Page>
  )
}
