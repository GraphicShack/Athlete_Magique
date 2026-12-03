# Backend - Athlète Magique

Serveur Node.js + Socket.IO pour jouer en ligne. Il gère les salons, les tours, les bots et les déconnexions.
Il connait pas les règles d'une course : il les demande au moteur de jeu (personne 1).

## Lancer

```bash
cd backend
npm install
npm start        # ou npm run dev pour redémarrer quand on modifie
npm test
```

Pour l'interface branchée sur le serveur : dans `frontend`, `npm run dev:enligne`.
(`npm run dev` utilise encore le faux serveur.)

## Jouer sur plusieurs ordis

Un seul ordi roule le serveur, les autres ont juste besoin d'un navigateur.

```bash
cd frontend && npm run build:enligne
cd ../backend && npm start
```

Le serveur affiche l'adresse à donner aux autres (ex. `http://192.168.6.77:3001`).

- Les ordis doivent être sur le même Wi-Fi (eduroam bloque souvent, prendre le partage de connexion d'un cell)
- Windows : accepter Node.js dans le pare-feu, réseau en mode « Privé »
- Chaque onglet = un joueur, donc on peut tester à 2 sur le même ordi

### Lien fixe

L'adresse change selon le réseau. Pour avoir toujours le même lien :

- **ngrok** : compte gratuit, on a un domaine fixe (ex. `abc123.ngrok-free.dev`). Après `npm start` :
  `ngrok http --url=abc123.ngrok-free.dev 3001`. La 1re fois il faut cliquer « Visit Site ».
- **Render** : héberge le serveur en ligne. Build : `cd frontend && npm ci && npm run build:enligne && cd ../backend && npm ci`,
  start : `cd backend && npm start`. Le plan gratuit s'endort après 15 min, l'ouvrir un peu avant la présentation.

Réglages (port, délai, CORS) : voir `.env.example`.

## Structure

```
src/
  index.js, application.js   démarrage, c'est là qu'on choisit les classes à utiliser
  sockets/                   Socket.IO : messages, sessions (reconnexion), envoi aux joueurs
  controllers/               valident les demandes pis les passent au salon
  services/salons/           Salon, joueurs, départs
  services/partie/           Partie de 3 courses, sélection, classement, phases
  contrats/                  interfaces pour brancher le travail des autres
  adaptateurs/               versions temporaires (moteur, bot, scores)
test/
```

Une demande passe par : socket → contrôleur → Salon → Partie → phase → moteur.

## Patrons utilisés

| Patron | Où |
|---|---|
| État | `Partie` et les phases (sélection, course, fin de course) |
| Observateur | `ObservateurSalon`, `DiffuseurSocket`, `EnregistreurParties` |
| Stratégie | `StrategieBot` |
| Fabrique | `FabriqueMoteurCourse` |
| Adaptateur | `MoteurCourseSimulation` |
| Façade | `Salon` |
| Contrôleur (GRASP) | `ControleurSalon`, `ControleurPartie` |
| Injection de dépendances | `creerApplication` (les tests donnent une fausse horloge) |

## Brancher votre partie

- **Personne 1 (moteur)** : faire une classe qui hérite de `MoteurCourse` et une fabrique qui hérite de
  `FabriqueMoteurCourse` (`src/contrats/`). La remplacer dans `application.js`, puis `npm test`.
  Le moteur temporaire dans `adaptateurs/` peut servir d'exemple.
- **Personne 4 (bots, BD)** : hériter de `StrategieBot` et de `DepotParties`, puis les donner à `creerApplication`.
  Le classement des 3 courses est dans `services/partie/Classement.js`.

## Règles des départs

- « Quitter la partie » : on part tout de suite
- Connexion coupée : 3 s pour revenir (le temps d'un F5)
- Si c'est l'hôte qui part, ou s'il reste juste un humain : victoire par forfait pour ceux qui restent
- À 3-4 humains, celui qui part est remplacé par un bot pour le reste de la partie
- Dans la salle d'attente : si l'hôte part, le salon ferme
- N'importe qui du salon peut lancer, retirer un joueur, passer à la course suivante ou annuler

## Temporaire

`adaptateurs/MoteurCourseSimulation.js` + `moteurTemporaire/`, `BotSimple.js` et `DepotMemoire.js` sont là en attendant
le vrai moteur, les bots pis la BD. Les scores en mémoire sont perdus quand le serveur redémarre.
