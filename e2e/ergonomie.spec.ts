import { expect, test, type Page } from '@playwright/test'

// Ergonomie au format téléphone (360 × 640), constats de docs/audits/2026-12-03-ux-ui.md.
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

/** Écrit une donnée versionnée du stockage avant le chargement de l'app. */
async function stocker(page: Page, cle: string, donnee: unknown) {
  await page.addInitScript(
    ([c, d]) => {
      if (!sessionStorage.getItem('graine')) {
        localStorage.setItem(`undercover:${c}`, JSON.stringify({ schemaVersion: 1, donnee: d }))
        sessionStorage.setItem('graine', '1')
      }
    },
    [cle, donnee] as const,
  )
}

// source: UX-003 (docs/specs/stories/UX-003-preparation-une-sortie.story.md)
test('préparation à 12 joueurs : « Lancer » et « Retour » visibles sans défiler', async ({
  page,
}) => {
  await stocker(page, 'joueursMemorises', DOUZE)
  await page.goto('/')
  await page.getByRole('button', { name: 'Nouvelle partie' }).click()

  await expect(page.getByRole('button', { name: 'Lancer' })).toBeInViewport({ ratio: 1 })
  await expect(page.getByRole('button', { name: 'Retour' })).toBeInViewport({ ratio: 1 })
})

// source: UX-002 (docs/specs/stories/UX-002-fin-actions-fixes.story.md)
test('fin de partie à 12 joueurs : « Rejouer » et « Accueil » visibles sans défiler', async ({
  page,
}) => {
  await stocker(page, 'partieEnCours', {
    id: 'p-e2e',
    joueurs: DOUZE.map((nom, i) => ({ id: `j${i + 1}`, nom, elimine: i === 11 })),
    cartes: DOUZE.map((_, i) => ({
      role: i === 11 ? 'undercover' : 'civil',
      joueurId: `j${i + 1}`,
    })),
    paire: { motCivils: 'chat', motUndercover: 'tigre' },
    etat: { nom: 'terminee', vainqueur: 'civils' },
    tour: 1,
    eliminations: [{ tour: 1, joueurId: 'j12' }],
  })
  await page.goto('/')

  await expect(page.getByRole('heading', { name: 'Victoire des Civils' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Rejouer avec les mêmes joueurs' })).toBeInViewport(
    { ratio: 1 },
  )
  await expect(page.getByRole('button', { name: 'Accueil' })).toBeInViewport({ ratio: 1 })
})
