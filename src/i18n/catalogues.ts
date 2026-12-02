import enJson from './en.json'
import fr from './fr.json'

export type Langue = 'fr' | 'en'
export const LANGUES: readonly Langue[] = ['fr', 'en']

/** Clés du catalogue de référence (FR) ; le catalogue EN doit les avoir toutes (vérifié à la compilation). */
export type CleI18n = keyof typeof fr

const en: Record<CleI18n, string> = enJson

export const catalogues: Record<Langue, Record<CleI18n, string>> = { fr, en }
