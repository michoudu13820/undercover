import { createContext, useContext } from 'react'
import type { CleI18n, Langue } from './catalogues'

export interface ValeurI18n {
  lang: Langue
  setLang: (langue: Langue) => void
  t: (cle: CleI18n) => string
}

export const ContexteI18n = createContext<ValeurI18n | null>(null)

export function useI18n(): ValeurI18n {
  const valeur = useContext(ContexteI18n)
  if (!valeur) throw new Error('useI18n doit être utilisé sous un I18nProvider')
  return valeur
}
