import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { cestMoi, distribuer } from './distribution-aides'

/**
 * Joue une partie à 3 jusqu'à la victoire des Civils ; rend les mots vus et l'intrus. `saisir` :
 * faux quand la préparation est déjà préremplie par la partie précédente.
 */
async function jouerJusquALaVictoire(page: Page, noms: string[], saisir = true) {
  await page.getByRole('button', { name: 'Nouvelle partie' }).click()
  for (const nom of saisir ? noms : []) {
    await page.getByRole('textbox', { name: 'Nom du joueur' }).fill(nom)
    await page.getByRole('button', { name: 'Ajouter' }).click()
  }
  await page.getByRole('button', { name: 'Lancer' }).click()
  // L'ordre de choix des cartes est tiré au sort (F-010) : chaque mot est rattaché à son joueur.
  const tirages = await distribuer(page, noms.length)
  const mots = tirages.map(({ mot }) => mot)
  const intrus = tirages[mots.findIndex((mot) => mots.filter((m) => m === mot).length === 1)].nom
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
  // Partie jouée à l'instant : le classement s'ouvre sur « Ce soir » (F-020).
  await page.getByRole('tab', { name: 'Depuis toujours' }).click()
  const lignes = page.getByRole('list', { name: 'Classement des joueurs' }).getByRole('listitem')
  await expect(lignes).toHaveCount(3)
  await expect(lignes.last()).toContainText(intrus)
  await expect(lignes.last()).toContainText('0 pts')
  await expect(lignes.first()).toContainText('2 pts')
})

// req: F-020.Req-5
// req: F-020.Req-6
test('soirée de deux parties : bilan depuis la fin puis retour, onglets du classement depuis l’accueil', async ({
  page,
}) => {
  await page.goto('/')
  const noms = ['Alice', 'Bruno', 'Chloé']
  await jouerJusquALaVictoire(page, noms)
  await page.getByRole('button', { name: 'Accueil' }).click()
  await jouerJusquALaVictoire(page, noms, false)

  await page.getByRole('button', { name: 'Bilan de la soirée' }).click()
  await expect(page.getByRole('tab', { name: 'Ce soir' })).toHaveAttribute('aria-selected', 'true')
  const podium = page.getByRole('list', { name: 'Podium du soir' })
  await expect(podium.getByTestId('rang-marche').first()).toHaveText('1er')
  await expect(podium.getByTestId('nom-podium')).not.toHaveCount(0)
  await page.getByRole('button', { name: 'Retour à la partie' }).click()

  await expect(page.getByRole('heading', { name: 'Victoire des Civils' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Rejouer avec les mêmes joueurs' })).toBeVisible()
  await page.getByRole('button', { name: 'Accueil' }).click()

  await page.getByRole('button', { name: 'Classement' }).click()
  await expect(page.getByRole('tab', { name: 'Ce soir' })).toHaveAttribute('aria-selected', 'true')
  await expect(podium).toBeVisible()
  await page.getByRole('tab', { name: 'Depuis toujours' }).click()
  const lignes = page.getByRole('list', { name: 'Classement des joueurs' }).getByRole('listitem')
  await expect(lignes).toHaveCount(3)
  await expect(lignes.first()).toContainText('2 parties')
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
  // Format ADR 004 : { mots: [a, b], categorie, niveau }.
  const banqueEn: { mots: [string, string] }[] = JSON.parse(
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
  await cestMoi(page, 'It’s me')
  await page
    .getByRole('list', { name: 'Cards' })
    .getByRole('button', { name: 'Card 1', exact: true })
    .click()

  const mot = (await page.getByTestId('mot-revele').textContent()) ?? ''
  expect(banqueEn.flatMap(({ mots }) => mots)).toContain(mot)
})
