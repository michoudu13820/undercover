import { expect, test, type Page } from '@playwright/test'

async function lancerAvec(page: Page, noms: string[]) {
  await page.goto('/')
  await page.getByRole('button', { name: 'Nouvelle partie' }).click()
  for (const nom of noms) {
    await page.getByRole('textbox', { name: 'Nom du joueur' }).fill(nom)
    await page.getByRole('button', { name: 'Ajouter' }).click()
  }
  await page.getByRole('button', { name: 'Lancer' }).click()
  await expect(page.getByRole('heading', { name: 'Distribution des mots' })).toBeVisible()
}

const carte = (page: Page, nom: string) =>
  page.getByRole('list', { name: 'Cartes' }).getByRole('button', { name: nom, exact: true })

// req: F-001.Req-4
// req: F-001.Req-11
// source: TM-01 (docs/audits/2026-12-02-threat-model.md) - Chromium et WebKit
test('rechargement pendant qu’une carte est retournée : elle revient cachée, le mot absent du DOM', async ({
  page,
}) => {
  await lancerAvec(page, ['Alice', 'Bruno', 'Chloé'])

  await carte(page, 'Carte 2').click()
  const mot = page.getByTestId('mot-revele')
  await expect(mot).toBeVisible()
  const texte = (await mot.textContent()) ?? ''
  expect(texte).not.toBe('')

  await page.reload()

  await expect(carte(page, 'Carte 2')).toBeEnabled()
  await expect(carte(page, 'Carte 1')).toBeDisabled()
  await expect(page.getByTestId('mot-revele')).toHaveCount(0)
  expect(await page.content()).not.toContain(texte)
})

// req: F-001.Req-4
// req: F-001.Req-11
test('reprise d’une partie après fermeture : même joueur, cartes prises grisées', async ({
  page,
}) => {
  await lancerAvec(page, ['Alice', 'Bruno', 'Chloé'])
  await carte(page, 'Carte 1').click()
  await page.getByText('Touche la carte pour la recacher').click()
  await expect(page.getByText('Au tour de Bruno : choisis une carte.')).toBeVisible()

  await page.goto('about:blank')
  await page.goto('/')

  await expect(page.getByText('Au tour de Bruno : choisis une carte.')).toBeVisible()
  await expect(carte(page, 'Carte 1, prise')).toBeDisabled()
  await expect(carte(page, 'Carte 2')).toBeEnabled()
  await expect(page.getByTestId('mot-revele')).toHaveCount(0)
})
