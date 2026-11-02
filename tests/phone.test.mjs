import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { normalizePakistanPhone, isPakistanPhone } = require('../.test-build/lib/phone.js');
const { shopDetailsSchema, ownerProvisionSchema } = require('../.test-build/lib/validation.js');

test('mobile numbers normalize to +92 from local and international forms', () => {
  const variants = [
    '03001234567',
    '0300 1234567',
    '0300-123-4567',
    '0300.123.4567',
    '(0300) 1234567',
    '+923001234567',
    '+92 300 1234567',
    '+92 (300) 123-4567',
    '0092 300 1234567',
    '00923001234567',
    '92 300 1234567',
    '3001234567',
  ];
  for (const value of variants) {
    assert.equal(normalizePakistanPhone(value), '+923001234567', value);
  }
});

test('landline numbers normalize to +92 and keep their area code', () => {
  assert.equal(normalizePakistanPhone('042 1234567'), '+92421234567');
  assert.equal(normalizePakistanPhone('042-12345678'), '+924212345678');
  assert.equal(normalizePakistanPhone('021 12345678'), '+922112345678');
  assert.equal(normalizePakistanPhone('051 1234567'), '+92511234567');
  assert.equal(normalizePakistanPhone('+92 42 1234567'), '+92421234567');
  assert.equal(normalizePakistanPhone('0092 51 1234567'), '+92511234567');
});

test('letters, wrong lengths and non-Pakistani numbers are rejected', () => {
  const invalid = [
    '',
    '   ',
    'abc',
    '0300ABC1234',
    '0300123456',
    '030012345678',
    '1234567',
    '+91 9876543210',
    '+971 50 1234567',
    '+1 415 555 2671',
    '0300 123456', // one digit short
    '0300 12345678', // one digit long
    '+92300123456', // international mobile short
    '00923001234567x',
  ];
  for (const value of invalid) {
    assert.equal(normalizePakistanPhone(value), null, value);
    assert.equal(isPakistanPhone(value), false, value);
  }
  assert.equal(normalizePakistanPhone(null), null);
  assert.equal(normalizePakistanPhone(undefined), null);
  assert.equal(normalizePakistanPhone(3001234567), null);
});

test('shop details normalize the phone to canonical storage form', async () => {
  const value = await shopDetailsSchema.validate({ name: '  Studio  ', phone: '0300-1234567' });
  assert.equal(value.phone, '+923001234567');
  assert.equal(value.name, 'Studio');
});

test('owner provisioning normalizes the phone and rejects invalid numbers', async () => {
  const base = {
    email: 'owner@example.com',
    password: 'long-password-123',
    ownerName: 'Owner',
    shopName: 'Shop',
  };
  const value = await ownerProvisionSchema.validate({ ...base, phone: '042 1234567' });
  assert.equal(value.phone, '+92421234567');
  for (const phone of ['0300ABC1234', '+91 9876543210', '12345', '0300123456']) {
    await assert.rejects(ownerProvisionSchema.validate({ ...base, phone }));
  }
});
