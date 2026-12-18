BEGIN;

CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  google_id text UNIQUE,
  email text NOT NULL,
  password_hash text,
  name text NOT NULL,
  surname text NOT NULL,
  phone text NOT NULL,
  address text NOT NULL,
  role text NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  created_at timestamptz NOT NULL DEFAULT now(),
  -- Each account needs at least one sign-in method.
  CONSTRAINT users_sign_in CHECK (
    NULLIF(trim(password_hash), '') IS NOT NULL OR NULLIF(trim(google_id), '') IS NOT NULL
  )
);

-- Email addresses with different capitalisation belong to the same account.
CREATE UNIQUE INDEX users_email_unique ON users (lower(trim(email)));

CREATE TABLE IF NOT EXISTS google_sign_in_codes (
  code_hash text PRIMARY KEY,
  google_id text NOT NULL,
  email text NOT NULL,
  given_name text,
  family_name text,
  expires_at timestamptz NOT NULL DEFAULT now() + interval '5 minutes'
);

CREATE TABLE saved_cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  signature text NOT NULL,
  authorization_code text NOT NULL,
  billing_email text NOT NULL,
  brand text NOT NULL,
  last_four text NOT NULL CHECK (last_four ~ '^[0-9]{4}$'),
  UNIQUE (user_id, signature)
);
CREATE TABLE card_setups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE restaurant (
  -- Only one restaurant can have a record because the only allowed ID is 1.
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  name text NOT NULL,
  address text NOT NULL,
  phone text NOT NULL,
  opening_hours text NOT NULL,
  delivery_fee_cents integer NOT NULL DEFAULT 0 CHECK (delivery_fee_cents >= 0)
);

CREATE TABLE categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  icon text
);

CREATE TABLE menu_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES categories(id),
  name text NOT NULL,
  description text NOT NULL,
  image_url text NOT NULL,
  photo bytea,
  -- R45.50 is stored as 4550 cents.
  price_cents integer NOT NULL CHECK (price_cents >= 0),
  available boolean NOT NULL DEFAULT true
);

CREATE TABLE item_options (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- Deleting a menu item also removes its customisation options.
  menu_item_id uuid NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
  option_group text NOT NULL,
  name text NOT NULL,
  extra_cents integer NOT NULL DEFAULT 0 CHECK (extra_cents >= 0),
  -- Each option name can appear only once per group on the same item.
  UNIQUE (menu_item_id, option_group, name)
);

CREATE TABLE orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  delivery_address text NOT NULL,
  contact_name text NOT NULL,
  contact_phone text NOT NULL,
  subtotal_cents integer NOT NULL CHECK (subtotal_cents >= 0),
  delivery_fee_cents integer NOT NULL CHECK (delivery_fee_cents >= 0),
  -- PostgreSQL adds the delivery fee to the subtotal automatically.
  total_cents integer GENERATED ALWAYS AS (subtotal_cents + delivery_fee_cents) STORED,
  paystack_reference text UNIQUE,
  paystack_url text,
  checkout_hash text,
  payment_status text NOT NULL DEFAULT 'unpaid'
    CHECK (payment_status IN ('unpaid', 'paid', 'failed', 'refunded')),
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'preparing', 'out_for_delivery', 'completed')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Receipts keep the checkout price even if the menu price changes.
CREATE TABLE order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  -- Deleting the menu item clears only its ID here.
  menu_item_id uuid REFERENCES menu_items(id) ON DELETE SET NULL,
  name text NOT NULL,
  base_price_cents integer NOT NULL CHECK (base_price_cents >= 0),
  quantity integer NOT NULL CHECK (quantity > 0)
);

CREATE TABLE order_item_options (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_item_id uuid NOT NULL REFERENCES order_items(id) ON DELETE CASCADE,
  option_group text NOT NULL,
  name text NOT NULL,
  extra_cents integer NOT NULL CHECK (extra_cents >= 0)
);

CREATE INDEX customer_orders ON orders (user_id, created_at DESC);
-- This index speeds up status searches for paid orders only.
CREATE INDEX order_queue ON orders (status, created_at) WHERE payment_status = 'paid';
CREATE INDEX order_items_by_order ON order_items (order_id);
CREATE INDEX options_by_order_item ON order_item_options (order_item_id);

COMMIT;
