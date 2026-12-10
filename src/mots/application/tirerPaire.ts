import type { Aleatoire } from '../../partage/aleatoire'
import { CORRELATION_HORS_PARTIE, type Journal } from '../../partage/journal'
import { choisirPaire, type ResultatTirage } from '../domain/banqueDeMots'
import { TIRAGE_PAR_DEFAUT, type ReglagesDuTirage } from '../domain/filtreDePaires'
import type { PaireDeMots } from '../domain/paireDeMots'

export interface DependancesTirage {
  /** Banque intégrée (filtrée, F-016) + paires perso (F-002), ou paires perso seules (F-017). */
  chargerCandidates: (reglages?: ReglagesDuTirage) => Promise<readonly PaireDeMots[]>
  pairesRecentes: { lire(): readonly string[] }
  aleatoire: Aleatoire
  journal: Journal
}

/** Cas d'usage : tirer la paire d'une nouvelle partie (F-001 Req-3), source choisie (ADR 004). */
export async function tirerPaire(
  { chargerCandidates, pairesRecentes, aleatoire, journal }: DependancesTirage,
  reglages: ReglagesDuTirage = TIRAGE_PAR_DEFAUT,
): Promise<ResultatTirage> {
  const resultat = choisirPaire(await chargerCandidates(reglages), pairesRecentes.lire(), aleatoire)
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
