import { creerPaire, normaliserMot, type PaireDeMots } from './paireDeMots'

/** F-002 Req-1 : bornes des paires perso (stockage local, ~5 Mo). */
export const MAX_PAIRES_PERSO = 500
export const NB_MAX_CARACTERES_MOT = 30

export type ErreurPairePerso = 'vide' | 'tropLong' | 'identiques' | 'dejaPresente' | 'limite'

export type ResultatAjoutPaire =
  { ok: true; paires: PaireDeMots[] } | { ok: false; erreur: ErreurPairePerso }

/** Espaces de bord retirés, espaces internes réduits ; casse et accents gardés. */
const nettoyer = (mot: string) => mot.trim().replace(/\s+/g, ' ')
const longueur = (mot: string) => Array.from(mot.normalize('NFC')).length

/** Ajoute une paire en tête (F-002 Req-1) ; refus typé sinon, liste inchangée. */
export function ajouterPairePerso(
  paires: readonly PaireDeMots[],
  motA: string,
  motB: string,
): ResultatAjoutPaire {
  const [a, b] = [nettoyer(motA), nettoyer(motB)]
  if (a === '' || b === '') return { ok: false, erreur: 'vide' }
  if (longueur(a) > NB_MAX_CARACTERES_MOT || longueur(b) > NB_MAX_CARACTERES_MOT) {
    return { ok: false, erreur: 'tropLong' }
  }
  if (normaliserMot(a) === normaliserMot(b)) return { ok: false, erreur: 'identiques' }
  const paire = creerPaire(a, b)
  if (paires.some((existante) => existante.id === paire.id)) {
    return { ok: false, erreur: 'dejaPresente' }
  }
  if (paires.length >= MAX_PAIRES_PERSO) return { ok: false, erreur: 'limite' }
  return { ok: true, paires: [paire, ...paires] }
}

export type ChampPairePerso = 'motA' | 'motB'

/** Champs en cause dans un refus d'ajout (A11Y-012) ; aucun pour un refus qui tient à la liste. */
export function champsEnFaute(
  erreur: ErreurPairePerso,
  motA: string,
  motB: string,
): ChampPairePerso[] {
  const mots: [ChampPairePerso, string][] = [
    ['motA', nettoyer(motA)],
    ['motB', nettoyer(motB)],
  ]
  switch (erreur) {
    case 'vide':
      return mots.filter(([, mot]) => mot === '').map(([champ]) => champ)
    case 'tropLong':
      return mots.filter(([, mot]) => longueur(mot) > NB_MAX_CARACTERES_MOT).map(([champ]) => champ)
    case 'identiques':
    case 'dejaPresente':
      return ['motA', 'motB']
    case 'limite':
      return []
  }
}

export function retirerPairePerso(paires: readonly PaireDeMots[], id: string): PaireDeMots[] {
  return paires.filter((paire) => paire.id !== id)
}

/** Candidates du tirage (F-002 Req-3) : banque puis paires perso, un identifiant une seule fois. */
export function fusionnerCandidates(
  banque: readonly PaireDeMots[],
  perso: readonly PaireDeMots[],
): PaireDeMots[] {
  const vus = new Set(banque.map((paire) => paire.id))
  return [...banque, ...perso.filter((paire) => !vus.has(paire.id) && vus.add(paire.id))]
}

const estPaire = (v: unknown): v is PaireDeMots => {
  if (typeof v !== 'object' || v === null) return false
  const { id, mots } = v as Record<string, unknown>
  return (
    typeof id === 'string' &&
    Array.isArray(mots) &&
    mots.length === 2 &&
    mots.every((mot) => typeof mot === 'string')
  )
}

/** Garde écrite à la main (ARCHITECTURE.md, « Validation du stockage »). */
export function estListePairesPerso(valeur: unknown): valeur is PaireDeMots[] {
  return Array.isArray(valeur) && valeur.every(estPaire)
}
