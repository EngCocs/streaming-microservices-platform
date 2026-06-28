-- ============================================================
-- Quetxal TV — Playback Service
-- Script de inicialización de base de datos
-- playback_db (PostgreSQL)
-- ============================================================

-- ============================================================
-- 1. TABLA PRINCIPAL
-- ============================================================

CREATE TABLE IF NOT EXISTS playback_history (
  id             SERIAL          PRIMARY KEY,
  profile_id     INT             NOT NULL,
  content_id     VARCHAR(100)    NOT NULL,
  content_type   VARCHAR(10)     NOT NULL CHECK (content_type IN ('movie', 'series')),
  minute_stopped INT             NOT NULL DEFAULT 0,
  second_stopped INT             NOT NULL DEFAULT 0,
  season         INT             DEFAULT NULL,
  episode        INT             DEFAULT NULL,
  updated_at     TIMESTAMP       NOT NULL DEFAULT NOW(),

  -- Un perfil solo puede tener un registro por contenido
  CONSTRAINT uq_profile_content UNIQUE (profile_id, content_id)
);

ALTER TABLE playback_history
  ADD COLUMN IF NOT EXISTS second_stopped INT NOT NULL DEFAULT 0;

UPDATE playback_history
SET second_stopped = minute_stopped * 60
WHERE second_stopped = 0 AND minute_stopped > 0;

-- Índice para acelerar las consultas por perfil (GetRecentPlayback y GetResumePoint)
CREATE INDEX IF NOT EXISTS idx_playback_profile
  ON playback_history (profile_id, updated_at DESC);

-- ============================================================
-- 2. VISTA: v_continue_watching
-- Retorna contenidos con progreso real por perfil,
-- ordenados por última actividad.
-- RF: RF-BD-02 / RF-PB-04 / RF-PB-05
-- ============================================================

DROP VIEW IF EXISTS v_continue_watching;

CREATE OR REPLACE VIEW v_continue_watching AS
SELECT
  profile_id,
  content_id,
  content_type,
  season,
  episode,
  minute_stopped,
  second_stopped,
  updated_at
FROM playback_history
WHERE second_stopped > 0 OR minute_stopped > 0;

-- Uso desde TypeScript:
-- SELECT * FROM v_continue_watching
-- WHERE profile_id = $1
-- ORDER BY updated_at DESC
-- LIMIT 20;

-- ============================================================
-- 3. FUNCIÓN AUXILIAR: fn_upsert_progress
-- Función que encapsula la lógica de INSERT o UPDATE.
-- Es llamada por el procedimiento sp_save_progress.
-- RF: RF-PB-07
-- ============================================================

CREATE OR REPLACE FUNCTION fn_upsert_progress(
  p_profile_id     INT,
  p_content_id     VARCHAR(100),
  p_content_type   VARCHAR(10),
  p_minute_stopped INT,
  p_second_stopped INT,
  p_season         INT,
  p_episode        INT
) RETURNS VOID
LANGUAGE plpgsql
AS $$
BEGIN
  INSERT INTO playback_history (
    profile_id,
    content_id,
    content_type,
    minute_stopped,
    second_stopped,
    season,
    episode,
    updated_at
  ) VALUES (
    p_profile_id,
    p_content_id,
    p_content_type,
    p_minute_stopped,
    p_second_stopped,
    p_season,
    p_episode,
    NOW()
  )
  ON CONFLICT (profile_id, content_id)
  DO UPDATE SET
    minute_stopped = EXCLUDED.minute_stopped,
    second_stopped = EXCLUDED.second_stopped,
    season         = EXCLUDED.season,
    episode        = EXCLUDED.episode,
    updated_at     = NOW();
END;
$$;

-- ============================================================
-- 4. PROCEDIMIENTO ALMACENADO: sp_save_progress
-- Punto de entrada principal desde el servicio TypeScript.
-- Recibe los parámetros, valida y delega en fn_upsert_progress.
-- RF: RF-BD-01 / RF-PB-01 / RF-PB-02 / RF-PB-07
-- ============================================================

CREATE OR REPLACE PROCEDURE sp_save_progress(
  p_profile_id     INT,
  p_content_id     VARCHAR(100),
  p_content_type   VARCHAR(10),
  p_minute_stopped INT,
  p_season         INT DEFAULT NULL,
  p_episode        INT DEFAULT NULL,
  p_second_stopped INT DEFAULT NULL
)
LANGUAGE plpgsql
AS $$
DECLARE
  v_second_stopped INT;
  v_minute_stopped INT;
BEGIN
  v_second_stopped := COALESCE(p_second_stopped, p_minute_stopped * 60);
  v_minute_stopped := GREATEST(p_minute_stopped, FLOOR(v_second_stopped / 60));

  -- Validación: series deben tener season y episode
  IF p_content_type = 'series' AND (p_season IS NULL OR p_episode IS NULL) THEN
    RAISE EXCEPTION 'El contenido de tipo series requiere season y episode. profile_id=%, content_id=%',
      p_profile_id, p_content_id;
  END IF;

  -- Validación: películas no deben tener season ni episode
  IF p_content_type = 'movie' AND (p_season IS NOT NULL OR p_episode IS NOT NULL) THEN
    RAISE EXCEPTION 'El contenido de tipo movie no debe incluir season ni episode. profile_id=%, content_id=%',
      p_profile_id, p_content_id;
  END IF;

  -- Validación: minuto y segundo no pueden ser negativos
  IF p_minute_stopped < 0 OR v_second_stopped < 0 THEN
    RAISE EXCEPTION 'Los valores de progreso no pueden ser negativos. minute_stopped=%, second_stopped=%',
      p_minute_stopped, v_second_stopped;
  END IF;

  -- Delegar en la función de upsert
  PERFORM fn_upsert_progress(
    p_profile_id,
    p_content_id,
    p_content_type,
    v_minute_stopped,
    v_second_stopped,
    p_season,
    p_episode
  );

EXCEPTION
  WHEN OTHERS THEN
    RAISE;
END;
$$;

-- ============================================================
-- 5. DATOS DE PRUEBA (solo para desarrollo local)
-- Comentar o eliminar para el entorno cloud
-- ============================================================

-- Perfil 1 viendo una película en el minuto 45
INSERT INTO playback_history (profile_id, content_id, content_type, minute_stopped, second_stopped, season, episode)
VALUES (1, '44444444-4444-4444-4444-444444444401', 'movie', 45, 2700, NULL, NULL)
ON CONFLICT DO NOTHING;

-- Perfil 1 viendo una serie, temporada 2 capítulo 3, minuto 22
INSERT INTO playback_history (profile_id, content_id, content_type, minute_stopped, second_stopped, season, episode)
VALUES (1, '44444444-4444-4444-4444-444444444405', 'series', 22, 1320, 2, 3)
ON CONFLICT DO NOTHING;

-- Perfil 2 viendo la misma película pero en minuto 10 (historial independiente)
INSERT INTO playback_history (profile_id, content_id, content_type, minute_stopped, second_stopped, season, episode)
VALUES (2, '44444444-4444-4444-4444-444444444401', 'movie', 10, 600, NULL, NULL)
ON CONFLICT DO NOTHING;

-- ============================================================
-- FIN DEL SCRIPT
-- ============================================================
