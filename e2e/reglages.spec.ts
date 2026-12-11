import { expect, test, type Page } from '@playwright/test'
import { distribuer } from './distribution-aides'

/** Joueurs ; hasard figé (0.99) : cartes non mélangées, le 3e (Chloé) est l'Undercover. */
const JOUEURS = ['Marie-Charlotte Dupo', 'Bruno', 'Chloé']

const largeurDocument = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth)

async function figerLeHasard(page: Page) {
  await page.addInitScript(() => {
    Math.random = () => 0.99
  })
}

async function ouvrirReglages(page: Page) {
  await page.getByRole('button', { name: 'Réglages' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Réglages' })).toBeVisible()
}

const radio = (page: Page, nom: string) => page.getByRole('radio', { name: nom, exact: true })

async function preparer(page: Page) {
  await page.getByRole('button', { name: 'Nouvelle partie' }).click()
  for (const nom of JOUEURS) {
    await page.getByRole('textbox', { name: 'Nom du joueur' }).fill(nom)
    await page.getByRole('button', { name: 'Ajouter' }).click()
  }
}

async function jusquAuVote(page: Page) {
  await page.getByRole('button', { name: 'Lancer' }).click()
  await distribuer(page, JOUEURS.length)
  await page.getByRole('button', { name: 'Passer au vote' }).click()
}

async function eliminerChloe(page: Page) {
  await page
    .getByRole('list', { name: 'Désigner l’éliminé' })
    .getByRole('button', { name: 'Chloé' })
    .click()
  await page.getByRole('button', { name: 'Révéler son rôle' }).click()
  await expect(page.getByRole('heading', { name: 'Élimination' })).toBeVisible()
}

// req: F-022.Req-1
// req: F-022.Req-3
// req: F-022.Req-4
test('réglages : texte très grand et thème sombre, rien ne défile à 320 px, gardés au redémarrage', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await figerLeHasard(page)
  // Au redémarrage : thème et taille relevés au premier rendu de l'app (premier enfant de #root).
  await page.addInitScript(() => {
    const observateur = new MutationObserver(() => {
      if (!document.getElementById('root')?.firstElementChild) return
      observateur.disconnect()
      const html = document.documentElement
      Reflect.set(window, 'premierRendu', {
        theme: html.dataset.theme,
        taille: getComputedStyle(html).fontSize,
      })
    })
    observateur.observe(document, { childList: true, subtree: true })
  })
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/')
  await ouvrirReglages(page)

  await radio(page, 'Très grande').check()
  await radio(page, 'Sombre').check()

  const html = page.locator('html')
  await expect(html).toHaveAttribute('data-theme', 'dark')
  // 130 % de 16 px ; WebKit arrondit (20.799999px).
  expect(await html.evaluate((e) => parseFloat(getComputedStyle(e).fontSize))).toBeCloseTo(20.8, 1)
  expect(await largeurDocument(page)).toBeLessThanOrEqual(320)
  await page.getByRole('button', { name: 'Retour' }).click()

  await preparer(page)
  expect(await largeurDocument(page)).toBeLessThanOrEqual(320)
  await jusquAuVote(page)
  expect(await largeurDocument(page)).toBeLessThanOrEqual(320)
  // Prénom de 20 caractères : coupé à la ligne, jamais hors de sa carte.
  const carteLongue = page
    .getByRole('list', { name: 'Désigner l’éliminé' })
    .getByRole('button', { name: JOUEURS[0] })
  expect(await carteLongue.evaluate((carte) => carte.scrollWidth <= carte.clientWidth)).toBe(true)
  await eliminerChloe(page)
  expect(await largeurDocument(page)).toBeLessThanOrEqual(320)
  await page.getByRole('button', { name: 'Continuer' }).click()
  await expect(page.getByRole('heading', { name: 'Victoire des Civils' })).toBeVisible()
  expect(await largeurDocument(page)).toBeLessThanOrEqual(320)

  await page.reload()

  await expect(page.getByRole('button', { name: 'Nouvelle partie' })).toBeVisible()
  const premierRendu = (await page.evaluate(() => Reflect.get(window, 'premierRendu'))) as {
    theme: string
    taille: string
  }
  expect(premierRendu.theme).toBe('dark')
  expect(parseFloat(premierRendu.taille)).toBeCloseTo(20.8, 1)
})

// req: F-022.Req-4
// Polices plus larges que Segoe UI (Linux : DejaVu Sans, CI) : la topbar débordait de 10 px.
test('réglages : texte très grand avec une police large, rien ne défile à 320 px', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await figerLeHasard(page)
  await page.goto('/')
  await page.addStyleTag({
    content: '* { font-family: Verdana, "DejaVu Sans", sans-serif !important; }',
  })
  await ouvrirReglages(page)

  await radio(page, 'Très grande').check()

  await expect(page.locator('html')).toHaveAttribute('data-taille-texte', 'tresGrande')
  expect(await largeurDocument(page)).toBeLessThanOrEqual(320)
  await page.getByRole('button', { name: 'Retour' }).click()
  expect(await largeurDocument(page)).toBeLessThanOrEqual(320)
  await preparer(page)
  expect(await largeurDocument(page)).toBeLessThanOrEqual(320)
  await jusquAuVote(page)
  expect(await largeurDocument(page)).toBeLessThanOrEqual(320)
  await eliminerChloe(page)
  expect(await largeurDocument(page)).toBeLessThanOrEqual(320)
  await page.getByRole('button', { name: 'Continuer' }).click()
  await expect(page.getByRole('heading', { name: 'Victoire des Civils' })).toBeVisible()
  expect(await largeurDocument(page)).toBeLessThanOrEqual(320)
})

// req: F-022.Req-3
test('réglages : « Système » par défaut, l’app suit le système sans recharger', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/')
  await ouvrirReglages(page)

  await expect(radio(page, 'Système')).toBeChecked()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')

  await page.emulateMedia({ colorScheme: 'light' })

  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
})

// req: F-022.Req-5
test('réglages : animations « Réduites », la carte révélée s’affiche sans animation', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await figerLeHasard(page)
  await page.goto('/')
  await ouvrirReglages(page)
  await radio(page, 'Réduites').check()
  await page.getByRole('button', { name: 'Retour' }).click()
  await preparer(page)
  await page.getByRole('button', { name: 'Lancer' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'C’est moi' }).click()

  await page.getByRole('list', { name: 'Cartes' }).getByRole('button', { name: 'Carte 1' }).click()

  const retournee = page.getByRole('button', { name: /Touche la carte pour la recacher/ })
  await expect(retournee).toBeVisible()
  await expect(retournee).toHaveCSS('animation-name', 'none')
})

// req: F-022.Req-6
test('réglages : sans navigator.vibrate, l’interrupteur « Vibrations » est désactivé avec sa raison', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Reflect.deleteProperty(Navigator.prototype, 'vibrate')
  })
  await page.goto('/')
  await ouvrirReglages(page)

  const interrupteur = page.getByRole('switch', { name: 'Vibrations' })
  await expect(interrupteur).toBeDisabled()
  await expect(interrupteur).toHaveAccessibleDescription('Non disponible sur cet appareil.')
})

// req: F-022.Req-6
test('réglages : vibrations activées, le téléphone vibre à l’élimination puis à la fin', async ({
  page,
}) => {
  await figerLeHasard(page)
  await page.addInitScript(() => {
    const motifs: unknown[] = []
    Reflect.set(window, 'vibrations', motifs)
    Object.defineProperty(Navigator.prototype, 'vibrate', {
      configurable: true,
      value: (motif: unknown) => {
        motifs.push(motif)
        return true
      },
    })
  })
  await page.goto('/')
  await ouvrirReglages(page)
  const interrupteur = page.getByRole('switch', { name: 'Vibrations' })
  await expect(interrupteur).toHaveAttribute('aria-checked', 'false')
  await interrupteur.click()
  await expect(interrupteur).toHaveAttribute('aria-checked', 'true')
  await page.getByRole('button', { name: 'Retour' }).click()
  await preparer(page)
  await jusquAuVote(page)

  await eliminerChloe(page)
  await page.getByRole('button', { name: 'Continuer' }).click()

  await expect(page.getByRole('heading', { name: 'Victoire des Civils' })).toBeVisible()
  expect(await page.evaluate(() => Reflect.get(window, 'vibrations'))).toEqual([
    200,
    [100, 100, 100, 100, 100],
  ])
})
