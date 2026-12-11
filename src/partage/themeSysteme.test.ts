import { describe, expect, it, vi } from 'vitest'
import { creerThemeSystemeNavigateur, themeSystemeInerte } from './themeSysteme'

/** Fausse `matchMedia` : `(prefers-color-scheme: dark)` à `sombre`, changement simulable. */
function fausseFenetre(sombre: boolean) {
  const requete = Object.assign(new EventTarget(), { matches: sombre })
  const matchMedia = vi.fn((_media: string) => requete)
  const changer = (valeur: boolean) => {
    requete.matches = valeur
    requete.dispatchEvent(new Event('change'))
  }
  return { fenetre: { matchMedia }, matchMedia, changer }
}

// req: F-022.Req-3
describe('thème du système (port ThemeSysteme)', () => {
  it.each([true, false])('lit prefers-color-scheme: dark (%s)', (sombre) => {
    const { fenetre, matchMedia } = fausseFenetre(sombre)

    expect(creerThemeSystemeNavigateur(fenetre).sombre()).toBe(sombre)
    expect(matchMedia).toHaveBeenCalledWith('(prefers-color-scheme: dark)')
  })

  it('prévient à chaque changement du système, jusqu’à ce qu’on cesse d’écouter', () => {
    const { fenetre, changer } = fausseFenetre(false)
    const themeSysteme = creerThemeSystemeNavigateur(fenetre)
    const rappel = vi.fn()

    const cesser = themeSysteme.ecouter(rappel)
    changer(true)

    expect(rappel).toHaveBeenCalledTimes(1)
    expect(themeSysteme.sombre()).toBe(true)
    cesser()
    changer(false)
    expect(rappel).toHaveBeenCalledTimes(1)
  })

  it('sans matchMedia (navigateur qui ne dit rien) : thème clair, aucune écoute', () => {
    const themeSysteme = creerThemeSystemeNavigateur({})

    expect(themeSysteme.sombre()).toBe(false)
    expect(() => themeSysteme.ecouter(vi.fn())()).not.toThrow()
  })

  it('inerte en test : système clair', () => {
    expect(themeSystemeInerte.sombre()).toBe(false)
    expect(() => themeSystemeInerte.ecouter(vi.fn())()).not.toThrow()
  })
})
