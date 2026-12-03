/**
 * Port `MiseAJourApp` (NF-002 Req-3, F-005) : le service worker signale une nouvelle version en
 * attente ; l'application décide quand l'appliquer (sur l'accueil seulement). Adaptateur
 * `virtual:pwa-register` câblé dans main.tsx ; faux en test.
 */
export interface MiseAJourApp {
  /** Appelle `rappel` quand une nouvelle version est prête ; rend la fonction qui cesse d'écouter. */
  ecouter(rappel: () => void): () => void
  /** Active la nouvelle version et recharge la page. */
  appliquer(): void
}

/** Sans service worker (développement, tests) : aucune version n'arrive jamais. */
export const miseAJourInerte: MiseAJourApp = {
  ecouter: () => () => {},
  appliquer: () => {},
}
