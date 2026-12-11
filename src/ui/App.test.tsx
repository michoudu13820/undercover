import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import en from '../i18n/en.json'
import { demarrerApp as demarrer, HORODATAGE } from '../test/demarrerApp'

describe('App', () => {
  // source: NF-001 design-system « Périmètre à instancier » (App shell, thème), ux-ui (i18n, mobile)
  it('affiche la topbar : marque, sélecteur FR/EN en groupe aria-pressed et bascule de thème, sans sidebar', () => {
    demarrer()

    const topbar = screen.getByRole('banner')
    expect(within(topbar).getByText('Undercover')).toBeInTheDocument()
    const groupe = within(topbar).getByRole('group', { name: 'Langue' })
    expect(within(groupe).getByRole('button', { name: 'FR - Français' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(within(groupe).getByRole('button', { name: 'EN - Anglais' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    expect(within(topbar).getByRole('button', { name: 'Thème sombre' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument()
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  })

  // source: NF-001 décision utilisateur du 2026-12-02 (contenu de l'accueil : Historique et
  // Classement apparaissent une fois F-003 / F-004 livrées)
  // Ordre revu par l'audit UX du 2026-12-04 (constat 27) : les règles en tête des secondaires.
  it('propose « Nouvelle partie » sur l’accueil, puis Règles du jeu, Historique, Classement, Mes paires, Sauvegarde et Réglages', () => {
    demarrer()

    const accueil = screen.getByRole('main')
    expect(
      within(accueil)
        .getAllByRole('button')
        .map((bouton) => bouton.textContent),
    ).toEqual([
      'Nouvelle partie',
      'Règles du jeu',
      'Historique',
      'Classement',
      'Mes paires',
      'Sauvegarde',
      // F-022 Req-1 : bouton secondaire « Réglages ».
      'Réglages',
      // F-024 Req-1 : sous les autres boutons, tant que l'app n'est pas installée.
      'Installer l’app',
    ])
    expect(within(accueil).getByRole('button', { name: 'Nouvelle partie' })).toHaveClass(
      'bouton--primaire',
    )
  })

  // source: NF-001 ux-ui « i18n », skill traduction ; décisions utilisateur du 2026-12-02
  it('passe en anglais au choix de EN, et la langue persiste après rechargement', async () => {
    const premier = demarrer()

    await userEvent.click(screen.getByRole('button', { name: 'EN - Anglais' }))

    expect(screen.getByRole('button', { name: en['accueil.nouvellePartie'] })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: en['topbar.langue.groupe'] })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: en['topbar.theme.sombre'] })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: en['topbar.langue.enNom'] })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(document.documentElement.lang).toBe('en')

    premier.unmount()
    demarrer()

    expect(screen.getByRole('button', { name: en['accueil.nouvellePartie'] })).toBeInTheDocument()
    expect(document.documentElement.lang).toBe('en')
  })

  // source: NF-001 design-system « OBLIGATOIRE : thème sombre dès le scaffold + bouton de bascule persistant »
  it('applique le thème sombre à la bascule (data-theme sur <html>), persistant après rechargement', async () => {
    const premier = demarrer()
    expect(document.documentElement.dataset.theme).toBe('light')

    await userEvent.click(screen.getByRole('button', { name: 'Thème sombre' }))

    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(screen.getByRole('button', { name: 'Thème sombre' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    premier.unmount()
    document.documentElement.removeAttribute('data-theme')
    demarrer()

    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(screen.getByRole('button', { name: 'Thème sombre' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    await userEvent.click(screen.getByRole('button', { name: 'Thème sombre' }))

    expect(document.documentElement.dataset.theme).toBe('light')
  })

  // source: NF-001 ux-ui « i18n » (sélecteur FR/EN)
  it('revient au français depuis l’anglais', async () => {
    demarrer()
    await userEvent.click(screen.getByRole('button', { name: 'EN - Anglais' }))

    await userEvent.click(screen.getByRole('button', { name: en['topbar.langue.frNom'] }))

    expect(screen.getByRole('button', { name: 'Nouvelle partie' })).toBeInTheDocument()
    expect(document.documentElement.lang).toBe('fr')
  })

  // source: NF-001 critère « lecture tolérante : valeur corrompue → mise de côté, préférences par défaut »
  it('démarre sur l’accueil aux préférences par défaut quand undercover:preferences est corrompu', () => {
    localStorage.setItem('undercover:preferences', '{corrompu')

    const { journal } = demarrer()

    expect(screen.getByRole('button', { name: 'Nouvelle partie' })).toBeInTheDocument()
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(localStorage.getItem(`undercover:corrompu:preferences:${HORODATAGE}`)).toBe('{corrompu')
    expect(journal.erreur).toHaveBeenCalledWith(
      expect.objectContaining({
        operation: 'stockage.lire',
        objet: 'preferences',
        correlation: 'app',
      }),
    )
  })
})
