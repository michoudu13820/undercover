// Contrat public du contexte « mots » : les autres contextes n'importent que ce fichier.
export type { PaireDeMots } from './domain/paireDeMots'
export { normaliserMot } from './domain/paireDeMots'
export type { ResultatTirage } from './domain/banqueDeMots'
export { tirerPaire, type DependancesTirage } from './application/tirerPaire'
export { chargerBanqueIntegree } from './infrastructure/banqueIntegree'
export {
  creerDepotPairesRecentes,
  MAX_PAIRES_RECENTES,
  type DepotPairesRecentes,
} from './infrastructure/depotPairesRecentes'
