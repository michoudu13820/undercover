import { useId, useMemo, type ReactNode } from 'react'
import { statistiquesDe, titres } from '../../classement'
import { MAX_PARTIES_HISTORIQUE, type Historique } from '../../historique'
import { useI18n } from '../../i18n/useI18n'
import { Bouton } from '../composants/Bouton'
import { pluriel } from '../pluriel'

interface Props {
  historique: Historique
  /** Clé du joueur (nom sans casse ni accents). */
  cle: string
  /** Orthographe affichée au classement. */
  nom: string
  surRetour: () => void
  /** Actions de la fiche (F-023), sous les titres. */
  children?: ReactNode
}

const ROLES = ['civil', 'undercover', 'mrWhite'] as const

/**
 * Fiche joueur (F-021, F-023) : statistiques et titres depuis toujours, calculés à l'ouverture
 * depuis l'historique ; rien n'est stocké.
 */
export function FicheJoueur({ historique, cle, nom, surRetour, children }: Props) {
  const { t, lang } = useI18n()
  const idStatistiques = useId()
  const idTitres = useId()
  const stats = useMemo(() => statistiquesDe(historique, cle), [historique, cle])
  const sesTitres = useMemo(
    () => titres(historique).filter(({ cles }) => cles.includes(cle)),
    [historique, cle],
  )
  const separateur = t('fiche.stat.separateur')
  const lignes: [string, string][] = [
    [t('fiche.stat.parties'), String(stats.parties)],
    [t('fiche.stat.points'), String(stats.points)],
    [
      t('fiche.stat.victoires'),
      t('fiche.stat.victoires.valeur', {
        nombre: String(stats.victoires),
        taux: String(stats.tauxDeVictoire),
      }),
    ],
    [t('fiche.stat.victoiresCivil'), String(stats.victoiresCivil)],
    [t('fiche.stat.victoiresInfiltre'), String(stats.victoiresInfiltre)],
    [
      t('fiche.stat.roles'),
      ROLES.map((role) =>
        t('fiche.stat.role', { role: t(`role.${role}`), nombre: String(stats.roles[role]) }),
      ).join(separateur),
    ],
    [t('fiche.stat.eliminationsPremierTour'), String(stats.eliminationsPremierTour)],
    [t('fiche.stat.finiesEnVie'), String(stats.finiesEnVie)],
    [t('fiche.stat.devinettes'), String(stats.devinettes)],
    ...(stats.rolesSpeciaux.length > 0
      ? [
          [
            t('fiche.stat.rolesSpeciaux'),
            stats.rolesSpeciaux
              .map(({ role, nombre }) =>
                t('fiche.stat.role', { role: t(`roleSpecial.${role}`), nombre: String(nombre) }),
              )
              .join(separateur),
          ] as [string, string],
        ]
      : []),
  ]
  const nombreDeParties = historique.length
  const portee = [
    t(`fiche.portee.${pluriel(lang, nombreDeParties)}`, { nombre: String(nombreDeParties) }),
    ...(nombreDeParties >= MAX_PARTIES_HISTORIQUE ? [t('fiche.portee.plafond')] : []),
  ].join(' ')

  return (
    <main className="ecran ecran--fiche">
      <h1 className="ecran__titre">{nom}</h1>
      <section className="fiche__section" aria-labelledby={idStatistiques}>
        <h2 id={idStatistiques} className="fiche__titre-section">
          {t('fiche.statistiques')}
        </h2>
        <dl className="fiche__statistiques">
          {lignes.map(([libelle, valeur]) => (
            <div key={libelle} className="fiche__statistique">
              <dt>{libelle}</dt>
              <dd>{valeur}</dd>
            </div>
          ))}
        </dl>
        <p className="fiche__portee">{portee}</p>
      </section>
      {sesTitres.length > 0 && (
        <section className="fiche__section" aria-labelledby={idTitres}>
          <h2 id={idTitres} className="fiche__titre-section">
            {t('fiche.titres')}
          </h2>
          <ul className="fiche__titres">
            {sesTitres.map(({ titre, nombre }) => (
              <li key={titre} className="fiche__titre">
                {t('fiche.titre', {
                  titre: t(`titre.${titre}`),
                  raison: t(`titre.raison.${titre}.${pluriel(lang, nombre)}`, {
                    nombre: String(nombre),
                  }),
                })}
              </li>
            ))}
          </ul>
        </section>
      )}
      {children}
      <div className="ecran__actions ecran__actions--fixes">
        <Bouton variante="primaire" onClick={surRetour}>
          {t('fiche.retour')}
        </Bouton>
      </div>
    </main>
  )
}
