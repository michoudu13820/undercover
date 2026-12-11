import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import en from './en.json'
import fr from './fr.json'
import { I18nProvider } from './I18nProvider'
import { useI18n } from './useI18n'

function Sonde() {
  const { lang, setLang, t } = useI18n()
  return (
    <>
      <p>{t('accueil.nouvellePartie')}</p>
      <button type="button" onClick={() => setLang(lang === 'fr' ? 'en' : 'fr')}>
        bascule
      </button>
    </>
  )
}

// source: NF-001 ux-ui « i18n » (useI18n, document.documentElement.lang suit la langue active)
describe('I18nProvider', () => {
  it('traduit depuis le catalogue de la langue initiale et synchronise document.documentElement.lang', () => {
    render(
      <I18nProvider langueInitiale="fr">
        <Sonde />
      </I18nProvider>,
    )

    expect(screen.getByText(fr['accueil.nouvellePartie'])).toBeInTheDocument()
    expect(document.documentElement.lang).toBe('fr')
  })

  it('bascule vers le catalogue EN, met à jour lang et notifie le changement', async () => {
    const surChangement = vi.fn()
    render(
      <I18nProvider langueInitiale="fr" surChangementLangue={surChangement}>
        <Sonde />
      </I18nProvider>,
    )

    await userEvent.click(screen.getByRole('button', { name: 'bascule' }))

    expect(screen.getByText(en['accueil.nouvellePartie'])).toBeInTheDocument()
    expect(document.documentElement.lang).toBe('en')
    expect(surChangement).toHaveBeenCalledWith('en')
  })

  it('refuse useI18n hors d’un I18nProvider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})

    expect(() => render(<Sonde />)).toThrow('useI18n doit être utilisé sous un I18nProvider')

    vi.restoreAllMocks()
  })

  // req: F-001.Req-1
  it('remplace les paramètres {nom} par leur valeur, insérée comme texte', () => {
    function SondeParametree() {
      const { t } = useI18n()
      return <p>{t('preparation.monter', { nom: '<b>Zoé</b>' })}</p>
    }
    const { container } = render(
      <I18nProvider langueInitiale="fr">
        <SondeParametree />
      </I18nProvider>,
    )

    expect(screen.getByText('Monter <b>Zoé</b>')).toBeInTheDocument()
    expect(container.querySelector('b')).toBeNull()
  })

  // source: NF-001 critère « catalogue EN traduit, pas recopié du FR »
  it('a un catalogue EN aux mêmes clés que le FR, chaque texte traduit', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(fr).sort())
    const recopies = (Object.keys(fr) as (keyof typeof fr)[]).filter(
      (cle) => fr[cle] === en[cle] && !NEUTRES.has(cle),
    )
    expect(recopies).toEqual([])
  })
})

/** Textes identiques par nature dans les deux langues (nom propre, codes de langue, noms de rôle). */
const NEUTRES = new Set([
  'app.marque',
  // A11Y-002 : « <écran> - Undercover », même gabarit dans les deux langues.
  'app.titreDocument',
  // A11Y-011 : « <Civils>, <Undercover>, <Mr. White> », même gabarit dans les deux langues.
  'preparation.repartition.annonce',
  'topbar.langue.fr',
  'topbar.langue.en',
  'preparation.role.undercover',
  'preparation.role.mrWhite',
  'role.undercover',
  'role.mrWhite',
  'vote.titre',
  // F-019 Req-7 : « Revote » identique en EN.
  'vote.revote.titre',
  'fin.points',
  'discussion.carte',
  'regles.mrWhite.titre',
  'historique.mots',
  'classement.detail',
  // F-016 Req-1 : niveau « Normal » identique en EN ; gabarit du résumé sans mot.
  'mots.niveau.normal',
  // F-022 Req-2, Req-7 : langues dans leur propre langue ; aperçu « Aa » ; mots identiques en EN.
  'reglages.langue.fr',
  'reglages.langue.en',
  'reglages.taille.apercu',
  'reglages.animations',
  'reglages.vibrations',
  // F-025 Req-6 : « Version {version} » dans les deux langues.
  'apropos.version',
  'mots.resume.filtre',
  // F-021 : « Points » identique en EN ; séparateur des valeurs de la fiche.
  'fiche.stat.points',
  'fiche.stat.separateur',
])
