import { CORRELATION_HORS_PARTIE, type Journal } from '../../partage/journal'
import {
  candidatesDuTirage,
  TIRAGE_PAR_DEFAUT,
  type ReglagesDuTirage,
} from '../domain/filtreDePaires'
import type { PaireDeMots } from '../domain/paireDeMots'

export interface DependancesCandidates {
  chargerBanque: () => Promise<readonly PaireDeMots[]>
  pairesPerso: { lire(): readonly PaireDeMots[] }
  journal: Journal
}

/**
 * Candidates du tirage (F-002 Req-3, ADR 004) : banque intégrée (filtrée, F-016) + paires perso,
 * relues à chaque lancement ; paires perso seules sans charger la banque (F-017). Banque
 * indisponible : les paires perso suffisent s'il y en a (échec journalisé), filtres ignorés.
 */
export function creerChargeurCandidates({
  chargerBanque,
  pairesPerso,
  journal,
}: DependancesCandidates): (reglages?: ReglagesDuTirage) => Promise<PaireDeMots[]> {
  return async (reglages = TIRAGE_PAR_DEFAUT) => {
    const perso = pairesPerso.lire()
    if (reglages.seulementMesPaires) return [...perso]
    try {
      return candidatesDuTirage(await chargerBanque(), perso, reglages)
    } catch (cause) {
      if (perso.length === 0) throw cause
      journal.erreur({
        operation: 'mots.chargerBanque',
        objet: 'banque',
        cause,
        correlation: CORRELATION_HORS_PARTIE,
      })
      return [...perso]
    }
  }
}
