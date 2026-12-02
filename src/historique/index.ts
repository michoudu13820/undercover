// Contrat public du contexte « historique » : les autres contextes et l'UI n'importent que ce fichier.
export type { ListeDeJoueursMemorisee } from './domain/listeDeJoueursMemorisee'
export {
  creerDepotJoueursMemorises,
  type DepotJoueursMemorises,
} from './infrastructure/depotJoueursMemorises'
