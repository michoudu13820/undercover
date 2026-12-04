import { describe, expect, it } from 'vitest'
import { creerPaire } from '../../mots/domain/paireDeMots'
import { unResultat } from '../../test/resultats'
import { creerSauvegarde, fusionnerSauvegarde, lireSauvegarde } from './sauvegarde'

const DATE = '2026-12-04T09:00:00.000Z'

describe('sauvegarde', () => {
  // req: NF-005.Req-1
  it('a le format « undercover-sauvegarde », version 1, sa date, l’historique et les paires perso', () => {
    const historique = [unResultat()]
    const pairesPerso = [creerPaire('pizza', 'quiche')]

    expect(creerSauvegarde({ historique, pairesPerso }, DATE)).toEqual({
      format: 'undercover-sauvegarde',
      version: 1,
      date: DATE,
      historique,
      pairesPerso,
    })
  })

  // req: NF-005.Req-2
  it('relit une sauvegarde exportée', () => {
    const sauvegarde = creerSauvegarde(
      { historique: [unResultat()], pairesPerso: [creerPaire('pizza', 'quiche')] },
      DATE,
    )

    expect(lireSauvegarde(JSON.stringify(sauvegarde))).toEqual({ ok: true, sauvegarde })
  })

  // req: F-007.Req-9
  it('relit une sauvegarde avec rôles spéciaux, refuse un rôle spécial inconnu', () => {
    const resultat = unResultat()
    const avecRole = {
      ...resultat,
      joueurs: resultat.joueurs.map((j, i) =>
        i === 0 ? { ...j, roleSpecial: 'fantome' as const } : j,
      ),
    }
    const valide = creerSauvegarde({ historique: [avecRole], pairesPerso: [] }, DATE)
    const inconnu = {
      ...valide,
      historique: [{ ...avecRole, joueurs: [{ ...avecRole.joueurs[0], roleSpecial: 'sorcier' }] }],
    }

    expect(lireSauvegarde(JSON.stringify(valide)).ok).toBe(true)
    expect(lireSauvegarde(JSON.stringify(inconnu))).toEqual({ ok: false })
  })

  // req: NF-005.Req-2
  it.each([
    ['JSON invalide', '{pas du json'],
    ['pas un objet', '[]'],
    [
      'format inconnu',
      JSON.stringify({ format: 'autre', version: 1, historique: [], pairesPerso: [] }),
    ],
    [
      'version inconnue',
      JSON.stringify({
        format: 'undercover-sauvegarde',
        version: 2,
        historique: [],
        pairesPerso: [],
      }),
    ],
    [
      'historique non conforme',
      JSON.stringify({
        format: 'undercover-sauvegarde',
        version: 1,
        date: DATE,
        historique: [{ id: 1 }],
        pairesPerso: [],
      }),
    ],
    [
      'paires non conformes',
      JSON.stringify({
        format: 'undercover-sauvegarde',
        version: 1,
        date: DATE,
        historique: [],
        pairesPerso: [{ id: 'a|b' }],
      }),
    ],
  ])('refuse : %s', (_cas, texte) => {
    expect(lireSauvegarde(texte)).toEqual({ ok: false })
  })

  // req: NF-005.Req-2
  it('fusionne sans doublon : parties triées par date, paires importées après les présentes ; compte les ajouts', () => {
    const p1 = unResultat({ id: 'p1', date: '2026-12-01T10:00:00.000Z' })
    const p2 = unResultat({ id: 'p2', date: '2026-12-02T10:00:00.000Z' })
    const p3 = unResultat({ id: 'p3', date: '2026-12-03T10:00:00.000Z' })
    const pizza = creerPaire('pizza', 'quiche')
    const chat = creerPaire('chat', 'tigre')

    const fusion = fusionnerSauvegarde(
      { historique: [p1, p3], pairesPerso: [pizza] },
      { historique: [p3, p2], pairesPerso: [creerPaire('Quiche', 'Pizza'), chat] },
    )

    expect(fusion.historique.map((r) => r.id)).toEqual(['p1', 'p2', 'p3'])
    expect(fusion.pairesPerso).toEqual([pizza, chat])
    expect(fusion.ajouts).toEqual({ parties: 1, paires: 1 })
  })

  // req: NF-005.Req-2
  it('borne la fusion : 200 parties (les plus anciennes sortent), 500 paires', () => {
    const anciennes = Array.from({ length: 200 }, (_, i) =>
      unResultat({ id: `a${i}`, date: `2026-11-01T10:00:${String(i % 60).padStart(2, '0')}.000Z` }),
    )
    const recente = unResultat({ id: 'r', date: '2026-12-04T10:00:00.000Z' })
    const paires = Array.from({ length: 500 }, (_, i) => creerPaire(`a${i}`, `b${i}`))

    const fusion = fusionnerSauvegarde(
      { historique: anciennes, pairesPerso: paires },
      { historique: [recente], pairesPerso: [creerPaire('pizza', 'quiche')] },
    )

    expect(fusion.historique).toHaveLength(200)
    expect(fusion.historique.at(-1)?.id).toBe('r')
    expect(fusion.pairesPerso).toHaveLength(500)
    expect(fusion.ajouts).toEqual({ parties: 1, paires: 0 })
  })
})
