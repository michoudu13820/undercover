import { expect, test, type Page } from '@playwright/test'
import { cestMoi } from './distribution-aides'

// Hasard figé (Math.random = 0.99, seule source du port Aleatoire) : cartes non mélangées, chaque
// rôle spécial sur la dernière carte libre (Vengeur d'abord, jamais sur Mr. White), dernier
// candidat au tirage. 5 joueurs : Alice, Bruno Civils ; Chloé Civile Justicier ; David Undercover
// Vengeur ; Emma Mr. White Fantôme.
const NOMS = ['Alice', 'Bruno', 'Chloé', 'David', 'Emma']

const recacher = (page: Page) =>
  page.getByRole('button', { name: /Touche la carte pour la recacher/ }).press('Enter')
const oui = (page: Page) => page.getByRole('alertdialog').getByRole('button', { name: 'Oui' })
const cibles = (page: Page) => page.getByRole('list', { name: 'Désigner l’éliminé' })

async function eliminer(page: Page, nom: string) {
  await page.getByRole('button', { name: 'Passer au vote' }).click()
  await cibles(page).getByRole('button', { name: nom }).click()
  await page.getByRole('button', { name: 'Révéler son rôle' }).click()
}

// req: F-007.Req-1
// req: F-007.Req-3
// req: F-007.Req-5
// req: F-007.Req-6
// req: F-007.Req-7
// req: F-007.Req-9
test('partie avec rôles spéciaux : Justicier, Fantôme et Vengeur jusqu’à la fin et l’historique', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Math.random = () => 0.99
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Nouvelle partie' }).click()
  for (const nom of NOMS) {
    await page.getByRole('textbox', { name: 'Nom du joueur' }).fill(nom)
    await page.getByRole('button', { name: 'Ajouter' }).click()
  }
  await page.getByRole('switch', { name: 'Ajouter des rôles spéciaux' }).click()
  // Cupidon a sa propre partie, ci-dessous.
  await page.getByRole('checkbox', { name: /^Cupidon/ }).click()
  await page.getByRole('button', { name: 'Lancer' }).click()

  // Distribution : chacun prend la carte de son rang ; Chloé découvre le Justicier avec son mot.
  for (const [i] of NOMS.entries()) {
    await cestMoi(page)
    await page
      .getByRole('list', { name: 'Cartes' })
      .getByRole('button', { name: `Carte ${i + 1}`, exact: true })
      .click()
    if (i === 2) await expect(page.getByText('Rôle spécial : Justicier')).toBeVisible()
    await recacher(page)
  }
  await expect(page.getByText(/Rôle spécial/)).toHaveCount(0)

  // Tour 1 : égalité Alice / Bruno, le Justicier tranche.
  await page.getByRole('button', { name: 'Passer au vote' }).click()
  await page.getByRole('button', { name: 'Égalité' }).click()
  const exAequo = page.getByRole('group', { name: 'Joueurs ex aequo' })
  await exAequo.getByRole('button', { name: 'Alice' }).click()
  await exAequo.getByRole('button', { name: 'Bruno' }).click()
  await page.getByRole('button', { name: 'Le Justicier tranche' }).click()
  await expect(page.getByText('Chloé est le Justicier et choisit l’éliminé.')).toBeVisible()
  await page
    .getByRole('list', { name: 'Choix du Justicier' })
    .getByRole('button', { name: 'Alice' })
    .click()
  await page.getByRole('button', { name: 'Révéler son rôle' }).click()
  await page.getByRole('button', { name: 'Continuer' }).click()

  // Tour 2 : Emma (Mr. White, Fantôme) éliminée, devinette ratée.
  await eliminer(page, 'Emma')
  await expect(page.getByText('Rôle spécial : Fantôme')).toBeVisible()
  await page.getByRole('button', { name: 'Continuer' }).click()
  await page.getByRole('textbox', { name: 'Ta réponse' }).fill('mauvaise réponse')
  await page.getByRole('button', { name: 'Valider' }).click()

  // Tour 3 : le Fantôme est rappelé au vote ; David (Vengeur) éliminé renonce à la vengeance.
  await page.getByRole('button', { name: 'Passer au vote' }).click()
  await expect(page.getByText('Vote aussi : Emma (Fantôme)')).toBeVisible()
  await cibles(page).getByRole('button', { name: 'David' }).click()
  await page.getByRole('button', { name: 'Révéler son rôle' }).click()
  await expect(page.getByText('Rôle spécial : Vengeur')).toBeVisible()
  await page.getByRole('button', { name: 'Continuer' }).click()
  await expect(page.getByText('David, le Vengeur, peut éliminer un joueur.')).toBeVisible()
  await page.getByRole('button', { name: 'Ne pas se venger' }).click()
  await oui(page).click()

  // Fin, puis détail de l'historique : rôles spéciaux à côté du camp.
  await expect(page.getByRole('heading', { name: 'Victoire des Civils' })).toBeVisible()
  const joueurs = page.getByRole('list', { name: 'Joueurs et rôles' })
  await expect(joueurs.getByRole('listitem').filter({ hasText: 'Chloé' })).toContainText(
    'Justicier',
  )
  await expect(joueurs.getByRole('listitem').filter({ hasText: 'David' })).toContainText('Vengeur')
  await expect(joueurs.getByRole('listitem').filter({ hasText: 'Emma' })).toContainText('Fantôme')

  await page.getByRole('button', { name: 'Accueil' }).click()
  await page.getByRole('button', { name: 'Historique' }).click()
  await page.getByRole('list', { name: 'Parties jouées' }).getByRole('button').first().click()
  await expect(
    page
      .getByRole('list', { name: 'Joueurs et rôles' })
      .getByRole('listitem')
      .filter({ hasText: 'David' }),
  ).toContainText('Vengeur')
})

// req: F-011
test('partie avec Cupidon : l’élimination d’un lié emporte l’autre, jusqu’à la fin', async ({
  page,
}) => {
  // Hasard figé : Cupidon sur les deux dernières cartes, David (Undercover) et Emma (Mr. White).
  await page.addInitScript(() => {
    Math.random = () => 0.99
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Nouvelle partie' }).click()
  for (const nom of NOMS) {
    await page.getByRole('textbox', { name: 'Nom du joueur' }).fill(nom)
    await page.getByRole('button', { name: 'Ajouter' }).click()
  }
  await page.getByRole('switch', { name: 'Ajouter des rôles spéciaux' }).click()
  for (const role of ['Fantôme', 'Vengeur', 'Justicier']) {
    await page.getByRole('checkbox', { name: new RegExp(`^${role}`) }).click()
  }
  await page.getByRole('button', { name: 'Lancer' }).click()

  for (const [i] of NOMS.entries()) {
    await cestMoi(page)
    await page
      .getByRole('list', { name: 'Cartes' })
      .getByRole('button', { name: `Carte ${i + 1}`, exact: true })
      .click()
    if (i === 4) {
      await expect(
        page.getByText(
          'Ton destin est lié à David : si l’un de vous est éliminé, l’autre l’est aussi.',
        ),
      ).toBeVisible()
    }
    await recacher(page)
  }

  // David éliminé au vote emporte Emma, qui devine quand même (Mr. White).
  await eliminer(page, 'David')
  await expect(page.getByText('Rôle spécial : Cupidon')).toBeVisible()
  await page.getByRole('button', { name: 'Continuer' }).click()
  await expect(page.getByText('Emma quitte la partie.')).toBeVisible()
  await expect(page.getByText('Son destin était lié à celui de David.')).toBeVisible()
  await page.getByRole('button', { name: 'Continuer' }).click()
  await page.getByRole('textbox', { name: 'Ta réponse' }).fill('mauvaise réponse')
  await page.getByRole('button', { name: 'Valider' }).click()

  await expect(page.getByRole('heading', { name: 'Victoire des Civils' })).toBeVisible()
  await expect(
    page
      .getByRole('list', { name: 'Joueurs et rôles' })
      .getByRole('listitem')
      .filter({ hasText: 'Emma' }),
  ).toContainText('Éliminé par le destin')
})

// req: F-012
test('partie aux rôles cumulés : 3 joueurs, quatre rôles, vengeance puis le lié emporté', async ({
  page,
}) => {
  // Hasard figé : Chloé (Undercover) reçoit Vengeur, Fantôme, Justicier et Cupidon ; Bruno, l'autre
  // Cupidon.
  await page.addInitScript(() => {
    Math.random = () => 0.99
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Nouvelle partie' }).click()
  for (const nom of NOMS.slice(0, 3)) {
    await page.getByRole('textbox', { name: 'Nom du joueur' }).fill(nom)
    await page.getByRole('button', { name: 'Ajouter' }).click()
  }
  await page.getByRole('switch', { name: 'Ajouter des rôles spéciaux' }).click()
  await expect(page.getByRole('button', { name: 'Lancer' })).toBeDisabled()
  await page.getByRole('checkbox', { name: /^Cumuler les rôles spéciaux/ }).click()
  await page.getByRole('button', { name: 'Lancer' }).click()

  for (const [i] of NOMS.slice(0, 3).entries()) {
    await cestMoi(page)
    await page
      .getByRole('list', { name: 'Cartes' })
      .getByRole('button', { name: `Carte ${i + 1}`, exact: true })
      .click()
    if (i === 2) {
      for (const role of ['Vengeur', 'Fantôme', 'Justicier', 'Cupidon']) {
        await expect(page.getByText(`Rôle spécial : ${role}`)).toBeVisible()
      }
    }
    await recacher(page)
  }

  await eliminer(page, 'Chloé')
  await page.getByRole('button', { name: 'Continuer' }).click()
  await expect(page.getByText('Chloé, le Vengeur, peut éliminer un joueur.')).toBeVisible()
  await page.getByRole('button', { name: 'Ne pas se venger' }).click()
  await oui(page).click()
  await expect(page.getByText('Son destin était lié à celui de Chloé.')).toBeVisible()
  await page.getByRole('button', { name: 'Continuer' }).click()

  await expect(page.getByRole('heading', { name: 'Victoire des Civils' })).toBeVisible()
  await expect(
    page
      .getByRole('list', { name: 'Joueurs et rôles' })
      .getByRole('listitem')
      .filter({ hasText: 'Chloé' }),
  ).toContainText('Cupidon')
})
