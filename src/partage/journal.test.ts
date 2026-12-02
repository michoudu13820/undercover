import { describe, expect, it, vi } from 'vitest'
import { CORRELATION_HORS_PARTIE, creerJournalConsole } from './journal'

// source: NF-001 Notes d'architecture « Port Journal, adaptateur console ; chaque entrée porte
// l'opération, l'objet, la cause chaînée et l'identifiant de corrélation »
describe('creerJournalConsole', () => {
  it("écrit l'opération, l'objet, la corrélation et la cause chaînée sur la console d'erreur", () => {
    const sortie = { error: vi.fn() }
    const journal = creerJournalConsole(sortie)
    const cause = new SyntaxError('JSON invalide')

    journal.erreur({
      operation: 'stockage.lire',
      objet: 'partieEnCours',
      cause,
      correlation: CORRELATION_HORS_PARTIE,
    })

    expect(sortie.error).toHaveBeenCalledTimes(1)
    const [message, erreur] = sortie.error.mock.calls[0]
    expect(message).toContain('stockage.lire')
    expect(message).toContain('partieEnCours')
    expect(message).toContain('correlation=app')
    expect(erreur).toBeInstanceOf(Error)
    expect((erreur as Error).cause).toBe(cause)
  })
})
