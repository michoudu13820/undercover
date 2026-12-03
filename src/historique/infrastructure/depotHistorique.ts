import type {
  DefinitionCle,
  ResultatEcriture,
  StockageCleValeur,
} from '../../partage/stockage/stockageVersionne'
import { estHistorique, type Historique } from '../domain/resultatDePartie'

const definition: DefinitionCle<Historique> = { cle: 'historique', garde: estHistorique }

/** Port `DepotHistorique` (F-001 Req-10) : du plus ancien au plus récent, 200 au plus. */
export interface DepotHistorique {
  /** Vide si absent ou illisible (mis de côté par le stockage versionné, Req-11). */
  lire(): Historique
  /** Échec typé (`quota`) si le stockage refuse l'écriture. */
  enregistrer(historique: Historique): ResultatEcriture
}

export function creerDepotHistorique(stockage: StockageCleValeur): DepotHistorique {
  return {
    lire() {
      const lecture = stockage.lire(definition)
      return lecture.statut === 'present' ? lecture.donnee : []
    },
    enregistrer: (historique) => stockage.ecrire(definition, historique),
  }
}
