-- ============================================================================
-- Migration 005 (Phase 4) : Traçabilité de stratégie bot et suivi des abandons
-- ============================================================================

SET NAMES utf8mb4;

ALTER TABLE game_players
  ADD COLUMN bot_strategy VARCHAR(32) NULL AFTER replaced_by_bot;

ALTER TABLE games
  ADD COLUMN abandoned_at DATETIME NULL AFTER finished_at,
  ADD COLUMN abandoned_reason_detail VARCHAR(120) NULL AFTER abandoned_at;
