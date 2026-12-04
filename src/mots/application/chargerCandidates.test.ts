import { describe, expect, it, vi } from 'vitest'
import { creerPaire } from '../domain/paireDeMots'
import { creerChargeurCandidates } from './chargerCandidates'

describe('chargerCandidates', () => {
  // req: F-002.Req-3
  it('rend la banque suivie des paires perso, lues à chaque appel, sans doublon', async () => {
    let perso = [creerPaire('Tigre', 'chat')]
    const charger = creerChargeurCandidates({
      chargerBanque: async () => [creerPaire('chat', 'tigre')],
      pairesPerso: { lire: () => perso },
      journal: { erreur: vi.fn() },
    })

    expect((await charger()).map((p) => p.id)).toEqual(['chat|tigre'])
    perso = [creerPaire('pizza', 'quiche')]
    expect((await charger()).map((p) => p.id)).toEqual(['chat|tigre', 'pizza|quiche'])
  })

  // req: F-002.Req-3
  it('banque indisponible : les paires perso suffisent (échec journalisé) ; sans paire perso, l’échec remonte', async () => {
    const cause = new Error('chunk introuvable')
    const enEchec = async () => {
      throw cause
    }
    const journal = { erreur: vi.fn() }
    const avecPerso = creerChargeurCandidates({
      chargerBanque: enEchec,
      pairesPerso: { lire: () => [creerPaire('pizza', 'quiche')] },
      journal,
    })
    const sansPerso = creerChargeurCandidates({
      chargerBanque: enEchec,
      pairesPerso: { lire: () => [] },
      journal,
    })

    expect((await avecPerso()).map((p) => p.id)).toEqual(['pizza|quiche'])
    expect(journal.erreur).toHaveBeenCalledWith({
      operation: 'mots.chargerBanque',
      objet: 'banque',
      cause,
      correlation: 'app',
    })
    await expect(sansPerso()).rejects.toThrow('chunk introuvable')
  })
})
