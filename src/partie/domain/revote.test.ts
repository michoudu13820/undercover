import { describe, expect, it } from 'vitest'
import type { Aleatoire } from '../../partage/aleatoire'
import type { Role } from './joueur'
import { nouvellePartie, transition, type ActionPartie, type Partie } from './partie'
import type { RoleSpecial } from './roleSpecial'

const fixe = (valeur: number): Aleatoire => ({ suivant: () => valeur })
/** Aléatoire qui échoue s'il est consulté : prouve qu'aucun tirage n'a lieu. */
const interdit: Aleatoire = {
  suivant: () => {
    throw new Error('aléatoire consulté')
  },
}

/**
 * Partie au vote, option « Revote entre les ex aequo » cochée (F-019) : joueur i = carte i.
 * Alice, Bruno, Chloé, David Civils ; Emma Undercover ; Farid Civil.
 */
function auVoteAvecRevote(
  cartes: [Role, RoleSpecial?][] = [
    ['civil'],
    ['civil'],
    ['civil'],
    ['civil'],
    ['undercover'],
    ['civil'],
  ],
): Partie {
  const noms = ['Alice', 'Bruno', 'Chloé', 'David', 'Emma', 'Farid']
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
    revoteExAequo: true,
  }
}

function jouer(depart: Partie, aleatoire: Aleatoire, ...actions: ActionPartie[]): Partie {
  return actions.reduce((courante, action) => {
    const resultat = transition(courante, action, aleatoire)
    if (!resultat.ok) throw new Error(`refusée : ${action.type} (${resultat.raison})`)
    return resultat.partie
  }, depart)
}

const egalite = (...joueurIds: string[]): ActionPartie => ({ type: 'tirerEgalite', joueurIds })
const designer = (joueurId: string): ActionPartie => ({ type: 'designer', joueurId })
const reveler: ActionPartie = { type: 'reveler' }
const retourAuVote: ActionPartie = { type: 'retourAuVote' }
const continuer: ActionPartie = { type: 'continuer' }

describe('revote entre les ex aequo (F-019)', () => {
  // req: F-019.Req-2
  it('option cochée, sans Justicier : l’égalité ouvre le revote entre les ex aequo, sans tirage', () => {
    const partie = jouer(auVoteAvecRevote(), interdit, egalite('j1', 'j2', 'j3'))

    expect(partie.etat).toEqual({ nom: 'vote', revote: ['j1', 'j2', 'j3'] })
    expect(partie.eliminations).toEqual([])
  })

  // req: F-019.Req-2
  it('les ex aequo du revote sont rangés dans l’ordre de la liste, pas dans l’ordre de sélection', () => {
    const partie = jouer(auVoteAvecRevote(), interdit, egalite('j3', 'j1', 'j2'))

    expect(partie.etat).toEqual({ nom: 'vote', revote: ['j1', 'j2', 'j3'] })
  })

  // req: F-019.Req-1
  it('option absente (partie d’avant F-019) : l’égalité reste un tirage au sort', () => {
    const { revoteExAequo: _ignore, ...sansOption } = auVoteAvecRevote()

    expect(jouer(sansOption, fixe(0.99), egalite('j1', 'j2')).etat).toEqual({
      nom: 'designation',
      joueurId: 'j2',
      origine: 'tirage',
    })
  })

  // req: F-019.Req-2
  it('au revote, seul un ex aequo peut être éliminé ; son élimination est une élimination au vote', () => {
    const revote = jouer(auVoteAvecRevote(), interdit, egalite('j2', 'j3'))

    expect(transition(revote, designer('j1'), interdit)).toEqual({
      ok: false,
      raison: 'joueurIndisponible',
    })
    const apres = jouer(revote, interdit, designer('j3'), reveler)
    expect(apres.etat).toEqual({ nom: 'elimination', joueurId: 'j3' })
    expect(apres.eliminations).toEqual([{ tour: 1, joueurId: 'j3' }])
  })

  // req: F-019.Req-2
  it('l’éliminé au revote compte comme éliminé au vote : son voisin de gauche parle en premier', () => {
    const apres = jouer(
      auVoteAvecRevote(),
      fixe(0),
      egalite('j2', 'j3'),
      designer('j3'),
      reveler,
      continuer,
    )

    expect(apres.tour).toBe(2)
    expect(apres.etat).toEqual({ nom: 'discussion', premier: 3 })
  })

  // req: F-019.Req-2
  it('« Retour au vote » ramène au vote complet, sans élimination', () => {
    const partie = jouer(auVoteAvecRevote(), interdit, egalite('j1', 'j2'), retourAuVote)

    expect(partie.etat).toEqual({ nom: 'vote' })
    expect(partie.eliminations).toEqual([])
  })

  // req: F-019.Req-2
  it('tous les joueurs en vie ex aequo : revote entre tous, accepté', () => {
    const ids = ['j1', 'j2', 'j3', 'j4', 'j5', 'j6']

    expect(jouer(auVoteAvecRevote(), interdit, egalite(...ids)).etat).toEqual({
      nom: 'vote',
      revote: ids,
    })
  })

  // req: F-019.Req-3
  it('encore égalité : l’éliminé est tiré au sort parmi les ex aequo choisis, jamais de second revote', () => {
    const revote = jouer(auVoteAvecRevote(), interdit, egalite('j1', 'j2', 'j3'))

    const tire = jouer(revote, fixe(0.99), egalite('j1', 'j3'))

    expect(tire.etat).toEqual({ nom: 'designation', joueurId: 'j3', origine: 'tirage' })
    expect(transition(tire, egalite('j1', 'j3'), interdit)).toEqual({
      ok: false,
      raison: 'etatIncompatible',
    })
    // « Annuler » après ce tirage : retour au vote complet (F-015 Req-3).
    expect(jouer(tire, interdit, { type: 'annulerDesignation' }).etat).toEqual({ nom: 'vote' })
  })

  // req: F-019.Req-3
  it.each([
    ['un seul ex aequo', ['j1']],
    ['un joueur hors des ex aequo du revote', ['j1', 'j4']],
  ])('encore égalité refusée avec %s', (_cas, joueurIds) => {
    const revote = jouer(auVoteAvecRevote(), interdit, egalite('j1', 'j2', 'j3'))

    expect(transition(revote, { type: 'tirerEgalite', joueurIds }, interdit)).toEqual({
      ok: false,
      raison: 'egaliteInvalide',
    })
  })

  // req: F-019.Req-4
  it('Justicier en vie : il tranche d’emblée, même avec l’option, sans revote', () => {
    const avecJusticier = auVoteAvecRevote([
      ['civil'],
      ['civil'],
      ['civil'],
      ['civil'],
      ['undercover', 'justicier'],
      ['civil'],
    ])

    const partie = jouer(avecJusticier, interdit, egalite('j1', 'j2'))

    expect(partie.etat).toEqual({ nom: 'vote', exAequo: ['j1', 'j2'] })
    expect(partie.justicierRevele).toBe(true)
  })

  // req: F-019.Req-4
  it('Justicier éliminé : l’option s’applique, revote', () => {
    const depart = auVoteAvecRevote([
      ['civil'],
      ['civil'],
      ['civil'],
      ['civil'],
      ['undercover'],
      ['civil', 'justicier'],
    ])
    const sansJusticier: Partie = {
      ...depart,
      joueurs: depart.joueurs.map((j) => (j.id === 'j6' ? { ...j, elimine: true } : j)),
    }

    expect(jouer(sansJusticier, interdit, egalite('j1', 'j2')).etat).toEqual({
      nom: 'vote',
      revote: ['j1', 'j2'],
    })
  })

  // req: F-019.Req-1
  it('l’option retenue au lancement est portée par la partie ; absente sans elle', () => {
    const joueurs = [{ id: 'j1', nom: 'Alice', elimine: false }]
    const cartes = [{ role: 'civil' as const, joueurId: null }]
    const mots = { motCivils: 'chat', motUndercover: 'tigre' }

    expect(
      nouvellePartie('p', joueurs, cartes, mots, [], undefined, false, true).revoteExAequo,
    ).toBe(true)
    expect(nouvellePartie('p', joueurs, cartes, mots)).not.toHaveProperty('revoteExAequo')
  })
})
