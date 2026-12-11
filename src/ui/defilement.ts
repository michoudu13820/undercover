/**
 * Ramène la page en haut : chaque écran (et chaque joueur à la distribution) commence par son
 * titre et sa consigne, sur un téléphone qui vient de changer de main. Sans effet là où le
 * défilement n'existe pas (jsdom).
 */
export function remonterEnHaut(): void {
  document.scrollingElement?.scrollTo?.(0, 0)
}

/**
 * Fait défiler la page juste assez pour que `cible` apparaisse au-dessus de `barre` (barre
 * d'actions fixe en bas de l'écran), sans bouger si elle est déjà visible. Défilement doux, sauf
 * sous `prefers-reduced-motion: reduce` ou avec les animations « Réduites » des réglages (F-022).
 * Sans effet là où la mise en page n'existe pas (jsdom).
 */
export function amenerAuDessusDe(cible: Element | null, barre: Element | null): void {
  if (!cible || !barre) return
  const depassement = cible.getBoundingClientRect().bottom - barre.getBoundingClientRect().top
  if (depassement <= 0) return
  const reduit =
    document.documentElement.dataset.animations === 'reduites' ||
    (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
  window.scrollBy?.({ top: depassement + 8, behavior: reduit ? 'auto' : 'smooth' })
}
