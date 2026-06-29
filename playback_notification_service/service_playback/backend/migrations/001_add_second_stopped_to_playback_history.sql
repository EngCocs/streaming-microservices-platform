ALTER TABLE playback_history
  ADD COLUMN IF NOT EXISTS second_stopped INT NOT NULL DEFAULT 0;

UPDATE playback_history
SET second_stopped = minute_stopped * 60
WHERE second_stopped = 0 AND minute_stopped > 0;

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

GRANT SELECT, INSERT, UPDATE, DELETE ON playback_history TO playback_user;
GRANT SELECT ON v_continue_watching TO playback_user;
