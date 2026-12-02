import { Moon } from 'lucide-react'
import { useI18n } from '../i18n/useI18n'
import { Bouton } from './composants/Bouton'
import type { Theme } from './preferences'

interface Props {
  theme: Theme
  surBasculeTheme: () => void
}

/** App shell : topbar seule (marque + langue + thème), sans sidebar. */
export function Topbar({ theme, surBasculeTheme }: Props) {
  const { lang, setLang, t } = useI18n()
  return (
    <header className="topbar">
      <span className="topbar__marque">{t('app.marque')}</span>
      <div className="topbar__actions">
        <div className="groupe-pill" role="group" aria-label={t('topbar.langue.groupe')}>
          <Bouton
            aria-pressed={lang === 'fr'}
            aria-label={t('topbar.langue.frNom')}
            onClick={() => setLang('fr')}
          >
            {t('topbar.langue.fr')}
          </Bouton>
          <Bouton
            aria-pressed={lang === 'en'}
            aria-label={t('topbar.langue.enNom')}
            onClick={() => setLang('en')}
          >
            {t('topbar.langue.en')}
          </Bouton>
        </div>
        <Bouton
          className="bouton--icone"
          aria-pressed={theme === 'sombre'}
          aria-label={t('topbar.theme.sombre')}
          onClick={surBasculeTheme}
        >
          <Moon aria-hidden="true" size={20} />
        </Bouton>
      </div>
    </header>
  )
}
