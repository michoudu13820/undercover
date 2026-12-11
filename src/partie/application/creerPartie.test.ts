import { describe, expect, it, vi } from 'vitest'
import { FILTRE_AUCUN } from '../../mots'
import { creerPaire } from '../../mots/domain/paireDeMots'
import type { Aleatoire } from '../../partage/aleatoire'
import type { EntreeJournal } from '../../partage/journal'
import type { Partie } from '../domain/partie'
import { creerPartie, type DependancesCreation } from './creerPartie'

const NOMS = ['Alice', 'Bruno', 'Chloé', 'David', 'Emma']
const CONFIGURATION = { undercover: 1, mrWhite: 1 }

function dependances(surcharge: Partial<DependancesCreation> = {}) {
  const recentes: string[] = []
  const enregistrees: Partie[] = []
  const journal = { erreur: vi.fn<(entree: EntreeJournal) => void>() }
  // 0.99 : pas de mélange des rôles, mot des Civils = 2e mot de la paire.
  const aleatoire: Aleatoire = { suivant: () => 0.99 }
  const deps: DependancesCreation = {
    chargerCandidates: async () => [creerPaire('chat', 'tigre')],
    pairesRecentes: { lire: () => recentes, ajouter: (id) => recentes.push(id) },
    aleatoire,
    journal,
    depot: {
      enregistrer: (partie) => {
        enregistrees.push(partie)
        return { ok: true }
      },
    },
    ...surcharge,
  }
  return { deps, recentes, enregistrees, journal }
}

describe('créer une partie (lancement)', () => {
  // req: F-001.Req-2
  // req: F-001.Req-3
  it('tire la paire, mélange les cartes sans attribuer de rôle, et commence la distribution', async () => {
    const { deps } = dependances()

    const resultat = await creerPartie(NOMS, CONFIGURATION, deps)

    if (!resultat.ok) throw new Error('lancement refusé')
    const { partie } = resultat
    expect(partie.paire).toEqual({ motCivils: 'tigre', motUndercover: 'chat' })
    expect(partie.joueurs.map(({ nom }) => nom)).toEqual(NOMS)
    expect(partie.cartes).toEqual([
      { role: 'civil', joueurId: null },
      { role: 'civil', joueurId: null },
      { role: 'civil', joueurId: null },
      { role: 'undercover', joueurId: null },
      { role: 'mrWhite', joueurId: null },
    ])
    expect(partie.etat).toEqual({ nom: 'distribution', joueur: 0, carte: null, retournee: false })
    expect(partie.id).toMatch(/^p-[0-9a-z]+$/)
  })

  // req: F-007.Req-1
  // req: F-007.Req-2
  it('pose les rôles spéciaux retenus sur les cartes et les garde dans la partie', async () => {
    const { deps } = dependances()

    const resultat = await creerPartie(NOMS, CONFIGURATION, deps, ['fantome', 'justicier'])

    if (!resultat.ok) throw new Error('lancement refusé')
    const poses = resultat.partie.cartes.flatMap((carte) =>
      carte.roleSpecial ? [carte.roleSpecial] : [],
    )
    expect(poses.sort()).toEqual(['fantome', 'justicier'])
    expect(resultat.partie.rolesSpeciaux).toEqual(['fantome', 'justicier'])
  })

  // req: F-010
  it('tire l’ordre de choix des cartes en dernier : le premier à choisir peut être n’importe qui', async () => {
    let n = 0
    // Tout à 0.99 (comme avant F-010), sauf le dernier tirage, celui de l'ordre de distribution.
    const avant = 1 + 4 + 1 + 2 // paire, mélange des 5 cartes, mots, identifiant
    const { deps } = dependances({
      aleatoire: { suivant: () => (n++ < avant ? 0.99 : 0) },
    })

    const resultat = await creerPartie(NOMS, CONFIGURATION, deps)

    if (!resultat.ok) throw new Error('lancement refusé')
    const ordre = resultat.partie.ordreDistribution ?? []
    expect([...ordre].sort()).toEqual([0, 1, 2, 3, 4])
    expect(ordre[0]).not.toBe(0)
    expect(resultat.partie.etat).toEqual({
      nom: 'distribution',
      joueur: ordre[0],
      carte: null,
      retournee: false,
    })
    expect(resultat.partie.cartes.map(({ role }) => role)).toEqual([
      'civil',
      'civil',
      'civil',
      'undercover',
      'mrWhite',
    ])
  })

  // req: F-007.Req-1
  // req: F-012
  it('avec le cumul, pose les rôles sur des cartes tirées parmi toutes et le garde dans la partie', async () => {
    const { deps } = dependances()

    const resultat = await creerPartie(
      ['Alice', 'Bruno', 'Chloé'],
      { undercover: 1, mrWhite: 0 },
      deps,
      ['fantome', 'vengeur', 'justicier', 'cupidon'],
      true,
    )

    if (!resultat.ok) throw new Error('lancement refusé')
    expect(resultat.partie.cumulRolesSpeciaux).toBe(true)
    const poses = resultat.partie.cartes.flatMap((carte) => [
      ...(carte.roleSpecial ? [carte.roleSpecial] : []),
      ...(carte.autresRolesSpeciaux ?? []),
    ])
    expect(poses.sort()).toEqual(['cupidon', 'cupidon', 'fantome', 'justicier', 'vengeur'])
  })

  it('sans rôle spécial retenu, la partie n’en porte aucun', async () => {
    const { deps } = dependances()

    const resultat = await creerPartie(NOMS, CONFIGURATION, deps)

    expect(resultat.ok && resultat.partie.rolesSpeciaux).toBeUndefined()
  })

  // req: F-019.Req-1
  it('garde l’option « Revote entre les ex aequo » retenue au lancement ; absente sans elle', async () => {
    const avec = await creerPartie(
      NOMS,
      CONFIGURATION,
      dependances().deps,
      [],
      false,
      undefined,
      true,
    )
    const sans = await creerPartie(NOMS, CONFIGURATION, dependances().deps)

    expect(avec.ok && avec.partie.revoteExAequo).toBe(true)
    expect(sans.ok && sans.partie).not.toHaveProperty('revoteExAequo')
  })

  // req: F-001.Req-11
  it('enregistre la partie créée avant de la rendre', async () => {
    const { deps, enregistrees } = dependances()

    const resultat = await creerPartie(NOMS, CONFIGURATION, deps)

    expect(resultat.ok && enregistrees).toEqual([resultat.ok && resultat.partie])
  })

  // req: F-001.Req-3
  it('ajoute la paire tirée aux paires récentes dès le lancement', async () => {
    const { deps, recentes } = dependances()

    await creerPartie(NOMS, CONFIGURATION, deps)

    expect(recentes).toEqual(['chat|tigre'])
  })

  // req: F-001.Req-3
  it('refuse le lancement sans paire disponible et journalise l’erreur (corrélation app)', async () => {
    const { deps, enregistrees, recentes, journal } = dependances({
      chargerCandidates: async () => [],
    })

    const resultat = await creerPartie(NOMS, CONFIGURATION, deps)

    expect(resultat).toEqual({ ok: false, raison: 'aucunePaire' })
    expect(enregistrees).toEqual([])
    expect(recentes).toEqual([])
    expect(journal.erreur).toHaveBeenCalledWith(
      expect.objectContaining({ operation: 'mots.tirerPaire', correlation: 'app' }),
    )
  })

  // req: F-001.Req-11
  it('génère des identifiants de partie distincts selon l’aléatoire', async () => {
    let n = 0
    const valeurs = [0.11, 0.99, 0.99, 0.99, 0.99, 0.99, 0.99, 0.37, 0.99]
    const { deps } = dependances({ aleatoire: { suivant: () => valeurs[n++ % valeurs.length] } })

    const a = await creerPartie(NOMS, CONFIGURATION, deps)
    const b = await creerPartie(NOMS, CONFIGURATION, deps)

    expect(a.ok && b.ok && a.partie.id !== b.partie.id).toBe(true)
  })

  // req: F-017.Req-1
  // req: F-016.Req-3
  it('tire la paire dans la source choisie à la préparation', async () => {
    const chargerCandidates = vi.fn(async () => [creerPaire('pizza', 'quiche')])
    const { deps } = dependances({ chargerCandidates })
    const tirage = { filtre: FILTRE_AUCUN, seulementMesPaires: true }

    const resultat = await creerPartie(NOMS, CONFIGURATION, deps, [], false, tirage)

    expect(resultat.ok && resultat.partie.paire.motCivils).toBe('quiche')
    expect(chargerCandidates).toHaveBeenCalledWith(tirage)
  })
})
