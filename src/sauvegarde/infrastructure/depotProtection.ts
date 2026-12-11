import type {
  DefinitionCle,
  ResultatEcriture,
  StockageCleValeur,
} from '../../partage/stockage/stockageVersionne'
import { estProtection, type Protection } from '../domain/protection'

const definition: DefinitionCle<Protection> = { cle: 'protection', garde: estProtection }

/** Port `DepotProtection` (F-024) : `undercover:protection`, exclu du fichier de sauvegarde. */
export interface DepotProtection {
  /** Vide si absent ou illisible (mis de côté par le stockage versionné). */
  lire(): Protection
  enregistrer(protection: Protection): ResultatEcriture
}

export function creerDepotProtection(stockage: StockageCleValeur): DepotProtection {
  return {
    lire() {
      const lecture = stockage.lire(definition)
      return lecture.statut === 'present' ? lecture.donnee : {}
    },
    enregistrer: (protection) => stockage.ecrire(definition, protection),
  }
}
