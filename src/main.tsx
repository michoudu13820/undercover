import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { creerDepotHistorique, creerDepotJoueursMemorises } from './historique'
import { chargerBanqueIntegree, creerDepotPairesRecentes } from './mots'
import { aleatoireNavigateur } from './partage/aleatoire'
import { horlogeSysteme } from './partage/horloge'
import { creerJournalConsole } from './partage/journal'
import { creerStockageVersionne } from './partage/stockage/stockageVersionne'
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
const dependancesPartie = {
  depot: creerDepotPartieEnCours(stockage),
  pairesRecentes: creerDepotPairesRecentes(stockage),
  // Paires perso (F-002) à ajouter ici quand elles seront livrées.
  chargerCandidates: chargerBanqueIntegree,
  aleatoire: aleatoireNavigateur,
  journal,
  historique: creerDepotHistorique(stockage),
  horloge: horlogeSysteme,
}

const themeSysteme = window.matchMedia?.('(prefers-color-scheme: dark)').matches
  ? 'sombre'
  : 'clair'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App
      stockage={stockage}
      depotJoueursMemorises={depotJoueursMemorises}
      dependancesPartie={dependancesPartie}
      preferencesParDefaut={{ langue: 'fr', theme: themeSysteme }}
    />
  </StrictMode>,
)
