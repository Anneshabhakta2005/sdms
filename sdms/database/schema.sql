-- Run this file inside your MySQL database.
-- It deletes the old tables (if any) and creates fresh ones.

DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS documents;
DROP TABLE IF EXISTS staff;
DROP TABLE IF EXISTS students;

-- ---------- Students ----------
CREATE TABLE students (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    full_name       VARCHAR(100) NOT NULL,
    roll_no         CHAR(11)     NOT NULL UNIQUE,   -- exactly 11 digits
    student_id      VARCHAR(20)  NOT NULL UNIQUE,   -- letters and numbers
    email           VARCHAR(100) NOT NULL UNIQUE,
    phone           VARCHAR(15)  NOT NULL,
    course          VARCHAR(50)  NOT NULL,
    semester        TINYINT      NOT NULL,
    password_hash   VARCHAR(100) NOT NULL,          -- bcrypt hash, never the real password
    failed_attempts INT          NOT NULL DEFAULT 0, -- wrong password counter
    locked_until    DATETIME     NULL,              -- account is locked until this time
    created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ---------- Staff (verifiers and admins) ----------
CREATE TABLE staff (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    staff_id      VARCHAR(20)  NOT NULL UNIQUE,
    full_name     VARCHAR(100) NOT NULL,
    email         VARCHAR(100) NOT NULL,
    role          ENUM('verifier','admin') NOT NULL,
    password_hash VARCHAR(100) NOT NULL,
    created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ---------- Documents ----------
CREATE TABLE documents (
    id                 INT AUTO_INCREMENT PRIMARY KEY,
    student_id         INT          NOT NULL,       -- points to students.id
    doc_type           VARCHAR(30)  NOT NULL,
    file_name          VARCHAR(200) NOT NULL,
    mime_type          VARCHAR(50)  NOT NULL,
    file_data          LONGBLOB     NOT NULL,       -- the file itself
    file_size          INT          NOT NULL,       -- size in bytes
    validation_status  ENUM('Valid','Not Valid') NOT NULL,
    validation_message VARCHAR(200) NOT NULL,
    status             ENUM('uploaded','valid','not_valid','verified','rejected','resubmitted')
                       NOT NULL DEFAULT 'uploaded',
    remarks            VARCHAR(500) NULL,
    verified_by        INT          NULL,           -- points to staff.id
    verified_at        DATETIME     NULL,
    uploaded_at        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id)  REFERENCES students(id) ON DELETE CASCADE,
    FOREIGN KEY (verified_by) REFERENCES staff(id)    ON DELETE SET NULL
);

-- ---------- Notifications ----------
CREATE TABLE notifications (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    student_id  INT          NOT NULL,
    document_id INT          NOT NULL,
    message     VARCHAR(300) NOT NULL,
    is_read     TINYINT      NOT NULL DEFAULT 0,    -- 0 = unread, 1 = read
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id)  REFERENCES students(id)  ON DELETE CASCADE,
    FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
);

-- ---------- Seed data (fake) ----------
-- Passwords: Admin = Admin@123, Verifier = Verify@123, all students = Student@123
INSERT INTO staff (staff_id, full_name, email, role, password_hash) VALUES
('ADMIN001', 'Main Admin', 'admin@example.com', 'admin',
 '$2b$10$Tr0PM4v/F3o0UW1dANB3NuhoPf1xkKqh3czt8CI1XPVR5CsLOAXZS'),
('VER001', 'Sample Verifier', 'verifier@example.com', 'verifier',
 '$2b$10$jmMXyERD2j.iXm9XKA6SWuolwhINukxNLK.85CPcRhF3YrFX1OJZa');

INSERT INTO students (full_name, roll_no, student_id, email, phone, course, semester, password_hash) VALUES
('Amit Sharma', '13000124138', 'STU1001', 'amit@example.com',  '9876543210', 'B.Tech CSE', 4,
 '$2b$10$zYDS7m5UkOiqEcE99..WfuIAHQzxjAOjd.ouexIEd33OvEm874esO'),
('Priya Das',   '13000124139', 'STU1002', 'priya@example.com', '9876543211', 'B.Tech IT',  2,
 '$2b$10$zYDS7m5UkOiqEcE99..WfuIAHQzxjAOjd.ouexIEd33OvEm874esO'),
('Rahul Roy',   '13000124140', 'STU1003', 'rahul@example.com', '9876543212', 'BCA',        6,
 '$2b$10$zYDS7m5UkOiqEcE99..WfuIAHQzxjAOjd.ouexIEd33OvEm874esO');
