import { describe, expect, it, vi } from 'vitest'
import { creerVibreurNavigateur, vibreurInerte } from './vibreur'

// req: F-022.Req-6
describe('vibreur (port Vibreur)', () => {
  it('disponible quand navigator.vibrate existe ; vibre avec le motif donné', () => {
    const vibrate = vi.fn(() => true)
    const vibreur = creerVibreurNavigateur({ vibrate })

    vibreur.vibrer([100, 100, 100])

    expect(vibreur.disponible).toBe(true)
    expect(vibrate).toHaveBeenCalledWith([100, 100, 100])
  })

  it('indisponible sans navigator.vibrate (Safari iOS, desktop) : vibrer ne fait rien', () => {
    const vibreur = creerVibreurNavigateur({})

    expect(vibreur.disponible).toBe(false)
    expect(() => vibreur.vibrer(200)).not.toThrow()
  })

  it('une vibration refusée par le navigateur ne casse pas la partie', () => {
    const vibreur = creerVibreurNavigateur({
      vibrate: () => {
        throw new Error('refus')
      },
    })

    expect(() => vibreur.vibrer(200)).not.toThrow()
  })

  it('inerte en test : indisponible', () => {
    expect(vibreurInerte.disponible).toBe(false)
    expect(() => vibreurInerte.vibrer(200)).not.toThrow()
  })
})
