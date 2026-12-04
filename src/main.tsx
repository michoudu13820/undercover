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
import { creerJournalConsole } from './partage/journal'
import { creerMiseAJourServiceWorker } from './partage/miseAJourServiceWorker'
import { creerStockageVersionne } from './partage/stockage/stockageVersionne'
import { creerStockagePersistant } from './partage/stockagePersistant'
import { creerDepotPartieEnCours } from './partie'
import { App } from './ui/App'

// Seul point de câblage : instancie les adaptateurs navigateur et les injecte.
const journal = creerJournalConsole(console)
const stockage = creerStockageVersionne({
  stockage: window.localStorage,
  horloge: horlogeSysteme,
  journal,
})
const depotJoueursMemorises = creerDepotJoueursMemorises(stockage)
const depotPairesPerso = creerDepotPairesPerso(stockage)
const dependancesPartie = {
  depot: creerDepotPartieEnCours(stockage),
  pairesRecentes: creerDepotPairesRecentes(stockage),
  // Banque intégrée + paires perso (F-002).
  chargerCandidates: creerChargeurCandidates({
    chargerBanque: chargerBanqueIntegree,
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

const themeSysteme = window.matchMedia?.('(prefers-color-scheme: dark)').matches
  ? 'sombre'
  : 'clair'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App
      stockage={stockage}
      depotJoueursMemorises={depotJoueursMemorises}
      depotPairesPerso={depotPairesPerso}
      dependancesPartie={dependancesPartie}
      preferencesParDefaut={{ langue: 'fr', theme: themeSysteme }}
      miseAJour={miseAJour}
      persistance={creerStockagePersistant(navigator.storage, journal)}
    />
  </StrictMode>,
)
