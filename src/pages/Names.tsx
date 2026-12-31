import { useState } from 'react'
import { pickDaily } from '../../shared/time'
import { playVoice } from '../lib/audio'
import { useData, type Name } from '../lib/data'
import { set, today, useStore } from '../lib/store'
import { Arabic, Check, Head, PlayButton, Sheet, Source, useMore } from '../ui/bits'

const flip = (n: number) => set((s) => ({ names: s.names.includes(n) ? s.names.filter((x) => x !== n) : [...s.names, n] }))
const listen = (n: Name) => playVoice(`name:${n.n}`, n.la, 'Computer voice')
/** Ten names at a time: first the ones you know, so they stay, then the next new ones. */
const deck = (names: Name[], known: number[]) => { const old = names.filter((n) => known.includes(n.n)).sort(() => Math.random() - 0.5).slice(0, 7); return [...old, ...names.filter((n) => !known.includes(n.n)).slice(0, 10 - old.length)] }
function Practise({ cards, onEnd }: { cards: Name[]; onEnd: () => void }) {
  const [i, setI] = useState(0), [open, setOpen] = useState(false), [right, setRight] = useState(0), c = cards[i], known = useStore((s) => s.names)
  if (!c) return <div className="card-end"><p>You knew {right} of {cards.length}.</p><button type="button" className="btn" onClick={onEnd}>Done</button></div>
  const answer = (yes: boolean) => { if (yes !== known.includes(c.n)) flip(c.n); if (yes) setRight(right + 1); setOpen(false); setI(i + 1) }
  return (
    <div className="flash"><p className="hint">{i + 1} of {cards.length}. Do you know what it means?</p><Arabic big>{c.ar}</Arabic>
      {open ? <><p className="name-la">{c.la}</p><p><b>{c.en}</b></p><div className="actions"><button type="button" className="btn" onClick={() => answer(true)}>I knew it</button><button type="button" className="btn btn-soft" onClick={() => answer(false)}>Not yet</button></div></> : <button type="button" className="btn" onClick={() => setOpen(true)}>Show the meaning</button>}
    </div>
  )
}
export default function Names() {
  const names = useData('names'), known = useStore((s) => s.names), now = pickDaily(names, today()), [cards, setCards] = useState<Name[] | null>(null), [only, setOnly] = useState(false)
  const list = only ? names.filter((n) => !known.includes(n.n)) : names, more = useMore(list.length, 24)
  return (
    <div className="page">
      <Head title="99 names of Allah" back="Learn" to="/learn"><p>{known.length} of 99 learned</p></Head>
      <section className="name-day flat"><h2>Today</h2><Arabic big>{now.ar}</Arabic><p className="name-la">{now.la}</p><p><b>{now.en}.</b> {now.live}</p><div className="actions"><PlayButton id={`name:${now.n}`} label={now.la} text="Listen" start={() => listen(now)} /><button type="button" className="btn" onClick={() => setCards(deck(names, known))}>Practise 10</button></div></section>
      <div className="seg" role="group" aria-label="Show"><button type="button" aria-pressed={!only} onClick={() => setOnly(false)}>All</button><button type="button" aria-pressed={only} onClick={() => setOnly(true)}>Not learned</button></div>
      <ul className="names">{list.slice(0, more.n).map((n) => <li key={n.n}><Check on={known.includes(n.n)} label={`I know ${n.la}`} onClick={() => flip(n.n)} /><div><p className="name-row"><b>{n.la}</b><Arabic as="span">{n.ar}</Arabic></p><p>{n.en}</p><small>{n.live}</small></div><PlayButton id={`name:${n.n}`} label={n.la} start={() => listen(n)} /></li>)}</ul>
      {more.end}{!list.length && <p>You marked all 99. Keep practising so they stay with you.</p>}
      <p className="hint">Allah has 99 names; whoever learns them enters Paradise (Sahih al-Bukhari 2736). This list is the well-known one in Jami` at-Tirmidhi 3507. Scholars differ on parts of the list. The Arabic here is a computer voice, so please learn the sounds from a teacher.</p>
      <Source text="Sahih al-Bukhari 2736" url="https://sunnah.com/bukhari:2736" />
      <Sheet open={!!cards} onClose={() => setCards(null)} title="Practise">{cards && <Practise cards={cards} onEnd={() => setCards(null)} />}</Sheet>
    </div>
  )
}
