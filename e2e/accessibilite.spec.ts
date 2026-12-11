import { expect, test, type Page } from '@playwright/test'

// Constats de l'audit d'accessibilité du 2026-12-11 (docs/audits/2026-12-11-accessibility.md)
// qui ne se mesurent qu'avec une vraie mise en page.

const DOUZE = [
  'Alice',
  'Bruno',
  'Chloé',
  'David',
  'Emma',
  'Farid',
  'Gabin',
  'Hugo',
  'Inès',
  'Jade',
  'Karim',
  'Léon',
]

/**
 * Élément focalisé : `dansLaBarre` s'il est dans la barre d'actions fixe (élément `sticky` de
 * l'écran) ; sinon `masque` décrit son recouvrement par cette barre, ou vaut `null`.
 */
function focusCourant(page: Page) {
  return page.evaluate(() => {
    const actif = document.activeElement
    if (!(actif instanceof HTMLElement) || actif === document.body) {
      return { dansLaBarre: false, masque: null }
    }
    const barre = [...document.querySelectorAll('main *')].find(
      (element) => getComputedStyle(element).position === 'sticky',
    )
    if (!barre || barre.contains(actif)) return { dansLaBarre: !!barre, masque: null }
    const bas = actif.getBoundingClientRect().bottom
    const haut = barre.getBoundingClientRect().top
    const nom = actif.getAttribute('aria-label') ?? actif.textContent ?? actif.tagName
    return {
      dansLaBarre: false,
      masque:
        bas > haut + 0.5 ? `${nom} : bas ${Math.round(bas)} > barre ${Math.round(haut)}` : null,
    }
  })
}

// bug:A11Y-003
test('préparation à 12 joueurs, 320 × 568 : aucun élément focalisé recouvert par la barre fixe', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript((noms) => {
    if (!sessionStorage.getItem('graine')) {
      localStorage.setItem(
        'undercover:joueursMemorises',
        JSON.stringify({ schemaVersion: 1, donnee: noms }),
      )
      sessionStorage.setItem('graine', '1')
    }
  }, DOUZE)
  await page.goto('/')
  await page.getByRole('button', { name: 'Nouvelle partie' }).click()
  await page.getByRole('textbox', { name: 'Nom du joueur' }).focus()

  for (let arret = 0; arret < 120; arret++) {
    await page.keyboard.press('Tab')
    await expect.poll(async () => (await focusCourant(page)).masque, { timeout: 1000 }).toBeNull()
    if ((await focusCourant(page)).dansLaBarre) return
  }
  throw new Error('La tabulation n’a jamais atteint la barre d’actions fixe')
})

// bug:A11Y-013
test('couleurs forcées : la langue choisie et le thème sombre se distinguent sans le fond accent', async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: 'active' })
  await page.goto('/')
  const fond = (nom: string) =>
    page
      .getByRole('banner')
      .getByRole('button', { name: nom, exact: true })
      .evaluate((bouton) => getComputedStyle(bouton).backgroundColor)

  expect(await fond('FR - Français')).not.toBe(await fond('EN - Anglais'))

  const theme = page.getByRole('button', { name: 'Thème sombre' })
  const avant = await theme.evaluate((bouton) => getComputedStyle(bouton).backgroundColor)
  await theme.click()
  await expect(theme).toHaveAttribute('aria-pressed', 'true')
  expect(await theme.evaluate((bouton) => getComputedStyle(bouton).backgroundColor)).not.toBe(
    avant,
  )
})
