# Interface d'Athlète Magique

L'interface est **juste du visuel**. Elle ne calcule aucune règle et ne garde aucune donnée.
Elle affiche ce qu'elle reçoit, et elle dit au serveur sur quoi le joueur a cliqué.

```
logique du jeu ──┐
                 ├──► serveur ◄──► interface
base de données ─┘
```

L'interface parle seulement au serveur. Les 3 sections disent d'où vient l'information.

## Simulation locale et vérifications

Le transport local dans `src/services/serveur/simulation` utilise le paquet voisin
`@athlete-magique/game-engine` (`file:../game-engine`). Après récupération du dépôt,
lancer `npm install` dans `frontend`, puis `npm run dev`.
Les règles passent exclusivement par l'API publique `MoteurJeu`; le simulateur
conserve les états et gère les messages, les délais et les choix des autres joueurs.

- `npm test` : scénarios du moteur et parcours du simulateur sur trois courses à 2, 3 et 4 joueurs.
- `npm run build` : compilation du frontend.
- `/course?joueurs=2` : quatre pions appartenant à deux joueurs.
- `/course?personnage=scientifique` : un personnage précis pour mon premier pion.
- `/course?attente` ou `?attente=bot` : le tour d'un autre joueur.
- `/course?duel` ou `?duel=autre` : un duel produit par des actions légales.
- `/fin-course?course=1` (ou 2, 3), éventuellement avec `&joueurs=2` : une course terminée par le moteur.
- Ajouter `&rapide` pour accélérer les autres joueurs.

Le propriétaire du **Duelliste** décide de déclarer ou de passer un duel.

## Comment elle reçoit

Le serveur parle, l'interface écoute.

| Façon | Pour quoi |
|---|---|
| **En direct** (Socket.IO) | ce qui change pendant qu'on joue : le salon, la sélection, la course, la fin de course |
| **À la demande** (API REST) | ce qu'on lit une fois : le tableau d'honneur, les comptes |

Les règles :

1. **Toujours l'état au complet**, pas juste ce qui a changé. Un message manqué est réparé par le suivant.
2. **À la connexion** (ou reconnexion), le serveur renvoie tout.
3. **`idMoi` est dans `salon:etat`, `selection:etat` et `partie:etat`** : le serveur les envoie donc à chaque joueur séparément.
4. **L'interface anime, elle ne décide pas.** Si un pion passe de 12 à 16, elle le fait avancer ; si le nombre de lancers augmente, elle fait rouler le dé.
5. **Le résultat du dé n'est pas dévoilé** : pendant que mon dé roule, l'ancien écran reste (boutons, journal, pions).
6. **Les bots attendent** entre deux actions, côté serveur, selon `vitesseBots` : environ 3,5 s (`'lente'`), 2 s (`'normale'`) ou 1 s (`'rapide'`).

| Marque | Veut dire |
|---|---|
| Branché | l'interface l'attend déjà du serveur (essayé avec un faux serveur) |
| Serveur prêt | le vrai serveur (`backend/`) le fait déjà ; l'écran ne l'utilise pas encore |
| À faire | pas encore branché (les noms de champs sont proposés) |

---

## 1. Logique du jeu

Tout ce qui se passe pendant une course.

### La course `partie:etat` (branché)

Envoyée après chaque action, au complet.

| Champ | Exemple | À l'écran |
|---|---|---|
| `idMoi` | `'j1'` | qui je suis |
| `idActif` | `'j1:1'` | le pion actif; son propriétaire peut jouer |
| `course` | `{ numero: 1, nombreCourses: 3 }` | « Course 1 sur 3 » |
| `rochers` | `[7, 13, 22]` | les cases Rocher |
| `joueurs` | une liste, dans l'ordre de jeu | les cartes et les pions |
| `tour` | voir plus bas | le panneau du tour |
| `duel` | voir plus bas, ou `null` | la fenêtre du duel |
| `journal` | une liste, du plus ancien au plus récent | le journal |

Chaque entrée de `partie.joueurs` est un **pion**. À deux joueurs, chacun possède
deux pions (`j1:1`, `j1:2`, etc.). À trois ou quatre joueurs, l'ID du pion reste celui
du propriétaire. `idMoi` désigne toujours le propriétaire; comparer ce champ à
`pion.idJoueur` pour reconnaître ses tours, et utiliser l'ID du pion pour les cibles.
Les points et victoires sont partagés par les pions d'un même propriétaire.

Chaque pion de la course :

| Champ | Exemple | À l'écran |
|---|---|---|
| `id` | `'j1:1'` | identifiant du pion |
| `idJoueur` | `'j1'` | propriétaire du pion |
| `numero` | `1` | sa couleur (sa place dans le salon, 1 à 4) |
| `nom` | `'Zoé'` | son nom |
| `bot` | `false` | « (bot) » |
| `idPersonnage` | `'magicien'` | son image, son nom, son pouvoir |
| `position` | `12` | sa case (0 = Départ, plus de 30 = arrivé) |
| `teleportations` | `0` | augmente à chaque téléportation : le pion disparaît et réapparaît, au lieu de marcher |
| `etat` | `'tombe'` | `null`, `'tombe'` (couché) ou `'elimine'` (retiré de la piste) |
| `points` | `3` | ses points |

### Le tour `partie:etat.tour` (branché)

| Champ | Exemple | À l'écran |
|---|---|---|
| `numero` | `5` | change à chaque tour |
| `etape` | `'lancer'` | les étapes 1 à 4 : `'debut'`, `'lancer'`, `'deplacement'`, `'fin'` |
| `de` | `{ valeur: 4, lancers: 1 }` | le dé (`{ valeur: null, lancers: 0 }` avant de lancer) |
| `cases` | `6` | « avancer de 6 », bonus compris (`null` avant) |
| `pouvoirActif` | `true` | montre l'encadré du pouvoir |
| `actions` | `[{ type: 'LANCER' }]` | les boutons, le premier en rouge |

Les actions que le serveur peut permettre :

| `type` | Bouton |
|---|---|
| `COMMENCER` | Commencer le tour |
| `HYPNOTISER` avec `ciblesPossibles` | Téléporter un personnage |
| `PASSER_POUVOIR` | Ne pas l'utiliser |
| `RASSEMBLER` | Rassembler les personnages |
| `LANCER` | Lancer le dé |
| `RELANCER` avec `relance`, `relancesMax` | Relancer le dé (1 sur 2) |
| `GARDER` | Garder le 4 |
| `DOUBLER` | Doubler et trébucher |
| `ECHANGER` avec `ciblesPossibles` | Échanger de place |
| `AVANCER` | Confirmer : avancer de 6 (« Avancer de 6 » si un pouvoir est actif) |
| `FINIR_TOUR` | Fin du tour |

Quand le joueur clique, l'interface envoie `tour:action` avec `{ type }`, ex. `{ type: 'LANCER' }`. Le serveur tire le dé.

Une action avec `ciblesPossibles` (ex. `['j2', 'j3']`, des `id` de joueurs) ouvre une fenêtre pour choisir. L'interface envoie alors `{ type: 'HYPNOTISER', cible: 'j2' }`. Fermer la fenêtre n'envoie rien. S'il n'y a aucune cible possible, le serveur n'envoie pas l'action.

Une action ou une étape inconnue affiche son nom, sans planter.

Prise en charge à l'écran :

| Information | Exemple proposé | |
|---|---|---|
| 2 personnages par joueur, à 2 joueurs | 4 pions (`j1:1`/`j1-1`… avec `idJoueur` + `idMoi`), un total par propriétaire | Branché |

### Le duel `partie:etat.duel` (branché)

`null` s'il n'y a pas de duel. Possible pendant le tour de n'importe qui.

| Champ | Exemple | À l'écran |
|---|---|---|
| `id` | `'d1'` | différent pour chaque duel |
| `idDuelliste` | `'j1'` | celui qui décide |
| `idCible` | `'j2'` | son adversaire |
| `valeurs` | `{ j1: 4, j2: 2 }` | les 2 dés (`null` pendant la question) |
| `gagnant` | `'j1'` | l'`id` du gagnant (`null` pendant la question) |

1. Le serveur envoie le duel avec `valeurs: null` : seul le Duelliste voit la question. Les boutons du tour sont grisés.
2. L'interface envoie `duel:repondre` avec `{ id, accepter: true }` (ou `false`).
3. Si c'est non, le serveur envoie `duel: null`.
4. Si c'est oui, le serveur lance les 2 dés et envoie `valeurs` et `gagnant`, sans bouger les pions. Tout le monde voit les dés.
5. Environ 5 secondes plus tard, il envoie `duel: null`, la nouvelle position du gagnant et l'événement `DUEL` du journal. (`DUEL_DECLARE` ou `DUEL_PASSE` est noté dès la réponse.)

S'il y a plusieurs adversaires possibles, le serveur envoie un duel à la fois.

### Le journal `partie:etat.journal` (branché)

On envoie des données, l'interface écrit la phrase.

| Champ | Exemple | Sert à |
|---|---|---|
| `id` | `'e4'` | |
| `tour` | `4` | « Tour 4 » |
| `course`, `etape` | `1`, `'fin'` | pas affichés pour l'instant |
| `type` | `'TREBUCHE'` | choisir la phrase (liste plus bas) |
| `acteur` | `'j3'` | qui (`null` si c'est la course) |
| `cible` | `'j1'` | l'autre joueur, ou `null` |
| `cause` | `{ genre: 'case', id: 'rocher' }` | « (rocher) » ; aussi `'etoile'`, ou `null` |
| | `{ genre: 'pouvoir', id: 'lievre' }` | « (pouvoir : Lièvre) » |
| `details` | `{ case: 13 }` | les chiffres de la phrase |

<details>
<summary>Les types d'événements et leurs détails</summary>

| `type` | `details` |
|---|---|
| `COURSE_DEBUT`, `COURSE_FIN` | `{ numero }` |
| `TOUR_DEBUT`, `TOUR_FIN`, `RELEVE`, `SAUTE` (le Lièvre seul en tête), `POUVOIR_PASSE`, `HYPNOSE`, `RASSEMBLEMENT`, `ECHANGE_DEMANDE` | `{}` |
| `DE_LANCE`, `DE_GARDE` | `{ valeur }` |
| `DE_RELANCE` | `{ valeur, relance, maximum }` |
| `DEPLACEMENT`, `RECUL` | `{ a, cases }` (`de`, la case de départ, n'est pas affichée) |
| `DEPLACEMENT_DOUBLE` | `{ cases }` |
| `TELEPORTATION` | `{ a }` |
| `TREBUCHE` | `{ case }` |
| `ECHANGE`, `ELIMINE` (avec `cible`) | `{}` |
| `DUEL_DECLARE`, `DUEL_PASSE` (avec `cible`) | `{}` |
| `DUEL` (avec `cible`) | `{ valeurActeur, valeurCible, gagnant }` (`'acteur'` ou `'cible'`) |
| `POINTS` | `{ points, raison }` |
| `ARRIVEE` | `{ rang }` |

Un type inconnu ne fait rien planter.

</details>

### La fin de course `course:fin` (branché)

| Champ | Exemple | À l'écran |
|---|---|---|
| `numero`, `nombreCourses` | `1`, `3` | « Course 1 sur 3 terminée » |
| `joueurs` | une liste de propriétaires, dans l'ordre du classement | le classement général |
| `pions` | les pions de la course terminée | les cartes de résultat, triées par arrivée |
| `ordreChoixIds` | identifiants des propriétaires | ordre conservé pour la prochaine sélection |
| `ordreChoix` | `['Alec', 'Zoé']` | qui choisira en premier (`[]` à la fin) |

À deux joueurs, les propriétaires ont `personnages: ['magicien', 'banana']` et
`idPersonnage: null`. Le classement affiche leurs deux personnages et un seul total.
Les cartes de résultat utilisent `pions`, avec un personnage et une place par pion.
À la troisième course, `gagnants` et `exAequo` proviennent du classement final du moteur.

Chaque joueur de la fin de course :

| Champ | Exemple | À l'écran |
|---|---|---|
| `id`, `nom`, `bot`, `idPersonnage` | comme plus haut | son nom, son personnage |
| `numero` | `2` | sa couleur (sa place dans le salon, 1 à 4) |
| `place` | `1` | 1, 2, ou `null` s'il n'a pas fini |
| `pointsCourse` | `3` | points de sa place, cette course |
| `etoiles` | `1` | points des cases Étoile, cette course |
| `victoires` | `1` | ses 1res places dans la partie |
| `total` | `4` | ses points dans la partie |
| `rang` | `1` | son rang (pareil si égalité) |

---

## 2. Serveur

Qui est là, qui peut faire quoi, et les réponses aux clics.

### Pour se brancher

Côté serveur, permettre l'adresse de l'interface (CORS).

Pour lancer l'interface : `npm install`, puis :

| Commande | Serveur utilisé |
|---|---|
| `npm run dev` | le faux serveur (simulation), pas besoin du backend |
| `npm run dev:enligne` | le vrai serveur (`backend/`, port 3001), ouvert aux autres ordis du réseau |
| `npm run build:enligne` | la version que le backend sert lui-même, pour la présentation (voir `backend/README.md`) |

### La réponse à chaque clic (branché)

Le serveur répond à chaque demande en moins de 5 secondes.

| Réponse | Forme | À l'écran |
|---|---|---|
| accepté | `callback()` | on continue |
| refusé | `callback({ erreur: { code, message } })` | le `message`, tel quel |
| rien | | « Le serveur ne répond pas. » |

### Le salon `salon:etat` (branché)

Envoyé après chaque changement, au complet.

| Champ | Exemple | À l'écran |
|---|---|---|
| `code` | `'KZ4P7Q'` | le code à donner aux amis |
| `placesMax` | `4` | 2, 3 ou 4 places |
| `idMoi` | `'j2'` | qui je suis (différent pour chaque joueur) |
| `idHote` | `'j1'` | l'hôte a plus de boutons |
| `vitesseBots` | `'normale'` | le réglage « Vitesse des bots » : `'lente'`, `'normale'` ou `'rapide'` (l'hôte choisit) |
| `statut` | `'attente'` | la page de tout le monde : `'attente'`, `'selection'`, `'course'` ou `'fin'` |
| `joueurs` | une liste de `{ id, nom, hote, bot, pret }` | les joueurs, « Hôte », « Bot », « Prêt » |

L'interface envoie :

| Envoyé | Données | |
|---|---|---|
| `salon:creer` | `{ pseudo }` | Branché |
| `salon:rejoindre` | `{ code, pseudo }` | Branché |
| `salon:places` | `{ placesMax }` | Branché |
| `salon:vitesse` | `{ vitesse: 'lente' }` | Branché |
| `salon:ajouterBot` | `{}` | Branché |
| `salon:retirer` | `{ idJoueur }` | Branché |
| `salon:lancer` | `{}` | Branché |
| `course:suivante` | `{}` | Branché |
| `salon:pret` | `{ pret: true }` | Serveur prêt (`changerPret`) |
| `salon:quitter` | `{}` | Branché : le lien « Quitter la partie » (sélection, course). L'hôte qui quitte ferme le salon |
| `partie:annuler` | `{}` | Serveur prêt (`annulerPartie`). N'importe qui ; retour à la salle d'attente (statut `'attente'`) |

`salon:etat` peut valoir **`null`** : je ne suis plus dans aucun salon (retiré, j'ai quitté, ou l'hôte est parti).

### La sélection des personnages `selection:etat` (branché)

Envoyée avant chaque course, puis après chaque choix, au complet.
À deux joueurs, chacun choisit deux personnages : `ordreChoix` contient quatre
identifiants en serpent (par exemple `['j2', 'j1', 'j1', 'j2']`). Le moteur fournit
`idChoisit` après chaque choix; l'écran affiche cet ordre complet.

| Champ | Exemple | À l'écran |
|---|---|---|
| `idMoi` | `'j1'` | qui je suis |
| `idChoisit` | `'j2'` | qui choisit maintenant (`null` = tout le monde a choisi) |
| `course` | `{ numero: 1, nombreCourses: 3 }` | « Course 1 sur 3 » |
| `personnagesTires` | `['banana', 'lievre']` | les cartes à choisir (2 de plus que nécessaire) |
| `joueurs` | une liste de `{ id, nom, bot }` | l'ordre de choix |
| `choix` | une liste de `{ idJoueur, idPersonnage }` | « Pris par Angie », ou « Choisi » si c'est moi |

L'interface envoie `selection:choisir` avec `{ idPersonnage }`. Le serveur refuse si ce n'est pas mon tour ou si le personnage est pris.

### Les changements de page (branché)

C'est le `statut` du salon qui décide. Une seule règle : si le statut a une page et que je n'y suis pas, l'interface m'y amène. Un message manqué se répare donc tout seul.

| `statut` | Page | Le serveur envoie juste avant |
|---|---|---|
| `'attente'` | on reste où on est | |
| `'selection'` | choix des personnages | `selection:etat` |
| `'course'` | la course | `partie:etat` |
| `'fin'` | fin de course | `course:fin` |

### Les connexions

| Information | À l'écran | |
|---|---|---|
| je reçois de nouveau l'état au complet | l'écran reprend où j'étais | Branché |
| dire au serveur qui je suis quand je reviens | rien : `serveurEnLigne.js` garde le jeton (`session:jeton`) pis le renvoie tout seul | Branché |
| un joueur est parti | 3 s pour revenir (F5). Après : victoire par forfait si c'était l'hôte ou s'il ne reste qu'un humain (`salon:avis` type `'victoire'`, écran `/forfait`) ; sinon un bot le remplace pour de bon (`deconnecte: true` → « Zoé (bot à sa place) ») | Branché |
| un message pour tout le monde | `salon:avis` : `{ type, message }`, affiché par `BandeauAvis` (en bas, par-dessus toutes les pages ; disparaît après 7 s). `type` : `'depart'`, `'annulee'`, `'ferme'` (salle d'attente fermée), `'retire'`, `'quitte'` ; `'victoire'` (`{ nomParti, gagnants }`) a sa propre page, `/forfait` | Branché |
| la partie est annulée | le statut redevient `'attente'` : il faudrait ramener à la salle d'attente | À faire |
| l'hôte part | pendant la partie : victoire par forfait pour les autres, puis `salon:etat` = `null`. Dans la salle d'attente : `'ferme'` (bandeau rouge) | Branché |

---

## 3. Base de données

Ce qui reste après une partie. L'interface le demande au serveur, jamais directement à la base.

### Le tableau d'honneur `GET /api/honneur?filtre=tous` (branché)

`filtre` : `tous`, `comptes` ou `invites`. Une liste, du meilleur score au moins bon.

| Champ | Exemple | À l'écran |
|---|---|---|
| `id` | `1` | |
| `rang` | `1` | le rang (pareil si égalité, recompté pour chaque filtre) |
| `pseudo` | `'Capucine'` | le nom |
| `type` | `'compte'` | « Compte » ou « Invité » (`'compte'` ou `'invite'`) |
| `score` | `12` | les points |
| `date` | `'2026-10-09T18:00:00Z'` | « 9 oct. » |
| `vous` | `true` | ma ligne en évidence, « (vous) » (calculé via JWT ou `X-Guest-Session`) |

### Les comptes et sessions invités (branché)

| Envoyé | Données | Réponse attendue |
|---|---|---|
| `POST /api/comptes` | `{ pseudo, courriel, motDePasse }` | `{ jeton, id, pseudo, utilisateur }` |
| `POST /api/connexion` | `{ courriel, motDePasse }` | `{ jeton, id, pseudo, utilisateur }` |
| `GET /api/profil` | En-tête `Authorization: Bearer <jwt>` | `{ authentifie, type, utilisateur }` |
| `POST /api/deconnexion` | En-tête `Authorization: Bearer <jwt>` | `{ ok: true, message }` |
| `POST /api/invites/session` | `{ guestSessionId?, pseudo }` | `{ guestSessionId, pseudo, type: 'invite' }` |
| `GET /api/historique` | En-tête `Authorization: Bearer <jwt>` | `{ total, parties }` (affiché sur `/historique`) |
| `POST /api/honneur/invite` | En-tête `X-Guest-Session` + `{ pseudo?, gameId? }` | Entrée confirmée au tableau d'honneur |

### Enregistrer un score

Le serveur enregistre automatiquement la partie, les 3 courses et les scores finaux dans MySQL à la fin de la 3e course (comptes et invités uniquement, jamais les bots). Le pseudo vient du compte connecté, de `salon:creer` ou de `salon:rejoindre`.

### Ce qui n'est pas dans la base

Les 10 personnages (textes et images), la piste et le barème de points sont déjà dans l'interface.
Les personnages sont envoyés par leur id : `banana`, `lievre`, `centaure`, `flipflop`, `hypnotiste`, `partyanimal`, `magicien`, `scientifique`, `bouche`, `duelliste`.

---

Des exemples sont dans `src/data/exemples/`.
