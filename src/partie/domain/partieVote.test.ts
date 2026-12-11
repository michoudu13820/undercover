import { describe, expect, it } from 'vitest'
import type { Aleatoire } from '../../partage/aleatoire'
import type { Role } from './joueur'
import { peutAbandonner, transition, type ActionPartie, type Partie } from './partie'

const fixe = (valeur: number): Aleatoire => ({ suivant: () => valeur })

/** Partie au tour de parole : joueur i = carte i, rôles donnés, premier = 0. */
function enDiscussion(roles: Role[], tour = 1): Partie {
  const noms = ['Alice', 'Bruno', 'Chloé', 'David', 'Emma']
  return {
    id: 'p1',
    joueurs: roles.map((_, i) => ({ id: `j${i + 1}`, nom: noms[i], elimine: false })),
    cartes: roles.map((role, i) => ({ role, joueurId: `j${i + 1}` })),
    paire: { motCivils: 'chat', motUndercover: 'tigre' },
    etat: { nom: 'discussion', premier: 0 },
    tour,
    eliminations: [],
  }
}

function jouer(
  depart: Partie,
  aleatoire: Aleatoire,
  ...actions: (ActionPartie | ActionPartie[])[]
): Partie {
  return actions.flat().reduce((courante, action) => {
    const resultat = transition(courante, action, aleatoire)
    if (!resultat.ok) throw new Error(`refusée : ${action.type} (${resultat.raison})`)
    return resultat.partie
  }, depart)
}

const CINQ: Role[] = ['civil', 'civil', 'civil', 'undercover', 'mrWhite']
const voter: ActionPartie = { type: 'passerAuVote' }
/** Élimination au vote : désigner puis révéler (F-015). */
const eliminer = (joueurId: string): ActionPartie[] => [designer(joueurId), { type: 'reveler' }]
const designer = (joueurId: string): ActionPartie => ({ type: 'designer', joueurId })
/** Cible du Vengeur (F-007 Req-7) : élimination directe, confirmée. */
const venger = (joueurId: string): ActionPartie => ({ type: 'eliminer', joueurId })
const continuer: ActionPartie = { type: 'continuer' }

describe('premier à parler après une élimination : voisin de gauche (F-009)', () => {
  // Alice, Bruno, Chloé (Civils), David (Undercover), Emma (Mr. White).
  const premierApres = (depart: Partie, ...actions: (ActionPartie | ActionPartie[])[]) => {
    const apres = jouer(depart, fixe(0.99), ...actions)
    return apres.etat.nom === 'discussion' ? apres.joueurs[apres.etat.premier].nom : apres.etat.nom
  }

  // req: F-009
  it('le joueur en vie qui suit l’éliminé dans la liste parle en premier, quel que soit le tirage', () => {
    expect(premierApres(enDiscussion(CINQ), voter, eliminer('j3'), continuer)).toBe('David')
    expect(premierApres(enDiscussion(CINQ), voter, eliminer('j2'), continuer)).toBe('Chloé')
  })

  // req: F-009
  it('voisin Mr. White : il commence quand même', () => {
    expect(premierApres(enDiscussion(CINQ), voter, eliminer('j4'), continuer)).toBe('Emma')
  })

  // req: F-009
  it('bouclage : après le dernier de la liste, le premier', () => {
    const sixieme: Partie = {
      ...enDiscussion([...CINQ, 'civil']),
      joueurs: enDiscussion([...CINQ, 'civil']).joueurs.map((j, i) =>
        i === 5 ? { ...j, nom: 'Farid' } : j,
      ),
    }
    expect(premierApres(sixieme, voter, eliminer('j6'), continuer)).toBe('Alice')
  })

  // req: F-009
  it('voisin déjà éliminé (ou Fantôme) : sauté', () => {
    const davidElimine: Partie = {
      ...enDiscussion(CINQ),
      joueurs: enDiscussion(CINQ).joueurs.map((j) => (j.id === 'j4' ? { ...j, elimine: true } : j)),
    }
    expect(premierApres(davidElimine, voter, eliminer('j3'), continuer)).toBe('Emma')
  })

  // req: F-009
  it('Mr. White qui rate sa devinette : son voisin commence', () => {
    const pourEmma = enDiscussion(['civil', 'civil', 'civil', 'mrWhite', 'undercover'])
    const devinette = jouer(pourEmma, fixe(0), voter, eliminer('j4'), continuer)
    expect(premierApres(devinette, { type: 'deviner', reponse: 'tigre' })).toBe('Emma')
  })

  // req: F-009
  it('après une vengeance : compté depuis le Vengeur éliminé au vote, sa cible sautée', () => {
    const avecVengeur: Partie = {
      ...enDiscussion(CINQ),
      cartes: enDiscussion(CINQ).cartes.map((c, i) =>
        i === 2 ? { ...c, roleSpecial: 'vengeur' } : c,
      ),
      rolesSpeciaux: ['vengeur'],
    }
    expect(
      premierApres(avecVengeur, voter, eliminer('j3'), continuer, venger('j4'), continuer),
    ).toBe('Emma')
    expect(
      premierApres(avecVengeur, voter, eliminer('j3'), continuer, { type: 'renoncerVengeance' }),
    ).toBe('David')
  })
})

describe('tour de parole, vote, élimination et victoire', () => {
  // req: F-001.Req-4
  // req: F-001.Req-5
  it('la fin de la distribution tire le premier à parler, jamais un Mr. White', () => {
    const distribution: Partie = {
      ...enDiscussion(['mrWhite', 'civil', 'undercover']),
      etat: { nom: 'distribution', joueur: 2, carte: 2, retournee: true },
    }

    expect(jouer(distribution, fixe(0), { type: 'recacher' }).etat).toEqual({
      nom: 'discussion',
      premier: 1,
    })
  })

  // req: F-001.Req-5
  it('« Passer au vote » mène au vote, sans tirage en cours', () => {
    expect(jouer(enDiscussion(CINQ), fixe(0), voter).etat).toEqual({ nom: 'vote' })
  })

  // req: F-001.Req-6
  it('éliminer un joueur en vie : il est éliminé au tour courant et son élimination s’affiche', () => {
    const apres = jouer(enDiscussion(CINQ), fixe(0), voter, eliminer('j4'))

    expect(apres.etat).toEqual({ nom: 'elimination', joueurId: 'j4' })
    expect(apres.joueurs[3].elimine).toBe(true)
    expect(apres.eliminations).toEqual([{ tour: 1, joueurId: 'j4' }])
  })

  // req: F-001.Req-6
  it('refuse de désigner un joueur éliminé ou inconnu', () => {
    const vote = jouer(enDiscussion(CINQ), fixe(0), voter)
    const avecElimine = {
      ...vote,
      joueurs: vote.joueurs.map((j, i) => ({ ...j, elimine: i === 0 })),
    }

    expect(transition(avecElimine, designer('j1'), fixe(0))).toEqual({
      ok: false,
      raison: 'joueurIndisponible',
    })
    expect(transition(vote, designer('j9'), fixe(0))).toEqual({
      ok: false,
      raison: 'joueurIndisponible',
    })
  })

  // req: F-001.Req-6
  // req: F-015.Req-4
  it('égalité : tire l’éliminé parmi les ex aequo et le désigne ; annuler revient au vote ; révéler l’élimine', () => {
    const vote = jouer(enDiscussion(CINQ), fixe(0), voter)
    const tire = jouer(vote, fixe(0.8), { type: 'tirerEgalite', joueurIds: ['j1', 'j3'] })

    expect(tire.etat).toEqual({ nom: 'designation', joueurId: 'j3', origine: 'tirage' })
    expect(transition(tire, designer('j1'), fixe(0))).toEqual({
      ok: false,
      raison: 'etatIncompatible',
    })
    expect(jouer(tire, fixe(0), { type: 'annulerDesignation' }).etat).toEqual({ nom: 'vote' })
    expect(jouer(tire, fixe(0), { type: 'reveler' }).etat).toEqual({
      nom: 'elimination',
      joueurId: 'j3',
    })
  })

  // req: F-001.Req-6
  it.each([
    ['un seul joueur', ['j1']],
    ['un joueur en double', ['j1', 'j1']],
    ['un joueur inconnu', ['j1', 'j9']],
  ])('refuse une égalité avec %s', (_cas, joueurIds) => {
    const vote = jouer(enDiscussion(CINQ), fixe(0), voter)

    expect(transition(vote, { type: 'tirerEgalite', joueurIds }, fixe(0))).toEqual({
      ok: false,
      raison: 'egaliteInvalide',
    })
  })

  // req: F-001.Req-6
  it('refuse un second tirage ou une annulation sans désignation', () => {
    const vote = jouer(enDiscussion(CINQ), fixe(0), voter)
    const tire = jouer(vote, fixe(0), { type: 'tirerEgalite', joueurIds: ['j1', 'j2'] })

    expect(transition(vote, { type: 'annulerDesignation' }, fixe(0)).ok).toBe(false)
    expect(transition(vote, { type: 'retourAuVote' }, fixe(0)).ok).toBe(false)
    expect(transition(tire, { type: 'tirerEgalite', joueurIds: ['j1', 'j2'] }, fixe(0)).ok).toBe(
      false,
    )
  })

  // req: F-001.Req-8
  it('la partie continue : nouveau tour de parole (tour + 1), premier tiré parmi les vivants', () => {
    const apres = jouer(enDiscussion(CINQ), fixe(0), voter, eliminer('j1'), continuer)

    expect(apres.tour).toBe(2)
    expect(apres.etat).toEqual({ nom: 'discussion', premier: 1 })
  })

  // req: F-001.Req-8
  it('victoire des Civils quand le dernier infiltré est éliminé', () => {
    const apres = jouer(
      enDiscussion(['civil', 'civil', 'undercover']),
      fixe(0),
      voter,
      eliminer('j3'),
      continuer,
    )

    expect(apres.etat).toEqual({ nom: 'terminee', vainqueur: 'civils' })
  })

  // req: F-001.Req-8
  it('victoire des Infiltrés : partie à 3 joueurs, un Civil éliminé au premier tour', () => {
    const apres = jouer(
      enDiscussion(['civil', 'civil', 'undercover']),
      fixe(0),
      voter,
      eliminer('j1'),
      continuer,
    )

    expect(apres.etat).toEqual({ nom: 'terminee', vainqueur: 'infiltres' })
  })

  // req: F-001.Req-6
  // req: F-001.Req-7
  it('un Mr. White éliminé passe à la devinette après l’annonce de son rôle', () => {
    const apres = jouer(enDiscussion(CINQ), fixe(0), voter, eliminer('j5'), continuer)

    expect(apres.etat).toEqual({ nom: 'devinette', joueurId: 'j5' })
  })

  // req: F-001.Req-7
  it('devinette juste : Mr. White gagne seul, la partie est terminée', () => {
    const devinette = jouer(enDiscussion(CINQ), fixe(0), voter, eliminer('j5'), continuer)

    const fin = jouer(devinette, fixe(0), { type: 'deviner', reponse: ' CHAT ' })

    expect(fin.etat).toEqual({ nom: 'terminee', vainqueur: 'mrWhite', gagnantId: 'j5' })
    expect(peutAbandonner(fin)).toBe(false)
  })

  // req: F-001.Req-7
  // req: F-001.Req-8
  it('devinette fausse alors qu’il reste un Undercover et 2 Civils ou plus : nouveau tour', () => {
    const devinette = jouer(enDiscussion(CINQ), fixe(0), voter, eliminer('j5'), continuer)

    const suite = jouer(devinette, fixe(0), { type: 'deviner', reponse: 'chats' })

    expect(suite.tour).toBe(2)
    expect(suite.etat).toEqual({ nom: 'discussion', premier: 0 })
  })

  // req: F-001.Req-8
  it('dernier infiltré Mr. White qui rate sa devinette : victoire des Civils', () => {
    const devinette = jouer(
      enDiscussion(['civil', 'civil', 'civil', 'mrWhite']),
      fixe(0),
      voter,
      eliminer('j4'),
      continuer,
    )

    expect(jouer(devinette, fixe(0), { type: 'deviner', reponse: 'tigre' }).etat).toEqual({
      nom: 'terminee',
      vainqueur: 'civils',
    })
  })

  // req: F-001.Req-7
  it('refuse une devinette vide ou trop longue, et toute devinette hors de son état', () => {
    const devinette = jouer(enDiscussion(CINQ), fixe(0), voter, eliminer('j5'), continuer)

    for (const reponse of ['  ', 'x'.repeat(31)]) {
      expect(transition(devinette, { type: 'deviner', reponse }, fixe(0))).toEqual({
        ok: false,
        raison: 'devinetteInvalide',
      })
    }
    expect(transition(devinette, continuer, fixe(0)).ok).toBe(false)
    expect(transition(enDiscussion(CINQ), { type: 'deviner', reponse: 'chat' }, fixe(0)).ok).toBe(
      false,
    )
  })

  // req: F-001.Req-12
  it('aucune action n’est acceptée une fois la partie terminée ; l’abandon n’y est plus possible', () => {
    const fin = jouer(
      enDiscussion(['civil', 'civil', 'undercover']),
      fixe(0),
      voter,
      eliminer('j3'),
      continuer,
    )

    for (const action of [voter, continuer, designer('j1')]) {
      expect(transition(fin, action, fixe(0))).toEqual({ ok: false, raison: 'etatIncompatible' })
    }
    expect(peutAbandonner(fin)).toBe(false)
    expect(peutAbandonner(enDiscussion(CINQ))).toBe(true)
  })

  // req: F-001.Req-6
  it('refuse les actions hors de leur état (voter pendant le vote, continuer sans élimination…)', () => {
    const discussion = enDiscussion(CINQ)
    const vote = jouer(discussion, fixe(0), voter)

    expect(transition(vote, voter, fixe(0)).ok).toBe(false)
    expect(transition(discussion, designer('j1'), fixe(0)).ok).toBe(false)
    expect(transition(vote, continuer, fixe(0)).ok).toBe(false)
    expect(transition(discussion, { type: 'recacher' }, fixe(0)).ok).toBe(false)
    const distribution: Partie = {
      ...discussion,
      etat: { nom: 'distribution', joueur: 0, carte: null, retournee: false },
    }
    expect(transition(distribution, voter, fixe(0))).toEqual({
      ok: false,
      raison: 'etatIncompatible',
    })
  })
})
