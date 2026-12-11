import { useCallback, useSyncExternalStore } from 'react'
import type { EtatInstallation, Installation } from '../partage/installation'

/** État d'installation (F-024), suivi en direct (`appinstalled`, invite consommée). */
export function useEtatInstallation(installation: Installation): EtatInstallation {
  return useSyncExternalStore(
    useCallback((rappel: () => void) => installation.ecouter(rappel), [installation]),
    () => installation.etat(),
  )
}
