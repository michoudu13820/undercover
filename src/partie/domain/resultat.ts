import type { ResultatDePartie } from '../../historique'
import type { PartieTerminee } from './partie'
import { roleDe } from './regles'

/**
 * `ResultatDePartie` publié en fin de partie (F-001 Req-10). La date vient du port `Horloge` de
 * l'appelant (domaine pur).
 */
export function resultatDe(partie: PartieTerminee, date: string): ResultatDePartie {
  const { etat } = partie
  return {
    id: partie.id,
    date,
    joueurs: partie.joueurs.map(({ id, nom }) => ({
      id,
      nom,
      // Toutes les cartes sont choisies dès la fin de la distribution.
      role: roleDe(partie, id) ?? 'civil',
      elimineAuTour: partie.eliminations.find((e) => e.joueurId === id)?.tour ?? null,
    })),
    paire: { motCivils: partie.paire.motCivils, motUndercover: partie.paire.motUndercover },
    campGagnant: etat.vainqueur,
    eliminations: partie.eliminations.map(({ tour, joueurId }) => ({ tour, joueurId })),
    ...(etat.vainqueur === 'mrWhite' ? { gagnantMrWhiteId: etat.gagnantId } : {}),
  }
}
