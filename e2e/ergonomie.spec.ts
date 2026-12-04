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

// --- Constats de docs/audits/2026-12-04-ux-ui.md -------------------------------------------

/** Contraste WCAG entre la couleur du texte d'un élément et le premier fond opaque sous lui. */
function contrasteDe(element: Element): number {
  const rgba = (couleur: string) => (couleur.match(/[\d.]+/g) ?? []).map(Number)
  const luminance = ([r, g, b]: number[]) => {
    const canal = (c: number) => {
      const v = c / 255
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
    }
    return 0.2126 * canal(r) + 0.7152 * canal(g) + 0.0722 * canal(b)
  }
  let fond: Element | null = element
  while (fond) {
    const [, , , a = 1] = rgba(getComputedStyle(fond).backgroundColor)
    if (a === 1 && getComputedStyle(fond).backgroundColor !== 'rgba(0, 0, 0, 0)') break
    fond = fond.parentElement
  }
  const l1 = luminance(rgba(getComputedStyle(element).color))
  const l2 = luminance(rgba(getComputedStyle(fond ?? document.body).backgroundColor))
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
}

const largeurDocument = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth)

/** Partie enregistrée (stockage versionné), joueur i = carte i ; `elimines` : indices. */
function partieStockee(
  noms: string[],
  etat: unknown,
  options: { elimines?: number[]; roles?: Record<number, string>; justicierRevele?: boolean } = {},
) {
  const { elimines = [], roles = {}, justicierRevele } = options
  return {
    id: 'p-e2e',
    joueurs: noms.map((nom, i) => ({ id: `j${i + 1}`, nom, elimine: elimines.includes(i) })),
    cartes: noms.map((_, i) => ({
      role: i === noms.length - 1 ? 'undercover' : 'civil',
      joueurId: `j${i + 1}`,
      ...(roles[i] ? { roleSpecial: roles[i] } : {}),
    })),
    paire: { motCivils: 'chat', motUndercover: 'tigre' },
    etat,
    tour: 2,
    eliminations: elimines.map((i) => ({ tour: 1, joueurId: `j${i + 1}` })),
    ...(Object.keys(roles).length ? { rolesSpeciaux: Object.values(roles) } : {}),
    ...(justicierRevele ? { justicierRevele } : {}),
  }
}

// source: audit 2026-12-04, constat 3
test('élimination : aucun défilement horizontal à 360 px', async ({ page }) => {
  await stocker(
    page,
    'partieEnCours',
    partieStockee(['Alice', 'Bruno', 'Chloé', 'David'], { nom: 'elimination', joueurId: 'j1' }),
  )
  await page.goto('/')
  await expect(page.getByRole('region', { name: 'Alice quitte la partie.' })).toBeVisible()
  expect(await largeurDocument(page)).toBeLessThanOrEqual(360)
})

// source: audit 2026-12-04, constat 4
test('classement : aucun défilement horizontal à 360 px', async ({ page }) => {
  // Hasard figé : cartes non mélangées, Chloé est l'Undercover.
  await page.addInitScript(() => {
    Math.random = () => 0.99
  })
  await lancerAvec(page, ['Alice', 'Bruno', 'Chloé'])
  for (const numero of [1, 2, 3]) {
    await carte(page, `Carte ${numero}`).click()
    await recacher(page)
  }
  await page.getByRole('button', { name: 'Passer au vote' }).click()
  await page
    .getByRole('list', { name: 'Désigner l’éliminé' })
    .getByRole('button', { name: 'Chloé' })
    .click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Oui' }).click()
  await page.getByRole('button', { name: 'Continuer' }).click()
  await page.getByRole('button', { name: 'Accueil' }).click()
  await page.getByRole('button', { name: 'Classement' }).click()
  await expect(page.getByRole('listitem').filter({ hasText: 'Alice' })).toBeVisible()
  expect(await largeurDocument(page)).toBeLessThanOrEqual(360)
})

// source: audit 2026-12-04, constat 1
test('thème sombre : message d’erreur lisible, contraste ≥ 4,5:1', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/')
  await page.getByRole('button', { name: 'Nouvelle partie' }).click()
  for (const nom of ['Alice', 'Alice']) {
    await page.getByRole('textbox', { name: 'Nom du joueur' }).fill(nom)
    await page.getByRole('button', { name: 'Ajouter' }).click()
  }
  const erreur = page.getByRole('alert')
  await expect(erreur).toBeVisible()
  expect(await erreur.evaluate(contrasteDe)).toBeGreaterThanOrEqual(4.5)
})

for (const theme of ['light', 'dark'] as const) {
  // source: audit 2026-12-04, constat 2
  test(`vote, thème ${theme === 'light' ? 'clair' : 'sombre'} : rôle spécial révélé lisible sur la carte`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: theme })
    await stocker(
      page,
      'partieEnCours',
      partieStockee(
        ['Alice', 'Bruno', 'Chloé', 'David'],
        { nom: 'vote', tirage: null },
        { roles: { 0: 'justicier' }, justicierRevele: true },
      ),
    )
    await page.goto('/')
    const etiquette = page
      .getByRole('list', { name: 'Désigner l’éliminé' })
      .getByRole('button', { name: /Alice/ })
      .getByText('Justicier')
    await expect(etiquette).toBeVisible()
    expect(await etiquette.evaluate(contrasteDe)).toBeGreaterThanOrEqual(4.5)
  })
}

// source: audit 2026-12-04, constat 5
test('préparation : la fenêtre de confirmation couvre la barre d’actions fixe', async ({
  page,
}) => {
  await stocker(page, 'joueursMemorises', ['Alice', 'Bruno', 'Chloé'])
  await page.goto('/')
  await page.getByRole('button', { name: 'Nouvelle partie' }).click()
  await page.getByRole('textbox', { name: 'Nom du joueur' }).fill('David')
  await page.getByRole('button', { name: 'Ajouter' }).click()
  const lancer = page.getByRole('button', { name: 'Lancer' })
  const boite = (await lancer.boundingBox())!
  await page.getByRole('button', { name: 'Retour' }).click()
  await expect(page.getByRole('alertdialog')).toBeVisible()

  const dessus = await page.evaluate(
    ([x, y]) => document.elementFromPoint(x, y)?.closest('.confirmation__fond') !== null,
    [boite.x + boite.width / 2, boite.y + boite.height / 2],
  )
  expect(dessus).toBe(true)
})

for (const theme of ['light', 'dark'] as const) {
  // source: audit 2026-12-04, constat 6
  test(`tour de parole, thème ${theme === 'light' ? 'clair' : 'sombre'} : joueur éliminé lisible`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: theme })
    await stocker(
      page,
      'partieEnCours',
      partieStockee(
        ['Alice', 'Bruno', 'Chloé', 'David'],
        { nom: 'discussion', premier: 1 },
        {
          elimines: [0],
        },
      ),
    )
    await page.goto('/')
    const tuile = page
      .getByRole('list', { name: 'Ordre de parole' })
      .getByRole('button', { name: /Alice/ })
    await expect(tuile).toBeVisible()
    expect(await tuile.evaluate((element) => Number(getComputedStyle(element).opacity))).toBe(1)
    for (const texte of [tuile, ...(await tuile.locator('span').all())]) {
      if (!(await texte.textContent())?.trim()) continue
      expect(await texte.evaluate(contrasteDe)).toBeGreaterThanOrEqual(4.5)
    }
  })
}

// source: audit 2026-12-04, constat 7
test('tour de parole à 9 joueurs : « Passer au vote » visible sans défiler', async ({ page }) => {
  const neuf = DOUZE.slice(0, 9)
  await stocker(page, 'partieEnCours', partieStockee(neuf, { nom: 'discussion', premier: 0 }))
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Passer au vote' })).toBeInViewport({ ratio: 1 })
})

// source: audit 2026-12-04, constat 8
test('choix du Justicier : cartes d’action, pas des cases à cocher', async ({ page }) => {
  await stocker(
    page,
    'partieEnCours',
    partieStockee(
      ['Alice', 'Bruno', 'Chloé', 'David'],
      { nom: 'vote', tirage: null, exAequo: ['j2', 'j3'] },
      { roles: { 0: 'justicier' }, justicierRevele: true },
    ),
  )
  await page.goto('/')
  const choix = page.getByRole('list', { name: 'Choix du Justicier' }).getByRole('button').first()
  await expect(choix).toBeVisible()
  const [fond, accent] = await choix.evaluate((element) => {
    const temoin = document.createElement('div')
    temoin.style.background = 'var(--color-accent)'
    document.body.append(temoin)
    const valeur = getComputedStyle(temoin).backgroundColor
    temoin.remove()
    return [getComputedStyle(element).backgroundColor, valeur]
  })
  expect(fond).toBe(accent)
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
