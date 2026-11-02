import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { shopDetailsSchema, adminShopStatusSchema } = require('../.test-build/lib/validation.js');

const shopId = '00000000-0000-4000-8000-000000000011';

test('shop details require a non-blank name and a phone number', async () => {
  assert.equal(await shopDetailsSchema.isValid({ name: 'Studio', phone: '+923001234567' }), true);
  assert.equal(await shopDetailsSchema.isValid({ name: '   ', phone: '+923001234567' }), false);
  assert.equal(await shopDetailsSchema.isValid({ name: 'Studio', phone: 'abc' }), false);
  assert.equal(await shopDetailsSchema.isValid({ name: 'Studio', phone: '+923001234567', owner: 'x' }, { strict: true }), false);
});

test('admin shop status requires a uuid and a real boolean', async () => {
  assert.equal(await adminShopStatusSchema.isValid({ shopId, active: false }), true);
  assert.equal(await adminShopStatusSchema.isValid({ shopId, active: 'false' }), false);
  assert.equal(await adminShopStatusSchema.isValid({ shopId: 'not-a-uuid', active: true }), false);
  assert.equal(await adminShopStatusSchema.isValid({ shopId, active: true, extra: 1 }, { strict: true }), false);
});
