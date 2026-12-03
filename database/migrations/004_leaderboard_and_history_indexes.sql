-- ============================================================================
-- Migration 004 (Phase 3) : Index d'historique et soumission invité manuelle
-- ============================================================================

SET NAMES utf8mb4;

ALTER TABLE leaderboard_entries
  ADD COLUMN is_manual_guest_submission BOOLEAN NOT NULL DEFAULT FALSE AFTER first_place_count;

ALTER TABLE game_players
  ADD KEY idx_game_players_user_history (user_id, game_id DESC);

ALTER TABLE games
  ADD KEY idx_games_status_finished (status, finished_at DESC);
