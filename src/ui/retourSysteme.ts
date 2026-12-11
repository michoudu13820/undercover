import { createContext, useContext } from 'react'

/**
 * Couche modale fermée par le retour du système (F-024 Req-2, feuilles de consigne) : l'app
 * pousse une entrée d'historique à l'ouverture ; le retour du système ferme la couche au lieu de
 * changer d'écran, et une fermeture par l'app consomme l'entrée sans effet.
 */
export interface RetourSysteme {
  /** `fermer` est appelé si le retour du système ferme la couche. */
  ouvrirCouche(fermer: () => void): void
  /** Couche fermée par l'app (bouton, Échap). */
  fermerCouche(): void
}

/** Hors de l'app (composant rendu seul) : l'historique du navigateur n'est pas touché. */
export const ContexteRetourSysteme = createContext<RetourSysteme>({
  ouvrirCouche: () => {},
  fermerCouche: () => {},
})

export const useRetourSysteme = () => useContext(ContexteRetourSysteme)
