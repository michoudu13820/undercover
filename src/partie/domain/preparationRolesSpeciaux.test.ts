import { describe, expect, it } from 'vitest'
import {
  creerPreparation,
  estModifiee,
  raisonLancementImpossible,
  reduirePreparation,
  type ActionPreparation,
  type EtatPreparation,
} from './preparation'

const appliquer = (etat: EtatPreparation, ...actions: ActionPreparation[]) =>
  actions.reduce(reduirePreparation, etat)
const activer: ActionPreparation = { type: 'activerRolesSpeciaux', actif: true }
const desactiver: ActionPreparation = { type: 'activerRolesSpeciaux', actif: false }
const basculer = (role: 'fantome' | 'vengeur' | 'justicier' | 'cupidon'): ActionPreparation => ({
  type: 'basculerRoleSpecial',
  role,
})
const CINQ = ['Alice', 'Bruno', 'Chloé', 'David', 'Emma']

describe('rôles spéciaux à la préparation', () => {
  // req: F-007.Req-1
  it('désactivés par défaut', () => {
    expect(creerPreparation(CINQ).rolesSpeciaux).toBeNull()
  })

  // req: F-007.Req-1
  // req: F-011
  it('activés, les quatre rôles sont cochés ; chacun se décoche et se recoche', () => {
    const active = appliquer(creerPreparation(CINQ), activer)
    expect(active.rolesSpeciaux).toEqual(['fantome', 'vengeur', 'justicier', 'cupidon'])
    const sansVengeur = appliquer(active, basculer('vengeur'))
    expect(sansVengeur.rolesSpeciaux).toEqual(['fantome', 'justicier', 'cupidon'])
    expect(appliquer(sansVengeur, basculer('vengeur')).rolesSpeciaux).toEqual([
      'fantome',
      'vengeur',
      'justicier',
      'cupidon',
    ])
    expect(appliquer(active, desactiver).rolesSpeciaux).toBeNull()
  })

  // req: F-007.Req-1
  it('cocher un rôle sans l’option activée ne fait rien', () => {
    expect(appliquer(creerPreparation(CINQ), basculer('fantome')).rolesSpeciaux).toBeNull()
  })

  // req: F-007.Req-1
  it('activés avec aucune case cochée : lancement refusé', () => {
    const aucun = appliquer(
      creerPreparation(CINQ),
      activer,
      basculer('fantome'),
      basculer('vengeur'),
      basculer('justicier'),
      basculer('cupidon'),
    )
    expect(raisonLancementImpossible(aucun)).toBe('rolesSpeciauxAucun')
  })

  // req: F-007.Req-1
  it('3 joueurs et 3 rôles : lancement accepté', () => {
    const trois = appliquer(
      creerPreparation(['Alice', 'Bruno', 'Chloé']),
      activer,
      basculer('cupidon'),
    )
    expect(raisonLancementImpossible(trois)).toBeNull()
  })

  // req: F-011
  it('plus de cartes à rôle spécial que de joueurs : lancement refusé, raison affichée', () => {
    // 4 joueurs, 4 rôles : 5 cartes nécessaires (Cupidon en prend deux).
    const quatre = appliquer(creerPreparation(CINQ.slice(0, 4)), activer)
    expect(raisonLancementImpossible(quatre)).toBe('rolesSpeciauxTropNombreux')
    expect(raisonLancementImpossible(appliquer(quatre, basculer('fantome')))).toBeNull()
    expect(raisonLancementImpossible(appliquer(creerPreparation(CINQ), activer))).toBeNull()
  })

  // req: F-012
  it('cumul : décoché par défaut ; coché, la limite de cartes ne s’applique plus', () => {
    const quatre = appliquer(creerPreparation(CINQ.slice(0, 4)), activer)
    expect(quatre.cumul).toBe(false)
    const cumul = appliquer(quatre, { type: 'basculerCumul' })
    expect(cumul.cumul).toBe(true)
    expect(raisonLancementImpossible(cumul)).toBeNull()
    expect(estModifiee(quatre, cumul)).toBe(true)
    // Désactiver les rôles spéciaux retire aussi le cumul.
    expect(appliquer(cumul, desactiver).cumul).toBe(false)
    // Sans rôles spéciaux, la case n'a pas d'effet.
    expect(appliquer(creerPreparation(CINQ), { type: 'basculerCumul' }).cumul).toBe(false)
  })

  // req: F-012
  it('le cumul est gardé quand la liste change, et repris des réglages mémorisés', () => {
    const cumul = appliquer(
      creerPreparation(CINQ),
      activer,
      { type: 'basculerCumul' },
      {
        type: 'retirer',
        index: 0,
      },
    )
    expect(cumul.cumul).toBe(true)
    const reprise = creerPreparation(CINQ, {
      configuration: { undercover: 1, mrWhite: 0 },
      rolesSpeciaux: ['vengeur'],
      cumul: true,
    })
    expect(reprise.cumul).toBe(true)
    expect(creerPreparation(CINQ).cumul).toBe(false)
  })

  // req: F-011
  it('3 joueurs, Cupidon seul : lancement accepté', () => {
    const trois = appliquer(
      creerPreparation(['Alice', 'Bruno', 'Chloé']),
      activer,
      basculer('fantome'),
      basculer('vengeur'),
      basculer('justicier'),
    )
    expect(trois.rolesSpeciaux).toEqual(['cupidon'])
    expect(raisonLancementImpossible(trois)).toBeNull()
  })

  // req: F-007.Req-1
  it('changer le nombre de joueurs garde le choix des rôles spéciaux', () => {
    const etat = appliquer(creerPreparation(CINQ), activer, basculer('fantome'), {
      type: 'retirer',
      index: 0,
    })
    expect(etat.rolesSpeciaux).toEqual(['vengeur', 'justicier', 'cupidon'])
  })

  // req: F-007.Req-1
  it('changer l’option compte comme une modification de la préparation', () => {
    const initiale = creerPreparation(CINQ)
    expect(estModifiee(initiale, appliquer(initiale, activer))).toBe(true)
    expect(estModifiee(initiale, appliquer(initiale, activer, desactiver))).toBe(false)
  })
})

describe('réglages de la dernière partie lancée (audit 2026-12-04, constat 29)', () => {
  const reglages = {
    configuration: { undercover: 2, mrWhite: 0 },
    rolesSpeciaux: ['vengeur', 'fantome'] as const,
  }

  it('reproposés quand ils restent valides : répartition, rôles dans leur ordre canonique', () => {
    const etat = creerPreparation(CINQ, reglages)
    expect(etat.configuration).toEqual({ undercover: 2, mrWhite: 0 })
    expect(etat.rolesSpeciaux).toEqual(['fantome', 'vengeur'])
    // Ouvrir la préparation telle quelle n'est pas une modification.
    expect(estModifiee(creerPreparation(CINQ, reglages), etat)).toBe(false)
  })

  it('répartition invalide pour la liste (ou moins de 3 joueurs) : proposition par défaut', () => {
    const unSeulCivil = { configuration: { undercover: 3, mrWhite: 1 }, rolesSpeciaux: null }
    expect(creerPreparation(CINQ, unSeulCivil).configuration).toEqual(
      creerPreparation(CINQ).configuration,
    )
    // F-008 : autant d'infiltrés que de Civils reste valide, donc reproposé.
    const equilibre = { configuration: { undercover: 2, mrWhite: 1 }, rolesSpeciaux: null }
    expect(creerPreparation(CINQ, equilibre).configuration).toEqual({ undercover: 2, mrWhite: 1 })
    expect(creerPreparation(['Alice'], reglages).configuration).toBeNull()
  })

  it('option désactivée ou liste vide de rôles : option désactivée', () => {
    expect(creerPreparation(CINQ, { ...reglages, rolesSpeciaux: null }).rolesSpeciaux).toBeNull()
    expect(creerPreparation(CINQ, { ...reglages, rolesSpeciaux: [] }).rolesSpeciaux).toBeNull()
  })
})
