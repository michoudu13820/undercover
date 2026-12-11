import { expect, test, type Page } from '@playwright/test'

// F-021 (statistiques et titres) et F-023 (renommer / fusionner) : fiche joueur ouverte depuis le
// classement, sur un historique injecté avant le chargement de l'app.

interface JoueurInjecte {
  nom: string
  role: 'civil' | 'undercover' | 'mrWhite'
  elimineAuTour: number | null
}

/** Résultat valide (contrat `ResultatDePartie`), daté de novembre 2026 : hors soirée en cours. */
const resultat = (
  id: string,
  jour: number,
  campGagnant: 'civils' | 'infiltres',
  joueurs: JoueurInjecte[],
) => ({
  id,
  date: `2026-11-${String(jour).padStart(2, '0')}T20:00:00.000Z`,
  joueurs: joueurs.map((joueur, i) => ({ id: `${id}-${i}`, ...joueur })),
  paire: { motCivils: 'zèbre', motUndercover: 'girafe' },
  campGagnant,
  eliminations: joueurs.flatMap((joueur, i) =>
    joueur.elimineAuTour === null ? [] : [{ tour: joueur.elimineAuTour, joueurId: `${id}-${i}` }],
  ),
})

/** Écrit l'historique versionné une seule fois (un rechargement garde ce que l'app a écrit). */
async function injecterHistorique(page: Page, historique: unknown[]) {
  await page.addInitScript((donnee) => {
    if (!sessionStorage.getItem('graine')) {
      localStorage.setItem('undercover:historique', JSON.stringify({ schemaVersion: 1, donnee }))
      sessionStorage.setItem('graine', '1')
    }
  }, historique)
}

// req: F-021.Req-1
// req: F-021.Req-2
test('fiche joueur ouverte depuis le classement : statistiques et titre visibles', async ({
  page,
}) => {
  const victoireDAlice = (id: string, jour: number) =>
    resultat(id, jour, 'infiltres', [
      { nom: 'Alice', role: 'undercover', elimineAuTour: null },
      { nom: 'Bruno', role: 'civil', elimineAuTour: 2 },
      { nom: 'Chloé', role: 'civil', elimineAuTour: 3 },
    ])
  await injecterHistorique(page, [victoireDAlice('a1', 20), victoireDAlice('a2', 21)])
  await page.goto('/')

  await page.getByRole('button', { name: 'Classement' }).click()
  await page.getByRole('button', { name: 'Fiche d’Alice' }).click()

  await expect(page.getByRole('heading', { level: 1, name: 'Alice' })).toBeVisible()
  const statistiques = page.getByRole('region', { name: 'Statistiques' })
  await expect(statistiques).toContainText('Victoires en infiltré')
  await expect(statistiques).toContainText('2 (100 %)')
  await expect(statistiques).toContainText('Sur les 2 parties enregistrées sur cet appareil.')
  await expect(page.getByRole('region', { name: 'Titres' })).toContainText(
    'Maître de l’infiltration : 2 victoires en infiltré',
  )

  await page.getByRole('button', { name: 'Retour' }).click()
  await expect(page.getByRole('tablist', { name: 'Période du classement' })).toBeVisible()
})
