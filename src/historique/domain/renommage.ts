import { cleDeJoueur } from './cleDeJoueur'
import type { ListeDeJoueursMemorisee } from './listeDeJoueursMemorisee'
import type { Historique } from './resultatDePartie'

/** Issue d'une réécriture (ADR 003) : historique réécrit, ou refus sans rien changer. */
export type Reecriture =
  | { ok: true; historique: Historique; modifiees: number }
  /** Les deux joueurs ont joué ensemble : `date` de leur première partie commune. */
  | { ok: false; raison: 'memePartie'; date: string }

/**
 * Renomme le joueur de clé `cleSource` en `nouveauNom` (déjà validé et normalisé) dans toutes les
 * parties (F-023 Req-2). Vers la clé d'un autre joueur, c'est une fusion (Req-3) : refusée si les
 * deux ont joué une même partie. Identifiants jamais modifiés ; parties sans changement gardées
 * telles quelles ; `modifiees` compte les parties dont un nom change.
 */
export function renommerJoueur(
  historique: Historique,
  cleSource: string,
  nouveauNom: string,
): Reecriture {
  const cleCible = cleDeJoueur(nouveauNom)
  if (cleCible !== cleSource) {
    const commune = historique.find(
      (resultat) =>
        resultat.joueurs.some((j) => cleDeJoueur(j.nom) === cleSource) &&
        resultat.joueurs.some((j) => cleDeJoueur(j.nom) === cleCible),
    )
    if (commune) return { ok: false, raison: 'memePartie', date: commune.date }
  }
  let modifiees = 0
  const reecrit = historique.map((resultat) => {
    const change = resultat.joueurs.some(
      (j) => cleDeJoueur(j.nom) === cleSource && j.nom !== nouveauNom,
    )
    if (!change) return resultat
    modifiees += 1
    return {
      ...resultat,
      joueurs: resultat.joueurs.map((j) =>
        cleDeJoueur(j.nom) === cleSource ? { ...j, nom: nouveauNom } : j,
      ),
    }
  })
  return { ok: true, historique: modifiees === 0 ? historique : reecrit, modifiees }
}

/**
 * Même réécriture dans la liste des joueurs mémorisés : le joueur prend le nouveau nom ; si la
 * cible y figure déjà, la source est retirée et la cible prend le nom gardé à sa place (une seule
 * entrée par clé) ; l'ordre des autres est gardé.
 */
export function renommerDansLaListe(
  liste: ListeDeJoueursMemorisee,
  cleSource: string,
  nouveauNom: string,
): ListeDeJoueursMemorisee {
  const cleCible = cleDeJoueur(nouveauNom)
  const concernes = (nom: string) => [cleSource, cleCible].includes(cleDeJoueur(nom))
  if (!liste.some((nom) => cleDeJoueur(nom) === cleSource)) return liste
  const cibleDejaLa = cleCible !== cleSource && liste.some((nom) => cleDeJoueur(nom) === cleCible)
  return liste.flatMap((nom) => {
    if (!concernes(nom)) return [nom]
    if (cibleDejaLa && cleDeJoueur(nom) === cleSource) return []
    return [nouveauNom]
  })
}
