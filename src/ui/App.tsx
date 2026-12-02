import { useEffect, useState } from 'react'
import type { Langue } from '../i18n/catalogues'
import { I18nProvider } from '../i18n/I18nProvider'
import type { StockageCleValeur } from '../partage/stockage/stockageVersionne'
import { Accueil } from './ecrans/Accueil'
import { ecrirePreferences, lirePreferences, type Preferences } from './preferences'
import { Topbar } from './Topbar'

interface Props {
  stockage: StockageCleValeur
  preferencesParDefaut: Preferences
}

export function App({ stockage, preferencesParDefaut }: Props) {
  const [preferences, setPreferences] = useState(() =>
    lirePreferences(stockage, preferencesParDefaut),
  )

  const changerPreferences = (modification: Partial<Preferences>) => {
    const suivantes = { ...preferences, ...modification }
    setPreferences(suivantes)
    ecrirePreferences(stockage, suivantes)
  }

  useEffect(() => {
    document.documentElement.dataset.theme = preferences.theme === 'sombre' ? 'dark' : 'light'
  }, [preferences.theme])

  return (
    <I18nProvider
      langueInitiale={preferences.langue}
      surChangementLangue={(langue: Langue) => changerPreferences({ langue })}
    >
      <div className="app-shell">
        <Topbar
          theme={preferences.theme}
          surBasculeTheme={() =>
            changerPreferences({ theme: preferences.theme === 'sombre' ? 'clair' : 'sombre' })
          }
        />
        <Accueil />
      </div>
    </I18nProvider>
  )
}
