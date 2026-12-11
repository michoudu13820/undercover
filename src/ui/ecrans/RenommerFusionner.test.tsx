import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ResultatDePartie } from '../../historique'
import { deNom } from '../../i18n/elision'
import { demarrerApp, dependancesDeTest, type OptionsDemarrage } from '../../test/demarrerApp'
import { unResultat, type JoueurDeTest } from '../../test/resultats'

// F-023 : renommer / fusionner un joueur depuis sa fiche (F-021), réécriture de l'historique
// (ADR 003). Horloge des tests : HORODATAGE (2026-12-02 10:15:30 UTC).
const AVANT_CE_SOIR = '2026-11-20T12:00:00.000Z'
const CE_SOIR = '2026-12-02T09:00:00.000Z'

afterEach(() => {
  vi.restoreAllMocks()
})

let compteur = 0
const partie = (joueurs: JoueurDeTest[], date = AVANT_CE_SOIR): ResultatDePartie =>
  unResultat({ id: `m${++compteur}`, date, campGagnant: 'civils', joueurs })

/** `n` parties d'un joueur, chacune avec un adversaire. */
const partiesDe = (nom: string, n: number) =>
  Array.from({ length: n }, () =>
    partie([
      [nom, 'civil', null],
      ['Bruno', 'undercover', 1],
    ]),
  )

const enregistrer = (...parties: ResultatDePartie[]) =>
  dependancesDeTest().dependancesPartie.historique.enregistrer(parties)
const lireHistorique = (): ResultatDePartie[] =>
  JSON.parse(localStorage.getItem('undercover:historique') ?? 'null')?.donnee
const nomsDeLHistorique = () => lireHistorique().map((r) => r.joueurs.map((j) => j.nom))

async function ouvrirFiche(nom: string, options: OptionsDemarrage = {}) {
  const app = demarrerApp(options)
  await userEvent.click(screen.getByRole('button', { name: 'Classement' }))
  await userEvent.click(screen.getByRole('button', { name: `Fiche ${deNom(nom)}` }))
  return app
}

const bouton = (nom: string) => screen.getByRole('button', { name: nom })
const confirmation = () => screen.getByRole('alertdialog')
const dansConfirmation = (nom: string) =>
  userEvent.click(within(confirmation()).getByRole('button', { name: nom }))

async function fusionnerAvec(source: string, cible: RegExp) {
  await userEvent.click(bouton('Fusionner avec…'))
  await userEvent.click(
    within(screen.getByRole('list', { name: `Fusionner ${source} avec…` })).getByRole('button', {
      name: cible,
    }),
  )
}

async function renommerEn(nom: string) {
  await userEvent.click(bouton('Renommer'))
  const champ = screen.getByRole('textbox', { name: 'Nouveau nom' })
  await userEvent.clear(champ)
  if (nom) await userEvent.type(champ, nom)
  await userEvent.click(
    within(screen.getByRole('form', { name: 'Renommer' })).getByRole('button', {
      name: 'Renommer',
    }),
  )
}

/** Stockage plein pour une seule clé, les autres écritures passent. */
function refuserEcriture(cle: string) {
  const plein = new DOMException('plein', 'QuotaExceededError')
  const ecrire = Storage.prototype.setItem
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (
    this: Storage,
    nom: string,
    valeur: string,
  ) {
    if (nom === `undercover:${cle}`) throw plein
    ecrire.call(this, nom, valeur)
  })
  return plein
}

describe('fusionner un joueur (F-023)', () => {
  // req: F-023.Req-3
  // req: F-023.Req-4
  // req: F-023.Req-5
  it('fusion confirmée : un seul joueur au classement, historique et liste mémorisée réécrits', async () => {
    enregistrer(...partiesDe('Max', 3), ...partiesDe('Maxime', 5))
    dependancesDeTest().depotJoueursMemorises.memoriser(['Max', 'Bruno', 'Maxime'])
    const app = await ouvrirFiche('Max')

    await fusionnerAvec('Max', /^Maxime/)

    expect(within(confirmation()).getByText('Fusionner Max avec Maxime ?')).toBeInTheDocument()
    expect(confirmation()).toHaveTextContent('Les parties de Max seront comptées pour Maxime.')
    expect(confirmation()).toHaveTextContent(
      '3 parties seront modifiées. Cette action ne peut pas être annulée.',
    )
    await dansConfirmation('Oui')

    expect(screen.getByRole('heading', { level: 1, name: 'Maxime' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('3 parties mises à jour.')
    await userEvent.click(bouton('Retour'))
    const lignes = within(
      screen.getByRole('list', { name: 'Classement des joueurs' }),
    ).getAllByRole('listitem')
    expect(lignes.map((ligne) => ligne.textContent)).toEqual([
      '1Maxime16 pts8 parties · 8 victoires',
      '2Bruno0 pts8 parties · 0 victoire',
    ])
    expect(nomsDeLHistorique().every(([nom]) => nom === 'Maxime')).toBe(true)
    expect(app.depotJoueursMemorises.lire()).toEqual(['Bruno', 'Maxime'])
  })

  // req: F-023.Req-3
  it('liste des autres joueurs (nom, parties) ; refus si les deux ont joué ensemble, rien n’est écrit', async () => {
    enregistrer(
      partie(
        [
          ['Max', 'civil', null],
          ['Maxime', 'undercover', 1],
        ],
        '2026-11-08T12:00:00.000Z',
      ),
    )
    const avant = localStorage.getItem('undercover:historique')
    await ouvrirFiche('Max')

    await userEvent.click(bouton('Fusionner avec…'))
    const liste = screen.getByRole('list', { name: 'Fusionner Max avec…' })
    expect(
      within(liste)
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(['Maxime · 1 partie'])
    await userEvent.click(within(liste).getByRole('button', { name: /^Maxime/ }))

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Max et Maxime ont joué ensemble le 08/11/2026 : ce sont deux joueurs différents.',
    )
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(localStorage.getItem('undercover:historique')).toBe(avant)
  })

  // req: F-023.Req-3
  it('historique changé entre l’aperçu et « Oui » (autre onglet) : le refus « même partie » vaut encore', async () => {
    enregistrer(...partiesDe('Max', 1), ...partiesDe('Maxime', 1))
    await ouvrirFiche('Max')
    await fusionnerAvec('Max', /^Maxime/)
    const ensemble = partie(
      [
        ['Max', 'civil', null],
        ['Maxime', 'undercover', 1],
      ],
      '2026-11-25T12:00:00.000Z',
    )
    enregistrer(...lireHistorique(), ensemble)
    const avant = localStorage.getItem('undercover:historique')

    await dansConfirmation('Oui')

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Max et Maxime ont joué ensemble le 25/11/2026 : ce sont deux joueurs différents.',
    )
    expect(localStorage.getItem('undercover:historique')).toBe(avant)
  })

  // req: F-023.Req-3
  it('« Annuler » ferme la liste de fusion sans rien écrire', async () => {
    enregistrer(...partiesDe('Max', 1), ...partiesDe('Maxime', 1))
    const avant = localStorage.getItem('undercover:historique')
    await ouvrirFiche('Max')

    await userEvent.click(bouton('Fusionner avec…'))
    await userEvent.click(bouton('Annuler'))

    expect(screen.queryByRole('list', { name: 'Fusionner Max avec…' })).not.toBeInTheDocument()
    expect(bouton('Fusionner avec…')).toBeEnabled()
    expect(localStorage.getItem('undercover:historique')).toBe(avant)
  })

  // req: F-023.Req-3
  it('un seul joueur au classement : « Fusionner avec… » désactivé, raison « Aucun autre joueur »', async () => {
    enregistrer(partie([['Max', 'civil', null]]))
    await ouvrirFiche('Max')

    expect(bouton('Fusionner avec…')).toBeDisabled()
    expect(bouton('Fusionner avec…')).toHaveAccessibleDescription('Aucun autre joueur')
  })

  // req: F-023.Req-4
  it('« Exporter d’abord » télécharge la sauvegarde et laisse la confirmation ouverte ; « Non » ne modifie rien', async () => {
    enregistrer(...partiesDe('Max', 1), ...partiesDe('Maxime', 1))
    const avant = localStorage.getItem('undercover:historique')
    const telecharger = vi.fn()
    await ouvrirFiche('Max', { telecharger })
    await fusionnerAvec('Max', /^Maxime/)

    await dansConfirmation('Exporter d’abord')

    expect(telecharger).toHaveBeenCalledTimes(1)
    expect(JSON.parse(telecharger.mock.calls[0][1]).historique).toHaveLength(2)
    expect(confirmation()).toBeInTheDocument()
    await dansConfirmation('Non')
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(localStorage.getItem('undercover:historique')).toBe(avant)

    // Échap = Non.
    await fusionnerAvec('Max', /^Maxime/)
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(localStorage.getItem('undercover:historique')).toBe(avant)
    expect(screen.getByRole('heading', { level: 1, name: 'Max' })).toBeInTheDocument()
  })

  // req: F-023.Req-4
  it('stockage plein : message actionnable, historique inchangé, erreur journalisée sans aucun nom', async () => {
    enregistrer(...partiesDe('Max', 1), ...partiesDe('Maxime', 1))
    const avant = localStorage.getItem('undercover:historique')
    const app = await ouvrirFiche('Max')
    const plein = refuserEcriture('historique')

    await fusionnerAvec('Max', /^Maxime/)
    await dansConfirmation('Oui')

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Impossible d’enregistrer la modification : espace de stockage plein.',
    )
    expect(localStorage.getItem('undercover:historique')).toBe(avant)
    expect(screen.getByRole('heading', { level: 1, name: 'Max' })).toBeInTheDocument()
    expect(app.journal.erreur).toHaveBeenCalledWith({
      operation: 'historique.renommerJoueur',
      objet: 'historique',
      cause: plein,
      correlation: 'app',
    })
    expect(JSON.stringify(app.journal.erreur.mock.calls)).not.toMatch(/max/i)
  })
})

describe('renommer un joueur (F-023)', () => {
  // req: F-023.Req-2
  // req: F-023.Req-4
  it('renommage confirmé : mêmes points, nouveau nom au classement et dans la liste mémorisée', async () => {
    enregistrer(...partiesDe('Lea', 4))
    dependancesDeTest().depotJoueursMemorises.memoriser(['Lea', 'Bruno'])
    const app = await ouvrirFiche('Lea')

    expect(screen.queryByRole('textbox', { name: 'Nouveau nom' })).not.toBeInTheDocument()
    await renommerEn('Léa B.')

    expect(within(confirmation()).getByText('Renommer Lea en Léa B. ?')).toBeInTheDocument()
    expect(confirmation()).toHaveTextContent(
      '4 parties seront modifiées. Cette action ne peut pas être annulée.',
    )
    await dansConfirmation('Oui')

    expect(screen.getByRole('heading', { level: 1, name: 'Léa B.' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('4 parties mises à jour.')
    await userEvent.click(bouton('Retour'))
    expect(screen.getByRole('button', { name: 'Fiche de Léa B.' })).toHaveTextContent(
      '1Léa B.8 pts4 parties · 4 victoires',
    )
    expect(app.depotJoueursMemorises.lire()).toEqual(['Léa B.', 'Bruno'])
  })

  // req: F-023.Req-2
  it('corriger la casse seulement : « max » devient « Max »', async () => {
    enregistrer(...partiesDe('max', 2))
    await ouvrirFiche('max')

    await renommerEn('Max')
    await dansConfirmation('Oui')

    expect(screen.getByRole('heading', { level: 1, name: 'Max' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('2 parties mises à jour.')
    expect(nomsDeLHistorique().map(([nom]) => nom)).toEqual(['Max', 'Max'])
  })

  // req: F-023.Req-2
  it('nom vers un joueur existant : propose la fusion', async () => {
    enregistrer(...partiesDe('Max', 1), ...partiesDe('Maxime', 1))
    await ouvrirFiche('Max')

    await renommerEn('maxime')

    expect(
      within(confirmation()).getByText('Maxime existe déjà : fusionner Max avec Maxime ?'),
    ).toBeInTheDocument()
    expect(confirmation()).toHaveTextContent('Les parties de Max seront comptées pour Maxime.')
  })

  // req: F-023.Req-2
  it('nom invalide (vide, 21 caractères) ou identique : rien n’est écrit', async () => {
    enregistrer(...partiesDe('Max', 1))
    const avant = localStorage.getItem('undercover:historique')
    await ouvrirFiche('Max')

    await userEvent.click(bouton('Renommer'))
    const formulaire = within(screen.getByRole('form', { name: 'Renommer' }))
    expect(screen.getByRole('textbox', { name: 'Nouveau nom' })).toHaveValue('Max')
    expect(formulaire.getByRole('button', { name: 'Renommer' })).toBeDisabled()

    await userEvent.clear(screen.getByRole('textbox', { name: 'Nouveau nom' }))
    await userEvent.type(screen.getByRole('textbox', { name: 'Nouveau nom' }), 'A'.repeat(21))
    await userEvent.click(formulaire.getByRole('button', { name: 'Renommer' }))
    expect(screen.getByRole('alert')).toHaveTextContent('20 caractères maximum')

    await userEvent.clear(screen.getByRole('textbox', { name: 'Nouveau nom' }))
    await userEvent.type(screen.getByRole('textbox', { name: 'Nouveau nom' }), '   ')
    await userEvent.click(formulaire.getByRole('button', { name: 'Renommer' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Le nom ne peut pas être vide')

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(localStorage.getItem('undercover:historique')).toBe(avant)
    await userEvent.click(formulaire.getByRole('button', { name: 'Annuler' }))
    expect(screen.queryByRole('form', { name: 'Renommer' })).not.toBeInTheDocument()
  })

  // req: F-023.Req-2
  it('nom contenant du HTML : accepté comme texte, affiché littéralement', async () => {
    enregistrer(...partiesDe('Max', 1))
    await ouvrirFiche('Max')

    await renommerEn('<b>Max</b>')
    await dansConfirmation('Oui')

    expect(screen.getByRole('heading', { level: 1, name: '<b>Max</b>' })).toBeInTheDocument()
    expect(document.querySelector('main b')).toBeNull()
  })

  // req: F-023.Req-4
  it('liste mémorisée refusée : modification gardée, message non bloquant, erreur journalisée', async () => {
    enregistrer(...partiesDe('Lea', 1))
    dependancesDeTest().depotJoueursMemorises.memoriser(['Lea'])
    const app = await ouvrirFiche('Lea')
    refuserEcriture('joueursMemorises')

    await renommerEn('Léa')
    await dansConfirmation('Oui')

    expect(screen.getByRole('heading', { level: 1, name: 'Léa' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(
      '1 partie mise à jour. La liste des joueurs de la préparation garde l’ancien nom.',
    )
    expect(app.journal.erreur).toHaveBeenCalledWith(
      expect.objectContaining({ operation: 'joueurs.renommerMemorises' }),
    )
  })
})

describe('fiche joueur : actions de réécriture (F-023)', () => {
  // req: F-023.Req-1
  it('depuis le raccourci du bilan : fiche sans « Renommer » ni « Fusionner avec… »', async () => {
    enregistrer(partie([['Alice', 'civil', null]], CE_SOIR))
    demarrerApp()
    await userEvent.click(bouton('Nouvelle partie'))
    await userEvent.click(bouton('Bilan de la soirée'))

    await userEvent.click(bouton('Fiche d’Alice'))

    expect(screen.getByRole('heading', { level: 1, name: 'Alice' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Renommer' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Fusionner avec…' })).not.toBeInTheDocument()
  })

  // req: F-023.Req-6
  it('en anglais : « Rename », « Merge with… », accords', async () => {
    enregistrer(...partiesDe('Max', 1), ...partiesDe('Maxime', 1))
    await ouvrirFiche('Max')

    await userEvent.click(bouton('EN - Anglais'))

    expect(bouton('Rename')).toBeInTheDocument()
    await userEvent.click(bouton('Merge with…'))
    await userEvent.click(
      within(screen.getByRole('list', { name: 'Merge Max with…' })).getByRole('button', {
        name: /^Maxime/,
      }),
    )
    expect(within(confirmation()).getByText('Merge Max with Maxime?')).toBeInTheDocument()
    expect(confirmation()).toHaveTextContent('1 game will be changed. This cannot be undone.')
    expect(within(confirmation()).getByRole('button', { name: 'Export first' })).toBeInTheDocument()
  })
})
