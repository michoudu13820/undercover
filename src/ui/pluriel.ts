import type { Langue } from '../i18n/catalogues'

/** Forme du pluriel d'un nombre dans la langue (FR : 0 et 1 au singulier ; EN : 1 seul). */
export function pluriel(langue: Langue, nombre: number): 'one' | 'other' {
  return new Intl.PluralRules(langue).select(nombre) === 'one' ? 'one' : 'other'
}
