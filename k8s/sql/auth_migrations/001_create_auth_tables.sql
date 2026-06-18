CREATE TABLE IF NOT EXISTS accounts (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email varchar(150) NOT NULL,
  password_hash varchar(255),
  role varchar(30) NOT NULL DEFAULT 'user',
  status varchar(30) NOT NULL DEFAULT 'ACTIVE',
  email_verified boolean NOT NULL DEFAULT false,
  oauth_provider varchar(50),
  oauth_id varchar(200),
  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_accounts_email UNIQUE (email),
  CONSTRAINT ck_accounts_status CHECK (status IN ('ACTIVE', 'SUSPENDED', 'DELETED')),
  CONSTRAINT ck_accounts_role CHECK (role IN ('user', 'admin')),
  CONSTRAINT ck_accounts_oauth_provider CHECK (oauth_provider IS NULL OR oauth_provider IN ('google'))
);

ALTER TABLE accounts ADD COLUMN IF NOT EXISTS role varchar(30) NOT NULL DEFAULT 'user';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'ck_accounts_role'
  ) THEN
    ALTER TABLE accounts ADD CONSTRAINT ck_accounts_role CHECK (role IN ('user', 'admin'));
  END IF;
END $$;

UPDATE accounts SET role = 'admin' WHERE lower(email) = 'admin@quetxal.com';

CREATE UNIQUE INDEX IF NOT EXISTS uq_accounts_oauth_identity
  ON accounts (oauth_provider, oauth_id)
  WHERE oauth_provider IS NOT NULL AND oauth_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS profiles (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  account_id BIGINT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  name varchar(100) NOT NULL,
  name_normalized varchar(100) NOT NULL,
  avatar_url varchar(500),
  is_default boolean NOT NULL DEFAULT false,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_profiles_account_id ON profiles(account_id);

CREATE UNIQUE INDEX IF NOT EXISTS uq_profiles_account_name_active
  ON profiles (account_id, name_normalized)
  WHERE active = true AND deleted_at IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_profiles_one_default_active
  ON profiles (account_id)
  WHERE is_default = true AND active = true AND deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS sessions (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  account_id BIGINT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  jwt_id varchar(100) NOT NULL,
  refresh_token_hash varchar(255) NOT NULL,
  device_info varchar(255),
  ip_address varchar(45),
  user_agent varchar(255),
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_sessions_account_id ON sessions(account_id);
CREATE INDEX IF NOT EXISTS idx_sessions_jwt_id ON sessions(jwt_id);
CREATE INDEX IF NOT EXISTS idx_sessions_refresh_token_hash ON sessions(refresh_token_hash);

CREATE TABLE IF NOT EXISTS credential_audit (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  account_id BIGINT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  changed_field varchar(50) NOT NULL,
  old_value_hint varchar(100),
  changed_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ip_address varchar(45)
);

CREATE INDEX IF NOT EXISTS idx_credential_audit_account_id ON credential_audit(account_id);
