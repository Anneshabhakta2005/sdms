-- database/schema.sql
-- Run this file once on an EMPTY MySQL database. It creates the tables and adds sample (fake) data.
-- Command line:  mysql -u USER -p DATABASE_NAME < schema.sql
-- WARNING: it deletes old SDMS tables first (DROP TABLE), so do not run it on a database with real data.

SET NAMES utf8mb4;

DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS documents;
DROP TABLE IF EXISTS staff;
DROP TABLE IF EXISTS students;

-- ---------------------------------------------------------------- students
CREATE TABLE students (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  full_name       VARCHAR(100) NOT NULL,
  roll_no         CHAR(11)     NOT NULL UNIQUE,      -- exactly 11 digits
  student_id      VARCHAR(20)  NOT NULL UNIQUE,
  email           VARCHAR(120) NOT NULL UNIQUE,
  phone           VARCHAR(15)  NOT NULL,
  course          VARCHAR(60)  NOT NULL,
  semester        INT          NOT NULL,
  password_hash   VARCHAR(100) NOT NULL,             -- bcrypt hash, never the real password
  failed_attempts INT          NOT NULL DEFAULT 0,
  locked_until    DATETIME     NULL,
  created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------------- staff (verifier / admin)
CREATE TABLE staff (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  staff_id      VARCHAR(20)  NOT NULL UNIQUE,
  full_name     VARCHAR(100) NOT NULL,
  email         VARCHAR(120) NOT NULL,
  role          ENUM('verifier','admin') NOT NULL,
  password_hash VARCHAR(100) NOT NULL,
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------------- documents
CREATE TABLE documents (
  id                 INT AUTO_INCREMENT PRIMARY KEY,
  student_id         INT          NOT NULL,
  doc_type           VARCHAR(40)  NOT NULL,
  file_name          VARCHAR(200) NOT NULL,
  mime_type          VARCHAR(60)  NOT NULL,
  file_data          LONGBLOB     NULL,               -- the file itself
  file_size          INT          NOT NULL,
  validation_status  ENUM('valid','not_valid') NOT NULL,
  validation_message VARCHAR(255) NULL,
  status             ENUM('uploaded','valid','not_valid','verified','rejected','resubmitted') NOT NULL,
  remarks            VARCHAR(500) NULL,
  verified_by        INT          NULL,
  verified_at        DATETIME     NULL,
  uploaded_at        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id)  REFERENCES students(id) ON DELETE CASCADE,
  FOREIGN KEY (verified_by) REFERENCES staff(id)    ON DELETE SET NULL,
  INDEX idx_status (status),
  INDEX idx_student (student_id)
);

-- ---------------------------------------------------------------- notifications
CREATE TABLE notifications (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  student_id  INT          NOT NULL,
  document_id INT          NULL,
  message     VARCHAR(500) NOT NULL,
  is_read     TINYINT(1)   NOT NULL DEFAULT 0,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id)  REFERENCES students(id)  ON DELETE CASCADE,
  FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE SET NULL
);

-- ================================================================ SAMPLE (FAKE) DATA
-- The test logins are written in README.md
INSERT INTO staff (staff_id, full_name, email, role, password_hash) VALUES
 ('ADM001', 'Anjali Ray',     'admin@example.com',    'admin',    '$2b$10$Y7mVCaFQKQlFc0fpuN1czuF.4X3nYHfg7ZSiIWhcKmds/itXQkHlW'),
 ('VER001', 'Shivangi Priya', 'verifier@example.com', 'verifier', '$2b$10$19qgXMsxUCDe5t/qRXGcsO8IF/e8JyPzd/XyguP.HlL5hgHVyxSyG');

INSERT INTO students (full_name, roll_no, student_id, email, phone, course, semester, password_hash) VALUES
 ('Riya Sen',  '13000124101', 'STU101', 'riya.sen@example.com',  '9000000001', 'B.Tech CSE', 5, '$2b$10$4sYF3/iN0a3B1Z/rJDtalO8cna.pdmW2zP7v83VJ1I6ysMV4DuI2C'),
 ('Karan Roy', '13000124102', 'STU102', 'karan.roy@example.com', '9000000002', 'B.Tech CSE', 5, '$2b$10$WD3lorTY56xj89L04pzN8el7IlfXsoIG/mEVpQ//QQuPznSYfHRRu'),
 ('Meera Das', '13000124103', 'STU103', 'meera.das@example.com', '9000000003', 'B.Tech IT',  3, '$2b$10$UADTuEaq319IW6gcutt/F.KDtKL29fhNg/K0PRu1aS7VcHz7xhg/G');
