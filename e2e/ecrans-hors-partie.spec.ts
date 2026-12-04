import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

const recacher = (page: Page) =>
  page.getByRole('button', { name: /Touche la carte pour la recacher/ }).press('Enter')

/** Joue une partie à 3 jusqu'à la victoire des Civils ; rend les mots vus, dans l'ordre des joueurs. */
async function jouerJusquALaVictoire(page: Page, noms: string[]) {
  await page.getByRole('button', { name: 'Nouvelle partie' }).click()
  for (const nom of noms) {
    await page.getByRole('textbox', { name: 'Nom du joueur' }).fill(nom)
    await page.getByRole('button', { name: 'Ajouter' }).click()
  }
  await page.getByRole('button', { name: 'Lancer' }).click()
  const mots: string[] = []
  for (const numero of [1, 2, 3]) {
    await page
      .getByRole('list', { name: 'Cartes' })
      .getByRole('button', { name: `Carte ${numero}`, exact: true })
      .click()
    mots.push((await page.getByTestId('mot-revele').textContent()) ?? '')
    await recacher(page)
  }
  const intrus = noms[mots.findIndex((mot) => mots.filter((m) => m === mot).length === 1)]
  await page.getByRole('button', { name: 'Passer au vote' }).click()
  await page
    .getByRole('list', { name: 'Désigner l’éliminé' })
    .getByRole('button', { name: intrus })
    .click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Oui' }).click()
  await page.getByRole('button', { name: 'Continuer' }).click()
  await expect(page.getByRole('heading', { name: 'Victoire des Civils' })).toBeVisible()
  return { mots, intrus }
}

// req: F-003.Req-1
// req: F-003.Req-2
// req: F-004.Req-1
test('historique et classement après une partie : la partie se revoit, les points se cumulent', async ({
  page,
}) => {
  await page.goto('/')
  const noms = ['Alice', 'Bruno', 'Chloé']
  const { intrus } = await jouerJusquALaVictoire(page, noms)
  await page.getByRole('button', { name: 'Accueil' }).click()

  await page.getByRole('button', { name: 'Historique' }).click()
  const parties = page.getByRole('list', { name: 'Parties jouées' }).getByRole('button')
  await expect(parties).toHaveCount(1)
  await expect(parties.first()).toContainText('Victoire des Civils')
  await expect(parties.first()).toContainText('3 joueurs')
  await parties.first().click()
  const cartes = page.getByRole('list', { name: 'Joueurs et rôles' }).getByRole('listitem')
  await expect(cartes.filter({ hasText: intrus })).toContainText('Undercover')
  await page.getByRole('button', { name: 'Retour' }).click()
  await page.getByRole('button', { name: 'Retour' }).click()

  await page.getByRole('button', { name: 'Classement' }).click()
  const lignes = page.getByRole('list', { name: 'Classement des joueurs' }).getByRole('listitem')
  await expect(lignes).toHaveCount(3)
  await expect(lignes.last()).toContainText(intrus)
  await expect(lignes.last()).toContainText('0 pts')
  await expect(lignes.first()).toContainText('2 pts')
})

// req: F-002.Req-1
// req: F-002.Req-3
test('une paire perso ajoutée est gardée après rechargement et peut être tirée', async ({
  page,
}) => {
  // Banque intégrée indisponible : seule la paire perso peut être tirée.
  await page.route(/banque-fr.*\.js|banque-fr\.json/, (route) => route.abort())
  await page.goto('/')
  await page.getByRole('button', { name: 'Mes paires' }).click()
  await page.getByRole('textbox', { name: 'Premier mot' }).fill('pizza')
  await page.getByRole('textbox', { name: 'Second mot' }).fill('quiche')
  await page.getByRole('button', { name: 'Ajouter la paire' }).click()
  await page.reload()
  await page.getByRole('button', { name: 'Mes paires' }).click()
  await expect(page.getByRole('list', { name: 'Mes paires de mots' })).toContainText(
    'pizza / quiche',
  )
  await page.getByRole('button', { name: 'Retour' }).click()

  const { mots } = await jouerJusquALaVictoire(page, ['Alice', 'Bruno', 'Chloé'])

  expect([...new Set(mots)].sort()).toEqual(['pizza', 'quiche'])
})

// req: NF-005.Req-1
// req: NF-005.Req-2
test('sauvegarde exportée puis importée sur un appareil vide : la paire perso revient', async ({
  page,
}, testInfo) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Mes paires' }).click()
  await page.getByRole('textbox', { name: 'Premier mot' }).fill('pizza')
  await page.getByRole('textbox', { name: 'Second mot' }).fill('quiche')
  await page.getByRole('button', { name: 'Ajouter la paire' }).click()
  await page.getByRole('button', { name: 'Retour' }).click()
  await page.getByRole('button', { name: 'Sauvegarde' }).click()

  const telechargement = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Exporter mes données' }).click()
  const fichier = await telechargement
  expect(fichier.suggestedFilename()).toMatch(/^undercover-sauvegarde-\d{4}-\d{2}-\d{2}\.json$/)
  const chemin = testInfo.outputPath(fichier.suggestedFilename())
  await fichier.saveAs(chemin)

  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.getByRole('button', { name: 'Sauvegarde' }).click()
  await page.getByLabel('Importer une sauvegarde').setInputFiles(chemin)

  await expect(page.getByRole('status')).toHaveText(
    'Import terminé : 0 partie et 1 paire ajoutée(s).',
  )
  await page.getByRole('button', { name: 'Retour' }).click()
  await page.getByRole('button', { name: 'Mes paires' }).click()
  await expect(page.getByRole('list', { name: 'Mes paires de mots' })).toContainText(
    'pizza / quiche',
  )
})

// req: NF-004.Req-1
test('en anglais, la partie distribue des mots de la banque EN', async ({ page }) => {
  const banqueEn: [string, string][] = JSON.parse(
    readFileSync(new URL('../src/mots/infrastructure/banque-en.json', import.meta.url), 'utf8'),
  )
  await page.goto('/')
  await page.getByRole('button', { name: 'Anglais' }).click()
  await page.getByRole('button', { name: 'New game' }).click()
  for (const nom of ['Alice', 'Bruno', 'Chloé']) {
    await page.getByRole('textbox', { name: 'Player name' }).fill(nom)
    await page.getByRole('button', { name: 'Add' }).click()
  }
  await page.getByRole('button', { name: 'Start' }).click()
  await expect(page.getByRole('heading', { name: 'Word reveal' })).toBeVisible()
  await page
    .getByRole('list', { name: 'Cards' })
    .getByRole('button', { name: 'Card 1', exact: true })
    .click()

  const mot = (await page.getByTestId('mot-revele').textContent()) ?? ''
  expect(banqueEn.flat()).toContain(mot)
})
