import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import { useI18n } from '../i18n/useI18n'

interface Props {
  /** Racine de l'application (topbar et écrans). */
  racine: RefObject<HTMLElement | null>
  /** Sur l'accueil, le titre du document est la marque seule. */
  accueil: boolean
}

/** Titre de l'écran visible (le bilan ouvert masque l'écran d'en dessous par `hidden`). */
function titreVisible(racine: HTMLElement): HTMLElement | undefined {
  return [...racine.querySelectorAll<HTMLElement>('main h1')].find((h1) => !h1.closest('[hidden]'))
}

/**
 * A11Y-002 (WCAG 2.4.3, 2.4.2) : le focus n'est jamais perdu sur `<body>`. Quand l'élément
 * focalisé disparaît (changement d'écran ou de vue, bouton retiré) et que rien d'autre n'a pris le
 * focus, il va au `<h1>` de l'écran visible ; le titre du document suit ce `<h1>`.
 */
export function FocusEtTitre({ racine, accueil }: Props) {
  const { t } = useI18n()
  const courant = useRef({ t, accueil })
  useLayoutEffect(() => {
    courant.current = { t, accueil }
  })

  useEffect(() => {
    const element = racine.current
    if (!element) return
    let dernierFocus: Element | null = null
    const surFocus = (evenement: FocusEvent) => {
      if (evenement.target instanceof Element) dernierFocus = evenement.target
    }
    const verifier = () => {
      const h1 = titreVisible(element)
      const { t: traduire, accueil: surAccueil } = courant.current
      const ecran = h1?.textContent?.trim()
      document.title =
        surAccueil || !ecran ? traduire('app.marque') : traduire('app.titreDocument', { ecran })
      const perdu = document.activeElement === null || document.activeElement === document.body
      if (h1 && perdu && dernierFocus !== null && !dernierFocus.isConnected) {
        h1.tabIndex = -1
        h1.focus()
      }
    }
    verifier()
    document.addEventListener('focusin', surFocus)
    const observateur = new MutationObserver(verifier)
    observateur.observe(element, { childList: true, subtree: true, characterData: true })
    return () => {
      document.removeEventListener('focusin', surFocus)
      observateur.disconnect()
    }
  }, [racine])

  return null
}
