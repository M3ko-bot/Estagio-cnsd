CREATE DATABASE IF NOT EXISTS tdsppi
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE tdsppi;

CREATE TABLE IF NOT EXISTS dispositivos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  descricao VARCHAR(255) NOT NULL
);

CREATE TABLE IF NOT EXISTS historico (
  id VARCHAR(32) PRIMARY KEY,        -- ex.: "101", "102", "1101"
  dispositivo_id INT NOT NULL,
  data DATE NOT NULL,
  relato_usuario TEXT NOT NULL,
  manutencao TEXT NOT NULL,
  tecnico VARCHAR(255) NOT NULL,
  CONSTRAINT fk_historico_dispositivo
    FOREIGN KEY (dispositivo_id) REFERENCES dispositivos(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
);