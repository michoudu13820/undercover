import { afterEach, describe, expect, it } from 'vitest'
import { appliquerPreferences } from './appliquerPreferences'
import type { Preferences } from './preferences'

const DEFAUT: Preferences = {
  langue: 'fr',
  theme: 'systeme',
  tailleTexte: 'normale',
  animations: 'systeme',
  vibrations: false,
}

const racine = () => document.documentElement
const couleurBarre = () =>
  document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.content

afterEach(() => {
  document.querySelector('meta[name="theme-color"]')?.remove()
})

// F-022 Req-1 : appliqué dès le démarrage (main.tsx, avant createRoot) et à chaque changement.
describe('application des préférences sur <html>', () => {
  // req: F-022.Req-1
  // req: F-022.Req-3
  it.each([
    ['clair', false, 'light', '#0071e3'],
    ['sombre', false, 'dark', '#1c1c1e'],
    ['systeme', false, 'light', '#0071e3'],
    ['systeme', true, 'dark', '#1c1c1e'],
  ] as const)(
    'thème %s, système sombre %s : data-theme=%s et barre du navigateur %s',
    (theme, systemeSombre, dataTheme, couleur) => {
      appliquerPreferences(document, { ...DEFAUT, theme }, systemeSombre)

      expect(racine().dataset.theme).toBe(dataTheme)
      expect(couleurBarre()).toBe(couleur)
    },
  )

  it('met à jour la balise theme-color existante (celle d’index.html) sans en ajouter', () => {
    const meta = document.createElement('meta')
    meta.name = 'theme-color'
    meta.content = '#0071e3'
    document.head.append(meta)

    appliquerPreferences(document, { ...DEFAUT, theme: 'sombre' }, false)

    expect(document.querySelectorAll('meta[name="theme-color"]')).toHaveLength(1)
    expect(meta.content).toBe('#1c1c1e')
  })

  // req: F-022.Req-4
  it.each(['normale', 'grande', 'tresGrande'] as const)(
    'taille du texte %s : data-taille-texte',
    (tailleTexte) => {
      appliquerPreferences(document, { ...DEFAUT, tailleTexte }, false)

      expect(racine().dataset.tailleTexte).toBe(tailleTexte)
    },
  )

  // req: F-022.Req-5
  it.each(['systeme', 'reduites'] as const)('animations %s : data-animations', (animations) => {
    appliquerPreferences(document, { ...DEFAUT, animations }, false)

    expect(racine().dataset.animations).toBe(animations)
  })
})
