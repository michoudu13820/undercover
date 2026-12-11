/** Identifiant de commit git : 7 à 40 caractères hexadécimaux minuscules (sortie de git). */
const COMMIT = /^[0-9a-f]{7,40}$/

/**
 * Version de l'application (F-025 Req-1) : numéro de `package.json`, suivi du commit court du
 * build entre parenthèses ; commit absent ou invalide → numéro seul.
 */
export function formaterVersion(numero: string, commit: string | undefined): string {
  return commit && COMMIT.test(commit) ? `${numero} (${commit.slice(0, 7)})` : numero
}

/** Version de l'app en service, figée au build (`define` de `vite.config.ts`). */
export const VERSION_APP = formaterVersion(__APP_VERSION__, __APP_COMMIT__)
