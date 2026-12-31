import { useData } from '../lib/data'
import { Source, quoted } from './bits'

/** A hadith cut word for word from its source, with its number. */
export function Proof({ id }: { id: string }) {
  const p = useData('proofs')[id]; if (!p) return null
  return <figure className="proof">{p.who && <figcaption className="who">{p.who}:</figcaption>}<blockquote>{quoted(p.text)}</blockquote><Source text={p.ref} url={p.url} /></figure>
}
