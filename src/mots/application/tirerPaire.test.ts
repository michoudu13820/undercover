import { describe, expect, it, vi } from 'vitest'
import type { Journal } from '../../partage/journal'
import { FILTRE_AUCUN } from '../domain/filtreDePaires'
import { creerPaire } from '../domain/paireDeMots'
import { tirerPaire } from './tirerPaire'

const chatTigre = creerPaire('chat', 'tigre')
const merOcean = creerPaire('mer', 'océan')

const dependances = (candidates = [chatTigre, merOcean], recentes: string[] = []) => {
  const journal: Journal = { erreur: vi.fn() }
  return {
    journal,
    deps: {
      chargerCandidates: async () => candidates,
      pairesRecentes: { lire: () => recentes },
      aleatoire: { suivant: () => 0 },
      journal,
    },
  }
}

describe('tirerPaire', () => {
  // req: F-001.Req-3
  it('tire une paire parmi les candidates en écartant les paires récentes', async () => {
    const { deps, journal } = dependances(undefined, [chatTigre.id])

    expect(await tirerPaire(deps)).toEqual({ ok: true, paire: merOcean })
    expect(journal.erreur).not.toHaveBeenCalled()
  })

  // req: F-001.Req-3
  it('échoue sous une forme typée et journalise opération, cause et corrélation quand aucune paire n’est candidate', async () => {
    const { deps, journal } = dependances([])

    expect(await tirerPaire(deps)).toEqual({ ok: false, raison: 'aucune-paire' })
    expect(journal.erreur).toHaveBeenCalledWith({
      operation: 'mots.tirerPaire',
      objet: 'candidates',
      cause: expect.objectContaining({ message: 'aucune paire candidate' }),
      correlation: 'app',
    })
  })

  // req: F-017.Req-1
  // req: F-016.Req-3
  it('charge les candidates selon la source choisie à la préparation', async () => {
    const chargerCandidates = vi.fn(async () => [merOcean])
    const reglages = { filtre: FILTRE_AUCUN, seulementMesPaires: true }

    const resultat = await tirerPaire({ ...dependances().deps, chargerCandidates }, reglages)

    expect(resultat).toEqual({ ok: true, paire: merOcean })
    expect(chargerCandidates).toHaveBeenCalledWith(reglages)
  })
})
