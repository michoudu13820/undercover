import { describe, expect, it } from 'vitest'
import type { ResultatDePartie } from '../../historique'
import { unResultat, type JoueurDeTest } from '../../test/resultats'
import { faitsMarquants } from './faitsMarquants'

// Parties de la soirée, dans l'ordre des dates (découpage testé dans soiree.test.ts).
let compteur = 0
const partie = (
  campGagnant: ResultatDePartie['campGagnant'],
  joueurs: JoueurDeTest[],
  gagnantMrWhite?: string,
) => unResultat({ id: `p${++compteur}`, campGagnant, joueurs, gagnantMrWhite })

describe('faitsMarquants', () => {
  // req: F-020.Req-4
  it('scénario de la spec : meilleur infiltré (ex aequo), plus longue série, Mr. White devin, dans cet ordre', () => {
    const parties = [
      partie('infiltres', [
        ['Alice', 'undercover', null],
        ['Bruno', 'civil', 1],
        ['Chloé', 'civil', null],
      ]),
      partie('civils', [
        ['Alice', 'civil', null],
        ['Bruno', 'civil', null],
        ['Chloé', 'undercover', 1],
      ]),
      partie('civils', [
        ['Alice', 'civil', null],
        ['Bruno', 'undercover', 1],
        ['Chloé', 'civil', null],
      ]),
      partie(
        'mrWhite',
        [
          ['Alice', 'civil', null],
          ['Bruno', 'civil', null],
          ['Chloé', 'mrWhite', 1],
        ],
        'Chloé',
      ),
    ]

    // Classement du soir : Alice 14 pts, Chloé 8, Bruno 2.
    expect(faitsMarquants(parties)).toEqual([
      { type: 'meilleurInfiltre', noms: ['Alice', 'Chloé'], nombre: 1 },
      { type: 'plusLongueSerie', noms: ['Alice'], nombre: 3 },
      { type: 'mrWhiteDevin', noms: ['Chloé'], nombre: 1 },
    ])
  })

  // req: F-020.Req-4
  it('aucun fait sans donnée : victoires des Civils seulement, personne ne gagne deux fois d’affilée', () => {
    const parties = [
      partie('civils', [
        ['Alice', 'civil', null],
        ['Bruno', 'undercover', 1],
        ['Chloé', 'civil', null],
      ]),
      partie('civils', [
        ['Alice', 'undercover', 1],
        ['Bruno', 'civil', null],
        ['Chloé', 'undercover', 2],
        ['Dan', 'civil', null],
      ]),
    ]

    expect(faitsMarquants(parties)).toEqual([])
  })

  // req: F-020.Req-4
  it('une partie sans le joueur ne coupe pas sa série ; une défaite la coupe', () => {
    const parties = [
      partie('civils', [
        ['Bob', 'civil', null],
        ['Dan', 'civil', null],
        ['Eve', 'undercover', 1],
      ]),
      partie('civils', [
        ['Dan', 'undercover', 1],
        ['Eve', 'civil', null],
        ['Fay', 'civil', null],
      ]),
      partie('civils', [
        ['Bob', 'civil', null],
        ['Dan', 'civil', null],
        ['Eve', 'undercover', 1],
      ]),
    ]

    // Bob : V, (absent), V → 2 ; Dan : V, D, V → 1 ; Eve : D, V, D → 1.
    expect(faitsMarquants(parties)).toEqual([{ type: 'plusLongueSerie', noms: ['Bob'], nombre: 2 }])
  })

  // req: F-020.Req-4
  it('meilleur infiltré : Mr. White survivant compte, un infiltré éliminé non ; Mr. White devin ne compte que la devinette', () => {
    const parties = [
      partie('infiltres', [
        ['Alice', 'civil', null],
        ['Bruno', 'undercover', 1],
        ['Chloé', 'mrWhite', null],
      ]),
      partie('infiltres', [
        ['Alice', 'civil', 1],
        ['Bruno', 'civil', null],
        ['Chloé', 'mrWhite', null],
      ]),
    ]

    expect(faitsMarquants(parties)).toEqual([
      { type: 'meilleurInfiltre', noms: ['Chloé'], nombre: 2 },
      { type: 'plusLongueSerie', noms: ['Chloé'], nombre: 2 },
    ])
  })

  // req: F-020.Req-4
  it('noms regroupés sans casse ni accents : un seul joueur, orthographe la plus récente', () => {
    const parties = [
      partie('infiltres', [
        ['Zoé', 'undercover', null],
        ['Bruno', 'civil', 1],
        ['Chloé', 'civil', null],
      ]),
      partie('infiltres', [
        ['zoe', 'undercover', null],
        ['Bruno', 'civil', 1],
        ['Chloé', 'civil', null],
      ]),
    ]

    expect(faitsMarquants(parties)).toEqual([
      { type: 'meilleurInfiltre', noms: ['zoe'], nombre: 2 },
      { type: 'plusLongueSerie', noms: ['zoe'], nombre: 2 },
    ])
  })

  // req: F-020.Req-4
  it('ex aequo : tous nommés, dans l’ordre du classement de la soirée', () => {
    const parties = [
      partie('civils', [
        ['Zed', 'civil', null],
        ['Amy', 'civil', null],
        ['Bob', 'undercover', 1],
      ]),
      partie('infiltres', [
        ['Zed', 'undercover', null],
        ['Amy', 'mrWhite', null],
        ['Bob', 'civil', 1],
        ['Cid', 'civil', 2],
      ]),
    ]

    // Zed (12 pts) devant Amy (8 pts), à l'inverse de l'ordre alphabétique.
    expect(faitsMarquants(parties)).toEqual([
      { type: 'meilleurInfiltre', noms: ['Zed', 'Amy'], nombre: 1 },
      { type: 'plusLongueSerie', noms: ['Zed', 'Amy'], nombre: 2 },
    ])
  })

  // req: F-020.Req-4
  it('rôles spéciaux ignorés : une élimination par le Vengeur ne crée aucun fait', () => {
    const base = partie('civils', [
      ['Eve', 'civil', 1],
      ['Bob', 'undercover', 1],
      ['Dan', 'civil', null],
    ])
    const avecVengeur: ResultatDePartie = {
      ...base,
      joueurs: base.joueurs.map((joueur) =>
        joueur.nom === 'Eve' ? { ...joueur, roleSpecial: 'vengeur' } : joueur,
      ),
      eliminations: [
        { tour: 1, joueurId: base.joueurs[0].id },
        { tour: 1, joueurId: base.joueurs[1].id, parVengeur: true },
      ],
    }

    expect(faitsMarquants([avecVengeur])).toEqual([])
  })
})
