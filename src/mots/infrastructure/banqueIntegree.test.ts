import { describe, expect, it } from 'vitest'
import { CATEGORIES, NIVEAUX } from '../domain/filtreDePaires'
import { normaliserMot } from '../domain/paireDeMots'
import enBrut from './banque-en.json?raw'
import frBrut from './banque-fr.json?raw'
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

// req: F-016.Req-1
describe.each(['fr', 'en'] as const)('étiquetage de la banque %s (ADR 004)', (langue) => {
  it('chaque paire a exactement une catégorie parmi les 11 et un niveau parmi les 3', async () => {
    const sansEtiquette = (await chargerBanqueIntegree(langue)).filter(
      (p) =>
        !(CATEGORIES as readonly unknown[]).includes(p.categorie) ||
        !(NIVEAUX as readonly unknown[]).includes(p.niveau),
    )

    expect(sansEtiquette).toEqual([])
  })

  it('au moins 15 paires par catégorie et 60 par niveau', async () => {
    const paires = await chargerBanqueIntegree(langue)
    const compte = (cle: 'categorie' | 'niveau', valeur: string) =>
      paires.filter((p) => p[cle] === valeur).length

    for (const categorie of CATEGORIES) {
      expect(compte('categorie', categorie), categorie).toBeGreaterThanOrEqual(15)
    }
    for (const niveau of NIVEAUX) {
      expect(compte('niveau', niveau), niveau).toBeGreaterThanOrEqual(60)
    }
  })

  it('le fichier reste sous 40 Ko non compressé', () => {
    const octets = new TextEncoder().encode(langue === 'fr' ? frBrut : enBrut).length

    expect(octets).toBeLessThan(40 * 1024)
  })
})
