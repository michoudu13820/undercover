import { describe, expect, it, vi } from 'vitest'
import { creerInstallationNavigateur, type FenetreInstallation } from './installationNavigateur'

const UA = {
  chromeAndroid:
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
  iphone:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
  chromeIos:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.0.0 Mobile/15E148 Safari/604.1',
  macos:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15',
  firefoxAndroid: 'Mozilla/5.0 (Android 14; Mobile; rv:132.0) Gecko/132.0 Firefox/132.0',
  firefoxDesktop:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:132.0) Gecko/20100101 Firefox/132.0',
}

interface OptionsFenetre {
  userAgent?: string
  maxTouchPoints?: number
  standalone?: boolean
  displayModeStandalone?: boolean
}

function fausseFenetre({
  userAgent = UA.chromeAndroid,
  maxTouchPoints = 0,
  standalone,
  displayModeStandalone = false,
}: OptionsFenetre = {}) {
  const cible = new EventTarget()
  const fenetre: FenetreInstallation = {
    addEventListener: (type, ecouteur) => cible.addEventListener(type, ecouteur),
    matchMedia: (requete) => ({
      matches: requete === '(display-mode: standalone)' && displayModeStandalone,
    }),
    navigator: { userAgent, maxTouchPoints, standalone },
  }
  return { fenetre, cible }
}

/** Événement `beforeinstallprompt` simulé ; `choix` : réponse de l'utilisateur à l'invite. */
function evenementInvite(choix: 'accepted' | 'dismissed') {
  let repondre: (reponse: { outcome: typeof choix }) => void = () => {}
  const userChoice = new Promise<{ outcome: typeof choix }>((resoudre) => (repondre = resoudre))
  const evenement = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
    prompt: vi.fn(async () => repondre({ outcome: choix })),
    userChoice,
  })
  return evenement
}

describe('installation de l’app (adaptateur navigateur)', () => {
  // req: F-024.Req-1
  it('mode standalone ou navigator.standalone (iOS) : installée', () => {
    expect(
      creerInstallationNavigateur(fausseFenetre({ displayModeStandalone: true }).fenetre).etat(),
    ).toBe('installee')
    expect(
      creerInstallationNavigateur(
        fausseFenetre({ userAgent: UA.iphone, standalone: true }).fenetre,
      ).etat(),
    ).toBe('installee')
  })

  // req: F-024.Req-2
  it.each([
    ['Safari iPhone', { userAgent: UA.iphone }, 'consigneIos'],
    ['Chrome iOS', { userAgent: UA.chromeIos }, 'consigneIos'],
    [
      'iPad en site de bureau (macOS tactile)',
      { userAgent: UA.macos, maxTouchPoints: 5 },
      'consigneIos',
    ],
    ['Safari macOS', { userAgent: UA.macos }, 'consigneGenerique'],
    ['Firefox Android', { userAgent: UA.firefoxAndroid }, 'consigneFirefox'],
    ['Firefox desktop', { userAgent: UA.firefoxDesktop }, 'consigneGenerique'],
    ['Chromium sans invite émise', { userAgent: UA.chromeAndroid }, 'consigneGenerique'],
  ] as const)('%s : %s', (_cas, options, attendu) => {
    expect(creerInstallationNavigateur(fausseFenetre(options).fenetre).etat()).toBe(attendu)
  })

  // req: F-024.Req-1
  // req: F-024.Req-2
  it('événement capté au démarrage (preventDefault) : invite disponible, écouteurs prévenus', () => {
    const { fenetre, cible } = fausseFenetre()
    const installation = creerInstallationNavigateur(fenetre)
    const rappel = vi.fn()
    installation.ecouter(rappel)
    const evenement = evenementInvite('accepted')

    cible.dispatchEvent(evenement)

    expect(evenement.defaultPrevented).toBe(true)
    expect(installation.etat()).toBe('invite')
    expect(rappel).toHaveBeenCalled()
  })

  // req: F-024.Req-2
  it('invite acceptée : installée', async () => {
    const { fenetre, cible } = fausseFenetre()
    const installation = creerInstallationNavigateur(fenetre)
    const evenement = evenementInvite('accepted')
    cible.dispatchEvent(evenement)

    await installation.demanderInstallation()

    expect(evenement.prompt).toHaveBeenCalledTimes(1)
    expect(installation.etat()).toBe('installee')
  })

  // req: F-024.Req-2
  it('invite refusée : l’événement est consommé, consigne générique ensuite (jamais inerte)', async () => {
    const { fenetre, cible } = fausseFenetre()
    const installation = creerInstallationNavigateur(fenetre)
    const evenement = evenementInvite('dismissed')
    cible.dispatchEvent(evenement)

    await installation.demanderInstallation()
    await installation.demanderInstallation()

    expect(evenement.prompt).toHaveBeenCalledTimes(1)
    expect(installation.etat()).toBe('consigneGenerique')
  })

  // req: F-024.Req-2
  it('appuis répétés pendant l’invite : une seule invite ouverte', async () => {
    const { fenetre, cible } = fausseFenetre()
    const installation = creerInstallationNavigateur(fenetre)
    const evenement = evenementInvite('dismissed')
    cible.dispatchEvent(evenement)

    await Promise.all([
      installation.demanderInstallation(),
      installation.demanderInstallation(),
      installation.demanderInstallation(),
    ])

    expect(evenement.prompt).toHaveBeenCalledTimes(1)
  })

  // req: F-024.Req-2
  it('invite en échec (déjà utilisée) : consigne générique, sans erreur propagée', async () => {
    const { fenetre, cible } = fausseFenetre()
    const installation = creerInstallationNavigateur(fenetre)
    const evenement = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
      prompt: vi.fn(async () => Promise.reject(new DOMException('déjà utilisée'))),
      userChoice: new Promise(() => {}),
    })
    cible.dispatchEvent(evenement)

    await expect(installation.demanderInstallation()).resolves.toBeUndefined()

    expect(installation.etat()).toBe('consigneGenerique')
  })

  // req: F-024.Req-1
  it('appinstalled : installée sans recharger, écouteurs prévenus ; écoute arrêtée ensuite', () => {
    const { fenetre, cible } = fausseFenetre()
    const installation = creerInstallationNavigateur(fenetre)
    const rappel = vi.fn()
    const arreter = installation.ecouter(rappel)
    cible.dispatchEvent(evenementInvite('accepted'))

    cible.dispatchEvent(new Event('appinstalled'))

    expect(installation.etat()).toBe('installee')
    expect(rappel).toHaveBeenCalledTimes(2)
    arreter()
    cible.dispatchEvent(evenementInvite('accepted'))
    expect(rappel).toHaveBeenCalledTimes(2)
  })

  // req: F-024.Req-2
  it('sans invite : demanderInstallation ne fait rien', async () => {
    const installation = creerInstallationNavigateur(
      fausseFenetre({ userAgent: UA.iphone }).fenetre,
    )

    await expect(installation.demanderInstallation()).resolves.toBeUndefined()
    expect(installation.etat()).toBe('consigneIos')
  })
})
