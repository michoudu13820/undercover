// Contrat public du contexte « sauvegarde » (NF-005, F-024) : l'UI n'importe que ce fichier.
export {
  exporterDonnees,
  importerDonnees,
  type DepotsSauvegarde,
  type ResultatImport,
} from './application/sauvegarde'
export { memoriserExport, reporterRappel } from './application/protection'
export { rappelDeSauvegarde, SEUIL_RAPPEL, type Protection } from './domain/protection'
export { creerDepotProtection, type DepotProtection } from './infrastructure/depotProtection'
