/**
 * Port `Installation` (F-024 Req-1, Req-2) : l'app est-elle installée, et comment l'installer ici ?
 * `invite` : l'invite native du navigateur est disponible (`beforeinstallprompt`) ; les consignes
 * disent quoi faire dans le menu du navigateur. Adaptateur navigateur câblé dans main.tsx ; inerte
 * en test.
 */
export type EtatInstallation =
  'installee' | 'invite' | 'consigneIos' | 'consigneFirefox' | 'consigneGenerique'

export interface Installation {
  etat(): EtatInstallation
  /** Appelle `rappel` à chaque changement d'état ; rend la fonction qui cesse d'écouter. */
  ecouter(rappel: () => void): () => void
  /** Ouvre l'invite native si elle est disponible (une seule à la fois) ; ne rejette jamais. */
  demanderInstallation(): Promise<void>
}

/** Sans navigateur (tests) : jamais installée, aucune invite native, consigne générique. */
export const installationInerte: Installation = {
  etat: () => 'consigneGenerique',
  ecouter: () => () => {},
  demanderInstallation: async () => {},
}
