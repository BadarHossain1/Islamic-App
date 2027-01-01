import { useEffect, useRef, useState } from 'react'
import { playDhikr } from '../lib/audio'
import { useData } from '../lib/data'
import { num, t } from '../lib/lang'
import { countBead, dayLog, getState, goalsFor, set, setGoal, today, useStore } from '../lib/store'
import { Icon } from '../ui/Icon'
import { Arabic, Latin, PlayButton, Sheet, Source, say } from '../ui/bits'

// The string runs from the top right, past the thumb, and hangs down on the left.
const P = [[356, -270], [286, 70], [112, 96], [82, 640]] as const, LEN: { t: number; s: number }[] = []
const curve = (t: number) => { const m = 1 - t, f = (i: 0 | 1) => m ** 3 * P[0][i] + 3 * m * m * t * P[1][i] + 3 * m * t * t * P[2][i] + t ** 3 * P[3][i]; return [f(0), f(1)] as const }
{ let s = 0, a = curve(0); for (let i = 0; i <= 400; i++) { const b = curve(i / 400); s += Math.hypot(b[0] - a[0], b[1] - a[1]); LEN.push({ t: i / 400, s }); a = b } }
const at = (s: number) => { let lo = 0, hi = LEN.length - 1; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (LEN[mid].s < s) lo = mid; else hi = mid } const a = LEN[lo], b = LEN[hi]; return curve(a.t + (b.t - a.t) * Math.max(0, Math.min(1, (s - a.s) / (b.s - a.s || 1)))) }
const SIZE = 25, STEP = 52, GAP = 64, SHOWN = 17, PAST = 7
const MID = LEN.find((p) => curve(p.t)[1] > 138)!.s // where the thumb is
/** Beads wait on the right of the gap. A tap pulls the nearest one across, and the rest move up one place. */
const place = (x: number) => { const k = Math.max(0, Math.min(1, x + 1)), across = k * k * (3 - 2 * k); return MID + (x + 0.5) * STEP + (across - 0.5) * GAP }

function Beads({ total, target, start }: { total: number; target: number; /** the total when this round began */ start: number }) {
  const refs = useRef<(SVGGElement | null)[]>([]), pos = useRef(total), goal = useRef(total), raf = useRef(0)
  const draw = () => {
    const base = Math.floor(pos.current)
    for (let i = 0; i < SHOWN; i++) {
      // bead number n sits at place (pos - n): below 0 it is still waiting
      const n = base - PAST + 1 + i, g = refs.current[((n % SHOWN) + SHOWN) % SHOWN]; if (!g) continue
      const [x, y] = at(place(pos.current - n)), mark = (n - start) % target === 0
      g.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`)
      if (g.dataset.mark !== String(mark)) g.dataset.mark = String(mark)
    }
  }
  useEffect(() => {
    goal.current = total
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    if (calm || Math.abs(total - pos.current) > 6) { pos.current = total; draw(); return }
    let last = performance.now(); cancelAnimationFrame(raf.current)
    const step = (now: number) => {
      const dt = Math.min(40, now - last); last = now
      pos.current += (goal.current - pos.current) * (1 - Math.exp(-dt / 58))
      if (Math.abs(goal.current - pos.current) < 0.002) pos.current = goal.current
      draw(); if (pos.current !== goal.current) raf.current = requestAnimationFrame(step)
    }
    raf.current = requestAnimationFrame(step); return () => cancelAnimationFrame(raf.current)
  }, [total, target, start])
  return (
    <svg className="beads" viewBox="0 0 390 330" aria-hidden="true">
      <defs>
        {(['bead', 'mark'] as const).map((k) => <radialGradient key={k} id={`g-${k}`} cx="0.36" cy="0.3" r="0.78"><stop offset="0" stopColor={`var(--color-${k}-hi)`} /><stop offset="0.42" stopColor={`var(--color-${k})`} /><stop offset="1" stopColor={`var(--color-${k}-lo)`} /></radialGradient>)}
        <radialGradient id="g-glow" cx="0.7" cy="0.8" r="0.5"><stop offset="0" stopColor="var(--color-bead-hi)" stopOpacity="0.75" /><stop offset="1" stopColor="var(--color-bead-hi)" stopOpacity="0" /></radialGradient>
        <radialGradient id="g-shine"><stop offset="0" stopColor="var(--color-night-ink)" stopOpacity="0.95" /><stop offset="1" stopColor="var(--color-night-ink)" stopOpacity="0" /></radialGradient>
      </defs>
      <path className="cord" d={`M${P[0]}C${P[1]} ${P[2]} ${P[3]}`} />
      {Array.from({ length: SHOWN }, (_, i) => <g key={i} className="bead" ref={(g) => { refs.current[i] = g }}><circle r={SIZE} /><circle className="glow" r={SIZE - 1.5} /><ellipse cx="-9" cy="-11" rx="9" ry="6" transform="rotate(-40 -9 -11)" /></g>)}
    </svg>
  )
}
/** After every prayer: 33, 33 and 34. We offer the next one when a round ends. */
const AFTER: Record<string, string> = { subhanallah: 'alhamdulillah', alhamdulillah: 'allahuakbar' }

export default function Tasbeeh() {
  const list = useData('dhikr'), id = useStore((s) => s.dhikr), d = list.find((x) => x.id === id) ?? list[0]
  const b = useStore((s) => s.beads[d.id]), count = b?.count ?? 0, rounds = b?.rounds ?? 0, total = b?.total ?? 0
  const todayCount = useStore((s) => dayLog(s, today()).tasbih), [open, setOpen] = useState(false), [asking, setAsking] = useState(false), goal = useStore((s) => s.goals[d.id]) ?? d.target, goals = useStore((s) => s.goals), [ended, setEnded] = useState(false)
  const next = ended && goal === d.target ? list.find((x) => x.id === AFTER[d.id]) : undefined
  const choose = (x: string) => { set({ dhikr: x }); setEnded(false); setOpen(false) }
  const tap = () => { const end = countBead(d.id, goal); setEnded(end); navigator.vibrate?.(end ? [60, 50, 120] : 12) }
  const reset = () => {
    const old = getState().beads[d.id]; if (!old) return
    set((s) => ({ beads: { ...s.beads, [d.id]: { ...old, count: 0, rounds: 0 } } })); setEnded(false)
    say(t('{name} is back to 0', { name: d.la }), () => set((s) => ({ beads: { ...s.beads, [d.id]: old } })))
  }
  return (
    <div className="night">
      <h1 className="sr">{t('Tasbeeh')}</h1>
      <div className="night-top">
        <button type="button" className="chip-night" onClick={() => setOpen(true)}><Icon name="swap" size={18} />{t('Change dhikr')}</button>
        <button type="button" className="chip-night" aria-label={t('Count to {n}. Change the number', { n: goal })} onClick={() => setAsking(true)}>{t('{n} times', { n: goal })}</button>
        <PlayButton id={`dhikr-${d.id}`} label={d.la} start={() => playDhikr(d)} />
      </div>
      <div className="dhikr" key={d.id} data-long={d.ar.length > 60 || undefined}><Arabic big>{d.ar}</Arabic><Latin>{d.la}</Latin><p>{d.en}</p></div>
      <button type="button" className="count" onPointerDown={(e) => { if (e.button === 0) tap() }} onKeyDown={(e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); tap() } }} onClick={(e) => { if (e.detail === 0) tap() }} aria-label={t('Count one {name}. {n} of {all}, round {round}', { name: d.la, n: count, all: goal, round: rounds + 1 })}>
        <Beads key={d.id} total={total} target={goal} start={total - count} />
        <span className="number" data-long={(ended ? goal : count) > 999 || undefined}><b>{num(ended ? goal : count)}</b><span>{t('of {n}', { n: goal })}</span><span className="round-no">{ended ? t('Round {n} finished', { n: rounds }) : t('Round {n}', { n: rounds + 1 })}</span></span>
      </button>
      <div className="night-foot">
        {next ? <button type="button" className="btn btn-sun" onClick={() => choose(next.id)}>{t('Next: {name}', { name: next.la })}<Icon name="next" size={20} /></button> : <p>{total === 0 ? t('Tap the beads to count') : t('{n} counted today', { n: todayCount })}</p>}
        <button type="button" className="chip-night" onClick={reset} disabled={!count && !rounds}><Icon name="undo" size={18} />{t('Reset')}</button>
      </div>
      <Sheet open={asking} onClose={() => setAsking(false)} title={t('How many times?')}>
        <ul className="goals">{goalsFor(d.target).map((n) => <li key={n}><button type="button" aria-pressed={n === goal} onClick={() => { if (n !== goal) { setGoal(d.id, n, d.target); setEnded(false) } setAsking(false) }}><b>{num(n)}</b>{n === d.target && <small>{t('The usual number')}</small>}</button></li>)}</ul>
        <p className="hint">{t('33, 34 and 100 come from hadith. 200, 500 and 1000 are only to help you count more. No hadith sets these numbers.')}</p>
      </Sheet>
      <Sheet open={open} onClose={() => setOpen(false)} title={t('Choose a dhikr')}>
        <ul className="dhikr-list">{list.map((x) => <li key={x.id}><button type="button" aria-pressed={x.id === d.id} onClick={() => choose(x.id)}><span className="dl-top"><b>{x.la}</b><small>{t('{n} times', { n: goals[x.id] ?? x.target })}</small></span><Arabic as="span">{x.ar}</Arabic><small>{x.why}</small></button><Source text={x.ref} /></li>)}</ul>
      </Sheet>
    </div>
  )
}
