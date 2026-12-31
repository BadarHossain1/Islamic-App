import { useState } from 'react'
import districts from '../data/districts.json'
import { saveSoon } from '../lib/push'
import { set, useStore } from '../lib/store'
import { Icon } from './Icon'
import { say } from './bits'

const sorted = [...districts].sort((a, b) => a.name.localeCompare(b.name))
const failed = () => say('Your district is saved here, but the alert server was not told. Open the app again when you are online.')
/** Pick by name, or let the phone find the nearest one. The location never leaves the phone. */
export function DistrictPicker({ onPick }: { onPick?: () => void }) {
  const id = useStore((s) => s.district), [state, setState] = useState<'idle' | 'busy' | 'no'>('idle')
  const pick = (district: number) => { set({ district }); saveSoon(failed); onPick?.() }
  const find = () => {
    setState('busy')
    navigator.geolocation.getCurrentPosition(({ coords: c }) => {
      const far = (d: { lat: number; lon: number }) => (d.lat - c.latitude) ** 2 + ((d.lon - c.longitude) * 0.91) ** 2
      const best = districts.reduce((a, b) => (far(b) < far(a) ? b : a))
      if (far(best) > 1) { setState('no'); return }
      setState('idle'); pick(best.id); say(`Set to ${best.name}`)
    }, () => setState('no'), { timeout: 10_000, maximumAge: 600_000 })
  }
  return (
    <div className="picker">
      <label htmlFor="district">Your district</label>
      <div className="picker-row">
        <select id="district" value={id ?? ''} onChange={(e) => pick(Number(e.target.value))}>
          {id === null && <option value="" disabled>Choose a district</option>}
          {sorted.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        {'geolocation' in navigator && <button type="button" className="btn btn-soft" data-state={state === 'busy' ? 'loading' : undefined} disabled={state === 'busy'} onClick={find}><Icon name="pin" size={18} />{state === 'busy' ? 'Finding' : 'Find me'}</button>}
      </div>
      {state === 'no' && <p className="hint" role="alert">We could not find you in Bangladesh. Please choose your district from the list.</p>}
    </div>
  )
}
