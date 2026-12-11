import { LANGUES, type Langue } from '../i18n/catalogues'
import type {
  DefinitionCle,
  ResultatEcriture,
  StockageCleValeur,
} from '../partage/stockage/stockageVersionne'

/** Thème choisi (F-022 Req-3) : « systeme » suit `prefers-color-scheme`. */
export type Theme = 'clair' | 'sombre' | 'systeme'
/** Thème réellement affiché. */
export type ThemeAffiche = 'clair' | 'sombre'
/** Crans de taille du texte (F-022 Req-4) : 100, 115 et 130 % de la taille du téléphone. */
export type TailleTexte = 'normale' | 'grande' | 'tresGrande'
/** Animations (F-022 Req-5) : comme le système, ou réduites quel que soit le système. */
export type Animations = 'systeme' | 'reduites'

export const THEMES: readonly Theme[] = ['clair', 'sombre', 'systeme']
export const TAILLES_TEXTE: readonly TailleTexte[] = ['normale', 'grande', 'tresGrande']
export const ANIMATIONS: readonly Animations[] = ['systeme', 'reduites']

/** Préférences de l'appareil (`undercover:preferences`), hors sauvegarde (NF-005). */
export interface Preferences {
  langue: Langue
  theme: Theme
  tailleTexte: TailleTexte
  animations: Animations
  vibrations: boolean
}

/** Forme mémorisée : les champs de F-022 sont facultatifs (absents = défauts, sans schemaVersion). */
type PreferencesMemorisees = Pick<Preferences, 'langue' | 'theme'> & {
  tailleTexte?: unknown
  animations?: unknown
  vibrations?: unknown
}

function estPreferences(valeur: unknown): valeur is PreferencesMemorisees {
  if (typeof valeur !== 'object' || valeur === null) return false
  const { langue, theme } = valeur as { langue?: unknown; theme?: unknown }
  return LANGUES.includes(langue as Langue) && THEMES.includes(theme as Theme)
}

const definitionPreferences: DefinitionCle<PreferencesMemorisees> = {
  cle: 'preferences',
  garde: estPreferences,
}

/** Valeur gardée si elle est dans sa liste, sinon le défaut (F-022, « valeur inconnue → défaut »). */
function dansLaListe<T>(valeur: unknown, liste: readonly T[], defaut: T): T {
  return liste.includes(valeur as T) ? (valeur as T) : defaut
}

export function lirePreferences(stockage: StockageCleValeur, parDefaut: Preferences): Preferences {
  const lecture = stockage.lire(definitionPreferences)
  if (lecture.statut !== 'present') return parDefaut
  const { langue, theme, tailleTexte, animations, vibrations } = lecture.donnee
  return {
    langue,
    theme,
    tailleTexte: dansLaListe(tailleTexte, TAILLES_TEXTE, 'normale'),
    animations: dansLaListe(animations, ANIMATIONS, 'systeme'),
    vibrations: vibrations === true,
  }
}

export function ecrirePreferences(
  stockage: StockageCleValeur,
  preferences: Preferences,
): ResultatEcriture {
  return stockage.ecrire(definitionPreferences, preferences)
}

/** Thème affiché : le choix explicite, ou celui du système (clair s'il ne dit rien). */
export function themeAffiche(theme: Theme, systemeSombre: boolean): ThemeAffiche {
  if (theme !== 'systeme') return theme
  return systemeSombre ? 'sombre' : 'clair'
}

/** Bascule de la topbar : l'inverse du thème affiché, toujours explicite (F-022 Req-3). */
export function themeBascule(theme: Theme, systemeSombre: boolean): ThemeAffiche {
  return themeAffiche(theme, systemeSombre) === 'sombre' ? 'clair' : 'sombre'
}
