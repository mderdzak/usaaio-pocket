import { useEffect, useState } from 'react'
import { daysToExam } from '../core/plan'
import { LAUNCH_DATE } from '../config/app'
import { addDays, msToMidnight, prettyDay } from '../core/dates'
import { dayRec } from '../core/derive'
import { SECTIONS } from '../core/taxonomy'
import { go, plural, setting, useApp } from './app-state'
import { Chips, Icon } from './bits'
import { FormulaCard } from './Groups'
import { endOpen, startMixed } from './Practice'
import { Status } from './Daily'
import { SyncBadge } from './Settings'

function Countdown() {
  const [ms, set] = useState(msToMidnight)
  useEffect(() => { const t = setInterval(() => set(msToMidnight()), 15000); return () => clearInterval(t) }, [])
  const m = Math.max(1, Math.ceil(ms / 60000)), h = Math.floor(m / 60)
  return <>{h ? `${h} h ${m % 60} min` : `${m} min`}</>
}
export function Home() {
  const a = useApp(), { x, today, plan, store } = a
  const len = [5, 10, 20].includes(x.settings.len as number) ? (x.settings.len as number) : 10
  const rec = dayRec(x, today, today), y = addDays(today, -1), yest = y >= LAUNCH_DATE ? dayRec(x, y, today) : null, s = store.session, exam = daysToExam(today)
  const answered = rec.first ? [...rec.first.answers.keys()].filter(i => i < 10).length : 0
  const nextTopic = plan.opened.length ? null : SECTIONS.flatMap(z => z.units.flatMap(u => u.topics)).sort((p, q) => plan.dayOf(p.id) - plan.dayOf(q.id))[0]
  return (
    <div className="page home">
      <header className="top"><div className="grow"><h1>USAAIO Pocket</h1></div><SyncBadge /></header>
      <section className="card daily">
        <div className="between"><h2>Today's Daily Set</h2><span className="muted small">{prettyDay(today)}</span></div>
        {today < LAUNCH_DATE ? <p className="muted">The first set comes out on {prettyDay(LAUNCH_DATE)}.</p> : rec.first?.finish
          ? <div className="between"><div><Status r={rec} /><div className="score">{rec.first.finish.score} of {rec.first.set.main.length}</div></div><button className="btn" onClick={() => go('daily/' + today)}>See result</button></div>
          : <button className="btn primary" onClick={() => go('daily/' + today)}>{rec.first ? `Continue, ${answered} of 10 done` : 'Do 10 questions'}</button>}
        <div className="between small"><span className="muted">Next set in <Countdown /></span><button className="link" onClick={() => go('history')}>History</button></div>
      </section>
      {yest && (yest.status === 'missed' || yest.status === 'started') && <button className="link left" onClick={() => go('daily/' + y)}>{yest.status === 'started' ? "Finish yesterday's set" : "Do yesterday's set"}</button>}

      {s && s.i < s.slots.length && <section className="card wide"><div className="between"><div><h2>Session in progress</h2><p className="muted small">{s.label}, {s.length ? `question ${s.i + 1} of ${s.src === 'mixed' ? s.slots.length : s.length}` : plural(s.results.length, 'answer')}</p></div></div><div className="row"><button className="btn" onClick={() => endOpen(store)}>End it</button><button className="btn primary" onClick={() => go('practice')}>Resume</button></div></section>}

      <section className="card">
        <div className="between"><h2>Quick mixed session</h2><span className="muted small">{a.due ? `${plural(a.due, 'review')} due` : 'No reviews due'}</span></div>
        <Chips label="Number of questions" value={len} options={[[5, '5'], [10, '10'], [20, '20']]} onPick={v => setting(store, 'len', v)} />
        {plan.opened.length ? <button className="btn primary big" onClick={() => startMixed(a, len)}>Start</button>
          : <p>Your first topic, {nextTopic!.name}, opens on Day {plan.dayOf(nextTopic!.id)} ({prettyDay(plan.dateOf(nextTopic!.id))}). Until then you can open any topic below.</p>}
      </section>
      <FormulaCard />
      <section className="wide" aria-label="Extra practice"><h2 className="outside">Extra practice</h2><div className="row three">{SECTIONS.map(z => <button key={z.id} className="btn tall" onClick={() => go('sections/' + z.id)}><Icon n={z.id === 'math' ? 'sigma' : z.id === 'ai' ? 'grid' : 'bars'} />{z.name}</button>)}</div></section>
      <dl className="facts">
        <div><dd>{exam}</dd><dt>{exam === 1 ? 'day' : 'days'} to Round 1</dt></div>
        <div><dd>{plan.mode === 'all' ? 'All' : plan.today < 1 ? '0' : plan.today}</dd><dt>{plan.mode === 'all' ? 'topics open' : 'plan day'}</dt></div>
        <div><dd>{x.streak}</dd><dt>day streak</dt></div>
        <div><dd>{a.due}</dd><dt>{a.due === 1 ? 'review' : 'reviews'} due</dt></div>
      </dl>
    </div>
  )
}
