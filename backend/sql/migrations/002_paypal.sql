BEGIN;
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS paypal_order_id text UNIQUE,
  ADD COLUMN IF NOT EXISTS paypal_capture_id text UNIQUE,
  ADD COLUMN IF NOT EXISTS paypal_usd_cents integer CHECK (paypal_usd_cents > 0),
  ADD COLUMN IF NOT EXISTS checkout_hash text;
COMMIT;
