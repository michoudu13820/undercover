import { describe, expect, it } from 'vitest'
import { estJuste, validerDevinette } from './devinette'

describe('devinette de Mr. White', () => {
  // req: F-001.Req-7
  it.each([
    [' ELEPHANT ', 'éléphant'],
    ['ÉLÉPHANT', 'éléphant'],
    ['elephant', 'éléphant'],
    ['  Pomme   de  TERRE ', 'pomme de terre'],
  ])('« %s » est juste pour « %s »', (reponse, motCivils) => {
    expect(estJuste(reponse, motCivils)).toBe(true)
  })

  // req: F-001.Req-7
  it.each([
    ['éléphants', 'éléphant'],
    ['pommedeterre', 'pomme de terre'],
  ])('« %s » est faux pour « %s »', (reponse, motCivils) => {
    expect(estJuste(reponse, motCivils)).toBe(false)
  })

  // req: F-001.Req-7
  it('refuse une saisie vide ou faite d’espaces', () => {
    expect(validerDevinette('')).toEqual({ ok: false, erreur: 'vide' })
    expect(validerDevinette('   ')).toEqual({ ok: false, erreur: 'vide' })
  })

  // req: F-001.Req-7
  it('borne la saisie à 30 caractères après normalisation des espaces', () => {
    expect(validerDevinette('a'.repeat(31))).toEqual({ ok: false, erreur: 'tropLong' })
    expect(validerDevinette(`  ${'a'.repeat(30)}  `)).toEqual({ ok: true, reponse: 'a'.repeat(30) })
    expect(validerDevinette('  Pomme   de  TERRE ')).toEqual({
      ok: true,
      reponse: 'Pomme de TERRE',
    })
  })

  // req: F-001.Req-7
  it('compte un accent saisi décomposé pour un seul caractère', () => {
    const decompose = 'é'.repeat(30)

    expect(validerDevinette(decompose).ok).toBe(true)
  })
})
