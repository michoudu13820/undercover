import { validerNom } from './nomDeJoueur'
import {
  MAX_JOUEURS,
  MIN_JOUEURS,
  repartitionParDefaut,
  validerConfiguration,
  type ConfigurationRoles,
  type ErreurRepartition,
} from './repartition'

/**
 * État `Preparation` (F-001 Req-1, Req-2) : liste ordonnée (ordre de parole) et répartition.
 * Non persisté avant « Lancer ». `configuration` est null tant qu'il y a moins de 3 joueurs.
 */
export interface EtatPreparation {
  joueurs: readonly string[]
  configuration: ConfigurationRoles | null
}

export type ActionPreparation =
  | { type: 'ajouter'; nom: string }
  | { type: 'retirer'; index: number }
  | { type: 'monter'; index: number }
  | { type: 'descendre'; index: number }
  | { type: 'reglerUndercover'; valeur: number }
  | { type: 'reglerMrWhite'; valeur: number }

export type RaisonLancementImpossible = 'joueursMinimum' | 'joueursMaximum' | ErreurRepartition

/** Changer le nombre de joueurs remet la proposition par défaut (F-001 Req-2). Liste ≤ 20. */
function avecJoueurs(joueurs: readonly string[]): EtatPreparation {
  const configuration = joueurs.length >= MIN_JOUEURS ? repartitionParDefaut(joueurs.length) : null
  return { joueurs, configuration }
}

/** Liste mémorisée → préparation ; un nom non conforme (stockage modifié à la main) est écarté. */
export function creerPreparation(nomsMemorises: readonly string[]): EtatPreparation {
  const joueurs: string[] = []
  for (const brut of nomsMemorises) {
    if (joueurs.length === MAX_JOUEURS) break
    const resultat = validerNom(brut, joueurs)
    if (resultat.ok) joueurs.push(resultat.nom)
  }
  return avecJoueurs(joueurs)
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
      return resultat.ok ? avecJoueurs([...joueurs, resultat.nom]) : etat
    }
    case 'retirer':
      if (!(action.index in joueurs)) return etat
      return avecJoueurs(joueurs.filter((_, i) => i !== action.index))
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
  }
}

/** Vrai si la préparation diffère de son état à l'ouverture (liste, ordre ou répartition). */
export function estModifiee(initiale: EtatPreparation, courante: EtatPreparation): boolean {
  const memeJoueurs =
    initiale.joueurs.length === courante.joueurs.length &&
    initiale.joueurs.every((nom, i) => nom === courante.joueurs[i])
  const a = initiale.configuration
  const b = courante.configuration
  const memeConfiguration =
    a === b || (a !== null && b !== null && a.undercover === b.undercover && a.mrWhite === b.mrWhite)
  return !(memeJoueurs && memeConfiguration)
}

export function raisonAjoutImpossible(etat: EtatPreparation): 'joueursMaximum' | null {
  return etat.joueurs.length >= MAX_JOUEURS ? 'joueursMaximum' : null
}

/** Lancement possible avec 3 à 20 joueurs et une répartition valide (F-001 Req-1, Req-2). */
export function raisonLancementImpossible(etat: EtatPreparation): RaisonLancementImpossible | null {
  if (etat.joueurs.length < MIN_JOUEURS) return 'joueursMinimum'
  if (etat.joueurs.length > MAX_JOUEURS || !etat.configuration) return 'joueursMaximum'
  return validerConfiguration(etat.joueurs.length, etat.configuration)
}
