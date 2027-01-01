

CREATE DATABASE IF NOT EXISTS dosel
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE dosel;


CREATE TABLE categorias (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre      VARCHAR(60)  NOT NULL,
  descripcion VARCHAR(255) NOT NULL DEFAULT '',
  color       CHAR(7)      NOT NULL DEFAULT '#8FC04A',
  creado_en   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_categorias_nombre (nombre)
);

CREATE TABLE arboles (
  id                INT UNSIGNED NOT NULL AUTO_INCREMENT,
  categoria_id      INT UNSIGNED NOT NULL,
  nombre            VARCHAR(80)  NOT NULL,
  nombre_cientifico VARCHAR(80)  NOT NULL,
  origen            VARCHAR(60)  NOT NULL DEFAULT '',
  descripcion       VARCHAR(400) NOT NULL,
  autor             VARCHAR(80)  NOT NULL,
  licencia          ENUM('CC0', 'CC BY', 'CC BY-SA', 'CC BY-NC') NOT NULL DEFAULT 'CC BY',
  miniatura         VARCHAR(120)     NULL,
  triangulos        INT UNSIGNED NOT NULL DEFAULT 0,
  ramilletes        INT UNSIGNED NOT NULL DEFAULT 0,
  destacado         TINYINT(1)   NOT NULL DEFAULT 0,
  descargas         INT UNSIGNED NOT NULL DEFAULT 0,
  creado_en         TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY ix_arboles_categoria (categoria_id),
  KEY ix_arboles_creado (creado_en),
  CONSTRAINT fk_arboles_categoria
    FOREIGN KEY (categoria_id) REFERENCES categorias (id)
    ON UPDATE CASCADE ON DELETE RESTRICT
);


CREATE TABLE formas (
  arbol_id      INT UNSIGNED     NOT NULL,
  semilla       INT UNSIGNED     NOT NULL,
  silueta       ENUM('redonda', 'extendida', 'columnar', 'conica', 'llorona', 'palma') NOT NULL,
  altura        DECIMAL(4,1)     NOT NULL COMMENT 'metros',
  grosor        DECIMAL(4,2)     NOT NULL COMMENT 'diámetro del tronco en metros',
  inicio_copa   DECIMAL(3,2)     NOT NULL COMMENT 'fracción de la altura sin ramas',
  curvatura     DECIMAL(3,2)     NOT NULL,
  raices        DECIMAL(3,2)     NOT NULL,
  ramas         TINYINT UNSIGNED NOT NULL,
  niveles       TINYINT UNSIGNED NOT NULL COMMENT 'veces que se subdivide una rama',
  bifurcaciones TINYINT UNSIGNED NOT NULL,
  angulo        TINYINT UNSIGNED NOT NULL COMMENT 'grados respecto al tronco',
  largo_ramas   DECIMAL(3,2)     NOT NULL COMMENT 'fracción de la altura',
  gravedad      DECIMAL(3,2)     NOT NULL COMMENT '-1 hacia arriba, 1 hacia abajo',
  hoja          ENUM('roble', 'ovalada', 'redonda', 'arce', 'lanceolada', 'compuesta', 'plumosa',
                     'digitada', 'aguja', 'acicula', 'escama', 'flor', 'racimo', 'palma') NOT NULL,
  densidad      DECIMAL(3,2)     NOT NULL,
  tamano_hoja   DECIMAL(3,2)     NOT NULL COMMENT 'metros por ramillete',
  color_hoja    CHAR(7)          NOT NULL,
  color_hoja_2  CHAR(7)          NOT NULL,
  corteza       ENUM('surcada', 'lisa', 'abedul', 'escamosa', 'anillada') NOT NULL,
  color_corteza CHAR(7)          NOT NULL,
  PRIMARY KEY (arbol_id),
  CONSTRAINT fk_formas_arbol
    FOREIGN KEY (arbol_id) REFERENCES arboles (id) ON DELETE CASCADE
);

CREATE TABLE etiquetas (
  id     INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre VARCHAR(30)  NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_etiquetas_nombre (nombre)
);

CREATE TABLE arbol_etiqueta (
  arbol_id    INT UNSIGNED NOT NULL,
  etiqueta_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (arbol_id, etiqueta_id),
  CONSTRAINT fk_ae_arbol
    FOREIGN KEY (arbol_id) REFERENCES arboles (id) ON DELETE CASCADE,
  CONSTRAINT fk_ae_etiqueta
    FOREIGN KEY (etiqueta_id) REFERENCES etiquetas (id) ON DELETE CASCADE
);
