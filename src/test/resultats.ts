import type { CampGagnant, ResultatDePartie, RoleJoueur } from '../historique'

/** Joueur de test : [nom, rôle, tour d'élimination (null = survivant)]. */
export type JoueurDeTest = [string, RoleJoueur, number | null]

/** Résultat de partie de test ; ids des joueurs `<id>-j<i>`. */
export function unResultat({
  id = 'p1',
  date = '2026-12-03T10:00:00.000Z',
  campGagnant = 'civils',
  joueurs = [
    ['Alice', 'civil', null],
    ['Bruno', 'civil', null],
    ['Chloé', 'undercover', 1],
  ],
  paire = { motCivils: 'zèbre', motUndercover: 'girafe' },
  gagnantMrWhite,
}: {
  id?: string
  date?: string
  campGagnant?: CampGagnant
  joueurs?: JoueurDeTest[]
  paire?: { motCivils: string; motUndercover: string }
  /** Nom du Mr. White qui a deviné le mot. */
  gagnantMrWhite?: string
} = {}): ResultatDePartie {
  const avecIds = joueurs.map(([nom, role, elimineAuTour], i) => ({
    id: `${id}-j${i + 1}`,
    nom,
    role,
    elimineAuTour,
  }))
  const gagnant = avecIds.find((joueur) => joueur.nom === gagnantMrWhite)
  return {
    id,
    date,
    joueurs: avecIds,
    paire,
    campGagnant,
    eliminations: avecIds.flatMap((joueur) =>
      joueur.elimineAuTour === null ? [] : [{ tour: joueur.elimineAuTour, joueurId: joueur.id }],
    ),
    ...(gagnant ? { gagnantMrWhiteId: gagnant.id } : {}),
  }
}
