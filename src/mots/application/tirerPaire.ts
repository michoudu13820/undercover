import type { Aleatoire } from '../../partage/aleatoire'
import { CORRELATION_HORS_PARTIE, type Journal } from '../../partage/journal'
import { choisirPaire, type ResultatTirage } from '../domain/banqueDeMots'
import type { PaireDeMots } from '../domain/paireDeMots'

export interface DependancesTirage {
  /** Banque intégrée + paires perso (F-002 ; vide tant qu'elle n'est pas livrée). */
  chargerCandidates: () => Promise<readonly PaireDeMots[]>
  pairesRecentes: { lire(): readonly string[] }
  aleatoire: Aleatoire
  journal: Journal
}

/** Cas d'usage : tirer la paire d'une nouvelle partie (F-001 Req-3). */
export async function tirerPaire({
  chargerCandidates,
  pairesRecentes,
  aleatoire,
  journal,
}: DependancesTirage): Promise<ResultatTirage> {
  const resultat = choisirPaire(await chargerCandidates(), pairesRecentes.lire(), aleatoire)
  if (!resultat.ok) {
    journal.erreur({
      operation: 'mots.tirerPaire',
      objet: 'candidates',
      cause: new Error('aucune paire candidate'),
      correlation: CORRELATION_HORS_PARTIE,
    })
  }
  return resultat
}
