import type { Historique, ResultatDePartie } from '../../historique'
import { calculerClassement, type LigneClassement } from './classement'
import { faitsMarquants, type FaitMarquant } from './faitsMarquants'

/** Pause au-delà de laquelle une partie ouvre une nouvelle soirée (F-020 Req-1, borne incluse). */
export const PAUSE_MAX_SOIREE_MS = 6 * 60 * 60 * 1000

/** Date ISO 8601 (`AAAA-MM-JJTHH:MM…`) : seule forme lue par le bilan, `Date.parse` ensuite. */
const DATE_ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/

function instantDe(date: string): number {
  return DATE_ISO.test(date) ? Date.parse(date) : Number.NaN
}

/**
 * Parties de la soirée en cours (F-020 Req-1), du plus ancien au plus récent : la série la plus
 * récente de parties séparées de 6 h au plus, si sa dernière date de 6 h au plus ; sinon aucune.
 * Tri par date (une partie importée rejoint la soirée de sa date), ordre d'enregistrement gardé à
 * date égale ; date illisible ignorée ; date future comptée comme jouée à l'instant courant.
 */
export function partiesDeLaSoireeEnCours(historique: Historique, maintenant: string): Historique {
  const instantCourant = Date.parse(maintenant)
  const datees: { resultat: ResultatDePartie; instant: number }[] = historique
    .map((resultat) => ({ resultat, instant: Math.min(instantDe(resultat.date), instantCourant) }))
    .filter(({ instant }) => !Number.isNaN(instant))
    .sort((a, b) => a.instant - b.instant)
  let debut = datees.length
  let suivant = instantCourant
  while (debut > 0 && suivant - datees[debut - 1].instant <= PAUSE_MAX_SOIREE_MS) {
    debut -= 1
    suivant = datees[debut].instant
  }
  return datees.slice(debut).map(({ resultat }) => resultat)
}

/** Bilan de la soirée en cours (F-020), calculé à l'affichage : rien n'est stocké. */
export interface BilanDeSoiree {
  /** Classement général (F-004) des seules parties du soir. */
  classement: LigneClassement[]
  faits: FaitMarquant[]
}

/** Bilan de la soirée en cours, ou `null` sans soirée en cours. */
export function bilanDeSoiree(historique: Historique, maintenant: string): BilanDeSoiree | null {
  const parties = partiesDeLaSoireeEnCours(historique, maintenant)
  if (parties.length === 0) return null
  const classement = calculerClassement(parties)
  return { classement, faits: faitsMarquants(parties, classement) }
}
