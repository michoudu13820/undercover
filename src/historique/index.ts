// Contrat public du contexte « historique » : les autres contextes et l'UI n'importent que ce fichier.
export { cleDeJoueur } from './domain/cleDeJoueur'
export type { ListeDeJoueursMemorisee } from './domain/listeDeJoueursMemorisee'
export type { ReglagesMemorises } from './domain/reglagesMemorises'
export {
  MAX_PARTIES_HISTORIQUE,
  type CampGagnant,
  type Historique,
  type JoueurDuResultat,
  type ResultatDePartie,
  type RoleJoueur,
  type RoleSpecialJoueur,
  plusRecentesDAbord,
  estHistorique,
} from './domain/resultatDePartie'
export { enregistrerResultat } from './application/enregistrerResultat'
export { effacerHistorique } from './application/effacerHistorique'
export { renommerJoueur, type Reecriture } from './domain/renommage'
export {
  appliquerRenommage,
  type DependancesRenommage,
  type IssueRenommage,
} from './application/appliquerRenommage'
export { creerDepotHistorique, type DepotHistorique } from './infrastructure/depotHistorique'
export {
  creerDepotJoueursMemorises,
  type DepotJoueursMemorises,
} from './infrastructure/depotJoueursMemorises'
