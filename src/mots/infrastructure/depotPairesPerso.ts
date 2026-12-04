import type {
  DefinitionCle,
  ResultatEcriture,
  StockageCleValeur,
} from '../../partage/stockage/stockageVersionne'
import type { PaireDeMots } from '../domain/paireDeMots'
import { estListePairesPerso } from '../domain/pairesPerso'

const definition: DefinitionCle<PaireDeMots[]> = { cle: 'pairesPerso', garde: estListePairesPerso }

/** Port `DepotPairesPerso` (F-002) : la plus récemment ajoutée en premier. */
export interface DepotPairesPerso {
  /** Vide si absent ou illisible (mis de côté par le stockage versionné). */
  lire(): PaireDeMots[]
  enregistrer(paires: readonly PaireDeMots[]): ResultatEcriture
}

export function creerDepotPairesPerso(stockage: StockageCleValeur): DepotPairesPerso {
  return {
    lire() {
      const lecture = stockage.lire(definition)
      return lecture.statut === 'present' ? lecture.donnee : []
    },
    enregistrer: (paires) => stockage.ecrire(definition, [...paires]),
  }
}
