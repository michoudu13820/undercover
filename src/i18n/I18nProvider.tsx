import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { catalogues, type CleI18n, type Langue } from './catalogues'
import { ContexteI18n } from './useI18n'

interface Props {
  langueInitiale: Langue
  surChangementLangue?: (langue: Langue) => void
  children: ReactNode
}

export function I18nProvider({ langueInitiale, surChangementLangue, children }: Props) {
  const [lang, setLangue] = useState<Langue>(langueInitiale)

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const setLang = useCallback(
    (langue: Langue) => {
      setLangue(langue)
      surChangementLangue?.(langue)
    },
    [surChangementLangue],
  )

  const valeur = useMemo(
    () => ({
      lang,
      setLang,
      t: (cle: CleI18n, valeurs?: Readonly<Record<string, string>>) =>
        catalogues[lang][cle].replace(
          /\{(\w+)\}/g,
          (modele, nom: string) => valeurs?.[nom] ?? modele,
        ),
    }),
    [lang, setLang],
  )

  return <ContexteI18n.Provider value={valeur}>{children}</ContexteI18n.Provider>
}
