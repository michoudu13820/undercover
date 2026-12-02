import { expect, test } from '@playwright/test'

// source: NF-001 backlog, AGENTS.md « Smoke e2e » - l'accueil et sa topbar sont visibles (Chromium et WebKit)
test('smoke : l’accueil s’ouvre avec sa topbar', async ({ page }) => {
  await page.goto('/')

  const topbar = page.getByRole('banner')
  await expect(topbar).toBeVisible()
  await expect(topbar.getByRole('group', { name: 'Langue' })).toBeVisible()
  await expect(topbar.getByRole('button', { name: 'Thème sombre' })).toBeVisible()
  await expect(
    page.getByRole('main').getByRole('button', { name: 'Nouvelle partie' }),
  ).toBeVisible()
})
