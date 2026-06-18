
ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS user_id     TEXT;
ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS table_name  TEXT;
ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS action      TEXT;

UPDATE audit_logs
   SET table_name = entity_name,
       action     = operation
 WHERE table_name IS NULL;

-- Índices nuevos
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id     ON audit_logs (user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_table_name  ON audit_logs (table_name);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action      ON audit_logs (action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at  ON audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_new_data    ON audit_logs USING GIN (new_data);
CREATE INDEX IF NOT EXISTS idx_audit_logs_old_data    ON audit_logs USING GIN (old_data);


CREATE OR REPLACE FUNCTION fn_audit_log()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
    v_user_id  TEXT;
    v_old_data JSONB;
    v_new_data JSONB;
BEGIN
    v_user_id := current_setting('app.current_user_id', true);

    IF TG_OP = 'INSERT'    THEN v_old_data := NULL;          v_new_data := to_jsonb(NEW);
    ELSIF TG_OP = 'UPDATE' THEN v_old_data := to_jsonb(OLD); v_new_data := to_jsonb(NEW);
    ELSIF TG_OP = 'DELETE' THEN v_old_data := to_jsonb(OLD); v_new_data := NULL;
    END IF;

    INSERT INTO audit_logs(user_id, action, table_name, entity_name, operation, old_data, new_data)
    VALUES(NULLIF(v_user_id,''), TG_OP, TG_TABLE_NAME, TG_TABLE_NAME, TG_OP, v_old_data, v_new_data);

    IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
    RETURN NEW;
END;$$;

-- Vista de auditoria unificada
CREATE OR REPLACE VIEW view_audit_logs AS
SELECT
    id,
    COALESCE(user_id, 'system')                                AS user_id,
    COALESCE(action, operation)                                AS action,
    COALESCE(table_name, entity_name)                          AS table_name,
    TO_CHAR(created_at AT TIME ZONE 'America/Guatemala',
            'YYYY-MM-DD HH24:MI:SS')                          AS occurred_at,
    COALESCE(new_data->>'id', old_data->>'id',
             entity_id::text)                                  AS record_id,
    CASE
        WHEN COALESCE(action, operation) = 'INSERT' THEN 'Registro creado'
        WHEN COALESCE(action, operation) = 'DELETE' THEN 'Registro eliminado'
        WHEN COALESCE(action, operation) = 'UPDATE' THEN (
            SELECT string_agg(n.key, ', ')
            FROM jsonb_each_text(new_data) n
            JOIN jsonb_each_text(old_data) o USING (key)
            WHERE n.value IS DISTINCT FROM o.value
        )
        ELSE COALESCE(action, operation)
    END                                                        AS changed_fields,
    old_data,
    new_data
FROM audit_logs
ORDER BY created_at DESC;

-- Triggers v2 (con user_id)
DROP TRIGGER IF EXISTS trg_audit_contents ON contents;
DROP TRIGGER IF EXISTS trg_audit_contents_v2 ON contents;
CREATE TRIGGER trg_audit_contents_v2
  AFTER INSERT OR UPDATE OR DELETE ON contents
  FOR EACH ROW EXECUTE FUNCTION fn_audit_log();

DROP TRIGGER IF EXISTS trg_audit_ratings ON ratings;
DROP TRIGGER IF EXISTS trg_audit_ratings_v2 ON ratings;
CREATE TRIGGER trg_audit_ratings_v2
  AFTER INSERT OR UPDATE OR DELETE ON ratings
  FOR EACH ROW EXECUTE FUNCTION fn_audit_log();
