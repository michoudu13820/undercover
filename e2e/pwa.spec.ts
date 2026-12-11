import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { cestMoi } from './distribution-aides'

/** En-têtes Netlify de `netlify.toml` (SEC-001) : bloc `[[headers]]` du chemin donné. */
function enTetesNetlify(chemin: string): Record<string, string> {
  const toml = readFileSync('netlify.toml', 'utf8')
  const blocs = toml.split('[[headers]]').slice(1)
  const bloc = blocs.find((b) => b.includes(`for = "${chemin}"`))
  if (!bloc) return {}
  return Object.fromEntries(
    [...bloc.matchAll(/^\s*([A-Za-z-]+)\s*=\s*"([^"]*)"\s*$/gm)]
      .filter(([, cle]) => cle !== 'for')
      .map(([, cle, valeur]) => [cle, valeur]),
  )
}

// source: SEC-001 (TM-16, TM-17, TM-18 de docs/audits/2026-12-02-threat-model.md)
test('netlify.toml : en-têtes de sécurité sur toutes les pages, sw.js jamais mis en cache', () => {
  const tout = enTetesNetlify('/*')
  expect(tout['Content-Security-Policy']).toMatch(/default-src 'self'/)
  expect(tout['Content-Security-Policy']).toMatch(/connect-src 'self'/)
  expect(tout['Content-Security-Policy']).not.toMatch(/unsafe-eval|unsafe-inline/)
  expect(tout['X-Content-Type-Options']).toBe('nosniff')
  expect(tout['Referrer-Policy']).toBe('no-referrer')
  expect(tout['Permissions-Policy']).toMatch(/camera=\(\)/)
  expect(enTetesNetlify('/sw.js')['Cache-Control']).toBe('no-cache')
})

test.describe('avec la CSP de production', () => {
  // Le routage Playwright ne voit pas les requêtes servies par un service worker.
  test.use({ serviceWorkers: 'block' })

  // source: SEC-001 (TM-16, TM-17)
  test('l’application fonctionne sous la CSP de netlify.toml, sans aucune violation', async ({
    page,
  }) => {
    const csp = enTetesNetlify('/*')['Content-Security-Policy']
    expect(csp).toBeTruthy()
    const violations: string[] = []
    page.on('console', (message) => {
      if (/Content Security Policy/i.test(message.text())) violations.push(message.text())
    })
    await page.route('**/*', async (route) => {
      const reponse = await route.fetch()
      await route.fulfill({
        response: reponse,
        headers: { ...reponse.headers(), 'content-security-policy': csp },
      })
    })

    await page.goto('/')
    await page.getByRole('button', { name: 'Nouvelle partie' }).click()
    for (const nom of ['Alice', 'Bruno', 'Chloé']) {
      await page.getByRole('textbox', { name: 'Nom du joueur' }).fill(nom)
      await page.getByRole('button', { name: 'Ajouter' }).click()
    }
    await page.getByRole('button', { name: 'Lancer' }).click()
    await cestMoi(page)
    await page.getByRole('button', { name: 'Carte 1', exact: true }).click()

    await expect(page.getByTestId('mot-revele')).toBeVisible()
    expect(violations).toEqual([])
  })
})

// Build de production servi par `vite preview` (projet « pwa » de playwright.config.ts) : le
// service worker n'existe pas en développement.

// req: NF-002.Req-1
test('manifest servi : nom, plein écran, icônes 192 et 512 dont une maskable', async ({
  page,
  request,
}) => {
  await page.goto('/')
  const href = await page.locator('link[rel="manifest"]').getAttribute('href')
  expect(href).not.toBeNull()

  const manifest = await (await request.get(href!)).json()

  expect(manifest).toMatchObject({ name: 'Undercover', lang: 'fr', display: 'standalone' })
  expect(manifest.icons.map((icone: { sizes: string }) => icone.sizes)).toEqual(
    expect.arrayContaining(['192x192', '512x512']),
  )
  expect(manifest.icons.some((icone: { purpose?: string }) => icone.purpose === 'maskable')).toBe(
    true,
  )
  for (const icone of manifest.icons as { src: string }[]) {
    expect((await request.get(icone.src)).status()).toBe(200)
  }
})

// req: NF-002.Req-1
// req: NF-002.Req-2
test('après une première visite, l’app s’ouvre et une partie se lance sans réseau', async ({
  page,
  context,
}) => {
  await page.goto('/')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  // Le service worker contrôle la page une fois rechargée.
  await page.reload()
  expect(await page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true)

  await context.setOffline(true)
  await page.reload()

  await page.getByRole('button', { name: 'Nouvelle partie' }).click()
  for (const nom of ['Alice', 'Bruno', 'Chloé']) {
    await page.getByRole('textbox', { name: 'Nom du joueur' }).fill(nom)
    await page.getByRole('button', { name: 'Ajouter' }).click()
  }
  await page.getByRole('button', { name: 'Lancer' }).click()
  await expect(page.getByRole('heading', { name: 'Distribution des mots' })).toBeVisible()
})

// req: F-026.Req-3
test('après une première visite, les polices « enquête » se chargent hors ligne depuis le cache', async ({
  page,
  context,
}) => {
  await page.goto('/')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await page.reload()
  expect(await page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true)

  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('button', { name: 'Nouvelle partie' })).toBeVisible()

  // Chargées à la demande : demandées explicitement, sans réseau.
  const chargees = await page.evaluate(async () => {
    const faces = await Promise.all([
      document.fonts.load("1em 'Black Ops One'", 'Undercover'),
      document.fonts.load("bold 1em 'Stardos Stencil'", 'GAGNANT'),
    ])
    return faces.flat().map((f) => `${f.family.replace(/["']/g, '')} ${f.status}`)
  })
  expect(chargees).toEqual(['Black Ops One loaded', 'Stardos Stencil loaded'])
})
