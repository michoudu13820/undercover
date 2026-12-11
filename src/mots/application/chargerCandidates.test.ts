import { describe, expect, it, vi } from 'vitest'
import { FILTRE_AUCUN } from '../domain/filtreDePaires'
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

  // req: F-017.Req-1
  it('seulement mes paires : paires perso seules, banque jamais chargée', async () => {
    const chargerBanque = vi.fn(async () => [creerPaire('chat', 'tigre')])
    const charger = creerChargeurCandidates({
      chargerBanque,
      pairesPerso: { lire: () => [creerPaire('pizza', 'quiche')] },
      journal: { erreur: vi.fn() },
    })

    const candidates = await charger({ filtre: FILTRE_AUCUN, seulementMesPaires: true })

    expect(candidates.map((p) => p.id)).toEqual(['pizza|quiche'])
    expect(chargerBanque).not.toHaveBeenCalled()
  })

  // req: F-016.Req-3
  it('filtre actif : banque filtrée, paires perso exclues', async () => {
    const charger = creerChargeurCandidates({
      chargerBanque: async () => [
        { ...creerPaire('chat', 'tigre'), categorie: 'animaux', niveau: 'facile' },
        { ...creerPaire('hibou', 'chouette'), categorie: 'animaux', niveau: 'subtil' },
      ],
      pairesPerso: { lire: () => [creerPaire('pizza', 'quiche')] },
      journal: { erreur: vi.fn() },
    })

    const candidates = await charger({
      filtre: { categories: ['animaux'], niveau: 'subtil' },
      seulementMesPaires: false,
    })

    expect(candidates.map((p) => p.id)).toEqual(['chouette|hibou'])
  })

  // req: F-016.Req-2
  it('banque indisponible sous filtre actif : les paires perso sont jouées (F-002 Req-3)', async () => {
    const charger = creerChargeurCandidates({
      chargerBanque: async () => {
        throw new Error('chunk introuvable')
      },
      pairesPerso: { lire: () => [creerPaire('pizza', 'quiche')] },
      journal: { erreur: vi.fn() },
    })

    const candidates = await charger({
      filtre: { categories: ['animaux'], niveau: 'subtil' },
      seulementMesPaires: false,
    })

    expect(candidates.map((p) => p.id)).toEqual(['pizza|quiche'])
  })
})
