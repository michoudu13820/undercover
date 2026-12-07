import type { Aleatoire } from '../../partage/aleatoire'
import type { Carte } from './attribution'
import type { Joueur, Role } from './joueur'

/** Ce dont les règles ont besoin : les joueurs (ordre de la liste) et leurs cartes. */
export interface Table {
  joueurs: readonly Joueur[]
  cartes: readonly Carte[]
}

/** Camp gagnant (F-001 Req-8) ; la victoire de Mr. White seul arrive avec F-001-4. */
export type Camp = 'civils' | 'infiltres'

/** Rôle d'un joueur : celui de sa carte, null s'il n'en a pas encore choisi. */
export function roleDe(table: Table, joueurId: string): Role | null {
  return table.cartes.find((carte) => carte.joueurId === joueurId)?.role ?? null
}

function auHasard<T>(elements: readonly T[], aleatoire: Aleatoire): T {
  return elements[Math.min(Math.floor(aleatoire.suivant() * elements.length), elements.length - 1)]
}

const indicesEnVie = (table: Table) =>
  table.joueurs.flatMap((joueur, i) => (joueur.elimine ? [] : [i]))

/**
 * Voisin de gauche (F-009) : premier joueur en vie après `joueurId` dans la liste, en bouclant,
 * Mr. White compris ; null si personne n'est en vie.
 */
export function voisinDeGauche(table: Table, joueurId: string): number | null {
  const n = table.joueurs.length
  const depart = table.joueurs.findIndex((joueur) => joueur.id === joueurId)
  for (let k = 1; k <= n; k++) {
    const i = (depart + k) % n
    if (!table.joueurs[i].elimine) return i
  }
  return null
}

/** Premier à parler au 1er tour : tiré parmi les vivants, jamais un Mr. White (F-001 Req-5). */
export function tirerPremier(table: Table, aleatoire: Aleatoire): number {
  const vivants = indicesEnVie(table)
  const candidats = vivants.filter((i) => roleDe(table, table.joueurs[i].id) !== 'mrWhite')
  // Sans candidat (impossible : la partie serait terminée), repli sur tous les vivants.
  return auHasard(candidats.length > 0 ? candidats : vivants, aleatoire)
}

/** Joueurs en vie à partir du premier, dans l'ordre de la liste, en bouclant (F-001 Req-5). */
export function ordreDeParole(table: Table, premier: number): number[] {
  const n = table.joueurs.length
  return Array.from({ length: n }, (_, k) => (premier + k) % n).filter(
    (i) => !table.joueurs[i].elimine,
  )
}

/** Égalité : l'éliminé est tiré au sort parmi les ex aequo (F-001 Req-6). */
export function tirerParmi(joueurIds: readonly string[], aleatoire: Aleatoire): string {
  return auHasard(joueurIds, aleatoire)
}

/**
 * Test de victoire après une élimination, dans l'ordre (F-001 Req-8) : plus aucun infiltré en vie
 * → Civils ; sinon 1 seul Civil en vie (ou aucun) → Infiltrés ; sinon la partie continue (null).
 */
export function vainqueur(table: Table): Camp | null {
  const roles = table.joueurs.filter((j) => !j.elimine).map((j) => roleDe(table, j.id))
  if (!roles.some((role) => role === 'undercover' || role === 'mrWhite')) return 'civils'
  if (roles.filter((role) => role === 'civil').length <= 1) return 'infiltres'
  return null
}
