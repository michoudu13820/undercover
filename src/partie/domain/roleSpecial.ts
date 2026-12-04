import type { Aleatoire } from '../../partage/aleatoire'
import type { Carte } from './attribution'
import type { Joueur } from './joueur'

/**
 * Rôle spécial (F-007, ADR 002) : s'ajoute au camp d'un joueur (`Role`), sans le remplacer.
 * Ordre de cette liste = ordre d'affichage et de placement (le Vengeur avant tout : il a une
 * contrainte, jamais sur une carte Mr. White).
 */
export type RoleSpecial = 'fantome' | 'vengeur' | 'justicier'

export const ROLES_SPECIAUX: readonly RoleSpecial[] = ['fantome', 'vengeur', 'justicier']

const ORDRE_DE_PLACEMENT: readonly RoleSpecial[] = ['vengeur', 'fantome', 'justicier']

/**
 * Pose chaque rôle spécial retenu sur une carte différente tirée au hasard (F-007 Req-2) ; le
 * Vengeur jamais sur une carte Mr. White. Toujours possible : au moins 2 cartes Civil (RG-1).
 */
export function placerRolesSpeciaux(
  cartes: readonly Carte[],
  roles: readonly RoleSpecial[],
  aleatoire: Aleatoire,
): Carte[] {
  const resultat = [...cartes]
  for (const roleSpecial of ORDRE_DE_PLACEMENT.filter((r) => roles.includes(r))) {
    const libres = resultat.flatMap((carte, i) =>
      carte.roleSpecial || (roleSpecial === 'vengeur' && carte.role === 'mrWhite') ? [] : [i],
    )
    const choisie =
      libres[Math.min(Math.floor(aleatoire.suivant() * libres.length), libres.length - 1)]
    resultat[choisie] = { ...resultat[choisie], roleSpecial }
  }
  return resultat
}

/** Ce dont la révélation a besoin : joueurs, cartes, état et Justicier révélé. */
interface TableRoles {
  joueurs: readonly Joueur[]
  cartes: readonly Carte[]
  etat: { nom: string }
  justicierRevele?: boolean
}

/** Rôle spécial d'un joueur : celui de sa carte, null s'il n'en a pas. */
export function roleSpecialDe(
  table: Pick<TableRoles, 'cartes'>,
  joueurId: string,
): RoleSpecial | null {
  return table.cartes.find((carte) => carte.joueurId === joueurId)?.roleSpecial ?? null
}

/**
 * Rôle spécial connu de tous (F-007 Req-4) : à l'élimination de son porteur, quand le Justicier
 * a tranché, et à la fin ; null sinon (secret, ou aucun).
 */
export function roleSpecialRevele(table: TableRoles, joueurId: string): RoleSpecial | null {
  const roleSpecial = roleSpecialDe(table, joueurId)
  if (roleSpecial === null) return null
  const elimine = table.joueurs.some((joueur) => joueur.id === joueurId && joueur.elimine)
  const revele =
    elimine ||
    table.etat.nom === 'terminee' ||
    (roleSpecial === 'justicier' && table.justicierRevele === true)
  return revele ? roleSpecial : null
}
