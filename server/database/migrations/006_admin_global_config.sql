-- Global editor configuration shared by every player.
USE driftbound;

ALTER TABLE accounts
  ADD COLUMN role ENUM('player','admin') NOT NULL DEFAULT 'player';

CREATE TABLE IF NOT EXISTS global_game_config (
  config_key VARCHAR(64) NOT NULL,
  config_data JSON NOT NULL,
  updated_by CHAR(36) NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (config_key),
  CONSTRAINT fk_global_game_config_account
    FOREIGN KEY (updated_by) REFERENCES accounts(account_id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO global_game_config (config_key, config_data)
VALUES
 ('build_editor', JSON_OBJECT('version', 1, 'builds', JSON_OBJECT())),
 ('asset_editor', JSON_OBJECT('version', 1, 'assets', JSON_OBJECT())),
 ('island_generator', JSON_OBJECT());
