import { describe, expect, it, vi } from 'vitest'
import { creerStockageVersionne } from '../partage/stockage/stockageVersionne'
import { ecrirePreferences, lirePreferences, type Preferences } from './preferences'

const HORODATAGE = '2026-12-02T10:15:30.000Z'
const PAR_DEFAUT: Preferences = { langue: 'fr', theme: 'clair' }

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

    ecrirePreferences(stockage, { langue: 'en', theme: 'sombre' })

    expect(JSON.parse(localStorage.getItem('undercover:preferences') ?? '')).toEqual({
      schemaVersion: 1,
      donnee: { langue: 'en', theme: 'sombre' },
    })
    expect(lirePreferences(stockage, PAR_DEFAUT)).toEqual({ langue: 'en', theme: 'sombre' })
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
