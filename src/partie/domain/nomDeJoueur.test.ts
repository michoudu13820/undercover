import { describe, expect, it } from 'vitest'
import { cleDeComparaison, NB_MAX_CARACTERES_NOM, normaliserNom, validerNom } from './nomDeJoueur'

describe('nom de joueur', () => {
  // req: F-001.Req-1
  it('normalise un nom : espaces de début/fin retirés, espaces internes réduits à un, casse et accents gardés', () => {
    expect(normaliserNom('  Jean   Élie \t ')).toBe('Jean Élie')
  })

  // req: F-001.Req-1
  it('compare les noms sans tenir compte de la casse, des accents ni des espaces superflus', () => {
    expect(cleDeComparaison('  Élodie ')).toBe(cleDeComparaison('elodie'))
    expect(cleDeComparaison('ALICE')).toBe(cleDeComparaison('alice'))
    expect(cleDeComparaison('Alice')).not.toBe(cleDeComparaison('Alicia'))
  })

  // req: F-001.Req-1
  it('accepte un nom valide et le rend normalisé', () => {
    expect(validerNom('  Zoé   Martin ', ['Alice'])).toEqual({ ok: true, nom: 'Zoé Martin' })
  })

  // req: F-001.Req-1
  it.each(['', '   ', '\t \n'])('refuse un nom vide ou fait d’espaces (%j)', (brut) => {
    expect(validerNom(brut, [])).toEqual({ ok: false, erreur: 'vide' })
  })

  // req: F-001.Req-1
  it(`accepte ${NB_MAX_CARACTERES_NOM} caractères et refuse le 21e (après normalisation)`, () => {
    expect(NB_MAX_CARACTERES_NOM).toBe(20)
    expect(validerNom('a'.repeat(20), [])).toEqual({ ok: true, nom: 'a'.repeat(20) })
    expect(validerNom(`  ${'a'.repeat(20)}  `, [])).toEqual({ ok: true, nom: 'a'.repeat(20) })
    expect(validerNom('a'.repeat(21), [])).toEqual({ ok: false, erreur: 'tropLong' })
  })

  // req: F-001.Req-1
  it('compte les caractères accentués comme un seul, même saisis décomposés', () => {
    const decompose = 'é'.repeat(20)
    expect(validerNom(decompose, []).ok).toBe(true)
  })

  // req: F-001.Req-1
  it.each([
    ['  elodie ', 'Élodie'],
    ['alice', 'Alice'],
    ['ALICE  ', 'Alice'],
  ])('refuse « %s » quand « %s » est déjà dans la liste', (brut, existant) => {
    expect(validerNom(brut, ['Bruno', existant])).toEqual({ ok: false, erreur: 'dejaPris' })
  })

  // req: F-001.Req-1
  it('accepte un nom contenant du HTML comme texte s’il respecte les bornes', () => {
    expect(validerNom('<b>Zoé</b>', [])).toEqual({ ok: true, nom: '<b>Zoé</b>' })
  })
})
