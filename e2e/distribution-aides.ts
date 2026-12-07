import { expect, type Page } from '@playwright/test'

/**
 * Aides de distribution partagées par les tests e2e. L'ordre de choix des cartes est tiré au
 * sort (F-010) et chaque joueur ferme d'abord sa pop-up « C'est ton tour » (UX-011).
 */

/** Ferme la pop-up « C'est ton tour » et rend le prénom annoncé ; « It’s me » en anglais. */
export async function cestMoi(page: Page, libelle = 'C’est moi'): Promise<string> {
  const annonce = page.getByRole('dialog')
  await expect(annonce).toBeVisible()
  const nom = (await annonce.getByTestId('annonce-nom').textContent()) ?? ''
  await annonce.getByRole('button', { name: libelle }).click()
  await expect(annonce).toHaveCount(0)
  return nom
}

export const carte = (page: Page, nom: string) =>
  page.getByRole('list', { name: 'Cartes' }).getByRole('button', { name: nom, exact: true })

/**
 * Recache la carte retournée au clavier (Entrée : detail = 0). Un clic juste après le
 * retournement, au même endroit, compte comme 2e appui d'un double tap et est ignoré (Req-4).
 */
export const recacher = (page: Page) =>
  page.getByRole('button', { name: /Touche la carte pour la recacher/ }).press('Enter')

/**
 * Distribution complète de `nb` joueurs : chacun, dans l'ordre tiré, ferme sa pop-up et prend la
 * carte libre de plus petit rang (le k-ième joueur prend la carte k). Rend, carte par carte, le
 * prénom de qui l'a prise et le texte révélé (mot, ou « Tu es Mr. White »).
 */
export async function distribuer(page: Page, nb: number) {
  const tirages: { nom: string; mot: string }[] = []
  for (let numero = 1; numero <= nb; numero++) {
    const nom = await cestMoi(page)
    await carte(page, `Carte ${numero}`).click()
    const mot = (await page.getByTestId('mot-revele').textContent()) ?? ''
    await recacher(page)
    tirages.push({ nom, mot })
  }
  return tirages
}
