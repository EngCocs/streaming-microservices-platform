CREATE OR REPLACE FUNCTION set_accounts_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_accounts_updated_at ON accounts;

CREATE TRIGGER trg_accounts_updated_at
BEFORE UPDATE ON accounts
FOR EACH ROW
EXECUTE FUNCTION set_accounts_updated_at();

CREATE OR REPLACE FUNCTION mask_email_for_audit(p_email varchar)
RETURNS varchar
LANGUAGE plpgsql
AS $$
DECLARE
  v_local varchar;
  v_domain varchar;
BEGIN
  IF p_email IS NULL OR position('@' IN p_email) = 0 THEN
    RETURN NULL;
  END IF;

  v_local := split_part(p_email, '@', 1);
  v_domain := split_part(p_email, '@', 2);
  RETURN left(v_local, 1) || '***@' || v_domain;
END;
$$;

CREATE OR REPLACE FUNCTION audit_account_credentials()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF OLD.email IS DISTINCT FROM NEW.email THEN
    INSERT INTO credential_audit (account_id, changed_field, old_value_hint)
    VALUES (OLD.id, 'email', mask_email_for_audit(OLD.email));
  END IF;

  IF OLD.password_hash IS DISTINCT FROM NEW.password_hash THEN
    INSERT INTO credential_audit (account_id, changed_field, old_value_hint)
    VALUES (OLD.id, 'password_hash', 'password_changed');
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_accounts_credential_audit ON accounts;

CREATE TRIGGER trg_accounts_credential_audit
AFTER UPDATE OF email, password_hash ON accounts
FOR EACH ROW
EXECUTE FUNCTION audit_account_credentials();
