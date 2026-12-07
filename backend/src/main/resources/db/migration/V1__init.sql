-- ตารางทั้งหมดของระบบ (MySQL 8, utf8mb4 เพื่อรองรับภาษาไทย)

CREATE TABLE employees (
  id                   BIGINT AUTO_INCREMENT PRIMARY KEY,
  employee_code        VARCHAR(20)  NOT NULL UNIQUE,
  full_name            VARCHAR(150) NOT NULL,
  department           VARCHAR(100) NOT NULL,
  password_hash        VARCHAR(100) NOT NULL,
  active               BOOLEAN      NOT NULL DEFAULT TRUE,
  must_change_password BOOLEAN      NOT NULL DEFAULT TRUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE admin_users (
  id            BIGINT AUTO_INCREMENT PRIMARY KEY,
  username      VARCHAR(50)  NOT NULL UNIQUE,
  full_name     VARCHAR(150) NOT NULL,
  password_hash VARCHAR(100) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE attendance_events (
  id          BIGINT AUTO_INCREMENT PRIMARY KEY,
  employee_id BIGINT      NOT NULL,
  event_date  DATE        NOT NULL,
  type        VARCHAR(10) NOT NULL,          -- ABSENT | LEAVE | LATE
  note        VARCHAR(255),
  CONSTRAINT fk_event_employee FOREIGN KEY (employee_id) REFERENCES employees (id),
  -- พนักงาน 1 คนมีได้ 1 รายการต่อวัน (ซ้ำ = 409)
  CONSTRAINT uq_event_employee_date UNIQUE (employee_id, event_date),
  INDEX idx_event_date (event_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ค่าที่หักต่อครั้ง มีแถวเดียว (id = 1)
CREATE TABLE score_rules (
  id               INT PRIMARY KEY,
  absent_deduction INT NOT NULL,
  leave_deduction  INT NOT NULL,
  late_deduction   INT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO score_rules (id, absent_deduction, leave_deduction, late_deduction) VALUES (1, 5, 1, 10);
