import { describe, expect, it } from 'vitest'
import { abregerNom } from './abreviation'

describe('abréviation d’un prénom sur une carte prise', () => {
  // req: F-001.Req-4
  it.each([
    ['Clément', 'Clé.'],
    ['Mathilde', 'Mat.'],
    ['Élodie', 'Élo.'],
    ['  Jean Paul ', 'Jea.'],
  ])('garde les 3 premières lettres suivies d’un point : %s → %s', (nom, attendu) => {
    expect(abregerNom(nom)).toBe(attendu)
  })

  // req: F-001.Req-4
  it.each([
    ['Léa', 'Léa'],
    ['Al', 'Al'],
  ])('un prénom de 3 lettres ou moins reste entier, sans point : %s', (nom, attendu) => {
    expect(abregerNom(nom)).toBe(attendu)
  })

  // req: F-001.Req-4
  it('compte une lettre accentuée décomposée comme une seule lettre', () => {
    expect(abregerNom('Clément')).toBe('Clé.')
  })
})
