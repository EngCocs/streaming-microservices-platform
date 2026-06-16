

-- Ejecutable en AMBAS bases (db_auth y db_catalog)


CREATE TABLE IF NOT EXISTS audit_logs (
    id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     TEXT,                          -- app.current_user_id vía current_setting
    action      TEXT        NOT NULL,          -- INSERT | UPDATE | DELETE
    table_name  TEXT        NOT NULL,
    old_data    JSONB,
    new_data    JSONB,
    created_at  TIMESTAMP   NOT NULL DEFAULT NOW()
);

-- Indices para consultas del dashboard
CREATE INDEX IF NOT EXISTS idx_audit_logs_table_name  ON audit_logs (table_name);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id     ON audit_logs (user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action      ON audit_logs (action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at  ON audit_logs (created_at DESC);
-- Indice GIN para busquedas dentro del JSONB
CREATE INDEX IF NOT EXISTS idx_audit_logs_new_data    ON audit_logs USING GIN (new_data);
CREATE INDEX IF NOT EXISTS idx_audit_logs_old_data    ON audit_logs USING GIN (old_data);



CREATE OR REPLACE FUNCTION fn_audit_log()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_user_id   TEXT;
    v_old_data  JSONB;
    v_new_data  JSONB;
BEGIN

    v_user_id := current_setting('app.current_user_id', true);

    IF TG_OP = 'INSERT' THEN
        v_old_data := NULL;
        v_new_data := to_jsonb(NEW);

    ELSIF TG_OP = 'UPDATE' THEN
        v_old_data := to_jsonb(OLD);
        v_new_data := to_jsonb(NEW);

    ELSIF TG_OP = 'DELETE' THEN
        v_old_data := to_jsonb(OLD);
        v_new_data := NULL;
    END IF;

    INSERT INTO audit_logs (user_id, action, table_name, old_data, new_data)
    VALUES (
        NULLIF(v_user_id, ''),  
        TG_OP,
        TG_TABLE_NAME,
        v_old_data,
        v_new_data
    );

    -- El trigger es AFTER, por lo que el RETURN no afecta la fila
    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    END IF;
    RETURN NEW;
END;
$$;



-- TRIGGERS EN db_auth


-- accounts
DROP TRIGGER IF EXISTS trg_audit_accounts ON accounts;
CREATE TRIGGER trg_audit_accounts
AFTER INSERT OR UPDATE OR DELETE ON accounts
FOR EACH ROW EXECUTE FUNCTION fn_audit_log();

-- profiles
DROP TRIGGER IF EXISTS trg_audit_profiles ON profiles;
CREATE TRIGGER trg_audit_profiles
AFTER INSERT OR UPDATE OR DELETE ON profiles
FOR EACH ROW EXECUTE FUNCTION fn_audit_log();

-- sessions
DROP TRIGGER IF EXISTS trg_audit_sessions ON sessions;
CREATE TRIGGER trg_audit_sessions
AFTER INSERT OR UPDATE OR DELETE ON sessions
FOR EACH ROW EXECUTE FUNCTION fn_audit_log();



-- TRIGGERS EN db_catalog


-- contents
DROP TRIGGER IF EXISTS trg_audit_contents_v2 ON contents;
CREATE TRIGGER trg_audit_contents_v2
AFTER INSERT OR UPDATE OR DELETE ON contents
FOR EACH ROW EXECUTE FUNCTION fn_audit_log();

-- ratings
DROP TRIGGER IF EXISTS trg_audit_ratings_v2 ON ratings;
CREATE TRIGGER trg_audit_ratings_v2
AFTER INSERT OR UPDATE OR DELETE ON ratings
FOR EACH ROW EXECUTE FUNCTION fn_audit_log();


-- VISTA DE AUDITORÍA PARA DASHBOARD


CREATE OR REPLACE VIEW view_audit_logs AS
SELECT
    id,
    COALESCE(user_id, 'system')                                 AS user_id,
    action,
    table_name,

    -- Timestamp legible en zona horaria de Guatemala
    TO_CHAR(created_at AT TIME ZONE 'America/Guatemala',
            'YYYY-MM-DD HH24:MI:SS')                           AS occurred_at,

    -- ID del registro afectado (funciona para UUID e integer)
    COALESCE(
        new_data->>'id',
        old_data->>'id'
    )                                                           AS record_id,

   
    CASE
        WHEN action = 'INSERT' THEN 'Registro creado'
        WHEN action = 'DELETE' THEN 'Registro eliminado'
        WHEN action = 'UPDATE' THEN
           
            (
                SELECT string_agg(key, ', ')
                FROM jsonb_each_text(new_data) n
                JOIN jsonb_each_text(old_data) o USING (key)
                WHERE n.value IS DISTINCT FROM o.value
            )
        ELSE action
    END                                                         AS changed_fields,

    
    old_data,
    new_data,

    
    CASE
        WHEN action = 'UPDATE' THEN
            jsonb_object_agg(n.key, n.value)
        ELSE NULL
    END                                                         AS diff_new_values

FROM audit_logs
LEFT JOIN LATERAL (
    SELECT key, value
    FROM jsonb_each(new_data)
    WHERE action = 'UPDATE'
      AND (old_data IS NULL OR new_data->key IS DISTINCT FROM old_data->key)
) n ON true
GROUP BY
    id, user_id, action, table_name, created_at, old_data, new_data
ORDER BY created_at DESC;



-- ── Simular usuario autenticado (el backend hace esto por sesion)
SET LOCAL app.current_user_id = 'test-user-abc123';

-- ── Probar INSERT en accounts (db_auth)
INSERT INTO accounts (email, password_hash, role, status, email_verified)
VALUES ('audit_test@quetxal.com', 'hash_placeholder', 'user', 'ACTIVE', false);

-- ── Probar UPDATE en accounts (db_auth)
UPDATE accounts
SET status = 'SUSPENDED'
WHERE email = 'audit_test@quetxal.com';

-- ── Probar DELETE en accounts (db_auth)
DELETE FROM accounts
WHERE email = 'audit_test@quetxal.com';

-- ── Probar INSERT en contents (db_catalog)
SET LOCAL app.current_user_id = 'admin-user-xyz999';

INSERT INTO contents (title, slug, description, content_type, release_year,
                      duration_minutes, age_rating, status, poster_url, video_url)
VALUES ('Película de Prueba Audit', 'pelicula-prueba-audit',
        'Contenido de prueba para auditoría', 'MOVIE', 2024,
        120, 'PG-13', 'DRAFT', 'https://img.quetxal.com/test.jpg',
        'https://cdn.quetxal.com/test.mp4');

-- ── Probar UPDATE en contents (db_catalog)
UPDATE contents
SET status = 'PUBLISHED', published_at = NOW()
WHERE slug = 'pelicula-prueba-audit';

-- ── Probar DELETE en contents (db_catalog)
DELETE FROM contents
WHERE slug = 'pelicula-prueba-audit';

-- ── Verificar registros en audit_logs (tabla cruda)
SELECT id, user_id, action, table_name, created_at
FROM audit_logs
ORDER BY created_at DESC
LIMIT 20;

-- ── Verificar a travez de la vista del dashboard
SELECT *
FROM view_audit_logs
LIMIT 20;

-- ── Filtrar solo UPDATEs de accounts con campos modificados
SELECT user_id, table_name, occurred_at, changed_fields, diff_new_values
FROM view_audit_logs
WHERE action = 'UPDATE'
  AND table_name = 'accounts';

-- ── Buscar todos los cambios de un usuario especifico
SELECT action, table_name, occurred_at, record_id
FROM view_audit_logs
WHERE user_id = 'test-user-abc123'
ORDER BY occurred_at DESC;

-- ── Consulta JSONB directa — que tenia el campo status ANTES
SELECT
    occurred_at,
    old_data->>'status'   AS status_anterior,
    new_data->>'status'   AS status_nuevo
FROM view_audit_logs
WHERE action = 'UPDATE'
  AND table_name = 'accounts';

-- ── Contar operaciones por tabla (resumen para dashboard)
SELECT
    table_name,
    action,
    COUNT(*)            AS total,
    MAX(created_at)     AS ultima_operacion
FROM audit_logs
GROUP BY table_name, action
ORDER BY table_name, action;
