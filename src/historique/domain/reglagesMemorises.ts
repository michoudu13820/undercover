import type { RoleSpecialJoueur } from './resultatDePartie'

/**
 * Répartition et rôles spéciaux de la dernière partie lancée, reproposés à la préparation
 * suivante (audit UX du 2026-12-04, constat 29). `rolesSpeciaux` null : option désactivée.
 */
export interface ReglagesMemorises {
  undercover: number
  mrWhite: number
  rolesSpeciaux: readonly RoleSpecialJoueur[] | null
  /** Option de cumul (F-012) ; absente dans les réglages d'avant F-012. */
  cumulRolesSpeciaux?: boolean
}

const ROLES_SPECIAUX: readonly unknown[] = ['fantome', 'vengeur', 'justicier', 'cupidon']
const estCompte = (valeur: unknown) => Number.isInteger(valeur) && (valeur as number) >= 0

/** Garde structurelle du stockage ; la validité pour une liste donnée reste au contexte `partie`. */
export function estReglagesMemorises(valeur: unknown): valeur is ReglagesMemorises {
  if (typeof valeur !== 'object' || valeur === null) return false
  const v = valeur as Record<string, unknown>
  return (
    estCompte(v.undercover) &&
    estCompte(v.mrWhite) &&
    (v.rolesSpeciaux === null ||
      (Array.isArray(v.rolesSpeciaux) &&
        v.rolesSpeciaux.every((role) => ROLES_SPECIAUX.includes(role)))) &&
    (v.cumulRolesSpeciaux === undefined || typeof v.cumulRolesSpeciaux === 'boolean')
  )
}
