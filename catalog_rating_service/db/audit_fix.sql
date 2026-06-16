-- Auditoria db_catalog 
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

DROP TRIGGER IF EXISTS trg_audit_contents_v2 ON contents;
CREATE TRIGGER trg_audit_contents_v2
  AFTER INSERT OR UPDATE OR DELETE ON contents
  FOR EACH ROW EXECUTE FUNCTION fn_audit_log();

DROP TRIGGER IF EXISTS trg_audit_ratings_v2 ON ratings;
CREATE TRIGGER trg_audit_ratings_v2
  AFTER INSERT OR UPDATE OR DELETE ON ratings
  FOR EACH ROW EXECUTE FUNCTION fn_audit_log();

SELECT 'fn_audit_log instalada' AS fn_status,
       (SELECT count(*) FROM pg_trigger WHERE tgname LIKE '%v2%') AS triggers_v2;
