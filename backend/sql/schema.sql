-- Run once on an empty database. All amounts are in South African cents.
BEGIN;

CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  google_id text UNIQUE NOT NULL,
  email text NOT NULL,
  name text NOT NULL,
  surname text NOT NULL,
  phone text NOT NULL,
  address text NOT NULL,
  role text NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  stripe_customer_id text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE payment_methods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  stripe_payment_method_id text UNIQUE NOT NULL,
  brand text NOT NULL,
  last_four text NOT NULL CHECK (last_four ~ '^[0-9]{4}$'),
  expiry_month integer NOT NULL CHECK (expiry_month BETWEEN 1 AND 12),
  expiry_year integer NOT NULL CHECK (expiry_year >= 2000)
);

CREATE TABLE restaurant (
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
  price_cents integer NOT NULL CHECK (price_cents >= 0),
  available boolean NOT NULL DEFAULT true
);

CREATE TABLE item_options (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  menu_item_id uuid NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
  option_group text NOT NULL,
  name text NOT NULL,
  extra_cents integer NOT NULL DEFAULT 0 CHECK (extra_cents >= 0),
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
  total_cents integer GENERATED ALWAYS AS (subtotal_cents + delivery_fee_cents) STORED,
  stripe_payment_intent_id text UNIQUE,
  payment_status text NOT NULL DEFAULT 'unpaid'
    CHECK (payment_status IN ('unpaid', 'paid', 'failed', 'refunded')),
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'preparing', 'out_for_delivery', 'completed')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Keep the original names and prices on receipts when menu items change.
CREATE TABLE order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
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
CREATE INDEX order_queue ON orders (status, created_at) WHERE payment_status = 'paid';
CREATE INDEX order_items_by_order ON order_items (order_id);
CREATE INDEX options_by_order_item ON order_item_options (order_item_id);

COMMIT;
