import { themeAffiche, type Preferences } from './preferences'

/** theme-color : --color-accent clair (comme index.html), --color-surface sombre. */
const COULEUR_BARRE_CLAIRE = '#0071e3'
const COULEUR_BARRE_SOMBRE = '#1c1c1e'

/**
 * Préférences d'affichage posées sur `<html>` (F-022) : `data-theme` (thème affiché),
 * `data-taille-texte`, `data-animations`, et couleur de la barre du navigateur. Appelée par
 * main.tsx avant le premier rendu (pas de flash d'un autre thème ou d'une autre taille), puis par
 * l'app à chaque changement.
 */
export function appliquerPreferences(
  document: Document,
  preferences: Preferences,
  systemeSombre: boolean,
): void {
  const sombre = themeAffiche(preferences.theme, systemeSombre) === 'sombre'
  const racine = document.documentElement
  racine.dataset.theme = sombre ? 'dark' : 'light'
  racine.dataset.tailleTexte = preferences.tailleTexte
  racine.dataset.animations = preferences.animations
  // Barre du navigateur dans la couleur du thème (constat 25) : bleu de marque, ou surface sombre.
  let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
  if (!meta) {
    meta = document.createElement('meta')
    meta.name = 'theme-color'
    document.head.append(meta)
  }
  meta.content = sombre ? COULEUR_BARRE_SOMBRE : COULEUR_BARRE_CLAIRE
}
