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
const basculer = (role: 'fantome' | 'vengeur' | 'justicier'): ActionPreparation => ({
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
  it('activés, les trois rôles sont cochés ; chacun se décoche et se recoche', () => {
    const active = appliquer(creerPreparation(CINQ), activer)
    expect(active.rolesSpeciaux).toEqual(['fantome', 'vengeur', 'justicier'])
    const sansVengeur = appliquer(active, basculer('vengeur'))
    expect(sansVengeur.rolesSpeciaux).toEqual(['fantome', 'justicier'])
    expect(appliquer(sansVengeur, basculer('vengeur')).rolesSpeciaux).toEqual([
      'fantome',
      'vengeur',
      'justicier',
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
    )
    expect(raisonLancementImpossible(aucun)).toBe('rolesSpeciauxAucun')
  })

  // req: F-007.Req-1
  it('3 joueurs et 3 rôles : lancement accepté', () => {
    const trois = appliquer(creerPreparation(['Alice', 'Bruno', 'Chloé']), activer)
    expect(raisonLancementImpossible(trois)).toBeNull()
  })

  // req: F-007.Req-1
  it('changer le nombre de joueurs garde le choix des rôles spéciaux', () => {
    const etat = appliquer(creerPreparation(CINQ), activer, basculer('fantome'), {
      type: 'retirer',
      index: 0,
    })
    expect(etat.rolesSpeciaux).toEqual(['vengeur', 'justicier'])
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
