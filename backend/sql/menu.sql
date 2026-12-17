-- Fixed IDs prevent duplicate items if an admin renames a dish.
WITH categories_added AS (
  INSERT INTO categories (name)
  VALUES ('Coffee'), ('Food')
  ON CONFLICT (name) DO NOTHING
  RETURNING id, name
),
menu_categories AS (
  SELECT id, name FROM categories
  UNION ALL
  SELECT id, name FROM categories_added
),
menu (id, category, name, description, photo, price, available) AS (
  VALUES
    ('7ed40f31-7f94-4b90-962a-6140d055e001', 'Coffee', 'Iced latte',
     'Espresso and cold milk served over ice.', 'iced-latte.png', 4000, true),
    ('7ed40f31-7f94-4b90-962a-6140d055e002', 'Coffee', 'Cappuccino',
     'Espresso with steamed milk and a thick layer of foam.', 'cappuccino.png', 3300, true),
    ('7ed40f31-7f94-4b90-962a-6140d055e003', 'Food', 'Croissant',
     'Flaky layers of butter pastry.', 'butter-croissant.png', 3500, true),
    ('7ed40f31-7f94-4b90-962a-6140d055e004', 'Food', 'Pesto toastie',
     'Toasted sandwich with chicken, basil pesto and greens.', 'pesto-toastie.png', 7500, false)
),
new_items AS (
  INSERT INTO menu_items (id, category_id, name, description, image_url, price_cents, available)
  SELECT m.id::uuid, c.id, m.name, m.description, '/images/menu/' || m.photo, m.price, m.available
  FROM menu m JOIN menu_categories c ON c.name = m.category
  ON CONFLICT (id) DO NOTHING
  RETURNING id, category_id, name
),
-- Small is the base price. Medium adds R5 and large adds R15.
options (group_name, name, extra_cents) AS (
  VALUES
    ('Size', 'Small', 0), ('Size', 'Medium', 500), ('Size', 'Large', 1500),
    ('Milk', 'Whole', 0), ('Milk', 'Oat', 500), ('Milk', 'Soy', 0),
    ('Sweetness', 'None', 0), ('Sweetness', 'Regular', 0), ('Sweetness', 'Extra', 0)
),
new_options AS (
  INSERT INTO item_options (menu_item_id, option_group, name, extra_cents)
  SELECT i.id, o.group_name, o.name, o.extra_cents
  FROM new_items i JOIN menu_categories c ON i.category_id = c.id
  CROSS JOIN options o
  WHERE c.name = 'Coffee'
)
SELECT name FROM new_items;
