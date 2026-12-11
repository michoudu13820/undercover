/** Motif de `navigator.vibrate` : une durée (ms), ou vibration / pause / vibration… */
export type MotifVibration = number | readonly number[]

/**
 * Port `Vibreur` (F-022 Req-6) : retour tactile. Adaptateur sur `navigator.vibrate` (Chrome et
 * Firefox Android ; absent sur Safari iOS et le desktop), câblé dans main.tsx ; inerte en test.
 * Aucun son n'est jamais émis par l'app.
 */
export interface Vibreur {
  readonly disponible: boolean
  vibrer(motif: MotifVibration): void
}

/** Sans navigateur (tests) : aucune vibration possible. */
export const vibreurInerte: Vibreur = { disponible: false, vibrer: () => {} }

export interface NavigateurVibreur {
  vibrate?: (motif: number | number[]) => boolean
}

export function creerVibreurNavigateur(navigateur: NavigateurVibreur): Vibreur {
  if (typeof navigateur.vibrate !== 'function') return vibreurInerte
  return {
    disponible: true,
    vibrer(motif) {
      try {
        navigateur.vibrate?.(typeof motif === 'number' ? motif : [...motif])
      } catch {
        // Vibration refusée (politique du navigateur, mode silencieux) : sans effet sur la partie.
      }
    },
  }
}
