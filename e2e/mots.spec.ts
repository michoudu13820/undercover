import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { distribuer } from './distribution-aides'

const NOMS = ['Alice', 'Bruno', 'Chloé']

interface EntreeBanque {
  mots: [string, string]
  categorie: string
  niveau: string
}

/** Saisit les 3 joueurs et déplie la section « Mots » de la préparation. */
async function preparerAvecMots(page: Page) {
  await page.getByRole('button', { name: 'Nouvelle partie' }).click()
  for (const nom of NOMS) {
    await page.getByRole('textbox', { name: 'Nom du joueur' }).fill(nom)
    await page.getByRole('button', { name: 'Ajouter' }).click()
  }
  await page.getByRole('button', { name: /^Mots/ }).click()
}

/** Lance la partie et rend les mots distincts révélés pendant la distribution. */
async function lancerEtLireLesMots(page: Page) {
  await page.getByRole('button', { name: 'Lancer' }).click()
  const tirages = await distribuer(page, NOMS.length)
  return [...new Set(tirages.map(({ mot }) => mot))].sort()
}

// req: F-017.Req-1
test('parcours « Seulement mes paires » : la paire perso ajoutée est la paire distribuée', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Mes paires' }).click()
  await page.getByRole('textbox', { name: 'Premier mot' }).fill('pizza')
  await page.getByRole('textbox', { name: 'Second mot' }).fill('quiche')
  await page.getByRole('button', { name: 'Ajouter la paire' }).click()
  await page.getByRole('button', { name: 'Retour' }).click()
  await preparerAvecMots(page)

  await page.getByRole('checkbox', { name: 'Seulement mes paires' }).check()

  await expect(page.getByRole('button', { name: /^Mots/ })).toContainText(
    'Seulement mes paires (1)',
  )
  await expect(page.getByRole('checkbox', { name: 'Animaux' })).toBeDisabled()
  expect(await lancerEtLireLesMots(page)).toEqual(['pizza', 'quiche'])
})

// req: F-016.Req-1
// req: F-016.Req-3
test('parcours des filtres « Animaux » et « Facile » sur la banque réelle', async ({ page }) => {
  const banque: EntreeBanque[] = JSON.parse(
    readFileSync(new URL('../src/mots/infrastructure/banque-fr.json', import.meta.url), 'utf8'),
  )
  const attendues = banque
    .filter(({ categorie, niveau }) => categorie === 'animaux' && niveau === 'facile')
    .map(({ mots }) => [...mots].sort().join('|'))
  await page.goto('/')
  await preparerAvecMots(page)

  await page.getByRole('button', { name: 'Tout décocher' }).click()
  await page.getByRole('checkbox', { name: 'Animaux' }).check()
  await page.getByRole('radio', { name: 'Facile' }).check()

  await expect(page.getByTestId('paires-disponibles')).toHaveText(
    `${attendues.length} paires disponibles`,
  )
  const mots = await lancerEtLireLesMots(page)
  expect(attendues).toContain(mots.join('|'))
})
