/** Rôle secret d'un joueur (docs/CONTEXT.md). */
export type Role = 'civil' | 'undercover' | 'mrWhite'

export const ROLES: readonly Role[] = ['civil', 'undercover', 'mrWhite']

/** Joueur d'une partie lancée (F-001, « Modèles »). */
export interface Joueur {
  id: string
  nom: string
  role: Role
  elimine: boolean
}
