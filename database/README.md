# Base de données — Athlète Magique (INF1011)

Ce dossier contient la modélisation, le schéma SQL, les données initiales et les migrations MySQL 8.0 du projet **Athlète Magique**, compatibles à la fois avec un environnement Docker local et avec **DreamHost (Web Hosting Launch)**.

## Structure du dossier

- `schema/01_schema.sql` : Création des 8 tables (`users`, `characters`, `games`, `game_players`, `races`, `race_entries`, `leaderboard_entries`, `race_events`).
- `schema/database_erd.puml` (+ `.svg`, `.png`) : Diagramme Entité-Association.
- `schema/database_uml_classes.puml` (+ `.svg`, `.png`) : Diagramme de classes UML de persistance.
- `seeds/01_characters.sql` : Insertion idempotente des 10 personnages officiels (`frontend/src/data/personnages/personnages.js`).
- `migrations/` : Réservé aux scripts de migration incrémentaux ultérieurs (Phase 2+).

---

## 1. Environnement local reproductible (Docker Compose)

### Démarrer MySQL avec schéma et seed automatiques

À la racine du dépôt `Athlete_Magique/` :

```bash
docker compose up -d
```

Au premier démarrage sur un volume vierge, MySQL 8.0 exécute automatiquement :
1. `database/schema/01_schema.sql`
2. `database/seeds/01_characters.sql`

Les identifiants locaux par défaut correspondent à `backend/.env.example` :
- `DB_HOST=127.0.0.1`
- `DB_PORT=3306`
- `DB_NAME=athlete_magique`
- `DB_USER=athlete_user`
- `DB_PASSWORD=athlete_local_pass`

### Démarrer aussi phpMyAdmin (optionnel)

Pour disposer de la même interface d'administration que sur DreamHost :

```bash
docker compose --profile tools up -d
```

phpMyAdmin devient accessible sur `http://localhost:8080`.

### Vérifier le contenu chargé

```bash
docker compose exec mysql mysql -u athlete_user -pathlete_local_pass -D athlete_magique -e "SHOW TABLES; SELECT id, name, initials, power_timing FROM characters;"
```

### Réinitialiser complètement la BD locale

```bash
docker compose down -v
docker compose up -d
```

### Alternative sans Docker (MySQL CLI local)

Si vous utilisez un serveur MySQL 8.0 installé nativement :

```bash
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS athlete_magique CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -u athlete_user -p athlete_magique < database/schema/01_schema.sql
mysql -u athlete_user -p athlete_magique < database/seeds/01_characters.sql
```

---

## 2. Déploiement sur DreamHost (Web Hosting Launch)

`01_schema.sql` et `01_characters.sql` respectent les contraintes de l'hébergement mutualisé DreamHost :
- Aucun `CREATE DATABASE` ni `USE` dans les scripts SQL.
- Aucun `TRIGGER`, `PROCEDURE`, `FUNCTION`, `EVENT` ni `DEFINER`.
- Moteur `InnoDB` et encodage `utf8mb4` / `utf8mb4_unicode_ci` sur l'ensemble des 8 tables.

### Procédure pas-à-pas dans le panneau DreamHost

1. **Créer la base de données MySQL dédiée**
   - Ouvrir **MySQL Databases** dans le panneau DreamHost.
   - Créer une base dédiée (ex. `athlete_magique_prod`) et noter son **Hostname** (ex. `mysql.votredomaine.com`).
2. **Créer un utilisateur MySQL restreint**
   - Dans la même section, créer un utilisateur dédié avec un mot de passe robuste généré aléatoirement.
   - Ne lui accorder des droits **que sur cette base dédiée** (ne pas lui donner accès aux autres bases du compte).
3. **Importer le schéma et le seed via phpMyAdmin**
   - Ouvrir **phpMyAdmin** depuis DreamHost et sélectionner la base créée à l'étape 1 dans le menu de gauche.
   - Onglet **Importer** → sélectionner `database/schema/01_schema.sql` → exécuter.
   - Onglet **Importer** → sélectionner `database/seeds/01_characters.sql` → exécuter.
   - Vérifier que les 8 tables existent et que `characters` contient exactement 10 lignes.
4. **Configurer l'accès distant (*Allowable Hosts*)**
   - Dans la configuration de l'utilisateur MySQL sur DreamHost, ajouter les adresses/plages autorisées dans **Allowable Hosts** pour le backend hébergé sur **Render** ou **Railway** (ainsi que votre IP de développement si vous testez à distance).
5. **Configurer les variables d'environnement du backend**
   - Copier `backend/.env.example` vers `backend/.env` en local (ou renseigner les variables dans Render/Railway) avec les identifiants DreamHost et un `JWT_SECRET` unique.

---

## 3. Résumé des 8 tables et cas critiques couverts

| Table | Rôle |
| :--- | :--- |
| `users` | Comptes enregistrés (`username`, `email`, `password_hash`). |
| `characters` | Référentiel des 10 personnages officiels et du moment de leur pouvoir. |
| `games` | Parties multijoueurs (`room_code`, `status`, `bot_speed`, `current_race_number`, `end_reason`). |
| `game_players` | Participants d'une partie (`account`, `guest`, `bot`), cumul `total_points`, `first_place_count`, `final_rank`, `is_winner`. |
| `races` | Courses `1..3` d'une partie (`rock_tiles`, `drawn_characters`, `ended_by_elimination`). |
| `race_entries` | Pions engagés dans une course (`pawn_slot` `1..2`, `final_position` `0..31`, `pawn_status`, `finish_place`, `race_points`, `star_points`). |
| `leaderboard_entries` | Entrées du tableau d'honneur pour comptes et invités uniquement (jamais de bots). |
| `race_events` | Journal chronologique des événements d'une course (`sequence_number`, `turn_number`, `event_type`, `details`). |

### Cas critiques vérifiés

1. **Mode 2 joueurs (2 personnages par joueur)** : la clé unique `uq_race_entries_player_slot (race_id, game_player_id, pawn_slot)` avec `pawn_slot` ∈ `{1, 2}` permet à un même `game_player` de contrôler 2 pions distincts sur une course (4 pions au total).
2. **Fin de course B.O.U.C.H.E.** : `races.ended_by_elimination = TRUE` marque une fin par élimination ; `uq_race_entries_race_finish_place (race_id, finish_place)` autorise plusieurs `NULL` en InnoDB afin qu'aucune 2e place ne soit attribuée, et `star_points` est remis à `0` sur le pion éliminé.
3. **Bris d'égalité et ex-aequo** : `game_players.first_place_count` conserve le nombre de 1res places ; `final_rank` n'est pas unique et `is_winner` peut être `TRUE` pour plusieurs joueurs en cas d'égalité parfaite.
4. **Invités sans compte** : `games.host_user_id`, `game_players.user_id` et `leaderboard_entries.user_id` acceptent `NULL` ; les invités sont identifiés par `player_type = 'guest'` / `entry_type = 'guest'` et un `guest_session_id` temporaire.

---

## 4. Régénération des diagrammes UML

Les fichiers `.puml` utilisent **PlantUML** (`database/schema/database_erd.puml` et `database/schema/database_uml_classes.puml`) et sont exportés en `.svg` et `.png` dans `database/schema/`. Si vous modifiez un `.puml`, exportez de nouveau les 4 images SVG/PNG avant de commiter.
