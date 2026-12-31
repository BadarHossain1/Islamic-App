import { useState } from 'react'
import { num } from '../lib/lang'
import { amount } from '../lib/zakat'

/** A whole number that can be typed in English or Bangla digits. It is saved when you leave the box. */
export function NumberBox({ value, label, onSave }: { value: number; label: string; onSave: (n: number) => void }) {
  const [text, setText] = useState<string | null>(null)
  const done = () => { if (text !== null) { const n = Math.min(99999, Math.floor(amount(text))); if (n !== value) onSave(n) } setText(null) }
  return <input type="text" inputMode="numeric" enterKeyHint="done" autoComplete="off" className="number-box" aria-label={label} value={text ?? num(value)} onFocus={(e) => { setText(value ? num(value) : ''); const el = e.target; requestAnimationFrame(() => el.select()) }} onChange={(e) => setText(e.target.value)} onBlur={done} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }} />
}
