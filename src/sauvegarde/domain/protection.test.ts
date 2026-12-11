import { describe, expect, it } from 'vitest'
import { unResultat } from '../../test/resultats'
import { estProtection, rappelDeSauvegarde, SEUIL_RAPPEL } from './protection'

/** `n` parties datées du 2026-12-<jour> (une par heure à partir de 00:00 UTC). */
const parties = (n: number, jour = '05') =>
  Array.from({ length: n }, (_, i) =>
    unResultat({
      id: `${jour}-${i}`,
      date: `2026-12-${jour}T${String(i % 24).padStart(2, '0')}:00:00.000Z`,
    }),
  )

describe('rappel de sauvegarde', () => {
  // req: F-024.Req-3
  it(`sans export : rappel dès ${SEUIL_RAPPEL} parties, rien à 9`, () => {
    expect(SEUIL_RAPPEL).toBe(10)
    expect(rappelDeSauvegarde(parties(9), {})).toBeNull()
    expect(rappelDeSauvegarde(parties(10), {})).toBe(10)
  })

  // req: F-024.Req-3
  it('compte seulement les parties datées après le dernier export', () => {
    const avant = parties(15, '01')
    const apres = parties(9, '05')
    const protection = { dernierExport: '2026-12-03T12:00:00.000Z' }

    expect(rappelDeSauvegarde([...avant, ...apres], protection)).toBeNull()
    expect(rappelDeSauvegarde([...avant, ...apres, ...parties(1, '06')], protection)).toBe(10)
  })

  // req: F-024.Req-3
  it('parties importées datées avant le dernier export : non comptées', () => {
    expect(
      rappelDeSauvegarde(parties(15, '01'), { dernierExport: '2026-12-09T00:00:00.000Z' }),
    ).toBeNull()
  })

  // req: F-024.Req-3
  it('« Plus tard » : masqué jusqu’à 10 parties de plus, comptées depuis le report', () => {
    const protection = { rappelReporteLe: '2026-12-04T12:00:00.000Z' }
    const avantReport = parties(12, '03')

    expect(rappelDeSauvegarde([...avantReport, ...parties(9, '05')], protection)).toBeNull()
    expect(rappelDeSauvegarde([...avantReport, ...parties(10, '05')], protection)).toBe(22)
  })

  // req: F-024.Req-3
  it('historique effacé après un report : le compte repart de l’historique présent', () => {
    expect(rappelDeSauvegarde([], { rappelReporteLe: '2026-12-04T12:00:00.000Z' })).toBeNull()
  })

  // req: F-024.Req-3
  it('historique plein, jamais exporté : 200 parties comptées', () => {
    const pleines = Array.from({ length: 200 }, (_, i) =>
      unResultat({
        id: `p${i}`,
        date: `2026-11-${String((i % 28) + 1).padStart(2, '0')}T10:00:00.000Z`,
      }),
    )

    expect(rappelDeSauvegarde(pleines, {})).toBe(200)
  })
})

describe('garde de la protection (undercover:protection)', () => {
  // req: F-024.Req-3
  it.each([
    [{}, true],
    [{ dernierExport: '2026-12-09T21:15:00.000Z' }, true],
    [
      { dernierExport: '2026-12-09T21:15:00.000Z', rappelReporteLe: '2026-12-10T08:00:00.000Z' },
      true,
    ],
    [{ dernierExport: 'hier' }, false],
    [{ rappelReporteLe: 42 }, false],
    [null, false],
    [[], false],
    ['2026-12-09T21:15:00.000Z', false],
  ])('%j → %s', (valeur, attendu) => {
    expect(estProtection(valeur)).toBe(attendu)
  })
})
