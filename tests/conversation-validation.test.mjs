import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const {
  conversationReplySchema,
  conversationHandlingSchema,
  conversationIngestSchema,
} = require('../.test-build/lib/validation.js');

const conversationId = '00000000-0000-4000-8000-000000000011';
const shopId = '00000000-0000-4000-8000-000000000021';

test('conversation replies require an id and a nonblank message', async () => {
  const value = await conversationReplySchema.validate({ conversationId, body: '  Thanks  ' });
  assert.equal(value.conversationId, conversationId);
  assert.equal(value.body, '  Thanks  ');
  for (const body of ['', '   ', 'a'.repeat(4001)]) {
    await assert.rejects(conversationReplySchema.validate({ conversationId, body }), body.slice(0, 8));
  }
  await assert.rejects(conversationReplySchema.validate({ conversationId: 'not-a-uuid', body: 'Hi' }));
  await assert.rejects(conversationReplySchema.validate({ conversationId, body: 'Hi', extra: true }, { strict: true }));
});

test('conversation handling accepts AI or seller only', async () => {
  for (const handling of ['ai', 'seller']) {
    const value = await conversationHandlingSchema.validate({ conversationId, handling });
    assert.equal(value.handling, handling);
  }
  await assert.rejects(conversationHandlingSchema.validate({ conversationId, handling: 'owner' }));
  await assert.rejects(conversationHandlingSchema.validate({ conversationId }));
});

test('ingestion normalizes the phone and applies safe defaults', async () => {
  const value = await conversationIngestSchema.validate({
    shopId,
    customerPhone: '0300-1234567',
    message: '  Black large available?  ',
  });
  assert.equal(value.customerPhone, '+923001234567');
  assert.equal(value.customerName, '');
  assert.equal(value.intent, 'other');
  assert.equal(value.externalMessageId, null);
  assert.equal(value.message, '  Black large available?  ');
});

test('ingestion rejects invalid phones, blank messages and unknown fields', async () => {
  const base = { shopId, customerPhone: '+923001234567', message: 'Hello' };
  for (const customerPhone of ['12345', '+91 9876543210', '0300123456']) {
    await assert.rejects(conversationIngestSchema.validate({ ...base, customerPhone }), customerPhone);
  }
  for (const message of ['', '   ', 'a'.repeat(4001)]) {
    await assert.rejects(conversationIngestSchema.validate({ ...base, message }), message.slice(0, 8));
  }
  await assert.rejects(conversationIngestSchema.validate({ ...base, intent: 'payment' }));
  await assert.rejects(conversationIngestSchema.validate({ ...base, customerName: 'a'.repeat(201) }));
  await assert.rejects(conversationIngestSchema.validate({ ...base, externalMessageId: 'a'.repeat(201) }));
  await assert.rejects(conversationIngestSchema.validate({ ...base, shopId: 'not-a-uuid' }));
  await assert.rejects(conversationIngestSchema.validate({ ...base, extra: true }, { stripUnknown: false }));
});
