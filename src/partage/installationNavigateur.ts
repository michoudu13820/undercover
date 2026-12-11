import type { EtatInstallation, Installation } from './installation'

/** Sous-ensemble de `window` utilisé (injecté : testable sans navigateur). */
export interface FenetreInstallation {
  addEventListener(
    type: 'beforeinstallprompt' | 'appinstalled',
    ecouteur: (evenement: Event) => void,
  ): void
  matchMedia?: (requete: string) => { matches: boolean }
  navigator: { userAgent: string; maxTouchPoints?: number; standalone?: boolean }
}

/** `BeforeInstallPromptEvent` (Chromium) : absent des types du DOM. */
interface EvenementInvite extends Event {
  prompt(): Promise<unknown>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

/**
 * Consigne selon l'agent utilisateur, lu localement et jamais enregistré ; détection minimale,
 * qui ne sert qu'à choisir le texte (F-024, Pièges). iPad en « site de bureau » : macOS tactile.
 */
function consigne({
  userAgent,
  maxTouchPoints = 0,
}: FenetreInstallation['navigator']): EtatInstallation {
  if (/iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1)) {
    return 'consigneIos'
  }
  if (/Android/.test(userAgent) && /Firefox\//.test(userAgent)) return 'consigneFirefox'
  return 'consigneGenerique'
}

/**
 * Adaptateur du port `Installation` : à créer au démarrage, avant le rendu, pour capter
 * `beforeinstallprompt` (son `preventDefault()` garde l'événement, utilisable une seule fois).
 */
export function creerInstallationNavigateur(fenetre: FenetreInstallation): Installation {
  const ecouteurs = new Set<() => void>()
  const prevenir = () => ecouteurs.forEach((rappel) => rappel())
  let invite: EvenementInvite | null = null
  let installee = false
  let enCours: Promise<void> | null = null

  fenetre.addEventListener('beforeinstallprompt', (evenement) => {
    evenement.preventDefault()
    invite = evenement as EvenementInvite
    prevenir()
  })
  fenetre.addEventListener('appinstalled', () => {
    installee = true
    invite = null
    prevenir()
  })

  const standalone = () =>
    fenetre.matchMedia?.('(display-mode: standalone)').matches === true ||
    fenetre.navigator.standalone === true

  async function ouvrirInvite(evenement: EvenementInvite) {
    try {
      await evenement.prompt()
      const { outcome } = await evenement.userChoice
      if (outcome === 'accepted') installee = true
    } catch {
      // Invite déjà utilisée ou refusée par le navigateur : la consigne prend le relais.
    }
    invite = null
    enCours = null
    prevenir()
  }

  return {
    etat() {
      if (installee || standalone()) return 'installee'
      if (invite) return 'invite'
      return consigne(fenetre.navigator)
    },
    ecouter(rappel) {
      ecouteurs.add(rappel)
      return () => {
        ecouteurs.delete(rappel)
      }
    },
    demanderInstallation() {
      if (!enCours && invite) enCours = ouvrirInvite(invite)
      return enCours ?? Promise.resolve()
    },
  }
}
