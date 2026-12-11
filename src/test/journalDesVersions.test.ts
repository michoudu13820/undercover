import { describe, expect, it } from 'vitest'
import journalDuDepot from '../../CHANGELOG.md?raw'
import paquet from '../../package.json'
import { verifierJournal } from './journalDesVersions'

const EN_TETE = '# Journal des versions\n\nToutes les évolutions notables de l’app.\n\n'

/** Journal fabriqué : `[Non publié]` (contenu donné) puis les sections publiées données. */
const journal = (nonPublie: string, ...versions: string[]) =>
  `${EN_TETE}## [Non publié]\n\n${nonPublie}${versions.join('\n')}`
const version = (numero: string, date: string, corps = '### Ajouté\n\n- Une nouveauté (F-001)\n') =>
  `## [${numero}] - ${date}\n\n${corps}`

describe('journal des versions (F-025 Req-4)', () => {
  // req: F-025.Req-4
  it('le CHANGELOG.md du dépôt est bien formé et sa plus haute version est celle de package.json', () => {
    expect(verifierJournal(journalDuDepot, paquet.version)).toEqual([])
  })

  // req: F-025.Req-4
  it('journal fabriqué conforme : aucune erreur, y compris [Non publié] vide et deux versions le même jour', () => {
    const texte = journal(
      '',
      version('1.1.0', '2026-12-04', '### Corrigé\n\n- Un correctif (audit UX/UI du 2026-12-04)\n'),
      version('1.0.0', '2026-12-04'),
    )
    expect(verifierJournal(texte, '1.1.0')).toEqual([])
  })

  // req: F-025.Req-4
  it('semver comparé en nombres : 1.10.0 au-dessus de 1.9.0 est conforme', () => {
    const texte = journal('', version('1.10.0', '2026-12-05'), version('1.9.0', '2026-12-04'))
    expect(verifierJournal(texte, '1.10.0')).toEqual([])
  })

  // req: F-025.Req-4
  it('package.json plus haut que la plus haute version publiée : refusé en citant les deux', () => {
    const erreurs = verifierJournal(journal('', version('1.6.0', '2026-12-11')), '1.7.0')
    expect(erreurs).toHaveLength(1)
    expect(erreurs[0]).toMatch(/1\.7\.0/)
    expect(erreurs[0]).toMatch(/1\.6\.0/)
  })

  // req: F-025.Req-4
  it.each(['1.6', '', 'v1.6.0'])('version de package.json non semver (%j) : refusée', (v) => {
    expect(verifierJournal(journal('', version('1.6.0', '2026-12-11')), v).join('\n')).toMatch(
      /semver X\.Y\.Z attendu/,
    )
  })

  // req: F-025.Req-4
  it('[Non publié] absent ou pas en tête : refusé', () => {
    const sans = `${EN_TETE}${version('1.0.0', '2026-12-04')}`
    const apres = `${EN_TETE}${version('1.0.0', '2026-12-04')}\n## [Non publié]\n`
    expect(verifierJournal(sans, '1.0.0')).not.toEqual([])
    expect(verifierJournal(apres, '1.0.0')).not.toEqual([])
  })

  // req: F-025.Req-4
  it.each([
    ['en désordre', [version('1.0.0', '2026-12-04'), version('1.1.0', '2026-12-04')], '1.1.0'],
    ['en double', [version('1.0.0', '2026-12-04'), version('1.0.0', '2026-12-04')], '1.0.0'],
    [
      'mineure et majeure comparées en nombres',
      [version('1.9.0', '2026-12-04'), version('1.10.0', '2026-12-04')],
      '1.10.0',
    ],
    ['date mal formée', [version('1.0.0', '04/12/2026')], '1.0.0'],
    ['date impossible', [version('1.0.0', '2026-13-40')], '1.0.0'],
    [
      'date plus récente qu’une version supérieure',
      [version('1.1.0', '2026-12-04'), version('1.0.0', '2026-12-05')],
      '1.1.0',
    ],
    ['version publiée sans ligne', [version('1.0.0', '2026-12-04', '')], '1.0.0'],
    ['rubrique vide seulement', [version('1.0.0', '2026-12-04', '### Ajouté\n\n')], '1.0.0'],
    [
      'rubrique inconnue',
      [version('1.0.0', '2026-12-04', '### Divers\n\n- Autre chose (F-001)\n')],
      '1.0.0',
    ],
    ['ligne hors rubrique', [version('1.0.0', '2026-12-04', '- Perdue (F-001)\n')], '1.0.0'],
    [
      'en-tête de version mal formé',
      ['## 1.0.0 - 2026-12-04\n\n### Ajouté\n\n- X (F-001)\n'],
      '1.0.0',
    ],
  ])('%s : refusé', (_cas, versions, versionPaquet) => {
    expect(verifierJournal(journal('', ...versions), versionPaquet)).not.toEqual([])
  })
})
