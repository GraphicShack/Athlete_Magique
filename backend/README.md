# Backend - Athlète Magique

Serveur Node.js + Express + Socket.IO + MySQL 8.0 pour jouer en ligne sur `localhost` ou sur le réseau local. Il gère les salons, l'authentification (comptes JWT et sessions invité), les tours, les bots tactiques, les déconnexions et la persistance transactionnelle des parties.

## Lancer en local (`localhost`)

```bash
# 1. À la racine : démarrer MySQL 8.0 local
docker compose up -d

# 2. Dans backend/ : configurer, migrer et démarrer
cd backend
cp .env.example .env      # Sous PowerShell : Copy-Item .env.example .env
npm install
npm run db:setup          # Schéma + 10 personnages + migrations 001..005
npm start                 # ou `npm run dev` pour rechargement automatique
```

Pour exécuter tous les tests (unitaires, bots, Socket.IO et intégration MySQL sur `athlete_magique_test`) :

```bash
npm test
# Ou pour échouer explicitement si MySQL n'est pas joignable :
# PowerShell : $env:REQUIRE_MYSQL_TESTS="true"; npm test
```

Pour l'interface React branchée sur ce serveur : dans `frontend/`, lancer `npm run dev:enligne` (ou `npm run build:enligne` pour que le backend serve aussi l'interface sur `http://localhost:3001`).

## Configuration (`.env`)

Voir `backend/.env.example`.
- `DB_ENABLED=true` : active MySQL (`false` pour repli en mémoire dans les tests).
- `DB_AUTO_MIGRATE=true` : vérifie et applique automatiquement le schéma, le seed et les migrations au démarrage.
- `JWT_SECRET` : secret de signature des jetons JWT.

## Structure

```text
src/
  index.js, application.js      Démarrage, test BD au lancement, assemblage Express & Socket.IO
  config/                       config.js (.env) et database.js (pool mysql2/promise + transactions)
  database/                     initialiserBd.js, migrer.js, executerMigrations.js
  middlewares/                  authMiddleware.js (JWT Bearer + X-Guest-Session)
  routes/                       routesAuth.js, routesHonneur.js, routesHistorique.js
  controllers/                  ControleurAuth.js, ControleurSalon.js, ControleurPartie.js
  services/auth/                ServiceAuth.js (bcrypt + JWT + révocation), ServiceInvite.js
  services/bots/                BotTactique.js, selectionPersonnage.js, heuristiquesPouvoirs.js
  services/salons/              Salon, RegistreSalons, EnregistreurParties (file sérialisée BD)
  services/partie/              Partie, Classement, ServiceChampionnat (barème 3/1, 4/2, 5/3), phases
  sockets/                      brancherSockets.js (handshake auth.jwt/guestSessionId), Sessions, DiffuseurSocket
  contrats/                     MoteurCourse, StrategieBot, DepotParties
  adaptateurs/                  DepotMySQL.js, DepotMemoire.js, MoteurCourseSimulation.js (temporaire P1)
test/
```

## Endpoints REST (`/api`)

- `GET /api/sante` : état serveur + mode BD (`mysql` / `memoire`).
- `POST /api/comptes`, `POST /api/connexion`, `GET /api/profil`, `POST /api/deconnexion`, `POST /api/invites/session`.
- `GET /api/honneur?filtre=tous|comptes|invites` (`vous` calculé pour comptes et invités) et `POST /api/honneur/invite`.
- `GET /api/historique` et `GET /api/historique/:idPartie` (comptes authentifiés via JWT).

## Patrons utilisés

| Patron | Où |
|---|---|
| État | `Partie` et les phases (`PhaseSelection`, `PhaseCourse`, `PhaseFinCourse`) |
| Observateur | `ObservateurSalon`, `DiffuseurSocket`, `EnregistreurParties` |
| Stratégie | `StrategieBot` (`BotTactique`) |
| Fabrique | `FabriqueMoteurCourse` |
| Adaptateur | `MoteurCourseSimulation`, `DepotMySQL` |
| Façade | `Salon` |
| Contrôleur (GRASP) | `ControleurAuth`, `ControleurSalon`, `ControleurPartie` |
| Injection de dépendances | `creerApplication` (permet tests mémoire et tests MySQL réels) |

## Brancher le moteur de jeu (Personne 1)

- Créer une classe héritant de `MoteurCourse` et une fabrique héritant de `FabriqueMoteurCourse` (`src/contrats/`), puis remplacer `FabriqueMoteurSimulation` dans `application.js` et lancer `npm test`.
