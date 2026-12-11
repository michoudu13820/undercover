import { expect, test, type Page } from '@playwright/test'

// F-024 : bouton « Installer l'app », feuilles de consigne, rappel de sauvegarde. L'invite native
// du navigateur ne se teste pas ici : l'événement `beforeinstallprompt` est simulé dans la page.
const INSTALLER = 'Installer l’app'
const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1'

/** Nombre d'invites natives simulées ouvertes. */
const invites = (page: Page) => page.evaluate(() => document.body.dataset.invites)
const feuille = (page: Page) => page.getByRole('dialog', { name: 'Installer Undercover' })

/** `n` résultats valides, datés du 2026-11-20 (avant tout export fait pendant le test). */
const parties = (n: number) =>
  Array.from({ length: n }, (_, i) => ({
    id: `e2e-${i}`,
    date: `2026-11-20T${String(i).padStart(2, '0')}:00:00.000Z`,
    joueurs: [
      { id: `e2e-${i}-1`, nom: 'Alice', role: 'civil', elimineAuTour: null },
      { id: `e2e-${i}-2`, nom: 'Bruno', role: 'civil', elimineAuTour: null },
      { id: `e2e-${i}-3`, nom: 'Chloé', role: 'undercover', elimineAuTour: 1 },
    ],
    paire: { motCivils: 'zèbre', motUndercover: 'girafe' },
    campGagnant: 'civils',
    eliminations: [{ tour: 1, joueurId: `e2e-${i}-3` }],
  }))

// req: F-024.Req-1
// req: F-024.Req-2
test('navigateur sans invite d’installation : consigne générique, fermée par Échap puis par le retour', async ({
  page,
}) => {
  await page.goto('/')
  const bouton = page.getByRole('button', { name: INSTALLER })

  await bouton.click()
  await expect(feuille(page)).toContainText('si votre navigateur le propose')
  await page.keyboard.press('Escape')
  await expect(feuille(page)).toBeHidden()
  await expect(bouton).toBeFocused()

  await bouton.click()
  await page.goBack()
  await expect(feuille(page)).toBeHidden()
  await expect(page.getByRole('button', { name: 'Nouvelle partie' })).toBeVisible()
})

// req: F-024.Req-2
test('invite native simulée puis refusée : le bouton reste et ouvre ensuite la consigne', async ({
  page,
}) => {
  await page.goto('/')
  await page.evaluate(() => {
    const invite = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
      prompt: async () => {
        document.body.dataset.invites = String(Number(document.body.dataset.invites ?? 0) + 1)
      },
      userChoice: Promise.resolve({ outcome: 'dismissed' }),
    })
    window.dispatchEvent(invite)
  })

  await page.getByRole('button', { name: INSTALLER }).click()
  await expect.poll(() => invites(page)).toBe('1')
  await expect(feuille(page)).toBeHidden()
  await page.getByRole('button', { name: INSTALLER }).click()

  await expect(feuille(page)).toContainText('si votre navigateur le propose')
  expect(await invites(page)).toBe('1')
})

// req: F-024.Req-1
// req: F-024.Req-4
test('app ouverte en mode installé (émulé) : bouton masqué, « App installée : oui »', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const origine = window.matchMedia.bind(window)
    window.matchMedia = (requete: string) =>
      requete === '(display-mode: standalone)'
        ? Object.create(origine(requete), { matches: { value: true } })
        : origine(requete)
  })
  await page.goto('/')

  await expect(page.getByRole('button', { name: 'Nouvelle partie' })).toBeVisible()
  await expect(page.getByRole('button', { name: INSTALLER })).toHaveCount(0)
  await page.getByRole('button', { name: 'Sauvegarde' }).click()
  await expect(page.getByText('App installée : oui')).toBeVisible()
})

// req: F-024.Req-3
// req: F-024.Req-4
test('bandeau de sauvegarde après 10 parties : « Exporter » télécharge et le masque', async ({
  page,
}) => {
  await page.addInitScript((historique) => {
    if (!sessionStorage.getItem('graine')) {
      localStorage.setItem(
        'undercover:historique',
        JSON.stringify({ schemaVersion: 1, donnee: historique }),
      )
      sessionStorage.setItem('graine', '1')
    }
  }, parties(10))
  await page.goto('/')
  await expect(page.getByRole('status')).toHaveText(
    'Pensez à sauvegarder : 10 parties jouées depuis votre dernière sauvegarde.',
  )

  const telechargement = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Exporter', exact: true }).click()
  expect((await telechargement).suggestedFilename()).toMatch(/^undercover-sauvegarde-/)

  await expect(page.getByText(/^Pensez à sauvegarder/)).toBeHidden()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Nouvelle partie' })).toBeVisible()
  await expect(page.getByText(/^Pensez à sauvegarder/)).toBeHidden()
  await page.getByRole('button', { name: 'Sauvegarde' }).click()
  await expect(page.getByText(/^Dernière sauvegarde : /)).toBeVisible()
})

test.describe('sur iPhone', () => {
  test.use({ userAgent: IPHONE })

  // req: F-024.Req-2
  // req: F-024.Req-6
  test('consigne illustrée « Partager », « Sur l’écran d’accueil », « Ajouter », fermée par « Fermer »', async ({
    page,
  }) => {
    await page.goto('/')
    const bouton = page.getByRole('button', { name: INSTALLER })

    await bouton.click()

    await expect(feuille(page).getByRole('listitem')).toHaveText([
      'Touchez « Partager » (l’icône carré et flèche).',
      'Choisissez « Sur l’écran d’accueil ».',
      'Touchez « Ajouter ».',
    ])
    await feuille(page).getByRole('button', { name: 'Fermer' }).click()
    await expect(feuille(page)).toBeHidden()
    await expect(bouton).toBeFocused()
  })
})
