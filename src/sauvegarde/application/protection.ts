import type { Horloge } from '../../partage/horloge'
import { CORRELATION_HORS_PARTIE, type Journal } from '../../partage/journal'
import type { Protection } from '../domain/protection'
import type { DepotProtection } from '../infrastructure/depotProtection'

/**
 * Écrit la protection modifiée ; un refus du stockage (quota) est journalisé sans bloquer l'export
 * ni le report : la valeur rendue vaut pour la session, le rappel peut revenir plus tard.
 */
function memoriser(
  depot: DepotProtection,
  journal: Journal,
  modification: Partial<Protection>,
): Protection {
  const protection = { ...depot.lire(), ...modification }
  const issue = depot.enregistrer(protection)
  if (!issue.ok) {
    journal.erreur({
      operation: 'protection.memoriser',
      objet: 'protection',
      cause: issue.cause,
      correlation: CORRELATION_HORS_PARTIE,
    })
  }
  return protection
}

/** Cas d'usage : date du dernier export (appui sur « Exporter », F-024 Req-3). */
export const memoriserExport = (depot: DepotProtection, horloge: Horloge, journal: Journal) =>
  memoriser(depot, journal, { dernierExport: horloge.maintenant() })

/** Cas d'usage : « Plus tard » sur le rappel, reporté de 10 parties (F-024 Req-3). */
export const reporterRappel = (depot: DepotProtection, horloge: Horloge, journal: Journal) =>
  memoriser(depot, journal, { rappelReporteLe: horloge.maintenant() })
