import { expect, test, type Page } from '@playwright/test'
import { distribuer } from './distribution-aides'

// Revote entre les ex aequo (F-019), au format téléphone (360 × 640).

/** Écrit une partie en cours versionnée avant le chargement de l'app (une seule fois). */
async function stockerPartie(page: Page, donnee: unknown) {
  await page.addInitScript((d) => {
    if (!sessionStorage.getItem('graine')) {
      localStorage.setItem(
        'undercover:partieEnCours',
        JSON.stringify({ schemaVersion: 1, donnee: d }),
      )
      sessionStorage.setItem('graine', '1')
    }
  }, donnee)
}

// req: F-019.Req-1
// req: F-019.Req-2
// req: F-019.Req-3
test('partie avec le revote : égalité, revote, encore égalité, tirage, jusqu’à la fin', async ({
  page,
}) => {
  const noms = ['Alice', 'Bruno', 'Chloé']
  await page.goto('/')
  await page.getByRole('button', { name: 'Nouvelle partie' }).click()
  for (const nom of noms) {
    await page.getByRole('textbox', { name: 'Nom du joueur' }).fill(nom)
    await page.getByRole('button', { name: 'Ajouter' }).click()
  }
  const caseRevote = page.getByRole('checkbox', { name: /^Revote entre les ex aequo/ })
  await expect(caseRevote).not.toBeChecked()
  await caseRevote.check()
  await page.getByRole('button', { name: 'Lancer' }).click()
  await expect(page.getByRole('heading', { name: 'Distribution des mots' })).toBeVisible()
  await distribuer(page, noms.length)
  await page.getByRole('button', { name: 'Passer au vote' }).click()

  // Égalité entre les trois : revote entre eux.
  await page.getByRole('button', { name: 'Égalité' }).click()
  const groupe = page.getByRole('group', { name: 'Joueurs ex aequo' })
  for (const nom of noms) await groupe.getByRole('button', { name: nom }).click()
  await page.getByRole('button', { name: 'Revoter entre eux' }).click()
  await expect(page.getByRole('heading', { name: 'Revote' })).toBeVisible()
  await expect(
    page.getByText(
      'Égalité entre Alice, Bruno et Chloé : chacun se défend à tour de rôle, dans l’ordre de la liste, puis le groupe revote entre eux.',
    ),
  ).toBeVisible()

  // Rechargement : même revote.
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Revote' })).toBeVisible()

  // Encore égalité : tirage au sort parmi les ex aequo, puis fin de partie.
  await page.getByRole('button', { name: 'Encore égalité' }).click()
  await groupe.getByRole('button', { name: 'Alice' }).click()
  await groupe.getByRole('button', { name: 'Chloé' }).click()
  await page.getByRole('button', { name: 'Tirer au sort' }).click()
  // F-015 : le tiré au sort est désigné, puis son rôle révélé.
  await expect(page.getByText(/^(Alice|Chloé) est désigné·e$/)).toBeVisible()
  await expect(page.getByText('Tiré au sort parmi les ex aequo')).toBeVisible()
  await page.getByRole('button', { name: 'Révéler son rôle' }).click()
  await page.getByRole('button', { name: 'Continuer' }).click()
  await expect(page.getByRole('heading', { name: /^Victoire des/ })).toBeVisible()
})

// req: F-019.Req-2
// source: F-019, exigence d'accessibilité (consigne et « Encore égalité » sans défiler)
test('revote entre 20 ex aequo : la consigne et « Encore égalité » visibles sans défiler', async ({
  page,
}) => {
  const ids = Array.from({ length: 20 }, (_, i) => `j${i + 1}`)
  await stockerPartie(page, {
    id: 'p-e2e',
    joueurs: ids.map((id, i) => ({ id, nom: `Joueur ${i + 1}`, elimine: false })),
    cartes: ids.map((id, i) => ({ role: i === 19 ? 'undercover' : 'civil', joueurId: id })),
    paire: { motCivils: 'chat', motUndercover: 'tigre' },
    etat: { nom: 'vote', revote: ids },
    tour: 1,
    eliminations: [],
    revoteExAequo: true,
  })
  await page.goto('/')

  await expect(page.getByRole('heading', { name: 'Revote' })).toBeInViewport({ ratio: 1 })
  await expect(page.getByText(/^Égalité entre Joueur 1, Joueur 2/)).toBeInViewport({ ratio: 1 })
  await expect(page.getByRole('button', { name: 'Encore égalité' })).toBeInViewport({ ratio: 1 })
  await expect(page.getByRole('button', { name: 'Retour au vote' })).toBeInViewport({ ratio: 1 })
})
