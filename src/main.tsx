import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { creerDepotJoueursMemorises } from './historique'
import { horlogeSysteme } from './partage/horloge'
import { creerJournalConsole } from './partage/journal'
import { creerStockageVersionne } from './partage/stockage/stockageVersionne'
import { App } from './ui/App'

// Seul point de câblage : instancie les adaptateurs navigateur et les injecte.
// (Le port Aleatoire, src/partage/aleatoire.ts, sera câblé avec son premier consommateur, le
// tirage des rôles au lancement, F-001-2.)
const stockage = creerStockageVersionne({
  stockage: window.localStorage,
  horloge: horlogeSysteme,
  journal: creerJournalConsole(console),
})
const depotJoueursMemorises = creerDepotJoueursMemorises(stockage)

const themeSysteme = window.matchMedia?.('(prefers-color-scheme: dark)').matches
  ? 'sombre'
  : 'clair'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App
      stockage={stockage}
      depotJoueursMemorises={depotJoueursMemorises}
      preferencesParDefaut={{ langue: 'fr', theme: themeSysteme }}
    />
  </StrictMode>,
)
