/**
 * Port `ThemeSysteme` (F-022 Req-3) : le système demande-t-il le thème sombre, et quand cela
 * change-t-il ? Adaptateur sur `matchMedia('(prefers-color-scheme: dark)')`, câblé dans main.tsx ;
 * inerte en test (système clair).
 */
export interface ThemeSysteme {
  sombre(): boolean
  /** Appelle `rappel` à chaque changement du système ; rend la fonction qui cesse d'écouter. */
  ecouter(rappel: () => void): () => void
}

/** Sans navigateur (tests) : système clair, jamais de changement. */
export const themeSystemeInerte: ThemeSysteme = {
  sombre: () => false,
  ecouter: () => () => {},
}

interface RequeteMedia {
  matches: boolean
  addEventListener(type: 'change', ecouteur: () => void): void
  removeEventListener(type: 'change', ecouteur: () => void): void
}

/** Fenêtre réduite à ce que l'adaptateur lit ; `matchMedia` absent = navigateur qui ne dit rien. */
export interface FenetreThemeSysteme {
  matchMedia?: (requete: string) => RequeteMedia
}

export function creerThemeSystemeNavigateur(fenetre: FenetreThemeSysteme): ThemeSysteme {
  const requete = fenetre.matchMedia?.('(prefers-color-scheme: dark)')
  if (!requete) return themeSystemeInerte
  return {
    sombre: () => requete.matches,
    ecouter(rappel) {
      const ecouteur = () => rappel()
      requete.addEventListener('change', ecouteur)
      return () => requete.removeEventListener('change', ecouteur)
    },
  }
}
