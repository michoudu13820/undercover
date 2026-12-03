// Contrat public du contexte « historique » : les autres contextes et l'UI n'importent que ce fichier.
export type { ListeDeJoueursMemorisee } from './domain/listeDeJoueursMemorisee'
export {
  MAX_PARTIES_HISTORIQUE,
  type CampGagnant,
  type Historique,
  type JoueurDuResultat,
  type ResultatDePartie,
  type RoleJoueur,
} from './domain/resultatDePartie'
export { enregistrerResultat } from './application/enregistrerResultat'
export { creerDepotHistorique, type DepotHistorique } from './infrastructure/depotHistorique'
export {
  creerDepotJoueursMemorises,
  type DepotJoueursMemorises,
} from './infrastructure/depotJoueursMemorises'
