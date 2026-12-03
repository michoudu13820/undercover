import { describe, expect, it } from 'vitest'
import type { Joueur } from './joueur'
import { aLaReprise, nouvellePartie, transition, type ActionPartie, type Partie } from './partie'

const JOUEURS: Joueur[] = [
  { id: 'j1', nom: 'Alice', role: 'civil', elimine: false },
  { id: 'j2', nom: 'Bruno', role: 'mrWhite', elimine: false },
  { id: 'j3', nom: 'Chloé', role: 'undercover', elimine: false },
]
const MOTS = { motCivils: 'chat', motUndercover: 'tigre' }

const partie = () => nouvellePartie('p1', JOUEURS, MOTS)

/** Applique une suite d'actions valides ; échoue sur la première refusée. */
function jouer(depart: Partie, ...actions: ActionPartie[]): Partie {
  return actions.reduce((courante, action) => {
    const resultat = transition(courante, action)
    if (!resultat.ok) throw new Error(`refusée : ${action.type} (${resultat.raison})`)
    return resultat.partie
  }, depart)
}

describe('machine à états de la partie', () => {
  // req: F-001.Req-4
  it('commence la distribution au premier joueur de la liste, carte masquée, au tour 1', () => {
    expect(partie()).toEqual({
      id: 'p1',
      joueurs: JOUEURS,
      paire: MOTS,
      etat: { nom: 'distribution', joueur: 0, revele: false },
      tour: 1,
      eliminations: [],
    })
  })

  // req: F-001.Req-4
  it('révèle la carte du joueur dont c’est le tour', () => {
    expect(jouer(partie(), { type: 'reveler', joueur: 0 }).etat).toEqual({
      nom: 'distribution',
      joueur: 0,
      revele: true,
    })
  })

  // req: F-001.Req-4
  it('refuse de révéler la carte d’un autre joueur', () => {
    expect(transition(partie(), { type: 'reveler', joueur: 1 })).toEqual({
      ok: false,
      raison: 'pasSonTour',
    })
  })

  // req: F-001.Req-4
  it('refuse une seconde révélation (double tap sur OUI) sans sauter de joueur', () => {
    const revelee = jouer(partie(), { type: 'reveler', joueur: 0 })

    expect(transition(revelee, { type: 'reveler', joueur: 0 })).toEqual({
      ok: false,
      raison: 'etatIncompatible',
    })
  })

  // req: F-001.Req-4
  it('masquer passe au joueur suivant, carte masquée', () => {
    const suivante = jouer(partie(), { type: 'reveler', joueur: 0 }, { type: 'masquer' })

    expect(suivante.etat).toEqual({ nom: 'distribution', joueur: 1, revele: false })
  })

  // req: F-001.Req-4
  it('refuse de masquer une carte déjà masquée', () => {
    expect(transition(partie(), { type: 'masquer' })).toEqual({
      ok: false,
      raison: 'etatIncompatible',
    })
  })

  // req: F-001.Req-4
  it('passe au tour de parole quand le dernier joueur masque sa carte', () => {
    const fin = jouer(
      partie(),
      { type: 'reveler', joueur: 0 },
      { type: 'masquer' },
      { type: 'reveler', joueur: 1 },
      { type: 'masquer' },
      { type: 'reveler', joueur: 2 },
      { type: 'masquer' },
    )

    expect(fin.etat).toEqual({ nom: 'discussion' })
    expect(transition(fin, { type: 'reveler', joueur: 0 })).toEqual({
      ok: false,
      raison: 'etatIncompatible',
    })
  })

  // req: F-001.Req-4
  it('le masquage automatique (arrière-plan) masque la carte sans changer de joueur', () => {
    const revelee = jouer(partie(), { type: 'reveler', joueur: 0 })

    expect(jouer(revelee, { type: 'masquerAutomatiquement' }).etat).toEqual({
      nom: 'distribution',
      joueur: 0,
      revele: false,
    })
    expect(transition(partie(), { type: 'masquerAutomatiquement' }).ok).toBe(false)
  })

  // req: F-001.Req-11
  it('à la reprise, une carte révélée est restituée masquée, au même joueur', () => {
    const revelee = jouer(
      partie(),
      { type: 'reveler', joueur: 0 },
      { type: 'masquer' },
      {
        type: 'reveler',
        joueur: 1,
      },
    )

    expect(aLaReprise(revelee).etat).toEqual({ nom: 'distribution', joueur: 1, revele: false })
    const discussion = { ...partie(), etat: { nom: 'discussion' as const } }
    expect(aLaReprise(discussion)).toBe(discussion)
  })

  // req: F-001.Req-11
  it('ne modifie jamais la partie d’origine (transitions pures)', () => {
    const depart = partie()
    const copie = structuredClone(depart)

    jouer(depart, { type: 'reveler', joueur: 0 }, { type: 'masquer' })

    expect(depart).toEqual(copie)
  })
})
