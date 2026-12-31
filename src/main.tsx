import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import { App, warmUp } from './App'
import { loadLang } from './lib/lang'
import { checkAlerts } from './lib/push'
import './styles/tokens.css'
import './styles/app.css'

// A new version was published while this one was open: load it instead of failing
addEventListener('vite:preloadError', () => { if (navigator.onLine && !sessionStorage.getItem('again')) { sessionStorage.setItem('again', '1'); location.reload() } })
registerSW({ immediate: true })
loadLang().finally(() => createRoot(document.getElementById('root')!).render(<App />))
setTimeout(() => { sessionStorage.removeItem('again'); warmUp(); checkAlerts(); navigator.storage?.persist?.() }, 1500)
