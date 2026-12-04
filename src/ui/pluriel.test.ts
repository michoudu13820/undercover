import { describe, expect, it } from 'vitest'
import { pluriel } from './pluriel'

describe('pluriel', () => {
  // req: F-004.Req-1 (« 1 victoire », « 0 victoire » en FR ; « 0 wins » en EN)
  it('suit la règle de la langue : 0 au singulier en FR, au pluriel en EN', () => {
    expect([0, 1, 2].map((n) => pluriel('fr', n))).toEqual(['one', 'one', 'other'])
    expect([0, 1, 2].map((n) => pluriel('en', n))).toEqual(['other', 'one', 'other'])
  })
})
