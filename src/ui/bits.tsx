import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { Link } from 'wouter'
import { toggle, usePlayer } from '../lib/audio'
import { k, source, t } from '../lib/lang'
import { useStore } from '../lib/store'
import { Icon } from './Icon'

export const Arabic = ({ children, big, as: Tag = 'p' }: { children: string; big?: boolean; as?: 'p' | 'span' }) => <Tag className={big ? 'ar ar-big' : 'ar'} lang="ar" dir="rtl">{children}</Tag>
export function Latin({ children }: { children: string }) { const on = useStore((s) => s.latin); return on && children ? <p className="latin">{children}</p> : null }

/** Page title with a way back. */
export const Head = ({ title, back, to, children }: { title: string; back?: string; to?: string; children?: ReactNode }) => (
  <header className="head">
    {to && <Link href={to} className="back"><Icon name="left" size={20} />{back}</Link>}
    <h1>{title}</h1>
    {children}
  </header>
)
/** Round play button. Shows pause while its own sound plays. */
export function PlayButton({ id, start, label, text }: { id: string; start: () => void; label: string; text?: string }) {
  const state = usePlayer((p) => (p.track?.id === id ? p.status : 'idle')), live = state === 'playing' || state === 'loading'
  return (
    <button type="button" className={text ? 'btn btn-soft' : 'round'} data-state={state} aria-label={t(live ? k('Pause {name}') : k('Listen to {name}'), { name: label })} onClick={() => (state === 'idle' ? start() : toggle())}>
      <Icon name={live ? 'pause' : 'play'} size={18} />{text && <span>{live ? t('Pause') : text}</span>}
    </button>
  )
}
export const Check = ({ on, label, onClick, disabled }: { on: boolean; label: string; onClick: () => void; disabled?: boolean }) => (
  <button type="button" className="check" role="checkbox" aria-checked={on} aria-label={label} onClick={onClick} disabled={disabled}><span><Icon name="check" size={18} /></span></button>
)
export const Switch = ({ on, label, hint, onChange, disabled }: { on: boolean; label: string; hint?: string; onChange: (v: boolean) => void; disabled?: boolean }) => (
  <label className="switch"><span><b>{label}</b>{hint && <small>{hint}</small>}</span><input type="checkbox" role="switch" checked={on} disabled={disabled} onChange={(e) => onChange(e.target.checked)} /><i aria-hidden="true" /></label>
)
/** Sources are always shown. Sunnah.com and Quran references open the text itself. */
export function Source({ text, url }: { text: string; url?: string }) {
  const name = source(text); return <p className="source">{url ? <a href={url} target="_blank" rel="noreferrer">{name}</a> : name}</p>
}
/** Shown under a meaning that is still in English on the Bangla pages. */
export const StillEnglish = () => <p className="hint">{t('We have no trusted Bangla translation of these words yet, so they are in English.')}</p>
/** Some quotes are cut from the middle of a hadith and lost their first or last quote mark. */
export function quoted(text: string) {
  const first = /["“”]/.exec(text), start = first && /["”]/.test(first[0]) && first.index > 0 && /\S/.test(text[first.index - 1]) && text[first.index - 1] !== '('
  const s = start ? '"' + text : text
  return (s.match(/"/g)?.length ?? 0) % 2 ? s + '"' : s
}
/** Panel that slides up. The browser's own dialog gives us focus, Escape and the back layer. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = ref.current!; if (open && !d.open) d.showModal(); if (!open && d.open) d.close() }, [open])
  return (
    <dialog ref={ref} className="sheet" aria-label={title} onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose() }}>
      {open && <div className="sheet-in"><div className="sheet-head"><h2>{title}</h2><button type="button" className="round plain" aria-label={t('Close')} onClick={onClose}><Icon name="close" /></button></div>{children}</div>}
    </dialog>
  )
}
// One short message at the bottom, with an optional Undo
interface Note { text: string; undo?: () => void; n: number }
let note: Note | null = null, timer: ReturnType<typeof setTimeout> | undefined; const subs = new Set<() => void>()
const listen = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
const put = (n: Note | null) => { note = n; subs.forEach((f) => f()) }
export function say(text: string, undo?: () => void) { put({ text, undo, n: (note?.n ?? 0) + 1 }); clearTimeout(timer); timer = setTimeout(() => put(null), undo ? 7000 : 4000) }
export function Toast() {
  const n = useSyncExternalStore(listen, () => note)
  return <div className="toast-area" role="status">{n && <div className="toast" key={n.n}><span>{n.text}</span>{n.undo && <button type="button" onClick={() => { n.undo!(); put(null) }}>{t('Undo')}</button>}</div>}</div>
}
/** Long lists of text open a piece at a time, so pages stay fast. */
export function useMore(total: number, step = 20) {
  const [n, setN] = useState(step), end = useRef<HTMLDivElement>(null)
  useEffect(() => { const el = end.current; if (!el || n >= total) return; const o = new IntersectionObserver((x) => { if (x[0].isIntersecting) setN((v) => v + step) }, { rootMargin: '1200px' }); o.observe(el); return () => o.disconnect() }, [n, total, step])
  return { n, end: <div ref={end} />, all: () => setN(total) }
}
