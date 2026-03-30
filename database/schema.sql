-- Parking Management System schema (MySQL)
-- Create DB first:
--   CREATE DATABASE parking_system;
--   USE parking_system;

DROP TABLE IF EXISTS vehicles;
DROP TABLE IF EXISTS slots;
DROP TABLE IF EXISTS admins;

CREATE TABLE admins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password VARCHAR(100) NOT NULL
);

CREATE TABLE slots (
  slot_id INT AUTO_INCREMENT PRIMARY KEY,
  status ENUM('available','occupied') NOT NULL DEFAULT 'available'
);

CREATE TABLE vehicles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  vehicle_number VARCHAR(20) NOT NULL,
  driver_name VARCHAR(100) NOT NULL,
  slot_number INT NOT NULL,
  entry_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  exit_time DATETIME NULL,
  fee DECIMAL(10,2) NULL,
  CONSTRAINT fk_vehicle_slot FOREIGN KEY (slot_number) REFERENCES slots(slot_id)
);

CREATE INDEX idx_vehicles_vehicle_number ON vehicles(vehicle_number);
CREATE INDEX idx_vehicles_exit_time ON vehicles(exit_time);

-- Seed one admin user (demo default). Change it.
INSERT INTO admins(username, password) VALUES ('admin', 'admin123');

-- Seed some initial slots (optional)
INSERT INTO slots(status) VALUES ('available'),('available'),('available'),('available'),('available');

