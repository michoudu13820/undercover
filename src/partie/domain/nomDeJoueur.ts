/** F-001 Req-1 : un nom normalisé fait 1 à 20 caractères. */
export const NB_MAX_CARACTERES_NOM = 20

export type ErreurNom = 'vide' | 'tropLong' | 'dejaPris'

export type ResultatValidationNom = { ok: true; nom: string } | { ok: false; erreur: ErreurNom }

/** Espaces de début/fin retirés, espaces internes multiples réduits à un ; casse et accents gardés. */
export function normaliserNom(brut: string): string {
  return brut.trim().replace(/\s+/g, ' ')
}

/** Clé d'unicité : nom normalisé, sans casse ni accents (NFD + retrait des diacritiques). */
export function cleDeComparaison(nom: string): string {
  return normaliserNom(nom).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}

/** Longueur en caractères perçus : un accent saisi décomposé (e + ◌́) compte pour un. */
export function longueurPercue(texte: string): number {
  return Array.from(texte.normalize('NFC')).length
}

export function validerNom(brut: string, existants: readonly string[]): ResultatValidationNom {
  const nom = normaliserNom(brut)
  if (nom === '') return { ok: false, erreur: 'vide' }
  if (longueurPercue(nom) > NB_MAX_CARACTERES_NOM) return { ok: false, erreur: 'tropLong' }
  const cle = cleDeComparaison(nom)
  if (existants.some((existant) => cleDeComparaison(existant) === cle)) {
    return { ok: false, erreur: 'dejaPris' }
  }
  return { ok: true, nom }
}
