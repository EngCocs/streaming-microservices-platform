-- ============================================================
-- Quetxal TV — Notification Service
-- Script de inicialización de base de datos
-- notification_db (PostgreSQL)
-- ============================================================


-- ============================================================
-- 1. TABLAS PRINCIPALES
-- ============================================================

-- Tabla de eventos entrantes
-- Recibe las llamadas gRPC de Auth, Subscription y Catalog Service.
-- El trigger reacciona a los INSERT de esta tabla.
CREATE TABLE IF NOT EXISTS incoming_events (
  id           SERIAL        PRIMARY KEY,
  event_type   VARCHAR(20)   NOT NULL CHECK (event_type IN ('registro', 'compra', 'nuevo_contenido', 'cancelacion')),
  user_id      INT           NOT NULL,
  email        VARCHAR(255)  NOT NULL,
  payload      JSONB         DEFAULT '{}',
  created_at   TIMESTAMP     NOT NULL DEFAULT NOW()
);

-- Tabla de eventos pendientes de procesar
-- El trigger la alimenta. El Notification Service la lee y envía el correo.
CREATE TABLE IF NOT EXISTS notification_events (
  id           SERIAL        PRIMARY KEY,
  event_type   VARCHAR(20)   NOT NULL,
  user_id      INT           NOT NULL,
  email        VARCHAR(255)  NOT NULL,
  payload      JSONB         DEFAULT '{}',
  status       VARCHAR(10)   NOT NULL DEFAULT 'pending'
                             CHECK (status IN ('pending', 'sent', 'failed')),
  created_at   TIMESTAMP     NOT NULL DEFAULT NOW()
);

-- Tabla de log de auditoría
-- Registro inmutable de cada correo enviado o fallido.
-- RF: RF-NT-04 / RF-BD-03
CREATE TABLE IF NOT EXISTS notification_log (
  id           SERIAL        PRIMARY KEY,
  event_id     INT           NOT NULL REFERENCES notification_events(id),
  event_type   VARCHAR(20)   NOT NULL,
  email        VARCHAR(255)  NOT NULL,
  status       VARCHAR(10)   NOT NULL CHECK (status IN ('sent', 'failed')),
  error_detail TEXT          DEFAULT NULL,
  logged_at    TIMESTAMP     NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 2. ÍNDICES
-- ============================================================

-- Acelera la consulta de eventos pendientes por el Notification Service
CREATE INDEX IF NOT EXISTS idx_notification_events_status
  ON notification_events (status, created_at ASC);

-- Acelera consultas del log por usuario o tipo
CREATE INDEX IF NOT EXISTS idx_notification_log_email
  ON notification_log (email, logged_at DESC);

CREATE INDEX IF NOT EXISTS idx_notification_log_event_type
  ON notification_log (event_type, logged_at DESC);

-- ============================================================
-- 3. FUNCIÓN: fn_queue_notification
-- Lógica que ejecuta el trigger al detectar un INSERT
-- en incoming_events. Inserta el evento en notification_events
-- para que el servicio TypeScript lo procese.
-- RF: RF-BD-03 / RF-NT-05
-- ============================================================

CREATE OR REPLACE FUNCTION fn_queue_notification()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  INSERT INTO notification_events (
    event_type,
    user_id,
    email,
    payload,
    status,
    created_at
  ) VALUES (
    NEW.event_type,
    NEW.user_id,
    NEW.email,
    NEW.payload,
    'pending',
    NOW()
  );

  RETURN NEW;
END;
$$;

-- ============================================================
-- 4. TRIGGER: trg_queue_notification
-- Se activa automáticamente después de cada INSERT en
-- incoming_events. Llama a fn_queue_notification().
-- IMPORTANTE: el trigger NO envía el correo.
-- Solo registra el evento como pendiente.
-- El servicio TypeScript es quien envía el correo.
-- RF: RF-BD-03 / RF-NT-05
-- ============================================================

CREATE OR REPLACE TRIGGER trg_queue_notification
  AFTER INSERT ON incoming_events
  FOR EACH ROW
  EXECUTE FUNCTION fn_queue_notification();

-- ============================================================
-- 5. VISTA: v_pending_notifications
-- Retorna los eventos pendientes ordenados por fecha de
-- creación ascendente (primero en entrar, primero en salir).
-- El servicio TypeScript consulta esta vista para saber
-- qué correos debe enviar.
-- RF: RF-NT-05
-- ============================================================

CREATE OR REPLACE VIEW v_pending_notifications AS
SELECT
  id,
  event_type,
  user_id,
  email,
  payload,
  created_at
FROM notification_events
WHERE status = 'pending';

-- Uso desde TypeScript:
-- SELECT * FROM v_pending_notifications
-- ORDER BY created_at ASC
-- LIMIT 50;

-- ============================================================
-- 6. DATOS DE PRUEBA (solo para desarrollo local)
-- Comentar o eliminar para el entorno cloud
-- ============================================================

-- Simular un evento de registro entrante
-- Esto activa el trigger automáticamente al insertar
INSERT INTO incoming_events (event_type, user_id, email, payload)
SELECT
  'registro',
  1,
  'usuario_prueba@quetxal.com',
  '{"name": "Usuario Prueba"}'
WHERE NOT EXISTS (
  SELECT 1 FROM incoming_events
  WHERE event_type = 'registro'
    AND user_id = 1
    AND email = 'usuario_prueba@quetxal.com'
);

-- Simular un evento de compra entrante
INSERT INTO incoming_events (event_type, user_id, email, payload)
SELECT
  'compra',
  1,
  'usuario_prueba@quetxal.com',
  '{"plan_name": "Premium", "amount": 9.99, "currency": "GTQ", "date": "2026-06-05"}'
WHERE NOT EXISTS (
  SELECT 1 FROM incoming_events
  WHERE event_type = 'compra'
    AND user_id = 1
    AND email = 'usuario_prueba@quetxal.com'
);

-- ============================================================
-- FIN DEL SCRIPT
-- ============================================================
