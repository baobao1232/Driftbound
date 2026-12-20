-- Refresh-token sessions. Tokens are stored only as SHA-256 hashes.
USE driftbound;

CREATE TABLE IF NOT EXISTS refresh_sessions (
  session_id CHAR(36) NOT NULL,
  account_id CHAR(36) NOT NULL,
  token_hash CHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  revoked_at DATETIME NULL DEFAULT NULL,
  replaced_by_session_id CHAR(36) NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (session_id),
  UNIQUE KEY uq_refresh_sessions_token_hash (token_hash),
  KEY idx_refresh_sessions_account (account_id),
  KEY idx_refresh_sessions_expiry (expires_at),
  CONSTRAINT fk_refresh_sessions_account
    FOREIGN KEY (account_id) REFERENCES accounts(account_id)
    ON DELETE CASCADE,
  CONSTRAINT fk_refresh_sessions_replacement
    FOREIGN KEY (replaced_by_session_id) REFERENCES refresh_sessions(session_id)
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
