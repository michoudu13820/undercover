import { expect, test, type Locator, type Page } from '@playwright/test'
import { carte as carteNumero, cestMoi, recacher } from './distribution-aides'

// F-026 : polices « enquête » auto-hébergées (Black Ops One, Stardos Stencil), vérifiées dans un
// vrai navigateur (jsdom ne charge aucune police). Les mesures de débordement se font polices
// chargées (`document.fonts.ready`) : le passage du repli à la police peut élargir un texte.

/** Hasard figé (0.99) : cartes non mélangées, le 3e joueur (Chloé) est l'Undercover. */
const JOUEURS = ['Alice', 'Bruno', 'Chloé']
const MOT_LONG = 'Anticonstitutionnellement'

const largeurDocument = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth)
const policesPretes = (page: Page) => page.evaluate(async () => void (await document.fonts.ready))
/** Première famille de la pile calculée, sans guillemets. */
const police = (element: Locator) =>
  element.evaluate((e) => getComputedStyle(e).fontFamily.split(',')[0].replace(/["']/g, '').trim())
/** Familles dont la police est chargée (`loaded`) ou en échec (`error`). */
const policesAuStatut = (page: Page, statut: FontFaceLoadStatus) =>
  page.evaluate(
    (s) =>
      [...document.fonts].filter((f) => f.status === s).map((f) => f.family.replace(/["']/g, '')),
    statut,
  )

async function figerLeHasard(page: Page) {
  await page.addInitScript(() => {
    Math.random = () => 0.99
  })
}

/** Partie complète de 3 joueurs depuis l'accueil, jusqu'à « Victoire des Civils ». */
async function partieComplete(page: Page, auMot: (mot: Locator) => Promise<void> = async () => {}) {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.getByRole('button', { name: 'Nouvelle partie' }).click()
  for (const nom of JOUEURS) {
    await page.getByRole('textbox', { name: 'Nom du joueur' }).fill(nom)
    await page.getByRole('button', { name: 'Ajouter' }).click()
  }
  await page.getByRole('button', { name: 'Lancer' }).click()
  await cestMoi(page)
  await page.getByRole('button', { name: 'Carte 1', exact: true }).click()
  await auMot(page.getByTestId('mot-revele'))
  await recacher(page)
  for (let numero = 2; numero <= JOUEURS.length; numero++) {
    await cestMoi(page)
    await carteNumero(page, `Carte ${numero}`).click()
    await recacher(page)
  }
  await page.getByRole('button', { name: 'Passer au vote' }).click()
  await page
    .getByRole('list', { name: 'Désigner l’éliminé' })
    .getByRole('button', { name: 'Chloé' })
    .click()
  await page.getByRole('button', { name: 'Révéler son rôle' }).click()
  await expect(page.getByRole('heading', { name: 'Élimination' })).toBeVisible()
  await page.getByRole('button', { name: 'Continuer' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Victoire des Civils' })).toBeVisible()
}

/** Écrit des données versionnées du stockage avant le premier chargement de l'app. */
async function stocker(page: Page, donnees: Record<string, unknown>) {
  await page.addInitScript((d) => {
    if (sessionStorage.getItem('graine')) return
    for (const [cle, donnee] of Object.entries(d)) {
      localStorage.setItem(`undercover:${cle}`, JSON.stringify({ schemaVersion: 1, donnee }))
    }
    sessionStorage.setItem('graine', '1')
  }, donnees)
}

const preferences = (theme: 'clair' | 'sombre', tailleTexte: 'normale' | 'tresGrande') => ({
  langue: 'fr',
  theme,
  tailleTexte,
  animations: 'systeme',
  vibrations: false,
})

/** Partie enregistrée de 4 joueurs (le 4e Undercover) ; `prises` : cartes déjà choisies. */
function partieStockee(
  etat: unknown,
  options: { prises?: boolean; noms?: string[]; eliminations?: unknown[]; roles?: string[] } = {},
) {
  const { prises = true, noms = ['Alice', 'Bruno', 'Chloé', 'David'], eliminations = [] } = options
  const elimines = new Set(eliminations.map((e) => (e as { joueurId: string }).joueurId))
  return {
    id: 'p-e2e',
    joueurs: noms.map((nom, i) => ({ id: `j${i + 1}`, nom, elimine: elimines.has(`j${i + 1}`) })),
    cartes: noms.map((_, i) => ({
      role: i === noms.length - 1 ? 'undercover' : 'civil',
      joueurId: prises ? `j${i + 1}` : null,
      ...(options.roles?.[i] ? { roleSpecial: options.roles[i] } : {}),
    })),
    paire: { motCivils: MOT_LONG, motUndercover: 'Constitution' },
    etat,
    tour: 2,
    eliminations,
    ...(options.roles ? { rolesSpeciaux: options.roles.filter(Boolean) } : {}),
  }
}

/** Nombre de lignes d'un texte rendu (sommets distincts de ses boîtes de ligne). */
const lignes = (element: Locator) =>
  element.evaluate((e) => {
    const plage = document.createRange()
    plage.selectNodeContents(e)
    return new Set([...plage.getClientRects()].map((r) => Math.round(r.top))).size
  })

/** Le texte tient dans son conteneur : rien ne dépasse à droite ni à gauche. */
const dansLeConteneur = (element: Locator, conteneur: Locator) =>
  Promise.all([element.boundingBox(), conteneur.boundingBox()]).then(
    ([e, c]) => e !== null && c !== null && e.x >= c.x - 1 && e.x + e.width <= c.x + c.width + 1,
  )

// req: F-026.Req-1
// req: F-026.Req-2
// req: F-026.Req-3
test('polices : titres, mot et tampon dans leur police, aucune requête hors de l’origine', async ({
  page,
  baseURL,
}) => {
  const origine = new URL(baseURL ?? '').origin
  const horsOrigine: string[] = []
  page.on('request', (requete) => {
    const url = requete.url()
    if (!url.startsWith('data:') && new URL(url).origin !== origine) horsOrigine.push(url)
  })
  await figerLeHasard(page)

  await partieComplete(page, async (mot) => {
    await policesPretes(page)
    expect(await police(mot)).toBe('Black Ops One')
  })

  await policesPretes(page)
  expect(await policesAuStatut(page, 'loaded')).toEqual(
    expect.arrayContaining(['Black Ops One', 'Stardos Stencil']),
  )
  expect(await police(page.getByRole('heading', { level: 1 }))).toBe('Black Ops One')
  const gagnant = page.getByText('Gagnant', { exact: true }).first()
  expect(await police(gagnant)).toBe('Stardos Stencil')
  // Capitales par la mise en forme : le texte lu reste « Gagnant ».
  await expect(gagnant).toHaveText('Gagnant')
  expect(await police(page.getByRole('button', { name: 'Rejouer' }))).not.toMatch(
    /Black Ops One|Stardos Stencil/,
  )
  expect(horsOrigine).toEqual([])
})

// req: F-026.Req-4
test('police indisponible : partie complète jouable, titres et mot en repli système, en gras', async ({
  page,
}) => {
  await page.route('**/*.woff2', (route) => route.abort())
  const erreursApp: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error' && !/Failed to load resource|woff2/i.test(message.text()))
      erreursApp.push(message.text())
  })
  await figerLeHasard(page)

  await partieComplete(page, async (mot) => {
    await expect(mot).toBeVisible()
    expect(await mot.evaluate((e) => getComputedStyle(e).fontWeight)).toBe('700')
  })

  await policesPretes(page)
  expect(await policesAuStatut(page, 'loaded')).toEqual([])
  await expect(page.getByText('Gagnant', { exact: true }).first()).toBeVisible()
  await expect(page.getByRole('alert')).toHaveCount(0)
  expect(erreursApp).toEqual([])
})

for (const tailleTexte of ['normale', 'tresGrande'] as const) {
  for (const theme of ['clair', 'sombre'] as const) {
    // req: F-026.Req-5
    test(`mot de 25 lettres à 320 px (${tailleTexte}, ${theme}) : dans la carte retournée, 3 lignes au plus`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 640 })
      await stocker(page, {
        preferences: preferences(theme, tailleTexte),
        partieEnCours: partieStockee(
          { nom: 'distribution', joueur: 0, carte: null, retournee: false },
          { prises: false },
        ),
      })
      await page.goto('/')
      await cestMoi(page)
      await page.getByRole('button', { name: 'Carte 1', exact: true }).click()
      const mot = page.getByTestId('mot-revele')
      await expect(mot).toHaveText(MOT_LONG)
      await policesPretes(page)
      const carte = page.getByRole('button', { name: /Touche la carte pour la recacher/ })
      expect(await dansLeConteneur(mot, carte)).toBe(true)
      expect(await lignes(mot)).toBeLessThanOrEqual(3)
      expect(await largeurDocument(page)).toBeLessThanOrEqual(320)
    })
  }
}

// req: F-026.Req-5
test('mot de 25 lettres à 320 px, « Très grande » : dans la tuile revue du tour de parole', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await stocker(page, {
    preferences: preferences('sombre', 'tresGrande'),
    partieEnCours: partieStockee({ nom: 'discussion', premier: 0 }),
  })
  await page.goto('/')
  const tuile = page
    .getByRole('list', { name: 'Ordre de parole' })
    .getByRole('button', { name: /Alice/ })
  await tuile.click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Oui' }).click()
  const mot = tuile.getByTestId('mot-revele')
  await expect(mot).toHaveText(MOT_LONG)
  await policesPretes(page)
  expect(await police(mot)).toBe('Black Ops One')
  expect(await dansLeConteneur(mot, tuile)).toBe(true)
  expect(await lignes(mot)).toBeLessThanOrEqual(3)
  expect(await largeurDocument(page)).toBeLessThanOrEqual(320)
})

// req: F-026.Req-1
// req: F-026.Req-5
test('prénom de 20 caractères en titre de la fiche à 320 px, « Très grande » : coupé dans l’écran', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 })
  const nom = 'Marie-Charlotte Dupo'
  await stocker(page, {
    preferences: preferences('clair', 'tresGrande'),
    historique: [
      {
        id: 'h1',
        date: '2026-11-20T20:00:00.000Z',
        joueurs: [nom, 'Bruno', 'Chloé'].map((n, i) => ({
          id: `h1-${i}`,
          nom: n,
          role: i === 2 ? 'undercover' : 'civil',
          elimineAuTour: i === 2 ? 1 : null,
        })),
        paire: { motCivils: 'zèbre', motUndercover: 'girafe' },
        campGagnant: 'civils',
        eliminations: [{ tour: 1, joueurId: 'h1-2' }],
      },
    ],
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Classement' }).click()
  await page.getByRole('button', { name: `Fiche de ${nom}` }).click()

  const titre = page.getByRole('heading', { level: 1, name: nom })
  await expect(titre).toBeVisible()
  await policesPretes(page)
  expect(await police(titre)).toBe('Black Ops One')
  expect(await titre.evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true)
  expect(await largeurDocument(page)).toBeLessThanOrEqual(320)
})

// req: F-026.Req-2
// req: F-026.Req-5
test('tampons longs de l’écran de fin à 320 px, « Très grande » : coupés entre les mots, dans leur carte', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await stocker(page, {
    preferences: preferences('sombre', 'tresGrande'),
    partieEnCours: partieStockee(
      { nom: 'terminee', vainqueur: 'civils' },
      {
        roles: ['', 'vengeur', 'cupidon', ''],
        eliminations: [
          { tour: 1, joueurId: 'j2' },
          { tour: 1, joueurId: 'j4', parVengeur: true },
          { tour: 2, joueurId: 'j3' },
          { tour: 2, joueurId: 'j1', parDestin: true },
        ],
      },
    ),
  })
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'Victoire des Civils' })).toBeVisible()
  await policesPretes(page)

  for (const texte of ['Éliminé par le Vengeur', 'Éliminé par le destin', 'Gagnant']) {
    const tampon = page.getByText(texte, { exact: true }).first()
    await expect(tampon).toBeVisible()
    expect(await police(tampon)).toBe('Stardos Stencil')
    // Dans sa carte de joueur (élément de liste parent), sans en sortir.
    const dansSaCarte = await tampon.evaluate((e) => {
      const t = e.getBoundingClientRect()
      const c = e.closest('li')?.getBoundingClientRect()
      return c !== undefined && t.left >= c.left - 1 && t.right <= c.right + 1
    })
    expect(dansSaCarte).toBe(true)
    expect(await tampon.evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true)
  }
  expect(await largeurDocument(page)).toBeLessThanOrEqual(320)
})

/** Rapport de contraste WCAG entre deux couleurs CSS calculées `rgb(a)`. */
function contraste(a: string, b: string): number {
  const luminance = (couleur: string) => {
    const [r, g, bl] = (couleur.match(/[\d.]+/g) ?? []).slice(0, 3).map((v) => {
      const c = Number(v) / 255
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl
  }
  const [clair, sombre] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (clair + 0.05) / (sombre + 0.05)
}

/** Couleur du texte, de la bordure et du premier fond opaque (l'élément ou un ancêtre). */
const couleurs = (element: Locator) =>
  element.evaluate((e) => {
    let fond = 'rgba(0, 0, 0, 0)'
    for (let n: Element | null = e; n; n = n.parentElement) {
      const c = getComputedStyle(n).backgroundColor
      if (!/rgba\(.*, 0\)$/.test(c) && c !== 'transparent') {
        fond = c
        break
      }
    }
    const style = getComputedStyle(e)
    return { texte: style.color, bordure: style.borderTopColor, fond }
  })

for (const theme of ['clair', 'sombre'] as const) {
  // req: F-026.Req-5
  test(`contrastes des tampons, thème ${theme} : texte ≥ 4,5:1, bordure ≥ 3:1`, async ({
    page,
  }) => {
    await stocker(page, {
      preferences: preferences(theme, 'normale'),
      partieEnCours: partieStockee(
        { nom: 'designation', joueurId: 'j1', origine: 'tirage' },
        { roles: ['', 'vengeur', '', ''] },
      ),
    })
    await page.goto('/')
    const origine = page.getByText('Tiré au sort parmi les ex aequo', { exact: true })
    await expect(origine).toBeVisible()
    await policesPretes(page)
    expect(await police(origine)).toBe('Stardos Stencil')
    // Tampon droit : aucune inclinaison.
    expect(await origine.evaluate((e) => getComputedStyle(e).rotate)).toBe('none')
    const mesures = [await couleurs(origine)]

    // Écran de fin : « Gagnant » (fond accent) et « Éliminé… » (carte de surface).
    await page.evaluate(
      (partie) => {
        localStorage.setItem(
          'undercover:partieEnCours',
          JSON.stringify({ schemaVersion: 1, donnee: partie }),
        )
      },
      partieStockee(
        { nom: 'terminee', vainqueur: 'civils' },
        { eliminations: [{ tour: 1, joueurId: 'j4' }] },
      ),
    )
    await page.reload()
    await expect(page.getByRole('heading', { level: 1, name: 'Victoire des Civils' })).toBeVisible()
    await policesPretes(page)
    const gagnant = page.getByText('Gagnant', { exact: true }).first()
    const elimine = page.getByText('Éliminé', { exact: true })
    // Inclinés, de 3° au plus.
    for (const incline of [gagnant, elimine]) {
      const angle = await incline.evaluate((e) => parseFloat(getComputedStyle(e).rotate))
      expect(angle).toBeLessThan(0)
      expect(angle).toBeGreaterThanOrEqual(-3)
    }
    mesures.push(await couleurs(gagnant), await couleurs(elimine))

    for (const { texte, bordure, fond } of mesures) {
      expect(contraste(texte, fond)).toBeGreaterThanOrEqual(4.5)
      expect(contraste(bordure, fond)).toBeGreaterThanOrEqual(3)
    }
  })
}
