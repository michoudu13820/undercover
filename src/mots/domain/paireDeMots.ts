import type { Categorie, Niveau } from './filtreDePaires'

/** Deux mots proches, non ordonnés (docs/CONTEXT.md « Paire de mots »). */
export interface PaireDeMots {
  /** Identifiant stable : 2 mots normalisés, triés, joints par "|" (ARCHITECTURE.md). */
  id: string
  mots: readonly [string, string]
  /** Banque intégrée seulement (ADR 004) ; absente sur les paires perso (non classées). */
  categorie?: Categorie
  niveau?: Niveau
}

/** Minuscules, sans accents, espaces de bord retirés, espaces internes réduits à un. */
export function normaliserMot(mot: string): string {
  return mot
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ')
}

export function identifiantPaire(motA: string, motB: string): string {
  return [normaliserMot(motA), normaliserMot(motB)].sort().join('|')
}

export function creerPaire(motA: string, motB: string): PaireDeMots {
  return { id: identifiantPaire(motA, motB), mots: [motA.trim(), motB.trim()] }
}
