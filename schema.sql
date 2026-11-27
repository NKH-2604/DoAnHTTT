CREATE DATABASE IF NOT EXISTS studymanage CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE studymanage;

CREATE TABLE IF NOT EXISTS users (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username      VARCHAR(24)  NOT NULL,
  username_key  VARCHAR(24)  NOT NULL,
  password_hash VARCHAR(100) NOT NULL,
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_users_username_key (username_key)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS exams (
  user_id   INT UNSIGNED NOT NULL,
  id        INT UNSIGNED NOT NULL,
  name      VARCHAR(100) NOT NULL,
  exam_date DATE         NOT NULL,
  PRIMARY KEY (user_id, id),
  CONSTRAINT fk_exams_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS events (
  user_id     INT UNSIGNED NOT NULL,
  id          INT UNSIGNED NOT NULL,
  title       VARCHAR(255) NOT NULL,
  description TEXT,
  event_date  DATE         NOT NULL,
  start_time  TIME         NOT NULL,
  end_time    TIME         NOT NULL,
  color       VARCHAR(20)  NOT NULL DEFAULT '#C6DEF1',
  series_id   VARCHAR(40)  NULL,
  review_for  INT UNSIGNED NULL,
  PRIMARY KEY (user_id, id),
  KEY idx_events_date (user_id, event_date),
  CONSTRAINT fk_events_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_events_exam FOREIGN KEY (user_id, review_for) REFERENCES exams(user_id, id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS tasks (
  user_id        INT UNSIGNED NOT NULL,
  id             INT UNSIGNED NOT NULL,
  title          VARCHAR(255) NOT NULL,
  description    TEXT,
  due_date       DATE         NULL,
  due_time       TIME         NULL,
  subject        VARCHAR(100) NOT NULL DEFAULT '',
  priority       ENUM('high','mid','low') NOT NULL DEFAULT 'mid',
  estimate_hours DECIMAL(5,1) NOT NULL DEFAULT 0,
  color          VARCHAR(20)  NOT NULL DEFAULT '#C6DEF1',
  completed      TINYINT(1)   NOT NULL DEFAULT 0,
  done_at        DATE         NULL,
  PRIMARY KEY (user_id, id),
  KEY idx_tasks_due (user_id, due_date),
  CONSTRAINT fk_tasks_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS courses (
  user_id INT UNSIGNED  NOT NULL,
  id      INT UNSIGNED  NOT NULL,
  name    VARCHAR(150)  NOT NULL,
  credits TINYINT UNSIGNED NOT NULL DEFAULT 3,
  score   DECIMAL(4,2)  NULL,
  PRIMARY KEY (user_id, id),
  CONSTRAINT fk_courses_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS notes (
  user_id INT UNSIGNED NOT NULL,
  id      INT UNSIGNED NOT NULL,
  title   VARCHAR(255) NOT NULL DEFAULT '',
  content TEXT,
  color   VARCHAR(20)  NOT NULL DEFAULT '#C6DEF1',
  PRIMARY KEY (user_id, id),
  CONSTRAINT fk_notes_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS documents (
  user_id     INT UNSIGNED NOT NULL,
  id          INT UNSIGNED NOT NULL,
  title       VARCHAR(255) NOT NULL,
  subject     VARCHAR(100) NOT NULL DEFAULT '',
  link        VARCHAR(1000) NOT NULL DEFAULT '',
  description TEXT,
  file_name   VARCHAR(255) NOT NULL DEFAULT '',
  file_data   LONGTEXT,
  color       VARCHAR(20)  NOT NULL DEFAULT '',
  PRIMARY KEY (user_id, id),
  CONSTRAINT fk_documents_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS study_sessions (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id    INT UNSIGNED      NOT NULL,
  study_date DATE              NOT NULL,
  minutes    SMALLINT UNSIGNED NOT NULL,
  subject    VARCHAR(100)      NOT NULL DEFAULT '',
  KEY idx_sessions_date (user_id, study_date),
  CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS activity_logs (
  id        INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id   INT UNSIGNED NOT NULL,
  log_time  DATETIME     NOT NULL,
  action    VARCHAR(30)  NOT NULL,
  details   VARCHAR(500) NOT NULL DEFAULT '',
  KEY idx_logs_user (user_id, id),
  CONSTRAINT fk_logs_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS day_colors (
  user_id   INT UNSIGNED     NOT NULL,
  day_index TINYINT UNSIGNED NOT NULL,
  color     VARCHAR(20)      NOT NULL,
  PRIMARY KEY (user_id, day_index),
  CONSTRAINT fk_daycolors_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS settings (
  user_id INT UNSIGNED NOT NULL,
  name    VARCHAR(64)  NOT NULL,
  value   MEDIUMTEXT   NOT NULL,
  PRIMARY KEY (user_id, name),
  CONSTRAINT fk_settings_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;
