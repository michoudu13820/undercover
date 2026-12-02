import { afterEach, describe, expect, it, vi } from 'vitest'
import { aleatoireNavigateur } from './aleatoire'

// source: NF-001 Notes d'architecture « Aleatoire et Horloge sont des ports injectés ; leurs adaptateurs navigateur vivent hors de domain/ »
describe('aleatoireNavigateur', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('tire un nombre de [0, 1) depuis la source aléatoire du navigateur', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.42)

    expect(aleatoireNavigateur.suivant()).toBe(0.42)
  })
})
