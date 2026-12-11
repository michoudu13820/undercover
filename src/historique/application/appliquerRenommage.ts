import { CORRELATION_HORS_PARTIE, type Journal } from '../../partage/journal'
import { renommerDansLaListe, renommerJoueur } from '../domain/renommage'
import { estHistorique } from '../domain/resultatDePartie'
import type { DepotHistorique } from '../infrastructure/depotHistorique'
import type { DepotJoueursMemorises } from '../infrastructure/depotJoueursMemorises'

export interface DependancesRenommage {
  historique: DepotHistorique
  joueursMemorises: DepotJoueursMemorises
  journal: Journal
}

export type IssueRenommage =
  /** `listeEnregistree` faux : historique réécrit, liste mémorisée inchangée (non bloquant). */
  | { ok: true; modifiees: number; listeEnregistree: boolean }
  | { ok: false; raison: 'memePartie'; date: string }
  /** Historique refusé par le stockage : rien n'est modifié. */
  | { ok: false; raison: 'quota' | 'autre' }

/**
 * Cas d'usage « renommer / fusionner un joueur » (F-023, ADR 003) : lit l'historique, le réécrit
 * et l'écrit en une seule écriture (tout ou rien), après la garde ; puis la liste mémorisée. Une
 * fusion est un renommage vers le nom gardé de la cible. Journal sans aucun nom (RG-9).
 */
export function appliquerRenommage(
  cleSource: string,
  nouveauNom: string,
  { historique, joueursMemorises, journal }: DependancesRenommage,
): IssueRenommage {
  const reecriture = renommerJoueur(historique.lire(), cleSource, nouveauNom)
  if (!reecriture.ok) return reecriture
  const { modifiees } = reecriture
  if (modifiees === 0) return { ok: true, modifiees, listeEnregistree: true }

  const ecriture = estHistorique(reecriture.historique)
    ? historique.enregistrer(reecriture.historique)
    : ({
        ok: false,
        raison: 'autre',
        cause: new TypeError('historique réécrit non conforme'),
      } as const)
  if (!ecriture.ok) {
    journal.erreur({
      operation: 'historique.renommerJoueur',
      objet: 'historique',
      cause: ecriture.cause,
      correlation: CORRELATION_HORS_PARTIE,
    })
    return { ok: false, raison: ecriture.raison }
  }

  const liste = joueursMemorises.lire()
  const listeSuivante = renommerDansLaListe(liste, cleSource, nouveauNom)
  if (listeSuivante === liste) return { ok: true, modifiees, listeEnregistree: true }
  const ecritureListe = joueursMemorises.memoriser(listeSuivante)
  if (!ecritureListe.ok) {
    journal.erreur({
      operation: 'joueurs.renommerMemorises',
      objet: 'joueursMemorises',
      cause: ecritureListe.cause,
      correlation: CORRELATION_HORS_PARTIE,
    })
  }
  return { ok: true, modifiees, listeEnregistree: ecritureListe.ok }
}
