import { TIRAGE_PAR_DEFAUT } from '../../mots'
import { describe, expect, it } from 'vitest'
import {
  creerPreparation,
  raisonAjoutImpossible,
  raisonLancementImpossible,
  reduirePreparation,
  type EtatPreparation,
} from './preparation'

const noms = (n: number) => Array.from({ length: n }, (_, i) => `Joueur ${i + 1}`)

describe('préparation d’une partie', () => {
  // req: F-001.Req-1
  it('part de la liste mémorisée, dans son ordre, avec la proposition par défaut', () => {
    const etat = creerPreparation(['Alice', 'Bruno', 'Chloé'])

    expect(etat.joueurs).toEqual(['Alice', 'Bruno', 'Chloé'])
    expect(etat.configuration).toEqual({ undercover: 1, mrWhite: 0 })
  })

  // req: F-001.Req-1
  it('part d’une liste vide, sans répartition tant qu’il y a moins de 3 joueurs', () => {
    const etat = creerPreparation([])

    expect(etat.joueurs).toEqual([])
    expect(etat.configuration).toBeNull()
  })

  // req: F-001.Req-1
  // req: F-001.Req-11
  it('écarte d’une liste mémorisée les noms non conformes (doublons, vides, trop longs) et au-delà de 20', () => {
    const etat = creerPreparation(['Alice', 'alice', '', 'x'.repeat(21), ...noms(25)])

    expect(etat.joueurs).toEqual(['Alice', ...noms(19)])
  })

  // req: F-001.Req-1
  it('ajoute un joueur en fin de liste, nom normalisé', () => {
    const etat = reduirePreparation(creerPreparation(['Alice']), {
      type: 'ajouter',
      nom: '  Bruno  ',
    })

    expect(etat.joueurs).toEqual(['Alice', 'Bruno'])
  })

  // req: F-001.Req-1
  it('ignore un ajout invalide (doublon) ou au-delà de 20 joueurs', () => {
    const initial = creerPreparation(['Élodie'])
    expect(reduirePreparation(initial, { type: 'ajouter', nom: 'elodie' })).toBe(initial)

    const plein = creerPreparation(noms(20))
    expect(reduirePreparation(plein, { type: 'ajouter', nom: 'Zoé' })).toBe(plein)
  })

  // req: F-001.Req-1
  it('retire un joueur', () => {
    const etat = reduirePreparation(creerPreparation(['Alice', 'Bruno', 'Chloé']), {
      type: 'retirer',
      index: 1,
    })

    expect(etat.joueurs).toEqual(['Alice', 'Chloé'])
  })

  // req: F-001.Req-2
  it('ignore le retrait d’un rang inexistant, sans toucher à la répartition réglée', () => {
    const regle = reduirePreparation(creerPreparation(noms(6)), {
      type: 'reglerUndercover',
      valeur: 2,
    })

    expect(reduirePreparation(regle, { type: 'retirer', index: 6 })).toBe(regle)
  })

  // req: F-001.Req-1
  it('monte et descend un joueur d’un rang ; l’ordre de la liste est l’ordre de parole', () => {
    const initial = creerPreparation(['Alice', 'Bruno', 'Chloé'])

    expect(reduirePreparation(initial, { type: 'monter', index: 2 }).joueurs).toEqual([
      'Alice',
      'Chloé',
      'Bruno',
    ])
    expect(reduirePreparation(initial, { type: 'descendre', index: 0 }).joueurs).toEqual([
      'Bruno',
      'Alice',
      'Chloé',
    ])
  })

  // req: F-001.Req-1
  it('ne monte pas le premier ni ne descend le dernier', () => {
    const initial = creerPreparation(['Alice', 'Bruno', 'Chloé'])

    expect(reduirePreparation(initial, { type: 'monter', index: 0 })).toBe(initial)
    expect(reduirePreparation(initial, { type: 'descendre', index: 2 })).toBe(initial)
  })

  // req: F-001.Req-2
  it('règle le nombre d’Undercover et de Mr. White, jamais sous 0', () => {
    let etat: EtatPreparation = creerPreparation(noms(6))
    etat = reduirePreparation(etat, { type: 'reglerUndercover', valeur: 2 })
    etat = reduirePreparation(etat, { type: 'reglerMrWhite', valeur: 0 })

    expect(etat.configuration).toEqual({ undercover: 2, mrWhite: 0 })
    expect(reduirePreparation(etat, { type: 'reglerMrWhite', valeur: -1 })).toBe(etat)
  })

  // req: F-001.Req-2
  it('remet la proposition par défaut quand le nombre de joueurs change (ajout ou retrait)', () => {
    const regle = reduirePreparation(creerPreparation(noms(6)), {
      type: 'reglerUndercover',
      valeur: 0,
    })

    const apresAjout = reduirePreparation(regle, { type: 'ajouter', nom: 'Zoé' })
    expect(apresAjout.configuration).toEqual({ undercover: 2, mrWhite: 1 })

    const apresRetrait = reduirePreparation(regle, { type: 'retirer', index: 0 })
    expect(apresRetrait.configuration).toEqual({ undercover: 1, mrWhite: 1 })

    const sousLeMinimum = reduirePreparation(creerPreparation(noms(3)), {
      type: 'retirer',
      index: 0,
    })
    expect(sousLeMinimum.configuration).toBeNull()
  })

  // req: F-001.Req-2
  it('garde la répartition réglée quand l’ordre change', () => {
    const regle = reduirePreparation(creerPreparation(noms(6)), {
      type: 'reglerUndercover',
      valeur: 2,
    })

    expect(reduirePreparation(regle, { type: 'monter', index: 1 }).configuration).toEqual({
      undercover: 2,
      mrWhite: 1,
    })
  })

  // req: F-001.Req-1
  it('autorise le lancement de 3 à 20 joueurs avec la proposition par défaut', () => {
    expect(raisonLancementImpossible(creerPreparation(noms(3)))).toBeNull()
    expect(raisonLancementImpossible(creerPreparation(noms(20)))).toBeNull()
  })

  // req: F-001.Req-1
  it('refuse le lancement sous 3 joueurs : « 3 joueurs minimum »', () => {
    expect(raisonLancementImpossible(creerPreparation(['Alice', 'Bruno']))).toBe(
      'joueursMinimum',
    )
    expect(raisonLancementImpossible(creerPreparation([]))).toBe('joueursMinimum')
  })

  // req: F-001.Req-1
  it('refuse le lancement au-delà de 20 joueurs', () => {
    expect(
      raisonLancementImpossible({
        joueurs: noms(21),
        configuration: null,
        rolesSpeciaux: null,
        cumul: false,
        mots: TIRAGE_PAR_DEFAUT,
        revote: false,
      }),
    ).toBe('joueursMaximum')
  })

  // req: F-001.Req-2
  it('refuse le lancement avec une répartition invalide, raison à l’appui', () => {
    const aucunInfiltre = reduirePreparation(
      reduirePreparation(creerPreparation(noms(6)), { type: 'reglerUndercover', valeur: 0 }),
      { type: 'reglerMrWhite', valeur: 0 },
    )
    expect(raisonLancementImpossible(aucunInfiltre)).toBe('auMoinsUnInfiltre')

    const unSeulCivil = reduirePreparation(creerPreparation(noms(3)), {
      type: 'reglerMrWhite',
      valeur: 1,
    })
    expect(raisonLancementImpossible(unSeulCivil)).toBe('auMoinsDeuxCivils')
  })

  // req: F-008
  it('autorise le lancement avec autant d’infiltrés que de Civils (conseil seulement)', () => {
    const equilibre = reduirePreparation(creerPreparation(noms(6)), {
      type: 'reglerUndercover',
      valeur: 2,
    })
    expect(equilibre.configuration).toEqual({ undercover: 2, mrWhite: 1 })
    expect(raisonLancementImpossible(equilibre)).toBeNull()
  })

  // req: F-001.Req-1
  it('désactive l’ajout à 20 joueurs : « 20 joueurs maximum »', () => {
    expect(raisonAjoutImpossible(creerPreparation(noms(19)))).toBeNull()
    expect(raisonAjoutImpossible(creerPreparation(noms(20)))).toBe('joueursMaximum')
  })
})
