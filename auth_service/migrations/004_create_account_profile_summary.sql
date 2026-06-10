CREATE OR REPLACE VIEW account_profile_summary AS
SELECT
  a.id AS account_id,
  a.email,
  a.status,
  count(p.id)::integer AS total_profiles,
  max(CASE WHEN p.is_default THEN p.name ELSE NULL END) AS default_profile_name,
  a.created_at
FROM accounts a
LEFT JOIN profiles p
  ON p.account_id = a.id
  AND p.active = true
  AND p.deleted_at IS NULL
GROUP BY a.id, a.email, a.status, a.created_at;
