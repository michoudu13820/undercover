import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import { creerDepotHistorique, creerDepotJoueursMemorises } from './historique'
import {
  chargerBanqueIntegree,
  creerChargeurCandidates,
  creerDepotPairesPerso,
  creerDepotPairesRecentes,
} from './mots'
import { aleatoireNavigateur } from './partage/aleatoire'
import { horlogeSysteme } from './partage/horloge'
import { creerInstallationNavigateur } from './partage/installationNavigateur'
import { creerJournalConsole } from './partage/journal'
import { creerMiseAJourServiceWorker } from './partage/miseAJourServiceWorker'
import { creerStockageVersionne } from './partage/stockage/stockageVersionne'
import { creerStockagePersistant } from './partage/stockagePersistant'
import { creerThemeSystemeNavigateur } from './partage/themeSysteme'
import { creerVibreurNavigateur } from './partage/vibreur'
import { creerDepotPartieEnCours } from './partie'
import { App } from './ui/App'
import { appliquerPreferences } from './ui/appliquerPreferences'
import { lirePreferences, type Preferences } from './ui/preferences'

// Seul point de câblage : instancie les adaptateurs navigateur et les injecte.
// F-024 : `beforeinstallprompt` capté avant le premier rendu (il peut arriver pendant le chargement).
const installation = creerInstallationNavigateur(window)
const journal = creerJournalConsole(console)
const stockage = creerStockageVersionne({
  stockage: window.localStorage,
  horloge: horlogeSysteme,
  journal,
})
const depotJoueursMemorises = creerDepotJoueursMemorises(stockage)
const depotPairesPerso = creerDepotPairesPerso(stockage)

// F-022 : nouvelle installation en thème « Système », texte normal, animations du système,
// vibrations coupées.
const themeSysteme = creerThemeSystemeNavigateur(window)
const preferencesParDefaut: Preferences = {
  langue: 'fr',
  theme: 'systeme',
  tailleTexte: 'normale',
  animations: 'systeme',
  vibrations: false,
}
// Avant le premier rendu (F-022 Req-1, audit UX du 2026-12-10 constat 12) : thème, taille et
// animations mémorisés posés sur <html>, sans image dans un autre thème ni une autre taille.
appliquerPreferences(
  document,
  lirePreferences(stockage, preferencesParDefaut),
  themeSysteme.sombre(),
)

const dependancesPartie = {
  depot: creerDepotPartieEnCours(stockage),
  pairesRecentes: creerDepotPairesRecentes(stockage),
  // Banque intégrée de la langue active (NF-004) + paires perso (F-002).
  chargerCandidates: creerChargeurCandidates({
    chargerBanque: () =>
      chargerBanqueIntegree(lirePreferences(stockage, preferencesParDefaut).langue),
    pairesPerso: depotPairesPerso,
    journal,
  }),
  aleatoire: aleatoireNavigateur,
  journal,
  historique: creerDepotHistorique(stockage),
  horloge: horlogeSysteme,
}

// Service worker (NF-002) : nouvelle version appliquée par l'app, sur l'accueil seulement (F-005).
const miseAJour = creerMiseAJourServiceWorker(registerSW)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App
      stockage={stockage}
      depotJoueursMemorises={depotJoueursMemorises}
      depotPairesPerso={depotPairesPerso}
      chargerBanque={chargerBanqueIntegree}
      dependancesPartie={dependancesPartie}
      preferencesParDefaut={preferencesParDefaut}
      miseAJour={miseAJour}
      persistance={creerStockagePersistant(navigator.storage, journal)}
      installation={installation}
      themeSysteme={themeSysteme}
      vibreur={creerVibreurNavigateur(navigator)}
    />
  </StrictMode>,
)
