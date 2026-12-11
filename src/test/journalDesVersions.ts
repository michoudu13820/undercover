/**
 * Contrôle de structure de `CHANGELOG.md` (F-025 Req-4) : « Keep a Changelog » 1.1.0 + semver.
 * Renvoie la liste des écarts, vide si le journal est conforme et aligné sur `package.json`.
 */

const SEMVER = /^(\d+)\.(\d+)\.(\d+)$/
const EN_TETE_VERSION = /^## \[(\d+\.\d+\.\d+)\] - (\d{4}-\d{2}-\d{2})$/
const NON_PUBLIE = '## [Non publié]'
const RUBRIQUES = new Set(['Ajouté', 'Modifié', 'Corrigé', 'Supprimé', 'Sécurité'])

interface Section {
  titre: string
  lignes: string[]
}

function sections(texte: string): Section[] {
  const resultat: Section[] = []
  for (const ligne of texte.split(/\r?\n/)) {
    if (ligne.startsWith('## ')) resultat.push({ titre: ligne.trimEnd(), lignes: [] })
    else resultat.at(-1)?.lignes.push(ligne)
  }
  return resultat
}

/** Comparaison semver numérique : négatif si `a` < `b`. */
function comparer(a: string, b: string): number {
  const [pa, pb] = [a, b].map((v) => (SEMVER.exec(v) ?? []).slice(1).map(Number))
  for (let i = 0; i < 3; i++) if (pa[i] !== pb[i]) return pa[i] - pb[i]
  return 0
}

function dateValide(date: string): boolean {
  const instant = new Date(`${date}T00:00:00Z`)
  return !Number.isNaN(instant.getTime()) && instant.toISOString().startsWith(date)
}

/** Écarts du corps d'une section : chaque ligne sous une rubrique connue ; au moins une si publiée. */
function ecartsDuCorps(version: string, lignes: string[], publiee = true): string[] {
  const ecarts: string[] = []
  let rubrique: string | null = null
  let entrees = 0
  for (const ligne of lignes) {
    if (ligne.startsWith('### ')) {
      rubrique = ligne.slice(4).trim()
      if (!RUBRIQUES.has(rubrique)) ecarts.push(`[${version}] : rubrique inconnue « ${rubrique} »`)
    } else if (ligne.startsWith('- ')) {
      if (rubrique === null) ecarts.push(`[${version}] : ligne hors rubrique « ${ligne} »`)
      entrees++
    }
  }
  if (publiee && entrees === 0) ecarts.push(`[${version}] : version publiée sans aucune ligne`)
  return ecarts
}

export function verifierJournal(texte: string, versionPaquet: string): string[] {
  const ecarts: string[] = []
  const toutes = sections(texte)
  const publiees = toutes[0]?.titre === NON_PUBLIE ? toutes.slice(1) : toutes
  if (publiees === toutes) ecarts.push(`la première section doit être « ${NON_PUBLIE} »`)
  else ecarts.push(...ecartsDuCorps('Non publié', toutes[0].lignes, false))

  let precedente: { numero: string; date: string } | null = null
  for (const { titre, lignes } of publiees) {
    const enTete = EN_TETE_VERSION.exec(titre)
    if (!enTete) {
      ecarts.push(
        `en-tête de version mal formé : « ${titre} » (attendu « ## [X.Y.Z] - AAAA-MM-JJ »)`,
      )
      continue
    }
    const [, numero, date] = enTete
    if (!dateValide(date)) ecarts.push(`[${numero}] : date impossible ${date}`)
    if (precedente) {
      if (comparer(numero, precedente.numero) >= 0)
        ecarts.push(`[${numero}] doit être inférieure à [${precedente.numero}] qui la précède`)
      if (date > precedente.date)
        ecarts.push(
          `[${numero}] datée du ${date}, après [${precedente.numero}] du ${precedente.date}`,
        )
    }
    ecarts.push(...ecartsDuCorps(numero, lignes))
    precedente = { numero, date }
  }

  const plusHaute = toutes
    .map((s) => EN_TETE_VERSION.exec(s.titre)?.[1])
    .filter((v): v is string => v !== undefined)
    .sort(comparer)
    .at(-1)
  if (!SEMVER.test(versionPaquet))
    ecarts.push(`version de package.json « ${versionPaquet} » : semver X.Y.Z attendu`)
  else if (plusHaute === undefined) ecarts.push('aucune version publiée dans le journal')
  else if (plusHaute !== versionPaquet)
    ecarts.push(
      `package.json en ${versionPaquet}, mais la plus haute version publiée du journal est ${plusHaute}`,
    )
  return ecarts
}
