# Athlète Magique — Jeu multijoueur en ligne (INF1011)

Application web multijoueur (2 à 4 joueurs) en temps réel inspirée d'**Athlète Magique**, développée dans le cadre du cours **INF1011 — Génie Logiciel (UQTR)** et conçue pour fonctionner en local (`localhost`).

---

## Architecture du dépôt

```text
Athlete_Magique/
├── package.json              # Commandes de tests unitaires
├── docker-compose.yml        # Environnement MySQL 8.0 + phpMyAdmin (optionnel) sur localhost
├── database/
│   ├── schema/               # 01_schema.sql (8 tables cœur) + diagrammes PlantUML (.puml/.svg/.png)
│   ├── seeds/                # 01_characters.sql (10 personnages officiels)
│   └── migrations/           # 5 scripts de migration incrémentaux (001 à 005)
├── backend/                  # Serveur Node.js + Express + Socket.IO + MySQL + Bots
├── frontend/                 # Interface React + Vite + styled-components
└── game-engine/              # Moteur de jeu et règles des courses
```

- **Diagrammes de persistance (11 tables) :**
  - Entité-Association : [`database/schema/database_erd.svg`](database/schema/database_erd.svg) ([source `.puml`](database/schema/database_erd.puml))
  - Diagramme de classes UML : [`database/schema/database_uml_classes.svg`](database/schema/database_uml_classes.svg) ([source `.puml`](database/schema/database_uml_classes.puml))

---

## Démarrage complet en local (`localhost`)

### Prérequis
- **Node.js** `>= 20.12` et **npm**
- **Docker Desktop** (pour MySQL 8.0 local) — *ou un serveur MySQL 8.0 local*

> **Note Windows / Google Drive :** Si le dépôt est dans un lecteur virtuel (ex. `G:\My Drive\...`), Docker Desktop peut ne pas monter correctement les fichiers SQL individuels au premier démarrage. Le backend et le script `npm run db:setup` appliquent automatiquement `01_schema.sql`, `01_characters.sql` et les migrations `001..005` par connexion TCP (`127.0.0.1:3306`).

### 1. Démarrer MySQL 8.0 local
À la racine `Athlete_Magique/` :

```bash
docker compose up -d
```

*(Optionnel, avec phpMyAdmin sur `http://localhost:8080` :)*

```bash
docker compose --profile tools up -d
```

### 2. Configurer et initialiser la base de données et le backend (`http://localhost:3001`)

```bash
cd backend
cp .env.example .env      # Sous PowerShell : Copy-Item .env.example .env
npm install
npm run db:setup          # Crée les tables, insère les 10 personnages et applique les migrations 001..005
npm start                 # Démarre le serveur avec MySQL, Auth JWT, Historique et BotTactique
```

> **Mode mémoire sans Docker :** Pour lancer le serveur sans MySQL local, définir `DB_ENABLED=false` dans `backend/.env` (ou en variable d'environnement) : le backend bascule automatiquement sur `DepotMemoire`, `ServiceAuthMemoire` et `ServiceInviteMemoire` tout en conservant `BotTactique` et toutes les routes `/api/*`.

### 3. Démarrer le frontend (`http://localhost:5173`)

Dans un second terminal :

```bash
cd frontend
npm install
npm run dev:enligne
```

*(Alternative tout-en-un sur le port `3001` : `cd frontend && npm run build:enligne`, puis `cd ../backend && npm start` et ouvrir `http://localhost:3001`.)*

---

## Base de données MySQL & Migrations

### Tables principales (`01_schema.sql` + `01_characters.sql`)
1. `users` : comptes enregistrés (`username`, `email`, `password_hash`, `last_login_at`).
2. `characters` : référentiel des 10 personnages officiels (`banana`, `lievre`, `centaure`, `flipflop`, `hypnotiste`, `partyanimal`, `magicien`, `scientifique`, `bouche`, `duelliste`).
3. `games` : parties/salons (`room_code`, `status`, `bot_speed`, `current_race_number`, `end_reason`).
4. `game_players` : participants (`account`, `guest`, `bot`), cumul des points, `first_place_count`, `final_rank`, `is_winner`.
5. `races` : courses 1 à 3 (`rock_tiles`, `drawn_characters`, `ended_by_elimination`, `total_turns`).
6. `race_entries` : pions engagés (`pawn_slot` 1..2 pour le mode 2 joueurs, `final_position` 0..31, `pawn_status`, `finish_place`, `race_points`, `star_points`).
7. `leaderboard_entries` : tableau d'honneur (comptes et invités uniquement, jamais de bots).
8. `race_events` : journal chronologique complet de chaque course.

### Migrations incrémentales (`database/migrations/`)
| Script | Phase | Rôle |
| :--- | :--- | :--- |
| `001_schema_migrations.sql` | Phase 2 | Crée la table `schema_migrations` (version, nom, checksum SHA-256). |
| `002_auth_sessions_and_revoked_tokens.sql` | Phase 2 | Ajoute `guest_sessions` (sessions invité persistantes) et `revoked_tokens` (révocation JWT à la déconnexion). |
| `003_game_lifecycle_and_championship.sql` | Phase 3 | Ajoute `member_key` et `star_points_total` sur `game_players`, ainsi que `winner_entry_id` sur `races`. |
| `004_leaderboard_and_history_indexes.sql` | Phase 3 | Ajoute `is_manual_guest_submission` sur `leaderboard_entries` et des index pour l'historique et le classement. |
| `005_bot_telemetry_and_abandoned_tracking.sql` | Phase 4 | Ajoute `bot_strategy` sur `game_players` et le suivi des abandons (`abandoned_at`, `abandoned_reason_detail`) sur `games`. |

Commandes disponibles dans `backend/` :
- `npm run db:init` : charge `01_schema.sql` et `01_characters.sql`.
- `npm run db:migrate` : applique uniquement les migrations non encore enregistrées dans `schema_migrations`.
- `npm run db:setup` : exécute `db:init` puis les migrations.

---

## API REST & Socket.IO

### Endpoints REST (`/api`)
| Méthode & Route | Auth | Description |
| :--- | :--- | :--- |
| `GET /api/sante` | Publique | Vérifie l'état du serveur et le mode de persistance (`mysql` ou `memoire`). |
| `POST /api/comptes` | Publique | Inscription (`{ pseudo, courriel, motDePasse }`) → `{ jeton, utilisateur }`. |
| `POST /api/connexion` | Publique | Connexion (`{ courriel, motDePasse }`) → `{ jeton, utilisateur }`. |
| `GET /api/profil` | Optionnelle | Retourne le profil du compte (JWT), de la session invité (`X-Guest-Session`) ou anonyme. |
| `POST /api/deconnexion` | Optionnelle | Révoque le JWT courant dans `revoked_tokens`. |
| `POST /api/invites/session` | Publique | Crée ou met à jour une session invité (`guest_sessions`) sans toucher `users`. |
| `GET /api/honneur?filtre=...` | Optionnelle | Tableau d'honneur (`tous` \| `comptes` \| `invites`), calcul dynamique du `rang` et indicateur `vous`. |
| `POST /api/honneur/invite` | Invité (`X-Guest-Session`) | Enregistrement/renommage explicite du score vérifié d'un invité en fin de partie. |
| `GET /api/historique` | Compte (JWT requis) | Liste paginée des parties passées de l'utilisateur connecté. |
| `GET /api/historique/:idPartie` | Compte (JWT requis) | Détail complet d'une partie (courses, pions, personnages et journal). |

### Événements Socket.IO principaux
- **Client → Serveur :** `salon:creer`, `salon:rejoindre`, `salon:places`, `salon:vitesse`, `salon:ajouterBot`, `salon:retirer`, `salon:pret`, `salon:lancer`, `salon:quitter`, `selection:choisir`, `tour:action`, `duel:repondre`, `course:suivante`, `partie:annuler`, `session:authentifier`.
- **Serveur → Client :** `session:jeton`, `salon:etat`, `selection:etat`, `partie:etat`, `course:fin`, `salon:avis`.
- **Handshake :** `{ jeton, jwt, guestSessionId }`.

---

## Module Bots (`BotTactique`)

Implémenté dans `backend/src/services/bots/` (`BotTactique.js`, `selectionPersonnage.js`, `heuristiquesPouvoirs.js`) :
- **Sélection automatique :** évalue les personnages disponibles, privilégie les sprinters en course 3, et choisit des duos complémentaires en mode 2 joueurs.
- **Décisions pour les 10 pouvoirs :** *Magicien* (relance/garde selon cases Étoile, Rocher, Arrivée et B.O.U.C.H.E.), *Scientifique Fusé* (doubler/garder avec évitement de B.O.U.C.H.E.), *Flip Flop* (échange avec le rival en tête, jamais son allié), *Hypnotiste* (téléportation du rival en avance avec protection anti-suicide sur B.O.U.C.H.E.), *Duelliste* (acceptation tactique sauf case Rocher ou B.O.U.C.H.E.), *Party Animal*, *Lièvre*, *Centaure*, *Banana*, *B.O.U.C.H.E.*.
- **Vitesse configurable (`VitesseBots.jsx`) :** `lente` (3500 ms), `normale` (2000 ms), `rapide` (1000 ms).

---

## Tests unitaires

Lancez les trois suites depuis la racine du dépôt. Elles ont été vérifiées avec Node.js 24 et npm 11.
Les tests utilisent des données locales ou simulées. Vous pouvez laisser Docker,
MySQL et le serveur de jeu arrêtés.

### Première installation

Installez les dépendances du backend et du frontend après le clonage ou après
une modification de leurs fichiers `package-lock.json`.

```bash
npm --prefix backend ci
npm --prefix frontend ci
```

La racine et le moteur de jeu ne nécessitent aucune installation supplémentaire.

### Exécution

```bash
npm test
```

La commande exécute le backend, puis le moteur de jeu, puis le frontend.
Elle s’arrête à la première suite en échec et renvoie un code de sortie non nul.

Pour exécuter une seule suite depuis la racine, utilisez la commande correspondante.

| Module | Commande |
| --- | --- |
| Backend | `npm run test:backend` |
| Moteur de jeu | `npm run test:engine` |
| Frontend | `npm run test:frontend` |

Vous pouvez aussi lancer `npm test` dans le dossier du module concerné.

### Couverture du backend (facultatif)

Depuis le dossier `backend/`, mesurez la couverture des fichiers JavaScript de `src/`
avec la commande suivante.

```bash
npx c8@10 --all --include="src/**/*.js" node --test "test/*.test.js"
```

Consultez également [`database/README.md`](database/README.md), [`backend/README.md`](backend/README.md) et [`frontend/README.md`](frontend/README.md).
