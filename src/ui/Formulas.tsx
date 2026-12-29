import { useDeferredValue, useState } from 'react'
import { FORMULAS } from '../content/formulas'
import { sectionById, topicById, unitById, UNITS } from '../core/taxonomy'
import { go } from './app-state'
import { Icon, Page } from './bits'
import { Rich } from './Rich'

const text = new Map(FORMULAS.map(f => { const t = topicById.get(f.topic)!; return [f.id, `${f.name} ${t.name} ${unitById.get(t.unit)!.name} ${sectionById.get(t.section)!.name} ${f.vars} ${f.when} ${f.tex} ${t.subs.map(s => s.name).join(' ')}`.toLowerCase()] }))
export function Formulas({ topic }: { topic?: string }) {
  const [q, setQ] = useState(''), words = useDeferredValue(q).trim().toLowerCase().split(/\s+/).filter(Boolean)
  const list = FORMULAS.filter(f => (words.length ? words.every(w => text.get(f.id)!.includes(w)) : !topic || f.topic === topic))
  return (
    <Page title="Formulas" sub={topic && !words.length ? topicById.get(topic)?.name : undefined}>
      <label className="search sticky"><Icon n="search" size={20} /><input type="search" placeholder="Search formulas" value={q} onChange={e => setQ(e.target.value)} aria-label="Search formulas" /></label>
      {topic && !words.length && <button className="link left" onClick={() => go('formulas', true)}>Show all formulas</button>}
      {UNITS.map(u => { const fs = list.filter(f => topicById.get(f.topic)!.unit === u.id); return fs.length ? <section key={u.id}><h2 className="outside">{u.name}</h2>{fs.map(f => (
        <article key={f.id} className="card formula"><h3>{f.name}</h3><Rich>{`$$${f.tex}$$`}</Rich>
          <p><b>Variables:</b> <Rich>{f.vars}</Rich></p><p><b>When to use it:</b> <Rich>{f.when}</Rich></p><p><b>Example:</b> <Rich>{f.ex}</Rich></p></article>))}</section> : null })}
      {!list.length && <div className="card"><p>Nothing matches. Try a shorter word, such as "norm" or "loss".</p></div>}
    </Page>
  )
}
