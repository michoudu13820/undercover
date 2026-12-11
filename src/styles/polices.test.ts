/// <reference types="node" />
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
// Feuilles lues telles quelles : `test.css.include` de vite.config.ts les laisse passer en `?raw`.
import feuille from './app.css?raw'
import jetons from './tokens.css?raw'

const ici = dirname(fileURLToPath(import.meta.url))
const racine = join(ici, '..', '..')
const dossierPolices = join(ici, '..', 'assets', 'fonts')

interface Regle {
  selecteurs: string[]
  declarations: Map<string, string>
}

/** Règles « sélecteurs { déclarations } » de la feuille (celles des @media comprises). */
function regles(css: string): Regle[] {
  const sansCommentaires = css.replace(/\/\*[\s\S]*?\*\//g, '')
  return [...sansCommentaires.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selecteur, corps]) => ({
    selecteurs: selecteur.split(',').map((s) => s.trim()),
    declarations: new Map(
      corps
        .split(';')
        .map((d) => d.trim())
        .filter((d) => d.includes(':'))
        .map((d) => {
          const deuxPoints = d.indexOf(':')
          return [d.slice(0, deuxPoints).trim(), d.slice(deuxPoints + 1).trim()] as const
        }),
    ),
  }))
}

/** Déclarations cumulées des règles qui visent exactement ce sélecteur (la dernière gagne). */
function style(selecteur: string): Map<string, string> {
  const cumul = new Map<string, string>()
  for (const regle of regles(feuille)) {
    if (regle.selecteurs.includes(selecteur)) regle.declarations.forEach((v, p) => cumul.set(p, v))
  }
  return cumul
}

const TITRES = [
  '.ecran__titre',
  '.carte__mot',
  '.elimination__role',
  '.carte-fin__role',
  '.designation__role',
]
const TAMPONS = [
  '.carte-fin__badge',
  '.carte-fin__detail',
  '.designation__origine',
  '.carte__role-special',
  '.cible__role',
  '.carte-fin__speciaux',
]
const TAMPONS_INCLINES = ['.carte-fin__badge', '.carte-fin__detail']

const facesDePolice = regles(jetons).filter((r) => r.selecteurs.includes('@font-face'))
const face = (famille: string) =>
  facesDePolice.find((f) => f.declarations.get('font-family') === `'${famille}'`)

// source: F-026 Req-3, Req-4, Req-7 (déclaration des polices auto-hébergées)
describe('F-026 - @font-face des polices « enquête »', () => {
  it.each([
    ['Black Ops One', '400', 'black-ops-one'],
    ['Stardos Stencil', '700', 'stardos-stencil'],
  ])(
    '%s : poids %s, fichier local, font-display swap, unicode-range latin',
    (famille, poids, dossier) => {
      const declarations = face(famille)?.declarations

      expect(declarations?.get('font-weight')).toBe(poids)
      expect(declarations?.get('font-style')).toBe('normal')
      expect(declarations?.get('font-display')).toBe('swap')
      expect(declarations?.get('src')).toMatch(
        new RegExp(
          `^url\\('\\.\\./assets/fonts/${dossier}/[a-z0-9-]+\\.woff2'\\) format\\('woff2'\\)$`,
        ),
      )
      expect(declarations?.get('unicode-range')).toMatch(/^U\+0000-00FF, U\+0131, U\+0152-0153/)
    },
  )

  // source: F-026 Req-1 et Req-5, cas limites (accents français, caractère hors police)
  it.each(['Black Ops One', 'Stardos Stencil'])(
    '%s couvre les accents et la ponctuation FR/EN, pas « Ł » (laissé au repli)',
    (famille) => {
      const plages = (face(famille)?.declarations.get('unicode-range') ?? '')
        .split(',')
        .map((p) => p.trim().replace('U+', '').split('-'))
        .map(([debut, fin = debut]) => [parseInt(debut, 16), parseInt(fin, 16)] as const)
      const couvert = (caractere: string) => {
        const point = caractere.codePointAt(0) ?? -1
        return plages.some(([debut, fin]) => point >= debut && point <= fin)
      }

      for (const caractere of 'ÉÈÊËÀÂÎÏÔÙÛÜÇŒÆéèêëàâîïôùûüçœæ’«»…–—\'') {
        expect(couvert(caractere), caractere).toBe(true)
      }
      expect(couvert('Ł')).toBe(false)
    },
  )

  it('n’appelle aucune URL distante : deux @font-face, aucune adresse http', () => {
    expect(facesDePolice).toHaveLength(2)
    expect(jetons).not.toMatch(/https?:/)
    expect(feuille).not.toMatch(/url\(\s*['"]?https?:/)
  })

  it('termine les piles --font-titre et --font-tampon par la police système', () => {
    const racineJetons = regles(jetons).find((r) => r.selecteurs.includes(':root'))?.declarations

    expect(racineJetons?.get('--font-titre')).toBe("'Black Ops One', var(--font-sans)")
    expect(racineJetons?.get('--font-tampon')).toBe("'Stardos Stencil', var(--font-sans)")
  })
})

// source: F-026 Req-1 (Black Ops One : titres, mot secret, rôle révélé ; aucun faux gras)
describe('F-026 - Black Ops One', () => {
  it.each(TITRES)('%s est en --font-titre, sans gras synthétisé', (selecteur) => {
    expect(style(selecteur).get('font-family')).toBe('var(--font-titre)')
    expect(style(selecteur).get('font-synthesis')).toBe('none')
  })

  it('n’est appliquée qu’aux titres, au mot et au rôle révélé', () => {
    const cibles = regles(feuille)
      .filter((r) => r.declarations.get('font-family') === 'var(--font-titre)')
      .flatMap((r) => r.selecteurs)

    expect(cibles.sort()).toEqual([...TITRES].sort())
  })

  it('garde le mot secret et le rôle de l’élimination en gras pour le repli système', () => {
    expect(style('.carte__mot').get('font-weight')).toBe('700')
    expect(style('.elimination__role').get('font-weight')).toBe('700')
  })
})

// source: F-026 Req-5 (mot de 25 lettres : taille réduite, coupé dans le mot)
describe('F-026 - mot long', () => {
  it('réduit la taille du mot long et le coupe dans le mot', () => {
    const long = style('.carte__mot--long')

    expect(long.get('font-size')).toBe('var(--font-size-lg)')
    expect(long.get('overflow-wrap')).toBe('anywhere')
  })
})

// source: F-026 Req-2, Req-5, Req-6 (tampons en Stardos Stencil, statiques)
describe('F-026 - tampons en Stardos Stencil', () => {
  it.each(TAMPONS)('%s : police tampon, capitales, bordure de la couleur du texte', (selecteur) => {
    const declarations = style(selecteur)

    expect(declarations.get('font-family')).toBe('var(--font-tampon)')
    expect(declarations.get('font-weight')).toBe('700')
    expect(declarations.get('text-transform')).toBe('uppercase')
    expect(declarations.get('border')).toBe('2px solid currentColor')
    expect(declarations.get('border-radius')).toBe('var(--radius-sm)')
  })

  it('n’est appliquée qu’aux tampons retenus', () => {
    const cibles = regles(feuille)
      .filter((r) => r.declarations.get('font-family') === 'var(--font-tampon)')
      .flatMap((r) => r.selecteurs)

    expect(cibles.sort()).toEqual([...TAMPONS].sort())
  })

  it.each(TAMPONS)('%s n’est jamais plus petit que --font-size-sm', (selecteur) => {
    expect(style(selecteur).get('font-size')).not.toBe('var(--font-size-xs)')
  })

  it('fait passer les rôles spéciaux des cartes de fin de xs à sm', () => {
    expect(style('.carte-fin__speciaux').get('font-size')).toBe('var(--font-size-sm)')
  })

  it('n’incline que « Gagnant » et « Éliminé… », de 3° au plus', () => {
    const inclines = regles(feuille)
      .filter(
        (r) =>
          r.declarations.has('rotate') || /rotate\(/.test(r.declarations.get('transform') ?? ''),
      )
      .flatMap((r) => r.selecteurs)
      .filter((s) => TAMPONS.includes(s))

    expect(inclines.sort()).toEqual([...TAMPONS_INCLINES].sort())
    for (const selecteur of TAMPONS_INCLINES) {
      expect(style(selecteur).get('rotate')).toBe('-2deg')
    }
  })

  it.each(TAMPONS)('%s est statique : aucune animation ni transition', (selecteur) => {
    const declarations = style(selecteur)

    expect([...declarations.keys()].filter((p) => /^(animation|transition)/.test(p))).toEqual([])
  })

  it('coupe un tampon long entre les mots, la bordure suivant le bloc', () => {
    for (const selecteur of TAMPONS) {
      expect(style(selecteur).get('overflow-wrap')).toBe('break-word')
      expect(style(selecteur).get('max-width')).toBe('100%')
    }
  })
})

// source: F-026 Req-3, Req-7 (fichiers, licences, pré-cache, CSP)
describe('F-026 - fichiers de police', () => {
  const DOSSIERS = ['black-ops-one', 'stardos-stencil']
  const police = (dossier: string) => {
    const chemin = join(dossierPolices, dossier)
    const fichiers = readdirSync(chemin)
    return { chemin, fichiers, woff2: fichiers.filter((f) => f.endsWith('.woff2')) }
  }

  it.each(DOSSIERS)(
    '%s : un seul WOFF2 (en-tête wOF2) de moins de 50 Ko, licence OFL 1.1 à côté',
    (dossier) => {
      const { chemin, fichiers, woff2 } = police(dossier)
      expect(woff2).toHaveLength(1)
      const fichier = join(chemin, woff2[0])
      expect(readFileSync(fichier).subarray(0, 4).toString('latin1')).toBe('wOF2')
      expect(statSync(fichier).size).toBeLessThan(50 * 1024)
      expect(fichiers).toContain('OFL.txt')
      const licence = readFileSync(join(chemin, 'OFL.txt'), 'utf8')
      expect(licence).toMatch(/SIL OPEN FONT LICENSE Version 1\.1/)
      expect(licence).toMatch(/Copyright/)
    },
  )

  it('pèse moins de 100 Ko au total', () => {
    const total = DOSSIERS.map(police)
      .flatMap((p) => p.woff2.map((f) => statSync(join(p.chemin, f)).size))
      .reduce((a, b) => a + b, 0)

    expect(total).toBeLessThan(100 * 1024)
  })

  it('pré-cache les .woff2 par le service worker', () => {
    const config = readFileSync(join(racine, 'vite.config.ts'), 'utf8')
    const motifs = /globPatterns:\s*\[([^\]]*)\]/.exec(config)?.[1] ?? ''

    expect(motifs).toMatch(/\{[^}]*\bwoff2\b[^}]*\}/)
  })

  it('garde la CSP font-src limitée à l’origine de l’app', () => {
    const netlify = readFileSync(join(racine, 'netlify.toml'), 'utf8')

    expect(netlify).toMatch(/font-src 'self';/)
  })
})
