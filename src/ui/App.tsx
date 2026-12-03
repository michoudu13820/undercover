import { useCallback, useEffect, useRef, useState } from 'react'
import type { DepotJoueursMemorises } from '../historique'
import type { Langue } from '../i18n/catalogues'
import { I18nProvider } from '../i18n/I18nProvider'
import { CORRELATION_HORS_PARTIE } from '../partage/journal'
import type { StockageCleValeur } from '../partage/stockage/stockageVersionne'
import {
  abandonner,
  appliquerAction,
  creerPartie,
  reprendrePartie,
  type ActionPartie,
  type ConfigurationRoles,
  type DependancesCreation,
  type DepotPartieEnCours,
  type Partie,
} from '../partie'
import { Accueil } from './ecrans/Accueil'
import { Discussion } from './ecrans/Discussion'
import { Devinette } from './ecrans/Devinette'
import { Distribution } from './ecrans/Distribution'
import { Elimination } from './ecrans/Elimination'
import { Fin } from './ecrans/Fin'
import { Vote } from './ecrans/Vote'
import { Preparation, type LancementRefuse } from './ecrans/Preparation'
import { ecrirePreferences, lirePreferences, type Preferences } from './preferences'
import { Topbar } from './Topbar'

/** Ports de la partie, câblés dans main.tsx. */
export interface DependancesPartie extends Omit<DependancesCreation, 'depot'> {
  depot: DepotPartieEnCours
}

interface Props {
  stockage: StockageCleValeur
  depotJoueursMemorises: DepotJoueursMemorises
  dependancesPartie: DependancesPartie
  preferencesParDefaut: Preferences
}

/**
 * Écran choisi d'après l'état, sans routeur (ARCHITECTURE.md). Hors partie, rien n'est persisté ;
 * une partie lancée l'est à chaque transition, avant le rendu.
 */
type Ecran =
  | { nom: 'accueil' }
  | { nom: 'preparation'; nomsMemorises: readonly string[]; lancementRefuse?: LancementRefuse }
  | { nom: 'partie'; partie: Partie }

export function App({
  stockage,
  depotJoueursMemorises,
  dependancesPartie,
  preferencesParDefaut,
}: Props) {
  const [preferences, setPreferences] = useState(() =>
    lirePreferences(stockage, preferencesParDefaut),
  )
  // Reprise automatique d'une partie en cours, carte masquée (F-001 Req-11).
  const [ecran, setEcranAffiche] = useState<Ecran>(() => {
    const partie = reprendrePartie(dependancesPartie.depot)
    return partie ? { nom: 'partie', partie } : { nom: 'accueil' }
  })
  // Écran courant hors rendu : deux appuis rapides partent toujours du dernier état (double tap).
  const ecranCourant = useRef(ecran)
  const lancementEnCours = useRef(false)

  const allerA = useCallback((suivant: Ecran) => {
    ecranCourant.current = suivant
    setEcranAffiche(suivant)
  }, [])

  const lancer = async (joueurs: readonly string[], configuration: ConfigurationRoles) => {
    if (lancementEnCours.current) return
    lancementEnCours.current = true
    try {
      const resultat = await creerPartie(joueurs, configuration, dependancesPartie)
      const courant = ecranCourant.current
      if (courant.nom !== 'preparation') {
        // Préparation quittée pendant le chargement : la partie créée n'est pas reprise.
        if (resultat.ok) abandonner(dependancesPartie.depot)
        return
      }
      if (resultat.ok) {
        depotJoueursMemorises.memoriser(joueurs)
        allerA({ nom: 'partie', partie: resultat.partie })
      } else {
        allerA({ ...courant, lancementRefuse: 'aucunePaire' })
      }
    } catch (cause) {
      // Ex. chunk de la banque introuvable après un redéploiement (import dynamique).
      dependancesPartie.journal.erreur({
        operation: 'partie.lancer',
        objet: 'partie',
        cause,
        correlation: CORRELATION_HORS_PARTIE,
      })
      const courant = ecranCourant.current
      if (courant.nom === 'preparation') allerA({ ...courant, lancementRefuse: 'echec' })
    } finally {
      lancementEnCours.current = false
    }
  }

  const agir = useCallback(
    (action: ActionPartie) => {
      const courant = ecranCourant.current
      if (courant.nom !== 'partie') return
      const partie = appliquerAction(courant.partie, action, dependancesPartie)
      if (partie !== courant.partie) allerA({ nom: 'partie', partie })
    },
    [dependancesPartie, allerA],
  )

  const quitterLaPartie = () => {
    abandonner(dependancesPartie.depot)
    allerA({ nom: 'accueil' })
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
        {ecran.nom === 'partie' ? (
          <EcranDePartie partie={ecran.partie} surAction={agir} surAbandon={quitterLaPartie} />
        ) : ecran.nom === 'preparation' ? (
          <Preparation
            nomsMemorises={ecran.nomsMemorises}
            lancementRefuse={ecran.lancementRefuse}
            surLancer={lancer}
            surRetour={() => allerA({ nom: 'accueil' })}
          />
        ) : (
          <Accueil
            surNouvellePartie={() =>
              allerA({ nom: 'preparation', nomsMemorises: depotJoueursMemorises.lire() })
            }
          />
        )}
      </div>
    </I18nProvider>
  )
}

interface PropsEcranDePartie {
  partie: Partie
  surAction: (action: ActionPartie) => void
  surAbandon: () => void
}

function EcranDePartie({ partie, surAction, surAbandon }: PropsEcranDePartie) {
  const { etat } = partie
  const commun = { partie, surAction, surAbandon }
  switch (etat.nom) {
    case 'distribution':
      return <Distribution {...commun} etat={etat} />
    case 'discussion':
      return <Discussion {...commun} premier={etat.premier} />
    case 'vote':
      return <Vote {...commun} tirage={etat.tirage} />
    case 'elimination':
      return <Elimination {...commun} joueurId={etat.joueurId} />
    case 'devinette':
      return <Devinette {...commun} joueurId={etat.joueurId} />
    case 'terminee':
      // Pas d'abandon en fin de partie (Req-12) ; « Accueil » provisoire jusqu'à F-001-5.
      return <Fin partie={partie} etat={etat} surAccueil={surAbandon} />
  }
}
