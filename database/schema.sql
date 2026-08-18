-- ============================================================================
-- CampusCast - Reliable Emergency Alert & Acknowledgement System
-- MySQL Schema Specification
-- Engine: InnoDB | Charset: utf8mb4 | Collation: utf8mb4_unicode_ci
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `campuscast`
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE `campuscast`;

-- Disable Foreign Key checks during schema creation / drop
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS `connections`;
DROP TABLE IF EXISTS `alert_delivery`;
DROP TABLE IF EXISTS `alerts`;
DROP TABLE IF EXISTS `users`;

SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================================
-- 1. USERS TABLE
-- Stores accounts (Administrators & Students), metadata (Dept/Year), and password hashes
-- ============================================================================
CREATE TABLE `users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `username` VARCHAR(50) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL COMMENT 'Bcrypt hash with cost factor >= 10',
  `name` VARCHAR(100) NOT NULL,
  `role` ENUM('ADMIN', 'STUDENT') NOT NULL DEFAULT 'STUDENT',
  `department` VARCHAR(100) NULL DEFAULT NULL COMMENT 'Null for Admin accounts',
  `year` TINYINT UNSIGNED NULL DEFAULT NULL COMMENT 'Academic year (1, 2, 3, 4)',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_users_username` (`username`),
  INDEX `idx_users_role` (`role`),
  INDEX `idx_users_dept_year` (`department`, `year`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 2. ALERTS TABLE
-- Stores emergency/important alerts created by administrators with targeting rules
-- ============================================================================
CREATE TABLE `alerts` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `title` VARCHAR(150) NOT NULL,
  `message` TEXT NOT NULL,
  `priority` ENUM('EMERGENCY', 'IMPORTANT', 'NORMAL') NOT NULL DEFAULT 'NORMAL',
  `target_type` ENUM('ALL', 'DEPARTMENT', 'YEAR', 'DEPT_YEAR') NOT NULL DEFAULT 'ALL',
  `target_dept` VARCHAR(100) NULL DEFAULT NULL,
  `target_year` TINYINT UNSIGNED NULL DEFAULT NULL,
  `created_by` INT UNSIGNED NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_alerts_created_by`
    FOREIGN KEY (`created_by`) REFERENCES `users` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX `idx_alerts_created_by` (`created_by`),
  INDEX `idx_alerts_priority` (`priority`),
  INDEX `idx_alerts_target` (`target_type`, `target_dept`, `target_year`),
  INDEX `idx_alerts_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 3. ALERT_DELIVERY TABLE
-- Tracks individual student delivery and explicit acknowledgement status per alert
-- ============================================================================
CREATE TABLE `alert_delivery` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `alert_id` INT UNSIGNED NOT NULL,
  `user_id` INT UNSIGNED NOT NULL,
  `status` ENUM('PENDING', 'DELIVERED', 'ACKNOWLEDGED') NOT NULL DEFAULT 'PENDING',
  `delivered_at` DATETIME NULL DEFAULT NULL,
  `acknowledged_at` DATETIME NULL DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_alert_user` (`alert_id`, `user_id`),
  CONSTRAINT `fk_delivery_alert`
    FOREIGN KEY (`alert_id`) REFERENCES `alerts` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_delivery_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX `idx_delivery_status` (`status`),
  INDEX `idx_delivery_user_status` (`user_id`, `status`),
  INDEX `idx_delivery_alert_status` (`alert_id`, `status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 4. CONNECTIONS TABLE
-- Audit log recording active and historical WebSocket client connections & 4-tuples
-- ============================================================================
CREATE TABLE `connections` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NOT NULL,
  `socket_id` VARCHAR(100) NOT NULL,
  `ip_address` VARCHAR(45) NOT NULL COMMENT 'Client IP (IPv4 / IPv6 format)',
  `port` INT UNSIGNED NOT NULL COMMENT 'Dynamic client ephemeral port',
  `status` ENUM('ACTIVE', 'CLOSED') NOT NULL DEFAULT 'ACTIVE',
  `connected_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `disconnected_at` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_connections_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX `idx_connections_user_status` (`user_id`, `status`),
  INDEX `idx_connections_socket_id` (`socket_id`),
  INDEX `idx_connections_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
