import { describe, expect, it, vi } from 'vitest'
import { creerMiseAJourServiceWorker, type OptionsEnregistrement } from './miseAJourServiceWorker'

/** Faux `registerSW` (virtual:pwa-register) : garde les rappels, rend la fonction d'activation. */
function fauxEnregistrement() {
  let options: OptionsEnregistrement = {}
  const activer = vi.fn(async () => {})
  const enregistrer = (o: OptionsEnregistrement) => {
    options = o
    return activer
  }
  return { enregistrer, activer, options: () => options }
}

function changerVisibilite(etat: DocumentVisibilityState) {
  Object.defineProperty(document, 'visibilityState', { configurable: true, value: etat })
  document.dispatchEvent(new Event('visibilitychange'))
}

describe('adaptateur service worker de la mise à jour', () => {
  // req: NF-002.Req-3
  it('signale une nouvelle version aux écouteurs, y compris à ceux arrivés après', () => {
    const faux = fauxEnregistrement()
    const miseAJour = creerMiseAJourServiceWorker(faux.enregistrer)
    const avant = vi.fn()
    miseAJour.ecouter(avant)

    faux.options().onNeedRefresh?.()
    const apres = vi.fn()
    miseAJour.ecouter(apres)

    expect(avant).toHaveBeenCalledOnce()
    expect(apres).toHaveBeenCalledOnce()
  })

  // req: NF-002.Req-3
  it('un écouteur retiré n’est plus prévenu', () => {
    const faux = fauxEnregistrement()
    const miseAJour = creerMiseAJourServiceWorker(faux.enregistrer)
    const rappel = vi.fn()

    miseAJour.ecouter(rappel)()
    faux.options().onNeedRefresh?.()

    expect(rappel).not.toHaveBeenCalled()
  })

  // req: NF-002.Req-3
  it('appliquer active la nouvelle version et recharge', () => {
    const faux = fauxEnregistrement()

    creerMiseAJourServiceWorker(faux.enregistrer).appliquer()

    expect(faux.activer).toHaveBeenCalledWith(true)
  })

  // req: NF-002.Req-3
  it('vérifie une nouvelle version à chaque retour au premier plan, pas en arrière-plan', () => {
    const faux = fauxEnregistrement()
    creerMiseAJourServiceWorker(faux.enregistrer)
    const update = vi.fn(async () => {})
    faux.options().onRegisteredSW?.('/sw.js', { update } as unknown as ServiceWorkerRegistration)

    changerVisibilite('hidden')
    expect(update).not.toHaveBeenCalled()
    changerVisibilite('visible')
    expect(update).toHaveBeenCalledOnce()
  })

  // req: NF-002.Req-3
  it('sans enregistrement (navigateur sans service worker), le retour au premier plan est sans effet', () => {
    const faux = fauxEnregistrement()
    creerMiseAJourServiceWorker(faux.enregistrer)

    faux.options().onRegisteredSW?.('/sw.js', undefined)

    expect(() => changerVisibilite('visible')).not.toThrow()
  })
})
