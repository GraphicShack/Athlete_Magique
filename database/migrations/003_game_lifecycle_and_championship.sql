-- ============================================================================
-- Migration 003 (Phase 3) : Cycle de vie des 3 courses et championnat
--   - Ajoute member_key et star_points_total sur game_players
--   - Ajoute winner_entry_id (FK -> race_entries) sur races
-- ============================================================================

SET NAMES utf8mb4;

ALTER TABLE game_players
  ADD COLUMN member_key VARCHAR(32) NULL AFTER guest_session_id,
  ADD COLUMN star_points_total SMALLINT UNSIGNED NOT NULL DEFAULT 0 AFTER total_points,
  ADD KEY idx_game_players_game_member (game_id, member_key);

ALTER TABLE races
  ADD COLUMN winner_entry_id BIGINT UNSIGNED NULL AFTER total_turns,
  ADD KEY idx_races_winner_entry (winner_entry_id),
  ADD CONSTRAINT fk_races_winner_entry
    FOREIGN KEY (winner_entry_id) REFERENCES race_entries (id)
    ON DELETE SET NULL
    ON UPDATE RESTRICT;
