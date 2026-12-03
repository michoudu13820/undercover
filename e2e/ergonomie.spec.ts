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

async function lancerAvec(page: Page, noms: string[]) {
  await page.goto('/')
  await page.getByRole('button', { name: 'Nouvelle partie' }).click()
  for (const nom of noms) {
    await page.getByRole('textbox', { name: 'Nom du joueur' }).fill(nom)
    await page.getByRole('button', { name: 'Ajouter' }).click()
  }
  await page.getByRole('button', { name: 'Lancer' }).click()
  await expect(page.getByRole('heading', { name: 'Distribution des mots' })).toBeVisible()
}

const carte = (page: Page, nom: string) =>
  page.getByRole('list', { name: 'Cartes' }).getByRole('button', { name: nom, exact: true })
const recacher = (page: Page) =>
  page.getByRole('button', { name: /Touche la carte pour la recacher/ }).press('Enter')

for (const theme of ['light', 'dark'] as const) {
  // source: UX-004 (docs/specs/stories/UX-004-cartes-prises-lisibles.story.md)
  test(`carte prise lisible en thème ${theme === 'light' ? 'clair' : 'sombre'} : contraste ≥ 4,5:1`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' })
    await lancerAvec(page, ['Clément', 'Mathilde', 'Léa'])
    await carte(page, 'Carte 1').click()
    await recacher(page)

    const mesure = await carte(page, 'Carte 1, prise par Clément').evaluate((element) => {
      const rgb = (couleur: string) => (couleur.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number)
      const luminance = ([r, g, b]: number[]) => {
        const canal = (c: number) => {
          const v = c / 255
          return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
        }
        return 0.2126 * canal(r) + 0.7152 * canal(g) + 0.0722 * canal(b)
      }
      const style = getComputedStyle(element)
      const texte = getComputedStyle(element.querySelector('.carte__dos')!)
      const [l1, l2] = [luminance(rgb(texte.color)), luminance(rgb(style.backgroundColor))]
      return {
        contraste: (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05),
        opacite: Number(style.opacity),
      }
    })

    expect(mesure.opacite).toBe(1)
    expect(mesure.contraste).toBeGreaterThanOrEqual(4.5)
  })
}

// source: UX-007 (docs/specs/stories/UX-007-filigrane-discret.story.md)
test('filigrane deux fois plus discret sur les cartes à texte (tour de parole) que face cachée', async ({
  page,
}) => {
  const noms = ['Alice', 'Bruno', 'Chloé']
  await lancerAvec(page, noms)
  const opaciteFiligrane = (element: Element) =>
    Number(getComputedStyle(element, '::before').opacity)
  const faceCachee = await carte(page, 'Carte 1').evaluate(opaciteFiligrane)
  for (const numero of [1, 2, 3]) {
    await carte(page, `Carte ${numero}`).click()
    await recacher(page)
  }

  const parole = await page
    .getByRole('list', { name: 'Ordre de parole' })
    .getByRole('button')
    .first()
    .evaluate(opaciteFiligrane)

  expect(faceCachee).toBeGreaterThan(0)
  expect(parole).toBeCloseTo(faceCachee / 2, 3)
})

// source: UX-005 (docs/specs/stories/UX-005-elimination-carte.story.md)
test('élimination : grande carte, rôle en très grand', async ({ page }) => {
  await lancerAvec(page, ['Alice', 'Bruno', 'Chloé', 'David', 'Emma'])
  for (const numero of [1, 2, 3, 4, 5]) {
    await carte(page, `Carte ${numero}`).click()
    await recacher(page)
  }
  await page.getByRole('button', { name: 'Passer au vote' }).click()
  await page
    .getByRole('list', { name: 'Désigner l’éliminé' })
    .getByRole('button', { name: 'Alice' })
    .click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Oui' }).click()

  const annonce = page.getByRole('region', { name: 'Alice quitte la partie.' })
  const boite = (await annonce.boundingBox())!
  expect(boite.width).toBeGreaterThanOrEqual(300)
  expect(boite.height).toBeGreaterThanOrEqual(200)
  const taille = await annonce
    .getByText(/^Son rôle :/)
    .evaluate((element) => parseFloat(getComputedStyle(element).fontSize))
  expect(taille).toBeGreaterThanOrEqual(28)
})

// source: UX-008 et UX-009 (docs/specs/stories/UX-008-vote-egalite-visible.story.md,
// docs/specs/stories/UX-009-egalite-consigne.story.md)
test('vote à 6 joueurs : « Égalité » visible sans défiler ; l’égalité s’ouvre en haut de l’écran', async ({
  page,
}) => {
  await lancerAvec(page, ['Alice', 'Bruno', 'Chloé', 'David', 'Emma', 'Farid'])
  for (const numero of [1, 2, 3, 4, 5, 6]) {
    await carte(page, `Carte ${numero}`).click()
    await recacher(page)
  }
  await page.getByRole('button', { name: 'Passer au vote' }).click()

  const egalite = page.getByRole('button', { name: 'Égalité' })
  await expect(egalite).toBeInViewport({ ratio: 1 })

  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await egalite.click()
  await expect(page.getByRole('heading', { name: 'Vote' })).toBeInViewport()
})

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
