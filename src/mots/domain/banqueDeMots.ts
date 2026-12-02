import type { Aleatoire } from '../../partage/aleatoire'
import type { PaireDeMots } from './paireDeMots'

export type ResultatTirage =
  | { ok: true; paire: PaireDeMots }
  | { ok: false; raison: 'aucune-paire' }

/**
 * Tire une paire parmi les candidates, en écartant celles jouées récemment tant qu'il en reste
 * d'autres (F-001 Req-3).
 */
export function choisirPaire(
  candidates: readonly PaireDeMots[],
  idsRecents: readonly string[],
  aleatoire: Aleatoire,
): ResultatTirage {
  if (candidates.length === 0) return { ok: false, raison: 'aucune-paire' }
  const recentes = new Set(idsRecents)
  const nonRecentes = candidates.filter((paire) => !recentes.has(paire.id))
  const pool = nonRecentes.length > 0 ? nonRecentes : candidates
  return { ok: true, paire: pool[Math.floor(aleatoire.suivant() * pool.length)] }
}
