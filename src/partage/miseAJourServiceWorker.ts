import type { MiseAJourApp } from './miseAJour'

/** Options de `registerSW` (virtual:pwa-register) utilisées ici. */
export interface OptionsEnregistrement {
  onNeedRefresh?: () => void
  onRegisteredSW?: (url: string, enregistrement: ServiceWorkerRegistration | undefined) => void
}

/** `registerSW` : rend la fonction qui active la version en attente (et recharge si `true`). */
export type Enregistrer = (options: OptionsEnregistrement) => (recharger?: boolean) => Promise<void>

/**
 * Adaptateur du port `MiseAJourApp` sur le service worker (NF-002 Req-3, F-005) : une version en
 * attente est signalée à l'app, qui choisit le moment de l'appliquer. Une nouvelle version est
 * recherchée à l'ouverture et à chaque retour au premier plan.
 */
export function creerMiseAJourServiceWorker(enregistrer: Enregistrer): MiseAJourApp {
  const ecouteurs = new Set<() => void>()
  let versionPrete = false
  const activer = enregistrer({
    onNeedRefresh() {
      versionPrete = true
      ecouteurs.forEach((rappel) => rappel())
    },
    onRegisteredSW(_url, enregistrement) {
      if (!enregistrement) return
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') void enregistrement.update()
      })
    },
  })
  return {
    ecouter(rappel) {
      ecouteurs.add(rappel)
      if (versionPrete) rappel()
      return () => {
        ecouteurs.delete(rappel)
      }
    },
    appliquer: () => void activer(true),
  }
}
