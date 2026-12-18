CREATE TABLE IF NOT EXISTS google_sign_in_codes (
  code_hash text PRIMARY KEY,
  google_id text NOT NULL,
  email text NOT NULL,
  given_name text,
  family_name text,
  expires_at timestamptz NOT NULL DEFAULT now() + interval '5 minutes'
);
