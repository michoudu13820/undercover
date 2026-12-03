import { describe, expect, it, vi } from 'vitest'
import type { Historique, ResultatDePartie } from '../../historique'
import type { EntreeJournal } from '../../partage/journal'
import type { ResultatEcriture } from '../../partage/stockage/stockageVersionne'
import { enregistrerFin } from './enregistrerFin'

const RESULTAT: ResultatDePartie = {
  id: 'p-42',
  date: '2026-12-03T10:00:00.000Z',
  joueurs: [
    { id: 'j1', nom: 'Alice', role: 'civil', elimineAuTour: null },
    { id: 'j2', nom: 'Bruno', role: 'undercover', elimineAuTour: 1 },
  ],
  paire: { motCivils: 'chat', motUndercover: 'tigre' },
  campGagnant: 'civils',
  eliminations: [{ tour: 1, joueurId: 'j2' }],
}

function dependances(ecriture: ResultatEcriture = { ok: true }) {
  let historique: Historique = []
  return {
    historique: {
      lire: vi.fn(() => historique),
      enregistrer: vi.fn((suivant: Historique) => {
        if (ecriture.ok) historique = suivant
        return ecriture
      }),
    },
    depot: { effacer: vi.fn() },
    journal: { erreur: vi.fn<(entree: EntreeJournal) => void>() },
    contenu: () => historique,
  }
}

describe('enregistrement de la fin de partie', () => {
  // req: F-001.Req-10
  it('ajoute le résultat à l’historique puis efface la partie en cours', () => {
    const deps = dependances()

    expect(enregistrerFin(RESULTAT, deps)).toEqual({ ok: true })

    expect(deps.contenu()).toEqual([RESULTAT])
    expect(deps.depot.effacer).toHaveBeenCalledOnce()
    expect(deps.historique.enregistrer.mock.invocationCallOrder[0]).toBeLessThan(
      deps.depot.effacer.mock.invocationCallOrder[0],
    )
  })

  // req: F-001.Req-10
  it('quota dépassé : échec rendu, partie en cours conservée, trace (opération, objet, cause, id de partie)', () => {
    const cause = new DOMException('plein', 'QuotaExceededError')
    const deps = dependances({ ok: false, raison: 'quota', cause })

    expect(enregistrerFin(RESULTAT, deps)).toEqual({ ok: false, raison: 'quota' })

    expect(deps.depot.effacer).not.toHaveBeenCalled()
    expect(deps.journal.erreur).toHaveBeenCalledWith({
      operation: 'partie.enregistrerResultat',
      objet: 'historique',
      cause,
      correlation: 'p-42',
    })
    expect(JSON.stringify(deps.journal.erreur.mock.calls)).not.toContain('Alice')
  })
})
