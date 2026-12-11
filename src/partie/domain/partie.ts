import type { Aleatoire } from '../../partage/aleatoire'
import type { Carte, MotsDeLaPartie } from './attribution'
import type { Joueur } from './joueur'
import { estJuste, validerDevinette } from './devinette'
import { roleDe, tirerParmi, tirerPremier, vainqueur, voisinDeGauche, type Camp } from './regles'
import { aLeRoleSpecial, lieDe, type RoleSpecial } from './roleSpecial'

/**
 * États persistés d'une partie lancée (F-001, « Workflow ») ; `Preparation` vit dans l'interface,
 * non persistée. Le test de victoire n'est pas un état : il se calcule en sortant de l'élimination.
 * - distribution : `carte` = carte choisie par le joueur courant (null avant son choix) ;
 * - discussion : `premier` = index du premier à parler (tiré au début du tour) ;
 * - vote : `exAequo` = choix du Justicier en attente ; `revote` = revote entre les ex aequo en
 *   cours (F-019). Ces deux attentes s'excluent ;
 * - designation : l'éliminé du vote est désigné, rôle encore caché, en attente de « Révéler » ou
 *   « Annuler » (F-015) ;
 * - elimination : rôle de l'éliminé révélé à tous ;
 * - devinette : le Mr. White éliminé tente de deviner le mot des Civils (Req-7) ;
 * - terminee : camp gagnant, ou Mr. White seul (`gagnantId`) après une devinette juste.
 */
export type EtatPartie =
  | { nom: 'distribution'; joueur: number; carte: number | null; retournee: boolean }
  | { nom: 'discussion'; premier: number }
  /** `exAequo` : égalité que le Justicier en vie tranche (F-007 Req-6), choix en attente. */
  | { nom: 'vote'; exAequo?: readonly string[]; revote?: readonly string[] }
  /** `revote` : ex aequo du revote d'où vient la désignation (origine `revote` seulement). */
  | {
      nom: 'designation'
      joueurId: string
      origine: OrigineDesignation
      revote?: readonly string[]
    }
  | { nom: 'elimination'; joueurId: string }
  | { nom: 'devinette'; joueurId: string }
  /** Le Vengeur éliminé peut éliminer un joueur en vie (F-007 Req-7). */
  | { nom: 'vengeance'; vengeurId: string }
  | { nom: 'terminee'; vainqueur: Camp }
  | { nom: 'terminee'; vainqueur: 'mrWhite'; gagnantId: string }

/**
 * D'où vient la désignation (F-015) : carte touchée au vote ou au revote (F-019), tirage d'une
 * égalité, choix du Justicier. Elle décide du retour d'« Annuler ».
 */
export type OrigineDesignation = 'vote' | 'revote' | 'tirage' | 'justicier'

export interface Elimination {
  tour: number
  joueurId: string
  /** Éliminé par le Vengeur (F-007 Req-7) ; absent, comme parDestin : par le vote. */
  parVengeur?: true
  /** Emporté par l'élimination de son lié (Cupidon, F-011). */
  parDestin?: true
}

export interface Partie {
  /** Identifiant de corrélation du journal (ARCHITECTURE.md, « Journal »). */
  id: string
  /** Dans l'ordre de la liste, qui est l'ordre de parole. */
  joueurs: readonly Joueur[]
  /** Une par joueur ; le rôle d'un joueur est celui de la carte qu'il a choisie. */
  cartes: readonly Carte[]
  paire: MotsDeLaPartie
  etat: EtatPartie
  tour: number
  eliminations: readonly Elimination[]
  /** Rôles spéciaux retenus au lancement (F-007 Req-1) ; absent ou vide : option désactivée. */
  rolesSpeciaux?: readonly RoleSpecial[]
  /** Le Justicier a tranché une égalité : révélé à tous jusqu'à la fin (F-007 Req-4). */
  justicierRevele?: boolean
  /** Ordre de choix des cartes tiré au lancement (F-010) ; absent : ordre de la liste. */
  ordreDistribution?: readonly number[]
  /** Option de cumul des rôles spéciaux (F-012) ; absente : un rôle par carte. */
  cumulRolesSpeciaux?: true
  /** Option « Revote entre les ex aequo » (F-019) ; absente : tirage au sort à l'égalité. */
  revoteExAequo?: true
}

/** Partie à l'état `terminee` : celle dont on publie le résultat. */
export type PartieTerminee = Partie & { etat: Extract<EtatPartie, { nom: 'terminee' }> }
/** Partie encore jouée : tout état sauf `terminee`. */
export type PartieEnJeu = Partie & { etat: Exclude<EtatPartie, { nom: 'terminee' }> }

export type ActionPartie =
  /** Choisir une carte libre, ou retourner à nouveau la sienne après un masquage automatique. */
  | { type: 'choisirCarte'; carte: number }
  /** Recacher la carte retournée : elle est grisée, au joueur suivant. */
  | { type: 'recacher' }
  /** Page passée en arrière-plan (TM-02) : recacher sans changer de joueur. */
  | { type: 'masquerAutomatiquement' }
  | { type: 'passerAuVote' }
  /**
   * « Égalité » : l'éliminé est tiré au sort parmi au moins 2 joueurs en vie (au revote : parmi ses
   * ex aequo) ; Justicier en vie : il choisit ; option de revote : revote entre eux (F-019).
   */
  | { type: 'tirerEgalite'; joueurIds: readonly string[] }
  /** « Retour au vote » pendant un revote (F-019) : retour au vote complet. */
  | { type: 'retourAuVote' }
  /** Carte touchée au vote, au revote ou par le Justicier : l'éliminé est désigné (F-015). */
  | { type: 'designer'; joueurId: string }
  /** « Révéler son rôle » : le désigné est éliminé, avec tous les effets (F-015 Req-2). */
  | { type: 'reveler' }
  /** « Annuler » la désignation, sans aucun effet (F-015 Req-3). */
  | { type: 'annulerDesignation' }
  /** Cible du Vengeur confirmée par OUI (F-007 Req-7). */
  | { type: 'eliminer'; joueurId: string }
  /** Après l'annonce de l'élimination : devinette (Mr. White) ou test de victoire. */
  | { type: 'continuer' }
  /** Réponse du Mr. White éliminé (Req-7). */
  | { type: 'deviner'; reponse: string }
  /** « Ne pas se venger » confirmé (F-007 Req-7). */
  | { type: 'renoncerVengeance' }

export type RaisonRefus =
  | 'etatIncompatible'
  | 'carteIndisponible'
  | 'joueurIndisponible'
  | 'egaliteInvalide'
  | 'devinetteInvalide'

export type ResultatTransition = { ok: true; partie: Partie } | { ok: false; raison: RaisonRefus }

export function nouvellePartie(
  id: string,
  joueurs: readonly Joueur[],
  cartes: readonly Carte[],
  paire: MotsDeLaPartie,
  rolesSpeciaux: readonly RoleSpecial[] = [],
  ordreDistribution?: readonly number[],
  cumulRolesSpeciaux = false,
  revoteExAequo = false,
): Partie {
  return {
    id,
    joueurs,
    cartes,
    paire,
    etat: {
      nom: 'distribution',
      joueur: ordreDistribution?.[0] ?? 0,
      carte: null,
      retournee: false,
    },
    tour: 1,
    eliminations: [],
    // Sans rôle spécial, la partie garde sa forme d'avant F-007.
    ...(rolesSpeciaux.length > 0 ? { rolesSpeciaux } : {}),
    ...(ordreDistribution ? { ordreDistribution } : {}),
    ...(cumulRolesSpeciaux ? { cumulRolesSpeciaux: true as const } : {}),
    ...(revoteExAequo ? { revoteExAequo: true as const } : {}),
  }
}

/** Joueur qui choisit sa carte après `joueur` (F-010), null après le dernier. */
function joueurSuivantALaDistribution(partie: Partie, joueur: number): number | null {
  const ordre = partie.ordreDistribution ?? partie.joueurs.map((_, i) => i)
  return ordre[ordre.indexOf(joueur) + 1] ?? null
}

/** L'abandon est possible dans tous les états sauf la fin (F-001 Req-12). */
export function peutAbandonner(partie: Partie): boolean {
  return partie.etat.nom !== 'terminee'
}

const refus = (raison: RaisonRefus): ResultatTransition => ({ ok: false, raison })
const vers = (partie: Partie, etat: EtatPartie): ResultatTransition => ({
  ok: true,
  partie: { ...partie, etat },
})

const enVie = (partie: Partie, joueurId: string) =>
  partie.joueurs.some((joueur) => joueur.id === joueurId && !joueur.elimine)

/**
 * Transition pure `(partie, action) → partie` ; l'aléatoire (premier à parler, égalité) est un
 * port injecté. Une transition invalide est refusée.
 */
export function transition(
  partie: Partie,
  action: ActionPartie,
  aleatoire: Aleatoire,
): ResultatTransition {
  const { etat } = partie
  switch (etat.nom) {
    case 'distribution':
      return transitionDistribution(partie, etat, action, aleatoire)
    case 'discussion':
      return action.type === 'passerAuVote'
        ? vers(partie, { nom: 'vote' })
        : refus('etatIncompatible')
    case 'vote':
      return transitionVote(partie, etat, action, aleatoire)
    case 'designation':
      if (action.type === 'reveler') return eliminerJoueur(partie, etat.joueurId, 'vote')
      if (action.type !== 'annulerDesignation') return refus('etatIncompatible')
      // Retour selon l'origine : au revote, mêmes ex aequo ; sinon au vote complet (F-015 Req-3).
      return vers(
        partie,
        etat.origine === 'revote' && etat.revote
          ? { nom: 'vote', revote: etat.revote }
          : { nom: 'vote' },
      )
    case 'elimination':
      if (action.type !== 'continuer') return refus('etatIncompatible')
      if (roleDe(partie, etat.joueurId) === 'mrWhite') {
        return vers(partie, { nom: 'devinette', joueurId: etat.joueurId })
      }
      return suiteDeLElimination(partie, etat.joueurId, aleatoire)
    case 'vengeance':
      if (action.type === 'renoncerVengeance') return emporterLiesOuTester(partie, aleatoire)
      if (action.type !== 'eliminer') return refus('etatIncompatible')
      if (!enVie(partie, action.joueurId)) return refus('joueurIndisponible')
      return eliminerJoueur(partie, action.joueurId, 'vengeur')
    case 'devinette': {
      if (action.type !== 'deviner') return refus('etatIncompatible')
      const devinette = validerDevinette(action.reponse)
      if (!devinette.ok) return refus('devinetteInvalide')
      if (estJuste(devinette.reponse, partie.paire.motCivils)) {
        return vers(partie, { nom: 'terminee', vainqueur: 'mrWhite', gagnantId: etat.joueurId })
      }
      return suiteDeLElimination(partie, etat.joueurId, aleatoire)
    }
    case 'terminee':
      return refus('etatIncompatible')
  }
}

/**
 * Après l'élimination de `joueurId` (et sa devinette ratée s'il est Mr. White) : le Vengeur se venge
 * (F-007 Req-7) ; sinon les liés encore en vie sont emportés (F-011) ; sinon test de victoire.
 * Avec le cumul, la vengeance passe avant le lié (F-012) ; elle n'a lieu qu'une fois, à
 * l'élimination du Vengeur lui-même.
 */
function suiteDeLElimination(
  partie: Partie,
  joueurId: string,
  aleatoire: Aleatoire,
): ResultatTransition {
  // Le Vengeur n'est jamais Mr. White (F-007 Req-2) : la vengeance précède la victoire (Req-8).
  if (aLeRoleSpecial(partie, joueurId, 'vengeur')) {
    return vers(partie, { nom: 'vengeance', vengeurId: joueurId })
  }
  return emporterLiesOuTester(partie, aleatoire)
}

/**
 * Le lié encore en vie d'un éliminé du tour, dans l'ordre des éliminations, est emporté par le
 * destin (F-011) ; s'il n'y en a plus, test de victoire.
 */
function emporterLiesOuTester(partie: Partie, aleatoire: Aleatoire): ResultatTransition {
  for (const { tour, joueurId } of partie.eliminations) {
    if (tour !== partie.tour) continue
    const lie = lieDe(partie, joueurId)
    if (lie !== null && enVie(partie, lie)) return eliminerJoueur(partie, lie, 'destin')
  }
  return testerVictoire(partie, aleatoire)
}

/**
 * Test de victoire (Req-8) : fin de partie, ou nouveau tour de parole (tour + 1), ouvert par le
 * voisin de gauche du joueur éliminé au vote, même après une vengeance (F-009) ou un lié emporté
 * par le destin (F-011).
 */
function testerVictoire(partie: Partie, aleatoire: Aleatoire): ResultatTransition {
  const camp = vainqueur(partie)
  if (camp) return vers(partie, { nom: 'terminee', vainqueur: camp })
  const auVote = partie.eliminations.findLast(
    ({ tour, parVengeur, parDestin }) => tour === partie.tour && !parVengeur && !parDestin,
  )
  const voisin = auVote ? voisinDeGauche(partie, auVote.joueurId) : null
  return {
    ok: true,
    partie: {
      ...partie,
      tour: partie.tour + 1,
      // Sans éliminé au vote (impossible ici), repli sur le tirage du 1er tour.
      etat: { nom: 'discussion', premier: voisin ?? tirerPremier(partie, aleatoire) },
    },
  }
}

function transitionDistribution(
  partie: Partie,
  etat: Extract<EtatPartie, { nom: 'distribution' }>,
  action: ActionPartie,
  aleatoire: Aleatoire,
): ResultatTransition {
  switch (action.type) {
    case 'choisirCarte': {
      if (etat.retournee) return refus('etatIncompatible')
      if (etat.carte !== null) {
        // Après un masquage automatique : seule sa propre carte peut être retournée.
        if (action.carte !== etat.carte) return refus('carteIndisponible')
        return vers(partie, { ...etat, retournee: true })
      }
      const choisie = partie.cartes[action.carte]
      if (!choisie || choisie.joueurId !== null) return refus('carteIndisponible')
      const joueurId = partie.joueurs[etat.joueur].id
      return {
        ok: true,
        partie: {
          ...partie,
          cartes: partie.cartes.map((carte, i) =>
            i === action.carte ? { ...carte, joueurId } : carte,
          ),
          etat: { ...etat, carte: action.carte, retournee: true },
        },
      }
    }
    case 'recacher': {
      if (!etat.retournee) return refus('etatIncompatible')
      const suivant = joueurSuivantALaDistribution(partie, etat.joueur)
      return suivant !== null
        ? vers(partie, { nom: 'distribution', joueur: suivant, carte: null, retournee: false })
        : vers(partie, { nom: 'discussion', premier: tirerPremier(partie, aleatoire) })
    }
    case 'masquerAutomatiquement':
      if (!etat.retournee) return refus('etatIncompatible')
      return vers(partie, { ...etat, retournee: false })
    default:
      return refus('etatIncompatible')
  }
}

function transitionVote(
  partie: Partie,
  etat: Extract<EtatPartie, { nom: 'vote' }>,
  action: ActionPartie,
  aleatoire: Aleatoire,
): ResultatTransition {
  const { revote, exAequo } = etat
  const designer = (joueurId: string, origine: OrigineDesignation) =>
    vers(partie, {
      nom: 'designation',
      joueurId,
      origine,
      ...(origine === 'revote' && revote ? { revote } : {}),
    })
  switch (action.type) {
    case 'tirerEgalite': {
      if (exAequo !== undefined) return refus('etatIncompatible')
      const ids = action.joueurIds
      const valide =
        ids.length >= 2 &&
        new Set(ids).size === ids.length &&
        ids.every((id) => enVie(partie, id) && (revote === undefined || revote.includes(id)))
      if (!valide) return refus('egaliteInvalide')
      // Nouvelle égalité au revote : tirage parmi ses ex aequo, jamais de second revote (F-019).
      if (revote) return designer(tirerParmi(ids, aleatoire), 'tirage')
      // Justicier en vie : il choisit parmi les ex aequo, et se révèle (F-007 Req-6, Req-4).
      if (justicierEnVie(partie)) {
        return {
          ok: true,
          partie: {
            ...partie,
            justicierRevele: true,
            etat: { nom: 'vote', exAequo: ids },
          },
        }
      }
      // Option de revote : les ex aequo se défendent, puis le groupe revote entre eux (F-019).
      if (partie.revoteExAequo) {
        // Rangés dans l'ordre de la liste : l'ordre de défense (F-019 Req-2).
        const entreEux = partie.joueurs.filter(({ id }) => ids.includes(id)).map(({ id }) => id)
        return vers(partie, { nom: 'vote', revote: entreEux })
      }
      // Le tiré au sort est désigné directement (F-015 Req-4).
      return designer(tirerParmi(ids, aleatoire), 'tirage')
    }
    case 'retourAuVote':
      if (revote === undefined) return refus('etatIncompatible')
      return vers(partie, { nom: 'vote' })
    case 'designer': {
      const { joueurId } = action
      if (!enVie(partie, joueurId)) return refus('joueurIndisponible')
      if (exAequo && !exAequo.includes(joueurId)) return refus('joueurIndisponible')
      if (revote && !revote.includes(joueurId)) return refus('joueurIndisponible')
      return designer(joueurId, exAequo ? 'justicier' : revote ? 'revote' : 'vote')
    }
    default:
      return refus('etatIncompatible')
  }
}

const justicierEnVie = (partie: Partie) =>
  partie.joueurs.some((joueur) => !joueur.elimine && aLeRoleSpecial(partie, joueur.id, 'justicier'))

/**
 * Élimination, par le vote, par le Vengeur (F-007 Req-7) ou par le destin (F-011) : annoncée à
 * tous.
 */
function eliminerJoueur(
  partie: Partie,
  joueurId: string,
  cause: 'vote' | 'vengeur' | 'destin',
): ResultatTransition {
  const elimination: Elimination = {
    tour: partie.tour,
    joueurId,
    ...(cause === 'vengeur' ? { parVengeur: true as const } : {}),
    ...(cause === 'destin' ? { parDestin: true as const } : {}),
  }
  return {
    ok: true,
    partie: {
      ...partie,
      joueurs: partie.joueurs.map((joueur) =>
        joueur.id === joueurId ? { ...joueur, elimine: true } : joueur,
      ),
      eliminations: [...partie.eliminations, elimination],
      etat: { nom: 'elimination', joueurId },
    },
  }
}

/** Reprise à l'ouverture : même état, carte éventuelle recachée (F-001 Req-4, Req-11 ; TM-01). */
export function aLaReprise(partie: Partie): Partie {
  const { etat } = partie
  return etat.nom === 'distribution' && etat.retournee
    ? { ...partie, etat: { ...etat, retournee: false } }
    : partie
}
