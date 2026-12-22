-- Persistent per-player rafts and protected random spawn locations in one shared ocean.
USE driftbound;

CREATE TABLE IF NOT EXISTS player_world_state (
  player_id CHAR(36) NOT NULL,
  world_id VARCHAR(64) NOT NULL,
  spawn_x DOUBLE NOT NULL,
  spawn_z DOUBLE NOT NULL,
  raft_x DOUBLE NOT NULL,
  raft_y DOUBLE NOT NULL DEFAULT 0.22,
  raft_z DOUBLE NOT NULL,
  raft_yaw DOUBLE NOT NULL DEFAULT 0,
  player_x DOUBLE NOT NULL,
  player_y DOUBLE NOT NULL DEFAULT 0.545,
  player_z DOUBLE NOT NULL,
  player_yaw DOUBLE NOT NULL DEFAULT 0,
  player_on_raft BOOLEAN NOT NULL DEFAULT TRUE,
  structures_json JSON NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (player_id),
  KEY idx_player_world_spawn (world_id, spawn_x, spawn_z),
  CONSTRAINT fk_player_world_state_player
    FOREIGN KEY (player_id) REFERENCES players(player_id) ON DELETE CASCADE,
  CONSTRAINT fk_player_world_state_world
    FOREIGN KEY (world_id) REFERENCES game_worlds(world_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
