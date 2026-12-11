import { useEffect, type RefObject } from 'react'
import { amenerAuDessusDe } from './defilement'

/**
 * A11Y-003 (WCAG 2.4.11) : un élément qui reçoit un focus visible (clavier) hors de la barre
 * d'actions fixe de l'écran visible est amené au-dessus d'elle ; un appui du doigt ne fait pas
 * défiler. Mesuré à l'image suivante, après le défilement propre au navigateur.
 */
export function useFocusAuDessusDeLaBarre(racine: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const element = racine.current
    if (!element) return
    let image = 0
    const surFocus = (evenement: FocusEvent) => {
      const cible = evenement.target
      if (!(cible instanceof Element)) return
      cancelAnimationFrame(image)
      image = requestAnimationFrame(() => {
        const barre = [...element.querySelectorAll('.ecran__actions--fixes')].find(
          (candidate) => !candidate.closest('[hidden]'),
        )
        if (!barre || barre.contains(cible) || !cible.isConnected || !focusVisible(cible)) return
        amenerAuDessusDe(cible, barre)
      })
    }
    element.addEventListener('focusin', surFocus)
    return () => {
      cancelAnimationFrame(image)
      element.removeEventListener('focusin', surFocus)
    }
  }, [racine])
}

/** `:focus-visible` (focus au clavier) ; sans prise en charge du sélecteur, toujours vrai. */
function focusVisible(element: Element): boolean {
  try {
    return element.matches(':focus-visible')
  } catch {
    return true
  }
}
