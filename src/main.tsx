import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { horlogeSysteme } from './partage/horloge'
import { creerJournalConsole } from './partage/journal'
import { creerStockageVersionne } from './partage/stockage/stockageVersionne'
import { App } from './ui/App'

// Seul point de câblage : instancie les adaptateurs navigateur et les injecte.
// (Le port Aleatoire, src/partage/aleatoire.ts, sera câblé avec son premier consommateur, F-001-1.)
const stockage = creerStockageVersionne({
  stockage: window.localStorage,
  horloge: horlogeSysteme,
  journal: creerJournalConsole(console),
})

const themeSysteme = window.matchMedia?.('(prefers-color-scheme: dark)').matches
  ? 'sombre'
  : 'clair'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App stockage={stockage} preferencesParDefaut={{ langue: 'fr', theme: themeSysteme }} />
  </StrictMode>,
)
