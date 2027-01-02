import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { GROUPS } from '../content/groups'
import type { Boxes, Problem } from '../content/group-problems'
import { prettyDay } from '../core/dates'
import type { ConceptF, Recall } from '../core/events'
import { assigned, conceptById, conceptNo, correct, full, groupOf, hintFor, isRight, minutes, newSession, problemOf, readLink, resumed, sigOf, wholeGroup, withoutLink, type Assign, type FSession, type Mark, type Mode, type Plan } from '../core/groups'
import { plain, RECALL, summary } from '../core/plain'
import { go, setting, useApp, type AppState } from './app-state'
import { Icon, Page } from './bits'
import { Keypad, Typed } from './QuestionView'
import { Rich } from './Rich'

const ROUTE = 'groups/go'
const isOpen = (f: FSession | null): f is FSession => !!f && !f.over
const label = (c: string) => plain(conceptById.get(c)!.name)
const plannedMinutes = (p: Plan) => minutes(p.ids.length + p.extra.length)

// ---------- Starting, saving and ending a session ----------
function save(a: AppState, s: FSession, f: ConceptF, ms: number): FSession {
  a.store.add({ kind: 'session', p: { src: 'formula', sess: s.id, label: label(f.c), n: 1, right: correct(f) ? 1 : 0, ms, f } })
  return { ...s, ms: s.ms + ms, results: [...s.results, f] }
}
/** Ends the open session. What was already missed stays a miss, also when its problem was never tried. */
function close(a: AppState) {
  const s = a.store.formula
  if (isOpen(s) && s.recall && s.recall !== 'all' && !s.tries.length) {
    const slot = s.slots[s.i]
    save(a, s, { t: 'concept', i: s.i, c: slot.c, recall: s.recall, ok: false, v: slot.v, seed: slot.seed, sig: sigOf(problemOf(slot)), given: [] }, 0)
  }
  a.store.setFormula(null)
}
function begin(a: AppState, mode: Mode, p: Plan, assign?: string) {
  close(a)
  a.store.setFormula(newSession(a.fg, a.today, crypto.randomUUID(), mode, p.group, p.ids, p.extra, assign)); go(ROUTE)
}
const resume = (a: AppState) => { const s = a.store.formula; if (s) a.store.setFormula(resumed(s, a.fg, a.today)); go(ROUTE) }
const startAssigned = (a: AppState, t: Assign) => { const s = a.store.formula; if (isOpen(s) && s.assign === t.key) resume(a); else begin(a, 'assign', assigned(a.fg, a.today, t), t.key) }

/** Opens an assignment link once the person is logged in. The address keeps it through logging in, because that does not load a new page. */
export function useAssignment(a: AppState) {
  useEffect(() => {
    const link = readLink(location.search)
    if (!link) return
    history.replaceState(null, '', location.pathname + withoutLink(location.search) + location.hash)
    if (link === 'bad') return go('groups')
    const old = a.fg.assign, again = old && old.group === link.group && String(old.concepts) === String(link.concepts)
    const t: Assign = again ? old : { key: crypto.randomUUID(), ...link, day: a.today }
    if (!again) setting(a.store, 'formulaAssign', t)
    const s = a.store.formula
    // Another session with saved answers is open: show both, so a tap on a link never throws it away.
    if (isOpen(s) && s.assign !== t.key && s.results.length) return go('groups')
    startAssigned(a, t)
  }, [])
}

// ---------- Home and the list of groups ----------
/** What to do now: go on, the assignment, or the next group in the rotation. */
function Now({ home }: { home?: boolean }) {
  const a = useApp(), { fg, store } = a, s = store.formula, open = isOpen(s), t = fg.assign, today = fg.done?.day === a.today ? fg.done.group : null
  const parts: ReactNode[] = []
  if (open) parts.push(<div key="open" className="stack"><p><b>{s.mode === 'redo' ? `Group ${s.group}, second round` : `Group ${s.group}`}</b> is in progress. {s.results.length} of {s.slots.length} done.</p>
    <div className="row">{!home && <button className="btn" onClick={() => close(a)}>End it</button>}<button className="btn primary" onClick={() => resume(a)}>Continue</button></div></div>)
  if (t && !(open && s.assign === t.key)) {
    const p = assigned(fg, a.today, t)
    parts.push(<div key="assign" className="stack"><p><b>Assigned for today: Group {t.group}</b>{t.concepts && p.ids.length < groupOf(t.group)!.concepts.length ? `, ${p.ids.length === 1 ? 'concept' : 'concepts'} ${t.concepts.join(', ')}` : ''}<span className="small muted block">{plannedMinutes(p)}</span></p>
      <button className={'btn' + (open ? '' : ' primary')} onClick={() => startAssigned(a, t)}>{open ? 'Start the assignment' : 'Start'}</button></div>)
  } else if (!open) {
    if (fg.ask) parts.push(home
      ? <div key="ask" className="stack"><p>Recall 4 formulas from memory, then use each one. Pick the group to start with.<span className="small muted block">{minutes(4)}</span></p><button className="btn primary" onClick={() => go('groups')}>Choose a group</button></div>
      : <div key="ask" className="stack"><p>Which group do you want to start with? After that the groups take turns.</p><div className="row">{GROUPS.map(g => <button key={g.n} className="btn" onClick={() => { setting(store, 'formulaStart', g.n); window.scrollTo(0, 0) }}>Group {g.n}</button>)}</div></div>)
    else if (fg.next) parts.push(<div key="next" className="stack"><p>{today !== null && <span className="small muted block">Group {today} is done for today.</span>}<b>{today !== null ? 'Next' : "Today's group"}: Group {fg.next.group}</b><span className="small muted block">{plannedMinutes(fg.next)}{fg.next.extra.length ? `, with ${fg.next.extra.length} missed last time` : ''}</span></p>
      <button className={'btn' + (today !== null ? '' : ' primary')} onClick={() => begin(a, 'today', fg.next!)}>Start</button></div>)
    else parts.push(<p key="none">Every concept is mastered and nothing is due{fg.nextDue ? ` until ${prettyDay(fg.nextDue)}` : ''}. You can still practice any group.</p>)
  }
  return <>{parts}</>
}
export function FormulaCard() {
  return <section className="card fg"><div className="between"><h2>Formula Groups</h2><button className="link" onClick={() => go('groups')}>All groups</button></div><Now home /></section>
}
const MarkTag = ({ m }: { m: Mark }) => <span className={'tag mark-' + m.toLowerCase()}>{m}</span>
export function Groups() {
  const a = useApp(), { fg } = a
  return (
    <Page title="Formula Groups" back="">
      <section className="card"><Now /></section>
      {GROUPS.map(g => {
        const last = g.concepts.map(c => fg.c.get(c.id)!.last).filter(Boolean).sort().at(-1)
        return (
          <section key={g.n} className="card" aria-label={`Group ${g.n}`}>
            <div className="between"><h2>Group {g.n}</h2><span className="small muted">{last ? `Last practiced ${prettyDay(last)}` : 'Not practiced yet'}</span></div>
            <ul className="list">{g.concepts.map(c => { const s = fg.c.get(c.id)!; return (
              <li key={c.id}><div className="grow"><Rich>{c.name}</Rich><span className="small muted markline"><MarkTag m={s.mark} />{s.last && prettyDay(s.last)}</span></div>
                <button className="btn mini" aria-label={`Practice ${label(c.id)}`} onClick={() => begin(a, 'concept', { group: g.n, ids: [c.id], extra: [] })}>Practice</button></li>) })}</ul>
            <button className="btn" onClick={() => begin(a, 'group', wholeGroup(fg, a.today, g.n))}>Practice Group {g.n}</button>
          </section>)
      })}
      <p className="small muted">Mastered means correct on 3 different days in a row. After that a concept comes back about once a week, and one miss puts it back to Learning.</p>
    </Page>
  )
}

// ---------- A session ----------
export function GroupRun() {
  const a = useApp(), s = a.store.formula
  if (!s) return <Page title="Formula Groups" back="groups"><div className="card"><p>No session is open.</p><button className="btn primary" onClick={() => go('groups')}>See the groups</button></div></Page>
  if (s.over) return <Results s={s} />
  const total = s.slots.length
  return (
    <div className="page run">
      <header className="top slim">
        <button className="iconbtn" aria-label="Leave. You can continue later" onClick={() => go('')}><Icon n="x" /></button>
        <div className="grow"><div className="small">{s.i + 1} of {total}<span className="muted"> · Group {s.slots[s.i].extra ? conceptNo(s.slots[s.i].c).group : s.group}</span></div><div className="bar thin"><i style={{ width: `${(100 * (s.i + (s.step === 'after' ? 1 : 0))) / total}%` }} /></div></div>
      </header>
      <Step key={s.id + s.i} s={s} />
    </div>
  )
}
function Step({ s }: { s: FSession }) {
  const a = useApp(), slot = s.slots[s.i], c = conceptById.get(slot.c)!, p = useMemo(() => problemOf(slot), [slot.c, slot.v, slot.seed]), from = useRef(Date.now())
  const put = (x: Partial<FSession>, base: FSession = s) => a.store.setFormula({ ...base, ...x })
  const step = (x: Partial<FSession>) => { put(x); window.scrollTo(0, 0) }
  const next = () => {
    if (s.i + 1 < s.slots.length) return step({ i: s.i + 1, step: 'recall', recall: undefined, tries: [], right: false })
    a.store.add({ kind: 'session', p: { src: 'formula', sess: s.id, label: `Formula Group ${s.group}`, n: s.results.length, right: s.results.filter(correct).length, ms: s.ms, f: { t: 'end', group: s.group, counts: s.counts, ...(s.assign ? { assign: s.assign } : {}) } } })
    step({ over: true })
  }
  const check = (given: string[]) => {
    if (!full(p, given) || s.step !== 'use') return
    const right = isRight(p, given), tries = [...s.tries, given]
    // Only the first try counts, and it is saved at once.
    const base = s.tries.length ? s : save(a, s, { t: 'concept', i: s.i, c: slot.c, recall: s.recall!, ok: right, v: slot.v, seed: slot.seed, sig: sigOf(p), given }, Math.min(300000, Date.now() - from.current))
    put({ tries, right, step: right || tries.length > 1 ? 'after' : 'use' }, base)
  }
  if (s.step === 'recall') return (
    <div className="qs">
      <div className="qs-main recall">{slot.extra && <span className="tag">Missed last time</span>}<h1><Rich>{c.name}</Rich></h1><p className="muted">Say or picture the whole formula.</p></div>
      <div className="dock"><button className="btn primary big" onClick={() => step({ step: 'check' })}>Reveal</button></div>
    </div>)
  if (s.step === 'check') return (
    <div className="qs">
      <div className="qs-main">
        <h2><Rich>{c.name}</Rich></h2>
        <ConceptCard id={c.id} />
      </div>
      <div className="dock">
        <p className="small muted center">How much did you have before you tapped Reveal?</p>
        <div className="row">{(['all', 'part', 'blank'] as Recall[]).map(k => <button key={k} className="btn" onClick={() => step({ step: 'use', recall: k })}>{RECALL[k]}</button>)}</div>
      </div>
    </div>)
  return <Use s={s} p={p} check={check} next={next} />
}
/** The formula, then the usual mistakes, high enough to be seen before grading, then the variables and the reason it works. */
export function ConceptCard({ id }: { id: string }) {
  const c = conceptById.get(id)!
  return <>
    <div className="card formula">{c.tex.map(t => <Rich key={t}>{`$$${t}$$`}</Rich>)}</div>
    <div className="hint slips"><b>Usual {c.mistakes.length === 1 ? 'mistake' : 'mistakes'}</b><ul className="bul">{c.mistakes.map(m => <li key={m}><Rich>{m}</Rich></li>)}</ul></div>
    <div className="card formula"><dl className="vars">{c.vars.map(([v, m]) => <div key={v}><dt><Rich>{`$${v}$`}</Rich></dt><dd><Rich>{m}</Rich></dd></div>)}</dl>
      <p><b>Why it works:</b> <Rich>{c.why}</Rich></p></div>
  </>
}
const NAMES: Partial<Record<Boxes['t'], string[]>> = { point: ['x', 'y'], range: ['Lower end', 'Upper end'], shape: ['Rows', 'Columns'], mat: ['Row 1, column 1', 'Row 1, column 2', 'Row 2, column 1', 'Row 2, column 2'], num: ['Your answer'] }
/** The boxes to fill in, laid out like the answer itself. */
export function AnswerBoxes({ p, value, at, pick, done }: { p: Problem; value: string[]; at: number; pick: (i: number) => void; done: boolean }) {
  const b = p.boxes, box = (i: number) => <button key={i} className={'box' + (!done && at === i ? ' on' : '') + (value[i] ? '' : ' none')} disabled={done} aria-label={`${NAMES[b.t]?.[i] ?? `Entry ${i + 1}`}: ${value[i] || 'empty'}`} aria-current={!done && at === i ? 'true' : undefined} onClick={() => pick(i)}>{value[i] ? <Typed s={value[i]} /> : ''}</button>
  const m = (t: string) => <Rich>{`$${t}$`}</Rich>
  switch (b.t) {
    case 'num': return <div className="boxes">{box(0)}</div>
    case 'vec': return <div className="boxes"><span className="big">⟨</span>{p.a.map((_, i) => <span key={i} className="boxes in">{i > 0 && <span>,</span>}{box(i)}</span>)}<span className="big">⟩</span></div>
    case 'point': return <div className="boxes">{m('x =')}{box(0)}{m('y =')}{box(1)}</div>
    case 'range': return <div className="boxes">{box(0)}{m('< \\eta <')}{box(1)}</div>
    case 'shape': return <div className="boxes">{box(0)}{m('\\times')}{box(1)}</div>
    case 'mat': return <div className="boxes matrix">{[0, 1, 2, 3].map(box)}</div>
    case 'yesno': return null
  }
}
export function YesNo({ ms, value, set, done }: { ms: string[]; value: string[]; set: (v: string[]) => void; done: boolean }) {
  return <ul className="yesno">{ms.map((t, i) => <li key={i} className="card"><Rich>{`$${t}$`}</Rich><div className="seg two" role="radiogroup" aria-label={`Matrix ${i + 1}`}>{['1', '0'].map(k => <button key={k} role="radio" aria-checked={value[i] === k} disabled={done} className={value[i] === k ? 'on' : ''} onClick={() => set(ms.map((_, j) => (j === i ? k : value[j] ?? '')))}>{k === '1' ? 'Yes' : 'No'}</button>)}</div></li>)}</ul>
}
function Use({ s, p, check, next }: { s: FSession; p: Problem; check: (g: string[]) => void; next: () => void }) {
  const done = s.step === 'after', last = s.tries.at(-1), size = p.a.length
  const [value, setValue] = useState<string[]>(() => last ?? Array.from({ length: size }, () => '')), [at, setAt] = useState(0), [sol, setSol] = useState(false), fb = useRef<HTMLDivElement>(null)
  const ready = full(p, value) && !(last && !done && String(last) === String(value)), yn = p.boxes.t === 'yesno'
  useEffect(() => { if (last) fb.current?.scrollIntoView({ block: 'nearest' }) }, [s.tries.length, sol])
  const key = useRef((_: KeyboardEvent) => {}); key.current = e => {
    if (e.key !== 'Enter' || e.repeat) return
    const el = document.activeElement
    if (el && el !== document.body && !el.closest('.pad, .boxes')) return
    e.preventDefault(); if (done) next(); else if (ready) check(value); else if (!yn) setAt((at + 1) % size)
  }
  useEffect(() => { const f = (e: KeyboardEvent) => key.current(e); window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f) }, [])
  const first = s.results.at(-1), missed = first && !correct(first)
  return (
    <div className="qs">
      <div className="qs-main">
        <div className="qmeta"><span><Rich>{conceptById.get(s.slots[s.i].c)!.name}</Rich></span></div>
        <p className="prompt"><Rich>{p.q}</Rich></p>
        <div className="spacer" />
        {p.boxes.t === 'yesno' ? <YesNo ms={p.boxes.ms} value={value} set={setValue} done={done} /> : <AnswerBoxes p={p} value={value} at={at} pick={setAt} done={done} />}
        <div ref={fb} className="fbwrap">
          {last && !done && <div className="fb bad" role="status"><div className="fb-top"><Icon n="x" /><b>Not yet</b></div><p><b>What to do next:</b> <Rich>{hintFor(p, last)}</Rich></p></div>}
          {done && <div className={'fb ' + (s.right ? 'good' : 'bad')} role="status"><div className="fb-top"><Icon n={s.right ? 'check' : 'x'} /><b>{s.right ? (s.tries.length > 1 ? 'Right this time' : 'Right') : 'Still not right'}</b></div>
            {s.right ? missed && <p>{s.tries.length > 1 ? 'The first try counts, so this is a miss and comes back next time.' : 'You did not have the whole formula, so this is a miss and comes back next time.'}</p> : !sol && <p>Look at the full solution before you move on.</p>}
            {sol && <ol className="steps">{p.sol.map((t, i) => <li key={i}><Rich>{t}</Rich></li>)}</ol>}</div>}
        </div>
        {!done && !yn && <Keypad value={value[at]} set={t => setValue(v => v.map((z, i) => (i === at ? t : z)))} extra={size > 1 ? <button className="key fn" aria-label="Next box" onClick={() => setAt((at + 1) % size)}><Icon n="next" /></button> : undefined} />}
      </div>
      <div className="dock">
        {!done ? <button className="btn primary" disabled={!ready} onClick={() => check(value)}>{last ? 'Try again' : 'Check'}</button>
          : <div className="row">{!sol && <button className={'btn' + (s.right ? '' : ' primary')} onClick={() => setSol(true)}>Full solution</button>}<button className={'btn' + (s.right || sol ? ' primary' : '')} onClick={next}>{s.i + 1 < s.slots.length ? 'Next' : 'See results'}</button></div>}
      </div>
    </div>
  )
}

function Results({ s }: { s: FSession }) {
  const a = useApp(), right = s.results.filter(correct).length, missed = [...new Set(s.results.filter(r => !correct(r)).map(r => r.c))], [say, setSay] = useState('')
  const text = summary(s, a.fg), leave = (to: string) => { a.store.setFormula(null); go(to, true) }
  const copy = async () => { try { await navigator.clipboard.writeText(text); setSay('Copied. Paste it into your Claude chat.') } catch { setSay('Copying did not work here. Press and hold the text below to copy it.') } }
  return (
    <Page title="Session done" sub={`Group ${s.group}${s.mode === 'redo' ? ', second round' : ''}`}>
      <div className="card center"><div className="hero">{right}<span> of {s.results.length}</span></div><p className="muted">recalled in full and right on the first try</p></div>
      <ul className="list card">{s.results.map((r, i) => <li key={i}><span className={'mk ' + (correct(r) ? 'good' : 'bad')}><Icon n={correct(r) ? 'check' : 'x'} /></span><div className="grow"><Rich>{conceptById.get(r.c)!.name}</Rich><span className="small muted">Recall: {RECALL[r.recall]}. Problem: {r.ok ? 'right' : 'missed'}.</span></div><b className="small">{correct(r) ? 'Correct' : 'Missed'}</b></li>)}</ul>
      <p className="muted">{a.fg.next ? `Next: Group ${a.fg.next.group}.` : 'Every concept is mastered and nothing is due.'}{missed.length > 0 && ` What you missed comes back in your next day's session.`}</p>
      <div className="stack">
        {missed.length > 0 && <button className="btn primary" onClick={() => begin(a, 'redo', { group: s.group, ids: missed, extra: [] })}>Redo the missed {missed.length === 1 ? 'one' : 'ones'} with new numbers</button>}
        <button className="btn" onClick={() => void copy()}>Copy for Claude</button>
        {say && <p className="small" role="status">{say}</p>}{say.startsWith('Copying') && <pre className="code" style={{ userSelect: 'all', WebkitUserSelect: 'all' }}>{text}</pre>}
        <button className={'btn' + (missed.length ? '' : ' primary')} onClick={() => leave('')}>Done</button>
      </div>
    </Page>
  )
}
