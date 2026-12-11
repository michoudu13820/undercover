import { describe, expect, it, vi } from 'vitest'
import { creerStockageVersionne } from '../partage/stockage/stockageVersionne'
import {
  ecrirePreferences,
  lirePreferences,
  themeAffiche,
  themeBascule,
  type Preferences,
} from './preferences'

const HORODATAGE = '2026-12-02T10:15:30.000Z'
const PAR_DEFAUT: Preferences = {
  langue: 'fr',
  theme: 'clair',
  tailleTexte: 'normale',
  animations: 'systeme',
  vibrations: false,
}

const creer = () => {
  const journal = { erreur: vi.fn() }
  const stockage = creerStockageVersionne({
    stockage: localStorage,
    horloge: { maintenant: () => HORODATAGE },
    journal,
  })
  return { stockage, journal }
}

// source: NF-001 critère « langue et thème enregistrés sous la clé versionnée undercover:preferences »
// (décision utilisateur du 2026-12-02)
describe('préférences', () => {
  it('enregistre langue et thème sous undercover:preferences et les relit', () => {
    const { stockage } = creer()

    const preferences: Preferences = { ...PAR_DEFAUT, langue: 'en', theme: 'sombre' }

    ecrirePreferences(stockage, preferences)

    expect(JSON.parse(localStorage.getItem('undercover:preferences') ?? '')).toEqual({
      schemaVersion: 1,
      donnee: preferences,
    })
    expect(lirePreferences(stockage, PAR_DEFAUT)).toEqual(preferences)
  })

  it('rend les préférences par défaut quand rien n’est enregistré', () => {
    expect(lirePreferences(creer().stockage, PAR_DEFAUT)).toEqual(PAR_DEFAUT)
  })

  it.each([
    ['JSON illisible', '{oups'],
    [
      'langue inconnue',
      JSON.stringify({ schemaVersion: 1, donnee: { langue: 'de', theme: 'clair' } }),
    ],
    [
      'thème inconnu',
      JSON.stringify({ schemaVersion: 1, donnee: { langue: 'fr', theme: 'bleu' } }),
    ],
    ['donnée nulle', JSON.stringify({ schemaVersion: 1, donnee: null })],
  ])('met de côté une valeur corrompue (%s) et rend les préférences par défaut', (_cas, brut) => {
    localStorage.setItem('undercover:preferences', brut)
    const { stockage, journal } = creer()

    expect(lirePreferences(stockage, PAR_DEFAUT)).toEqual(PAR_DEFAUT)
    expect(localStorage.getItem(`undercover:corrompu:preferences:${HORODATAGE}`)).toBe(brut)
    expect(journal.erreur).toHaveBeenCalledTimes(1)
  })
})

const enregistrer = (donnee: unknown) =>
  localStorage.setItem('undercover:preferences', JSON.stringify({ schemaVersion: 1, donnee }))

// F-022 : garde étendue, champs nouveaux facultatifs, valeur inconnue = défaut, sans schemaVersion.
describe('préférences de F-022', () => {
  // req: F-022.Req-1
  // req: F-022.Req-3
  it('garde telles quelles des préférences d’avant F-022 et complète les champs absents par leurs défauts', () => {
    enregistrer({ langue: 'en', theme: 'sombre' })

    expect(lirePreferences(creer().stockage, { ...PAR_DEFAUT, theme: 'systeme' })).toEqual({
      langue: 'en',
      theme: 'sombre',
      tailleTexte: 'normale',
      animations: 'systeme',
      vibrations: false,
    })
  })

  // req: F-022.Req-3
  // req: F-022.Req-4
  // req: F-022.Req-5
  // req: F-022.Req-6
  it('relit le thème « système », la taille, les animations et les vibrations choisis', () => {
    const choisies: Preferences = {
      langue: 'fr',
      theme: 'systeme',
      tailleTexte: 'tresGrande',
      animations: 'reduites',
      vibrations: true,
    }
    enregistrer(choisies)

    expect(lirePreferences(creer().stockage, PAR_DEFAUT)).toEqual(choisies)
  })

  // req: F-022.Req-1
  it.each([
    ['taille « enorme »', { tailleTexte: 'enorme' }, { tailleTexte: 'normale' }],
    ['animations « forcees »', { animations: 'forcees' }, { animations: 'systeme' }],
    ['vibrations « oui »', { vibrations: 'oui' }, { vibrations: false }],
  ])(
    'remplace une valeur inconnue (%s) par son défaut, sans mettre de côté le reste',
    (_cas, champ, attendu) => {
      enregistrer({ langue: 'en', theme: 'sombre', ...champ })
      const { stockage, journal } = creer()

      expect(lirePreferences(stockage, PAR_DEFAUT)).toEqual({
        ...PAR_DEFAUT,
        langue: 'en',
        theme: 'sombre',
        ...attendu,
      })
      expect(journal.erreur).not.toHaveBeenCalled()
    },
  )
})

// req: F-022.Req-3
describe('thème affiché', () => {
  it.each([
    ['clair', false, 'clair'],
    ['clair', true, 'clair'],
    ['sombre', false, 'sombre'],
    ['sombre', true, 'sombre'],
    ['systeme', false, 'clair'],
    ['systeme', true, 'sombre'],
  ] as const)('thème %s, système sombre %s : %s', (theme, systemeSombre, attendu) => {
    expect(themeAffiche(theme, systemeSombre)).toBe(attendu)
  })

  it.each([
    ['clair', false, 'sombre'],
    ['sombre', true, 'clair'],
    ['systeme', false, 'sombre'],
    ['systeme', true, 'clair'],
  ] as const)(
    'la bascule de la topbar depuis %s (système sombre %s) choisit le thème explicite %s',
    (theme, systemeSombre, attendu) => {
      expect(themeBascule(theme, systemeSombre)).toBe(attendu)
    },
  )
})
