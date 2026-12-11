import { describe, expect, it } from 'vitest'
import { cleDuJoueur } from '../../classement'
import { cleDeComparaison } from '../../partie'
import { cleDeJoueur } from './cleDeJoueur'

describe('cleDeJoueur', () => {
  // req: F-023.Req-2
  it('même joueur = même nom sans casse, sans accents, espaces normalisés', () => {
    expect(cleDeJoueur('  Zoé   Martin ')).toBe('zoe martin')
    expect(cleDeJoueur('ZOE MARTIN')).toBe('zoe martin')
    expect(cleDeJoueur('Zoé Martin')).toBe('zoe martin')
  })

  // req: F-023.Req-2
  it('une seule implémentation partagée par le classement, la partie et le renommage', () => {
    expect(cleDuJoueur).toBe(cleDeJoueur)
    expect(cleDeComparaison).toBe(cleDeJoueur)
  })
})
