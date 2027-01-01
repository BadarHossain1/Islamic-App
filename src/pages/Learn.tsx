import { Link } from 'wouter'
import { pickDaily } from '../../shared/time'
import { useData } from '../lib/data'
import { t } from '../lib/lang'
import { score, weekOf } from '../lib/quiz'
import { today, useStore } from '../lib/store'
import { Icon } from '../ui/Icon'
import { Arabic } from '../ui/bits'

export default function Learn() {
  const key = today(), lessons = useData('lessons'), names = useData('names'), stories = useData('stories'), prophets = useData('prophets'), { duas } = useData('duas')
  const log = useStore((s) => s.lessons), known = useStore((s) => s.names.length), quiz = useStore((s) => (s.quiz?.week === weekOf(key) && s.quiz.picks.length ? s.quiz : null)), title = (id: string) => duas.find((d) => d.id === id)!.title
  const now = pickDaily(lessons, key), dua = duas.find((d) => d.id === now.dua)!, name = pickDaily(names, key), story = pickDaily(stories, key)
  const due = lessons.filter((l) => log[l.dua] && log[l.dua].due <= key), learned = lessons.filter((l) => (log[l.dua]?.level ?? 0) >= 1).length
  return (
    <div className="page">
      <header className="head"><h1>{t('Learn')}</h1><p>{t('One dua, one name and one story a day.')}</p></header>
      <section className="today-dua" aria-labelledby="td"><h2 id="td">{dua.title}</h2><Arabic>{dua.ar}</Arabic><p>{dua.en}</p><Link href={`/learn/dua/${dua.id}`} className="btn btn-sun">{log[dua.id] ? t('Practise it again') : t('Learn it now')}</Link></section>
      {due.length > 0 && <section><h2>{t('Time to remember')}</h2><p className="hint">{t('You learned these before. A quick look keeps them in your heart.')}</p><ul className="rows">{due.map((l) => <li key={l.dua}><Link href={`/learn/dua/${l.dua}`}><span><b>{title(l.dua)}</b><small>{l.hint}</small></span><Icon name="repeat" size={20} /></Link></li>)}</ul></section>}
      <section className="pair">
        <Link href="/learn/names" className="pair-name"><Arabic as="span">{name.ar}</Arabic><b>{t('99 names of Allah')}</b><small>{known ? t('{n} of 99 learned', { n: known }) : t('Today: {name}', { name: name.la })}</small></Link>
        <Link href={`/learn/stories/${story.id}`} className="pair-story"><small>{t('From his life ﷺ')}</small><b>{story.title}</b><small>{story.when}</small></Link>
      </section>
      <ul className="rows"><li><Link href="/learn/quiz"><span><b>{t('Weekly quiz')}</b><small>{!quiz ? t('A few questions about what you have seen') : quiz.picks.length < quiz.asks.length ? t('You are at question {n} of {all}', { n: quiz.picks.length + 1, all: quiz.asks.length }) : t('This week: {n} of {all}', { n: score(quiz), all: quiz.asks.length })}</small></span><Icon name="right" size={20} /></Link></li><li><Link href="/learn/stories"><span><b>{t('His life, in order')}</b><small>{t('{n} short stories with lessons', { n: stories.length })}</small></span><Icon name="right" size={20} /></Link></li><li><Link href="/learn/prophets"><span><b>{t('The prophets before him')}</b><small>{t('{n} short stories with lessons', { n: prophets.length })}</small></span><Icon name="right" size={20} /></Link></li><li><Link href="/learn/hadith"><span><b>{t('All hadith')}</b><small>{t('The ones that come up each day')}</small></span><Icon name="right" size={20} /></Link></li></ul>
      <h2>{t('Duas to learn by heart')}</h2><p className="hint">{learned > 0 && `${t('{n} of {all} learned.', { n: learned, all: lessons.length })} `}{t('Short ones first.')}</p>
      <ul className="rows">{lessons.map((l) => { const x = log[l.dua]; return <li key={l.dua}><Link href={`/learn/dua/${l.dua}`}><span><b>{title(l.dua)}</b><small>{l.hint}</small></span>{x && x.level >= 1 ? <em className="ok"><Icon name="check" size={18} />{t('Learned')}</em> : x ? <em>{t('Started')}</em> : <Icon name="right" size={20} />}</Link></li> })}</ul>
    </div>
  )
}
