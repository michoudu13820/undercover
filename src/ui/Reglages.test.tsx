import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import en from '../i18n/en.json'
import type { ThemeSysteme } from '../partage/themeSysteme'
import type { Vibreur } from '../partage/vibreur'
import { demarrerApp, dependancesDeTest } from '../test/demarrerApp'
import type { Preferences } from './preferences'
import { MOTIF_FIN, MOTIF_REVELATION } from './vibrations'

const PREMIERE_VISITE: Preferences = {
  langue: 'fr',
  theme: 'systeme',
  tailleTexte: 'normale',
  animations: 'systeme',
  vibrations: false,
}

const racine = () => document.documentElement

afterEach(() => {
  vi.restoreAllMocks()
})

/** Faux thème du système, sombre ou clair, dont on peut simuler le changement. */
function fauxThemeSysteme(sombre: boolean) {
  let valeur = sombre
  const rappels = new Set<() => void>()
  const themeSysteme: ThemeSysteme = {
    sombre: () => valeur,
    ecouter(rappel) {
      rappels.add(rappel)
      return () => rappels.delete(rappel)
    },
  }
  const changer = (suivant: boolean) =>
    act(() => {
      valeur = suivant
      rappels.forEach((rappel) => rappel())
    })
  return { themeSysteme, changer }
}

function fauxVibreur(disponible = true) {
  const vibrer = vi.fn<Vibreur['vibrer']>()
  return { disponible, vibrer } satisfies Vibreur
}

function memoriserPreferences(donnee: unknown) {
  localStorage.setItem('undercover:preferences', JSON.stringify({ schemaVersion: 1, donnee }))
}

async function ouvrirReglages() {
  await userEvent.click(screen.getByRole('button', { name: 'Réglages' }))
  return screen.getByRole('main')
}

const groupe = (nom: string) => within(screen.getByRole('main')).getByRole('group', { name: nom })
const choix = (groupeNom: string, nom: string) =>
  within(groupe(groupeNom)).getByRole('radio', { name: nom })
const vibrations = () => screen.getByRole('switch', { name: 'Vibrations' })
const boutonTheme = () =>
  within(screen.getByRole('banner')).getByRole('button', { name: 'Thème sombre' })

describe('écran Réglages', () => {
  // req: F-022.Req-1
  it('s’ouvre depuis l’accueil et y revient par « Retour »', async () => {
    demarrerApp({ preferencesParDefaut: PREMIERE_VISITE })

    await ouvrirReglages()

    expect(screen.getByRole('heading', { level: 1, name: 'Réglages' })).toBeInTheDocument()
    for (const nom of ['Langue', 'Thème', 'Taille du texte', 'Animations']) {
      expect(groupe(nom)).toBeInTheDocument()
    }
    expect(vibrations()).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Retour' }))
    expect(screen.getByRole('button', { name: 'Nouvelle partie' })).toBeInTheDocument()
  })

  // req: F-022.Req-1
  it('le retour du système (Android) vaut « Retour »', async () => {
    demarrerApp({ preferencesParDefaut: PREMIERE_VISITE })
    await ouvrirReglages()

    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'))
    })

    expect(screen.getByRole('button', { name: 'Nouvelle partie' })).toBeInTheDocument()
  })

  // req: F-022.Req-1
  // req: F-022.Req-4
  it('applique la taille choisie aussitôt, avec son aperçu, et la retrouve au lancement suivant', async () => {
    const app = demarrerApp({ preferencesParDefaut: PREMIERE_VISITE })
    await ouvrirReglages()
    expect(choix('Taille du texte', 'Normale')).toBeChecked()

    await userEvent.click(choix('Taille du texte', 'Très grande'))

    expect(racine().dataset.tailleTexte).toBe('tresGrande')
    expect(screen.getByTestId('apercu-taille')).toHaveTextContent('Aa')
    app.unmount()
    racine().removeAttribute('data-taille-texte')
    demarrerApp({ preferencesParDefaut: PREMIERE_VISITE })
    expect(racine().dataset.tailleTexte).toBe('tresGrande')
  })

  // req: F-022.Req-4
  it('préférence inconnue (taille « enorme ») : la taille « Normale » s’applique', async () => {
    memoriserPreferences({ langue: 'fr', theme: 'clair', tailleTexte: 'enorme' })
    demarrerApp({ preferencesParDefaut: PREMIERE_VISITE })

    expect(racine().dataset.tailleTexte).toBe('normale')
    await ouvrirReglages()
    expect(choix('Taille du texte', 'Normale')).toBeChecked()
  })

  // req: F-022.Req-5
  it('« Réduites » pose data-animations sur <html>, quel que soit le système', async () => {
    demarrerApp({ preferencesParDefaut: PREMIERE_VISITE })
    await ouvrirReglages()
    expect(choix('Animations', 'Comme le système')).toBeChecked()

    await userEvent.click(choix('Animations', 'Réduites'))

    expect(racine().dataset.animations).toBe('reduites')
  })

  // req: F-022.Req-1
  it('stockage plein : le réglage s’applique pour la session, message non bloquant, erreur journalisée', async () => {
    const app = demarrerApp({ preferencesParDefaut: PREMIERE_VISITE })
    await ouvrirReglages()
    const plein = new DOMException('plein', 'QuotaExceededError')
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation((cle) => {
      if (cle === 'undercover:preferences') throw plein
    })

    await userEvent.click(choix('Taille du texte', 'Grande'))

    expect(racine().dataset.tailleTexte).toBe('grande')
    expect(screen.getByRole('status')).toHaveTextContent(
      'Réglage non enregistré : espace de stockage plein.',
    )
    expect(app.journal.erreur).toHaveBeenCalledWith(
      expect.objectContaining({
        operation: 'preferences.ecrire',
        objet: 'preferences',
        correlation: 'app',
        cause: plein,
      }),
    )
  })
})

describe('Réglages : thème', () => {
  // req: F-022.Req-3
  it('première visite : « Système » choisi, l’app suit le système, y compris quand il change', async () => {
    const { themeSysteme, changer } = fauxThemeSysteme(true)
    demarrerApp({ preferencesParDefaut: PREMIERE_VISITE, themeSysteme })
    await ouvrirReglages()

    expect(choix('Thème', 'Système')).toBeChecked()
    expect(racine().dataset.theme).toBe('dark')
    expect(boutonTheme()).toHaveAttribute('aria-pressed', 'true')

    changer(false)

    expect(racine().dataset.theme).toBe('light')
    expect(boutonTheme()).toHaveAttribute('aria-pressed', 'false')
  })

  // req: F-022.Req-3
  it('préférence « sombre » d’avant F-022 : gardée, « Sombre » choisi', async () => {
    memoriserPreferences({ langue: 'fr', theme: 'sombre' })
    demarrerApp({
      preferencesParDefaut: PREMIERE_VISITE,
      themeSysteme: fauxThemeSysteme(false).themeSysteme,
    })

    await ouvrirReglages()

    expect(choix('Thème', 'Sombre')).toBeChecked()
    expect(racine().dataset.theme).toBe('dark')
  })

  // req: F-022.Req-3
  it('le bouton de la topbar, depuis « Système » en clair, choisit « Sombre » explicite', async () => {
    demarrerApp({
      preferencesParDefaut: PREMIERE_VISITE,
      themeSysteme: fauxThemeSysteme(false).themeSysteme,
    })
    await ouvrirReglages()

    await userEvent.click(boutonTheme())

    expect(racine().dataset.theme).toBe('dark')
    expect(choix('Thème', 'Sombre')).toBeChecked()
  })

  // req: F-022.Req-3
  it('« Clair » choisi alors que le système est sombre : l’app reste claire', async () => {
    demarrerApp({
      preferencesParDefaut: PREMIERE_VISITE,
      themeSysteme: fauxThemeSysteme(true).themeSysteme,
    })
    await ouvrirReglages()

    await userEvent.click(choix('Thème', 'Clair'))

    expect(racine().dataset.theme).toBe('light')
  })
})

describe('Réglages : langue', () => {
  // req: F-022.Req-2
  // req: F-022.Req-7
  it('« English » traduit l’écran aussitôt, synchronise la topbar et garde le focus sur le choix', async () => {
    demarrerApp({ preferencesParDefaut: PREMIERE_VISITE })
    await ouvrirReglages()

    await userEvent.click(choix('Langue', 'English'))

    expect(
      screen.getByRole('heading', { level: 1, name: en['reglages.titre'] }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: en['topbar.langue.enNom'] })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    const english = within(groupe(en['reglages.langue'])).getByRole('radio', { name: 'English' })
    expect(english).toBeChecked()
    expect(english).toHaveFocus()
    for (const cle of ['reglages.theme', 'reglages.taille', 'reglages.animations'] as const) {
      expect(groupe(en[cle])).toBeInTheDocument()
    }
    expect(screen.getByRole('switch', { name: en['reglages.vibrations'] })).toBeInTheDocument()
  })

  // req: F-022.Req-2
  it('langue changée depuis la topbar, écran ouvert : le choix affiché suit', async () => {
    demarrerApp({ preferencesParDefaut: PREMIERE_VISITE })
    await ouvrirReglages()

    await userEvent.click(screen.getByRole('button', { name: 'EN - Anglais' }))

    expect(
      within(groupe(en['reglages.langue'])).getByRole('radio', {
        name: 'English',
      }),
    ).toBeChecked()
  })
})

describe('Réglages : vibrations', () => {
  // req: F-022.Req-6
  it('appareil sans vibration : interrupteur désactivé, avec sa raison', async () => {
    demarrerApp({ preferencesParDefaut: PREMIERE_VISITE, vibreur: fauxVibreur(false) })
    await ouvrirReglages()

    expect(vibrations()).toBeDisabled()
    expect(vibrations()).toHaveAccessibleDescription('Non disponible sur cet appareil.')
  })

  // req: F-022.Req-6
  it('coupées par défaut ; activées, elles sont mémorisées', async () => {
    const vibreur = fauxVibreur()
    const app = demarrerApp({ preferencesParDefaut: PREMIERE_VISITE, vibreur })
    await ouvrirReglages()
    expect(vibrations()).not.toBeChecked()
    expect(vibrations()).toBeEnabled()

    await userEvent.click(vibrations())

    expect(vibrations()).toBeChecked()
    app.unmount()
    demarrerApp({ preferencesParDefaut: PREMIERE_VISITE, vibreur })
    await ouvrirReglages()
    expect(vibrations()).toBeChecked()
  })
})

// Aléatoire par défaut (0.99) : à 3 joueurs, Alice et Bruno Civils, Chloé Undercover.
const TROIS = ['Alice', 'Bruno', 'Chloé']

async function lancerEtDistribuer() {
  await userEvent.click(screen.getByRole('button', { name: 'Nouvelle partie' }))
  await userEvent.click(screen.getByRole('button', { name: 'Lancer' }))
  await screen.findByRole('heading', { name: 'Distribution des mots' })
  for (const [i] of TROIS.entries()) {
    await userEvent.click(screen.getByRole('button', { name: 'C’est moi' }))
    await userEvent.click(
      within(screen.getByRole('list', { name: 'Cartes' })).getByRole('button', {
        name: `Carte ${i + 1}`,
      }),
    )
    await userEvent.click(screen.getByText('Touche la carte pour la recacher'))
  }
}

async function eliminerChloe() {
  await userEvent.click(screen.getByRole('button', { name: 'Passer au vote' }))
  await userEvent.click(
    within(screen.getByRole('list', { name: 'Désigner l’éliminé' })).getByRole('button', {
      name: 'Chloé',
    }),
  )
  // F-015 : la désignation remplace la confirmation, le rôle se révèle à la demande.
  await userEvent.click(screen.getByRole('button', { name: 'Révéler son rôle' }))
}

describe('vibrations pendant la partie', () => {
  // req: F-022.Req-6
  it('activées : 200 ms à la révélation du rôle de l’éliminé, trois fois à la fin', async () => {
    dependancesDeTest().depotJoueursMemorises.memoriser(TROIS)
    memoriserPreferences({ ...PREMIERE_VISITE, vibrations: true })
    const vibreur = fauxVibreur()
    demarrerApp({ preferencesParDefaut: PREMIERE_VISITE, vibreur })
    await lancerEtDistribuer()
    expect(vibreur.vibrer).not.toHaveBeenCalled()

    await eliminerChloe()

    expect(screen.getByRole('heading', { name: 'Élimination' })).toBeInTheDocument()
    expect(vibreur.vibrer).toHaveBeenCalledTimes(1)
    expect(vibreur.vibrer).toHaveBeenLastCalledWith(MOTIF_REVELATION)

    await userEvent.click(screen.getByRole('button', { name: 'Continuer' }))

    expect(screen.getByRole('heading', { name: 'Victoire des Civils' })).toBeInTheDocument()
    expect(vibreur.vibrer).toHaveBeenCalledTimes(2)
    expect(vibreur.vibrer).toHaveBeenLastCalledWith(MOTIF_FIN)
  })

  // req: F-022.Req-6
  it('coupées par défaut : le téléphone ne vibre pas', async () => {
    dependancesDeTest().depotJoueursMemorises.memoriser(TROIS)
    const vibreur = fauxVibreur()
    demarrerApp({ preferencesParDefaut: PREMIERE_VISITE, vibreur })
    await lancerEtDistribuer()

    await eliminerChloe()

    expect(screen.getByRole('heading', { name: 'Élimination' })).toBeInTheDocument()
    expect(vibreur.vibrer).not.toHaveBeenCalled()
  })

  // req: F-022.Req-6
  it('reprise sur l’écran d’élimination : pas de nouvelle vibration', async () => {
    dependancesDeTest().depotJoueursMemorises.memoriser(TROIS)
    memoriserPreferences({ ...PREMIERE_VISITE, vibrations: true })
    const vibreur = fauxVibreur()
    const app = demarrerApp({ preferencesParDefaut: PREMIERE_VISITE, vibreur })
    await lancerEtDistribuer()
    await eliminerChloe()
    vibreur.vibrer.mockClear()

    app.unmount()
    demarrerApp({ preferencesParDefaut: PREMIERE_VISITE, vibreur })

    expect(screen.getByRole('heading', { name: 'Élimination' })).toBeInTheDocument()
    expect(vibreur.vibrer).not.toHaveBeenCalled()
  })
})
