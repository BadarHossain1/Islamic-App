import { Component, Suspense, lazy, useEffect, type ReactNode } from 'react'
import { Link, Route, Switch, useLocation } from 'wouter'
import { k, t, useLang } from './lib/lang'
import { useStore } from './lib/store'
import { Icon, type IconName } from './ui/Icon'
import { Player } from './ui/Player'
import { Toast } from './ui/bits'
import Today from './pages/Today'

const pages = {
  Tasbeeh: () => import('./pages/Tasbeeh'), Duas: () => import('./pages/Duas'), DuaGroup: () => import('./pages/DuaGroup'), Surahs: () => import('./pages/Surahs'), Surah: () => import('./pages/Surah'),
  Learn: () => import('./pages/Learn'), Lesson: () => import('./pages/Lesson'), Names: () => import('./pages/Names'), Stories: () => import('./pages/Stories'), HadithList: () => import('./pages/HadithList'), Prayer: () => import('./pages/Prayer'), Settings: () => import('./pages/Settings'),
  Ramadan: () => import('./pages/Ramadan'), Fasts: () => import('./pages/Fasts'), Missed: () => import('./pages/Missed'), Quiz: () => import('./pages/Quiz'), Zakat: () => import('./pages/Zakat'), Extras: () => import('./pages/Extras'), Prophets: () => import('./pages/Prophets'),
}
const [Tasbeeh, Duas, DuaGroup, Surahs, Surah, Learn, Lesson, Names, Stories, HadithList, Prayer, Settings, Ramadan, Fasts, Missed, Quiz, Zakat, Extras, Prophets] = Object.values(pages).map((p) => lazy(p as () => Promise<{ default: React.ComponentType }>))
/** Fetch the other pages once the first one is on screen, so moving around feels instant. */
export const warmUp = () => Object.values(pages).forEach((p) => p().catch(() => {}))

const TABS: { to: string; name: string; icon: IconName }[] = [
  { to: '/', name: k('Today'), icon: 'sun' }, { to: '/tasbeeh', name: k('Tasbeeh'), icon: 'beads' }, { to: '/duas', name: k('Duas'), icon: 'hands' }, { to: '/surahs', name: k('Surahs'), icon: 'book' }, { to: '/learn', name: k('Learn'), icon: 'lamp' },
]
/** Pages that are opened from Today, so its tab stays marked. */
const FROM_TODAY = ['/', '/prayer', '/ramadan', '/fasts', '/missed', '/zakat', '/extra']
const THEME = { light: '#eff5fa', dark: '#0f1428' }

class Guard extends Component<{ children: ReactNode }, { bad: boolean }> {
  state = { bad: false }
  static getDerivedStateFromError() { return { bad: true } }
  render() { return this.state.bad ? <div className="empty"><h1>{t('This page did not open')}</h1><p>{t('Your counts and settings are safe. Check your internet, then open the page again.')}</p><button type="button" className="btn" onClick={() => location.reload()}>{t('Open again')}</button></div> : this.props.children }
}
const places = new Map<string, number>(); let wentBack = false
addEventListener('popstate', () => { wentBack = true })

export function App() {
  const [path, go] = useLocation(), theme = useStore((s) => s.theme), size = useStore((s) => s.size)
  const night = path === '/tasbeeh', lang = useLang()
  useEffect(() => {
    const dark = matchMedia('(prefers-color-scheme: dark)')
    const paint = () => { const now = theme === 'auto' ? (dark.matches ? 'dark' : 'light') : theme; document.documentElement.dataset.theme = now; document.querySelector('meta[name=theme-color]')?.setAttribute('content', night ? '#0b1430' : THEME[now]) }
    paint(); dark.addEventListener('change', paint); return () => dark.removeEventListener('change', paint)
  }, [theme, night])
  useEffect(() => { document.documentElement.style.setProperty('--arabic-scale', String(size)) }, [size])
  // an alert was tapped while the app was already open
  useEffect(() => { const f = (e: MessageEvent) => { if (typeof e.data?.go === 'string') go(e.data.go) }; navigator.serviceWorker?.addEventListener('message', f); return () => navigator.serviceWorker?.removeEventListener('message', f) }, [go])
  // new page starts at the top; going back returns to where you were
  useEffect(() => {
    const y = wentBack ? (places.get(path) ?? 0) : 0; wentBack = false
    if (!location.hash) { scrollTo(0, y); if (y) requestAnimationFrame(() => scrollTo(0, y)) }
    const keep = () => places.set(path, scrollY); addEventListener('scroll', keep, { passive: true }); return () => removeEventListener('scroll', keep)
  }, [path])
  return (
    <div className="app" key={lang} data-room={night ? 'night' : undefined}>
      <a className="skip" href="#main">{t('Skip to the page')}</a>
      <main id="main" tabIndex={-1}>
        <Guard key={path}>
          <Suspense fallback={<div className="wait" role="status" aria-label={t('Loading')} />}>
            <Switch>
              <Route path="/" component={Today} /><Route path="/tasbeeh" component={Tasbeeh} /><Route path="/duas" component={Duas} /><Route path="/duas/:group" component={DuaGroup} />
              <Route path="/surahs" component={Surahs} /><Route path="/surahs/:n" component={Surah} /><Route path="/learn" component={Learn} /><Route path="/learn/dua/:id" component={Lesson} />
              <Route path="/learn/names" component={Names} /><Route path="/learn/stories/:id?" component={Stories} /><Route path="/learn/hadith" component={HadithList} /><Route path="/prayer" component={Prayer} /><Route path="/settings" component={Settings} />
              <Route path="/learn/quiz" component={Quiz} /><Route path="/ramadan" component={Ramadan} /><Route path="/fasts" component={Fasts} /><Route path="/missed" component={Missed} /><Route path="/zakat" component={Zakat} /><Route path="/extra" component={Extras} /><Route path="/learn/prophets/:id?" component={Prophets} />
              <Route><div className="empty"><h1>{t('Nothing here')}</h1><p>{t('This page does not exist.')}</p><Link href="/" className="btn">{t('Go to Today')}</Link></div></Route>
            </Switch>
          </Suspense>
        </Guard>
      </main>
      <Player />
      <nav className="tabs" aria-label={t('Main')}>
        {TABS.map((x) => { const on = x.to === '/' ? FROM_TODAY.includes(path) : path.startsWith(x.to); return <Link key={x.to} href={x.to} aria-current={on ? 'page' : undefined}><span><Icon name={x.icon} /></span>{t(x.name)}</Link> })}
      </nav>
      <Toast />
    </div>
  )
}
