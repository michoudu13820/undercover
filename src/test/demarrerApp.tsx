import { render } from '@testing-library/react'
import { vi } from 'vitest'
import { creerDepotHistorique, creerDepotJoueursMemorises } from '../historique'
import {
  creerChargeurCandidates,
  creerDepotPairesPerso,
  creerDepotPairesRecentes,
  type PaireDeMots,
} from '../mots'
import { creerPaire } from '../mots/domain/paireDeMots'
import type { Aleatoire } from '../partage/aleatoire'
import type { Installation } from '../partage/installation'
import type { EntreeJournal } from '../partage/journal'
import type { MiseAJourApp } from '../partage/miseAJour'
import type { StockagePersistant } from '../partage/stockagePersistant'
import type { ThemeSysteme } from '../partage/themeSysteme'
import type { Vibreur } from '../partage/vibreur'
import type { Telecharger } from '../ui/telechargement'
import { creerStockageVersionne } from '../partage/stockage/stockageVersionne'
import { creerDepotPartieEnCours } from '../partie'
import type { Langue } from '../i18n/catalogues'
import { App } from '../ui/App'
import { lirePreferences, type Preferences } from '../ui/preferences'

const PREFERENCES: Preferences = {
  langue: 'fr',
  theme: 'clair',
  tailleTexte: 'normale',
  animations: 'systeme',
  vibrations: false,
}

export const HORODATAGE = '2026-12-02T10:15:30.000Z'

export interface OptionsDemarrage {
  /** Paires candidates au tirage ; défaut : la seule paire (« girafe », « zèbre »). */
  candidates?: PaireDeMots[]
  /** Défaut : 0.99 - rôles non mélangés (Civils, puis Undercover, puis Mr. White, dans l'ordre de
   *  la liste) et mot des Civils = 2e mot de la paire (« zèbre »). */
  aleatoire?: Aleatoire
  /** Remplace le chargement de la banque (échec, chargement lent, langue) ; défaut : `candidates`. */
  chargerBanque?: (langue: Langue) => Promise<readonly PaireDeMots[]>
  /** Remplace le chargement des candidates (échec, chargement lent) ; prime sur `candidates`. */
  chargerCandidates?: () => Promise<readonly PaireDeMots[]>
  /** Faux service worker (NF-002) ; défaut : aucune nouvelle version. */
  miseAJour?: MiseAJourApp
  /** Faux stockage persistant (NF-003) ; défaut : inerte. */
  persistance?: StockagePersistant
  /** Faux téléchargement (NF-005) ; défaut : celui du navigateur. */
  telecharger?: Telecharger
  /** Faux port d'installation (F-024) ; défaut : inerte (consigne générique). */
  installation?: Installation
  /** Préférences d'une première visite ; défaut : français, thème clair (F-022 : « systeme »). */
  preferencesParDefaut?: Preferences
  /** Faux thème du système (F-022) ; défaut : inerte (système clair). */
  themeSysteme?: ThemeSysteme
  /** Faux vibreur (F-022) ; défaut : inerte (indisponible). */
  vibreur?: Vibreur
}

/** Dépendances de l'application sur le localStorage de jsdom, comme dans main.tsx. */
export function dependancesDeTest({
  candidates,
  aleatoire,
  chargerCandidates,
  chargerBanque = async () => candidates ?? [creerPaire('girafe', 'zèbre')],
}: OptionsDemarrage = {}) {
  const journal = { erreur: vi.fn<(entree: EntreeJournal) => void>() }
  const horloge = { maintenant: () => HORODATAGE }
  const stockage = creerStockageVersionne({ stockage: localStorage, horloge, journal })
  const depotPairesPerso = creerDepotPairesPerso(stockage)
  return {
    journal,
    stockage,
    depotJoueursMemorises: creerDepotJoueursMemorises(stockage),
    depotPairesPerso,
    chargerBanque,
    dependancesPartie: {
      depot: creerDepotPartieEnCours(stockage),
      pairesRecentes: creerDepotPairesRecentes(stockage),
      // Comme dans main.tsx : banque (ici candidates) + paires perso (F-002).
      chargerCandidates:
        chargerCandidates ??
        creerChargeurCandidates({
          chargerBanque: () => chargerBanque(lirePreferences(stockage, PREFERENCES).langue),
          pairesPerso: depotPairesPerso,
          journal,
        }),
      aleatoire: aleatoire ?? { suivant: () => 0.99 },
      journal,
      historique: creerDepotHistorique(stockage),
      horloge,
    },
  }
}

/** Rend l'application ; la rappeler après `unmount` simule un rechargement ou une réouverture. */
export function demarrerApp(options: OptionsDemarrage = {}) {
  const deps = dependancesDeTest(options)
  const rendu = render(
    <App
      stockage={deps.stockage}
      depotJoueursMemorises={deps.depotJoueursMemorises}
      depotPairesPerso={deps.depotPairesPerso}
      dependancesPartie={deps.dependancesPartie}
      chargerBanque={deps.chargerBanque}
      preferencesParDefaut={options.preferencesParDefaut ?? PREFERENCES}
      themeSysteme={options.themeSysteme}
      vibreur={options.vibreur}
      miseAJour={options.miseAJour}
      persistance={options.persistance}
      telecharger={options.telecharger}
      installation={options.installation}
    />,
  )
  return { ...rendu, ...deps }
}
