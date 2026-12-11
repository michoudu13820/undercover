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
  /** « Seulement mes paires » (F-017) ; absente : non. */
  seulementMesPaires?: boolean
  /**
   * Catégories cochées et niveau (F-016) ; absents : aucun filtre. Identifiants gardés tels quels,
   * interprétés (valeurs inconnues ignorées) par le contexte `mots` (ADR 004).
   */
  categories?: readonly string[]
  niveau?: string
  /** « Revote entre les ex aequo » (F-019) ; absente : tirage au sort. */
  revoteExAequo?: true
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
    (v.cumulRolesSpeciaux === undefined || typeof v.cumulRolesSpeciaux === 'boolean') &&
    (v.seulementMesPaires === undefined || typeof v.seulementMesPaires === 'boolean') &&
    (v.categories === undefined ||
      (Array.isArray(v.categories) && v.categories.every((c) => typeof c === 'string'))) &&
    (v.niveau === undefined || typeof v.niveau === 'string') &&
    (v.revoteExAequo === undefined || v.revoteExAequo === true)
  )
}
