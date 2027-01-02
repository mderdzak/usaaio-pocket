import { useState, type FormEvent } from 'react'
import { prettyDay } from '../core/dates'
import { UNLOCKED } from '../core/plan'
import { UNITS } from '../core/taxonomy'
import { failed } from '../data/backend'
import { api, go, plural, setting, useApp } from './app-state'
import { CodeScreen, Field, PlanPicker, themeOptions } from './Auth'
import { Chips, Confirm, Icon, Page, Sheet } from './bits'
import { HowLevels } from './Skills'
import { MoreTabs } from './Stats'

const WORDS = { synced: 'Synced', syncing: 'Syncing', waiting: 'Waiting to sync', signin: 'Log in to sync' }
export function SyncBadge() {
  const { store } = useApp()
  return <button className={'sync ' + store.state} aria-label={`${WORDS[store.state]}. Open settings`} onClick={() => go('settings')}><Icon n={store.state === 'synced' ? 'check' : 'clock'} size={16} />{WORDS[store.state]}</button>
}
/** Asks for the password again when the session on this device has ended. */
export function LoginAgain() {
  const a = useApp(), [open, setOpen] = useState(false), [pw, setPw] = useState(''), [show, setShow] = useState(false), [err, setErr] = useState('')
  if (a.store.state !== 'signin') return null
  return <><div className="banner"><span>Please log in again to sync. Your answers are safe on this device.</span><button className="btn mini" onClick={() => setOpen(true)}>Log in</button></div>
    {open && <Sheet title="Log in again" onClose={() => setOpen(false)}><form className="stack" onSubmit={async e => { e.preventDefault(); const r = await api.logIn(a.username, pw); if (failed(r)) return setErr(r.error); setOpen(false); void a.store.sync() }}>
      <input type="text" name="username" autoComplete="username" value={a.username} readOnly hidden /><p>Username: <b>{a.username}</b></p><Field label="Password" name="password" auto="current-password" value={pw} set={setPw} show={[show, setShow]} />{err && <p className="error" role="alert">{err}</p>}<button className="btn primary">Log in</button></form></Sheet>}</>
}
type Dialog = 'plan' | 'topics' | 'password' | 'code' | 'logout' | 'reset' | 'delete' | 'levels' | null
export function Settings() {
  const a = useApp(), { store, x, plan } = a, [dlg, setDlg] = useState<Dialog>(null), [say, setSay] = useState(''), [code, setCode] = useState(''), [busy, setBusy] = useState(false)
  if (code) return <CodeScreen code={code} title="Your new recovery code" text="The old code no longer works." onDone={() => { setCode(''); setSay('') }} />
  const close = () => setDlg(null)
  const download = async () => {
    setSay('Getting your data ready'); await store.sync()
    const evs = [...store.events.values()].sort((p, q) => p.at - q.at)
    const file = new File([JSON.stringify({ app: 'USAAIO Pocket', username: a.username, savedAt: new Date().toISOString(), about: 'Every answer, set, session and setting saved for this account. "at" is the time in milliseconds, "p" holds the details.', events: evs }, null, 1)], 'usaaio-pocket-data.json', { type: 'application/json' })
    // iPhone home screen apps cannot save downloads, but they can share a file.
    if (matchMedia('(display-mode: standalone)').matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return setSay('') } catch { /* fall through to a download */ } }
    const u = URL.createObjectURL(file), l = document.createElement('a'); l.href = u; l.download = file.name; l.click(); setTimeout(() => URL.revokeObjectURL(u), 10000); setSay(`Saved ${plural(evs.length, 'record')}.`)
  }
  const Row = ({ t, n, on, danger }: { t: string; n?: string; on: () => void; danger?: boolean }) => <li><button className={danger ? 'dangertext' : ''} onClick={on}><span className="grow">{t}{n && <span className="small muted">{n}</span>}</span><Icon n="next" size={18} /></button></li>
  const moved = UNITS.flatMap(u => u.topics).filter(t => typeof x.settings['topic:' + t.id] === 'number').length
  return (
    <Page title="You">
      <MoreTabs on="settings" />
      <section className="card"><div className="between"><div><span className="small muted">Signed in as</span><div className="uname">{a.username}</div></div><button className="btn mini" onClick={() => void store.sync()}>Sync now</button></div>
        <p className="small" role="status">{WORDS[store.state]}{store.pending ? `: ${plural(store.pending, 'change')} not sent yet` : ''}.{!store.local.works && ' This device cannot save data right now, so keep the app open until it says Synced.'}</p></section>
      <h2 className="outside">Study plan</h2>
      <ul className="list card tap">{Row({ t: 'Plan', n: plan.mode === 'all' ? 'Everything unlocked' : `Day 1 is ${prettyDay(plan.day1, { month: 'short', day: 'numeric', year: 'numeric' })}`, on: () => setDlg('plan') })}{Row({ t: 'Move topics', n: moved ? `${plural(moved, 'topic')} moved` : 'Open a topic early or push it later', on: () => setDlg('topics') })}</ul>
      <h2 className="outside">Look</h2>
      <div className="card"><Chips label="Theme" value={(x.settings.theme as string) ?? 'system'} options={themeOptions} onPick={v => setting(store, 'theme', v)} /></div>
      <h2 className="outside">Account</h2>
      <ul className="list card tap">{Row({ t: 'Change password', on: () => setDlg('password') })}{Row({ t: 'Get a new recovery code', n: api.me()?.needsCode ? 'You do not have one yet' : undefined, on: () => setDlg('code') })}{Row({ t: 'Download my data', on: () => void download() })}{Row({ t: 'Log out', on: async () => { if (busy) return; setBusy(true); if (store.pending) await store.sync(); setBusy(false); if (store.pending) setDlg('logout'); else void a.signOut() } })}</ul>
      {say && <p className="small" role="status">{say}</p>}
      <h2 className="outside">About</h2>
      <ul className="list card tap">{Row({ t: 'How levels work', on: () => setDlg('levels') })}{Row({ t: 'Privacy', n: 'What is saved, and why', on: () => go('privacy') })}</ul>
      <ul className="list card tap">{Row({ t: 'Reset progress', on: () => setDlg('reset'), danger: true })}{Row({ t: 'Delete my account', on: () => setDlg('delete'), danger: true })}</ul>
      <p className="small muted">Version {__BUILD__}. Practice questions are original and not official USAAIO material.</p>

      {dlg === 'levels' && <HowLevels onClose={close} />}
      {dlg === 'plan' && <Sheet title="Study plan" onClose={close}><PlanPicker value={plan.mode} day1={plan.mode === 'own' ? plan.day1 : a.today} yes="Save" onPick={p => { setting(store, 'plan', p.plan); if (p.day1) setting(store, 'day1', p.day1); close() }} /></Sheet>}
      {dlg === 'topics' && <MoveTopics onClose={close} />}
      {dlg === 'logout' && <Confirm title="Answers not synced yet" text={`${plural(store.pending, 'change')} on this device ${store.pending === 1 ? 'has' : 'have'} not reached your account. If you log out now, ${store.pending === 1 ? 'it is' : 'they are'} lost.`} yes="Log out and lose them" no="Stay logged in" danger onYes={() => void a.signOut()} onNo={close} />}
      {dlg === 'reset' && <Confirm title="Reset progress?" text="This clears your answers, levels, reviews, streak, Daily Set history and Formula Groups progress on every device. Your account and settings stay. It cannot be undone." yes="Reset my progress" danger onNo={close} onYes={async () => { close(); await store.reset(); setSay('Progress cleared.') }} />}
      {(dlg === 'password' || dlg === 'code' || dlg === 'delete') && <PasswordSheet kind={dlg} onClose={close} onCode={c => { close(); setCode(c) }} onSay={s => { close(); setSay(s) }} />}
    </Page>
  )
}
function PasswordSheet({ kind, onClose, onCode, onSay }: { kind: 'password' | 'code' | 'delete'; onClose: () => void; onCode: (c: string) => void; onSay: (s: string) => void }) {
  const a = useApp(), [cur, setCur] = useState(''), [next, setNext] = useState(''), [show, setShow] = useState(false), [sure, setSure] = useState(false), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setErr(''); setBusy(true)
    try {
      if (kind === 'password') { const r = await api.changePassword(cur, next); if (failed(r)) return setErr(r.error); return onSay('Password changed. Other devices need to log in again.') }
      if (kind === 'code') { const r = await api.newCode(cur); if (failed(r)) return setErr(r.error); return onCode(r.ok) }
      const r = await api.deleteAccount(cur); if (failed(r)) return setErr(r.error); await a.signOut()
    } finally { setBusy(false) }
  }
  return (
    <Sheet title={{ password: 'Change password', code: 'New recovery code', delete: 'Delete my account' }[kind]} onClose={onClose}>
      {kind === 'code' && <p>Your old code stops working as soon as you get a new one.</p>}
      {kind === 'delete' && <p>This removes your login and all saved data for good, on every device. It cannot be undone. You may want to download your data first.</p>}
      <form className="stack" onSubmit={submit}>
        <input type="text" name="username" autoComplete="username" value={a.username} readOnly hidden />
        <Field label={kind === 'password' ? 'Current password' : 'Password'} name="current" auto="current-password" value={cur} set={setCur} show={[show, setShow]} />
        {kind === 'password' && <Field label="New password" name="new" auto="new-password" value={next} set={setNext} show={[show, setShow]} note="At least 8 characters." />}
        {kind === 'delete' && <label className="switch"><input type="checkbox" checked={sure} onChange={e => setSure(e.target.checked)} /><span>Yes, delete everything</span></label>}
        {err && <p className="error" role="alert">{err}</p>}
        <button className={'btn ' + (kind === 'delete' ? 'danger' : 'primary')} disabled={busy || (kind === 'delete' && !sure)}>{busy ? 'One moment' : { password: 'Change password', code: 'Get a new code', delete: 'Delete my account' }[kind]}</button>
      </form>
    </Sheet>
  )
}
function MoveTopics({ onClose }: { onClose: () => void }) {
  const { store, x, plan } = useApp(), put = (t: string, v: number | null) => setting(store, 'topic:' + t, v)
  return (
    <Sheet title="Move topics" onClose={onClose}>
      <p className="small muted">{plan.mode === 'all' ? 'Everything is unlocked now. These days matter only when you follow a plan.' : 'Changes affect only your account. The Daily Set stays the same for everyone.'}</p>
      {UNITS.map(u => <section key={u.id}><h3>{u.name}</h3><ul className="list">{[...u.topics].sort((p, q) => plan.dayOf(p.id) - plan.dayOf(q.id)).map(t => { const d = plan.dayOf(t.id), early = d === UNLOCKED, changed = typeof x.settings['topic:' + t.id] === 'number'; return (
        <li key={t.id} className="mv"><div className="grow"><div>{t.name}</div><div className="small muted">{early ? 'Unlocked now' : `Day ${d}, ${prettyDay(plan.dateOf(t.id))}`}{changed ? ' · moved' : ''}</div></div>
          <div className="mvb">{!early && <><button className="iconbtn" aria-label={`${t.name}: one day earlier`} disabled={d <= 1} onClick={() => put(t.id, d - 1)}>−</button><button className="iconbtn" aria-label={`${t.name}: one day later`} onClick={() => put(t.id, d + 1)}>+</button></>}
            {changed ? <button className="btn mini" onClick={() => put(t.id, null)}>Undo</button> : !plan.open(t.id) && <button className="btn mini" onClick={() => put(t.id, UNLOCKED)}>Unlock</button>}</div></li>) })}</ul></section>)}
      <button className="btn primary" onClick={onClose}>Done</button>
    </Sheet>
  )
}
