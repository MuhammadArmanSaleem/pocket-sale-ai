import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { orderCreateSchema, orderIdSchema } = require('../.test-build/lib/validation.js');

const variantId = '00000000-0000-4000-8000-000000000031';
const otherVariantId = '00000000-0000-4000-8000-000000000032';
const conversationId = '00000000-0000-4000-8000-000000000011';

const base = {
  customerName: 'Ayesha Khan',
  customerPhone: '+923001234567',
  deliveryCharge: 150,
  conversationId: null,
  items: [{ variantId, quantity: 2 }],
};

test('order creation normalizes the phone and defaults the conversation link', async () => {
  const value = await orderCreateSchema.validate({
    ...base,
    customerPhone: '0300-1234567',
    conversationId: undefined,
  });
  assert.equal(value.customerPhone, '+923001234567');
  assert.equal(value.conversationId, null);
  assert.equal(value.items[0].variantId, variantId);
  assert.equal(value.items[0].quantity, 2);
});

test('order creation links a conversation when one is provided', async () => {
  const value = await orderCreateSchema.validate({ ...base, conversationId });
  assert.equal(value.conversationId, conversationId);
});

test('order creation rejects invalid customer details and delivery charges', async () => {
  const cases = [
    { ...base, customerName: '' },
    { ...base, customerName: '   ' },
    { ...base, customerName: 'a'.repeat(201) },
    { ...base, customerPhone: '12345' },
    { ...base, customerPhone: '+91 9876543210' },
    { ...base, deliveryCharge: -1 },
    { ...base, deliveryCharge: 0.005 },
    { ...base, deliveryCharge: 1000000 },
    { ...base, conversationId: 'not-a-uuid' },
  ];
  for (const input of cases) {
    await assert.rejects(orderCreateSchema.validate(input), JSON.stringify(input));
  }
});

test('order creation requires unique, in-range item quantities', async () => {
  const cases = [
    { ...base, items: [] },
    { ...base, items: [{ variantId: 'not-a-uuid', quantity: 1 }] },
    { ...base, items: [{ variantId, quantity: 0 }] },
    { ...base, items: [{ variantId, quantity: 100 }] },
    { ...base, items: [{ variantId, quantity: 1.5 }] },
    { ...base, items: [{ variantId, quantity: 1 }, { variantId, quantity: 2 }] },
    { ...base, items: Array.from({ length: 51 }, (_, index) => ({ variantId, quantity: index })) },
  ];
  for (const input of cases) {
    await assert.rejects(orderCreateSchema.validate(input));
  }
});

test('order creation accepts multiple distinct variants and zero delivery charge', async () => {
  const value = await orderCreateSchema.validate({
    ...base,
    deliveryCharge: 0,
    items: [
      { variantId, quantity: 1 },
      { variantId: otherVariantId, quantity: 99 },
    ],
  });
  assert.equal(value.items.length, 2);
  assert.equal(value.deliveryCharge, 0);
});

test('strict order validation rejects coerced numbers and unknown fields', async () => {
  for (const input of [
    { ...base, deliveryCharge: '150' },
    { ...base, items: [{ variantId, quantity: '2' }] },
  ]) {
    await assert.rejects(orderCreateSchema.validate(input, { strict: true }));
  }
  await assert.rejects(orderCreateSchema.validate({ ...base, total: 1 }, { strict: true }));
  await assert.rejects(orderCreateSchema.validate({
    ...base,
    items: [{ variantId, quantity: 1, price: 1 }],
  }, { strict: true }));
});

test('order actions require a UUID order id', async () => {
  assert.equal((await orderIdSchema.validate({ orderId: variantId })).orderId, variantId);
  await assert.rejects(orderIdSchema.validate({ orderId: 'not-a-uuid' }));
  await assert.rejects(orderIdSchema.validate({ orderId: variantId, status: 'confirmed' }, { strict: true }));
});
