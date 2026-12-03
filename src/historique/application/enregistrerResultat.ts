import type { ResultatEcriture } from '../../partage/stockage/stockageVersionne'
import { ajouterAHistorique, type ResultatDePartie } from '../domain/resultatDePartie'
import type { DepotHistorique } from '../infrastructure/depotHistorique'

/**
 * Cas d'usage « enregistrer le résultat » (F-001 Req-10) : ajout en fin, la plus ancienne
 * supprimée au-delà de 200. Un résultat déjà présent (même partie) n'est pas réécrit.
 */
export function enregistrerResultat(
  resultat: ResultatDePartie,
  depot: DepotHistorique,
): ResultatEcriture {
  const historique = depot.lire()
  const suivant = ajouterAHistorique(historique, resultat)
  return suivant === historique ? { ok: true } : depot.enregistrer(suivant)
}
