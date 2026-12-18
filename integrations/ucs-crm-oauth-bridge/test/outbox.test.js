import test from 'node:test';
import assert from 'node:assert/strict';
import { createOutboxRecord, transitionOutbox, assertDurableOutboxAdapter } from '../src/outbox.js';

test('outbox enforces legal transitions', () => {
  const record = createOutboxRecord({ eventId: 'evt-1', taskId: 'task-1', payloadSha256: 'a'.repeat(64) });
  const leased = transitionOutbox(record, 'leased', { leaseOwner: 'worker-1' });
  assert.equal(leased.state, 'leased');
  assert.throws(() => transitionOutbox(leased, 'pending'));
});

test('outbox requires a declared durable atomic adapter', () => {
  const adapter = { durable: true, atomic: true, insertIfAbsent() {}, lease() {}, transition() {} };
  assert.equal(assertDurableOutboxAdapter(adapter), true);
  assert.throws(() => assertDurableOutboxAdapter({ insertIfAbsent() {}, lease() {}, transition() {} }));
});
