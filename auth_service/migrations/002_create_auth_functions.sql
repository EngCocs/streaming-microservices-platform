CREATE OR REPLACE FUNCTION count_profiles_by_account(p_account_id BIGINT)
RETURNS integer
LANGUAGE sql
STABLE
AS $$
  SELECT COUNT(*)::integer
  FROM profiles
  WHERE account_id = p_account_id
    AND active = true
    AND deleted_at IS NULL;
$$;

CREATE OR REPLACE FUNCTION create_account_with_default_profile(
  p_email varchar,
  p_password_hash varchar,
  p_profile_name varchar DEFAULT 'Principal',
  p_email_verified boolean DEFAULT false,
  p_oauth_provider varchar DEFAULT NULL,
  p_oauth_id varchar DEFAULT NULL
)
RETURNS TABLE (
  account_id BIGINT,
  account_email varchar,
  account_status varchar,
  account_email_verified boolean,
  account_created_at timestamptz,
  profile_id BIGINT,
  profile_name varchar,
  profile_avatar_url varchar,
  profile_is_default boolean,
  profile_created_at timestamptz
)
LANGUAGE plpgsql
AS $$
DECLARE
  v_account_id BIGINT;
  v_profile_id BIGINT;
BEGIN
  INSERT INTO accounts (
    email,
    password_hash,
    email_verified,
    oauth_provider,
    oauth_id
  )
  VALUES (
    lower(trim(p_email)),
    p_password_hash,
    p_email_verified,
    p_oauth_provider,
    p_oauth_id
  )
  RETURNING id INTO v_account_id;

  INSERT INTO profiles (
    account_id,
    name,
    name_normalized,
    active,
    is_default
  )
  VALUES (
    v_account_id,
    p_profile_name,
    lower(trim(p_profile_name)),
    true,
    true
  )
  RETURNING id INTO v_profile_id;

  RETURN QUERY
  SELECT
    a.id,
    a.email,
    a.status,
    a.email_verified,
    a.created_at,
    p.id,
    p.name,
    p.avatar_url,
    p.is_default,
    p.created_at
  FROM accounts a
  JOIN profiles p ON p.account_id = a.id
  WHERE a.id = v_account_id
    AND p.id = v_profile_id;
END;
$$;
