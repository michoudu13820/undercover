import { estHistorique, MAX_PARTIES_HISTORIQUE, type Historique } from '../../historique'
import { estListePairesPerso, MAX_PAIRES_PERSO, type PaireDeMots } from '../../mots'

export const FORMAT_SAUVEGARDE = 'undercover-sauvegarde'
export const VERSION_SAUVEGARDE = 1

/** Données exportées (NF-005) : ni partie en cours, ni préférences. */
export interface Donnees {
  historique: Historique
  pairesPerso: readonly PaireDeMots[]
}

export interface Sauvegarde extends Donnees {
  format: typeof FORMAT_SAUVEGARDE
  version: typeof VERSION_SAUVEGARDE
  /** ISO 8601 UTC. */
  date: string
}

export function creerSauvegarde(donnees: Donnees, date: string): Sauvegarde {
  return { format: FORMAT_SAUVEGARDE, version: VERSION_SAUVEGARDE, date, ...donnees }
}

/**
 * Lecture d'un fichier importé, donnée non fiable (NF-005 Req-2) : JSON sans évaluation, format,
 * version et contenu validés par les gardes de l'historique et des paires perso.
 */
export function lireSauvegarde(
  texte: string,
): { ok: true; sauvegarde: Sauvegarde } | { ok: false } {
  let valeur: unknown
  try {
    valeur = JSON.parse(texte)
  } catch {
    return { ok: false }
  }
  if (typeof valeur !== 'object' || valeur === null || Array.isArray(valeur)) return { ok: false }
  const { format, version, date, historique, pairesPerso } = valeur as Record<string, unknown>
  if (
    format !== FORMAT_SAUVEGARDE ||
    version !== VERSION_SAUVEGARDE ||
    typeof date !== 'string' ||
    !estHistorique(historique) ||
    !estListePairesPerso(pairesPerso)
  ) {
    return { ok: false }
  }
  return { ok: true, sauvegarde: creerSauvegarde({ historique, pairesPerso }, date) }
}

export interface Fusion extends Donnees {
  /** Éléments importés réellement gardés (nouveaux et dans les bornes). */
  ajouts: { parties: number; paires: number }
}

/**
 * Fusion sans doublon d'identifiant (NF-005 Req-2) : parties triées par date, 200 au plus (les
 * plus anciennes sortent) ; paires importées après les présentes, 500 au plus.
 */
export function fusionnerSauvegarde(presentes: Donnees, importees: Donnees): Fusion {
  const idsParties = new Set(presentes.historique.map((r) => r.id))
  const nouvellesParties = importees.historique.filter(
    (r) => !idsParties.has(r.id) && idsParties.add(r.id),
  )
  const historique = [...presentes.historique, ...nouvellesParties]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-MAX_PARTIES_HISTORIQUE)
  const gardees = new Set(historique.map((r) => r.id))

  const idsPaires = new Set(presentes.pairesPerso.map((p) => p.id))
  const nouvellesPaires = importees.pairesPerso.filter(
    (p) => !idsPaires.has(p.id) && idsPaires.add(p.id),
  )
  const pairesPerso = [...presentes.pairesPerso, ...nouvellesPaires].slice(0, MAX_PAIRES_PERSO)

  return {
    historique,
    pairesPerso,
    ajouts: {
      parties: nouvellesParties.filter((r) => gardees.has(r.id)).length,
      paires: pairesPerso.length - presentes.pairesPerso.length,
    },
  }
}
