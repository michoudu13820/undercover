import { enregistrerResultat, type DepotHistorique, type ResultatDePartie } from '../../historique'
import type { Journal } from '../../partage/journal'
import type { DepotPartieEnCours } from '../infrastructure/depotPartieEnCours'

export interface DependancesFin {
  historique: DepotHistorique
  depot: Pick<DepotPartieEnCours, 'effacer'>
  journal: Journal
}

export type ResultatFin = { ok: true } | { ok: false; raison: 'quota' | 'autre' }

/**
 * Fin de partie (ARCHITECTURE.md, « Fin ») : résultat ajouté à l'historique, puis partie en cours
 * effacée. En cas d'échec, la partie en cours est gardée : une nouvelle tentative reste possible,
 * y compris après une réouverture.
 */
export function enregistrerFin(
  resultat: ResultatDePartie,
  { historique, depot, journal }: DependancesFin,
): ResultatFin {
  const ecriture = enregistrerResultat(resultat, historique)
  if (!ecriture.ok) {
    journal.erreur({
      operation: 'partie.enregistrerResultat',
      objet: 'historique',
      cause: ecriture.cause,
      correlation: resultat.id,
    })
    return { ok: false, raison: ecriture.raison }
  }
  depot.effacer()
  return { ok: true }
}
