import { ChevronDown, ChevronUp, Minus, Plus, X } from 'lucide-react'
import {
  useEffect,
  useId,
  useReducer,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react'
import type { CleI18n } from '../../i18n/catalogues'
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
  type ConfigurationRoles,
  type ErreurNom,
  type ReglagesDePreparation,
  type RoleSpecial,
} from '../../partie'
import { Bouton } from '../composants/Bouton'
import { Confirmation } from '../composants/Confirmation'
import { amenerAuDessusDe } from '../defilement'

/** Aucune paire disponible (F-001 Req-3), ou échec inattendu (ex. banque non chargée). */
export type LancementRefuse = 'aucunePaire' | 'echec'

interface Props {
  /** Liste mémorisée de la dernière partie lancée (vide si absente ou illisible). */
  nomsMemorises: readonly string[]
  /** Répartition et rôles spéciaux de la dernière partie lancée, reproposés s'ils restent valides. */
  reglages?: ReglagesDePreparation | null
  /**
   * Appelé avec la liste, la répartition, les rôles spéciaux retenus (vide : option désactivée) et
   * le cumul quand le lancement est possible (F-001 Req-1, Req-2 ; F-007 Req-1 ; F-012).
   */
  surLancer: (
    joueurs: readonly string[],
    configuration: ConfigurationRoles,
    rolesSpeciaux: readonly RoleSpecial[],
    cumul: boolean,
  ) => void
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
}: Props) {
  const { t } = useI18n()
  const [etat, envoyer] = useReducer(reduirePreparation, null, () =>
    creerPreparation(nomsMemorises, reglages),
  )
  const [initiale] = useState(() => creerPreparation(nomsMemorises, reglages))
  const [confirmerRetour, setConfirmerRetour] = useState(false)
  const [saisie, setSaisie] = useState('')
  const [erreur, setErreur] = useState<ErreurNom | null>(null)
  const id = useId()
  const ids = {
    champ: `${id}-champ`,
    erreur: `${id}-erreur`,
    raisonAjout: `${id}-raison-ajout`,
    raisonLancement: `${id}-raison-lancement`,
    repartition: `${id}-repartition`,
    rolesSpeciaux: `${id}-roles-speciaux`,
  }

  const raisonAjout = raisonAjoutImpossible(etat)
  const raisonLancement = raisonLancementImpossible(etat)
  const { joueurs, configuration, rolesSpeciaux } = etat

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
              disabled={index === 0}
              onClick={() => envoyer({ type: 'monter', index })}
            >
              <ChevronUp aria-hidden="true" size={20} />
            </Bouton>
            <Bouton
              className="bouton--icone"
              aria-label={t('preparation.descendre', { nom })}
              disabled={index === joueurs.length - 1}
              onClick={() => envoyer({ type: 'descendre', index })}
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
            surReglage={(valeur) => envoyer({ type: 'reglerUndercover', valeur })}
          />
          <Reglage
            id={`${id}-mrwhite`}
            role="mrWhite"
            libelle="preparation.role.mrWhite"
            configuration={configuration}
            plusPossible={peutAjouterInfiltre(joueurs.length, configuration)}
            surReglage={(valeur) => envoyer({ type: 'reglerMrWhite', valeur })}
          />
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

      {/* UX-003 : une seule sortie (« Retour »), actions fixées en bas de l'écran. */}
      <div ref={barre} className="ecran__actions ecran__actions--fixes ecran__actions--ligne">
        {raisonLancement && joueurs.length > 0 && (
          <p id={ids.raisonLancement} className="raison">
            {t(`preparation.raison.${raisonLancement}`)}
          </p>
        )}
        {lancementRefuse && (
          <p className="champ__erreur" role="alert">
            {t(
              lancementRefuse === 'echec'
                ? 'preparation.erreur.lancementEchec'
                : 'preparation.erreur.lancement',
            )}
          </p>
        )}
        <Bouton onClick={retour}>{t('preparation.retour')}</Bouton>
        <Bouton
          variante="primaire"
          disabled={raisonLancement !== null}
          aria-describedby={raisonLancement ? ids.raisonLancement : undefined}
          onClick={() =>
            configuration && surLancer(joueurs, configuration, rolesSpeciaux ?? [], etat.cumul)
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
