import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { deNom } from '../../i18n/elision'
import { useI18n } from '../../i18n/useI18n'
import {
  lieDe,
  motDe,
  rolesDeCarte,
  type ActionPartie,
  type EtatPartie,
  type Partie,
} from '../../partie'
import { abregerNom } from '../abreviation'
import { remonterEnHaut } from '../defilement'
import { AnnonceJoueur } from '../composants/AnnonceJoueur'
import { BoutonAbandonner } from '../composants/BoutonAbandonner'
import { FaceCarte } from '../composants/FaceCarte'

type EtatDistribution = Extract<EtatPartie, { nom: 'distribution' }>

interface Props {
  partie: Partie
  etat: EtatDistribution
  surAction: (action: ActionPartie) => void
  surAbandon: () => void
}

/**
 * État `Distribution` (F-001 Req-4) : le joueur dont c'est le tour choisit une carte face cachée,
 * qui se retourne ; la toucher à nouveau la recache (grisée) et passe au joueur suivant. Le mot
 * n'est rendu (donc présent dans le DOM) que tant que la carte est retournée ; la page passée en
 * arrière-plan la recache (TM-02).
 */
export function Distribution({ partie, etat, surAction, surAbandon }: Props) {
  const { t } = useI18n()
  const paquet = useRef<HTMLOListElement>(null)
  const courant = partie.joueurs[etat.joueur]
  const parametres = { nom: courant.nom, deNom: deNom(courant.nom) }
  const nomDe = (id: string | null) => partie.joueurs.find((joueur) => joueur.id === id)?.nom ?? ''
  // UX-011 : pop-up à chaque nouveau joueur et à l'ouverture de l'écran (rechargement compris).
  const [annonceFermeePour, setAnnonceFermeePour] = useState<number | null>(null)
  const annonce = annonceFermeePour !== etat.joueur

  // Pop-up fermée, le focus va à la première carte que le joueur peut toucher, sans faire
  // défiler : l'écran revient en haut pour que la consigne « Au tour de … » soit visible.
  useEffect(() => {
    if (annonce) return
    paquet.current
      ?.querySelector<HTMLButtonElement>('button:enabled')
      ?.focus({ preventScroll: true })
    remonterEnHaut()
  }, [etat.joueur, annonce])

  useEffect(() => {
    if (!etat.retournee) return
    const masquerSiCache = () => {
      if (document.visibilityState === 'hidden') surAction({ type: 'masquerAutomatiquement' })
    }
    document.addEventListener('visibilitychange', masquerSiCache)
    return () => document.removeEventListener('visibilitychange', masquerSiCache)
  }, [etat.retournee, surAction])

  const toucher = (index: number, evenement: MouseEvent) => {
    if (etat.retournee) {
      // Le 2e tap d'un double tap ne recache pas la carte qui vient de se retourner (Req-4).
      if (evenement.detail > 1) return
      surAction({ type: 'recacher' })
    } else {
      surAction({ type: 'choisirCarte', carte: index })
    }
  }

  return (
    <main className="ecran ecran--distribution">
      <h1 className="ecran__titre">{t('distribution.titre')}</h1>
      {/* Toujours rendue, même carte retournée (par-dessus) : la grille ne bouge pas. */}
      <p className="distribution__consigne">
        {t(
          etat.carte === null || etat.retournee
            ? 'distribution.consigne'
            : 'distribution.consigneRevoir',
          parametres,
        )}
      </p>

      <ol ref={paquet} className="cartes" aria-label={t('distribution.cartes.libelle')}>
        {partie.cartes.map((carte, index) => {
          const sienne = etat.carte === index
          const retournee = sienne && etat.retournee
          const prise = carte.joueurId !== null && !sienne
          const active = etat.carte === null ? carte.joueurId === null : sienne
          const numero = String(index + 1)
          const proprietaire = nomDe(carte.joueurId)
          return (
            <li key={index} className={retournee ? 'cartes__retournee' : undefined}>
              <button
                type="button"
                className={`carte${retournee ? ' carte--retournee' : ''}${prise ? ' carte--prise' : ''}`}
                disabled={!active || annonce}
                aria-label={
                  retournee
                    ? undefined
                    : t(prise ? 'distribution.carte.prise' : 'distribution.carte', {
                        numero,
                        nom: proprietaire,
                      })
                }
                onClick={(evenement) => toucher(index, evenement)}
              >
                {retournee ? (
                  <FaceCarte
                    mot={motDe(carte.role, partie.paire)}
                    rolesSpeciaux={rolesDeCarte(carte)}
                    optionRolesSpeciaux={(partie.rolesSpeciaux?.length ?? 0) > 0}
                    lie={nomDe(lieDe(partie, courant.id)) || null}
                  />
                ) : (
                  <span className="carte__dos" aria-hidden="true">
                    {prise ? abregerNom(proprietaire) : '?'}
                  </span>
                )}
              </button>
            </li>
          )
        })}
      </ol>

      <div className="ecran__actions" inert={annonce}>
        <BoutonAbandonner surAbandon={surAbandon} />
      </div>

      {annonce && (
        <AnnonceJoueur nom={courant.nom} surConfirmer={() => setAnnonceFermeePour(etat.joueur)} />
      )}
    </main>
  )
}
