import { describe, expect, it } from 'vitest'
import { deNom } from './elision'

describe('élision de « de » devant un prénom', () => {
  // req: F-001.Req-4
  it.each([
    ['Alice', 'd’Alice'],
    ['Émile', 'd’Émile'],
    ['hugo', 'd’hugo'],
    ['Yann', 'd’Yann'],
    ['Bruno', 'de Bruno'],
    ['<b>Zoé</b>', 'de <b>Zoé</b>'],
  ])('%s → %s', (nom, attendu) => {
    expect(deNom(nom)).toBe(attendu)
  })
})
