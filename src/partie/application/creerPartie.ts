import {
  tirerPaire,
  TIRAGE_PAR_DEFAUT,
  type DependancesTirage,
  type DepotPairesRecentes,
  type ReglagesDuTirage,
} from '../../mots'
import type { Aleatoire } from '../../partage/aleatoire'
import {
  attribuerMots,
  creerJoueurs,
  melangerCartes,
  tirerOrdreDistribution,
} from '../domain/attribution'
import { nouvellePartie, type Partie } from '../domain/partie'
import type { ConfigurationRoles } from '../domain/repartition'
import { placerRolesSpeciaux, type RoleSpecial } from '../domain/roleSpecial'
import type { DepotPartieEnCours } from '../infrastructure/depotPartieEnCours'

export interface DependancesCreation extends Omit<DependancesTirage, 'pairesRecentes'> {
  pairesRecentes: Pick<DepotPairesRecentes, 'lire' | 'ajouter'>
  aleatoire: Aleatoire
  depot: Pick<DepotPartieEnCours, 'enregistrer'>
}

export type ResultatCreation = { ok: true; partie: Partie } | { ok: false; raison: 'aucunePaire' }

const ESPACE_ID = 36 ** 6

/** Identifiant de corrélation tiré par l'aléatoire injecté (pas de crypto.randomUUID : HTTP en LAN). */
function identifiantDePartie(aleatoire: Aleatoire): string {
  const morceau = () => Math.floor(aleatoire.suivant() * ESPACE_ID).toString(36)
  return `p-${morceau()}${morceau()}`
}

/**
 * Cas d'usage « lancer » (F-001 Req-2, Req-3, Req-11) : tire la paire (comptée comme jouée dès
 * maintenant), mélange les cartes (aucun rôle attribué : chaque joueur choisira la sienne), enregistre la partie puis la rend. La liste et la
 * répartition ont été validées par la préparation. Les rôles spéciaux retenus (F-007 Req-2) sont posés
 * sur les cartes en dernier : sans eux, l'aléatoire est consommé comme avant F-007. La paire est
 * tirée dans la source choisie à la préparation (filtres F-016, « Seulement mes paires » F-017).
 * L'option « Revote entre les ex aequo » (F-019) vaut pour toute la partie.
 */
export async function creerPartie(
  noms: readonly string[],
  configuration: ConfigurationRoles,
  { pairesRecentes, aleatoire, depot, ...tirage }: DependancesCreation,
  rolesSpeciaux: readonly RoleSpecial[] = [],
  cumul = false,
  reglagesTirage: ReglagesDuTirage = TIRAGE_PAR_DEFAUT,
  revoteExAequo = false,
): Promise<ResultatCreation> {
  const resultat = await tirerPaire({ ...tirage, pairesRecentes, aleatoire }, reglagesTirage)
  if (!resultat.ok) return { ok: false, raison: 'aucunePaire' }
  pairesRecentes.ajouter(resultat.paire.id)
  const cartes = melangerCartes(noms.length, configuration, aleatoire)
  const mots = attribuerMots(resultat.paire.mots, aleatoire)
  const id = identifiantDePartie(aleatoire)
  const cartesFinales = placerRolesSpeciaux(cartes, rolesSpeciaux, aleatoire, cumul)
  // Tiré en dernier (F-010) : les tirages précédents restent ceux d'avant.
  const ordreDistribution = tirerOrdreDistribution(noms.length, aleatoire)
  const partie = nouvellePartie(
    id,
    creerJoueurs(noms),
    cartesFinales,
    mots,
    rolesSpeciaux,
    ordreDistribution,
    cumul && rolesSpeciaux.length > 0,
    revoteExAequo,
  )
  // Un échec d'écriture est journalisé par le stockage ; la partie continue en mémoire.
  depot.enregistrer(partie)
  return { ok: true, partie }
}
