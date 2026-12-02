/** Port Horloge : seule source de l'instant courant, injectée (domaine pur, tests déterministes). */
export interface Horloge {
  /** Instant courant en ISO 8601 UTC (ex. 2026-12-02T10:15:30.000Z). */
  maintenant(): string
}

/** Adaptateur navigateur, câblé dans main.tsx. */
export const horlogeSysteme: Horloge = {
  maintenant: () => new Date().toISOString(),
}
