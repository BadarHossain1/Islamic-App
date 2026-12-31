import { Link } from 'wouter'
import { pickDaily } from '../../shared/time'
import { useData } from '../lib/data'
import { today, useStore } from '../lib/store'
import { Icon } from '../ui/Icon'
import { Arabic } from '../ui/bits'

export default function Learn() {
  const key = today(), lessons = useData('lessons'), names = useData('names'), stories = useData('stories'), { duas } = useData('duas')
  const log = useStore((s) => s.lessons), known = useStore((s) => s.names.length), title = (id: string) => duas.find((d) => d.id === id)!.title
  const now = pickDaily(lessons, key), dua = duas.find((d) => d.id === now.dua)!, name = pickDaily(names, key), story = pickDaily(stories, key)
  const due = lessons.filter((l) => log[l.dua] && log[l.dua].due <= key), learned = lessons.filter((l) => (log[l.dua]?.level ?? 0) >= 1).length
  return (
    <div className="page">
      <header className="head"><h1>Learn</h1><p>One dua, one name and one story a day.</p></header>
      <section className="today-dua" aria-labelledby="td"><h2 id="td">{dua.title}</h2><Arabic>{dua.ar}</Arabic><p>{dua.en}</p><Link href={`/learn/dua/${dua.id}`} className="btn btn-sun">{log[dua.id] ? 'Practise it again' : 'Learn it now'}</Link></section>
      {due.length > 0 && <section><h2>Time to remember</h2><p className="hint">You learned these before. A quick look keeps them in your heart.</p><ul className="rows">{due.map((l) => <li key={l.dua}><Link href={`/learn/dua/${l.dua}`}><span><b>{title(l.dua)}</b><small>{l.hint}</small></span><Icon name="repeat" size={20} /></Link></li>)}</ul></section>}
      <section className="pair">
        <Link href="/learn/names" className="pair-name"><Arabic as="span">{name.ar}</Arabic><b>99 names of Allah</b><small>{known ? `${known} of 99 learned` : `Today: ${name.la}`}</small></Link>
        <Link href={`/learn/stories/${story.id}`} className="pair-story"><small>From his life ﷺ</small><b>{story.title}</b><small>{story.when}</small></Link>
      </section>
      <ul className="rows"><li><Link href="/learn/stories"><span><b>His life, in order</b><small>{stories.length} short stories with lessons</small></span><Icon name="right" size={20} /></Link></li><li><Link href="/learn/hadith"><span><b>All hadith</b><small>The ones that come up each day</small></span><Icon name="right" size={20} /></Link></li></ul>
      <h2>Duas to learn by heart</h2><p className="hint">{learned ? `${learned} of ${lessons.length} learned. ` : ''}Short ones first.</p>
      <ul className="rows">{lessons.map((l) => { const x = log[l.dua]; return <li key={l.dua}><Link href={`/learn/dua/${l.dua}`}><span><b>{title(l.dua)}</b><small>{l.hint}</small></span>{x && x.level >= 1 ? <em className="ok"><Icon name="check" size={18} />Learned</em> : x ? <em>Started</em> : <Icon name="right" size={20} />}</Link></li> })}</ul>
    </div>
  )
}
