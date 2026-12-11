---
id: NF-005
title: Export / import JSON de l'historique et des paires perso
category: Technique
priority: Could-Have
complexity: Moyen
status: Livré
depends_on: [F-002, F-003]
---

# NF-005 — Sauvegarde : exporter et importer ses données

## Contexte

- Tout vit dans le `localStorage` de l'appareil : un changement de téléphone ou un effacement
  par le navigateur fait perdre historique, classement et paires perso (`docs/ARCHITECTURE.md`,
  « Risques »).
- Décision (2026-12-04) : un fichier JSON exporté puis importé, **fusionné** avec les données
  présentes (jamais remplacé) ; aucun envoi réseau.

## Objectifs

- ✅ Exporter historique et paires perso dans un fichier
- ✅ Importer ce fichier sur un autre appareil (ou le même), sans doublon
- 🚫 Hors périmètre : synchronisation, sauvegarde automatique, export de la partie en cours ou
  des préférences

## Exigences fonctionnelles

### Req-1 — Export

**Critères d'acceptation**
- Un bouton « Sauvegarde » de l'accueil ouvre l'écran ; « Retour » ramène à l'accueil.
- « Exporter mes données » télécharge `undercover-sauvegarde-<AAAA-MM-JJ>.json` :
  `{ format: "undercover-sauvegarde", version: 1, date, historique, pairesPerso }`.
- Amendement F-024 (2026-12-11) : chaque export (écran Sauvegarde, rappel de l'accueil,
  « Exporter d'abord » de l'historique) mémorise sa date sous `undercover:protection`, hors du
  fichier (format inchangé) ; l'écran affiche au-dessus des boutons l'état de protection
  (dernière sauvegarde, app installée, stockage protégé) - F-024 Req-4.
- Amendement audit UX/UI du 2026-12-10, constat 10 (2026-12-11) : après l'export depuis l'écran
  Sauvegarde, un message `role="status"` dit « Fichier <nom> enregistré dans tes
  téléchargements. » (le téléchargement est souvent discret dans une PWA, invisible sur iOS).

### Req-2 — Import

**Critères d'acceptation**
- « Importer une sauvegarde » (choix d'un fichier `.json`) fusionne : parties ajoutées sans
  doublon d'id, triées par date, 200 au plus (les plus anciennes sortent) ; paires perso ajoutées
  sans doublon d'id, 500 au plus.
- Succès : « Import terminé : <n> partie(s) et <m> paire(s) ajoutée(s). »
- Refus, rien n'est modifié : fichier de plus de 1 Mo, JSON invalide, format ou version inconnus,
  données non conformes (gardes de l'historique et des paires perso) → « Ce fichier n'est pas une
  sauvegarde Undercover valide. »
- Écriture refusée par le stockage : message d'erreur actionnable.
- Amendement F-023 (2026-12-11) : l'export porte les noms réécrits par un renommage ou une fusion
  (format inchangé) ; importer une sauvegarde antérieure ne réimporte pas les parties déjà
  présentes (même id), qui gardent le nouveau nom ; les parties absentes arrivent avec leurs
  anciens noms.

## Exigences non-fonctionnelles

- **Sécurité** : le fichier importé est une donnée non fiable — taille bornée, `JSON.parse` sans
  évaluation, validé par les gardes écrites à la main avant toute écriture ; rendu en texte par
  React (aucun HTML injecté). Aucune donnée ne quitte l'appareil hors du téléchargement voulu.

## Architecture

- Contexte `src/sauvegarde/` : `domain/sauvegarde.ts` (format, lecture validée, fusion, pur) ;
  `application/sauvegarde.ts` (`exporterDonnees`, `importerDonnees` sur les dépôts).
- `ui/ecrans/Sauvegarde.tsx` ; port de téléchargement `ui/telechargement.ts` (Blob + lien).
- Depuis F-024 : l'export est fait par `App` (`exporter`), partagé par l'écran Sauvegarde, le
  rappel de l'accueil et l'historique ; date mémorisée par `memoriserExport` (`src/sauvegarde/`).

## Tests

### Unit / intégration
- [x] Format, lecture validée, fusion bornée : `src/sauvegarde/domain/sauvegarde.test.ts::sauvegarde`
- [x] Export et import sur les dépôts, échec d'écriture : `src/sauvegarde/application/sauvegarde.test.ts::exporter et importer`
- [x] Écran, fichier invalide, trop gros, message de succès : `src/ui/ecrans/Sauvegarde.test.tsx::écran sauvegarde`
- [x] Téléchargement navigateur : `src/ui/telechargement.test.ts::telechargerFichier`

### E2E UI (`/e2e`)
- [x] `e2e/ecrans-hors-partie.spec.ts::sauvegarde exportée puis importée`

Coverage attendue : 80 % des lignes modifiées.
