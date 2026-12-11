import { describe, expect, it } from 'vitest'
import { enumerer } from './enumeration'

describe('enumerer', () => {
  // req: F-019.Req-7 (« A, B et C » ; « A, B and C »)
  it('sépare par des virgules et relie les deux derniers par le mot donné', () => {
    expect(enumerer(['Alice', 'Bob', 'Chloé'], 'et')).toBe('Alice, Bob et Chloé')
    expect(enumerer(['Alice', 'Bob'], 'and')).toBe('Alice and Bob')
    expect(enumerer(['Alice'], 'et')).toBe('Alice')
  })
})
