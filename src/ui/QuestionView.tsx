import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { MISTAKES, type Mistake } from '../content/mistakes'
import { fr } from '../content/dsl'
import { exampleFor, answerText } from '../core/example'
import { parseAnswer, toFrac } from '../core/frac'
import { grade, type Answer, type Question } from '../core/question'
import { subById } from '../core/taxonomy'
import { Icon, Sheet } from './bits'
import { Code, Rich, Text } from './Rich'

export const DIFF = ['', 'Easy', 'Medium', 'Hard']
export const texNum = (x: number) => { const f = toFrac(x); return f ? fr(f[0], f[1]) : String(x) }

/** A typed answer such as "-3/4", with a real fraction bar. */
export function Typed({ s }: { s: string }) {
  const neg = s.startsWith('-'), b = neg ? s.slice(1) : s, [n, d] = b.split('/')
  return <span className="typed">{neg && <span>−</span>}{b.includes('/') ? <span className="frac"><span>{n || '\u00a0'}</span><span>{d || '\u00a0'}</span></span> : b}</span>
}
export function Keypad({ value, set, extra }: { value: string; set: (s: string) => void; extra?: ReactNode }) {
  const press = (k: string) => {
    if (k === 'del') return set(value.slice(0, -1))
    if (k === '-') return set(value.startsWith('-') ? value.slice(1) : '-' + value)
    if (value.length > 11) return
    const part = value.replace('-', '').split('/').pop()!
    if (k === '/' && (value.includes('/') || !/\d/.test(value))) return
    if (k === '.' && part.includes('.')) return
    set(value + k)
  }
  const ref = useRef(press); ref.current = press
  useEffect(() => { // also works with a real keyboard
    const f = (e: KeyboardEvent) => { if (document.querySelector('dialog[open]') || e.metaKey || e.ctrlKey) return; if (/^[0-9./-]$/.test(e.key)) { e.preventDefault(); ref.current(e.key) } else if (e.key === 'Backspace') ref.current('del') }
    window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f)
  }, [])
  const K = (k: string, label = k, c = '', face: ReactNode = k) => <button key={k} className={'key ' + c} aria-label={label} onClick={() => press(k)}>{face}</button>
  return (
    <div className="pad">
      {K('7')}{K('8')}{K('9')}{K('del', 'Delete', 'fn', <Icon n="del" />)}
      {K('4')}{K('5')}{K('6')}{K('-', 'Minus sign', 'fn', '−')}
      {K('1')}{K('2')}{K('3')}{K('/', 'Fraction bar', 'fn', <span className="fracicon"><i /><b /><i /></span>)}
      {K('0', '0', 'wide')}{K('.', 'Decimal point')}{extra ?? <span />}
    </div>
  )
}

/** Question text, code and answer area. After answering it shows what was right. */
export function Body({ q, value, set, done }: { q: Question; value: Answer | null; set: (a: Answer) => void; done: boolean }) {
  const mark = (i: number) => (!done ? (value === i ? ' on' : '') : i === q.right ? ' good' : value === i ? ' bad' : ' dim')
  const badge = (i: number) => done && (i === q.right ? <span className="tick"><Icon n="check" size={20} /><span className="sr">Right answer</span></span> : value === i ? <span className="tick"><Icon n="x" size={20} /><span className="sr">Your answer, wrong</span></span> : null)
  if (q.t === 'mc') return <div className="opts" role="radiogroup" aria-label="Answers">{q.opts!.map((o, i) => <button key={i} role="radio" aria-checked={value === i} disabled={done} className={'opt' + mark(i)} onClick={() => set(i)}><span className="letter">{'ABCD'[i]}</span><span className="grow"><Text>{o}</Text></span>{badge(i)}</button>)}</div>
  if (q.t === 'tf') return <div className="opts two" role="radiogroup" aria-label="Answers">{[1, 0].map(i => <button key={i} role="radio" aria-checked={value === i} disabled={done} className={'opt center' + mark(i)} onClick={() => set(i)}><span>{i ? 'True' : 'False'}</span>{badge(i)}</button>)}</div>
  if (q.t === 'spot') return (
    <div className="opts tight" role="radiogroup" aria-label="Lines">{q.lines!.map((l, i) => <button key={i} role="radio" aria-checked={value === i} disabled={done} className={'opt line' + (!done ? (value === i ? ' on' : '') : i === q.right ? ' good' : value === i ? ' bad' : '')} onClick={() => set(i)}><span className="letter">{i + 1}</span><span className="grow"><Text>{l}</Text></span>
      {done && i === q.right ? <span className="tag">The mistake</span> : done && value === i ? <span className="tick"><Icon n="x" size={20} /><span className="sr">Your answer, wrong</span></span> : null}</button>)}</div>)
  if (q.t === 'order') {
    const seq = Array.isArray(value) ? value : []
    if (done) return <ol className="opts tight plain">{q.seq!.map((s, i) => <li key={s} className={'opt line ' + (seq[i] === s ? 'good' : 'bad')}><span className="letter">{i + 1}</span><span className="grow"><Text>{q.steps![s]}</Text></span><span className="tick"><Icon n={seq[i] === s ? 'check' : 'x'} size={20} /><span className="sr">{seq[i] === s ? 'You had this step here' : 'You had another step here'}</span></span></li>)}</ol>
    return <div className="opts tight">{q.steps!.map((s, i) => { const at = seq.indexOf(i); return <button key={i} className={'opt line' + (at >= 0 ? ' on' : '')} aria-pressed={at >= 0} onClick={() => set(at >= 0 ? seq.filter(z => z !== i) : [...seq, i])}><span className="letter">{at >= 0 ? at + 1 : ''}</span><span className="grow"><Text>{s}</Text></span></button> })}</div>
  }
  return done ? null : <Keypad value={String(value ?? '')} set={set} />
}
/** The right answer, in the form the answer area uses. */
export const solved = (q: Question): Answer => (q.t === 'order' ? q.seq! : q.t === 'num' ? String(q.num) : q.right!)
const ready = (q: Question, a: Answer | null) => a !== null && (q.t === 'order' ? (a as number[]).length === q.steps!.length : q.t === 'num' ? parseAnswer(String(a)) !== null : true)

export function Feedback({ q, ans, guess }: { q: Question; ans: Answer; guess?: boolean }) {
  const g = grade(q, ans), m: Mistake | null = g.mistake
  return (
    <div className={'fb ' + (g.ok ? 'good' : 'bad')} role="status">
      <div className="fb-top"><Icon n={g.ok ? 'check' : 'x'} /><b>{g.ok ? 'Right' : 'Not quite'}</b>{guess && <span className="tag">Guessed</span>}</div>
      {q.t === 'num' && <div className="numline">{!g.ok && <span>You: <Typed s={String(ans)} /></span>}<span>Answer: <b><Rich>{`$${texNum(q.num!)}$`}</Rich></b></span></div>}
      <p><Rich>{q.sol}</Rich></p>
      {!g.ok && m && <p className="small muted">Likely slip: {MISTAKES[m].charAt(0).toLowerCase() + MISTAKES[m].slice(1)}.</p>}
    </div>
  )
}
export function Prompt({ q }: { q: Question }) { return <><p className="prompt"><Rich>{q.q}</Rich></p>{q.code && <Code>{q.code}</Code>}</> }
/** The question with an answer already filled in, for reviewing. */
export function Reviewed({ q, ans, guess }: { q: Question; ans?: Answer; guess?: boolean }) {
  return <><Prompt q={q} /><Body q={q} value={ans ?? null} set={() => {}} done />{ans !== undefined ? <Feedback q={q} ans={ans} guess={guess} /> : <div className="fb"><p><b>Not answered.</b> <Rich>{q.sol}</Rich></p></div>}</>
}
export function ExampleSheet({ q, onClose }: { q: Question; onClose: () => void }) {
  const { twin, written } = useMemo(() => exampleFor(q), [q])
  return (
    <Sheet title="Worked example" onClose={onClose}>
      {twin ? <div className="ex">
        <p className="label">Same type, other numbers</p>
        <Prompt q={twin} />
        {twin.t === 'num' ? <p className="exans">Answer: <Text>{answerText(twin, texNum)}</Text></p> : <Body q={twin} value={solved(twin)} set={() => {}} done />}
        <p className="label">Solution</p>
        <p><Rich>{twin.sol}</Rich></p>
      </div> : null}
      <div className="ex">
        <p className="label">{twin ? 'Another one, step by step' : 'Same idea, step by step'}</p>
        <p className="prompt"><Rich>{written.q}</Rich></p>{written.code && <Code>{written.code}</Code>}
        <ol className="steps">{written.steps.map((s, i) => <li key={i}><Rich>{s}</Rich></li>)}</ol>
      </div>
      <button className="btn primary" onClick={onClose}>Back to the question</button>
    </Sheet>
  )
}

export interface Given { ans: Answer; ok: boolean; mistake: Mistake | null; help: boolean; ms: number }
const KEYS: Record<Question['t'], string> = { mc: 'A to D: pick.', tf: 'T or F: pick.', spot: 'Number keys: pick a line.', order: 'Number keys: pick steps, counted from the top.', num: 'Type the answer.' }
/** One question on one screen, with hint, example, check, and what comes after. */
export function QuestionScreen({ q, onAnswer, onGuess, onNext, nextLabel, fresh, note, before }: {
  q: Question; onAnswer: (g: Given) => void; onGuess: () => void; onNext: () => void; nextLabel: string
  fresh?: boolean; note?: ReactNode; /** Answer given before a reload. */ before?: { ans: Answer; guess: boolean }
}) {
  const [value, set] = useState<Answer | null>(before?.ans ?? null), [done, setDone] = useState(!!before), [guess, setGuess] = useState(before?.guess ?? false)
  const [hint, setHint] = useState(false), [ex, setEx] = useState(false), help = useRef(false)
  // Time counts only while the app is on screen.
  const clock = useRef({ ms: 0, from: performance.now() }), fb = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const f = () => { const c = clock.current; if (document.hidden) c.ms += performance.now() - c.from; else c.from = performance.now() }
    document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f)
  }, [])
  const check = () => {
    if (done || !ready(q, value)) return
    const g = grade(q, value!), c = clock.current
    setDone(true); setHint(false)
    onAnswer({ ans: value!, ok: g.ok, mistake: g.mistake, help: help.current, ms: Math.min(300000, Math.round(c.ms + performance.now() - c.from)) })
  }
  useEffect(() => { if (done) fb.current?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }) }, [done])
  const showHint = () => { help.current = true; setHint(h => !h) }
  const showExample = () => { if (!done) help.current = true; setEx(true) }
  const guessed = () => { setGuess(true); onGuess() }
  // Keyboard on a computer: A to D or 1 to 4 picks, T and F for true or false, Enter checks and moves on, H hint, E example, G guessed.
  const key = useRef((_: KeyboardEvent) => {}); key.current = e => {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return
    const el = document.activeElement, k = e.key.toLowerCase()
    if (k === 'enter') { // a focused button outside the answers keeps its own Enter
      if (el && el !== document.body && !el.closest('.opts, .pad')) return
      e.preventDefault(); return done ? onNext() : check()
    }
    if (k === 'h' && !done) return showHint()
    if (k === 'e') return showExample()
    if (k === 'g' && done && !guess) return guessed()
    if (done || q.t === 'num') return
    if (q.t === 'tf') { if (k === 't' || k === 'f') set(k === 't' ? 1 : 0); return }
    const n = q.t === 'mc' ? 'abcd'.indexOf(k) : -1, i = n >= 0 ? n : /^[1-9]$/.test(k) ? Number(k) - 1 : -1
    if (i < 0 || i >= (q.opts ?? q.lines ?? q.steps)!.length) return
    if (q.t !== 'order') return set(i)
    const seq = Array.isArray(value) ? value : []; set(seq.includes(i) ? seq.filter(z => z !== i) : [...seq, i])
  }
  useEffect(() => { const f = (e: KeyboardEvent) => key.current(e); window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f) }, [])
  const sub = subById.get(q.sub)
  return (
    <div className="qs">
      <div className="qs-main">
        <div className="qmeta"><span>{sub?.name}</span><span aria-label="Difficulty">{DIFF[q.d]}</span>{fresh && <span className="tag">New to you</span>}</div>
        {note}
        <Prompt q={q} />
        {fresh && !done && <button className="btn soft" onClick={() => { help.current = true; setEx(true) }}>New topic: show an example first</button>}
        {hint && <div className="hint" role="status"><b>Hint</b> <Rich>{q.hint}</Rich></div>}
        <div className="spacer" />
        {q.t === 'num' && !done && <div className={'answer' + (value ? '' : ' empty')} aria-live="polite">{value ? <Typed s={String(value)} /> : 'Your answer'}</div>}
        {q.t === 'order' && !done && <p className="small muted">Tap the steps from first to last. Tap again to take one back.</p>}
        <Body q={q} value={value} set={a => { if (!done) set(a) }} done={done} />
        <div ref={fb} className="fbwrap">{done && <Feedback q={q} ans={value!} guess={guess} />}</div>
      </div>
      <div className="dock">
        {!done ? <>
          <div className="row"><button className="btn quiet" aria-expanded={hint} onClick={showHint}>Hint</button><button className="btn quiet" onClick={showExample}>Show an example</button></div>
          <button className="btn primary" disabled={!ready(q, value)} onClick={check}>Check</button>
        </> : <>
          <div className="row"><button className="btn quiet" aria-pressed={guess} disabled={guess} onClick={guessed}>{guess ? 'Marked as a guess' : 'I guessed'}</button><button className="btn quiet" onClick={showExample}>Show an example</button></div>
          <button className="btn primary" onClick={onNext}>{nextLabel}</button>
        </>}
        <p className="keys small muted">{done ? 'Enter: next. G: I guessed. E: example.' : `${KEYS[q.t]} Enter: check. H: hint. E: example.`}</p>
      </div>
      {ex && <ExampleSheet q={q} onClose={() => setEx(false)} />}
    </div>
  )
}
