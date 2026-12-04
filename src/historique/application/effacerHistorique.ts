import type { ResultatEcriture } from '../../partage/stockage/stockageVersionne'
import type { DepotHistorique } from '../infrastructure/depotHistorique'

/** Cas d'usage : effacer tout l'historique, et donc le classement qui en dérive (F-003 Req-3). */
export function effacerHistorique(depot: DepotHistorique): ResultatEcriture {
  return depot.enregistrer([])
}
