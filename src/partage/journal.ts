/** Identifiant de corrélation hors partie (ARCHITECTURE.md, « Journal »). */
export const CORRELATION_HORS_PARTIE = 'app'

/** Entrée d'erreur : opération, objet (sans donnée personnelle), cause d'origine, corrélation. */
export interface EntreeJournal {
  operation: string
  objet: string
  cause: unknown
  correlation: string
}

/** Port Journal. */
export interface Journal {
  erreur(entree: EntreeJournal): void
}

/** Adaptateur console, câblé dans main.tsx. */
export function creerJournalConsole(sortie: Pick<Console, 'error'>): Journal {
  return {
    erreur({ operation, objet, cause, correlation }) {
      const message = `[${operation}] objet=${objet} correlation=${correlation}`
      sortie.error(message, new Error(message, { cause }))
    },
  }
}
