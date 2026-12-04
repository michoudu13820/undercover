import { expect, test, type Page } from '@playwright/test'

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

/**
 * Recache la carte retournée au clavier (Entrée : detail = 0). Un clic juste après le
 * retournement, au même endroit, compte comme 2e appui d'un double tap et est ignoré (Req-4).
 */
const recacher = (page: Page) =>
  page.getByRole('button', { name: /Touche la carte pour la recacher/ }).press('Enter')

const carte = (page: Page, nom: string) =>
  page.getByRole('list', { name: 'Cartes' }).getByRole('button', { name: nom, exact: true })

// req: F-001.Req-4
// req: F-001.Req-11
// source: TM-01 (docs/audits/2026-12-02-threat-model.md) - Chromium et WebKit
test('rechargement pendant qu’une carte est retournée : elle revient cachée, le mot absent du DOM', async ({
  page,
}) => {
  await lancerAvec(page, ['Alice', 'Bruno', 'Chloé'])

  await carte(page, 'Carte 2').click()
  const mot = page.getByTestId('mot-revele')
  await expect(mot).toBeVisible()
  const texte = (await mot.textContent()) ?? ''
  expect(texte).not.toBe('')

  await page.reload()

  await expect(carte(page, 'Carte 2')).toBeEnabled()
  await expect(carte(page, 'Carte 1')).toBeDisabled()
  await expect(page.getByTestId('mot-revele')).toHaveCount(0)
  // Le mot entier, dans le DOM de l'app (texte et attributs) : un mot court comme « fer » se
  // retrouve sinon dans le code de la page (« reference »), sans fuite réelle.
  const dom = await page.locator('#root').evaluate((racine) => racine.outerHTML)
  const motEntier = new RegExp(
    `(^|[^\\p{L}])${texte.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^\\p{L}]|$)`,
    'u',
  )
  expect(dom).not.toMatch(motEntier)
})

// req: F-001.Req-4
// source: retour utilisateur du 2026-12-03 (cartes plus grosses, mobile first, téléphone partagé)
test('sur un téléphone (360×640), les cartes sont grandes : 3 par rangée, faciles à toucher', async ({
  page,
}) => {
  await lancerAvec(page, ['Alice', 'Bruno', 'Chloé', 'David', 'Emma', 'Farid'])

  const boites = await Promise.all(
    [1, 2, 3, 4].map((numero) => carte(page, `Carte ${numero}`).boundingBox()),
  )
  const [une, deux, trois, quatre] = boites.map((boite) => boite!)
  expect(une.width).toBeGreaterThanOrEqual(96)
  expect(une.height).toBeGreaterThanOrEqual(128)
  expect(deux.y).toBe(une.y)
  expect(trois.y).toBe(une.y)
  expect(quatre.y).toBeGreaterThan(une.y)

  await carte(page, 'Carte 1').click()
  const retournee = await page
    .getByRole('button', { name: /Touche la carte pour la recacher/ })
    .boundingBox()
  expect(retournee!.height).toBeGreaterThanOrEqual(280)

  // Au joueur suivant, la consigne « Au tour de … » reste visible en haut de l'écran.
  await recacher(page)
  await expect(page.getByText('Au tour de Bruno : choisis une carte.')).toBeInViewport()
})

// req: F-001.Req-6
// source: retour utilisateur du 2026-12-03 (vote en cartes, « Égalité » la plus grosse)
test('au vote, sur un téléphone : une carte par joueur, 3 par rangée, et « Égalité » la plus grande', async ({
  page,
}) => {
  const noms = ['Alice', 'Bruno', 'Chloé', 'David', 'Emma', 'Farid']
  await lancerAvec(page, noms)
  for (const numero of noms.keys()) {
    await carte(page, `Carte ${numero + 1}`).click()
    await recacher(page)
  }
  await page.getByRole('button', { name: 'Passer au vote' }).click()

  const cibles = page.getByRole('list', { name: 'Désigner l’éliminé' })
  const [une, deux, trois, quatre] = (
    await Promise.all(
      ['Alice', 'Bruno', 'Chloé', 'David'].map((nom) =>
        cibles.getByRole('button', { name: nom }).boundingBox(),
      ),
    )
  ).map((boite) => boite!)
  expect(une.width).toBeGreaterThanOrEqual(96)
  expect(une.height).toBeGreaterThanOrEqual(96)
  expect(deux.y).toBe(une.y)
  expect(trois.y).toBe(une.y)
  expect(quatre.y).toBeGreaterThan(une.y)

  const egalite = (await page.getByRole('button', { name: 'Égalité' }).boundingBox())!
  expect(egalite.width).toBeGreaterThan(une.width * 2)
  expect(egalite.height).toBeGreaterThanOrEqual(une.height)

  // Égalité : les ex aequo se choisissent aussi par cartes, 3 par rangée.
  await page.getByRole('button', { name: 'Égalité' }).click()
  const exAequo = page.getByRole('group', { name: 'Joueurs ex aequo' })
  const [a, b, c, d] = (
    await Promise.all(
      ['Alice', 'Bruno', 'Chloé', 'David'].map((nom) =>
        exAequo.getByRole('button', { name: nom }).boundingBox(),
      ),
    )
  ).map((boite) => boite!)
  expect(a.width).toBeGreaterThanOrEqual(96)
  expect(a.height).toBeGreaterThanOrEqual(96)
  expect(b.y).toBe(a.y)
  expect(c.y).toBe(a.y)
  expect(d.y).toBeGreaterThan(a.y)
})

// source: F-006 (docs/specs/proposals/icone-espion.md) - icône d'espion de l'app et filigrane des cartes
test('icône d’espion : icône de l’app (onglet, écran d’accueil) et filigrane léger des cartes', async ({
  page,
  request,
}) => {
  await lancerAvec(page, ['Alice', 'Bruno', 'Chloé'])

  for (const rel of ['icon', 'apple-touch-icon']) {
    const href = await page.locator(`link[rel="${rel}"]`).getAttribute('href')
    expect(href).toMatch(/espion/)
    expect((await request.get(href!)).status()).toBe(200)
  }

  const filigrane = await carte(page, 'Carte 1').evaluate((element) => {
    const style = getComputedStyle(element, '::before')
    return {
      image: style.maskImage || style.getPropertyValue('-webkit-mask-image'),
      opacite: Number(style.opacity),
    }
  })
  expect(filigrane.image).toMatch(/espion/)
  expect(filigrane.opacite).toBeGreaterThan(0)
  expect(filigrane.opacite).toBeLessThanOrEqual(0.25)
})

// req: F-001.Req-4
// req: F-001.Req-13
// source: retour utilisateur du 2026-12-03 (carte retournée par-dessus, sans décaler les autres)
test('la carte retournée et la tuile revue s’affichent par-dessus, sans décaler les autres', async ({
  page,
}) => {
  // Sans animation de retournement : les mesures portent sur la carte posée.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const noms = ['Alice', 'Bruno', 'Chloé', 'David', 'Emma', 'Farid']
  await lancerAvec(page, noms)
  const positions = async (libelles: string[]) =>
    Promise.all(libelles.map((nom) => carte(page, nom).boundingBox()))

  const avant = await positions(['Carte 4', 'Carte 5', 'Carte 6'])
  await carte(page, 'Carte 1').click()
  const face = page.getByRole('button', { name: /Touche la carte pour la recacher/ })
  await expect(face).toBeInViewport({ ratio: 1 })
  expect(await positions(['Carte 4', 'Carte 5', 'Carte 6'])).toEqual(avant)
  const boiteFace = (await face.boundingBox())!
  expect(boiteFace.width).toBeGreaterThan(300)
  await recacher(page)

  for (const numero of [2, 3, 4, 5, 6]) {
    await carte(page, `Carte ${numero}`).click()
    await recacher(page)
  }
  const tuiles = page.getByRole('list', { name: 'Ordre de parole' })
  const tuile = (nom: string) =>
    tuiles.getByRole('button', { name: new RegExp(`^\\d+\\. ${nom}$`) })
  // Position dans la page (un défilement n'est pas un décalage), arrondie au pixel (le rendu
  // varie de quelques centièmes de pixel d'un affichage à l'autre).
  const dansLaPage = (nom: string) =>
    tuile(nom).evaluate((element) => {
      const { left, top } = element.getBoundingClientRect()
      return { x: Math.round(left + window.scrollX), y: Math.round(top + window.scrollY) }
    })
  const positionsTuiles = () => Promise.all(['Bruno', 'Chloé', 'David'].map(dansLaPage))
  const avantTuiles = await positionsTuiles()
  await tuile('Alice').click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Oui' }).click()
  await expect(page.getByTestId('mot-revele')).toBeInViewport({ ratio: 1 })
  expect(await positionsTuiles()).toEqual(avantTuiles)
})

// req: F-001.Req-5
// req: F-001.Req-6
// source: retour utilisateur du 2026-12-03 (chaque écran repart en haut)
// (le tour de parole présente une carte par joueur : numéro en grand, prénom en dessous)
test('chaque nouvel écran repart en haut : le titre du vote est visible après un défilement', async ({
  page,
}) => {
  const noms = ['Alice', 'Bruno', 'Chloé', 'David', 'Emma', 'Farid', 'Gabin', 'Hugo', 'Inès']
  await lancerAvec(page, noms)
  for (const numero of noms.keys()) {
    await carte(page, `Carte ${numero + 1}`).click()
    await recacher(page)
  }
  await expect(page.getByRole('heading', { name: 'Tour de parole' })).toBeInViewport()
  // Cartes du tour de parole : 3 par rangée, numéro en grand au-dessus du prénom.
  const parole = page.getByRole('list', { name: 'Ordre de parole' })
  const [p1, p2, p3, p4] = (
    await Promise.all(
      [1, 2, 3, 4].map((n) =>
        parole.getByRole('button', { name: new RegExp(`^${n}\\. `) }).boundingBox(),
      ),
    )
  ).map((boite) => boite!)
  expect(p1.width).toBeGreaterThanOrEqual(96)
  expect(p2.y).toBe(p1.y)
  expect(p3.y).toBe(p1.y)
  expect(p4.y).toBeGreaterThan(p1.y)

  const passer = page.getByRole('button', { name: 'Passer au vote' })
  // « Passer au vote » est fixé en bas (audit 2026-12-04) : on défile soi-même jusqu'en bas.
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await expect(page.getByRole('heading', { name: 'Tour de parole' })).not.toBeInViewport()
  await passer.click()

  await expect(page.getByRole('heading', { name: 'Vote' })).toBeInViewport()
})

// req: F-001.Req-4
// req: F-001.Req-11
test('reprise d’une partie après fermeture : même joueur, cartes prises grisées', async ({
  page,
}) => {
  await lancerAvec(page, ['Alice', 'Bruno', 'Chloé'])
  await carte(page, 'Carte 1').click()
  await recacher(page)
  await expect(page.getByText('Au tour de Bruno : choisis une carte.')).toBeVisible()

  await page.goto('about:blank')
  await page.goto('/')

  await expect(page.getByText('Au tour de Bruno : choisis une carte.')).toBeVisible()
  await expect(carte(page, 'Carte 1, prise par Alice')).toBeDisabled()
  await expect(carte(page, 'Carte 2')).toBeEnabled()
  await expect(page.getByTestId('mot-revele')).toHaveCount(0)
})

// req: F-001.Req-11
// source: story F-001-6 (reprise à un état avancé, Chromium et WebKit)
test('reprise après fermeture au vote du tour 2 : l’éliminé du tour 1 n’est plus désignable', async ({
  page,
}) => {
  const noms = ['Alice', 'Bruno', 'Chloé', 'David', 'Emma']
  await lancerAvec(page, noms)
  const mots: string[] = []
  for (const numero of [1, 2, 3, 4, 5]) {
    await carte(page, `Carte ${numero}`).click()
    mots.push((await page.getByTestId('mot-revele').textContent()) ?? '')
    await recacher(page)
  }
  // 5 joueurs : 3 Civils (même mot), 1 Undercover, 1 Mr. White. Éliminer un Civil laisse 2 Civils
  // et 2 infiltrés en vie : la partie continue au tour 2.
  const motCivils = mots.find((mot) => mots.filter((m) => m === mot).length === 3)
  const civil = noms[mots.indexOf(motCivils!)]
  await page.getByRole('button', { name: 'Passer au vote' }).click()
  await page
    .getByRole('list', { name: 'Désigner l’éliminé' })
    .getByRole('button', { name: civil })
    .click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Oui' }).click()
  await page.getByRole('button', { name: 'Continuer' }).click()
  await expect(page.getByText('Tour 2')).toBeVisible()
  await page.getByRole('button', { name: 'Passer au vote' }).click()

  await page.goto('about:blank')
  await page.goto('/')

  await expect(page.getByRole('heading', { name: 'Vote' })).toBeVisible()
  const cibles = page.getByRole('list', { name: 'Désigner l’éliminé' }).getByRole('button')
  await expect(cibles).toHaveCount(4)
  await expect(
    page.getByRole('list', { name: 'Désigner l’éliminé' }).getByRole('button', { name: civil }),
  ).toHaveCount(0)
})

// req: F-001.Req-4
// req: F-001.Req-5
// req: F-001.Req-6
// req: F-001.Req-8
test('partie jusqu’à la victoire des Civils : l’intrus repéré par son mot est éliminé', async ({
  page,
}) => {
  const noms = ['Alice', 'Bruno', 'Chloé']
  await lancerAvec(page, noms)
  const mots: string[] = []
  for (const numero of [1, 2, 3]) {
    await carte(page, `Carte ${numero}`).click()
    mots.push((await page.getByTestId('mot-revele').textContent()) ?? '')
    await recacher(page)
  }
  // 3 joueurs : 2 Civils (même mot) et 1 Undercover (l'autre mot).
  const intrus = noms[mots.findIndex((mot) => mots.filter((m) => m === mot).length === 1)]

  await expect(page.getByRole('heading', { name: 'Tour de parole' })).toBeVisible()
  await page.getByRole('button', { name: 'Passer au vote' }).click()
  await page
    .getByRole('list', { name: 'Désigner l’éliminé' })
    .getByRole('button', { name: intrus })
    .click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Oui' }).click()
  await expect(page.getByText('Son rôle : Undercover')).toBeVisible()
  await page.getByRole('button', { name: 'Continuer' }).click()

  await expect(page.getByRole('heading', { name: 'Victoire des Civils' })).toBeVisible()
  // F-001-5 : points par joueur (2 par Civil, 0 à l'intrus), puis rejouer avec la même liste.
  const cartesFin = page.getByRole('list', { name: 'Joueurs et rôles' }).getByRole('listitem')
  await expect(cartesFin.filter({ hasText: intrus })).toContainText('Undercover')
  await expect(cartesFin.filter({ hasText: 'Gagnant' })).toHaveCount(2)
  await expect(page.getByText('2 pts', { exact: true })).toHaveCount(2)
  const stockage = await page.evaluate(() => ({
    historique: localStorage.getItem('undercover:historique'),
    partieEnCours: localStorage.getItem('undercover:partieEnCours'),
  }))
  expect(JSON.parse(stockage.historique ?? 'null')?.donnee).toHaveLength(1)
  expect(stockage.partieEnCours).toBeNull()
  await page.getByRole('button', { name: 'Rejouer avec les mêmes joueurs' }).click()
  await expect(page.getByRole('heading', { name: 'Distribution des mots' })).toBeVisible()
  await expect(page.getByText('Au tour d’Alice : choisis une carte.')).toBeVisible()
})
