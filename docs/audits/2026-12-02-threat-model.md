# Modèle de menaces - Undercover (toute l'architecture)

Date : 2026-12-02 · Source : `docs/ARCHITECTURE.md` · Méthode : STRIDE par flux franchissant une
frontière. Spec et code non modifiés : les critères ci-dessous sont **proposés** à `/product-spec`.

## Carte

- **Acteurs** : groupe de joueurs partageant un téléphone (aucun compte, aucun rôle
  d'administration) ; Netlify (hébergeur statique) ; registre npm (au build).
- **Composants** : PWA React (domaine pur + UI), service worker (Workbox).
- **Stockages** : localStorage de l'origine (`undercover:*` : partie en cours, historique, liste de
  joueurs, paires perso) ; cache du service worker (app shell, banque de mots).

| Flux | De → vers | Frontière de confiance |
|---|---|---|
| F1 | Netlify → navigateur (HTML/JS, service worker, banque de mots) | Réseau → appareil |
| F2 | Joueur → application (noms, paires perso, votes, devinette) | Saisie libre → code |
| F3 | Application ↔ localStorage | Code → stockage modifiable (utilisateur, extensions) |
| F4 | Joueur A ↔ joueur B via l'écran partagé | Confidentialité du mot entre joueurs |
| F5 | Registre npm → build | Chaîne d'approvisionnement |

Carte validée par l'utilisateur le 2026-12-02.

## Menaces

| ID | Flux | STRIDE | Menace | Proba | Impact | Décision | Critère d'acceptation proposé |
|---|---|---|---|---|---|---|---|
| TM-01 | F4 | I | Un joueur voit le mot d'un autre : mot resté affiché, retour arrière, rechargement pendant la révélation | Élevée | Élevé (partie gâchée) | Atténuer | Given le joueur i a révélé son mot, When l'app est rechargée ou rouverte, Then l'écran affiche la carte du joueur i **masquée** et le mot n'est pas présent dans le DOM |
| TM-02 | F4 | I | Le mot reste visible dans l'aperçu du sélecteur d'applications ou en revenant sur l'app | Moyenne | Élevé | Atténuer | Given un mot révélé, When la page passe en arrière-plan (`visibilitychange` → hidden), Then le mot est masqué automatiquement |
| TM-03 | F4 | S | Un joueur ouvre la carte d'un autre (usurpation à la distribution) | Moyenne | Moyen | Atténuer | Given c'est au tour du joueur « Alice », When on touche sa carte, Then une fenêtre « Je confirme, je suis bien Alice » propose OUI / NON ; OUI révèle le mot, NON referme sans rien révéler ni changer de tour. **Révisé le 2026-12-03 (décision utilisateur)** : à la distribution, le joueur choisit une carte sans confirmation - risque accepté ; la confirmation reste exigée pour revoir son mot en cours de partie (F-001 Req-13) |
| TM-04 | F4 | R | Contestation d'un vote ou d'un résultat après coup | Faible | Faible | Atténuer | Given une partie terminée, When on ouvre son résultat dans l'historique, Then il liste chaque élimination par tour (joueur, rôle révélé) et le camp gagnant |
| TM-05 | F4 | E | Un joueur agit au-delà de son rôle | - | - | Sans objet | Aucun privilège ni rôle d'administration : tous les joueurs ont les mêmes droits par conception |
| TM-06 | F4 | D | Blocage de la partie (vote impossible) | Faible | Moyen | Atténuer | Renvoyé à la spec : règle d'égalité au vote (décision reportée de l'architecture) ; aucun état de la machine sans transition de sortie |
| TM-07 | F2 | T | Injection HTML/script via un nom de joueur ou une paire perso (XSS) | Faible | Moyen | Atténuer | Given un joueur nommé `<img src=x onerror=alert(1)>`, When il est affiché partout (liste, distribution, vote, historique, classement), Then le texte apparaît littéralement et aucun script ne s'exécute ; aucun `dangerouslySetInnerHTML` dans `src/` |
| TM-08 | F2 | D | Saisie démesurée (nom de 10 000 caractères, centaines de joueurs) | Faible | Faible | Atténuer | Given la saisie d'un nom, When il dépasse 20 caractères ou est vide/en double après normalisation (espaces, casse), Then il est refusé avec un message i18n ; nombre de joueurs borné (bornes fixées par la spec) ; paire perso : 2 mots non vides, distincts, ≤ 30 caractères |
| TM-09 | F2 | S, R, E | - | - | - | Sans objet | Pas d'identité ni de privilège à usurper ou élever via la saisie |
| TM-10 | F2 | I | - | - | - | Sans objet | La saisie ne fait que remplir l'état local |
| TM-11 | F3 | T | Donnée stockée corrompue, altérée à la main ou d'un ancien schéma | Moyenne | Élevé (app inutilisable) | Atténuer | Given une valeur `undercover:*` illisible ou non conforme au schéma, When l'app démarre, Then elle reste utilisable, la valeur est déplacée sous `undercover:corrompu:<clé>:<horodatage>`, et une erreur est journalisée (opération, clé, cause) |
| TM-12 | F3 | D | Quota localStorage dépassé (historique trop gros) | Faible | Moyen | Atténuer | Given l'historique a atteint sa taille maximale, When une partie se termine, Then la plus ancienne est supprimée ; Given `QuotaExceededError` à l'écriture, Then un message actionnable s'affiche et la partie en cours n'est pas perdue en mémoire |
| TM-13 | F3 | I | Triche : lecture des rôles et mots via les outils développeur | Moyenne | Faible | **Accepter** | - |
| TM-14 | F3 | I | Lecture des prénoms par une extension ou un autre site | Faible | Faible | Atténuer | Données sous la seule origine de l'app ; aucun script tiers (voir TM-17) |
| TM-15 | F3 | S, R, E | - | - | - | Sans objet | Stockage mono-utilisateur, sans identité ni droits |
| TM-16 | F1 | T | Code servi altéré en transit, ou service worker malveillant installé | Faible | Élevé | Atténuer | HTTPS uniquement (Netlify, redirection HTTP→HTTPS) ; Given la réponse de `/`, Then elle porte `Content-Security-Policy` (`default-src 'self'`, sans `unsafe-eval`), `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy` restrictive (`netlify.toml`) |
| TM-17 | F1 | I | Fuite des prénoms vers un tiers (analytics, polices CDN, publicité) | Faible | Moyen | Atténuer | Given l'app en cours d'utilisation, Then aucune requête réseau ne part vers une autre origine que la sienne (CSP `connect-src 'self'`, polices et icônes embarquées) |
| TM-18 | F1 | D | Mise à jour du service worker qui recharge l'app en pleine partie, ou version cassée bloquée en cache | Moyenne | Moyen | Atténuer | Given une nouvelle version disponible pendant une partie, Then l'app ne recharge pas ; elle l'applique d'elle-même seulement sur l'accueil (révisé le 2026-12-03, décision utilisateur, F-005 : plus d'invite « Mettre à jour ») ; `sw.js` servi avec `Cache-Control: no-cache` (`netlify.toml`) |
| TM-19 | F1 | S, R, E | - | - | - | Sans objet / transféré | Authenticité du domaine assurée par le certificat TLS de Netlify (transféré à l'hébergeur) ; aucune action attribuable ni privilège |
| TM-20 | F5 | T | Dépendance npm compromise ou vulnérable embarquée dans le build | Faible | Élevé | Atténuer | Lockfile commité, installation par `npm ci` ; `npm audit --audit-level=high` sans constat dans la CI ; toute dépendance nouvelle validée avant ajout (principe d'`AGENTS.md`) |
| TM-21 | F5 | S, R, I, D, E | - | - | - | Sans objet | Pas de secret au build (site statique), pas de publication de paquet |

## Acceptées

| Menace | Raison | Validée par |
|---|---|---|
| TM-13 Triche via les outils développeur (lecture du stockage local) | Jeu entre amis sans enjeu ; une protection côté client serait contournable de toute façon | Utilisateur, 2026-12-02 |

## Hypothèses à confirmer

- Netlify force HTTPS (option « Force HTTPS » activée par défaut) : à vérifier au premier
  déploiement (`/deploy-audit`).
- Les bornes exactes (nombre de joueurs, taille de l'historique) sont fixées par `/product-spec` ;
  les valeurs citées ici (20 et 30 caractères, 200 parties) sont des propositions.

## Non vérifié

- Comportement de Safari iOS sur l'effacement du stockage et sur les aperçus du sélecteur
  d'applications (TM-02) : à vérifier sur appareil réel.

---
Score : sans objet (modélisation, pas d'audit noté) · 21 lignes : 14 atténuées, 1 acceptée, 6 sans objet ·
Prochaine étape : reporter les critères dans la spec via `/product-spec`.
