ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS is_child boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS parental_control_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS parental_pin_hash varchar(255),
  ADD COLUMN IF NOT EXISTS max_allowed_rating varchar(20) NOT NULL DEFAULT 'ALL';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'ck_profiles_max_allowed_rating'
  ) THEN
    ALTER TABLE profiles
      ADD CONSTRAINT ck_profiles_max_allowed_rating
      CHECK (max_allowed_rating IN ('ALL', 'PG13', 'R'));
  END IF;
END $$;
