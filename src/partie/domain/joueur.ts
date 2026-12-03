/** Rôle secret, porté par une carte (docs/CONTEXT.md). */
export type Role = 'civil' | 'undercover' | 'mrWhite'

export const ROLES: readonly Role[] = ['civil', 'undercover', 'mrWhite']

/** Joueur d'une partie lancée ; son rôle est celui de la carte qu'il a choisie (F-001 Req-4). */
export interface Joueur {
  id: string
  nom: string
  elimine: boolean
}
