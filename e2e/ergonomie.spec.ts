import { expect, test, type Page } from '@playwright/test'
import { carte, cestMoi, distribuer, recacher } from './distribution-aides'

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

for (const theme of ['light', 'dark'] as const) {
  // source: UX-004 (docs/specs/stories/UX-004-cartes-prises-lisibles.story.md)
  test(`carte prise lisible en thème ${theme === 'light' ? 'clair' : 'sombre'} : contraste ≥ 4,5:1`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' })
    await lancerAvec(page, ['Clément', 'Mathilde', 'Léa'])
    const premier = await cestMoi(page)
    await carte(page, 'Carte 1').click()
    await recacher(page)
    await cestMoi(page)

    const mesure = await carte(page, `Carte 1, prise par ${premier}`).evaluate((element) => {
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
  await distribuer(page, 3)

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
  await distribuer(page, 5)
  await page.getByRole('button', { name: 'Passer au vote' }).click()
  await page
    .getByRole('list', { name: 'Désigner l’éliminé' })
    .getByRole('button', { name: 'Alice' })
    .click()
  await page.getByRole('button', { name: 'Révéler son rôle' }).click()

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
  await distribuer(page, 6)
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

// req: F-015.Req-6
test('écran « désigné » à 320 px : prénom de 20 caractères dans la carte, sans défilement horizontal', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await stocker(
    page,
    'partieEnCours',
    partieStockee(['Marie-Charlotte Dupo', 'Bruno', 'Chloé', 'David'], {
      nom: 'designation',
      joueurId: 'j1',
      origine: 'vote',
    }),
  )
  await page.goto('/')
  const carte = page.getByRole('region', { name: 'Marie-Charlotte Dupo est désigné·e' })
  await expect(carte).toBeVisible()
  await expect(page.getByRole('button', { name: 'Révéler son rôle' })).toBeFocused()
  expect(await largeurDocument(page)).toBeLessThanOrEqual(320)
  expect(await carte.evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true)
})

// source: audit 2026-12-04, constat 4
test('classement : aucun défilement horizontal à 360 px', async ({ page }) => {
  // Hasard figé : cartes non mélangées, Chloé est l'Undercover.
  await page.addInitScript(() => {
    Math.random = () => 0.99
  })
  await lancerAvec(page, ['Alice', 'Bruno', 'Chloé'])
  await distribuer(page, 3)
  await page.getByRole('button', { name: 'Passer au vote' }).click()
  await page
    .getByRole('list', { name: 'Désigner l’éliminé' })
    .getByRole('button', { name: 'Chloé' })
    .click()
  await page.getByRole('button', { name: 'Révéler son rôle' }).click()
  await page.getByRole('button', { name: 'Continuer' }).click()
  await page.getByRole('button', { name: 'Accueil' }).click()
  await page.getByRole('button', { name: 'Classement' }).click()
  // Onglet « Ce soir » (F-020) : le podium tient aussi dans la largeur.
  await expect(page.getByText('Alice', { exact: true })).toBeVisible()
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
        { nom: 'vote' },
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
      { nom: 'vote', exAequo: ['j2', 'j3'] },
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

// --- Constats 9 à 29 de docs/audits/2026-12-04-ux-ui.md ------------------------------------

const centreX = async (page: Page, role: string) => {
  const boite = (await page.getByRole('group', { name: role }).getByTestId('valeur').boundingBox())!
  return boite.x + boite.width / 2
}

// source: audit 2026-12-04, constat 9
test('retour du navigateur : ramène à l’accueil hors partie, sans effet en partie', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Historique' }).click()
  await page.goBack()
  await expect(page.getByRole('button', { name: 'Nouvelle partie' })).toBeVisible()

  await lancerAvec(page, ['Alice', 'Bruno', 'Chloé'])
  await page.goBack()
  await expect(page.getByRole('heading', { name: 'Distribution des mots' })).toBeVisible()
})

// source: audit 2026-12-04, constats 10 et 11
test('préparation : nombres alignés, sections espacées pareil', async ({ page }) => {
  await stocker(page, 'joueursMemorises', ['Alice', 'Bruno', 'Chloé', 'David', 'Emma'])
  await page.goto('/')
  await page.getByRole('button', { name: 'Nouvelle partie' }).click()

  const undercover = await centreX(page, 'Undercover')
  expect(Math.abs((await centreX(page, 'Civils')) - undercover)).toBeLessThanOrEqual(1)
  expect(Math.abs((await centreX(page, 'Mr. White')) - undercover)).toBeLessThanOrEqual(1)
  const marges = await page.evaluate(() =>
    ['.repartition', '.roles-speciaux'].map(
      (s) => getComputedStyle(document.querySelector(s)!).marginTop,
    ),
  )
  expect(marges[1]).toBe(marges[0])
})

// source: audit 2026-12-04, constat 14
test('élimination : le camp prime sur le rôle spécial, filigrane discret', async ({ page }) => {
  await stocker(
    page,
    'partieEnCours',
    partieStockee(
      ['Alice', 'Bruno', 'Chloé', 'David'],
      { nom: 'elimination', joueurId: 'j1' },
      { roles: { 0: 'vengeur' } },
    ),
  )
  await page.goto('/')
  const annonce = page.getByRole('region', { name: 'Alice quitte la partie.' })
  const taille = (texte: RegExp) =>
    annonce.getByText(texte).evaluate((e) => parseFloat(getComputedStyle(e).fontSize))
  expect(await taille(/^Rôle spécial/)).toBeLessThan(await taille(/^Son rôle/))
  const [annonceFiligrane, carteFiligrane] = await annonce.evaluate((e) => {
    const temoin = document.createElement('div')
    temoin.className = 'carte'
    document.body.append(temoin)
    const valeurs = [e, temoin].map((x) => Number(getComputedStyle(x, '::before').opacity))
    temoin.remove()
    return valeurs
  })
  expect(annonceFiligrane).toBeCloseTo(carteFiligrane / 2, 3)
})

// source: audit 2026-12-04, constat 15
test('fin : un éliminé se distingue d’un survivant', async ({ page }) => {
  await stocker(
    page,
    'partieEnCours',
    partieStockee(
      ['Alice', 'Bruno', 'Chloé', 'David'],
      { nom: 'terminee', vainqueur: 'civils' },
      {
        elimines: [3],
      },
    ),
  )
  await page.goto('/')
  const joueurs = page.getByRole('list', { name: 'Joueurs et rôles' })
  const barre = (nom: string) =>
    joueurs.getByText(nom, { exact: true }).evaluate((e) => getComputedStyle(e).textDecorationLine)
  expect(await barre('David')).toContain('line-through')
  expect(await barre('Alice')).not.toContain('line-through')
})

// source: audit 2026-12-04, constat 16
test('carte retournée : tout le contenu tient (Mr. White avec rôle spécial, en anglais)', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Math.random = () => 0.99
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Anglais' }).click()
  await page.getByRole('button', { name: 'New game' }).click()
  for (const nom of ['Alice', 'Bruno', 'Chloé', 'David', 'Emma']) {
    await page.getByRole('textbox', { name: 'Player name' }).fill(nom)
    await page.getByRole('button', { name: 'Add' }).click()
  }
  await page.getByRole('switch').click()
  await page.getByRole('button', { name: 'Start' }).click()
  for (const numero of [1, 2, 3, 4]) {
    await cestMoi(page, 'It’s me')
    await page.getByRole('button', { name: `Card ${numero}`, exact: true }).click()
    await page.getByRole('button', { name: /Tap the card to hide it/ }).press('Enter')
  }
  await cestMoi(page, 'It’s me')
  await page.getByRole('button', { name: 'Card 5', exact: true }).click()
  const carte = page.getByRole('button', { name: /Tap the card to hide it/ })
  const { contenu, visible } = await carte.evaluate((e) => ({
    contenu: e.scrollHeight,
    visible: e.clientHeight,
  }))
  expect(contenu).toBeLessThanOrEqual(visible + 1)
})

// source: audit 2026-12-07, constat 1
test('carte retournée à quatre rôles cumulés : tout le contenu tient, le mot reste dans la carte', async ({
  page,
}) => {
  // Hasard figé : la carte 3 reçoit les quatre rôles ; l'autre Cupidon, carte 2, a 20 caractères.
  await page.addInitScript(() => {
    Math.random = () => 0.99
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Nouvelle partie' }).click()
  for (const nom of ['Alice', 'Bartholomée-Aurélien', 'Chloé']) {
    await page.getByRole('textbox', { name: 'Nom du joueur' }).fill(nom)
    await page.getByRole('button', { name: 'Ajouter' }).click()
  }
  await page.getByRole('switch', { name: 'Ajouter des rôles spéciaux' }).click()
  await page.getByRole('checkbox', { name: /^Cumuler les rôles spéciaux/ }).click()
  await page.getByRole('button', { name: 'Lancer' }).click()
  for (const numero of [1, 2]) {
    await cestMoi(page)
    await page.getByRole('button', { name: `Carte ${numero}`, exact: true }).click()
    await page.getByRole('button', { name: /Touche la carte pour la recacher/ }).press('Enter')
  }
  await cestMoi(page)
  await page.getByRole('button', { name: 'Carte 3', exact: true }).click()
  const carte = page.getByRole('button', { name: /Touche la carte pour la recacher/ })
  await expect(carte.getByText('Rôle spécial : Cupidon')).toBeVisible()
  const { contenu, visible, motDansLaCarte } = await carte.evaluate((e) => {
    const mot = e.querySelector('[data-testid="mot-revele"]') as HTMLElement
    return {
      contenu: e.scrollHeight,
      visible: e.clientHeight,
      motDansLaCarte: mot.getBoundingClientRect().top >= e.getBoundingClientRect().top,
    }
  })
  expect(contenu).toBeLessThanOrEqual(visible + 1)
  expect(motDansLaCarte).toBe(true)
})

// source: audit 2026-12-04, constat 19
test('historique : le camp gagnant en tête de carte, la date d’un seul tenant', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Math.random = () => 0.99
  })
  await lancerAvec(page, ['Alice', 'Bruno', 'Chloé'])
  await distribuer(page, 3)
  await page.getByRole('button', { name: 'Passer au vote' }).click()
  await page
    .getByRole('list', { name: 'Désigner l’éliminé' })
    .getByRole('button', { name: 'Chloé' })
    .click()
  await page.getByRole('button', { name: 'Révéler son rôle' }).click()
  await page.getByRole('button', { name: 'Continuer' }).click()
  await page.getByRole('button', { name: 'Accueil' }).click()
  await page.getByRole('button', { name: 'Historique' }).click()

  const partie = page.getByRole('list', { name: 'Parties jouées' }).getByRole('button').first()
  const camp = (await partie.getByText('Victoire des Civils').boundingBox())!
  const date = (await partie.locator('span').first().boundingBox())!
  expect(camp.y).toBeLessThan(date.y)
  const hauteurLigne = await partie
    .locator('span')
    .first()
    .evaluate((e) => parseFloat(getComputedStyle(e).lineHeight) || 20)
  expect(date.height).toBeLessThan(hauteurLigne * 1.5)
})

// source: audit 2026-12-04, constat 21
test('« Abandonner » se signale comme destructeur', async ({ page }) => {
  await lancerAvec(page, ['Alice', 'Bruno', 'Chloé'])
  const [couleur, danger] = await page.getByRole('button', { name: 'Abandonner' }).evaluate((e) => {
    const temoin = document.createElement('div')
    temoin.style.color = 'var(--color-danger-text)'
    document.body.append(temoin)
    const valeur = getComputedStyle(temoin).color
    temoin.remove()
    return [getComputedStyle(e).color, valeur]
  })
  expect(couleur).toBe(danger)
})

// source: audit 2026-12-04, constats 24 et 27
test('accueil : FR et EN espacés, boutons secondaires sur deux colonnes', async ({ page }) => {
  await page.goto('/')
  const fr = (await page.getByRole('button', { name: 'Français' }).boundingBox())!
  const en = (await page.getByRole('button', { name: 'Anglais' }).boundingBox())!
  expect(en.x - (fr.x + fr.width)).toBeGreaterThanOrEqual(4)
  const regles = (await page.getByRole('button', { name: 'Règles du jeu' }).boundingBox())!
  const historique = (await page.getByRole('button', { name: 'Historique' }).boundingBox())!
  expect(historique.y).toBe(regles.y)
  expect(await largeurDocument(page)).toBeLessThanOrEqual(360)
})

// source: audit 2026-12-04, constat 25
test('thème sombre : contrôles natifs sombres, voile plus marqué', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/')
  const { schema, voile } = await page.evaluate(() => {
    const style = getComputedStyle(document.documentElement)
    return {
      schema: style.colorScheme,
      voile: style.getPropertyValue('--color-overlay').trim(),
    }
  })
  expect(schema).toBe('dark')
  expect(voile).toBe('rgba(0, 0, 0, 0.7)')
})

// source: audit 2026-12-07, constats 5, 7, 8 et 11
test('finitions de l’audit du 2026-12-07 : cumul séparé, prénom long lisible, tuile éliminée, champs de paires', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Math.random = () => 0.99
  })
  await page.goto('/')

  // Constat 11 : les champs de Mes paires occupent toute la largeur du formulaire.
  await page.getByRole('button', { name: 'Mes paires' }).click()
  const champ = page.getByRole('textbox', { name: 'Premier mot' })
  const largeurs = await champ.evaluate((e) => ({
    champ: e.getBoundingClientRect().width,
    formulaire: (e.closest('form') as HTMLElement).getBoundingClientRect().width,
  }))
  expect(largeurs.champ).toBeGreaterThan(largeurs.formulaire * 0.9)
  await page.getByRole('button', { name: 'Retour' }).click()

  // Constat 5 : la case du cumul est séparée des rôles.
  await page.getByRole('button', { name: 'Nouvelle partie' }).click()
  for (const nom of ['Maximilien-Alexandre', 'Bruno', 'Chloé', 'David']) {
    await page.getByRole('textbox', { name: 'Nom du joueur' }).fill(nom)
    await page.getByRole('button', { name: 'Ajouter' }).click()
  }
  await page.getByRole('switch', { name: 'Ajouter des rôles spéciaux' }).click()
  const cumul = page.getByRole('checkbox', { name: /^Cumuler les rôles spéciaux/ })
  expect(
    await cumul.evaluate((e) => getComputedStyle(e.closest('label') as HTMLElement).borderTopStyle),
  ).toBe('solid')
  await page.getByRole('switch', { name: 'Ajouter des rôles spéciaux' }).click()
  await page.getByRole('button', { name: 'Lancer' }).click()

  // Constat 7 : un prénom de 20 caractères tient en un corps réduit, coupé au tiret.
  const nom = page.getByTestId('annonce-nom')
  await expect(nom).toHaveText('Maximilien-Alexandre')
  const annonce = await nom.evaluate((e) => ({
    taille: parseFloat(getComputedStyle(e).fontSize),
    coupure: getComputedStyle(e).overflowWrap,
  }))
  expect(annonce.taille).toBeLessThan(48)
  expect(annonce.coupure).toBe('break-word')

  // Constat 8 : sur une tuile éliminée, le camp est en poids normal (Bruno, Civil, éliminé).
  for (const numero of [1, 2, 3, 4]) {
    if (numero > 1) await cestMoi(page)
    else await page.getByRole('dialog').getByRole('button', { name: 'C’est moi' }).click()
    await carte(page, `Carte ${numero}`).click()
    await recacher(page)
  }
  await page.getByRole('button', { name: 'Passer au vote' }).click()
  await page
    .getByRole('list', { name: 'Désigner l’éliminé' })
    .getByRole('button', { name: 'Bruno' })
    .click()
  await page.getByRole('button', { name: 'Révéler son rôle' }).click()
  await page.getByRole('button', { name: 'Continuer' }).click()
  await expect(page.getByText('Tour 2')).toBeVisible()
  const camp = page
    .getByRole('list', { name: 'Ordre de parole' })
    .getByRole('button', { name: /Bruno/ })
    .getByText('Civil', { exact: true })
  expect(await camp.evaluate((e) => getComputedStyle(e).fontWeight)).toBe('400')
})

// --- Constats de docs/audits/2026-12-10-ux-ui.md -------------------------------------------

const NEUF = DOUZE.slice(0, 9)

/** Vrai si l'élément est entièrement dans la fenêtre et que rien ne le recouvre en son centre. */
async function atteignable(page: Page, nom: string | RegExp) {
  const element = page.getByRole('button', { name: nom })
  await expect(element).toBeInViewport({ ratio: 1 })
  const boite = (await element.boundingBox())!
  return element.evaluate((e, [x, y]) => e.contains(document.elementFromPoint(x, y)), [
    boite.x + boite.width / 2,
    boite.y + boite.height / 2,
  ] as const)
}

for (const justicier of [false, true]) {
  // source: UX-012 (audit 2026-12-10, constat 1)
  test(`égalité à 9 joueurs${justicier ? ', Justicier en vie' : ''} : la validation et sa raison visibles sans défiler`, async ({
    page,
  }) => {
    await stocker(
      page,
      'partieEnCours',
      partieStockee(NEUF, { nom: 'vote' }, justicier ? { roles: { 0: 'justicier' } } : {}),
    )
    await page.goto('/')
    await page.getByRole('button', { name: 'Égalité' }).click()
    await expect(page.getByText('Sélectionnez au moins 2 joueurs')).toBeInViewport({ ratio: 1 })

    const groupe = page.getByRole('group', { name: 'Joueurs ex aequo' })
    await groupe.getByRole('button', { name: 'Alice' }).click()
    await groupe.getByRole('button', { name: 'Inès' }).click()

    const valider = justicier ? 'Le Justicier tranche' : 'Tirer au sort'
    expect(await atteignable(page, valider)).toBe(true)
    expect(await atteignable(page, 'Annuler')).toBe(true)
  })
}

// source: audit 2026-12-10, constat 2
test('vote à 9 joueurs : « Égalité » visible sans défiler', async ({ page }) => {
  await stocker(page, 'partieEnCours', partieStockee(NEUF, { nom: 'vote' }))
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Égalité' })).toBeInViewport({ ratio: 1 })
})

/**
 * Prénoms coupés au milieu d'un mot : un passage à la ligne entre deux lettres, sans espace ni
 * trait d'union avant. Rend les prénoms fautifs.
 */
function coupuresDansUnMot(elements: Element[]): string[] {
  const fautes: string[] = []
  for (const element of elements) {
    const texte = element.textContent ?? ''
    const noeud = element.firstChild
    if (!noeud || noeud.nodeType !== Node.TEXT_NODE) continue
    const plage = document.createRange()
    let hautPrecedent: number | null = null
    for (let i = 0; i < texte.length; i++) {
      if (texte[i] === ' ') continue
      plage.setStart(noeud, i)
      plage.setEnd(noeud, i + 1)
      const haut = plage.getBoundingClientRect().top
      if (hautPrecedent !== null && haut > hautPrecedent + 1 && !/[\s-]/.test(texte[i - 1])) {
        fautes.push(`${texte.slice(0, i)} / ${texte.slice(i)}`)
      }
      hautPrecedent = haut
    }
  }
  return fautes
}

const PRENOMS_LONGS = ['Bérénice-Gwendoline', 'Maximilien-Alexandre', 'Anne-Charlotte Dupré', 'Léa']

for (const [ecran, etat, selecteur] of [
  ['tour de parole', { nom: 'discussion', premier: 0 }, '.tuile__nom'],
  ['vote', { nom: 'vote' }, '.cible'],
  ['fin', { nom: 'terminee', vainqueur: 'civils' }, '.carte-fin__nom'],
] as const) {
  // source: audit 2026-12-10, constat 3
  test(`${ecran} : prénoms longs coupés aux espaces et traits d’union, jamais dans un mot`, async ({
    page,
  }) => {
    await stocker(page, 'partieEnCours', partieStockee(PRENOMS_LONGS, etat))
    await page.goto('/')
    const noms = page.locator(selecteur)
    await expect(noms).toHaveCount(PRENOMS_LONGS.length)

    expect(await noms.evaluateAll(coupuresDansUnMot)).toEqual([])
    expect(await largeurDocument(page)).toBeLessThanOrEqual(360)
    const debordements = await noms.evaluateAll((elements) =>
      elements.filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent),
    )
    expect(debordements).toEqual([])
  })
}

// source: audit 2026-12-10, constat 4
test('tuile revue : pouvoirs et rôle spécial au même corps et au même poids qu’à la distribution', async ({
  page,
}) => {
  await stocker(
    page,
    'partieEnCours',
    partieStockee(
      ['Alice', 'Bruno', 'Chloé', 'David'],
      { nom: 'discussion', premier: 0 },
      {
        roles: { 0: 'justicier' },
      },
    ),
  )
  await page.goto('/')
  await page
    .getByRole('list', { name: 'Ordre de parole' })
    .getByRole('button', { name: /Alice/ })
    .click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Oui' }).click()
  const face = page
    .getByRole('list', { name: 'Ordre de parole' })
    .getByRole('button', { name: /Alice/ })
  await expect(face.getByText('Rôle spécial : Justicier')).toBeVisible()

  const [revue, distribution] = await face.evaluate((tuile) => {
    const temoin = document.createElement('div')
    temoin.className = 'carte carte--retournee'
    temoin.innerHTML =
      '<span class="carte__role-special">x</span><span class="carte__aide">x</span>'
    document.body.append(temoin)
    const styles = (racine: Element) =>
      ['.carte__role-special', '.carte__aide'].map((s) => {
        const style = getComputedStyle(racine.querySelector(s)!)
        return `${style.fontSize} ${style.fontWeight}`
      })
    const valeurs = [styles(tuile), styles(temoin)]
    temoin.remove()
    return valeurs
  })
  expect(revue).toEqual(distribution)
})

// source: audit 2026-12-10, constat 7
test('mes paires : « Retirer » garde son libellé sur une ligne avec des mots longs', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Mes paires' }).click()
  await page.getByRole('textbox', { name: 'Premier mot' }).fill('Anticonstitutionnellement')
  await page.getByRole('textbox', { name: 'Second mot' }).fill('Intergouvernementalisation')
  await page.getByRole('button', { name: 'Ajouter la paire' }).click()

  const retirer = page.getByRole('button', { name: /^Retirer / })
  await expect(retirer).toBeVisible()
  const lignes = await retirer.evaluate((bouton) => {
    const plage = document.createRange()
    plage.selectNodeContents(bouton)
    return new Set([...plage.getClientRects()].map((r) => Math.round(r.top))).size
  })
  expect(lignes).toBe(1)
  expect(await largeurDocument(page)).toBeLessThanOrEqual(360)
})

// source: audit 2026-12-10, constat 8
test('préparation : la case « Cumuler », proposée par le refus, apparaît au-dessus de la barre fixe', async ({
  page,
}) => {
  await stocker(page, 'joueursMemorises', ['Alice', 'Bruno', 'Chloé'])
  await page.goto('/')
  await page.getByRole('button', { name: 'Nouvelle partie' }).click()
  await page.getByRole('switch', { name: 'Ajouter des rôles spéciaux' }).click()
  await expect(page.getByText(/coche « Cumuler les rôles spéciaux »/)).toBeVisible()

  const cumul = page.getByRole('checkbox', { name: /^Cumuler les rôles spéciaux/ })
  await expect
    .poll(async () => {
      const boite = (await cumul.boundingBox())!
      return cumul.evaluate(
        (e, [x, y]) => e.closest('label')!.contains(document.elementFromPoint(x, y)),
        [boite.x + boite.width / 2, boite.y + boite.height / 2] as const,
      )
    })
    .toBe(true)
})

// source: audit 2026-12-10, constat 6
test('historique : le nombre de joueurs à droite de la date, les mots sur toute la ligne', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Math.random = () => 0.99
  })
  await lancerAvec(page, ['Alice', 'Bruno', 'Chloé'])
  await distribuer(page, 3)
  await page.getByRole('button', { name: 'Passer au vote' }).click()
  await page
    .getByRole('list', { name: 'Désigner l’éliminé' })
    .getByRole('button', { name: 'Chloé' })
    .click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Oui' }).click()
  await page.getByRole('button', { name: 'Continuer' }).click()
  await page.getByRole('button', { name: 'Accueil' }).click()
  await page.getByRole('button', { name: 'Historique' }).click()

  const carte = page.getByRole('list', { name: 'Parties jouées' }).getByRole('button')
  const boite = (await carte.boundingBox())!
  const camp = (await carte.getByText('Victoire des Civils').boundingBox())!
  const date = (await carte.getByText(/2026/).boundingBox())!
  const joueurs = (await carte.getByText('3 joueurs').boundingBox())!
  const mots = (await carte.getByText(/ \/ /).boundingBox())!
  // Rangée 2 : la date à gauche, le nombre de joueurs à droite, sous le camp.
  expect(Math.abs(joueurs.y - date.y)).toBeLessThan(4)
  expect(joueurs.y).toBeGreaterThanOrEqual(camp.y + camp.height - 1)
  expect(joueurs.x).toBeGreaterThan(boite.x + boite.width / 2)
  // Rangée 3 : les mots, depuis le bord gauche de la carte.
  expect(mots.y).toBeGreaterThanOrEqual(joueurs.y + joueurs.height - 1)
  expect(Math.abs(mots.x - date.x)).toBeLessThan(2)
})

// source: audit 2026-12-10, constat 12
test('démarrage : le thème mémorisé est posé avant le premier rendu, sans flash du thème système', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await stocker(page, 'preferences', { langue: 'fr', theme: 'clair' })
  await page.addInitScript(() => {
    const observateur = new MutationObserver(() => {
      if (!document.getElementById('root')?.firstElementChild) return
      observateur.disconnect()
      Reflect.set(window, 'themeAuPremierRendu', document.documentElement.dataset.theme)
    })
    observateur.observe(document, { childList: true, subtree: true })
  })

  await page.goto('/')

  await expect(page.getByRole('button', { name: 'Nouvelle partie' })).toBeVisible()
  expect(await page.evaluate(() => Reflect.get(window, 'themeAuPremierRendu'))).toBe('light')
})

// source: audit 2026-12-10, constat 9
test('accueil : l’icône d’espion au centre du vide, aucun bouton seul sur sa rangée', async ({
  page,
}) => {
  await page.goto('/')

  const titre = (await page.getByRole('heading', { level: 1 }).boundingBox())!
  const icone = (await page.getByTestId('accueil-illustration').boundingBox())!
  const premier = (await page.getByRole('button', { name: 'Nouvelle partie' }).boundingBox())!
  const auDessus = icone.y - (titre.y + titre.height)
  const auDessous = premier.y - (icone.y + icone.height)
  expect(icone.height).toBeGreaterThan(40)
  expect(auDessus).toBeGreaterThan(0)
  expect(auDessous).toBeGreaterThan(0)
  expect(Math.abs(auDessus - auDessous)).toBeLessThan(40)
  // Six secondaires sur deux colonnes : « Réglages » partage la rangée de « Sauvegarde ».
  const sauvegarde = (await page.getByRole('button', { name: 'Sauvegarde' }).boundingBox())!
  const reglages = (await page.getByRole('button', { name: 'Réglages' }).boundingBox())!
  expect(Math.abs(reglages.y - sauvegarde.y)).toBeLessThan(2)
  expect(reglages.x).toBeGreaterThan(sauvegarde.x)
})
