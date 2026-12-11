import { cleDeJoueur, type Historique } from '../../historique'
import { pointsDe } from './bareme'

export interface LigneClassement {
  /** Ex aequo (mêmes points et victoires) : même rang (1, 1, 3). */
  rang: number
  /** Orthographe de la partie la plus récente du joueur. */
  nom: string
  points: number
  parties: number
  /** Parties où le joueur a marqué des points. */
  victoires: number
}

/** Même joueur d'une partie à l'autre : la clé de joueur partagée de `historique` (ADR 003). */
export const cleDuJoueur = cleDeJoueur

/** Classement cumulé, dérivé de l'historique (F-004 Req-1) : les points ne sont jamais stockés. */
export function calculerClassement(historique: Historique): LigneClassement[] {
  const parJoueur = new Map<string, Omit<LigneClassement, 'rang'>>()
  for (const resultat of historique) {
    for (const joueur of resultat.joueurs) {
      const points = pointsDe(resultat, joueur.id)
      const cle = cleDuJoueur(joueur.nom)
      const cumul = parJoueur.get(cle) ?? { nom: joueur.nom, points: 0, parties: 0, victoires: 0 }
      parJoueur.set(cle, {
        nom: joueur.nom,
        points: cumul.points + points,
        parties: cumul.parties + 1,
        victoires: cumul.victoires + (points > 0 ? 1 : 0),
      })
    }
  }
  const tries = [...parJoueur.values()].sort(
    (a, b) => b.points - a.points || b.victoires - a.victoires || a.nom.localeCompare(b.nom),
  )
  // Rang = position du premier ex aequo (toujours trouvé : la ligne elle-même au pire).
  return tries.map((ligne) => ({
    rang:
      tries.findIndex(
        (autre) => autre.points === ligne.points && autre.victoires === ligne.victoires,
      ) + 1,
    ...ligne,
  }))
}
