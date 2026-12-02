/** Port Aleatoire : seule source de hasard, injectée (domaine pur, tests déterministes). */
export interface Aleatoire {
  /** Nombre pseudo-aléatoire dans [0, 1). */
  suivant(): number
}

/** Adaptateur navigateur, câblé dans main.tsx. */
export const aleatoireNavigateur: Aleatoire = {
  suivant: () => Math.random(),
}
