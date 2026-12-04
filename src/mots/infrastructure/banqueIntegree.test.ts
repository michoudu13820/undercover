import { describe, expect, it } from 'vitest'
import { normaliserMot } from '../domain/paireDeMots'
import { chargerBanqueIntegree } from './banqueIntegree'

// source: NF-006 backlog « > 200 paires, pas de doublon, 2 mots distincts » ; décisions utilisateur du 2026-12-02
describe('banque intégrée FR', () => {
  it('contient plus de 200 paires', async () => {
    expect((await chargerBanqueIntegree()).length).toBeGreaterThan(200)
  })

  it('ne contient aucun doublon (même paire quel que soit l’ordre, la casse, les accents, les espaces)', async () => {
    const ids = (await chargerBanqueIntegree()).map((p) => p.id)
    const doublons = ids.filter((id, i) => ids.indexOf(id) !== i)

    expect(doublons).toEqual([])
  })

  it('a pour chaque paire 2 mots distincts après normalisation, de 1 à 30 caractères', async () => {
    const invalides = (await chargerBanqueIntegree()).filter(({ mots: [a, b] }) => {
      const longueurOk = (mot: string) => mot.length >= 1 && mot.length <= 30
      return !longueurOk(a) || !longueurOk(b) || normaliserMot(a) === normaliserMot(b)
    })

    expect(invalides).toEqual([])
  })
})

// req: NF-004.Req-1
describe('banque intégrée EN', () => {
  it('est chargée pour la langue « en », distincte de la banque FR', async () => {
    const en = await chargerBanqueIntegree('en')
    const fr = await chargerBanqueIntegree('fr')

    expect(en.map((p) => p.id)).toContain('cat|tiger')
    expect(fr.map((p) => p.id)).toContain('chat|tigre')
    expect(en.map((p) => p.id)).not.toContain('chat|tigre')
  })

  it('contient plus de 200 paires, sans doublon, 2 mots distincts de 1 à 30 caractères', async () => {
    const paires = await chargerBanqueIntegree('en')
    const ids = paires.map((p) => p.id)
    const invalides = paires.filter(({ mots: [a, b] }) => {
      const longueurOk = (mot: string) => mot.length >= 1 && mot.length <= 30
      return !longueurOk(a) || !longueurOk(b) || normaliserMot(a) === normaliserMot(b)
    })

    expect(paires.length).toBeGreaterThan(200)
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([])
    expect(invalides).toEqual([])
  })
})
