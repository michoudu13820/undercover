import { afterEach, describe, expect, it, vi } from 'vitest'
import { horlogeSysteme } from './horloge'

// source: NF-001 Notes d'architecture « Horodatages : ISO 8601 UTC, produits par le port Horloge »
describe('horlogeSysteme', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it("donne l'instant courant en ISO 8601 UTC", () => {
    vi.useFakeTimers()
    vi.setSystemTime(Date.UTC(2026, 11, 2, 10, 15, 30))

    expect(horlogeSysteme.maintenant()).toBe('2026-12-02T10:15:30.000Z')
  })
})
