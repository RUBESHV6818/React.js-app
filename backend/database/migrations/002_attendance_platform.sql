-- Run once against the existing Northstar CRUD database.
-- Existing accounts are promoted to admins to preserve the current sign-in.
CREATE TABLE IF NOT EXISTS offices (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  office_name VARCHAR(120) NOT NULL,
  address VARCHAR(500) NOT NULL,
  latitude DECIMAL(10,7) NOT NULL,
  longitude DECIMAL(10,7) NOT NULL,
  geofence_radius INT UNSIGNED NOT NULL DEFAULT 150,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_offices_active (is_active)
) ENGINE=InnoDB;

ALTER TABLE users ADD COLUMN employee_id VARCHAR(40) NULL;
ALTER TABLE users ADD COLUMN phone VARCHAR(40) NULL;
ALTER TABLE users ADD COLUMN department VARCHAR(100) NULL;
ALTER TABLE users ADD COLUMN designation VARCHAR(120) NULL;
ALTER TABLE users ADD COLUMN role VARCHAR(20) NOT NULL DEFAULT 'employee';
ALTER TABLE users ADD COLUMN office_id BIGINT UNSIGNED NULL;
ALTER TABLE users ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1;
ALTER TABLE users ADD UNIQUE KEY uq_users_employee_id (employee_id);
ALTER TABLE users ADD INDEX idx_users_role_active (role, is_active);
ALTER TABLE users ADD INDEX idx_users_office (office_id);
ALTER TABLE users ADD CONSTRAINT fk_users_office FOREIGN KEY (office_id) REFERENCES offices(id) ON DELETE SET NULL;

UPDATE users SET role = 'admin';

CREATE TABLE IF NOT EXISTS attendance (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  office_id BIGINT UNSIGNED NOT NULL,
  attendance_date DATE NOT NULL,
  check_in DATETIME NOT NULL,
  check_out DATETIME NULL,
  check_in_latitude DECIMAL(10,7) NOT NULL,
  check_in_longitude DECIMAL(10,7) NOT NULL,
  check_in_accuracy DECIMAL(8,2) NOT NULL,
  check_in_distance_meters DECIMAL(9,2) NOT NULL,
  geofence_radius_meters INT UNSIGNED NOT NULL,
  check_out_latitude DECIMAL(10,7) NULL,
  check_out_longitude DECIMAL(10,7) NULL,
  check_out_accuracy DECIMAL(8,2) NULL,
  check_out_distance_meters DECIMAL(9,2) NULL,
  total_working_minutes INT UNSIGNED NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'present',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_attendance_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT,
  CONSTRAINT fk_attendance_office FOREIGN KEY (office_id) REFERENCES offices(id) ON DELETE RESTRICT,
  UNIQUE KEY uq_attendance_employee_day (user_id, attendance_date),
  INDEX idx_attendance_date (attendance_date),
  INDEX idx_attendance_office_date (office_id, attendance_date),
  INDEX idx_attendance_open (user_id, check_out)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS attendance_audit_logs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  attendance_id BIGINT UNSIGNED NULL,
  entity_type VARCHAR(32) NOT NULL,
  entity_id BIGINT UNSIGNED NOT NULL,
  admin_user_id BIGINT UNSIGNED NOT NULL,
  action VARCHAR(48) NOT NULL,
  previous_values JSON NULL,
  updated_values JSON NULL,
  reason VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_audit_attendance FOREIGN KEY (attendance_id) REFERENCES attendance(id) ON DELETE RESTRICT,
  CONSTRAINT fk_audit_admin FOREIGN KEY (admin_user_id) REFERENCES users(id) ON DELETE RESTRICT,
  INDEX idx_audit_entity (entity_type, entity_id),
  INDEX idx_audit_created (created_at)
) ENGINE=InnoDB;
