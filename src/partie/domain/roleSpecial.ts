import type { Aleatoire } from '../../partage/aleatoire'
import type { Carte } from './attribution'
import type { Joueur } from './joueur'

/**
 * Rôle spécial (F-007, ADR 002) : s'ajoute au camp d'un joueur (`Role`), sans le remplacer.
 * Ordre de cette liste = ordre d'affichage. Cupidon (F-011) se pose sur 2 cartes : les deux
 * joueurs qui les tirent sont liés par le destin.
 */
export type RoleSpecial = 'fantome' | 'vengeur' | 'justicier' | 'cupidon'

export const ROLES_SPECIAUX: readonly RoleSpecial[] = ['fantome', 'vengeur', 'justicier', 'cupidon']

/** Le Vengeur avant tout : il a une contrainte, jamais sur une carte Mr. White. */
const ORDRE_DE_PLACEMENT: readonly RoleSpecial[] = [
  'vengeur',
  'fantome',
  'justicier',
  'cupidon',
  'cupidon',
]

/** Cartes à rôle spécial pour ces rôles : une chacun, deux pour Cupidon (F-011). */
export function cartesARoleSpecial(roles: readonly RoleSpecial[]): number {
  return roles.length + (roles.includes('cupidon') ? 1 : 0)
}

/**
 * Pose chaque rôle spécial retenu sur une carte différente tirée au hasard (F-007 Req-2), Cupidon
 * sur deux (F-011) ; le Vengeur jamais sur une carte Mr. White. Un seul rôle par carte : la
 * préparation refuse plus de cartes à rôle spécial que de joueurs (`cartesARoleSpecial`).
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

/**
 * Lié par le destin (F-011) : le joueur de l'autre carte Cupidon ; null sans Cupidon, ou tant que
 * l'autre carte n'est pas choisie.
 */
export function lieDe(table: Pick<TableRoles, 'cartes'>, joueurId: string): string | null {
  const sienne = table.cartes.find((carte) => carte.joueurId === joueurId)
  if (sienne?.roleSpecial !== 'cupidon') return null
  const autre = table.cartes.find((carte) => carte.roleSpecial === 'cupidon' && carte !== sienne)
  return autre?.joueurId ?? null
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
