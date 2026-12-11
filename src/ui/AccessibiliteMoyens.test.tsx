import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import en from '../i18n/en.json'
// Feuille lue telle quelle : `test.css.include` de vite.config.ts la laisse passer en `?raw`.
import feuille from '../styles/app.css?raw'
import { demarrerApp, dependancesDeTest } from '../test/demarrerApp'

// Constats 🟡 de l'audit d'accessibilité du 2026-12-11 (docs/audits/2026-12-11-accessibility.md).

const bouton = (nom: string) => screen.getByRole('button', { name: nom })

const boutonsDeLangue = () =>
  within(within(screen.getByRole('banner')).getByRole('group')).getAllByRole('button')

describe('sélecteur de langue : le nom accessible contient le texte visible (WCAG 2.5.3)', () => {
  // bug:A11Y-010
  it('en français puis en anglais, chaque bouton FR / EN a un nom qui commence par son texte visible', async () => {
    demarrerApp()

    const verifier = () => {
      const boutons = boutonsDeLangue()
      expect(boutons.map((b) => b.textContent)).toEqual(['FR', 'EN'])
      for (const b of boutons) {
        const nom = b.getAttribute('aria-label') ?? b.textContent ?? ''
        expect(nom.startsWith(b.textContent ?? '∅')).toBe(true)
      }
    }

    verifier()
    expect(bouton('FR - Français')).toHaveAttribute('aria-pressed', 'true')
    expect(bouton('EN - Anglais')).toHaveAttribute('aria-pressed', 'false')

    await userEvent.click(boutonsDeLangue()[1]!)
    verifier()
    expect(bouton(en['topbar.langue.enNom'])).toHaveAttribute('aria-pressed', 'true')
    expect(bouton('EN - English')).toHaveAttribute('aria-pressed', 'true')
    expect(bouton('FR - French')).toHaveAttribute('aria-pressed', 'false')
  })
})

describe('répartition : les compteurs annoncent la nouvelle valeur (WCAG 4.1.3)', () => {
  const annonce = () =>
    within(screen.getByRole('region', { name: 'Répartition' })).getByRole('status')

  async function ouvrirPreparationACinq() {
    dependancesDeTest().depotJoueursMemorises.memoriser(['Alice', 'Bruno', 'Chloé', 'David', 'Eve'])
    demarrerApp()
    await userEvent.click(bouton('Nouvelle partie'))
  }

  // bug:A11Y-011
  it('région polie présente et muette au premier affichage, puis la nouvelle répartition à chaque −/+', async () => {
    await ouvrirPreparationACinq()

    expect(annonce()).toHaveAttribute('aria-live', 'polite')
    expect(annonce()).toBeEmptyDOMElement()

    // Défaut à 5 joueurs : 3 Civils, 1 Undercover, 1 Mr. White.
    await userEvent.click(bouton('Undercover : un de plus'))
    expect(annonce()).toHaveTextContent('Civils : 2, Undercover : 2, Mr. White : 1')

    await userEvent.click(bouton('Mr. White : un de moins'))
    expect(annonce()).toHaveTextContent('Civils : 3, Undercover : 2, Mr. White : 0')

    await userEvent.click(bouton('Undercover : un de moins'))
    expect(annonce()).toHaveTextContent('Civils : 4, Undercover : 1, Mr. White : 0')
  })

  // bug:A11Y-011
  it('en anglais : annonce traduite', async () => {
    await ouvrirPreparationACinq()
    await userEvent.click(boutonsDeLangue()[1]!)

    await userEvent.click(bouton('Undercover: one more'))

    expect(
      within(screen.getByRole('region', { name: en['preparation.repartition.titre'] })).getByRole(
        'status',
      ),
    ).toHaveTextContent('Civilians: 2, Undercover: 2, Mr. White: 1')
  })
})

describe('mes paires : champs fautifs signalés (WCAG 3.3.1, 4.1.2)', () => {
  const champA = () => screen.getByRole('textbox', { name: 'Premier mot' })
  const champB = () => screen.getByRole('textbox', { name: 'Second mot' })
  const ajouter = () => userEvent.click(bouton('Ajouter la paire'))

  // bug:A11Y-012
  it('obligatoires dès l’affichage ; aria-invalid sur le ou les fautifs, focus sur le premier', async () => {
    demarrerApp()
    await userEvent.click(bouton('Mes paires'))

    expect(champA()).toBeRequired()
    expect(champB()).toBeRequired()
    expect(champA()).not.toBeInvalid()
    expect(champB()).not.toBeInvalid()

    await ajouter()
    expect(champA()).toBeInvalid()
    expect(champB()).toBeInvalid()
    expect(champA()).toHaveFocus()

    await userEvent.type(champA(), 'pizza')
    await ajouter()
    expect(screen.getByRole('alert')).toHaveTextContent('Les deux mots sont obligatoires')
    expect(champA()).not.toBeInvalid()
    expect(champB()).toBeInvalid()
    expect(champB()).toHaveFocus()

    await userEvent.type(champB(), 'x'.repeat(31))
    await ajouter()
    expect(champA()).not.toBeInvalid()
    expect(champB()).toBeInvalid()
    expect(champB()).toHaveFocus()

    await userEvent.clear(champB())
    await userEvent.type(champB(), 'Pizza')
    await ajouter()
    expect(screen.getByRole('alert')).toHaveTextContent('Les deux mots doivent être différents')
    expect(champA()).toBeInvalid()
    expect(champB()).toBeInvalid()
    expect(champA()).toHaveFocus()

    await userEvent.clear(champB())
    await userEvent.type(champB(), 'quiche')
    await ajouter()
    expect(champA()).not.toBeInvalid()
    expect(champB()).not.toBeInvalid()
  })
})

describe('couleurs forcées : l’état pressé ou sélectionné reste visible (WCAG 1.4.11)', () => {
  /** Contenu du bloc `@media (forced-colors: active)` de la feuille de style, ou chaîne vide. */
  function blocCouleursForcees(css: string) {
    const debut = css.indexOf('@media (forced-colors: active)')
    if (debut === -1) return ''
    let profondeur = 0
    for (let i = css.indexOf('{', debut); i < css.length; i++) {
      if (css[i] === '{') profondeur++
      if (css[i] === '}' && --profondeur === 0) return css.slice(debut, i + 1)
    }
    return ''
  }

  /** Déclarations de la règle dont la liste de sélecteurs contient `selecteur`. */
  function declarations(bloc: string, selecteur: string) {
    const regles = [...bloc.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    return (
      regles.find(([, selecteurs]) =>
        selecteurs!.split(',').some((s) => s.trim() === selecteur),
      )?.[2] ?? ''
    )
  }

  // bug:A11Y-013
  it.each([
    ".groupe-pill .bouton[aria-pressed='true']",
    ".bouton--icone[aria-pressed='true']",
    ".cible[aria-pressed='true']",
    ".onglet[aria-selected='true']",
    ".interrupteur[aria-checked='true'] .interrupteur__piste",
    '.role-special__case:checked',
  ])('%s porte son état en couleur système (Highlight)', (selecteur) => {
    expect(declarations(blocCouleursForcees(feuille), selecteur)).toMatch(/\bHighlight\b/)
  })

  // bug:A11Y-013
  it('le curseur de l’interrupteur garde une couleur système visible', () => {
    expect(declarations(blocCouleursForcees(feuille), '.interrupteur__piste::after')).toMatch(
      /\bCanvasText\b/,
    )
  })
})
