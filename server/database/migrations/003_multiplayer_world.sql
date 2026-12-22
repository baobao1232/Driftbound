-- Realtime presence is ephemeral; durable world/player state is added in the next persistence migration.
-- This migration reserves a shared world identifier for all authenticated players.
CREATE TABLE IF NOT EXISTS game_worlds (
  world_id VARCHAR(64) NOT NULL,
  world_name VARCHAR(100) NOT NULL DEFAULT 'Driftbound World',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (world_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO game_worlds (world_id, world_name)
VALUES ('driftbound-public-1', 'Driftbound Public World');
