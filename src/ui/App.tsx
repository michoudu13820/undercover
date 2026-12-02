import { useEffect, useState } from 'react'
import type { DepotJoueursMemorises } from '../historique'
import type { Langue } from '../i18n/catalogues'
import { I18nProvider } from '../i18n/I18nProvider'
import type { StockageCleValeur } from '../partage/stockage/stockageVersionne'
import { Accueil } from './ecrans/Accueil'
import { Preparation } from './ecrans/Preparation'
import { ecrirePreferences, lirePreferences, type Preferences } from './preferences'
import { Topbar } from './Topbar'

interface Props {
  stockage: StockageCleValeur
  depotJoueursMemorises: DepotJoueursMemorises
  preferencesParDefaut: Preferences
}

/** Navigation hors partie, sans routeur (ARCHITECTURE.md) ; rien n'en est persisté. */
type Ecran = { nom: 'accueil' } | { nom: 'preparation'; nomsMemorises: readonly string[] }

export function App({ stockage, depotJoueursMemorises, preferencesParDefaut }: Props) {
  const [preferences, setPreferences] = useState(() =>
    lirePreferences(stockage, preferencesParDefaut),
  )
  const [ecran, setEcran] = useState<Ecran>({ nom: 'accueil' })

  // « Lancer » mémorise la liste ; la transition vers la distribution est livrée par F-001-2 :
  // d'ici là, retour à l'accueil.
  const lancer = (joueurs: readonly string[]) => {
    depotJoueursMemorises.memoriser(joueurs)
    setEcran({ nom: 'accueil' })
  }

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
        {ecran.nom === 'preparation' ? (
          <Preparation
            nomsMemorises={ecran.nomsMemorises}
            surLancer={lancer}
            surRetour={() => setEcran({ nom: 'accueil' })}
          />
        ) : (
          <Accueil
            surNouvellePartie={() =>
              setEcran({ nom: 'preparation', nomsMemorises: depotJoueursMemorises.lire() })
            }
          />
        )}
      </div>
    </I18nProvider>
  )
}
