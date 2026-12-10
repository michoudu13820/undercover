import type { Categorie, Niveau } from '../domain/filtreDePaires'
import { creerPaire, type PaireDeMots } from '../domain/paireDeMots'

/** Langues des banques intégrées (mêmes codes que l'interface, NF-004). */
export type LangueBanque = 'fr' | 'en'

/** Entrée du fichier de banque (ADR 004) ; étiquetage garanti par le test de structure. */
interface EntreeBanque {
  mots: [string, string]
  categorie: string
  niveau: string
}

/**
 * Banque intégrée de la langue, chargée à la demande (import dynamique : un fichier par langue,
 * hors du bundle initial, pré-caché hors ligne). Chaque paire porte sa catégorie et son niveau.
 */
export async function chargerBanqueIntegree(langue: LangueBanque = 'fr'): Promise<PaireDeMots[]> {
  const { default: paires } =
    langue === 'en' ? await import('./banque-en.json') : await import('./banque-fr.json')
  return (paires as EntreeBanque[]).map(({ mots: [a, b], categorie, niveau }) => ({
    ...creerPaire(a, b),
    categorie: categorie as Categorie,
    niveau: niveau as Niveau,
  }))
}
