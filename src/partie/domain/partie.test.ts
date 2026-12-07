import { describe, expect, it } from 'vitest'
import type { Carte } from './attribution'
import type { Joueur } from './joueur'
import {
  aLaReprise,
  nouvellePartie,
  transition as transitionPure,
  type ActionPartie,
  type Partie,
} from './partie'
import { roleDe } from './regles'

/** Aléatoire fixe (0) : premier à parler = premier candidat hors Mr. White. */
const transition = (p: Partie, action: ActionPartie) =>
  transitionPure(p, action, { suivant: () => 0 })

const JOUEURS: Joueur[] = [
  { id: 'j1', nom: 'Alice', elimine: false },
  { id: 'j2', nom: 'Bruno', elimine: false },
  { id: 'j3', nom: 'Chloé', elimine: false },
]
const CARTES: Carte[] = [
  { role: 'undercover', joueurId: null },
  { role: 'civil', joueurId: null },
  { role: 'mrWhite', joueurId: null },
]
const MOTS = { motCivils: 'chat', motUndercover: 'tigre' }

const partie = () => nouvellePartie('p1', JOUEURS, CARTES, MOTS)

/** Applique une suite d'actions valides ; échoue sur la première refusée. */
function jouer(depart: Partie, ...actions: ActionPartie[]): Partie {
  return actions.reduce((courante, action) => {
    const resultat = transition(courante, action)
    if (!resultat.ok) throw new Error(`refusée : ${action.type} (${resultat.raison})`)
    return resultat.partie
  }, depart)
}

const choisir = (carte: number): ActionPartie => ({ type: 'choisirCarte', carte })
const recacher: ActionPartie = { type: 'recacher' }

describe('machine à états de la partie', () => {
  // req: F-001.Req-4
  it('commence la distribution au premier joueur de la liste, aucune carte choisie, au tour 1', () => {
    expect(partie()).toEqual({
      id: 'p1',
      joueurs: JOUEURS,
      cartes: CARTES,
      paire: MOTS,
      etat: { nom: 'distribution', joueur: 0, carte: null, retournee: false },
      tour: 1,
      eliminations: [],
    })
  })

  // req: F-001.Req-4
  it('le joueur dont c’est le tour choisit une carte libre : elle est retournée et devient la sienne', () => {
    const suivante = jouer(partie(), choisir(2))

    expect(suivante.etat).toEqual({ nom: 'distribution', joueur: 0, carte: 2, retournee: true })
    expect(suivante.cartes[2]).toEqual({ role: 'mrWhite', joueurId: 'j1' })
    expect(roleDe(suivante, 'j1')).toBe('mrWhite')
    expect(roleDe(suivante, 'j2')).toBeNull()
  })

  // req: F-001.Req-4
  it('recacher la carte passe au joueur suivant, qui ne peut prendre qu’une carte libre', () => {
    const suivante = jouer(partie(), choisir(2), recacher)

    expect(suivante.etat).toEqual({ nom: 'distribution', joueur: 1, carte: null, retournee: false })
    expect(transition(suivante, choisir(2))).toEqual({ ok: false, raison: 'carteIndisponible' })
    expect(roleDe(jouer(suivante, choisir(0)), 'j2')).toBe('undercover')
  })

  // req: F-010
  it('suit l’ordre de distribution tiré : premier joueur, puis les suivants, puis la discussion', () => {
    const tiree = nouvellePartie('p1', JOUEURS, CARTES, MOTS, [], [2, 0, 1])
    expect(tiree.ordreDistribution).toEqual([2, 0, 1])
    expect(tiree.etat).toEqual({ nom: 'distribution', joueur: 2, carte: null, retournee: false })

    const apresChloe = jouer(tiree, choisir(0), recacher)
    expect(apresChloe.cartes[0].joueurId).toBe('j3')
    expect(apresChloe.etat).toEqual({
      nom: 'distribution',
      joueur: 0,
      carte: null,
      retournee: false,
    })

    const apresAlice = jouer(apresChloe, choisir(1), recacher)
    expect(apresAlice.etat).toEqual({
      nom: 'distribution',
      joueur: 1,
      carte: null,
      retournee: false,
    })

    expect(jouer(apresAlice, choisir(2), recacher).etat.nom).toBe('discussion')
  })

  // req: F-010
  it('sans ordre tiré (partie d’avant F-010) : ordre de la liste', () => {
    const ancienne = jouer(partie(), choisir(0), recacher, choisir(1), recacher)
    expect(ancienne.etat).toEqual({ nom: 'distribution', joueur: 2, carte: null, retournee: false })
  })

  // req: F-001.Req-4
  it('refuse une carte inexistante', () => {
    expect(transition(partie(), choisir(3))).toEqual({ ok: false, raison: 'carteIndisponible' })
    expect(transition(partie(), choisir(-1))).toEqual({ ok: false, raison: 'carteIndisponible' })
  })

  // req: F-001.Req-4
  it('refuse une seconde carte tant qu’une carte est retournée (double tap) : aucun saut de joueur', () => {
    const retournee = jouer(partie(), choisir(1))

    expect(transition(retournee, choisir(1))).toEqual({ ok: false, raison: 'etatIncompatible' })
    expect(transition(retournee, choisir(0))).toEqual({ ok: false, raison: 'etatIncompatible' })
  })

  // req: F-001.Req-4
  it('refuse de recacher quand aucune carte n’est retournée', () => {
    expect(transition(partie(), recacher)).toEqual({ ok: false, raison: 'etatIncompatible' })
  })

  // req: F-001.Req-4
  it('passe au tour de parole quand le dernier joueur recache sa carte', () => {
    const fin = jouer(partie(), choisir(0), recacher, choisir(1), recacher, choisir(2), recacher)

    expect(fin.etat).toEqual({ nom: 'discussion', premier: 0 })
    expect(fin.cartes.map((carte) => carte.joueurId)).toEqual(['j1', 'j2', 'j3'])
    expect(transition(fin, choisir(0))).toEqual({ ok: false, raison: 'etatIncompatible' })
  })

  // req: F-001.Req-4
  it('le masquage automatique (arrière-plan) recache la carte ; seul son propriétaire peut la retourner à nouveau', () => {
    const masquee = jouer(partie(), choisir(1), { type: 'masquerAutomatiquement' })

    expect(masquee.etat).toEqual({ nom: 'distribution', joueur: 0, carte: 1, retournee: false })
    expect(transition(masquee, choisir(0))).toEqual({ ok: false, raison: 'carteIndisponible' })
    expect(transition(masquee, recacher)).toEqual({ ok: false, raison: 'etatIncompatible' })
    expect(jouer(masquee, choisir(1)).etat).toEqual({
      nom: 'distribution',
      joueur: 0,
      carte: 1,
      retournee: true,
    })
    expect(transition(partie(), { type: 'masquerAutomatiquement' }).ok).toBe(false)
  })

  // req: F-001.Req-11
  it('à la reprise, une carte retournée est restituée cachée, au même joueur', () => {
    const retournee = jouer(partie(), choisir(0), recacher, choisir(2))

    expect(aLaReprise(retournee).etat).toEqual({
      nom: 'distribution',
      joueur: 1,
      carte: 2,
      retournee: false,
    })
    const discussion: Partie = { ...partie(), etat: { nom: 'discussion', premier: 0 } }
    expect(aLaReprise(discussion)).toBe(discussion)
  })

  // req: F-001.Req-11
  it('ne modifie jamais la partie d’origine (transitions pures)', () => {
    const depart = partie()
    const copie = structuredClone(depart)

    jouer(depart, choisir(0), recacher)

    expect(depart).toEqual(copie)
  })
})
