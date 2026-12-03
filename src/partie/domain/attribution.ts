import type { Aleatoire } from '../../partage/aleatoire'
import type { Joueur, Role } from './joueur'
import { nombreDeCivils, type ConfigurationRoles } from './repartition'

/** Mots d'une partie : la paire tirée, répartie entre Civils et Undercover (F-001 Req-3). */
export interface MotsDeLaPartie {
  motCivils: string
  motUndercover: string
}

/** Entier dans [0, borne) tiré par l'aléatoire injecté. */
function indiceAuHasard(aleatoire: Aleatoire, borne: number): number {
  return Math.min(Math.floor(aleatoire.suivant() * borne), borne - 1)
}

/**
 * Attribue les rôles au hasard (mélange de Fisher-Yates), selon une répartition déjà validée ;
 * les joueurs gardent l'ordre de la liste, qui est l'ordre de parole (F-001 Req-2).
 */
export function attribuerRoles(
  noms: readonly string[],
  configuration: ConfigurationRoles,
  aleatoire: Aleatoire,
): Joueur[] {
  const roles: Role[] = [
    ...Array<Role>(nombreDeCivils(noms.length, configuration)).fill('civil'),
    ...Array<Role>(configuration.undercover).fill('undercover'),
    ...Array<Role>(configuration.mrWhite).fill('mrWhite'),
  ]
  for (let i = roles.length - 1; i > 0; i--) {
    const j = indiceAuHasard(aleatoire, i + 1)
    ;[roles[i], roles[j]] = [roles[j], roles[i]]
  }
  return noms.map((nom, i) => ({ id: `j${i + 1}`, nom, role: roles[i], elimine: false }))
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
