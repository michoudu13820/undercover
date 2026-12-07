import type { Aleatoire } from '../../partage/aleatoire'
import type { Joueur, Role } from './joueur'
import { nombreDeCivils, type ConfigurationRoles } from './repartition'
import type { RoleSpecial } from './roleSpecial'

/** Mots d'une partie : la paire tirée, répartie entre Civils et Undercover (F-001 Req-3). */
export interface MotsDeLaPartie {
  motCivils: string
  motUndercover: string
}

/**
 * Carte face cachée ; `joueurId` est celui du joueur qui l'a choisie (null avant). `roleSpecial`
 * absent : aucun rôle spécial (F-007, ADR 002).
 */
export interface Carte {
  role: Role
  joueurId: string | null
  roleSpecial?: RoleSpecial
  /** Rôles suivants du même joueur, avec l'option de cumul seulement (F-012). */
  autresRolesSpeciaux?: readonly RoleSpecial[]
}

/** Entier dans [0, borne) tiré par l'aléatoire injecté. */
function indiceAuHasard(aleatoire: Aleatoire, borne: number): number {
  return Math.min(Math.floor(aleatoire.suivant() * borne), borne - 1)
}

/** Joueurs dans l'ordre de la liste (ordre de parole), sans rôle : ils choisiront leur carte. */
export function creerJoueurs(noms: readonly string[]): Joueur[] {
  return noms.map((nom, i) => ({ id: `j${i + 1}`, nom, elimine: false }))
}

/**
 * Une carte par joueur, les rôles d'une répartition déjà validée mélangés au hasard
 * (Fisher-Yates) ; l'app n'attribue aucun rôle (F-001 Req-2, décision du 2026-12-03).
 */
export function melangerCartes(
  nbJoueurs: number,
  configuration: ConfigurationRoles,
  aleatoire: Aleatoire,
): Carte[] {
  const roles: Role[] = [
    ...Array<Role>(nombreDeCivils(nbJoueurs, configuration)).fill('civil'),
    ...Array<Role>(configuration.undercover).fill('undercover'),
    ...Array<Role>(configuration.mrWhite).fill('mrWhite'),
  ]
  return melanger(roles, aleatoire).map((role) => ({ role, joueurId: null }))
}

/** Mélange de Fisher-Yates ; un aléatoire à 0.99 garde l'ordre d'origine. */
function melanger<T>(elements: T[], aleatoire: Aleatoire): T[] {
  for (let i = elements.length - 1; i > 0; i--) {
    const j = indiceAuHasard(aleatoire, i + 1)
    ;[elements[i], elements[j]] = [elements[j], elements[i]]
  }
  return elements
}

/** Ordre de choix des cartes (F-010) : indices des joueurs, tirés au sort, chacun une fois. */
export function tirerOrdreDistribution(nbJoueurs: number, aleatoire: Aleatoire): number[] {
  return melanger(
    Array.from({ length: nbJoueurs }, (_, i) => i),
    aleatoire,
  )
}

/** L'un des deux mots, tiré au hasard, devient celui des Civils ; l'autre celui des Undercover. */
export function attribuerMots(
  mots: readonly [string, string],
  aleatoire: Aleatoire,
): MotsDeLaPartie {
  const [a, b] = mots
  return aleatoire.suivant() < 0.5
    ? { motCivils: a, motUndercover: b }
    : { motCivils: b, motUndercover: a }
}

/** Mot d'un rôle ; Mr. White n'en a pas. */
export function motDe(role: Role, mots: MotsDeLaPartie): string | null {
  if (role === 'civil') return mots.motCivils
  if (role === 'undercover') return mots.motUndercover
  return null
}
