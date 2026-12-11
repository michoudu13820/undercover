import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { demarrerApp as demarrer, dependancesDeTest, HORODATAGE } from '../../test/demarrerApp'

const CLE = 'undercover:joueursMemorises'

function stockageDeTest() {
  const { journal, depotJoueursMemorises } = dependancesDeTest()
  return { journal, depot: depotJoueursMemorises }
}

/** Mémorise une liste comme si une partie avait été lancée avec elle. */
function partieLanceeAvec(noms: string[]) {
  stockageDeTest().depot.memoriser(noms)
}

async function ouvrirPreparation() {
  await userEvent.click(screen.getByRole('button', { name: 'Nouvelle partie' }))
}

const champNom = () => screen.getByRole('textbox', { name: 'Nom du joueur' })
const liste = () => screen.getByRole('list', { name: 'Ordre de parole' })
const nomsAffiches = () =>
  within(liste())
    .queryAllByRole('listitem')
    .map((item) => item.querySelector('.joueur__nom')?.textContent)
const boutonLancer = () => screen.getByRole('button', { name: 'Lancer' })
const boutonAjouter = () => screen.getByRole('button', { name: 'Ajouter' })
const valeurDuRole = (role: string) =>
  within(screen.getByRole('group', { name: role })).getByTestId('valeur').textContent

async function ajouter(nom: string) {
  await userEvent.clear(champNom())
  if (nom) await userEvent.type(champNom(), nom)
  await userEvent.click(boutonAjouter())
}

const noms = (n: number) => Array.from({ length: n }, (_, i) => `Joueur ${i + 1}`)

describe('écran de préparation', () => {
  // req: F-001.Req-1
  it('s’ouvre depuis « Nouvelle partie », prérempli par la liste mémorisée dans son ordre', async () => {
    partieLanceeAvec(['Alice', 'Bruno', 'Chloé'])
    demarrer()

    await ouvrirPreparation()

    expect(screen.getByRole('heading', { name: 'Joueurs' })).toBeInTheDocument()
    expect(nomsAffiches()).toEqual(['Alice', 'Bruno', 'Chloé'])
  })

  // req: F-001.Req-1
  it('invite à ajouter des joueurs quand aucune liste n’est mémorisée ; « Lancer » désactivé', async () => {
    demarrer()

    await ouvrirPreparation()

    expect(nomsAffiches()).toEqual([])
    expect(
      screen.getByText('Ajoute au moins 3 joueurs pour lancer une partie.'),
    ).toBeInTheDocument()
    expect(boutonLancer()).toBeDisabled()
  })

  // req: F-001.Req-1
  // req: F-001.Req-11
  it('part d’une liste vide, sans erreur bloquante, si la liste mémorisée est illisible', async () => {
    localStorage.setItem(CLE, '{corrompu')
    const { journal } = demarrer()

    await ouvrirPreparation()

    expect(nomsAffiches()).toEqual([])
    expect(localStorage.getItem(`undercover:corrompu:joueursMemorises:${HORODATAGE}`)).toBe(
      '{corrompu',
    )
    expect(journal.erreur).toHaveBeenCalledWith(
      expect.objectContaining({ operation: 'stockage.lire', objet: 'joueursMemorises' }),
    )
  })

  // req: F-001.Req-1
  it('ajoute un joueur normalisé en fin de liste et vide le champ ; formulaire en noValidate', async () => {
    partieLanceeAvec(['Alice'])
    demarrer()
    await ouvrirPreparation()

    await userEvent.type(champNom(), '  Bruno   Martin {Enter}')

    expect(nomsAffiches()).toEqual(['Alice', 'Bruno Martin'])
    expect(champNom()).toHaveValue('')
    expect(champNom().closest('form')).toHaveAttribute('novalidate')
  })

  // req: F-001.Req-1
  it.each([
    ['Élodie', '  elodie ', 'Ce nom est déjà pris'],
    ['Alice', 'alice', 'Ce nom est déjà pris'],
    ['Alice', 'a'.repeat(21), '20 caractères maximum'],
    ['Alice', '   ', 'Le nom ne peut pas être vide'],
    ['Alice', '', 'Le nom ne peut pas être vide'],
  ])('avec « %s » dans la liste, refuse « %s » : « %s »', async (existant, saisie, message) => {
    partieLanceeAvec([existant])
    demarrer()
    await ouvrirPreparation()

    await ajouter(saisie)

    expect(nomsAffiches()).toEqual([existant])
    expect(screen.getByText(message)).toBeInTheDocument()
    expect(champNom()).toHaveAttribute('aria-invalid', 'true')
    expect(champNom()).toHaveAccessibleDescription(message)
  })

  // req: F-001.Req-1
  it('efface le message d’erreur dès que la saisie change', async () => {
    partieLanceeAvec(['Alice'])
    demarrer()
    await ouvrirPreparation()
    await ajouter('alice')

    await userEvent.type(champNom(), 'x')

    expect(screen.queryByText('Ce nom est déjà pris')).not.toBeInTheDocument()
    expect(champNom()).not.toHaveAttribute('aria-invalid', 'true')
  })

  // req: F-001.Req-1
  it('retire un joueur', async () => {
    partieLanceeAvec(['Alice', 'Bruno', 'Chloé'])
    demarrer()
    await ouvrirPreparation()

    await userEvent.click(screen.getByRole('button', { name: 'Retirer Bruno' }))

    expect(nomsAffiches()).toEqual(['Alice', 'Chloé'])
  })

  // req: F-001.Req-1
  it('réordonne au clavier avec « Monter » / « Descendre », libellés au nom du joueur, bornes désactivées', async () => {
    partieLanceeAvec(['Alice', 'Bruno', 'Chloé'])
    demarrer()
    await ouvrirPreparation()

    expect(screen.getByRole('button', { name: 'Monter Alice' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Descendre Chloé' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Monter Bruno' })).toBeEnabled()

    screen.getByRole('button', { name: 'Monter Chloé' }).focus()
    await userEvent.keyboard('{Enter}')
    expect(nomsAffiches()).toEqual(['Alice', 'Chloé', 'Bruno'])

    screen.getByRole('button', { name: 'Descendre Alice' }).focus()
    await userEvent.keyboard(' ')
    expect(nomsAffiches()).toEqual(['Chloé', 'Alice', 'Bruno'])
    expect(screen.getByRole('button', { name: 'Monter Chloé' })).toBeDisabled()
  })

  // bug:A11Y-FOCUS-MONTER
  it('garde le focus sur le joueur déplacé : son autre flèche quand il atteint une borne', async () => {
    partieLanceeAvec(['Alice', 'Bruno', 'Chloé'])
    demarrer()
    await ouvrirPreparation()

    screen.getByRole('button', { name: 'Monter Chloé' }).focus()
    await userEvent.keyboard('{Enter}')
    expect(screen.getByRole('button', { name: 'Monter Chloé' })).toHaveFocus()

    await userEvent.keyboard('{Enter}')
    expect(nomsAffiches()).toEqual(['Chloé', 'Alice', 'Bruno'])
    expect(screen.getByRole('button', { name: 'Descendre Chloé' })).toHaveFocus()

    await userEvent.keyboard('{Enter}')
    expect(screen.getByRole('button', { name: 'Descendre Chloé' })).toHaveFocus()

    await userEvent.keyboard('{Enter}')
    expect(nomsAffiches()).toEqual(['Alice', 'Bruno', 'Chloé'])
    expect(screen.getByRole('button', { name: 'Monter Chloé' })).toHaveFocus()
  })

  // req: F-001.Req-1
  it('désactive « Lancer » avec la raison « 3 joueurs minimum » pour « Alice, Bruno »', async () => {
    partieLanceeAvec(['Alice', 'Bruno'])
    demarrer()
    await ouvrirPreparation()

    expect(boutonLancer()).toBeDisabled()
    expect(boutonLancer()).toHaveAccessibleDescription('3 joueurs minimum')
  })

  // req: F-001.Req-1
  it('désactive l’ajout à 20 joueurs avec la raison « 20 joueurs maximum »', async () => {
    partieLanceeAvec(noms(19))
    demarrer()
    await ouvrirPreparation()
    expect(boutonAjouter()).toBeEnabled()

    await ajouter('Zoé')

    expect(nomsAffiches()).toHaveLength(20)
    expect(boutonAjouter()).toBeDisabled()
    expect(boutonAjouter()).toHaveAccessibleDescription('20 joueurs maximum')
  })

  // req: F-001.Req-1
  it('affiche littéralement un nom contenant du HTML, sans créer d’élément', async () => {
    demarrer()
    await ouvrirPreparation()

    await ajouter('<b>Zoé</b>')

    expect(nomsAffiches()).toEqual(['<b>Zoé</b>'])
    expect(liste().querySelector('b')).toBeNull()
    expect(screen.getByRole('button', { name: 'Retirer <b>Zoé</b>' })).toBeInTheDocument()
  })

  // req: F-001.Req-1
  // req: F-001.Req-2
  it('à 5 joueurs propose 3 Civils, 1 Undercover, 1 Mr. White ; « Lancer » mémorise la liste', async () => {
    partieLanceeAvec(['Vieux 1', 'Vieux 2', 'Vieux 3'])
    demarrer()
    await ouvrirPreparation()
    for (const nom of ['Vieux 1', 'Vieux 2', 'Vieux 3']) {
      await userEvent.click(screen.getByRole('button', { name: `Retirer ${nom}` }))
    }
    for (const nom of ['Alice', 'Bruno', 'Chloé', 'David', 'Emma']) await ajouter(nom)

    expect(valeurDuRole('Civils')).toBe('3')
    expect(valeurDuRole('Undercover')).toBe('1')
    expect(valeurDuRole('Mr. White')).toBe('1')
    // Rien n'est écrit avant « Lancer » : la liste précédente reste mémorisée.
    expect(stockageDeTest().depot.lire()).toEqual(['Vieux 1', 'Vieux 2', 'Vieux 3'])

    await userEvent.click(boutonLancer())

    expect(
      await screen.findByRole('heading', { name: 'Distribution des mots' }),
    ).toBeInTheDocument()
    expect(stockageDeTest().depot.lire()).toEqual(['Alice', 'Bruno', 'Chloé', 'David', 'Emma'])
  })

  // req: F-001.Req-1
  // req: F-001.Req-4
  it('quitte la préparation pour la distribution des mots après « Lancer »', async () => {
    partieLanceeAvec(['Alice', 'Bruno', 'Chloé'])
    demarrer()
    await ouvrirPreparation()

    await userEvent.click(boutonLancer())

    expect(
      await screen.findByRole('heading', { name: 'Distribution des mots' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Joueurs' })).not.toBeInTheDocument()
  })

  // req: F-001.Req-1
  it('ne conserve pas une préparation non lancée après fermeture : repart de la liste mémorisée', async () => {
    partieLanceeAvec(['Alice', 'Bruno', 'Chloé'])
    const premier = demarrer()
    await ouvrirPreparation()
    await ajouter('David')
    await userEvent.click(screen.getByRole('button', { name: 'Retirer Alice' }))

    premier.unmount()
    demarrer()

    expect(screen.getByRole('button', { name: 'Nouvelle partie' })).toBeInTheDocument()
    await ouvrirPreparation()
    expect(nomsAffiches()).toEqual(['Alice', 'Bruno', 'Chloé'])
  })

  // req: F-008
  it('à 3 joueurs (2 Civils), « + » est désactivé : jamais moins de 2 Civils', async () => {
    partieLanceeAvec(['Alice', 'Bruno', 'Chloé'])
    demarrer()
    await ouvrirPreparation()

    expect(valeurDuRole('Civils')).toBe('2')
    expect(screen.getByRole('button', { name: 'Mr. White : un de plus' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Undercover : un de plus' })).toBeDisabled()
    expect(boutonLancer()).toBeEnabled()
  })

  // req: F-008
  it('conseille plus de Civils que d’infiltrés sans bloquer « Lancer »', async () => {
    partieLanceeAvec(noms(6))
    demarrer()
    await ouvrirPreparation()
    expect(screen.queryByText('Conseillé : plus de Civils que d’infiltrés')).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Undercover : un de plus' }))

    expect(valeurDuRole('Civils')).toBe('3')
    expect(screen.getByText('Conseillé : plus de Civils que d’infiltrés')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(boutonLancer()).toBeEnabled()
    await userEvent.click(boutonLancer())
    expect(
      await screen.findByRole('heading', { name: 'Distribution des mots' }),
    ).toBeInTheDocument()
  })

  // req: F-001.Req-2
  it('refuse 0 Undercover et 0 Mr. White à 6 joueurs : « Au moins 1 infiltré » ; pas de valeur sous 0', async () => {
    partieLanceeAvec(noms(6))
    demarrer()
    await ouvrirPreparation()

    await userEvent.click(screen.getByRole('button', { name: 'Undercover : un de moins' }))
    await userEvent.click(screen.getByRole('button', { name: 'Mr. White : un de moins' }))

    expect(valeurDuRole('Undercover')).toBe('0')
    expect(screen.getByRole('button', { name: 'Undercover : un de moins' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Mr. White : un de moins' })).toBeDisabled()
    expect(boutonLancer()).toHaveAccessibleDescription('Au moins 1 infiltré')
  })

  // req: F-001.Req-2
  it('remet la proposition par défaut quand le nombre de joueurs change', async () => {
    partieLanceeAvec(noms(6))
    demarrer()
    await ouvrirPreparation()
    await userEvent.click(screen.getByRole('button', { name: 'Undercover : un de plus' }))
    expect(valeurDuRole('Undercover')).toBe('2')

    await userEvent.click(screen.getByRole('button', { name: 'Retirer Joueur 1' }))

    expect(valeurDuRole('Undercover')).toBe('1')
    expect(valeurDuRole('Mr. White')).toBe('1')
    expect(boutonLancer()).toBeEnabled()
  })

  // req: F-001.Req-2
  it('masque la répartition tant qu’il y a moins de 3 joueurs', async () => {
    partieLanceeAvec(['Alice', 'Bruno'])
    demarrer()
    await ouvrirPreparation()

    expect(screen.queryByRole('group', { name: 'Undercover' })).not.toBeInTheDocument()
  })
})

describe('Retour depuis la préparation', () => {
  const boutonRetour = () => screen.getByRole('button', { name: 'Retour' })
  const accueilAffiche = () => screen.queryByRole('button', { name: 'Nouvelle partie' })

  // req: F-001.Req-1
  it('revient à l’accueil sans confirmation quand rien n’a changé', async () => {
    partieLanceeAvec(['Alice', 'Bruno', 'Chloé'])
    demarrer()
    await ouvrirPreparation()

    await userEvent.click(boutonRetour())

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(accueilAffiche()).toBeInTheDocument()
  })

  // req: F-001.Req-1
  it('demande « Quitter sans lancer ? » après une modification ; OUI revient à l’accueil sans toucher la liste mémorisée', async () => {
    partieLanceeAvec(['Alice', 'Bruno', 'Chloé'])
    demarrer()
    await ouvrirPreparation()
    await ajouter('Zoé')

    await userEvent.click(boutonRetour())
    const dialogue = screen.getByRole('alertdialog', { name: 'Quitter sans lancer ?' })
    expect(within(dialogue).getByRole('button', { name: 'Non' })).toHaveFocus()
    await userEvent.click(within(dialogue).getByRole('button', { name: 'Oui' }))

    expect(accueilAffiche()).toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem(CLE) ?? '').donnee).toEqual(['Alice', 'Bruno', 'Chloé'])
  })

  // req: F-001.Req-1
  it.each([
    ['NON', async () => userEvent.click(screen.getByRole('button', { name: 'Non' }))],
    ['Échap', async () => userEvent.keyboard('{Escape}')],
  ])('reste sur la préparation inchangée avec %s', async (_, renoncer) => {
    demarrer()
    await ouvrirPreparation()
    await ajouter('Zoé')
    await userEvent.click(boutonRetour())

    await renoncer()

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(nomsAffiches()).toEqual(['Zoé'])
  })
})
