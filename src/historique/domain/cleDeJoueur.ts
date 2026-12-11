/**
 * Même joueur d'une partie à l'autre : même nom, sans casse ni accents, espaces normalisés
 * (F-001 Req-1). Seule implémentation, partagée par la partie (unicité des noms), le classement,
 * le bilan, les statistiques et le renommage (ADR 003).
 */
export function cleDeJoueur(nom: string): string {
  return nom.trim().replace(/\s+/g, ' ').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}
