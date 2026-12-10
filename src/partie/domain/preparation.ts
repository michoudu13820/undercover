import { validerNom } from './nomDeJoueur'
import {
  MAX_JOUEURS,
  MIN_JOUEURS,
  repartitionParDefaut,
  validerConfiguration,
  type ConfigurationRoles,
  type ErreurRepartition,
} from './repartition'
import { cartesARoleSpecial, ROLES_SPECIAUX, type RoleSpecial } from './roleSpecial'

/**
 * État `Preparation` (F-001 Req-1, Req-2) : liste ordonnée (ordre de parole) et répartition.
 * Non persisté avant « Lancer ». `configuration` est null tant qu'il y a moins de 3 joueurs.
 */
export interface EtatPreparation {
  joueurs: readonly string[]
  configuration: ConfigurationRoles | null
  /** Rôles spéciaux cochés (F-007 Req-1) ; null : option désactivée (défaut). */
  rolesSpeciaux: readonly RoleSpecial[] | null
  /** Cumul des rôles spéciaux (F-012) : faux par défaut, toujours faux sans rôles spéciaux. */
  cumul: boolean
}

export type ActionPreparation =
  | { type: 'ajouter'; nom: string }
  | { type: 'retirer'; index: number }
  | { type: 'monter'; index: number }
  | { type: 'descendre'; index: number }
  | { type: 'reglerUndercover'; valeur: number }
  | { type: 'reglerMrWhite'; valeur: number }
  | { type: 'activerRolesSpeciaux'; actif: boolean }
  | { type: 'basculerRoleSpecial'; role: RoleSpecial }
  | { type: 'basculerCumul' }

export type RaisonLancementImpossible =
  | 'joueursMinimum'
  | 'joueursMaximum'
  | 'rolesSpeciauxAucun'
  | 'rolesSpeciauxTropNombreux'
  | ErreurRepartition

/** Changer le nombre de joueurs remet la proposition par défaut (F-001 Req-2). Liste ≤ 20. */
/** Le choix des rôles spéciaux et du cumul, lui, est gardé (F-007 Req-1, F-012). */
function avecJoueurs(
  joueurs: readonly string[],
  rolesSpeciaux: readonly RoleSpecial[] | null = null,
  cumul = false,
): EtatPreparation {
  const configuration = joueurs.length >= MIN_JOUEURS ? repartitionParDefaut(joueurs.length) : null
  return { joueurs, configuration, rolesSpeciaux, cumul: rolesSpeciaux !== null && cumul }
}

/** Réglages de la dernière partie lancée (audit UX du 2026-12-04, constat 29). */
export interface ReglagesDePreparation {
  configuration: ConfigurationRoles
  /** null : option désactivée. */
  rolesSpeciaux: readonly RoleSpecial[] | null
  /** Cumul des rôles spéciaux (F-012) ; absent : non. */
  cumul?: boolean
}

/**
 * Liste mémorisée → préparation ; un nom non conforme (stockage modifié à la main) est écarté. Les
 * réglages de la dernière partie sont reproposés s'ils restent valides pour la liste, sinon la
 * proposition par défaut (F-001 Req-2) ; une liste de rôles vide vaut option désactivée.
 */
export function creerPreparation(
  nomsMemorises: readonly string[],
  reglages: ReglagesDePreparation | null = null,
): EtatPreparation {
  const joueurs: string[] = []
  for (const brut of nomsMemorises) {
    if (joueurs.length === MAX_JOUEURS) break
    const resultat = validerNom(brut, joueurs)
    if (resultat.ok) joueurs.push(resultat.nom)
  }
  const roles = reglages?.rolesSpeciaux
  const rolesSpeciaux = roles?.length ? ROLES_SPECIAUX.filter((r) => roles.includes(r)) : null
  const etat = avecJoueurs(joueurs, rolesSpeciaux, reglages?.cumul === true)
  if (
    !etat.configuration ||
    !reglages ||
    validerConfiguration(joueurs.length, reglages.configuration)
  ) {
    return etat
  }
  const { undercover, mrWhite } = reglages.configuration
  return { ...etat, configuration: { undercover, mrWhite } }
}

function echanger(joueurs: readonly string[], a: number, b: number): string[] {
  const copie = [...joueurs]
  ;[copie[a], copie[b]] = [copie[b], copie[a]]
  return copie
}

function regler(
  etat: EtatPreparation,
  role: keyof ConfigurationRoles,
  valeur: number,
): EtatPreparation {
  if (!etat.configuration || !Number.isInteger(valeur) || valeur < 0) return etat
  return { ...etat, configuration: { ...etat.configuration, [role]: valeur } }
}

export function reduirePreparation(
  etat: EtatPreparation,
  action: ActionPreparation,
): EtatPreparation {
  const { joueurs } = etat
  switch (action.type) {
    case 'ajouter': {
      if (raisonAjoutImpossible(etat)) return etat
      const resultat = validerNom(action.nom, joueurs)
      return resultat.ok
        ? avecJoueurs([...joueurs, resultat.nom], etat.rolesSpeciaux, etat.cumul)
        : etat
    }
    case 'retirer':
      if (!(action.index in joueurs)) return etat
      return avecJoueurs(
        joueurs.filter((_, i) => i !== action.index),
        etat.rolesSpeciaux,
        etat.cumul,
      )
    case 'monter':
      if (action.index < 1 || action.index >= joueurs.length) return etat
      return { ...etat, joueurs: echanger(joueurs, action.index, action.index - 1) }
    case 'descendre':
      if (action.index < 0 || action.index >= joueurs.length - 1) return etat
      return { ...etat, joueurs: echanger(joueurs, action.index, action.index + 1) }
    case 'reglerUndercover':
      return regler(etat, 'undercover', action.valeur)
    case 'reglerMrWhite':
      return regler(etat, 'mrWhite', action.valeur)
    case 'activerRolesSpeciaux':
      return { ...etat, rolesSpeciaux: action.actif ? ROLES_SPECIAUX : null, cumul: false }
    case 'basculerCumul':
      return etat.rolesSpeciaux ? { ...etat, cumul: !etat.cumul } : etat
    case 'basculerRoleSpecial': {
      const choisis = etat.rolesSpeciaux
      if (!choisis) return etat
      const coche = choisis.includes(action.role)
      // Ordre des rôles conservé, quel que soit l'ordre des clics.
      return {
        ...etat,
        rolesSpeciaux: ROLES_SPECIAUX.filter((r) =>
          r === action.role ? !coche : choisis.includes(r),
        ),
      }
    }
  }
}

/**
 * Vrai si la préparation diffère de son état à l'ouverture (liste, ordre, répartition, rôles
 * spéciaux).
 */
export function estModifiee(initiale: EtatPreparation, courante: EtatPreparation): boolean {
  const memeJoueurs =
    initiale.joueurs.length === courante.joueurs.length &&
    initiale.joueurs.every((nom, i) => nom === courante.joueurs[i])
  const a = initiale.configuration
  const b = courante.configuration
  const memeConfiguration =
    a === b || (a !== null && b !== null && a.undercover === b.undercover && a.mrWhite === b.mrWhite)
  const x = initiale.rolesSpeciaux
  const y = courante.rolesSpeciaux
  const memesRoles = x === y || (x !== null && y !== null && x.join() === y.join())
  return !(memeJoueurs && memeConfiguration && memesRoles && initiale.cumul === courante.cumul)
}

export function raisonAjoutImpossible(etat: EtatPreparation): 'joueursMaximum' | null {
  return etat.joueurs.length >= MAX_JOUEURS ? 'joueursMaximum' : null
}

/** Lancement possible avec 3 à 20 joueurs et une répartition valide (F-001 Req-1, Req-2). */
export function raisonLancementImpossible(etat: EtatPreparation): RaisonLancementImpossible | null {
  if (etat.joueurs.length < MIN_JOUEURS) return 'joueursMinimum'
  if (etat.joueurs.length > MAX_JOUEURS || !etat.configuration) return 'joueursMaximum'
  if (etat.rolesSpeciaux?.length === 0) return 'rolesSpeciauxAucun'
  // Sans cumul, un seul rôle spécial par carte (F-011, F-012) : Cupidon en prend deux.
  if (!etat.cumul && cartesARoleSpecial(etat.rolesSpeciaux ?? []) > etat.joueurs.length) {
    return 'rolesSpeciauxTropNombreux'
  }
  return validerConfiguration(etat.joueurs.length, etat.configuration)
}
