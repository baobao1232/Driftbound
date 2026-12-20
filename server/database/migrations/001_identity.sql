-- Driftbound identity foundation
-- Run this file once in phpMyAdmin after selecting the driftbound database.

CREATE DATABASE IF NOT EXISTS driftbound
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE driftbound;

CREATE TABLE IF NOT EXISTS accounts (
  account_id CHAR(36) NOT NULL,
  email VARCHAR(254) NOT NULL,
  username VARCHAR(32) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  status ENUM('active', 'locked', 'pending_verification') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  last_login_at TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (account_id),
  UNIQUE KEY uq_accounts_email (email),
  UNIQUE KEY uq_accounts_username (username),
  KEY idx_accounts_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS players (
  player_id CHAR(36) NOT NULL,
  account_id CHAR(36) NOT NULL,
  display_name VARCHAR(32) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (player_id),
  UNIQUE KEY uq_players_account (account_id),
  CONSTRAINT fk_players_account
    FOREIGN KEY (account_id) REFERENCES accounts(account_id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
