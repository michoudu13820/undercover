import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'

const FOCALISABLES =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Fenêtre modale (A11Y-001, WCAG 2.4.3) : tant qu'elle est montée, Tab et Maj+Tab tournent entre
 * ses éléments focalisables, et y ramènent le focus s'il en est sorti ; Échap appelle `surEchap`
 * (s'il est donné), où que soit le focus. Écouté sur le document : rien derrière le voile n'est
 * atteint au clavier.
 */
export function usePiegeDuFocus(modale: RefObject<HTMLElement | null>, surEchap?: () => void) {
  const echapCourant = useRef(surEchap)
  useLayoutEffect(() => {
    echapCourant.current = surEchap
  })

  useEffect(() => {
    const surTouche = (evenement: KeyboardEvent) => {
      const racine = modale.current
      if (!racine) return
      if (evenement.key === 'Escape' && echapCourant.current) {
        evenement.preventDefault()
        echapCourant.current()
        return
      }
      if (evenement.key !== 'Tab') return
      const elements = [...racine.querySelectorAll<HTMLElement>(FOCALISABLES)]
      if (elements.length === 0) return
      const premier = elements[0]
      const dernier = elements[elements.length - 1]
      const actif = document.activeElement
      const dedans = actif instanceof Node && racine.contains(actif)
      const cible = !dedans
        ? evenement.shiftKey
          ? dernier
          : premier
        : evenement.shiftKey && actif === premier
          ? dernier
          : !evenement.shiftKey && actif === dernier
            ? premier
            : null
      if (cible) {
        evenement.preventDefault()
        cible.focus()
      }
    }
    document.addEventListener('keydown', surTouche)
    return () => document.removeEventListener('keydown', surTouche)
  }, [modale])
}
