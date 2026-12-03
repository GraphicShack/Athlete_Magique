-- ============================================================================
-- Athlète Magique (INF1011) — Schéma de base de données MySQL 8.0
-- Compatibilité : DreamHost (Web Hosting Launch) et MySQL 8.0 local
--   - Aucun CREATE DATABASE ni USE (sélectionné via phpMyAdmin ou la connexion)
--   - Aucun TRIGGER, PROCEDURE, FUNCTION, EVENT ni DEFINER
--   - Aucun DEFAULT (JSON_OBJECT()) ni CHECK sur une colonne FK SET NULL / CASCADE
--   - Moteur InnoDB et encodage utf8mb4 / utf8mb4_unicode_ci sur toutes les tables
-- ============================================================================

SET NAMES utf8mb4;
SET time_zone = '+00:00';

-- ----------------------------------------------------------------------------
-- 1. users : Comptes utilisateurs enregistrés
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  username VARCHAR(32) NOT NULL,
  email VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  last_login_at DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_username (username),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 2. characters : Référentiel des 10 personnages officiels
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS characters (
  id VARCHAR(32) NOT NULL,
  name VARCHAR(60) NOT NULL,
  initials CHAR(2) NOT NULL,
  power_description TEXT NOT NULL,
  power_timing ENUM(
    'passive',
    'turn_start',
    'dice_roll',
    'movement',
    'stop_on_tile',
    'shared_tile'
  ) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_characters_name (name),
  UNIQUE KEY uq_characters_initials (initials)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 3. games : Parties / salons multijoueurs (championnat de 3 courses)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS games (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  room_code CHAR(6) NOT NULL,
  -- NULL si l'hôte joue en mode invité ou si son compte a été supprimé
  host_user_id BIGINT UNSIGNED NULL,
  status ENUM('waiting', 'in_progress', 'finished', 'abandoned') NOT NULL DEFAULT 'waiting',
  max_players TINYINT UNSIGNED NOT NULL DEFAULT 4,
  bot_speed ENUM('lente', 'normale', 'rapide') NOT NULL DEFAULT 'normale',
  total_races TINYINT UNSIGNED NOT NULL DEFAULT 3,
  current_race_number TINYINT UNSIGNED NOT NULL DEFAULT 0,
  end_reason ENUM('completed', 'forfeit', 'cancelled', 'host_left') NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  started_at DATETIME NULL,
  finished_at DATETIME NULL,
  PRIMARY KEY (id),
  KEY idx_games_room_code (room_code),
  KEY idx_games_status (status),
  KEY idx_games_host_user (host_user_id),
  KEY idx_games_finished_at (finished_at),
  CONSTRAINT chk_games_max_players CHECK (max_players BETWEEN 2 AND 4),
  CONSTRAINT chk_games_total_races CHECK (total_races BETWEEN 1 AND 10),
  CONSTRAINT chk_games_current_race CHECK (current_race_number <= 10),
  CONSTRAINT fk_games_host_user
    FOREIGN KEY (host_user_id) REFERENCES users (id)
    ON DELETE SET NULL
    ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 4. game_players : Participants d'une partie (comptes, invités et bots)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS game_players (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  game_id BIGINT UNSIGNED NOT NULL,
  -- NULL pour les joueurs invités ('guest') et virtuels ('bot')
  user_id BIGINT UNSIGNED NULL,
  player_type ENUM('account', 'guest', 'bot') NOT NULL,
  display_name VARCHAR(50) NOT NULL,
  -- Jeton de session temporaire permettant de rattacher un invité sans compte
  guest_session_id VARCHAR(64) NULL,
  slot_number TINYINT UNSIGNED NOT NULL,
  is_host BOOLEAN NOT NULL DEFAULT FALSE,
  replaced_by_bot BOOLEAN NOT NULL DEFAULT FALSE,
  total_points SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  -- Compteur de 1res places sur les 3 courses pour le bris d'égalité officiel
  first_place_count TINYINT UNSIGNED NOT NULL DEFAULT 0,
  -- Non unique pour autoriser les ex-aequo (même final_rank et is_winner = TRUE)
  final_rank TINYINT UNSIGNED NULL,
  is_winner BOOLEAN NOT NULL DEFAULT FALSE,
  joined_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  left_at DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_game_players_game_slot (game_id, slot_number),
  KEY idx_game_players_user (user_id),
  KEY idx_game_players_guest_session (guest_session_id),
  KEY idx_game_players_ranking (game_id, total_points DESC, first_place_count DESC),
  CONSTRAINT chk_game_players_slot CHECK (slot_number BETWEEN 1 AND 4),
  CONSTRAINT chk_game_players_rank CHECK (final_rank IS NULL OR final_rank BETWEEN 1 AND 4),
  CONSTRAINT fk_game_players_game
    FOREIGN KEY (game_id) REFERENCES games (id)
    ON DELETE CASCADE
    ON UPDATE RESTRICT,
  CONSTRAINT fk_game_players_user
    FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE SET NULL
    ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 5. races : Les courses d'une partie (1 à 3)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS races (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  game_id BIGINT UNSIGNED NOT NULL,
  race_number TINYINT UNSIGNED NOT NULL,
  status ENUM('selection', 'in_progress', 'finished', 'abandoned') NOT NULL DEFAULT 'selection',
  rock_tiles JSON NOT NULL,
  drawn_characters JSON NULL,
  -- TRUE si la course s'est terminée par élimination (B.O.U.C.H.E.) sans 2e place
  ended_by_elimination BOOLEAN NOT NULL DEFAULT FALSE,
  total_turns SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  started_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  finished_at DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_races_game_number (game_id, race_number),
  KEY idx_races_status (status),
  CONSTRAINT chk_races_number CHECK (race_number BETWEEN 1 AND 3),
  CONSTRAINT fk_races_game
    FOREIGN KEY (game_id) REFERENCES games (id)
    ON DELETE CASCADE
    ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 6. race_entries : Pions engagés dans une course
--    (En mode 2 joueurs, chaque game_player possède 2 lignes : pawn_slot 1 et 2)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS race_entries (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  race_id BIGINT UNSIGNED NOT NULL,
  game_player_id BIGINT UNSIGNED NOT NULL,
  character_id VARCHAR(32) NOT NULL,
  pawn_slot TINYINT UNSIGNED NOT NULL DEFAULT 1,
  pawn_number TINYINT UNSIGNED NOT NULL,
  draft_order TINYINT UNSIGNED NOT NULL,
  turn_order TINYINT UNSIGNED NOT NULL,
  -- 0 = Départ, 1..30 = Cases de piste, 31 = Ligne d'arrivée franchie
  final_position TINYINT UNSIGNED NOT NULL DEFAULT 0,
  pawn_status ENUM('standing', 'tripped', 'eliminated', 'finished') NOT NULL DEFAULT 'standing',
  -- Au plus un 1er et au plus un 2e par course ; plusieurs NULL autorisés (cas B.O.U.C.H.E.)
  finish_place TINYINT UNSIGNED NULL,
  race_points TINYINT UNSIGNED NOT NULL DEFAULT 0,
  -- Remis à 0 si le pion est éliminé par B.O.U.C.H.E. durant cette course
  star_points TINYINT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_race_entries_player_slot (race_id, game_player_id, pawn_slot),
  UNIQUE KEY uq_race_entries_race_character (race_id, character_id),
  UNIQUE KEY uq_race_entries_race_pawn_number (race_id, pawn_number),
  UNIQUE KEY uq_race_entries_race_turn_order (race_id, turn_order),
  UNIQUE KEY uq_race_entries_race_finish_place (race_id, finish_place),
  KEY idx_race_entries_game_player (game_player_id),
  KEY idx_race_entries_character (character_id),
  CONSTRAINT chk_race_entries_pawn_slot CHECK (pawn_slot BETWEEN 1 AND 2),
  CONSTRAINT chk_race_entries_pawn_number CHECK (pawn_number BETWEEN 1 AND 4),
  CONSTRAINT chk_race_entries_draft_order CHECK (draft_order BETWEEN 1 AND 4),
  CONSTRAINT chk_race_entries_turn_order CHECK (turn_order BETWEEN 1 AND 4),
  CONSTRAINT chk_race_entries_position CHECK (final_position BETWEEN 0 AND 31),
  CONSTRAINT chk_race_entries_finish_place CHECK (finish_place IS NULL OR finish_place BETWEEN 1 AND 2),
  CONSTRAINT fk_race_entries_race
    FOREIGN KEY (race_id) REFERENCES races (id)
    ON DELETE CASCADE
    ON UPDATE RESTRICT,
  CONSTRAINT fk_race_entries_game_player
    FOREIGN KEY (game_player_id) REFERENCES game_players (id)
    ON DELETE CASCADE
    ON UPDATE RESTRICT,
  CONSTRAINT fk_race_entries_character
    FOREIGN KEY (character_id) REFERENCES characters (id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 7. leaderboard_entries : Tableau d'honneur (comptes et invités uniquement)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS leaderboard_entries (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  game_id BIGINT UNSIGNED NULL,
  game_player_id BIGINT UNSIGNED NULL,
  -- NULL pour les invités ('guest')
  user_id BIGINT UNSIGNED NULL,
  guest_session_id VARCHAR(64) NULL,
  display_name VARCHAR(50) NOT NULL,
  entry_type ENUM('account', 'guest') NOT NULL,
  score SMALLINT UNSIGNED NOT NULL,
  first_place_count TINYINT UNSIGNED NOT NULL DEFAULT 0,
  achieved_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_leaderboard_game_player (game_player_id),
  KEY idx_leaderboard_type_score (entry_type, score DESC, first_place_count DESC, achieved_at DESC),
  KEY idx_leaderboard_score (score DESC, first_place_count DESC, achieved_at DESC),
  KEY idx_leaderboard_user (user_id),
  KEY idx_leaderboard_guest_session (guest_session_id),
  CONSTRAINT fk_leaderboard_game
    FOREIGN KEY (game_id) REFERENCES games (id)
    ON DELETE SET NULL
    ON UPDATE RESTRICT,
  CONSTRAINT fk_leaderboard_game_player
    FOREIGN KEY (game_player_id) REFERENCES game_players (id)
    ON DELETE SET NULL
    ON UPDATE RESTRICT,
  CONSTRAINT fk_leaderboard_user
    FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE SET NULL
    ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 8. race_events : Journal chronologique des événements d'une course
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS race_events (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  race_id BIGINT UNSIGNED NOT NULL,
  sequence_number INT UNSIGNED NOT NULL,
  turn_number SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  turn_step ENUM('debut', 'lancer', 'deplacement', 'fin') NULL,
  event_type VARCHAR(40) NOT NULL,
  actor_entry_id BIGINT UNSIGNED NULL,
  target_entry_id BIGINT UNSIGNED NULL,
  cause_kind ENUM('de', 'pouvoir', 'case') NULL,
  cause_ref VARCHAR(32) NULL,
  details JSON NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_race_events_race_seq (race_id, sequence_number),
  KEY idx_race_events_race_turn (race_id, turn_number, sequence_number),
  KEY idx_race_events_type (event_type),
  KEY idx_race_events_actor (actor_entry_id),
  KEY idx_race_events_target (target_entry_id),
  CONSTRAINT fk_race_events_race
    FOREIGN KEY (race_id) REFERENCES races (id)
    ON DELETE CASCADE
    ON UPDATE RESTRICT,
  CONSTRAINT fk_race_events_actor
    FOREIGN KEY (actor_entry_id) REFERENCES race_entries (id)
    ON DELETE SET NULL
    ON UPDATE RESTRICT,
  CONSTRAINT fk_race_events_target
    FOREIGN KEY (target_entry_id) REFERENCES race_entries (id)
    ON DELETE SET NULL
    ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
