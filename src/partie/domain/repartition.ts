/** F-001 Req-1 : une partie compte 3 à 20 joueurs. */
export const MIN_JOUEURS = 3
export const MAX_JOUEURS = 20

/** Nombre d'Undercover et de Mr. White ; les Civils sont déduits (docs/CONTEXT.md « Répartition »). */
export interface ConfigurationRoles {
  undercover: number
  mrWhite: number
}

export type ErreurRepartition = 'auMoinsUnInfiltre' | 'auMoinsDeuxCivils'

/** Proposition par défaut (F-001 Req-2), par borne haute du nombre de joueurs. */
const TABLE: readonly { jusqua: number; configuration: ConfigurationRoles }[] = [
  { jusqua: 4, configuration: { undercover: 1, mrWhite: 0 } },
  { jusqua: 6, configuration: { undercover: 1, mrWhite: 1 } },
  { jusqua: 10, configuration: { undercover: 2, mrWhite: 1 } },
  { jusqua: 15, configuration: { undercover: 3, mrWhite: 1 } },
  { jusqua: MAX_JOUEURS, configuration: { undercover: 4, mrWhite: 2 } },
]

export function repartitionParDefaut(nombreDeJoueurs: number): ConfigurationRoles {
  const ligne =
    nombreDeJoueurs >= MIN_JOUEURS && TABLE.find(({ jusqua }) => nombreDeJoueurs <= jusqua)
  if (!ligne) {
    throw new RangeError(`aucune répartition pour ${nombreDeJoueurs} joueurs (3 à 20)`)
  }
  return { ...ligne.configuration }
}

export function nombreDeCivils(nombreDeJoueurs: number, configuration: ConfigurationRoles): number {
  return nombreDeJoueurs - configuration.undercover - configuration.mrWhite
}

/**
 * Au moins 2 Civils : avec un seul, les Infiltrés auraient gagné avant le premier tour (RG-7), et
 * le Vengeur a besoin d'une carte non Mr. White libre (F-007 Req-2).
 */
export const MIN_CIVILS = 2

const infiltresDe = (configuration: ConfigurationRoles) =>
  configuration.undercover + configuration.mrWhite

/** Au moins 1 infiltré et au moins 2 Civils (RG-1, F-008) ; null si valide. */
export function validerConfiguration(
  nombreDeJoueurs: number,
  configuration: ConfigurationRoles,
): ErreurRepartition | null {
  if (infiltresDe(configuration) < 1) return 'auMoinsUnInfiltre'
  if (nombreDeCivils(nombreDeJoueurs, configuration) < MIN_CIVILS) return 'auMoinsDeuxCivils'
  return null
}

/** Conseil non bloquant (F-008) : les Civils ne sont pas strictement plus nombreux. */
export function repartitionDesequilibree(
  nombreDeJoueurs: number,
  configuration: ConfigurationRoles,
): boolean {
  return nombreDeCivils(nombreDeJoueurs, configuration) <= infiltresDe(configuration)
}

/** « + » d'un infiltré possible tant qu'il laisse au moins 2 Civils (F-008). */
export function peutAjouterInfiltre(
  nombreDeJoueurs: number,
  configuration: ConfigurationRoles,
): boolean {
  return nombreDeCivils(nombreDeJoueurs, configuration) > MIN_CIVILS
}
