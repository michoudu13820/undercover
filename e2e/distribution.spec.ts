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
  page.getByRole('list', { name: 'Joueurs' }).getByRole('button', { name: nom })

// req: F-001.Req-4
// req: F-001.Req-11
// source: TM-01 (docs/audits/2026-12-02-threat-model.md) - Chromium et WebKit
test('rechargement pendant une révélation : la carte revient masquée, le mot absent du DOM', async ({
  page,
}) => {
  await lancerAvec(page, ['Alice', 'Bruno', 'Chloé'])

  await carte(page, 'Alice').click()
  await page
    .getByRole('alertdialog', { name: 'Je confirme, je suis bien Alice' })
    .getByRole('button', { name: 'Oui' })
    .click()
  const revele = page.getByTestId('mot-revele')
  await expect(revele).toBeVisible()
  const mot = (await revele.textContent()) ?? ''
  expect(mot).not.toBe('')

  await page.reload()

  await expect(carte(page, 'Alice')).toBeEnabled()
  await expect(carte(page, 'Bruno')).toBeDisabled()
  expect(await page.content()).not.toContain(mot)
})

// req: F-001.Req-11
test('reprise d’une partie après fermeture : même joueur, carte masquée', async ({ page }) => {
  await lancerAvec(page, ['Alice', 'Bruno', 'Chloé'])
  await carte(page, 'Alice').click()
  await page.getByRole('button', { name: 'Oui' }).click()
  await page.getByRole('button', { name: 'J’ai mémorisé, masquer' }).click()
  await expect(carte(page, 'Bruno')).toBeEnabled()

  await page.goto('about:blank')
  await page.goto('/')

  await expect(page.getByRole('heading', { name: 'Distribution des mots' })).toBeVisible()
  await expect(carte(page, 'Bruno')).toBeEnabled()
  await expect(page.getByTestId('mot-revele')).toHaveCount(0)
})
