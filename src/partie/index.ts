// Contrat public du contexte « partie » : les autres contextes et l'UI n'importent que ce fichier.
export {
  NB_MAX_CARACTERES_NOM,
  cleDeComparaison,
  normaliserNom,
  validerNom,
  type ErreurNom,
  type ResultatValidationNom,
} from './domain/nomDeJoueur'
export {
  MAX_JOUEURS,
  MIN_JOUEURS,
  nombreDeCivils,
  peutAjouterInfiltre,
  repartitionDesequilibree,
  repartitionParDefaut,
  validerConfiguration,
  type ConfigurationRoles,
  type ErreurRepartition,
} from './domain/repartition'
export {
  creerPreparation,
  type ReglagesDePreparation,
  estModifiee,
  raisonAjoutImpossible,
  raisonLancementImpossible,
  reduirePreparation,
  type ActionPreparation,
  type EtatPreparation,
  type RaisonLancementImpossible,
} from './domain/preparation'
export type { Joueur, Role } from './domain/joueur'
export { motDe, type Carte, type MotsDeLaPartie } from './domain/attribution'
export {
  peutAbandonner,
  type ActionPartie,
  type EtatPartie,
  type OrigineDesignation,
  type Partie,
  type PartieEnJeu,
} from './domain/partie'
export { ordreDeParole, roleDe, type Camp } from './domain/regles'
export {
  ROLES_SPECIAUX,
  lieDe,
  aLeRoleSpecial,
  rolesDeCarte,
  rolesSpeciauxDe,
  rolesSpeciauxReveles,
  type RoleSpecial,
} from './domain/roleSpecial'
export {
  NB_MAX_CARACTERES_DEVINETTE,
  validerDevinette,
  type ErreurDevinette,
} from './domain/devinette'
export {
  creerPartie,
  type DependancesCreation,
  type ResultatCreation,
} from './application/creerPartie'
export { pourRejouer, resultatDe } from './domain/resultat'
export { abandonner, appliquerAction, reprendrePartie } from './application/actionsPartie'
export { enregistrerFin, type DependancesFin, type ResultatFin } from './application/enregistrerFin'
export {
  creerDepotPartieEnCours,
  type DepotPartieEnCours,
} from './infrastructure/depotPartieEnCours'
