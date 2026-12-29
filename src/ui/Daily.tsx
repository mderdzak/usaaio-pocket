import { useEffect, useMemo, useState } from 'react'
import { LAUNCH_DATE } from '../config/app'
import { buildSet, MAIN } from '../core/daily'
import { addDays, isDay, prettyDay, type Day } from '../core/dates'
import { dayRec, history, type DayRec, type DayStatus, type Run } from '../core/derive'
import { topicOf } from '../core/session'
import { topicById } from '../core/taxonomy'
import { go, mmss, useApp } from './app-state'
import { Chips, Icon, Page } from './bits'
import { QuestionScreen, Reviewed } from './QuestionView'

export const STATUS: Record<DayStatus, [label: string, icon: string]> = { done: ['Done', 'check'], after: ['Finished after midnight', 'clock'], late: ['Made up later', 'clock'], started: ['Started', 'half'], missed: ['Missed', 'dash'], open: ['Not done yet', 'cal'] }
export const longDay = (d: Day) => prettyDay(d, { weekday: 'long', month: 'long', day: 'numeric' })
const score = (r: Run) => `${r.finish!.score} of ${r.set.main.length}`
export const Status = ({ r }: { r: DayRec }) => <span className={'status s-' + r.status}><Icon n={STATUS[r.status][1]} size={18} />{STATUS[r.status][0]}</span>

/** Runs, shows and reviews the Daily Set of one date. */
export function Daily({ date, view }: { date: string; view?: string }) {
  const a = useApp()
  if (!isDay(date) || date < LAUNCH_DATE || date > a.today) return <Page title="Daily Set" back="history"><div className="card"><p>There is no set for this date yet.</p></div></Page>
  return <DailyDay key={date} date={date} view={view} />
}
function DailyDay({ date, view }: { date: Day; view?: string }) {
  const a = useApp(), rec = dayRec(a.x, date, a.today), { store } = a
  const [playing, setPlaying] = useState<{ run: string; bonus: boolean } | null>(null)
  const find = (id: string) => (rec.first?.run === id ? rec.first : rec.redos.find(r => r.run === id))
  const begin = (redo: boolean) => {
    const open = redo ? rec.redos.find(r => !r.finish) : rec.first
    if (open && !open.finish) return setPlaying({ run: open.run, bonus: false })
    const run = crypto.randomUUID(), set = rec.first?.set ?? buildSet(date)
    store.add({ kind: 'set_start', p: { run, redo, set } }); setPlaying({ run, bonus: false }); window.scrollTo(0, 0)
  }
  if (playing) { const r = find(playing.run); if (r) return <Play key={r.run + playing.bonus} r={r} bonus={playing.bonus} stop={() => { setPlaying(null); window.scrollTo(0, 0) }} /> }
  const back = date === a.today ? '' : 'history', title = date === a.today ? "Today's Daily Set" : 'Daily Set'
  if (view === 'review' && rec.first) return <Review r={rec.first} />
  const f = rec.first
  if (!f || !f.finish) {
    const n = f ? [...f.answers.keys()].filter(i => i < MAIN).length : 0
    return (
      <Page title={title} sub={longDay(date)} back={back}>
        <div className="card">
          <p>{MAIN} questions, then 5 optional bonus questions. Everyone gets the same set, and it all works in your head.</p>
          {date === a.today ? <p className="muted">Your first attempt is the one that counts.</p> : <p className="muted">This one is extra practice. It counts for levels and reviews, but not for your streak.{f ? '' : ' The score will say "Made up later".'}</p>}
          {n > 0 && <p><b>{n} of {MAIN} answered.</b></p>}
          <button className="btn primary" onClick={() => begin(false)}>{f ? 'Continue' : 'Start the set'}</button>
        </div>
        {date !== a.today && f?.start.day === date && <button className="btn" onClick={() => go('daily/' + a.today)}>Go to today's set</button>}
      </Page>
    )
  }
  const bonusDone = f.set.bonus.filter((_, i) => f.answers.has(MAIN + i)).length, bonusRight = f.set.bonus.filter((_, i) => f.answers.get(MAIN + i)?.ok).length
  const redos = rec.redos.filter(r => r.finish).sort((p, q) => q.finish!.at - p.finish!.at)
  return (
    <Page title={title} sub={longDay(date)} back={back}>
      <div className="card center">
        <Status r={rec} />
        <div className="hero">{f.finish.score}<span> of {f.set.main.length}</span></div>
        <p className="muted">Time {mmss(f.finish.ms)}{bonusDone ? ` · Bonus ${bonusRight} of ${bonusDone}` : ''}</p>
        <Dots r={f} />
        {rec.status === 'after' && <p className="small muted">You finished after midnight, so it does not add to your streak.</p>}
        <Share date={date} text={score(f)} />
      </div>
      {bonusDone < f.set.bonus.length && <button className="btn soft" onClick={() => setPlaying({ run: f.run, bonus: true })}>{bonusDone ? 'Continue the bonus questions' : 'Do 5 bonus questions'}</button>}
      <div className="stack">
        <button className="btn" onClick={() => go(`daily/${date}/review`)}>See answers and solutions</button>
        <button className="btn" onClick={() => begin(true)}>{rec.redos.some(r => !r.finish) ? 'Continue the redo' : 'Redo for practice'}</button>
      </div>
      {redos.length > 0 && <div className="card"><h2>Redo scores</h2><ul className="list">{redos.slice(0, 5).map(r => <li key={r.run}><span className="grow">{prettyDay(r.finish!.day)}</span><span>{score(r)} · {mmss(r.finish!.ms)}</span></li>)}</ul><p className="small muted">Your original score stays as it is.</p></div>}
    </Page>
  )
}
const Dots = ({ r }: { r: Run }) => <div className="dots" role="img" aria-label="Result for each question">{r.set.main.map((_, i) => { const ok = r.answers.get(i)?.ok; return <span key={i} className={ok ? 'good' : 'bad'}><Icon n={ok ? 'check' : 'x'} size={14} /></span> })}</div>

function Share({ date, text }: { date: Day; text: string }) {
  const [say, setSay] = useState('')
  const msg = `USAAIO Pocket Daily Set, ${prettyDay(date, { month: 'short', day: 'numeric', year: 'numeric' })}: ${text}\n${location.origin}${import.meta.env.BASE_URL}`
  const share = async () => {
    if (navigator.share) { try { await navigator.share({ text: msg }); return } catch (e) { if ((e as Error).name === 'AbortError') return } }
    try { await navigator.clipboard.writeText(msg); setSay('Copied. Paste it anywhere.') } catch { setSay(msg) }
  }
  return <><button className="btn primary" onClick={share}>Share result</button>{say && <p className="small" role="status">{say}</p>}</>
}

function Play({ r, bonus, stop }: { r: Run; bonus: boolean; stop: () => void }) {
  const a = useApp(), list = bonus ? r.set.bonus : r.set.main, off = bonus ? MAIN : 0
  const firstOpen = () => { const i = list.findIndex((_, k) => !r.answers.has(off + k)); return i < 0 ? list.length : i }
  const [i, setI] = useState(firstOpen), [ref, setRef] = useState('')
  const finish = () => { const main = r.set.main.map((_, k) => r.answers.get(k)); if (!bonus && !r.finish) a.store.add({ kind: 'set_finish', p: { run: r.run, date: r.date, score: main.filter(x => x?.ok).length, ms: main.reduce((s, x) => s + (x?.ms ?? 0), 0) } }); stop() }
  // All answered already, for example when the app closed right before the result.
  useEffect(() => { if (i >= list.length) finish() }, [i])
  const q = list[i]
  if (!q) return null
  const fresh = !a.plan.open(topicOf(q.key)), last = i + 1 >= list.length
  return (
    <div className="page run">
      <header className="top slim">
        <button className="iconbtn" aria-label="Leave. You can continue later" onClick={stop}><Icon n="x" /></button>
        <div className="grow"><div className="small">{i + 1} of {list.length}<span className="muted"> · {r.redo ? 'Redo, ' : ''}{bonus ? 'Bonus, ' : ''}Daily Set {prettyDay(r.date)}</span></div><div className="bar thin"><i style={{ width: `${100 * (i + (r.answers.has(off + i) ? 1 : 0)) / list.length}%` }} /></div></div>
      </header>
      <QuestionScreen key={i} q={q} fresh={fresh} nextLabel={last ? (bonus ? 'Finish bonus' : 'See my result') : 'Next'}
        onAnswer={g => setRef(a.store.add({ kind: 'answer', p: { key: q.key, sub: q.sub, d: q.d, seed: q.seed, ok: g.ok, guess: false, help: g.help, mistake: g.mistake, ms: g.ms, ans: g.ans, src: 'daily', sess: r.run, i: off + i, ...(fresh ? { fresh } : {}) } }).id)}
        onGuess={() => a.store.add({ kind: 'mark', p: { ref } })}
        onNext={() => { if (last) finish(); else setI(i + 1); window.scrollTo(0, 0) }} />
    </div>
  )
}
function Review({ r }: { r: Run }) {
  const all = [...r.set.main, ...(r.set.bonus.some((_, i) => r.answers.has(MAIN + i)) ? r.set.bonus : [])], [i, setI] = useState(0), q = all[i], x = r.answers.get(i)
  const a = useApp(), marked = x && a.x.answers.find(e => e.p === x)?.p.guess
  return (
    <Page title="Solutions" sub={longDay(r.date)} back={'daily/' + r.date}>
      <div className="qnav" role="group" aria-label="Questions">{all.map((_, k) => { const y = r.answers.get(k); return <button key={k} aria-label={`${k >= MAIN ? 'Bonus question ' + (k - MAIN + 1) : 'Question ' + (k + 1)}, ${!y ? 'not answered' : y.ok ? 'right' : 'wrong'}`} aria-current={k === i} className={'qn ' + (!y ? '' : y.ok ? 'good' : 'bad') + (k === i ? ' on' : '')} onClick={() => setI(k)}><span>{k >= MAIN ? 'B' + (k - MAIN + 1) : k + 1}</span><Icon n={!y ? 'dash' : y.ok ? 'check' : 'x'} size={14} /></button> })}</div>
      <div className="qmeta"><span>{topicById.get(topicOf(q.key))?.name}</span></div>
      <Reviewed q={q} ans={x?.ans} guess={x?.guess || marked} />
      <div className="row"><button className="btn" disabled={i === 0} onClick={() => setI(i - 1)}>Previous</button><button className="btn" disabled={i === all.length - 1} onClick={() => setI(i + 1)}>Next</button></div>
    </Page>
  )
}

export function History() {
  const a = useApp(), all = useMemo(() => history(a.x, a.today), [a.x, a.today])
  const [view, setView] = useState<'list' | 'cal'>('list'), [missed, setMissed] = useState(false)
  const rows = all.filter(r => !missed || r.status === 'missed')
  return (
    <Page title="Daily Set history" back="" sub={`Every set since ${prettyDay(LAUNCH_DATE, { month: 'long', day: 'numeric', year: 'numeric' })}`}>
      <Chips label="View" value={view} options={[['list', 'List'], ['cal', 'Calendar']]} onPick={setView} />
      {view === 'cal' ? <Calendar all={all} today={a.today} /> : <>
        <label className="switch"><input type="checkbox" checked={missed} onChange={e => setMissed(e.target.checked)} /><span>Missed only</span></label>
        {rows.length ? <ul className="list card tap">{rows.map(r => <li key={r.date}><button onClick={() => go('daily/' + r.date)}><span className="grow"><b>{r.date === a.today ? 'Today' : prettyDay(r.date, { weekday: 'short', month: 'short', day: 'numeric' })}</b><Status r={r} /></span><span className="r">{r.first?.finish ? score(r.first) : ''}{r.redos.some(z => z.finish) && <span className="small muted">Redo {score(r.redos.filter(z => z.finish).sort((p, q) => q.finish!.at - p.finish!.at)[0])}</span>}</span><Icon n="next" size={18} /></button></li>)}</ul>
          : <div className="card"><p>No missed sets.</p></div>}
      </>}
    </Page>
  )
}
function Calendar({ all, today }: { all: DayRec[]; today: Day }) {
  const months = [...new Set(all.map(r => r.date.slice(0, 7)))], [m, setM] = useState(0), by = new Map(all.map(r => [r.date, r]))
  const first = months[m] + '-01', lead = new Date(first + 'T12:00:00Z').getUTCDay(), cells: Day[] = []
  for (let d = first; d.startsWith(months[m]); d = addDays(d, 1)) cells.push(d)
  return (
    <div className="card">
      <div className="calhead"><button className="iconbtn" aria-label="Earlier month" disabled={m >= months.length - 1} onClick={() => setM(m + 1)}><Icon n="back" /></button><h2>{prettyDay(first, { month: 'long', year: 'numeric' })}</h2><button className="iconbtn" aria-label="Later month" disabled={m === 0} onClick={() => setM(m - 1)}><Icon n="next" /></button></div>
      <div className="cal">{['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <span key={i} className="dow">{d}</span>)}{Array.from({ length: lead }, (_, i) => <span key={'x' + i} />)}
        {cells.map(d => { const r = by.get(d), n = Number(d.slice(8)); return r ? <button key={d} className={'day s-' + r.status + (d === today ? ' today' : '')} aria-label={`${prettyDay(d)}, ${STATUS[r.status][0]}${r.first?.finish ? ', ' + score(r.first) : ''}`} onClick={() => go('daily/' + d)}><span>{n}</span>{r.first?.finish ? <b><Icon n={STATUS[r.status][1]} size={11} />{r.first.finish.score}</b> : <Icon n={STATUS[r.status][1]} size={14} />}</button> : <span key={d} className="day off">{n}</span> })}</div>
      <div className="key-row">{(['done', 'late', 'started', 'missed'] as const).map(s => <span key={s} className={'status s-' + s}><Icon n={STATUS[s][1]} size={16} />{STATUS[s][0]}</span>)}</div>
    </div>
  )
}
