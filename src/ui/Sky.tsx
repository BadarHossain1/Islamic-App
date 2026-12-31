import type { CSSProperties } from 'react'
import type { Day, Now } from '../../shared/prayer'

export type SkyName = 'fajr' | 'morning' | 'dhuhr' | 'asr' | 'maghrib' | 'isha'
export function skyName({ day, current }: Now, now: number): SkyName {
  if (current) return current.id
  return now >= day.sunrise && now < day.dhuhr ? 'morning' : 'isha'
}
const W = 390, H = 232, CX = 195, RX = 158, HORIZON = 176, RISE = 118
const spot = (u: number) => ({ x: CX - RX * Math.cos(Math.PI * u), y: HORIZON - RISE * Math.sin(Math.PI * u) })
/** Where the sun (or the moon at night) is now, from 0 at one side of the river to 1 at the other. */
function along(now: number, d: Day) {
  if (now >= d.sunrise && now < d.sunset) return { moon: false, u: (now - d.sunrise) / (d.sunset - d.sunrise) }
  if (now < d.sunrise && now >= d.dawn) return { moon: false, u: -0.09 * ((d.sunrise - now) / (d.sunrise - d.dawn)) + 0.005 }
  if (now >= d.sunset && now < d.isha) return { moon: false, u: 0.995 + 0.09 * ((now - d.sunset) / (d.isha - d.sunset)) }
  const night = d.nextDawn - d.isha, t = now >= d.isha ? now - d.isha : now + 86_400_000 - d.isha
  return { moon: true, u: 0.1 + 0.8 * Math.min(1, t / night) }
}
const STARS = [[28, 40], [70, 92], [104, 30], [150, 66], [176, 24], [232, 48], [262, 96], [301, 28], [334, 74], [366, 44], [48, 128], [318, 122]]
const palm = (x: number, s: number) => <path key={x} transform={`translate(${x} 163) scale(${s})`} d="M-1 0C0-12 1-20 4-30c-6-4-12-3-16 3 2-9 8-12 15-8-3-6-9-8-14-5 5-7 13-6 17 1 2-7 9-10 15-6-6 0-11 3-12 8 7-3 13 0 15 7-5-5-10-6-15-3C5-24 3-12 3 0Z" />

/** Flat bands of colour around the sun, over a wide river. Drawn from the real sunrise and sunset of the day. */
export function Sky({ now, info }: { now: number; info: Now }) {
  const { u, moon } = along(now, info.day), sun = spot(u), shine = Math.max(30, Math.min(W - 30, sun.x))
  return (
    <svg className="sky-art" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" aria-hidden="true" style={{ '--x': `${sun.x}px`, '--y': `${sun.y}px` } as CSSProperties}>
      <rect className="s1" width={W} height={H} />
      <g className="sky-sun">
        {[[214, 's2'], [146, 's3'], [90, 's4'], [46, 's5']].map(([r, c]) => <circle key={c} className={c as string} r={moon ? (r as number) * 0.74 : r} />)}
      </g>
      {moon && <g className="star">{STARS.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 ? 1 : 1.6} />)}</g>}
      <path className="arc" d={`M${CX - RX} ${HORIZON}A${RX} ${RISE} 0 0 1 ${CX + RX} ${HORIZON}`} />
      <g className="sky-sun">{moon ? <path className="disc" d="M5.500-14.500A15.500 15.500 0 1 0 14.500 6 12.500 12.500 0 0 1 5.500-14.500Z" /> : <circle className="disc" r="17" />}</g>
      <g className="far"><path d="M0 164c22-7 40-5 58-3 12-8 26-9 38-2 20-3 44 0 62 3 26-1 40-7 62-4 14-7 30-6 40 1 30-1 46 2 64 1 24-7 44-5 66-1v20H0Z" />{palm(74, 0.8)}{palm(88, 0.58)}{palm(266, 0.72)}{palm(352, 0.9)}{palm(336, 0.6)}</g>
      <rect className="water" y="174" width={W} height={H - 174} />
      <g className="shine" transform={`translate(${shine} 0)`}><rect x="-19" y="178" width="38" height="2.600" rx="1.300" /><rect x="-12" y="184.500" width="30" height="2.600" rx="1.300" /><rect x="-22" y="191" width="28" height="2.600" rx="1.300" /><rect x="-8" y="197.500" width="26" height="2.600" rx="1.300" /></g>
      <g className="near">
        <path transform={`translate(${shine > 210 ? 62 : 232} 183)`} d="M0-9C10 4 28 9 48 9S86 4 98-13c-7 8-15 12-23 13C73-11 65-17 53-17S32-11 30 0C19-1 8-3 0-9ZM83-4 76-27l1.800-.500L85-5Z" />
        <path d="M0 214c44-9 92-9 140-4 52 5 96 3 142-2 40-4 76-3 108 2v24H0Z" />
      </g>
    </svg>
  )
}
