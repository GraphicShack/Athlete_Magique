# Base de données — Athlète Magique (INF1011)

Ce dossier contient le schéma MySQL 8.0, les données initiales, les diagrammes UML (11 tables) et les scripts de migrations incrémentaux pour exécution en local (`localhost`).

## Structure du dossier

- `schema/01_schema.sql` : Création des 8 tables cœur (`users`, `characters`, `games`, `game_players`, `races`, `race_entries`, `leaderboard_entries`, `race_events`).
- `schema/database_erd.puml` (+ `.svg`, `.png`) : Diagramme Entité-Association complet (8 tables cœur + 3 tables de migrations).
- `schema/database_uml_classes.puml` (+ `.svg`, `.png`) : Diagramme de classes UML de persistance complet (11 classes + énumérations).
- `seeds/01_characters.sql` : Insertion idempotente des 10 personnages officiels (`frontend/src/data/personnages/personnages.js`).
- `migrations/` : Scripts de migration incrémentaux exécutés dans l'ordre numérique par `backend/src/database/migrer.js` :
  - `001_schema_migrations.sql` : table `schema_migrations` (version, nom, checksum SHA-256).
  - `002_auth_sessions_and_revoked_tokens.sql` : tables `guest_sessions` et `revoked_tokens` (Phase 2).
  - `003_game_lifecycle_and_championship.sql` : colonnes `member_key`, `star_points_total` (`game_players`) et `winner_entry_id` (`races`) (Phase 3).
  - `004_leaderboard_and_history_indexes.sql` : colonne `is_manual_guest_submission` (`leaderboard_entries`) et index de performance pour le classement et l'historique (Phase 3).
  - `005_bot_telemetry_and_abandoned_tracking.sql` : colonne `bot_strategy` (`game_players`) et colonnes `abandoned_at`, `abandoned_reason_detail` (`games`) (Phase 4).

---

## 1. Environnement local reproductible (Docker Compose)

### Démarrer MySQL en local (`localhost:3306`)

À la racine `Athlete_Magique/` :

```bash
docker compose up -d
```

*(Optionnel, avec phpMyAdmin sur `http://localhost:8080` :)*

```bash
docker compose --profile tools up -d
```

Identifiants locaux par défaut (alignés sur `backend/.env.example`) :

- `DB_HOST=127.0.0.1`
- `DB_PORT=3306`
- `DB_NAME=athlete_magique`
- `DB_USER=athlete_user`
- `DB_PASSWORD=athlete_local_pass`

### Initialiser le schéma, le seed et les migrations

Dans `backend/` (recommandé, fonctionne aussi sur un lecteur virtuel Windows comme Google Drive) :

```bash
cd backend
npm run db:setup      # Exécute 01_schema.sql, 01_characters.sql et les migrations 001..005
npm run db:migrate    # Applique uniquement les migrations en attente (idempotent)
```

### Vérifier le contenu chargé

```bash
docker compose exec -T mysql mysql -u athlete_user -pathlete_local_pass -D athlete_magique -e "SHOW TABLES; SELECT id, name, initials, power_timing FROM characters; SELECT version, name, applied_at FROM schema_migrations ORDER BY version;"
```

### Réinitialiser complètement la BD locale

```bash
docker compose down -v
docker compose up -d
cd backend && npm run db:setup
```

---

## 2. Portabilité MySQL 8.0 et cas critiques couverts

Tous les scripts SQL respectent les règles suivantes :

- Aucun `CREATE DATABASE` ni `USE` dans les scripts SQL.
- Aucun `TRIGGER`, `PROCEDURE`, `FUNCTION`, `EVENT` ni `DEFINER`.
- Moteur `InnoDB` et encodage `utf8mb4` / `utf8mb4_unicode_ci` sur toutes les tables.

### Cas critiques vérifiés

1. **Mode 2 joueurs (2 personnages par joueur)** : la clé unique `uq_race_entries_player_slot (race_id, game_player_id, pawn_slot)` avec `pawn_slot` ∈ `{1, 2}` permet à un même `game_player` de contrôler 2 pions distincts sur une course (4 pions au total).
2. **Fin de course B.O.U.C.H.E.** : `races.ended_by_elimination = TRUE` marque une fin par élimination ; `uq_race_entries_race_finish_place (race_id, finish_place)` autorise plusieurs `NULL` en InnoDB afin qu'aucune 2e place ne soit attribuée, et `star_points` est remis à `0` sur le pion éliminé.
3. **Bris d'égalité et ex-aequo** : `game_players.first_place_count` conserve le nombre de 1res places ; `final_rank` n'est pas unique et `is_winner` peut valoir `TRUE` pour plusieurs joueurs en cas d'égalité parfaite.
4. **Invités sans compte** : `games.host_user_id`, `game_players.user_id` et `leaderboard_entries.user_id` acceptent `NULL` ; les invités utilisent `guest_sessions` et `guest_session_id` sans créer de ligne dans `users`.
5. **Journalisation & sécurité JWT** : `race_events` conserve la chronologie des tours et `revoked_tokens` permet d'invalider un JWT lors de `POST /api/deconnexion`.

---

## 3. Régénération des diagrammes UML

Les fichiers `.puml` utilisent **PlantUML** (`database/schema/database_erd.puml` et `database/schema/database_uml_classes.puml`) et sont exportés en `.svg` et `.png` dans `database/schema/`. Si vous modifiez un `.puml`, exportez de nouveau les 4 images SVG/PNG avant de commiter.
