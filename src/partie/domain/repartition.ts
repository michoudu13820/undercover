/** F-001 Req-1 : une partie compte 3 à 20 joueurs. */
export const MIN_JOUEURS = 3
export const MAX_JOUEURS = 20

/** Nombre d'Undercover et de Mr. White ; les Civils sont déduits (docs/CONTEXT.md « Répartition »). */
export interface ConfigurationRoles {
  undercover: number
  mrWhite: number
}

export type ErreurRepartition = 'auMoinsUnInfiltre' | 'tropDInfiltres'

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

/** Au moins 1 infiltré et strictement plus de Civils que d'infiltrés ; null si valide. */
export function validerConfiguration(
  nombreDeJoueurs: number,
  configuration: ConfigurationRoles,
): ErreurRepartition | null {
  const infiltres = configuration.undercover + configuration.mrWhite
  if (infiltres < 1) return 'auMoinsUnInfiltre'
  if (nombreDeCivils(nombreDeJoueurs, configuration) <= infiltres) return 'tropDInfiltres'
  return null
}
