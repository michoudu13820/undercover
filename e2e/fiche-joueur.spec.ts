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

// req: F-023.Req-3
// req: F-023.Req-4
// req: F-023.Req-5
test('fusion de « Max » avec « Maxime » confirmée : une ligne au classement, historique réécrit', async ({
  page,
}) => {
  await injecterHistorique(page, [
    resultat('x1', 20, 'civils', [
      { nom: 'Max', role: 'civil', elimineAuTour: null },
      { nom: 'Bruno', role: 'undercover', elimineAuTour: 1 },
    ]),
    resultat('x2', 21, 'civils', [
      { nom: 'Maxime', role: 'civil', elimineAuTour: null },
      { nom: 'Bruno', role: 'undercover', elimineAuTour: 1 },
    ]),
  ])
  await page.goto('/')

  await page.getByRole('button', { name: 'Classement' }).click()
  await page.getByRole('button', { name: 'Fiche de Max', exact: true }).click()
  await page.getByRole('button', { name: 'Fusionner avec…' }).click()
  await page
    .getByRole('list', { name: 'Fusionner Max avec…' })
    .getByRole('button', { name: /^Maxime/ })
    .click()
  const confirmation = page.getByRole('alertdialog')
  await expect(confirmation).toContainText('Les parties de Max seront comptées pour Maxime.')
  await expect(confirmation).toContainText('1 partie sera modifiée.')
  await confirmation.getByRole('button', { name: 'Oui' }).click()

  await expect(page.getByRole('heading', { level: 1, name: 'Maxime' })).toBeVisible()
  await expect(page.getByRole('status')).toHaveText('1 partie mise à jour.')
  await page.getByRole('button', { name: 'Retour' }).click()
  await page.getByRole('tab', { name: 'Depuis toujours' }).click()
  const lignes = page.getByRole('list', { name: 'Classement des joueurs' }).getByRole('listitem')
  await expect(lignes).toHaveCount(2)
  await expect(lignes.first()).toContainText('Maxime')
  await expect(lignes.first()).toContainText('2 parties')

  // Après rechargement, l'historique garde les noms réécrits.
  await page.reload()
  await page.getByRole('button', { name: 'Historique' }).click()
  const parties = page.getByRole('list', { name: 'Parties jouées' }).getByRole('button')
  await expect(parties).toHaveCount(2)
  await parties.last().click()
  const joueurs = page.getByRole('list', { name: 'Joueurs et rôles' })
  await expect(joueurs).toContainText('Maxime')
  await expect(joueurs).not.toContainText(/\bMax\b/)
})
