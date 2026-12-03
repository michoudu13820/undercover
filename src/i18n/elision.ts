/** « de » élidé devant une voyelle ou un h (FR) : « d’Alice », « de Bruno ». */
export function deNom(nom: string): string {
  return /^[aeiouyh]/i.test(nom.normalize('NFD')) ? `d’${nom}` : `de ${nom}`
}
