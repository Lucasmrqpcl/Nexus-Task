CREATE DATABASE IF NOT EXISTS nexus_academic CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE nexus_academic;

CREATE TABLE IF NOT EXISTS workspace (
  id TINYINT UNSIGNED PRIMARY KEY,
  revision INT UNSIGNED NOT NULL DEFAULT 0
);
INSERT IGNORE INTO workspace (id, revision) VALUES (1, 0);

CREATE TABLE IF NOT EXISTS projects (
  id VARCHAR(80) PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  area VARCHAR(100) NOT NULL DEFAULT '',
  goal TEXT,
  research_question TEXT,
  methodology TEXT,
  references_text TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS tasks (
  id VARCHAR(80) PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  area ENUM('routine','teaching','project','application') NOT NULL,
  priority ENUM('low','medium','high') NOT NULL DEFAULT 'medium',
  status ENUM('todo','doing','done') NOT NULL DEFAULT 'todo',
  due_date DATE NULL,
  project_id VARCHAR(80) NULL,
  notes TEXT,
  CONSTRAINT fk_task_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS lessons (
  id VARCHAR(80) PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  class_group VARCHAR(150) NOT NULL DEFAULT '',
  lesson_date DATE NULL,
  project_id VARCHAR(80) NULL,
  objective TEXT,
  materials TEXT,
  notes TEXT,
  attendees INT UNSIGNED NULL,
  feedback TEXT,
  done BOOLEAN NOT NULL DEFAULT FALSE,
  CONSTRAINT fk_lesson_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS evidence (
  id VARCHAR(80) PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  event_date DATE NULL,
  project_id VARCHAR(80) NULL,
  detail TEXT,
  source_url VARCHAR(1000),
  CONSTRAINT fk_evidence_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL
) ENGINE=InnoDB;
