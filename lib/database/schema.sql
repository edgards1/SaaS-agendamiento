-- =============================================================================
-- Esquema MySQL Unificado — Plataforma SaaS de Agendamiento Multi-Tenant
-- Compatible con MySQL 8+ (utf8mb4)
-- =============================================================================

CREATE DATABASE IF NOT EXISTS agendamiento_beauty
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE agendamiento_beauty;

CREATE TABLE IF NOT EXISTS negocios (
  id CHAR(36) NOT NULL PRIMARY KEY,
  nombre VARCHAR(255) NOT NULL,
  slug VARCHAR(100) NOT NULL UNIQUE,
  slug_agendamiento VARCHAR(100) NOT NULL UNIQUE,
  dominio_personalizado VARCHAR(255) NULL UNIQUE,
  sitio_web_url VARCHAR(255) NULL,
  origenes_permitidos JSON NULL,
  zona_horaria VARCHAR(50) NOT NULL DEFAULT 'America/Guayaquil',
  email_notificaciones VARCHAR(255) NOT NULL,
  telefono_whatsapp VARCHAR(25) NOT NULL,
  ubicacion_estudio VARCHAR(255) NOT NULL DEFAULT 'Guayaquil, Ecuador',
  politica_cancelacion TEXT NOT NULL,
  tiempo_buffer INT NOT NULL DEFAULT 15,
  logo_url VARCHAR(500) NULL,
  tema ENUM('dark-luxury', 'editorial-light') NOT NULL DEFAULT 'dark-luxury',
  color_primario VARCHAR(7) NOT NULL DEFAULT '#D7835B',
  color_secundario VARCHAR(7) NOT NULL DEFAULT '#E89B75',
  google_refresh_token TEXT NULL,
  google_calendar_email VARCHAR(255) NULL,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS usuarios (
  id CHAR(36) NOT NULL PRIMARY KEY,
  negocio_id CHAR(36) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  nombre VARCHAR(255) NOT NULL,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_usuarios_negocio (negocio_id),
  CONSTRAINT fk_usuarios_negocio FOREIGN KEY (negocio_id) REFERENCES negocios(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS clientes (
  id CHAR(36) NOT NULL PRIMARY KEY,
  negocio_id CHAR(36) NOT NULL,
  nombre VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  telefono VARCHAR(50) NOT NULL,
  documento_id VARCHAR(20) NOT NULL DEFAULT '',
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_clientes_negocio_email (negocio_id, email),
  INDEX idx_clientes_negocio (negocio_id),
  CONSTRAINT fk_clientes_negocio FOREIGN KEY (negocio_id) REFERENCES negocios(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS categorias_servicios (
  id CHAR(36) NOT NULL PRIMARY KEY,
  negocio_id CHAR(36) NOT NULL,
  nombre VARCHAR(100) NOT NULL,
  slug VARCHAR(60) NOT NULL,
  orden INT NOT NULL DEFAULT 0,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_cat_negocio_slug (negocio_id, slug),
  CONSTRAINT fk_cat_negocio FOREIGN KEY (negocio_id) REFERENCES negocios(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS servicios (
  id CHAR(36) NOT NULL PRIMARY KEY,
  negocio_id CHAR(36) NOT NULL,
  categoria_id CHAR(36) NOT NULL,
  nombre VARCHAR(255) NOT NULL,
  descripcion TEXT NULL,
  precio_total DECIMAL(10,2) NOT NULL,
  duracion_minutos INT NOT NULL,
  porcentaje_anticipo INT NOT NULL DEFAULT 50,
  disponible_domicilio BOOLEAN NOT NULL DEFAULT TRUE,
  disponible_estudio BOOLEAN NOT NULL DEFAULT TRUE,
  incluye JSON NOT NULL,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  orden INT NOT NULL DEFAULT 0,
  redirige_whatsapp BOOLEAN NOT NULL DEFAULT FALSE,
  es_complemento BOOLEAN NOT NULL DEFAULT FALSE,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_servicios_negocio (negocio_id),
  INDEX idx_servicios_categoria (categoria_id),
  CONSTRAINT fk_servicios_negocio FOREIGN KEY (negocio_id) REFERENCES negocios(id) ON DELETE CASCADE,
  CONSTRAINT fk_servicios_categoria FOREIGN KEY (categoria_id) REFERENCES categorias_servicios(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS horarios_atencion (
  id CHAR(36) NOT NULL PRIMARY KEY,
  negocio_id CHAR(36) NOT NULL,
  dia_semana TINYINT NOT NULL,
  hora_apertura VARCHAR(8) NOT NULL,
  hora_cierre VARCHAR(8) NOT NULL,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_horario_negocio_dia (negocio_id, dia_semana),
  CONSTRAINT fk_horario_negocio FOREIGN KEY (negocio_id) REFERENCES negocios(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bloqueos_agenda (
  id CHAR(36) NOT NULL PRIMARY KEY,
  negocio_id CHAR(36) NOT NULL,
  fecha_inicio DATE NOT NULL,
  fecha_fin DATE NOT NULL,
  hora_inicio VARCHAR(8) NULL,
  hora_fin VARCHAR(8) NULL,
  motivo VARCHAR(255) NULL,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_bloqueos_negocio_fecha (negocio_id, fecha_inicio, fecha_fin),
  CONSTRAINT fk_bloqueos_negocio FOREIGN KEY (negocio_id) REFERENCES negocios(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS metodos_pago (
  id CHAR(36) NOT NULL PRIMARY KEY,
  negocio_id CHAR(36) NOT NULL,
  tipo ENUM('transferencia', 'payphone', 'stripe') NOT NULL DEFAULT 'transferencia',
  banco VARCHAR(100) NULL,
  tipo_cuenta VARCHAR(60) NULL,
  numero_cuenta VARCHAR(60) NULL,
  titular VARCHAR(255) NULL,
  email_cuenta VARCHAR(255) NULL,
  documento_id VARCHAR(20) NULL,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_pagos_negocio (negocio_id),
  CONSTRAINT fk_pagos_negocio FOREIGN KEY (negocio_id) REFERENCES negocios(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS citas (
  id CHAR(36) NOT NULL PRIMARY KEY,
  negocio_id CHAR(36) NOT NULL,
  cliente_id CHAR(36) NOT NULL,
  servicio_id CHAR(36) NULL,
  servicio_nombre VARCHAR(255) NOT NULL,
  servicio_precio DECIMAL(10,2) NOT NULL,
  servicio_categoria VARCHAR(60) NOT NULL,
  servicio_duracion VARCHAR(20) NULL DEFAULT '90 min',
  servicio_duracion_minutos INT NOT NULL DEFAULT 90,
  complementos JSON NULL,
  tipo_ubicacion VARCHAR(20) NOT NULL DEFAULT 'studio',
  direccion TEXT NULL,
  referencia VARCHAR(255) NULL,
  latitud DECIMAL(10,7) NULL,
  longitud DECIMAL(10,7) NULL,
  fecha DATE NOT NULL,
  hora_inicio VARCHAR(5) NOT NULL,
  hora_fin VARCHAR(5) NOT NULL,
  monto_pagado DECIMAL(10,2) NOT NULL,
  porcentaje INT NOT NULL,
  codigo_seguimiento VARCHAR(64) NOT NULL UNIQUE,
  comprobante_archivo TEXT NOT NULL,
  notas TEXT NULL,
  estado ENUM('pendiente', 'pendiente_de_revision', 'confirmada', 'cancelada', 'completada') NOT NULL DEFAULT 'pendiente_de_revision',
  evento_google_id VARCHAR(255) NULL,
  carga_calendar BOOLEAN NOT NULL DEFAULT FALSE,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_citas_negocio_fecha (negocio_id, fecha),
  INDEX idx_citas_estado (estado),
  CONSTRAINT fk_citas_negocio FOREIGN KEY (negocio_id) REFERENCES negocios(id) ON DELETE CASCADE,
  CONSTRAINT fk_citas_cliente FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
