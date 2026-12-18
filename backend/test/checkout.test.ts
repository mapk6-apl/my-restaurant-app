import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { quoteCart } from '../src/routes/checkout.ts';

const id = randomUUID();
const milk = randomUUID();
const food = randomUUID();
const db = { query: async () => ({ rows: [
  { id, name: "Latte", option_name: "Oat", delivery_fee_cents: 1500, price_cents: 4000, option_id: milk, option_group: 'Milk', extra_cents: 500 },
  { id: food, name: "Toast", option_name: null, extra_cents: null, delivery_fee_cents: 1500, price_cents: 3500, option_id: null, option_group: null },
] }) };
const drink = { id, optionIds: [milk], quantity: 2, price: 1 };

test('uses menu prices for extras and items without options', async () => {
  const quote = await quoteCart(db, [drink, { id: food, quantity: 1, optionIds: [] }]);
  assert.ok(quote);
  assert.deepEqual(quote.totals, [9000, 3500]);
  assert.equal(quote.subtotalCents, 12500);
  assert.equal(quote.deliveryFeeCents, 1500);
  assert.equal(quote.totalCents, 14000);
});

test('rejects unavailable items, invalid quantities and invalid options', async () => {
  for (const change of [{ id: randomUUID() }, { quantity: -1 }, { quantity: 1.5 },
    { optionIds: [] }, { optionIds: [milk, milk] }, { id: food }]) {
    assert.equal(await quoteCart(db, [{ ...drink, ...change }]), null);
  }
  assert.equal(await quoteCart(db, []), null);
});
