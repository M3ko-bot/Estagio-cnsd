CREATE DATABASE IF NOT EXISTS `cnsd manutencoes`
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `cnsd manutencoes`;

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

CREATE TABLE IF NOT EXISTS imagens (
  id INT AUTO_INCREMENT PRIMARY KEY,
  historico_id VARCHAR(32) NOT NULL,
  nome VARCHAR(255) NOT NULL,
  mime VARCHAR(100) NOT NULL,
  dados LONGBLOB NOT NULL,
  criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_imagem_historico
    FOREIGN KEY (historico_id) REFERENCES historico(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
);
