import { useEffect, useRef, type ReactNode } from 'react'
import type { Agg } from '../core/derive'
import type { Level } from '../core/level'
import { go } from './app-state'

const P: Record<string, string> = {
  home: 'M4 11.5 12 4l8 7.5V20h-5.5v-5.5h-5V20H4z', grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', bars: 'M5 20V11M12 20V4M19 20v-6',
  sigma: 'M18 5H6l6.5 7L6 19h12', user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.5 20c.8-3.6 3.7-5.5 7.5-5.5s6.7 1.9 7.5 5.5',
  back: 'M14.5 5 7.5 12l7 7', x: 'M6 6l12 12M18 6 6 18', check: 'M5 12.5 10 17.5 19.5 7', next: 'M9.5 5l7 7-7 7', cal: 'M5 6h14v14H5zM5 10.5h14M9 3.5V7M15 3.5V7', half: 'M12 4a8 8 0 1 0 0 16zM12 4a8 8 0 0 1 0 16', dash: 'M6 12h12', clock: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16ZM12 8v4.5l3 2', del: 'M9 6h11v12H9l-5.5-6zM12 9.5l5 5M17 9.5l-5 5', search: 'M11 5a6 6 0 1 0 0 12 6 6 0 0 0 0-12ZM15.5 15.5 20 20',
}
export const Icon = ({ n, size = 22 }: { n: string; size?: number }) => <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[n]} /></svg>

export function Page({ title, back, right, children, sub }: { title: string; back?: string; right?: ReactNode; children: ReactNode; sub?: string }) {
  return (
    <div className="page">
      <header className="top">
        {back !== undefined && <button className="iconbtn" aria-label="Back" onClick={() => go(back)}><Icon n="back" /></button>}
        <div className="grow"><h1>{title}</h1>{sub && <p className="muted small">{sub}</p>}</div>
        {right}
      </header>
      {children}
    </div>
  )
}
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null), close = useRef(onClose)
  close.current = onClose
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); const c = (e: Event) => { e.preventDefault(); close.current() }; d.addEventListener('cancel', c); return () => { d.removeEventListener('cancel', c); d.close() } }, [])
  return (
    <dialog ref={ref} className="sheet" aria-label={title} onClick={e => { if (e.target === ref.current) onClose() }}>
      <div className="sheet-in">
        <div className="sheet-top"><h2>{title}</h2><button className="iconbtn" aria-label="Close" onClick={onClose}><Icon n="x" /></button></div>
        {children}
      </div>
    </dialog>
  )
}
export function Chips<T extends string | number>({ label, value, options, onPick, showLabel }: { label: string; value: T; options: [T, string][]; onPick: (v: T) => void; showLabel?: boolean }) {
  return (
    <div role="radiogroup" aria-label={label} className="field">
      {showLabel && <div className="label">{label}</div>}
      <div className="chips">{options.map(([v, t]) => <button key={String(v)} role="radio" aria-checked={v === value} className={'chip' + (v === value ? ' on' : '')} onClick={() => onPick(v)}>{t}</button>)}</div>
    </div>
  )
}
export const Bar = ({ v }: { v: number }) => <div className="bar" aria-hidden="true"><i style={{ width: `${v}%` }} /></div>
/** Level name, number and bar. */
export function LevelLine({ l, tail }: { l: Level | Agg; tail?: string }) {
  const parts = 'started' in l && l.of > 1 ? `${l.started} of ${l.of} started` : null
  const notes = [parts, l.learning && 'Still learning about you', l.refresh && 'Needs a refresh', tail].filter(Boolean)
  return (
    <div className="lvl">
      <div className="lvl-row"><span>{l.band}</span><b>{l.n ? l.score : ''}</b></div>
      <Bar v={l.n ? l.score : 0} />
      {notes.length > 0 && <div className="small muted">{notes.join(' · ')}</div>}
    </div>
  )
}
export function Confirm({ title, text, yes, no = 'Cancel', danger, onYes, onNo }: { title: string; text: string; yes: string; no?: string; danger?: boolean; onYes: () => void; onNo: () => void }) {
  return <Sheet title={title} onClose={onNo}><p>{text}</p><div className="stack"><button className={'btn ' + (danger ? 'danger' : 'primary')} onClick={onYes}>{yes}</button><button className="btn" onClick={onNo}>{no}</button></div></Sheet>
}
