// Contrat public du contexte « mots » : les autres contextes n'importent que ce fichier.
export type { PaireDeMots } from './domain/paireDeMots'
export { normaliserMot } from './domain/paireDeMots'
export type { ResultatTirage } from './domain/banqueDeMots'
export { tirerPaire, type DependancesTirage } from './application/tirerPaire'
export { chargerBanqueIntegree } from './infrastructure/banqueIntegree'
export {
  ajouterPairePerso,
  champsEnFaute,
  retirerPairePerso,
  estListePairesPerso,
  MAX_PAIRES_PERSO,
  NB_MAX_CARACTERES_MOT,
  type ChampPairePerso,
  type ErreurPairePerso,
} from './domain/pairesPerso'
export { creerChargeurCandidates } from './application/chargerCandidates'
export { creerDepotPairesPerso, type DepotPairesPerso } from './infrastructure/depotPairesPerso'
export {
  creerDepotPairesRecentes,
  MAX_PAIRES_RECENTES,
  type DepotPairesRecentes,
} from './infrastructure/depotPairesRecentes'
export type { LangueBanque } from './infrastructure/banqueIntegree'
export {
  CATEGORIES,
  NIVEAUX,
  FILTRE_AUCUN,
  TIRAGE_PAR_DEFAUT,
  candidatesDuTirage,
  estFiltreActif,
  lireFiltre,
  raisonTirageImpossible,
  toutesJoueesRecemment,
  type Categorie,
  type FiltreDePaires,
  type Niveau,
  type RaisonTirageImpossible,
  type ReglagesDuTirage,
} from './domain/filtreDePaires'
