/** Port de téléchargement d'un fichier (NF-005) : faux en test. */
export type Telecharger = (nom: string, contenu: string) => void

/** Téléchargement navigateur : Blob JSON, lien temporaire cliqué puis retiré, URL libérée. */
export const telechargerFichier: Telecharger = (nom, contenu) => {
  const url = URL.createObjectURL(new Blob([contenu], { type: 'application/json' }))
  const lien = document.createElement('a')
  lien.href = url
  lien.download = nom
  document.body.append(lien)
  lien.click()
  lien.remove()
  URL.revokeObjectURL(url)
}
