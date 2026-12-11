import type { MotifVibration } from '../partage/vibreur'

/** Révélation du rôle d'un éliminé (F-022 Req-6) : une vibration de 200 ms. */
export const MOTIF_REVELATION = 200
/** Écran de fin : trois vibrations de 100 ms séparées de 100 ms. */
export const MOTIF_FIN: readonly number[] = [100, 100, 100, 100, 100]

/** Écran de jeu, vu par les vibrations : l'élimination (de qui) et la fin comptent seules. */
export type MomentDeJeu =
  { nom: 'elimination'; joueurId: string } | { nom: 'fin' } | { nom: string }

function cle(moment: MomentDeJeu): string {
  return 'joueurId' in moment ? `${moment.nom}:${moment.joueurId}` : moment.nom
}

/**
 * Motif à jouer en passant de `avant` à `apres`, ou `null`. Une seule vibration par moment de jeu :
 * rester sur le même écran ne revibre pas ; la reprise d'une partie ne passe pas par ici.
 */
export function motifDeVibration(avant: MomentDeJeu, apres: MomentDeJeu): MotifVibration | null {
  if (cle(avant) === cle(apres)) return null
  if (apres.nom === 'elimination') return MOTIF_REVELATION
  if (apres.nom === 'fin') return MOTIF_FIN
  return null
}
