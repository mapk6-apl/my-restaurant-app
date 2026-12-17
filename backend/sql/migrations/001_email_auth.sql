BEGIN;

ALTER TABLE users
  ALTER COLUMN google_id DROP NOT NULL,
  ADD COLUMN password_hash text,
  ADD CONSTRAINT users_sign_in CHECK (
    NULLIF(trim(password_hash), '') IS NOT NULL OR NULLIF(trim(google_id), '') IS NOT NULL
  );

CREATE UNIQUE INDEX users_email_unique ON users (lower(trim(email)));

COMMIT;
