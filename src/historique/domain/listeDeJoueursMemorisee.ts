/** Noms de la dernière partie lancée, dans l'ordre de parole (F-001 Req-1). */
export type ListeDeJoueursMemorisee = readonly string[]

/**
 * Garde structurelle du stockage : une liste de textes. Les règles de nom (bornes, unicité)
 * restent au contexte `partie`, qui écarte à la préparation un nom non conforme.
 */
export function estListeDeJoueursMemorisee(valeur: unknown): valeur is ListeDeJoueursMemorisee {
  return Array.isArray(valeur) && valeur.every((nom) => typeof nom === 'string')
}
