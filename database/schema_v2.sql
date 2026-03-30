-- Parking Management System schema migration (v2)
-- Compatible with MySQL 8.0 (avoids `ADD COLUMN IF NOT EXISTS` syntax).
--
-- Run inside the DB:
--   USE parking_system;
--   SOURCE C:/Users/FAHIZA/OneDrive/Desktop/software/parking-system/database/schema_v2.sql;

-- 1) User accounts table (for user portal login)
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password VARCHAR(100) NOT NULL
);

INSERT IGNORE INTO users(username, password) VALUES ('user', 'user123');

-- Helper pattern:
--   SET @exists := (SELECT COUNT(*) FROM information_schema.columns ...);
--   SET @sql := IF(@exists=0, 'ALTER TABLE ...', 'SELECT 1');
--   PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- 2) Add slot sizing column to slots
SET @exists := (
  SELECT COUNT(*)
  FROM information_schema.columns
  WHERE table_schema = DATABASE()
    AND table_name = 'slots'
    AND column_name = 'size'
);
SET @sql := IF(
  @exists = 0,
  "ALTER TABLE slots ADD COLUMN size ENUM('S','M','L') NOT NULL DEFAULT 'M'",
  "SELECT 1"
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- 3) Add vehicle fields to vehicles
SET @exists := (
  SELECT COUNT(*)
  FROM information_schema.columns
  WHERE table_schema = DATABASE()
    AND table_name = 'vehicles'
    AND column_name = 'vehicle_type'
);
SET @sql := IF(
  @exists = 0,
  "ALTER TABLE vehicles ADD COLUMN vehicle_type VARCHAR(30) NOT NULL DEFAULT 'Car'",
  "SELECT 1"
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @exists := (
  SELECT COUNT(*)
  FROM information_schema.columns
  WHERE table_schema = DATABASE()
    AND table_name = 'vehicles'
    AND column_name = 'vehicle_size'
);
SET @sql := IF(
  @exists = 0,
  "ALTER TABLE vehicles ADD COLUMN vehicle_size ENUM('S','M','L') NOT NULL DEFAULT 'M'",
  "SELECT 1"
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @exists := (
  SELECT COUNT(*)
  FROM information_schema.columns
  WHERE table_schema = DATABASE()
    AND table_name = 'vehicles'
    AND column_name = 'expected_hours'
);
SET @sql := IF(
  @exists = 0,
  "ALTER TABLE vehicles ADD COLUMN expected_hours INT NOT NULL DEFAULT 1",
  "SELECT 1"
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @exists := (
  SELECT COUNT(*)
  FROM information_schema.columns
  WHERE table_schema = DATABASE()
    AND table_name = 'vehicles'
    AND column_name = 'expected_exit_time'
);
SET @sql := IF(
  @exists = 0,
  "ALTER TABLE vehicles ADD COLUMN expected_exit_time DATETIME NULL",
  "SELECT 1"
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @exists := (
  SELECT COUNT(*)
  FROM information_schema.columns
  WHERE table_schema = DATABASE()
    AND table_name = 'vehicles'
    AND column_name = 'payment_status'
);
SET @sql := IF(
  @exists = 0,
  "ALTER TABLE vehicles ADD COLUMN payment_status ENUM('pending','paid') NOT NULL DEFAULT 'pending'",
  "SELECT 1"
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @exists := (
  SELECT COUNT(*)
  FROM information_schema.columns
  WHERE table_schema = DATABASE()
    AND table_name = 'vehicles'
    AND column_name = 'amount_due'
);
SET @sql := IF(
  @exists = 0,
  "ALTER TABLE vehicles ADD COLUMN amount_due DECIMAL(10,2) NOT NULL DEFAULT 0",
  "SELECT 1"
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @exists := (
  SELECT COUNT(*)
  FROM information_schema.columns
  WHERE table_schema = DATABASE()
    AND table_name = 'vehicles'
    AND column_name = 'amount_paid'
);
SET @sql := IF(
  @exists = 0,
  "ALTER TABLE vehicles ADD COLUMN amount_paid DECIMAL(10,2) NOT NULL DEFAULT 0",
  "SELECT 1"
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- 4) Backfill expected_exit_time for older rows (safe if already filled)
UPDATE vehicles
SET expected_exit_time = COALESCE(expected_exit_time, DATE_ADD(entry_time, INTERVAL expected_hours HOUR));

-- 5) Only mark older sessions as paid if they already have an exit_time or fee
UPDATE vehicles
SET payment_status = 'paid',
    amount_due = COALESCE(amount_due, COALESCE(fee, 0)),
    amount_paid = COALESCE(amount_paid, COALESCE(fee, 0))
WHERE payment_status = 'pending' AND (fee IS NOT NULL OR exit_time IS NOT NULL);

-- 6) Make expected_exit_time NOT NULL (only if it is currently nullable)
SET @is_nullable := (
  SELECT is_nullable
  FROM information_schema.columns
  WHERE table_schema = DATABASE()
    AND table_name = 'vehicles'
    AND column_name = 'expected_exit_time'
  LIMIT 1
);
SET @sql := IF(
  @is_nullable = 'YES',
  "ALTER TABLE vehicles MODIFY COLUMN expected_exit_time DATETIME NOT NULL",
  "SELECT 1"
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

