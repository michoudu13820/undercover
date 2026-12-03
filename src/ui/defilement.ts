/**
 * Ramène la page en haut : chaque écran (et chaque joueur à la distribution) commence par son
 * titre et sa consigne, sur un téléphone qui vient de changer de main. Sans effet là où le
 * défilement n'existe pas (jsdom).
 */
export function remonterEnHaut(): void {
  document.scrollingElement?.scrollTo?.(0, 0)
}
