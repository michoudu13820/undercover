import { afterEach, describe, expect, it, vi } from 'vitest'
import { amenerAuDessusDe } from './defilement'

/** Élément dont la boîte, dans la fenêtre, va de `top` à `bottom`. */
function boite(top: number, bottom: number): Element {
  const element = document.createElement('div')
  element.getBoundingClientRect = () => ({ top, bottom }) as DOMRect
  return element
}

function mouvementReduit(reduit: boolean) {
  vi.stubGlobal('matchMedia', (requete: string) => ({
    matches: reduit && requete === '(prefers-reduced-motion: reduce)',
  }))
}

describe('amenerAuDessusDe (audit 2026-12-10, constat 8)', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('cible cachée sous la barre : défile juste assez pour la montrer au-dessus, en douceur', () => {
    mouvementReduit(false)
    const defiler = vi.spyOn(window, 'scrollBy').mockImplementation(() => {})

    amenerAuDessusDe(boite(520, 600), boite(500, 640))

    expect(defiler).toHaveBeenCalledWith({ top: 108, behavior: 'smooth' })
  })

  it('mouvement réduit : défile sans animation', () => {
    mouvementReduit(true)
    const defiler = vi.spyOn(window, 'scrollBy').mockImplementation(() => {})

    amenerAuDessusDe(boite(520, 600), boite(500, 640))

    expect(defiler).toHaveBeenCalledWith({ top: 108, behavior: 'auto' })
  })

  // req: F-022.Req-5
  it('animations « Réduites » dans les réglages, système sans préférence : défile sans animation', () => {
    mouvementReduit(false)
    document.documentElement.dataset.animations = 'reduites'
    const defiler = vi.spyOn(window, 'scrollBy').mockImplementation(() => {})

    amenerAuDessusDe(boite(520, 600), boite(500, 640))

    expect(defiler).toHaveBeenCalledWith({ top: 108, behavior: 'auto' })
  })

  // CI Linux (WebKit) : un défilement doux n'avait pas fini quand le focus clavier était mesuré.
  it('défilement immédiat demandé (focus clavier, WCAG 2.4.11) : sans animation même sans préférence', () => {
    mouvementReduit(false)
    const defiler = vi.spyOn(window, 'scrollBy').mockImplementation(() => {})

    amenerAuDessusDe(boite(520, 600), boite(500, 640), { immediat: true })

    expect(defiler).toHaveBeenCalledWith({ top: 108, behavior: 'auto' })
  })

  it('cible déjà au-dessus de la barre (bord contre bord compris) : ne défile pas', () => {
    mouvementReduit(false)
    const defiler = vi.spyOn(window, 'scrollBy').mockImplementation(() => {})

    amenerAuDessusDe(boite(420, 500), boite(500, 640))
    amenerAuDessusDe(null, boite(500, 640))

    expect(defiler).not.toHaveBeenCalled()
  })
})
