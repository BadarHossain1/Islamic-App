import { lang, setLang } from '../lib/lang'
import { saveSoon } from '../lib/push'

const NAMES = [['en', 'English'], ['bn', 'বাংলা']] as const
/** Each language is written in its own letters, so everyone finds theirs. */
export const Languages = () => (
  <div className="seg" role="group" aria-label="Language, ভাষা">
    {NAMES.map(([id, name]) => <button key={id} type="button" lang={id} aria-pressed={lang() === id} onClick={() => { setLang(id); saveSoon(() => {}) }}>{name}</button>)}
  </div>
)
