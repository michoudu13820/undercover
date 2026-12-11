import { useId, useState } from 'react'
import { useI18n } from '../../i18n/useI18n'
import { aLeRoleSpecial, rolesSpeciauxReveles, type ActionPartie, type Partie } from '../../partie'
import { Bouton } from '../composants/Bouton'
import { BoutonAbandonner } from '../composants/BoutonAbandonner'
import { Confirmation } from '../composants/Confirmation'
import { remonterEnHaut } from '../defilement'
import { enumerer } from '../enumeration'

interface Props {
  partie: Partie
  /** Joueur tiré au sort après « Égalité », en attente de confirmation (enregistré). */
  tirage: string | null
  /** Égalité que le Justicier tranche, choix en attente (F-007 Req-6, enregistré). */
  exAequo: readonly string[] | null
  /** Ex aequo du revote en cours (F-019, enregistré) ; null hors revote. */
  revote: readonly string[] | null
  surAction: (action: ActionPartie) => void
  surAbandon: () => void
}

/**
 * État `Vote` (F-001 Req-6) : le groupe vote à voix haute, puis on désigne l'éliminé, confirmé par
 * « Éliminer <nom> ? » ; « Égalité » tire l'éliminé au sort parmi au moins 2 ex aequo. Une carte
 * par joueur en vie ; pas de tuiles pour revoir son mot ici (choix utilisateur du 2026-12-03).
 * Rôles spéciaux (F-007) : Justicier en vie → il choisit parmi les ex aequo ; Fantôme éliminé
 * rappelé ; rôle spécial révélé affiché sous le nom. Option de revote (F-019) : l'égalité ouvre le
 * revote entre les ex aequo ; une nouvelle égalité y est tirée au sort.
 */
export function Vote({
  partie,
  tirage,
  exAequo: choixJusticier,
  revote,
  surAction,
  surAbandon,
}: Props) {
  const { t } = useI18n()
  const [designe, setDesigne] = useState<string | null>(null)
  const [egalite, setEgalite] = useState(false)
  const [exAequo, setExAequo] = useState<readonly string[]>([])
  const idRaison = useId()
  const vivants = partie.joueurs.filter((joueur) => !joueur.elimine)
  // Au revote, seuls ses ex aequo sont proposés, dans l'ordre de la liste (F-019 Req-2).
  const proposes = revote ? vivants.filter(({ id }) => revote.includes(id)) : vivants
  const nomDe = (id: string) => partie.joueurs.find((joueur) => joueur.id === id)?.nom ?? ''
  const tirageImpossible = exAequo.length < 2
  const justicier = vivants.find(({ id }) => aLeRoleSpecial(partie, id, 'justicier'))
  const fantome = partie.joueurs.find(
    ({ id, elimine }) => elimine && aLeRoleSpecial(partie, id, 'fantome'),
  )
  const [choixDuJusticier, setChoixDuJusticier] = useState<string | null>(null)
  // Validation de l'égalité : Justicier en vie, sinon revote si l'option est cochée (hors revote).
  const validation = justicier
    ? ({ libelle: 'vote.justicier.trancher', consigne: 'vote.egalite.consigneJusticier' } as const)
    : partie.revoteExAequo && !revote
      ? ({ libelle: 'vote.egalite.revoter', consigne: 'vote.egalite.consigneRevote' } as const)
      : ({ libelle: 'vote.egalite.tirer', consigne: 'vote.egalite.consigne' } as const)
  const compactes = proposes.length > 6 ? ' cibles--compactes' : ''
  const etiquette = (id: string) => {
    const reveles = rolesSpeciauxReveles(partie, id)
    return (
      reveles.length > 0 && (
        <span className="cible__role">
          {reveles.map((role) => t(`roleSpecial.${role}`)).join(', ')}
        </span>
      )
    )
  }

  const basculer = (id: string) =>
    setExAequo((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]))
  const ouvrirEgalite = () => {
    setEgalite(true)
    // UX-009 : l'égalité s'ouvre en haut (titre et consigne visibles).
    remonterEnHaut()
  }

  return (
    <main className="ecran ecran--vote">
      <h1 className="ecran__titre">{t(revote ? 'vote.revote.titre' : 'vote.titre')}</h1>
      {/* UX-012, audit 2026-12-10 constat 5 : la consigne du vote seulement en mode vote. */}
      {!egalite && choixJusticier === null && (
        <p className="distribution__consigne">
          {revote
            ? t('vote.revote.consigne', {
                noms: enumerer(
                  proposes.map(({ nom }) => nom),
                  t('commun.et'),
                ),
              })
            : t('vote.consigne')}
        </p>
      )}
      {fantome && <p className="vote__fantome">{t('vote.fantome', { nom: fantome.nom })}</p>}

      {choixJusticier !== null ? (
        <section className="justicier">
          <p className="egalite__legende" role="status">
            {t('vote.justicier.annonce', { nom: justicier?.nom ?? '' })}
          </p>
          <ul className="cibles" aria-label={t('vote.justicier.liste')}>
            {choixJusticier.map((id) => (
              <li key={id}>
                <button
                  type="button"
                  className="carte cible"
                  onClick={() => setChoixDuJusticier(id)}
                >
                  {nomDe(id)}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : egalite ? (
        <fieldset className="egalite">
          <legend className="egalite__legende">{t('vote.egalite.legende')}</legend>
          <p className="egalite__consigne">{t(validation.consigne)}</p>
          <ul className={`cibles${compactes}`}>
            {proposes.map(({ id, nom }) => {
              const choisi = exAequo.includes(id)
              return (
                <li key={id}>
                  <button
                    type="button"
                    className={`carte cible${choisi ? ' cible--choisie' : ''}`}
                    aria-pressed={choisi}
                    onClick={() => basculer(id)}
                  >
                    {choisi && (
                      <span className="cible__coche" aria-hidden="true">
                        ✓
                      </span>
                    )}
                    {nom}
                  </button>
                </li>
              )
            })}
          </ul>
        </fieldset>
      ) : (
        <>
          {/* Audit 2026-12-10, constat 2 : au-delà de 6 joueurs, cartes plus basses pour que
              « Égalité » reste à l'écran. */}
          <ul className={`cibles${compactes}`} aria-label={t('vote.liste')}>
            {proposes.map(({ id, nom }) => (
              <li key={id}>
                <button type="button" className="carte cible" onClick={() => setDesigne(id)}>
                  {nom}
                  {etiquette(id)}
                </button>
              </li>
            ))}
          </ul>
          {/* Au revote, « Encore égalité » vit dans la barre fixe (F-019). */}
          {!revote && (
            <button type="button" className="carte carte--egalite" onClick={ouvrirEgalite}>
              {t('vote.egalite')}
            </button>
          )}
        </>
      )}

      {tirage !== null && (
        <p className="vote__tirage" role="status">
          {t('vote.tirage', { nom: nomDe(tirage) })}
        </p>
      )}

      <div className="ecran__actions">
        <BoutonAbandonner surAbandon={surAbandon} />
      </div>

      {/* UX-012 : à l'égalité, la validation reste dans la zone du pouce quel que soit le nombre de
          joueurs ; la raison du refus au-dessus des boutons. */}
      {egalite && (
        <div className="ecran__actions ecran__actions--fixes ecran__actions--ligne">
          {tirageImpossible && (
            <p id={idRaison} className="raison">
              {t('vote.egalite.raison')}
            </p>
          )}
          <Bouton onClick={() => setEgalite(false)}>{t('vote.egalite.annuler')}</Bouton>
          <Bouton
            variante="primaire"
            disabled={tirageImpossible}
            aria-describedby={tirageImpossible ? idRaison : undefined}
            onClick={() => {
              surAction({ type: 'tirerEgalite', joueurIds: exAequo })
              setEgalite(false)
              setExAequo([])
            }}
          >
            {t(validation.libelle)}
          </Bouton>
        </div>
      )}

      {/* F-019 : au revote, retour au vote complet ou nouvelle égalité, dans la zone du pouce. */}
      {revote && !egalite && (
        <div className="ecran__actions ecran__actions--fixes ecran__actions--ligne">
          <Bouton onClick={() => surAction({ type: 'annulerTirage' })}>
            {t('vote.revote.retour')}
          </Bouton>
          <Bouton variante="primaire" onClick={ouvrirEgalite}>
            {t('vote.revote.encoreEgalite')}
          </Bouton>
        </div>
      )}

      {choixJusticier !== null ? (
        choixDuJusticier !== null && (
          <Confirmation
            question={t('vote.confirmation', { nom: nomDe(choixDuJusticier) })}
            surOui={() => {
              setChoixDuJusticier(null)
              surAction({ type: 'eliminer', joueurId: choixDuJusticier })
            }}
            surNon={() => {
              setChoixDuJusticier(null)
              surAction({ type: 'annulerTirage' })
            }}
          />
        )
      ) : tirage !== null ? (
        <Confirmation
          question={t('vote.confirmation', { nom: nomDe(tirage) })}
          surOui={() => surAction({ type: 'eliminer', joueurId: tirage })}
          surNon={() => surAction({ type: 'annulerTirage' })}
        />
      ) : (
        designe !== null && (
          <Confirmation
            question={t('vote.confirmation', { nom: nomDe(designe) })}
            surOui={() => {
              setDesigne(null)
              surAction({ type: 'eliminer', joueurId: designe })
            }}
            surNon={() => setDesigne(null)}
          />
        )
      )}
    </main>
  )
}
