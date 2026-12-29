import { useState, type FormEvent, type ReactNode } from 'react'
import { DEFAULT_DAY_1 } from '../config/schedule'
import { isDay, localDay, prettyDay } from '../core/dates'
import { failed, MIN_PASSWORD, USERNAME, type Me } from '../data/backend'
import { api, go } from './app-state'
import { Chips } from './bits'
import { Privacy } from './Privacy'

export function Field({ label, value, set, type = 'text', auto, note, name, show }: { label: string; value: string; set: (s: string) => void; type?: string; auto: string; note?: ReactNode; name: string; show?: [boolean, (b: boolean) => void] }) {
  return (
    <label className="input"><span className="label">{label}</span>
      <span className="inbox"><input name={name} type={show ? (show[0] ? 'text' : 'password') : type} value={value} onChange={e => set(e.target.value)} autoComplete={auto} autoCapitalize="none" autoCorrect="off" spellCheck={false} required />
        {show && <button type="button" className="link" aria-label={show[0] ? 'Hide password' : 'Show password'} onClick={() => show[1](!show[0])}>{show[0] ? 'Hide' : 'Show'}</button>}</span>
      {note && <span className="small muted">{note}</span>}
    </label>
  )
}
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]
const idea = () => `${pick(['quiet', 'brave', 'sunny', 'swift', 'lucky', 'clever', 'cosmic', 'gentle'])}_${pick(['tensor', 'kernel', 'vector', 'pixel', 'matrix', 'neuron', 'photon', 'otter'])}_${10 + Math.floor(Math.random() * 990)}`

export function Welcome({ onIn }: { onIn: (m: Me, code?: string) => void }) {
  const [mode, setMode] = useState<'up' | 'in' | 'forgot' | 'privacy'>('up'), [name, setName] = useState(''), [pw, setPw] = useState(''), [show, setShow] = useState(false), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [code, setCode] = useState(''), [fresh, setFresh] = useState('')
  const to = (m: typeof mode) => { setMode(m); setErr(''); setPw(''); window.scrollTo(0, 0) }
  const submit = async (e: FormEvent) => {
    e.preventDefault(); if (busy) return
    setErr('')
    if (mode !== 'in' && !USERNAME.test(name.trim())) return setErr('Use 3 to 20 letters, numbers or underscores for the username.')
    if (mode !== 'in' && pw.length < MIN_PASSWORD) return setErr('Use at least 8 characters for the password.')
    setBusy(true)
    try {
      if (mode === 'up') { const r = await api.signUp(name, pw); if (failed(r)) return setErr(r.error); const c = await api.newCode(); return onIn(r.ok, failed(c) ? '' : c.ok) }
      if (mode === 'in') { const r = await api.logIn(name, pw); if (failed(r)) return setErr(r.error); return onIn(r.ok) }
      const r = await api.reset(name, code, pw)
      if (failed(r)) return setErr(r.error)
      setFresh(r.ok)
    } finally { setBusy(false) }
  }
  if (mode === 'privacy') return <Privacy onBack={() => setMode('up')} />
  if (fresh) return <CodeScreen code={fresh} title="Password changed" text="Your old recovery code no longer works. This is your new one." onDone={async () => { const r = await api.logIn(name, pw); if (failed(r)) { setFresh(''); to('in'); setErr(r.error) } else onIn(r.ok) }} />
  return (
    <main className="page auth">
      <header className="brand"><h1>USAAIO Pocket</h1><p className="muted">Short practice for USAAIO Round 1. No paper needed.</p></header>
      {mode !== 'forgot' ? <div className="seg two" role="tablist" aria-label="Account"><button role="tab" aria-selected={mode === 'up'} className={mode === 'up' ? 'on' : ''} onClick={() => to('up')}>Sign up</button><button role="tab" aria-selected={mode === 'in'} className={mode === 'in' ? 'on' : ''} onClick={() => to('in')}>Log in</button></div> : <h2>Reset your password</h2>}
      <form onSubmit={submit} className="stack" key={mode}>
        <Field label="Username" name="username" auto="username" value={name} set={setName} note={mode === 'up' ? <>Pick one that is not your real name. <button type="button" className="link inline" onClick={() => setName(idea())}>Suggest one</button></> : undefined} />
        {mode === 'forgot' && <Field label="Recovery code" name="code" auto="off" value={code} set={setCode} note="You got it when you signed up. Dashes and capital letters do not matter." />}
        <Field label={mode === 'forgot' ? 'New password' : 'Password'} name="password" auto={mode === 'in' ? 'current-password' : 'new-password'} value={pw} set={setPw} show={[show, setShow]} note={mode === 'in' ? undefined : 'At least 8 characters.'} />
        {err && <p className="error" role="alert">{err}</p>}
        {mode === 'up' && <p className="small">You must be 13 or older to use this app.</p>}
        <button className="btn primary big" disabled={busy}>{busy ? 'One moment' : mode === 'up' ? 'Create account' : mode === 'in' ? 'Log in' : 'Set new password'}</button>
      </form>
      {mode === 'in' && <button className="link" onClick={() => to('forgot')}>Forgot password</button>}
      {mode === 'forgot' && <button className="link" onClick={() => to('in')}>Back to log in</button>}
      {mode === 'up' && <button className="link" onClick={() => to('privacy')}>What is saved, and why</button>}
      <p className="small muted">Signing in needs internet the first time. After that everything works offline.</p>
    </main>
  )
}
export function CodeScreen({ code, title = 'Save your recovery code', text, onDone }: { code: string; title?: string; text?: string; onDone: () => void }) {
  const [say, setSay] = useState(''), [sure, setSure] = useState(false)
  const copy = async () => { try { await navigator.clipboard.writeText(code); setSay('Copied. Paste it somewhere safe, such as your password manager.') } catch { setSay('Copying did not work here. Press and hold the code to select it, or write it down.') } }
  return (
    <main className="page auth">
      <header className="brand"><h1>{title}</h1></header>
      {text && <p>{text}</p>}
      <div className="code-big" aria-label="Recovery code">{code}</div>
      <button className="btn primary" onClick={copy}>Copy</button>
      {say && <p role="status" className="small">{say}</p>}
      <p><b>Save it now. It is shown only once.</b> The app has no email address for you. If you forget your password and do not have this code, the password cannot be reset.</p>
      <label className="switch"><input type="checkbox" checked={sure} onChange={e => setSure(e.target.checked)} /><span>I saved my code</span></label>
      <button className="btn" disabled={!sure} onClick={onDone}>Continue</button>
    </main>
  )
}
/** The code could not be made right after sign up, for example because the connection dropped. */
export function NeedCode({ onCode, onLater }: { onCode: (c: string) => void; onLater: () => void }) {
  const [pw, setPw] = useState(''), [show, setShow] = useState(false), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  return (
    <main className="page auth"><header className="brand"><h1>One more step</h1></header>
      <p>Your account is ready, but your recovery code could not be made yet. Without it, a forgotten password cannot be reset.</p>
      <form className="stack" onSubmit={async e => { e.preventDefault(); setBusy(true); const r = await api.newCode(pw); setBusy(false); if (failed(r)) setErr(r.error); else onCode(r.ok) }}>
        <Field label="Password" name="password" auto="current-password" value={pw} set={setPw} show={[show, setShow]} />
        {err && <p className="error" role="alert">{err}</p>}
        <button className="btn primary" disabled={busy}>Get my recovery code</button><button type="button" className="btn" onClick={onLater}>Later, in Settings</button>
      </form></main>
  )
}
export type PlanPick = { plan: 'default' | 'own' | 'all'; day1?: string }
export function PlanPicker({ value, day1, onPick, yes }: { value: PlanPick['plan']; day1: string; onPick: (p: PlanPick) => void; yes: string }) {
  const [p, setP] = useState(value), [d, setD] = useState(day1)
  const opts: [PlanPick['plan'], string, string][] = [['default', `Follow the Day 1 = ${prettyDay(DEFAULT_DAY_1, { month: 'short', day: 'numeric', year: 'numeric' })} plan`, 'New topics open on the shared schedule, together with your friends.'], ['own', 'Start my own plan', 'The same order of topics, starting on a day you choose.'], ['all', 'Unlock everything', 'Every topic is open right away.']]
  return (
    <>
      <div className="opts" role="radiogroup" aria-label="Study plan">{opts.map(([k, t, n]) => <button key={k} role="radio" aria-checked={p === k} className={'opt planopt' + (p === k ? ' on' : '')} onClick={() => setP(k)}><span className="grow"><b>{t}</b><span className="small muted">{n}</span></span></button>)}</div>
      {p === 'own' && <label className="input"><span className="label">Day 1</span><span className="inbox"><input type="date" value={d} onChange={e => setD(e.target.value)} /></span></label>}
      <button className="btn primary big" disabled={p === 'own' && !isDay(d)} onClick={() => onPick(p === 'own' ? { plan: p, day1: d } : { plan: p })}>{yes}</button>
    </>
  )
}
export function ChoosePlan({ onPick }: { onPick: (p: PlanPick) => void }) {
  return <main className="page auth"><header className="brand"><h1>Pick a study plan</h1><p className="muted">It decides which topics quick sessions use. You can change it later.</p></header><PlanPicker value="default" day1={localDay()} yes="Continue" onPick={p => { onPick(p); go('', true) }} /></main>
}
export const themeOptions: Parameters<typeof Chips<string>>[0]['options'] = [['system', 'System'], ['light', 'Light'], ['dark', 'Dark']]
