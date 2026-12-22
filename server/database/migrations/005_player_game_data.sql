-- All non-world player gameplay data belongs to exactly one player_id.
USE driftbound;

CREATE TABLE IF NOT EXISTS player_game_data (
  player_id CHAR(36) NOT NULL,
  game_data JSON NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (player_id),
  CONSTRAINT fk_player_game_data_player
    FOREIGN KEY (player_id) REFERENCES players(player_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
