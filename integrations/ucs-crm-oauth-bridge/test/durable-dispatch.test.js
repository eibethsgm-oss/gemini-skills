import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createOutboxEnvelope, enqueueOutbox, claimOutbox, finishOutbox, claimInboundEvent } from '../src/durable-outbox.js';
import { createDispatchEvent, enqueueDispatch } from '../src/dispatch.js';
import { receiveDispatch } from '../src/receiver.js';

class AtomicTestStore {
  durable = true; atomic = true;
  outbox = new Map(); idempotency = new Map(); nonces = new Map(); receipts = new Map();
  async insertOutbox(record) {
    const existingId = this.outbox.has(record.eventId) ? record.eventId : this.idempotency.get(record.idempotencyKey);
    if (existingId) return { kind: 'existing', record: this.outbox.get(existingId) };
    this.outbox.set(record.eventId, record); this.idempotency.set(record.idempotencyKey, record.eventId);
    return { kind: 'inserted', record };
  }
  async claimOutbox({ workerId, now, leaseUntil, maxAttempts }) {
    const n = Date.parse(now);
    for (const r of this.outbox.values()) {
      if (r.attempts >= maxAttempts) { r.state = 'dead'; continue; }
      if ((['pending','retry'].includes(r.state) && Date.parse(r.availableAt ?? r.createdAt) <= n) ||
          (r.state === 'leased' && Date.parse(r.leaseUntil) <= n)) {
        r.state = 'leased'; r.leaseOwner = workerId; r.leaseUntil = leaseUntil; r.attempts++;
        return { ...r };
      }
    }
    return null;
  }
  async finishOutbox({ eventId, workerId, outcome, errorCode }) {
    const r = this.outbox.get(eventId);
    if (!r || r.state !== 'leased' || r.leaseOwner !== workerId) return null;
    r.state = outcome; r.leaseOwner = null; r.leaseUntil = null; r.lastError = errorCode;
    if (outcome === 'retry') r.availableAt = new Date(Date.now() - 1000).toISOString();
    return { ...r };
  }
  async claimNonce({ nonce, expiresAt }) {
    if (this.nonces.has(nonce)) return false;
    this.nonces.set(nonce, expiresAt); return true;
  }
  async claimInboundReceipt(input) {
    const old = this.receipts.get(input.eventId);
    if (old) return old.payloadSha256 === input.payloadSha256 && old.taskId === input.taskId ? { kind: 'duplicate' } : { kind: 'conflict' };
    this.receipts.set(input.eventId, input); return { kind: 'accepted' };
  }
}
const store = () => new AtomicTestStore();
const taskId = '11111111-1111-4111-8111-111111111111';
const correlationId = '22222222-2222-4222-8222-222222222222';
const payload = { task: 'build', nested: { z: 1, a: 2 } };
const makeEvent = () => createDispatchEvent({
  taskId, correlationId, idempotencyKey: 'idempotency-key-0001',
  sourceSystem: 'ucs_app_a', targetSystem: 'ucs_app_b',
  actor: { actor_type: 'human', actor_id: 'owner-1' }, operation: 'workspace.execute',
  capabilityScope: ['workspace:execute'], approvalReference: 'approval-1', payload
});

test('outbox enqueue is idempotent for same event and rejects changed payload', async () => {
  const s = store();
  const record = createOutboxEnvelope({ eventId: taskId, taskId: correlationId, idempotencyKey: 'idem-key-00000001', payloadSha256: 'a'.repeat(64), body: '{}', requestAuth: { timestamp: '1', nonce: 'nonce-0000000000001', signature: 'a'.repeat(64), method: 'POST', path: '/dispatch' } });
  assert.equal((await enqueueOutbox(s, record)).duplicate, false);
  assert.equal((await enqueueOutbox(s, record)).duplicate, true);
  await assert.rejects(() => enqueueOutbox(s, { ...record, eventId: correlationId }), { code: 'IDEMPOTENCY_CONFLICT' });
  await assert.rejects(() => enqueueOutbox(s, { ...record, payloadSha256: 'b'.repeat(64) }), { code: 'IDEMPOTENCY_CONFLICT' });
});

test('only lease owner may complete an outbox record', async () => {
  const s = store();
  await enqueueOutbox(s, createOutboxEnvelope({ eventId: taskId, taskId: correlationId, idempotencyKey: 'idem-key-00000002', payloadSha256: 'a'.repeat(64), body: '{}', requestAuth: { timestamp: '1', nonce: 'nonce-0000000000002', signature: 'a'.repeat(64), method: 'POST', path: '/dispatch' } }));
  const lease = await claimOutbox(s, { workerId: 'worker-a' });
  assert.equal(lease.state, 'leased');
  await assert.rejects(() => finishOutbox(s, { eventId: taskId, workerId: 'worker-b', outcome: 'sent' }), { code: 'LEASE_LOST' });
  assert.equal((await finishOutbox(s, { eventId: taskId, workerId: 'worker-a', outcome: 'sent' })).state, 'sent');
});

test('dispatch signs canonical payload and stores raw body digest', async () => {
  const s = store(), e = makeEvent();
  const queued = await enqueueDispatch({ store: s, event: e, signingSecret: 'test-only-secret', timestamp: '1766000000000', nonce: 'nonce-value-long-enough-0001' });
  assert.equal(queued.accepted, true);
  assert.equal(queued.request.signature.length, 64);
  assert.equal(queued.record.payloadSha256, createHash('sha256').update(queued.request.rawBody).digest('hex'));
  assert.equal(queued.record.requestAuth.signature, queued.request.signature);
});

test('receiver accepts first delivery and rejects a replayed nonce', async () => {
  const s = store(), e = makeEvent(), secret = 'test-only-secret';
  const q = (await enqueueDispatch({ store: s, event: e, signingSecret: secret, timestamp: '1766000000000', nonce: 'nonce-value-long-enough-0002' })).request;
  const receive = (nonce) => receiveDispatch({ store: s, secret, timestamp: q.timestamp, nonce, method: q.method, path: q.path, rawBody: q.rawBody, signature: q.signature, nowMs: Number(q.timestamp), authorize: async () => true });
  const first = await receive(q.nonce);
  assert.equal(first.accepted, true);
  assert.equal(first.status, 202);
  const replay = await receive(q.nonce);
  assert.equal(replay.accepted, false);
  assert.equal(replay.reason, 'replay_detected');
});

test('receiver treats duplicate event id as idempotent with fresh valid nonce', async () => {
  const s = store(), e = makeEvent(), secret = 'test-only-secret';
  const q = (await enqueueDispatch({ store: s, event: e, signingSecret: secret, timestamp: '1766000000000', nonce: 'nonce-value-long-enough-0003' })).request;
  const { signRequest } = await import('../src/security.js');
  const receive = async (nonce) => receiveDispatch({
    store: s, secret, timestamp: q.timestamp, nonce, method: q.method, path: q.path, rawBody: q.rawBody,
    signature: signRequest({ secret, timestamp: q.timestamp, nonce, method: q.method, path: q.path, rawBody: q.rawBody }),
    nowMs: Number(q.timestamp), authorize: async () => true
  });
  assert.equal((await receive('nonce-value-long-enough-0004')).duplicate, false);
  assert.equal((await receive('nonce-value-long-enough-0005')).duplicate, true);
});

test('receiver rejects unauthorized task and changed-payload event replay', async () => {
  const s = store(), e = makeEvent(), secret = 'test-only-secret';
  const q = (await enqueueDispatch({ store: s, event: e, signingSecret: secret, timestamp: '1766000000000', nonce: 'nonce-value-long-enough-0006' })).request;
  const { signRequest } = await import('../src/security.js');
  const nonce = 'nonce-value-long-enough-0007';
  const signature = signRequest({ secret, timestamp: q.timestamp, nonce, method: q.method, path: q.path, rawBody: q.rawBody });
  const denied = await receiveDispatch({ store: s, secret, timestamp: q.timestamp, nonce, method: q.method, path: q.path, rawBody: q.rawBody, signature, nowMs: Number(q.timestamp), authorize: async () => false });
  assert.equal(denied.status, 403);
  await claimInboundEvent(s, { eventId: taskId, taskId: correlationId, payloadSha256: 'a'.repeat(64) });
  await assert.rejects(() => claimInboundEvent(s, { eventId: taskId, taskId: correlationId, payloadSha256: 'b'.repeat(64) }), { code: 'REPLAY_PAYLOAD_CONFLICT' });
});
