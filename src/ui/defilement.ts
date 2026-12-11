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
 * sous `prefers-reduced-motion: reduce`, avec les animations « Réduites » des réglages (F-022) ou
 * si `immediat` est demandé (focus clavier : visible tout de suite, WCAG 2.4.11).
 * Rend `true` s'il a défilé. Sans effet là où la mise en page n'existe pas (jsdom).
 */
export function amenerAuDessusDe(
  cible: Element | null,
  barre: Element | null,
  { immediat = false }: { immediat?: boolean } = {},
): boolean {
  if (!cible || !barre) return false
  const depassement = cible.getBoundingClientRect().bottom - barre.getBoundingClientRect().top
  if (depassement <= 0) return false
  const sansAnimation =
    immediat ||
    document.documentElement.dataset.animations === 'reduites' ||
    (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
  window.scrollBy?.({ top: depassement + 8, behavior: sansAnimation ? 'auto' : 'smooth' })
  return true
}
