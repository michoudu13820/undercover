import { describe, expect, it } from 'vitest'
import { creerPaire, identifiantPaire, normaliserMot } from './paireDeMots'

// source: NF-006 décision utilisateur du 2026-12-02 (identifiant de paire)
describe('normaliserMot', () => {
  it.each([
    ['  Chat ', 'chat'],
    ['ÉLÉPHANT', 'elephant'],
    ['pomme   de    terre', 'pomme de terre'],
    ['Crème brûlée', 'creme brulee'],
  ])('normalise %j en %j', (mot, attendu) => {
    expect(normaliserMot(mot)).toBe(attendu)
  })
})

// source: NF-006 décision utilisateur du 2026-12-02 (identifiant de paire)
describe('identifiantPaire', () => {
  it('joint les 2 mots normalisés, triés, par "|"', () => {
    expect(identifiantPaire('Tigre', ' chat ')).toBe('chat|tigre')
  })

  it('donne le même identifiant quel que soit l’ordre, la casse, les accents et les espaces', () => {
    expect(identifiantPaire('Éléphant', 'souris')).toBe(identifiantPaire(' SOURIS', 'elephant'))
  })
})

describe('creerPaire', () => {
  it('garde les mots tels qu’écrits (espaces de bord retirés) et calcule l’identifiant', () => {
    expect(creerPaire(' Éléphant ', 'Souris')).toEqual({
      id: 'elephant|souris',
      mots: ['Éléphant', 'Souris'],
    })
  })
})
