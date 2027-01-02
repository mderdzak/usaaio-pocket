import { useCallback, useEffect, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { Store } from '../data/store'
import type { Me } from '../data/backend'
import { api, configured, Ctx, go, keys, setting, useApp, useAppState, useRoute } from './app-state'
import { ChoosePlan, CodeScreen, NeedCode, Welcome } from './Auth'
import { Icon } from './bits'
import { Daily, History } from './Daily'
import { Formulas } from './Formulas'
import { GroupRun, Groups, useAssignment } from './Groups'
import { Home } from './Home'
import { Practice } from './Practice'
import { Privacy } from './Privacy'
import { Sections } from './Sections'
import { LoginAgain, Settings } from './Settings'
import { Skills } from './Skills'
import { Stats } from './Stats'

/** Shows the saved theme. index.html does the same before the app loads, so the screen does not flash. */
function paint() {
  const t = keys.getItem('aio.theme'), dark = t === 'dark' || (t !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#12161d' : '#f5f6f8')
}
paint(); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', paint)

export function App() {
  const [me, setMe] = useState<Me | null>(() => (configured ? api.me() : null)), [store, setStore] = useState<Store | null>(null), [code, setCode] = useState<string | null>(null), [firstTime, setFirst] = useState(false)
  useEffect(() => {
    if (!me) { setStore(null); return }
    let gone = false; const s = new Store(me.id, api)
    void (async () => {
      await s.open()
      // A new device shows the account's progress before the first screen, when the internet is there.
      if (!s.events.size && navigator.onLine) await Promise.race([s.sync(), new Promise(r => setTimeout(r, 8000))])
      if (gone) return s.close()
      setStore(s); void s.sync(); void navigator.storage?.persist?.().catch(() => {})
    })()
    const go = () => { if (!document.hidden) void s.sync() }, t = setInterval(go, 60000)
    window.addEventListener('online', go); document.addEventListener('visibilitychange', go)
    return () => { gone = true; clearInterval(t); window.removeEventListener('online', go); document.removeEventListener('visibilitychange', go); s.close() }
  }, [me?.id])
  const signOut = useCallback(async () => { await store?.wipe(); await api.logOut(); keys.removeItem('aio.theme'); location.replace('#/'); location.reload() }, [store])

  if (!configured) return <main className="page auth"><header className="brand"><h1>USAAIO Pocket</h1></header><div className="card"><h2>Setup needed</h2><p>This copy of the app is not connected to its account service yet. The person who runs it can follow the steps in the README.</p></div></main>
  if (!me) return <Welcome onIn={(m, c) => { if (c !== undefined) { setFirst(true); setCode(c) } setMe(m) }} />
  if (code) return <CodeScreen code={code} onDone={() => setCode(null)} />
  if (code === '') return <NeedCode onCode={setCode} onLater={() => setCode(null)} />
  if (!store) return <main className="page auth"><p className="muted loading" role="status">Loading your progress</p></main>
  return <SignedIn store={store} me={me} signOut={signOut} firstTime={firstTime} />
}
const TABS: [string, string, string, string[]][] = [['', 'Home', 'home', ['', 'history', 'daily', 'groups']], ['sections', 'Sections', 'grid', ['sections']], ['skills', 'Skills', 'bars', ['skills']], ['formulas', 'Formulas', 'sigma', ['formulas']], ['stats', 'You', 'user', ['stats', 'settings', 'privacy']]]

function SignedIn({ store, me, signOut, firstTime }: { store: Store; me: Me; signOut: () => Promise<void>; firstTime: boolean }) {
  const a = useAppState(store, me.username, signOut), [r = '', p1, p2] = useRoute(), [skipped, setSkip] = useState(false)
  const theme = (a.x.settings.theme as string) ?? 'system'
  useEffect(() => { keys.setItem('aio.theme', theme); paint() }, [theme])
  useAssignment(a)
  // Asked right after sign up, or on the first sync that shows no plan was picked.
  if (!a.x.settings.plan && !skipped && (firstTime || store.state === 'synced')) return <ChoosePlan onPick={p => { setting(store, 'plan', p.plan); if (p.day1) setting(store, 'day1', p.day1); setSkip(true) }} />
  const screen = r === 'practice' ? <Practice /> : r === 'daily' ? <Daily date={p1 ?? a.today} view={p2} /> : r === 'history' ? <History /> : r === 'sections' ? <Sections id={p1} /> : r === 'skills' ? <Skills key={p1} id={p1} /> : r === 'formulas' ? <Formulas topic={p1} /> : r === 'groups' ? (p1 === 'go' ? <GroupRun /> : <Groups />) : r === 'stats' ? <Stats /> : r === 'settings' ? <Settings /> : r === 'privacy' ? <Privacy /> : <Home />
  return (
    <Ctx.Provider value={a}>
      <main className="main" key={r}>{(r === '' || r === 'settings') && <><LoginAgain /><Update /><SaveWarning /></>}{screen}</main>
      <nav className="tabs" aria-label="Main"><span className="brandname">USAAIO Pocket</span>{TABS.map(([to, name, icon, has]) => <button key={name} aria-current={has.includes(r) ? 'page' : undefined} onClick={() => go(to)}><Icon n={icon} /><span>{name}</span></button>)}</nav>
    </Ctx.Provider>
  )
}
const SaveWarning = () => { const { store } = useApp(); return store.local.works ? null : <div className="banner"><span>This device is not saving data. Private browsing can cause this. Stay online so your answers reach your account.</span></div> }
function Update() {
  const { needRefresh: [ready], updateServiceWorker } = useRegisterSW({ onRegisteredSW(_, reg) { if (reg) { const f = () => { if (!document.hidden && navigator.onLine) void reg.update().catch(() => {}) }; document.addEventListener('visibilitychange', f); setInterval(f, 3600000) } } })
  return ready ? <div className="banner"><span>A new version is ready.</span><button className="btn mini" onClick={() => void updateServiceWorker(true)}>Update</button></div> : null
}
