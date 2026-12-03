import { cleDeComparaison, longueurPercue, normaliserNom } from './nomDeJoueur'

/** F-001 Req-7 : la devinette fait 1 à 30 caractères après normalisation des espaces. */
export const NB_MAX_CARACTERES_DEVINETTE = 30

export type ErreurDevinette = 'vide' | 'tropLong'

export type ResultatDevinette =
  { ok: true; reponse: string } | { ok: false; erreur: ErreurDevinette }

/** Espaces de début/fin retirés et internes réduits à un, puis bornes 1 à 30 (Req-7). */
export function validerDevinette(brute: string): ResultatDevinette {
  const reponse = normaliserNom(brute)
  if (reponse === '') return { ok: false, erreur: 'vide' }
  if (longueurPercue(reponse) > NB_MAX_CARACTERES_DEVINETTE)
    return { ok: false, erreur: 'tropLong' }
  return { ok: true, reponse }
}

/** Juste si égale au mot des Civils, sans casse, accents ni espaces superflus (Req-7). */
export function estJuste(reponse: string, motCivils: string): boolean {
  return cleDeComparaison(reponse) === cleDeComparaison(motCivils)
}
