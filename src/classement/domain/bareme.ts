import type { ResultatDePartie } from '../../historique'

/** Barème (ADR 001, F-001 Req-9). Modifiable sans migration : les points ne sont jamais stockés. */
export const BAREME = {
  civilVainqueur: 2,
  undercoverSurvivant: 10,
  mrWhiteSurvivant: 6,
  mrWhiteDevinette: 6,
} as const

/** Points gagnés par un joueur dans une partie ; camp perdant, infiltré éliminé : 0. */
export function pointsDe(resultat: ResultatDePartie, joueurId: string): number {
  const joueur = resultat.joueurs.find((j) => j.id === joueurId)
  if (!joueur) return 0
  const survivant = joueur.elimineAuTour === null
  switch (resultat.campGagnant) {
    case 'civils':
      return joueur.role === 'civil' ? BAREME.civilVainqueur : 0
    case 'infiltres':
      if (!survivant) return 0
      if (joueur.role === 'undercover') return BAREME.undercoverSurvivant
      return joueur.role === 'mrWhite' ? BAREME.mrWhiteSurvivant : 0
    case 'mrWhite':
      return resultat.gagnantMrWhiteId === joueurId ? BAREME.mrWhiteDevinette : 0
  }
}
