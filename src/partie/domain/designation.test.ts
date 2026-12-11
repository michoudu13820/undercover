import { describe, expect, it } from 'vitest'
import type { Aleatoire } from '../../partage/aleatoire'
import type { Role } from './joueur'
import { transition, type ActionPartie, type Partie } from './partie'
import type { RoleSpecial } from './roleSpecial'

const fixe = (valeur: number): Aleatoire => ({ suivant: () => valeur })
/** Aléatoire qui échoue s'il est consulté : prouve qu'aucun tirage n'a lieu. */
const interdit: Aleatoire = {
  suivant: () => {
    throw new Error('aléatoire consulté')
  },
}

/**
 * Partie au vote du tour 1 : joueur i = carte i. Par défaut Alice, Chloé, David Civils, Bob
 * Undercover, Eve Civile.
 */
function auVote(
  cartes: [Role, RoleSpecial?][] = [['civil'], ['undercover'], ['civil'], ['civil'], ['civil']],
  options: Partial<Partie> = {},
): Partie {
  const noms = ['Alice', 'Bob', 'Chloé', 'David', 'Eve']
  const rolesSpeciaux = cartes.flatMap(([, roleSpecial]) => (roleSpecial ? [roleSpecial] : []))
  return {
    id: 'p1',
    joueurs: cartes.map((_, i) => ({ id: `j${i + 1}`, nom: noms[i], elimine: false })),
    cartes: cartes.map(([role, roleSpecial], i) => ({
      role,
      joueurId: `j${i + 1}`,
      ...(roleSpecial ? { roleSpecial } : {}),
    })),
    paire: { motCivils: 'chat', motUndercover: 'tigre' },
    etat: { nom: 'vote' },
    tour: 1,
    eliminations: [],
    ...(rolesSpeciaux.length ? { rolesSpeciaux } : {}),
    ...options,
  }
}

function jouer(depart: Partie, aleatoire: Aleatoire, ...actions: ActionPartie[]): Partie {
  return actions.reduce((courante, action) => {
    const resultat = transition(courante, action, aleatoire)
    if (!resultat.ok) throw new Error(`refusée : ${action.type} (${resultat.raison})`)
    return resultat.partie
  }, depart)
}

const designer = (joueurId: string): ActionPartie => ({ type: 'designer', joueurId })
const reveler: ActionPartie = { type: 'reveler' }
const annuler: ActionPartie = { type: 'annulerDesignation' }
const egalite = (...joueurIds: string[]): ActionPartie => ({ type: 'tirerEgalite', joueurIds })
const continuer: ActionPartie = { type: 'continuer' }

describe('désigner puis révéler (F-015)', () => {
  // req: F-015.Req-1
  it('toucher un joueur en vie le désigne, sans aucun effet sur la partie', () => {
    const depart = auVote()

    const designe = jouer(depart, interdit, designer('j2'))

    expect(designe.etat).toEqual({ nom: 'designation', joueurId: 'j2', origine: 'vote' })
    expect(designe.joueurs).toEqual(depart.joueurs)
    expect(designe.eliminations).toEqual([])
  })

  // req: F-015.Req-1
  it('refuse de désigner un joueur éliminé ou inconnu', () => {
    const depart = auVote()
    const avecElimine: Partie = {
      ...depart,
      joueurs: depart.joueurs.map((j) => (j.id === 'j1' ? { ...j, elimine: true } : j)),
    }

    expect(transition(avecElimine, designer('j1'), interdit)).toEqual({
      ok: false,
      raison: 'joueurIndisponible',
    })
    expect(transition(depart, designer('j9'), interdit)).toEqual({
      ok: false,
      raison: 'joueurIndisponible',
    })
  })

  // req: F-015.Req-2
  it('révéler élimine le désigné au vote et annonce son rôle', () => {
    const revele = jouer(auVote(), interdit, designer('j2'), reveler)

    expect(revele.etat).toEqual({ nom: 'elimination', joueurId: 'j2' })
    expect(revele.joueurs[1].elimine).toBe(true)
    expect(revele.eliminations).toEqual([{ tour: 1, joueurId: 'j2' }])
  })

  // req: F-015.Req-2
  it('un 2e « Révéler » (double tap) est refusé une fois l’élimination affichée', () => {
    const revele = jouer(auVote(), interdit, designer('j2'), reveler)

    expect(transition(revele, reveler, interdit)).toEqual({
      ok: false,
      raison: 'etatIncompatible',
    })
  })

  // req: F-015.Req-3
  it('annuler ramène au vote, sans aucun effet ; un autre joueur peut ensuite être désigné', () => {
    const depart = auVote()

    const annule = jouer(depart, interdit, designer('j2'), annuler)

    expect(annule).toEqual(depart)
    expect(jouer(annule, interdit, designer('j3'), reveler).eliminations).toEqual([
      { tour: 1, joueurId: 'j3' },
    ])
  })

  // req: F-015.Req-1
  it('pendant la désignation, ni nouvelle désignation, ni égalité, ni élimination directe', () => {
    const designe = jouer(auVote(), interdit, designer('j2'))

    for (const action of [
      designer('j3'),
      egalite('j1', 'j3'),
      continuer,
      { type: 'eliminer', joueurId: 'j2' } as ActionPartie,
    ]) {
      expect(transition(designe, action, interdit)).toEqual({
        ok: false,
        raison: 'etatIncompatible',
      })
    }
  })

  // req: F-015.Req-1
  it('au vote, l’élimination passe toujours par la désignation', () => {
    expect(transition(auVote(), { type: 'eliminer', joueurId: 'j2' }, interdit)).toEqual({
      ok: false,
      raison: 'etatIncompatible',
    })
  })

  // req: F-015.Req-3
  // req: F-015.Req-4
  it('égalité tirée au sort : désignation « tirage » ; annuler ramène au vote complet', () => {
    const tire = jouer(auVote(), fixe(0.99), egalite('j1', 'j3'))

    expect(tire.etat).toEqual({ nom: 'designation', joueurId: 'j3', origine: 'tirage' })
    expect(jouer(tire, interdit, annuler).etat).toEqual({ nom: 'vote' })
  })

  // req: F-015.Req-3
  // req: F-015.Req-4
  it('choix du Justicier : désignation « justicier », parmi les ex aequo ; annuler garde le Justicier révélé', () => {
    const avecJusticier = auVote([
      ['civil'],
      ['undercover'],
      ['civil'],
      ['civil'],
      ['civil', 'justicier'],
    ])
    const choix = jouer(avecJusticier, interdit, egalite('j1', 'j2'))

    expect(transition(choix, designer('j3'), interdit)).toEqual({
      ok: false,
      raison: 'joueurIndisponible',
    })
    const designe = jouer(choix, interdit, designer('j1'))
    expect(designe.etat).toEqual({ nom: 'designation', joueurId: 'j1', origine: 'justicier' })
    const annule = jouer(designe, interdit, annuler)
    expect(annule.etat).toEqual({ nom: 'vote' })
    expect(annule.justicierRevele).toBe(true)
  })

  // req: F-015.Req-4
  it('le Justicier peut se désigner lui-même', () => {
    const avecJusticier = auVote([
      ['civil'],
      ['undercover'],
      ['civil'],
      ['civil'],
      ['civil', 'justicier'],
    ])

    expect(jouer(avecJusticier, interdit, egalite('j2', 'j5'), designer('j5')).etat).toEqual({
      nom: 'designation',
      joueurId: 'j5',
      origine: 'justicier',
    })
  })

  // req: F-015.Req-3
  // req: F-019.Req-5
  it('désignation au revote : annuler ramène au revote, mêmes ex aequo', () => {
    const revote = jouer(auVote(undefined, { revoteExAequo: true }), interdit, egalite('j1', 'j2'))

    const designe = jouer(revote, interdit, designer('j1'))

    expect(designe.etat).toEqual({
      nom: 'designation',
      joueurId: 'j1',
      origine: 'revote',
      revote: ['j1', 'j2'],
    })
    expect(jouer(designe, interdit, annuler).etat).toEqual({ nom: 'vote', revote: ['j1', 'j2'] })
    expect(transition(revote, designer('j3'), interdit)).toEqual({
      ok: false,
      raison: 'joueurIndisponible',
    })
  })

  // req: F-015.Req-3
  // req: F-019.Req-5
  it('tirage de « Encore égalité » au revote : annuler ramène au vote complet', () => {
    const revote = jouer(auVote(undefined, { revoteExAequo: true }), interdit, egalite('j1', 'j2'))

    const tire = jouer(revote, fixe(0), egalite('j1', 'j2'))

    expect(tire.etat).toEqual({ nom: 'designation', joueurId: 'j1', origine: 'tirage' })
    expect(jouer(tire, interdit, annuler).etat).toEqual({ nom: 'vote' })
  })

  // req: F-015.Req-2
  it('les effets n’arrivent qu’à la révélation : Vengeur, puis vengeance', () => {
    const avecVengeur = auVote([
      ['civil', 'vengeur'],
      ['undercover'],
      ['civil'],
      ['civil'],
      ['civil'],
    ])

    const designe = jouer(avecVengeur, interdit, designer('j1'))
    expect(designe.etat.nom).toBe('designation')

    expect(jouer(designe, interdit, reveler, continuer).etat).toEqual({
      nom: 'vengeance',
      vengeurId: 'j1',
    })
  })

  // req: F-015.Req-2
  it('Mr. White révélé passe à la devinette', () => {
    const avecMrWhite = auVote([['civil'], ['undercover'], ['mrWhite'], ['civil'], ['civil']])

    expect(jouer(avecMrWhite, interdit, designer('j3'), reveler, continuer).etat).toEqual({
      nom: 'devinette',
      joueurId: 'j3',
    })
  })

  // req: F-015.Req-2
  it('révéler le dernier infiltré : victoire des Civils', () => {
    expect(jouer(auVote(), interdit, designer('j2'), reveler, continuer).etat).toEqual({
      nom: 'terminee',
      vainqueur: 'civils',
    })
  })

  // req: F-015.Req-5
  it('le lié de Cupidon est emporté sans désignation, après la révélation', () => {
    const avecLies = auVote([
      ['civil', 'cupidon'],
      ['undercover'],
      ['civil'],
      ['civil'],
      ['civil', 'cupidon'],
    ])

    const apres = jouer(avecLies, interdit, designer('j1'), reveler, continuer)

    expect(apres.etat).toEqual({ nom: 'elimination', joueurId: 'j5' })
    expect(apres.eliminations).toEqual([
      { tour: 1, joueurId: 'j1' },
      { tour: 1, joueurId: 'j5', parDestin: true },
    ])
  })

  // req: F-015.Req-5
  it('la cible du Vengeur est éliminée directement, sans désignation', () => {
    const avecVengeur = auVote([
      ['civil', 'vengeur'],
      ['undercover'],
      ['civil'],
      ['civil'],
      ['civil'],
    ])
    const vengeance = jouer(avecVengeur, interdit, designer('j1'), reveler, continuer)

    expect(transition(vengeance, designer('j2'), interdit).ok).toBe(false)
    expect(
      jouer(vengeance, interdit, { type: 'eliminer', joueurId: 'j2' }).eliminations.at(-1),
    ).toEqual({ tour: 1, joueurId: 'j2', parVengeur: true })
  })
})
