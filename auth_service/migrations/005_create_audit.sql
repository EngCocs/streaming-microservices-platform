
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Tabla audit_logs
CREATE TABLE IF NOT EXISTS audit_logs (
    id          UUID      PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     TEXT,
    action      TEXT      NOT NULL,
    table_name  TEXT      NOT NULL,
    old_data    JSONB,
    new_data    JSONB,
    created_at  TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_table_name ON audit_logs (table_name);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id    ON audit_logs (user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action     ON audit_logs (action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_new_data   ON audit_logs USING GIN (new_data);
CREATE INDEX IF NOT EXISTS idx_audit_logs_old_data   ON audit_logs USING GIN (old_data);


CREATE OR REPLACE FUNCTION fn_audit_log()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_user_id  TEXT;
    v_old_data JSONB;
    v_new_data JSONB;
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
    VALUES (NULLIF(v_user_id, ''), TG_OP, TG_TABLE_NAME, v_old_data, v_new_data);

    IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
    RETURN NEW;
END;
$$;

CREATE OR REPLACE VIEW view_audit_logs AS
SELECT
    id,
    COALESCE(user_id, 'system')                                AS user_id,
    action,
    table_name,
    TO_CHAR(created_at AT TIME ZONE 'America/Guatemala',
            'YYYY-MM-DD HH24:MI:SS')                          AS occurred_at,
    COALESCE(new_data->>'id', old_data->>'id')                 AS record_id,
    CASE
        WHEN action = 'INSERT' THEN 'Registro creado'
        WHEN action = 'DELETE' THEN 'Registro eliminado'
        WHEN action = 'UPDATE' THEN (
            SELECT string_agg(n.key, ', ')
            FROM jsonb_each_text(new_data) n
            JOIN jsonb_each_text(old_data) o USING (key)
            WHERE n.value IS DISTINCT FROM o.value
        )
        ELSE action
    END                                                        AS changed_fields,
    old_data,
    new_data
FROM audit_logs
ORDER BY created_at DESC;

DROP TRIGGER IF EXISTS trg_audit_accounts ON accounts;
CREATE TRIGGER trg_audit_accounts
AFTER INSERT OR UPDATE OR DELETE ON accounts
FOR EACH ROW EXECUTE FUNCTION fn_audit_log();

DROP TRIGGER IF EXISTS trg_audit_profiles ON profiles;
CREATE TRIGGER trg_audit_profiles
AFTER INSERT OR UPDATE OR DELETE ON profiles
FOR EACH ROW EXECUTE FUNCTION fn_audit_log();

DROP TRIGGER IF EXISTS trg_audit_sessions ON sessions;
CREATE TRIGGER trg_audit_sessions
AFTER INSERT OR UPDATE OR DELETE ON sessions
FOR EACH ROW EXECUTE FUNCTION fn_audit_log();
