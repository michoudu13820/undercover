import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'

/** Version de package.json, figée dans l'app au build (F-025 Req-1). */
const NUMERO = (JSON.parse(readFileSync('package.json', 'utf8')) as { version: string }).version
const LIBELLE = new RegExp(`^Version ${NUMERO.replaceAll('.', '\\.')} \\([0-9a-f]{7}\\)$`)

// req: F-025.Req-1
// req: F-025.Req-2
// req: F-025.Req-3
test('version de package.json sur l’accueil puis dans Réglages → À propos, sans défilement à 320 px en « Très grande »', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('/')
  const mention = page.getByText(LIBELLE)
  await expect(mention).toBeVisible()
  const affichee = await mention.textContent()

  await page.getByRole('button', { name: 'Réglages' }).click()
  await page.getByRole('radio', { name: 'Très grande', exact: true }).check()
  const aPropos = page.getByRole('region', { name: 'À propos' })
  await aPropos.scrollIntoViewIfNeeded()

  await expect(aPropos.getByText(LIBELLE)).toHaveText(affichee ?? '')
  const lien = aPropos.getByRole('link', {
    name: 'Journal des versions (s’ouvre dans un nouvel onglet)',
  })
  await expect(lien).toBeVisible()
  await expect(lien).toHaveAttribute('target', '_blank')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})
