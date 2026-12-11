import { ChevronDown, ChevronUp, Minus, Plus, X } from 'lucide-react'
import {
  useEffect,
  useId,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react'
import type { CleI18n, Langue } from '../../i18n/catalogues'
import { useI18n } from '../../i18n/useI18n'
import {
  cleDeComparaison,
  creerPreparation,
  estModifiee,
  nombreDeCivils,
  peutAjouterInfiltre,
  raisonAjoutImpossible,
  repartitionDesequilibree,
  raisonLancementImpossible,
  reduirePreparation,
  ROLES_SPECIAUX,
  validerNom,
  type ActionPreparation,
  type ConfigurationRoles,
  type ErreurNom,
  type ReglagesDePreparation,
  type RoleSpecial,
} from '../../partie'
import {
  candidatesDuTirage,
  raisonTirageImpossible,
  toutesJoueesRecemment,
  type PaireDeMots,
  type ReglagesDuTirage,
} from '../../mots'
import { Bouton } from '../composants/Bouton'
import { SectionMots, type EtatBanque } from '../composants/SectionMots'
import { Confirmation } from '../composants/Confirmation'
import { amenerAuDessusDe } from '../defilement'

/**
 * Aucune paire disponible (F-001 Req-3), aucune paire perso avec « Seulement mes paires »
 * (F-017 Req-3), ou échec inattendu (ex. banque non chargée).
 */
export type LancementRefuse = 'aucunePaire' | 'aucunePairePerso' | 'echec'

const BANQUE_VIDE = async (): Promise<readonly PaireDeMots[]> => []
const AUCUNE: readonly never[] = []

const MESSAGES_REFUS: Record<LancementRefuse, CleI18n> = {
  aucunePaire: 'preparation.erreur.lancement',
  aucunePairePerso: 'preparation.erreur.lancementPerso',
  echec: 'preparation.erreur.lancementEchec',
}

interface Props {
  /** Liste mémorisée de la dernière partie lancée (vide si absente ou illisible). */
  nomsMemorises: readonly string[]
  /** Répartition et rôles spéciaux de la dernière partie lancée, reproposés s'ils restent valides. */
  reglages?: ReglagesDePreparation | null
  /**
   * Appelé avec la liste, la répartition, les rôles spéciaux retenus (vide : option désactivée) et
   * le cumul quand le lancement est possible (F-001 Req-1, Req-2 ; F-007 Req-1 ; F-012), avec la
   * source du tirage (F-016, F-017) et l'option de revote entre les ex aequo (F-019).
   */
  surLancer: (
    joueurs: readonly string[],
    configuration: ConfigurationRoles,
    rolesSpeciaux: readonly RoleSpecial[],
    cumul: boolean,
    mots: ReglagesDuTirage,
    revote: boolean,
  ) => void
  /** Paires perso (F-017) et identifiants des paires jouées récemment (F-001 Req-3). */
  pairesPerso?: readonly PaireDeMots[]
  idsRecents?: readonly string[]
  /** Banque de la langue, chargée à l'ouverture pour le compte des paires (F-016 Req-2). */
  chargerBanque?: (langue: Langue) => Promise<readonly PaireDeMots[]>
  /** Raison du refus du dernier lancement, s'il y en a eu un. */
  lancementRefuse?: LancementRefuse
  /** « Retour » ou « Abandonner » : quitter sans lancer ; la liste mémorisée est inchangée. */
  surRetour: () => void
  /** Incrémenté à chaque retour du système (Android) : traité comme « Retour » (constat 9). */
  demandeRetour?: number
  /** Raccourci « Bilan de la soirée » (F-020 Req-6) ; absent sans soirée en cours. */
  surBilan?: () => void
  /** Vrai pendant un lancement : le raccourci est inactif. */
  bilanInactif?: boolean
}

/** État `Preparation` (F-001 Req-1, Req-2) : vit dans l'état d'interface, non persisté avant « Lancer ». */
export function Preparation({
  nomsMemorises,
  reglages = null,
  surLancer,
  lancementRefuse,
  surRetour,
  demandeRetour = 0,
  surBilan,
  bilanInactif = false,
  pairesPerso = AUCUNE,
  idsRecents = AUCUNE,
  chargerBanque = BANQUE_VIDE,
}: Props) {
  const { t, lang } = useI18n()
  const [etat, envoyer] = useReducer(reduirePreparation, null, () =>
    creerPreparation(nomsMemorises, reglages),
  )
  const [initiale] = useState(() => creerPreparation(nomsMemorises, reglages))
  const [confirmerRetour, setConfirmerRetour] = useState(false)
  const [saisie, setSaisie] = useState('')
  const [erreur, setErreur] = useState<ErreurNom | null>(null)
  // A11Y-011 : répartition annoncée après un −/+ seulement (région muette au premier affichage).
  const [repartitionAnnoncee, setRepartitionAnnoncee] = useState<{
    civils: number
    undercover: number
    mrWhite: number
  } | null>(null)
  const id = useId()
  const ids = {
    champ: `${id}-champ`,
    erreur: `${id}-erreur`,
    raisonAjout: `${id}-raison-ajout`,
    raisonLancement: `${id}-raison-lancement`,
    repartition: `${id}-repartition`,
    rolesSpeciaux: `${id}-roles-speciaux`,
    egalite: `${id}-egalite`,
  }

  const { joueurs, configuration, rolesSpeciaux } = etat

  const regler = (
    action: Extract<ActionPreparation, { type: 'reglerUndercover' | 'reglerMrWhite' }>,
  ) => {
    const suivante = reduirePreparation(etat, action).configuration
    envoyer(action)
    if (suivante) {
      setRepartitionAnnoncee({
        civils: nombreDeCivils(joueurs.length, suivante),
        undercover: suivante.undercover,
        mrWhite: suivante.mrWhite,
      })
    }
  }

  // F-016 Req-2 : banque de la langue chargée dès l'ouverture, rechargée au changement de langue.
  // Résultat du chargement par langue : celui d'une autre langue vaut « en cours de chargement ».
  const [chargee, setChargee] = useState<{
    langue: Langue
    etat: EtatBanque
    paires: readonly PaireDeMots[]
  } | null>(null)
  useEffect(() => {
    let actif = true
    chargerBanque(lang).then(
      (paires) => actif && setChargee({ langue: lang, etat: 'prete', paires }),
      () => actif && setChargee({ langue: lang, etat: 'indisponible', paires: [] }),
    )
    return () => {
      actif = false
    }
  }, [lang, chargerBanque])
  const banque = chargee?.langue === lang ? chargee : { etat: 'chargement' as const, paires: [] }
  // Sans paire perso, l'option mémorisée est affichée décochée et ignorée (F-017 Req-1).
  const mots: ReglagesDuTirage = {
    ...etat.mots,
    seulementMesPaires: etat.mots.seulementMesPaires && pairesPerso.length > 0,
  }
  const nbDisponibles =
    mots.seulementMesPaires || banque.etat === 'indisponible'
      ? pairesPerso.length
      : banque.etat === 'chargement'
        ? null
        : candidatesDuTirage(banque.paires, pairesPerso, mots).length
  const raisonMots =
    banque.etat === 'indisponible' ? null : raisonTirageImpossible(mots, nbDisponibles ?? 1)

  const raisonAjout = raisonAjoutImpossible(etat)
  const raisonLancement = raisonLancementImpossible(etat) ?? raisonMots

  // Audit 2026-12-10, constat 8 : à l'activation des rôles spéciaux, leur liste et la case
  // « Cumuler » (que le refus peut conseiller) s'affichent au-dessus de la barre fixe.
  const caseCumul = useRef<HTMLLabelElement>(null)
  const barre = useRef<HTMLDivElement>(null)
  const montrerRoles = useRef(false)
  useEffect(() => {
    if (!montrerRoles.current) return
    montrerRoles.current = false
    amenerAuDessusDe(caseCumul.current, barre.current)
  }, [rolesSpeciaux])

  // bug:A11Y-FOCUS-MONTER (WCAG 2.4.3) : après « Monter » / « Descendre », le focus reste sur le
  // joueur déplacé ; à la borne, où la flèche utilisée se désactive, il passe sur l'autre flèche.
  const fleches = useRef(new Map<string, HTMLButtonElement | null>())
  const focusApresDeplacement = useRef<{ cle: string; sens: 'monter' | 'descendre' } | null>(null)
  useLayoutEffect(() => {
    const cible = focusApresDeplacement.current
    if (!cible) return
    focusApresDeplacement.current = null
    const autre = cible.sens === 'monter' ? 'descendre' : 'monter'
    const utilisee = fleches.current.get(`${cible.cle}:${cible.sens}`)
    const bouton =
      utilisee && !utilisee.disabled ? utilisee : fleches.current.get(`${cible.cle}:${autre}`)
    bouton?.focus()
  }, [joueurs])
  const deplacer = (sens: 'monter' | 'descendre', index: number) => {
    focusApresDeplacement.current = { cle: cleDeComparaison(joueurs[index]), sens }
    envoyer({ type: sens, index })
  }

  const retour = () => (estModifiee(initiale, etat) ? setConfirmerRetour(true) : surRetour())
  // Retour du système : même effet que « Retour », jamais à l'ouverture de l'écran.
  const retourCourant = useRef(retour)
  useEffect(() => {
    retourCourant.current = retour
  })
  useEffect(() => {
    if (demandeRetour > 0) retourCourant.current()
  }, [demandeRetour])

  const ajouter = (evenement: FormEvent) => {
    evenement.preventDefault()
    if (raisonAjout) return
    const resultat = validerNom(saisie, joueurs)
    if (!resultat.ok) {
      setErreur(resultat.erreur)
      return
    }
    envoyer({ type: 'ajouter', nom: resultat.nom })
    setSaisie('')
    setErreur(null)
  }

  return (
    <main className="ecran ecran--preparation">
      <h1 className="ecran__titre">{t('preparation.titre')}</h1>
      {surBilan && (
        <Bouton className="preparation__bilan" disabled={bilanInactif} onClick={surBilan}>
          {t('bilan.ouvrir')}
        </Bouton>
      )}

      <form className="saisie-joueur" noValidate onSubmit={ajouter}>
        <label className="champ__libelle" htmlFor={ids.champ}>
          {t('preparation.nom.libelle')}
        </label>
        <div className="saisie-joueur__ligne">
          <input
            id={ids.champ}
            className="champ__saisie"
            type="text"
            autoComplete="off"
            value={saisie}
            aria-invalid={erreur ? true : undefined}
            aria-describedby={erreur ? ids.erreur : undefined}
            onChange={(evenement) => {
              setSaisie(evenement.target.value)
              setErreur(null)
            }}
          />
          <Bouton
            type="submit"
            disabled={raisonAjout !== null}
            aria-describedby={raisonAjout ? ids.raisonAjout : undefined}
          >
            {t('preparation.ajouter')}
          </Bouton>
        </div>
        {erreur && (
          <p id={ids.erreur} className="champ__erreur" role="alert">
            {t(`preparation.erreur.${erreur}`)}
          </p>
        )}
        {raisonAjout && (
          <p id={ids.raisonAjout} className="raison">
            {t(`preparation.raison.${raisonAjout}`)}
          </p>
        )}
      </form>

      <ol className="joueurs" aria-label={t('preparation.liste.libelle')}>
        {joueurs.map((nom, index) => (
          <li key={cleDeComparaison(nom)} className="joueur">
            <span className="joueur__nom">{nom}</span>
            <Bouton
              className="bouton--icone"
              aria-label={t('preparation.monter', { nom })}
              ref={(bouton) => {
                fleches.current.set(`${cleDeComparaison(nom)}:monter`, bouton)
              }}
              disabled={index === 0}
              onClick={() => deplacer('monter', index)}
            >
              <ChevronUp aria-hidden="true" size={20} />
            </Bouton>
            <Bouton
              className="bouton--icone"
              aria-label={t('preparation.descendre', { nom })}
              ref={(bouton) => {
                fleches.current.set(`${cleDeComparaison(nom)}:descendre`, bouton)
              }}
              disabled={index === joueurs.length - 1}
              onClick={() => deplacer('descendre', index)}
            >
              <ChevronDown aria-hidden="true" size={20} />
            </Bouton>
            <Bouton
              className="bouton--icone"
              aria-label={t('preparation.retirer', { nom })}
              onClick={() => envoyer({ type: 'retirer', index })}
            >
              <X aria-hidden="true" size={20} />
            </Bouton>
          </li>
        ))}
      </ol>
      {/* Liste vide : la consigne, seule, décrit aussi « Lancer » (pas de raison répétée en bas). */}
      {joueurs.length === 0 && (
        <p id={ids.raisonLancement} className="ecran__vide">
          {t('preparation.liste.vide')}
        </p>
      )}

      {configuration && (
        <section className="repartition" aria-labelledby={ids.repartition}>
          <h2 id={ids.repartition} className="repartition__titre">
            {t('preparation.repartition.titre')}
          </h2>
          <Role id={`${id}-civils`} libelle={t('preparation.role.civils')}>
            <span className="role__valeur" data-testid="valeur">
              {nombreDeCivils(joueurs.length, configuration)}
            </span>
          </Role>
          <Reglage
            id={`${id}-undercover`}
            role="undercover"
            libelle="preparation.role.undercover"
            configuration={configuration}
            plusPossible={peutAjouterInfiltre(joueurs.length, configuration)}
            surReglage={(valeur) => regler({ type: 'reglerUndercover', valeur })}
          />
          <Reglage
            id={`${id}-mrwhite`}
            role="mrWhite"
            libelle="preparation.role.mrWhite"
            configuration={configuration}
            plusPossible={peutAjouterInfiltre(joueurs.length, configuration)}
            surReglage={(valeur) => regler({ type: 'reglerMrWhite', valeur })}
          />
          {/* A11Y-011 : région présente dès le rendu, remplie au premier −/+. */}
          <p className="visuellement-masque" role="status" aria-live="polite">
            {repartitionAnnoncee &&
              t('preparation.repartition.annonce', {
                civils: t('preparation.repartition.annonce.role', {
                  role: t('preparation.role.civils'),
                  valeur: String(repartitionAnnoncee.civils),
                }),
                undercover: t('preparation.repartition.annonce.role', {
                  role: t('preparation.role.undercover'),
                  valeur: String(repartitionAnnoncee.undercover),
                }),
                mrWhite: t('preparation.repartition.annonce.role', {
                  role: t('preparation.role.mrWhite'),
                  valeur: String(repartitionAnnoncee.mrWhite),
                }),
              })}
          </p>
          {/* F-008 : conseil seulement, « Lancer » reste actif. */}
          {repartitionDesequilibree(joueurs.length, configuration) && (
            <p className="repartition__conseil">{t('preparation.conseil.desequilibre')}</p>
          )}
        </section>
      )}

      {/* F-007 Req-1 : option désactivée par défaut ; activée, un rôle par case, tous cochés. */}
      <section className="roles-speciaux" aria-labelledby={ids.rolesSpeciaux}>
        <h2 id={ids.rolesSpeciaux} className="repartition__titre">
          {t('preparation.rolesSpeciaux.titre')}
        </h2>
        <button
          type="button"
          role="switch"
          className="interrupteur"
          aria-checked={rolesSpeciaux !== null}
          onClick={() => {
            envoyer({ type: 'activerRolesSpeciaux', actif: rolesSpeciaux === null })
            montrerRoles.current = rolesSpeciaux === null
          }}
        >
          <span className="interrupteur__piste" aria-hidden="true" />
          {t('preparation.rolesSpeciaux.activer')}
        </button>
        {rolesSpeciaux !== null && (
          <ul className="roles-speciaux__liste">
            {ROLES_SPECIAUX.map((role) => (
              <li key={role}>
                <label className="role-special">
                  <input
                    type="checkbox"
                    className="role-special__case"
                    checked={rolesSpeciaux.includes(role)}
                    onChange={() => envoyer({ type: 'basculerRoleSpecial', role })}
                  />
                  <span className="role-special__nom">{t(`roleSpecial.${role}`)}</span>
                  <span className="role-special__aide">
                    {t(`preparation.rolesSpeciaux.aide.${role}`)}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        )}
        {/* F-012 : cumul des rôles, décoché par défaut. */}
        {rolesSpeciaux !== null && (
          <label ref={caseCumul} className="role-special role-special--cumul">
            <input
              type="checkbox"
              className="role-special__case"
              checked={etat.cumul}
              onChange={() => envoyer({ type: 'basculerCumul' })}
            />
            <span className="role-special__nom">{t('preparation.rolesSpeciaux.cumul')}</span>
            <span className="role-special__aide">{t('preparation.rolesSpeciaux.cumul.aide')}</span>
          </label>
        )}
      </section>

      {/* F-019 Req-1 : revote entre les ex aequo, décoché par défaut (tirage au sort). */}
      <section className="roles-speciaux" aria-labelledby={ids.egalite}>
        <h2 id={ids.egalite} className="repartition__titre">
          {t('preparation.egalite.titre')}
        </h2>
        <label className="role-special role-special--cumul">
          <input
            type="checkbox"
            className="role-special__case"
            checked={etat.revote}
            onChange={() => envoyer({ type: 'basculerRevote' })}
          />
          <span className="role-special__nom">{t('preparation.egalite.revote')}</span>
          <span className="role-special__aide">{t('preparation.egalite.revote.aide')}</span>
        </label>
      </section>

      <SectionMots
        mots={mots}
        etatBanque={banque.etat}
        nbPairesPerso={pairesPerso.length}
        nbDisponibles={nbDisponibles}
        persoToutesRecentes={toutesJoueesRecemment(pairesPerso, idsRecents)}
        surSeulementMesPaires={() => envoyer({ type: 'basculerSeulementMesPaires' })}
        surCategorie={(categorie) => envoyer({ type: 'basculerCategorie', categorie })}
        surToutesCategories={(cochees) => envoyer({ type: 'toutesCategories', cochees })}
        surNiveau={(niveau) => envoyer({ type: 'choisirNiveau', niveau })}
      />

      {/* UX-003 : une seule sortie (« Retour »), actions fixées en bas de l'écran. */}
      <div ref={barre} className="ecran__actions ecran__actions--fixes ecran__actions--ligne">
        {raisonLancement && joueurs.length > 0 && (
          <p id={ids.raisonLancement} className="raison">
            {t(`preparation.raison.${raisonLancement}`)}
          </p>
        )}
        {lancementRefuse && (
          <p className="champ__erreur" role="alert">
            {t(MESSAGES_REFUS[lancementRefuse])}
          </p>
        )}
        <Bouton onClick={retour}>{t('preparation.retour')}</Bouton>
        <Bouton
          variante="primaire"
          disabled={raisonLancement !== null}
          aria-describedby={raisonLancement ? ids.raisonLancement : undefined}
          onClick={() =>
            configuration &&
            surLancer(joueurs, configuration, rolesSpeciaux ?? [], etat.cumul, mots, etat.revote)
          }
        >
          {t('preparation.lancer')}
        </Bouton>
      </div>

      {confirmerRetour && (
        <Confirmation
          question={t('preparation.quitter.question')}
          surOui={surRetour}
          surNon={() => setConfirmerRetour(false)}
        />
      )}
    </main>
  )
}

function Role({ id, libelle, children }: { id: string; libelle: string; children: ReactNode }) {
  return (
    <div className="role" role="group" aria-labelledby={id}>
      <span id={id} className="role__nom">
        {libelle}
      </span>
      <div className="role__controle">{children}</div>
    </div>
  )
}

interface PropsReglage {
  id: string
  role: keyof ConfigurationRoles
  libelle: CleI18n
  configuration: ConfigurationRoles
  /** Faux quand un infiltré de plus laisserait moins de 2 Civils (F-008). */
  plusPossible: boolean
  surReglage: (valeur: number) => void
}

/** Compteur −/+ d'un rôle ; jamais sous 0 (F-001 Req-2), ni sous 2 Civils (F-008). */
function Reglage({ id, role, libelle, configuration, plusPossible, surReglage }: PropsReglage) {
  const { t } = useI18n()
  const nom = t(libelle)
  const valeur = configuration[role]
  return (
    <Role id={id} libelle={nom}>
      <Bouton
        className="bouton--icone"
        aria-label={t('preparation.repartition.moins', { role: nom })}
        disabled={valeur === 0}
        onClick={() => surReglage(valeur - 1)}
      >
        <Minus aria-hidden="true" size={20} />
      </Bouton>
      <span className="role__valeur" data-testid="valeur">
        {valeur}
      </span>
      <Bouton
        className="bouton--icone"
        aria-label={t('preparation.repartition.plus', { role: nom })}
        disabled={!plusPossible}
        onClick={() => surReglage(valeur + 1)}
      >
        <Plus aria-hidden="true" size={20} />
      </Bouton>
    </Role>
  )
}
