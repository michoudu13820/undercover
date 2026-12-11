import { describe, expect, it } from 'vitest'
import { formaterVersion } from './version'

describe('formaterVersion (F-025 Req-1)', () => {
  // req: F-025.Req-1
  it('numéro suivi du commit court entre parenthèses', () => {
    expect(formaterVersion('1.6.0', '231c45f')).toBe('1.6.0 (231c45f)')
  })

  // req: F-025.Req-1
  it('commit absent : numéro seul, sans parenthèses ni espace final', () => {
    expect(formaterVersion('1.6.0', undefined)).toBe('1.6.0')
    expect(formaterVersion('1.6.0', '')).toBe('1.6.0')
  })

  // req: F-025.Req-1
  it.each(['inconnu', '231c45', 'g31c45f', '231C45F', `${'a'.repeat(41)}`, ' 231c45f'])(
    'commit invalide (%j) : traité comme absent',
    (commit) => {
      expect(formaterVersion('1.6.0', commit)).toBe('1.6.0')
    },
  )

  // req: F-025.Req-1
  it('commit complet de 40 caractères : seuls les 7 premiers', () => {
    expect(formaterVersion('1.6.0', `231c45f${'0'.repeat(33)}`)).toBe('1.6.0 (231c45f)')
  })

  // req: F-025.Req-1
  it('bornes de longueur : 7 et 40 acceptés', () => {
    expect(formaterVersion('1.7.0', 'abcdef1')).toBe('1.7.0 (abcdef1)')
    expect(formaterVersion('1.7.0', `abcdef1${'f'.repeat(33)}`)).toBe('1.7.0 (abcdef1)')
  })
})
