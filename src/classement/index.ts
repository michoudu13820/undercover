// Contrat public du contexte « classement » : les autres contextes et l'UI n'importent que ce fichier.
export { BAREME, pointsDe } from './domain/bareme'
export { calculerClassement, cleDuJoueur, type LigneClassement } from './domain/classement'
export {
  statistiquesDe,
  titres,
  type StatistiquesJoueur,
  type TitreDecerne,
  type TypeTitre,
} from './domain/statistiques'
export { type FaitMarquant } from './domain/faitsMarquants'
export { bilanDeSoiree, partiesDeLaSoireeEnCours, type BilanDeSoiree } from './domain/soiree'
