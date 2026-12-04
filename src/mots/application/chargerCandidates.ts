import { CORRELATION_HORS_PARTIE, type Journal } from '../../partage/journal'
import type { PaireDeMots } from '../domain/paireDeMots'
import { fusionnerCandidates } from '../domain/pairesPerso'

export interface DependancesCandidates {
  chargerBanque: () => Promise<readonly PaireDeMots[]>
  pairesPerso: { lire(): readonly PaireDeMots[] }
  journal: Journal
}

/**
 * Candidates du tirage (F-002 Req-3) : banque intégrée + paires perso, relues à chaque lancement.
 * Banque indisponible : les paires perso suffisent s'il y en a (échec journalisé).
 */
export function creerChargeurCandidates({
  chargerBanque,
  pairesPerso,
  journal,
}: DependancesCandidates): () => Promise<PaireDeMots[]> {
  return async () => {
    const perso = pairesPerso.lire()
    try {
      return fusionnerCandidates(await chargerBanque(), perso)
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
