import { describe, expect, it } from 'vitest'
import type { Aleatoire } from '../../partage/aleatoire'
import type { Role } from './joueur'
import { peutAbandonner, transition, type ActionPartie, type Partie } from './partie'
import type { RoleSpecial } from './roleSpecial'

const fixe = (valeur: number): Aleatoire => ({ suivant: () => valeur })
/** Aléatoire qui échoue s'il est consulté : prouve qu'aucun tirage n'a lieu. */
const interdit: Aleatoire = {
  suivant: () => {
    throw new Error('aléatoire consulté')
  },
}

/** Partie au vote : joueur i = carte i, avec son camp et son éventuel rôle spécial. */
function auVote(cartes: [Role, RoleSpecial?][]): Partie {
  const noms = ['Alice', 'Bruno', 'Chloé', 'David', 'Emma']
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
    rolesSpeciaux: cartes.flatMap(([, roleSpecial]) => (roleSpecial ? [roleSpecial] : [])),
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

const egalite = (...joueurIds: string[]): ActionPartie => ({ type: 'tirerEgalite', joueurIds })
/** Élimination au vote : désigner puis révéler (F-015). */
const eliminer = (joueurId: string): ActionPartie[] => [designer(joueurId), { type: 'reveler' }]
const designer = (joueurId: string): ActionPartie => ({ type: 'designer', joueurId })
/** Cible du Vengeur (F-007 Req-7) : élimination directe, confirmée. */
const venger = (joueurId: string): ActionPartie => ({ type: 'eliminer', joueurId })
const continuer: ActionPartie = { type: 'continuer' }
const renoncer: ActionPartie = { type: 'renoncerVengeance' }

describe('Justicier', () => {
  const avecJusticier = () =>
    auVote([['civil', 'justicier'], ['civil'], ['civil'], ['undercover'], ['mrWhite']])

  // req: F-007.Req-6
  it('en vie, il tranche l’égalité à la place du tirage, et se révèle', () => {
    const partie = jouer(avecJusticier(), interdit, egalite('j2', 'j3'))
    expect(partie.etat).toEqual({ nom: 'vote', exAequo: ['j2', 'j3'] })
    expect(partie.justicierRevele).toBe(true)
  })

  // req: F-007.Req-6
  it('l’éliminé est choisi parmi les ex aequo, et le Justicier peut se désigner', () => {
    const choix = jouer(avecJusticier(), interdit, egalite('j1', 'j2'))
    expect(jouer(choix, interdit, eliminer('j1')).etat).toEqual({
      nom: 'elimination',
      joueurId: 'j1',
    })
    expect(transition(choix, designer('j3'), interdit)).toEqual({
      ok: false,
      raison: 'joueurIndisponible',
    })
  })

  // req: F-007.Req-6
  it('choix annulé : retour au vote, personne n’est éliminé, le Justicier reste révélé', () => {
    const partie = jouer(avecJusticier(), interdit, egalite('j2', 'j3'), designer('j2'), {
      type: 'annulerDesignation',
    })
    expect(partie.etat).toEqual({ nom: 'vote' })
    expect(partie.justicierRevele).toBe(true)
    expect(partie.eliminations).toEqual([])
  })

  // req: F-007.Req-6
  it('pas de nouvelle égalité tant que le choix du Justicier est en attente', () => {
    const choix = jouer(avecJusticier(), interdit, egalite('j2', 'j3'))
    expect(transition(choix, egalite('j2', 'j4'), interdit)).toEqual({
      ok: false,
      raison: 'etatIncompatible',
    })
  })

  // req: F-007.Req-6
  it('éliminé, l’égalité revient au tirage au sort', () => {
    const depart = avecJusticier()
    const sansJusticier: Partie = {
      ...depart,
      joueurs: depart.joueurs.map((j) => (j.id === 'j1' ? { ...j, elimine: true } : j)),
    }
    const partie = jouer(sansJusticier, fixe(0.99), egalite('j2', 'j3'))
    expect(partie.etat).toEqual({ nom: 'designation', joueurId: 'j3', origine: 'tirage' })
    expect(partie.justicierRevele).toBeUndefined()
  })
})

describe('Vengeur', () => {
  /** j1 Civil Vengeur, j2 et j3 Civils, j4 Undercover, j5 Mr. White. */
  const avecVengeur = () =>
    auVote([['civil', 'vengeur'], ['civil'], ['civil'], ['undercover'], ['mrWhite']])

  // req: F-007.Req-7
  it('éliminé, il passe à la vengeance après l’annonce', () => {
    const partie = jouer(avecVengeur(), interdit, eliminer('j1'), continuer)
    expect(partie.etat).toEqual({ nom: 'vengeance', vengeurId: 'j1' })
  })

  // req: F-007.Req-7
  it('élimine un joueur en vie au même tour, marqué « par le Vengeur », puis on teste la victoire', () => {
    const vengeance = jouer(avecVengeur(), interdit, eliminer('j1'), continuer)
    const cible = jouer(vengeance, interdit, venger('j4'))
    expect(cible.etat).toEqual({ nom: 'elimination', joueurId: 'j4' })
    expect(cible.eliminations).toEqual([
      { tour: 1, joueurId: 'j1' },
      { tour: 1, joueurId: 'j4', parVengeur: true },
    ])
    // La cible n'est pas le Vengeur : pas de seconde vengeance, test de victoire (tour suivant).
    const suite = jouer(cible, fixe(0), continuer)
    expect(suite.etat.nom).toBe('discussion')
    expect(suite.tour).toBe(2)
  })

  // req: F-007.Req-7
  it('ne peut viser ni un éliminé ni lui-même', () => {
    const vengeance = jouer(avecVengeur(), interdit, eliminer('j1'), continuer)
    expect(transition(vengeance, venger('j1'), interdit)).toEqual({
      ok: false,
      raison: 'joueurIndisponible',
    })
  })

  // req: F-007.Req-7
  it('Mr. White ciblé fait sa devinette', () => {
    const vengeance = jouer(avecVengeur(), interdit, eliminer('j1'), continuer)
    const partie = jouer(vengeance, interdit, venger('j5'), continuer)
    expect(partie.etat).toEqual({ nom: 'devinette', joueurId: 'j5' })
  })

  // req: F-007.Req-7
  it('renoncer passe au test de victoire, sans autre élimination', () => {
    const vengeance = jouer(avecVengeur(), interdit, eliminer('j1'), continuer)
    const partie = jouer(vengeance, fixe(0), renoncer)
    expect(partie.etat.nom).toBe('discussion')
    expect(partie.eliminations).toHaveLength(1)
  })

  // req: F-007.Req-8
  it('la vengeance a lieu avant le test de victoire : le dernier infiltré éliminé, les Civils gagnent', () => {
    // 2 Civils dont le Vengeur, 1 Undercover : sans vengeance, les Infiltrés gagneraient.
    const partie = jouer(
      auVote([['civil', 'vengeur'], ['civil'], ['undercover']]),
      interdit,
      eliminer('j1'),
      continuer,
      venger('j3'),
      continuer,
    )
    expect(partie.etat).toEqual({ nom: 'terminee', vainqueur: 'civils' })
  })

  // req: F-007.Req-10
  it('l’abandon reste possible pendant la vengeance', () => {
    const vengeance = jouer(avecVengeur(), interdit, eliminer('j1'), continuer)
    expect(peutAbandonner(vengeance)).toBe(true)
  })

  // req: F-007.Req-7
  it('hors vengeance, renoncer est refusé', () => {
    expect(transition(avecVengeur(), renoncer, interdit)).toEqual({
      ok: false,
      raison: 'etatIncompatible',
    })
  })
})
