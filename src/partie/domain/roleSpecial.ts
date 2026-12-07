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

/** Rôles spéciaux d'une carte : le premier, puis les suivants (cumul, F-012). */
export function rolesDeCarte(carte: Carte): RoleSpecial[] {
  return [...(carte.roleSpecial ? [carte.roleSpecial] : []), ...(carte.autresRolesSpeciaux ?? [])]
}

/** Ajoute un rôle à une carte : `roleSpecial` d'abord, puis `autresRolesSpeciaux`. */
function avecRole(carte: Carte, roleSpecial: RoleSpecial): Carte {
  if (!carte.roleSpecial) return { ...carte, roleSpecial }
  return { ...carte, autresRolesSpeciaux: [...(carte.autresRolesSpeciaux ?? []), roleSpecial] }
}

/**
 * Pose chaque rôle spécial retenu sur une carte tirée au hasard (F-007 Req-2), Cupidon sur deux
 * cartes différentes (F-011) ; le Vengeur jamais sur une carte Mr. White. Sans cumul, un seul rôle
 * par carte : la préparation refuse plus de cartes à rôle spécial que de joueurs
 * (`cartesARoleSpecial`). Avec le cumul (F-012), toute carte qui n'a pas déjà ce rôle convient.
 */
export function placerRolesSpeciaux(
  cartes: readonly Carte[],
  roles: readonly RoleSpecial[],
  aleatoire: Aleatoire,
  cumul = false,
): Carte[] {
  const resultat = [...cartes]
  for (const roleSpecial of ORDRE_DE_PLACEMENT.filter((r) => roles.includes(r))) {
    const libres = resultat.flatMap((carte, i) => {
      const prise = cumul
        ? rolesDeCarte(carte).includes(roleSpecial)
        : rolesDeCarte(carte).length > 0
      return prise || (roleSpecial === 'vengeur' && carte.role === 'mrWhite') ? [] : [i]
    })
    const choisie =
      libres[Math.min(Math.floor(aleatoire.suivant() * libres.length), libres.length - 1)]
    resultat[choisie] = avecRole(resultat[choisie], roleSpecial)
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

/** Rôles spéciaux d'un joueur : ceux de sa carte, dans l'ordre ; vide s'il n'en a pas. */
export function rolesSpeciauxDe(
  table: Pick<TableRoles, 'cartes'>,
  joueurId: string,
): RoleSpecial[] {
  const sienne = table.cartes.find((carte) => carte.joueurId === joueurId)
  return sienne ? rolesDeCarte(sienne) : []
}

/** Vrai si le joueur porte ce rôle spécial, seul ou cumulé. */
export function aLeRoleSpecial(
  table: Pick<TableRoles, 'cartes'>,
  joueurId: string,
  roleSpecial: RoleSpecial,
): boolean {
  return rolesSpeciauxDe(table, joueurId).includes(roleSpecial)
}

/**
 * Lié par le destin (F-011) : le joueur de l'autre carte Cupidon ; null sans Cupidon, ou tant que
 * l'autre carte n'est pas choisie.
 */
export function lieDe(table: Pick<TableRoles, 'cartes'>, joueurId: string): string | null {
  const sienne = table.cartes.find((carte) => carte.joueurId === joueurId)
  if (!sienne || !rolesDeCarte(sienne).includes('cupidon')) return null
  const autre = table.cartes.find(
    (carte) => carte !== sienne && rolesDeCarte(carte).includes('cupidon'),
  )
  return autre?.joueurId ?? null
}

/**
 * Rôles spéciaux connus de tous (F-007 Req-4) : tous à l'élimination de leur porteur et à la fin ;
 * le Justicier seul quand il a tranché (F-012 : ses autres rôles restent secrets).
 */
export function rolesSpeciauxReveles(table: TableRoles, joueurId: string): RoleSpecial[] {
  const roles = rolesSpeciauxDe(table, joueurId)
  const elimine = table.joueurs.some((joueur) => joueur.id === joueurId && joueur.elimine)
  if (elimine || table.etat.nom === 'terminee') return roles
  return roles.filter((role) => role === 'justicier' && table.justicierRevele === true)
}
