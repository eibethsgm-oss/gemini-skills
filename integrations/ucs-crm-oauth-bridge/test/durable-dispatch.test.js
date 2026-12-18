import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createOutboxEnvelope, enqueueOutbox, claimOutbox, finishOutbox, claimInboundEvent } from '../src/durable-outbox.js';
import { createDispatchEvent, enqueueDispatch, deliverOne } from '../src/dispatch.js';
import { receiveDispatch } from '../src/receiver.js';
import { signRequest } from '../src/security.js';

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
  async updateLeaseAuth({ eventId, workerId, requestAuth }) {
    const r = this.outbox.get(eventId);
    if (!r || r.state !== 'leased' || r.leaseOwner !== workerId) return false;
    r.requestAuth = requestAuth; return true;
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
  capabilityScope: ['workspace.execute'], approvalReference: 'approval-1', payload
});

test('outbox enqueue is idempotent for same event and rejects changed identity or payload', async () => {
  const s = store();
  const record = createOutboxEnvelope({ eventId: taskId, taskId: correlationId, idempotencyKey: 'idem-key-00000001', payloadSha256: 'a'.repeat(64), body: '{}' });
  assert.equal((await enqueueOutbox(s, record)).duplicate, false);
  assert.equal((await enqueueOutbox(s, record)).duplicate, true);
  await assert.rejects(() => enqueueOutbox(s, { ...record, eventId: correlationId }), { code: 'IDEMPOTENCY_CONFLICT' });
  await assert.rejects(() => enqueueOutbox(s, { ...record, payloadSha256: 'b'.repeat(64) }), { code: 'IDEMPOTENCY_CONFLICT' });
});

test('only lease owner may complete an outbox record', async () => {
  const s = store();
  await enqueueOutbox(s, createOutboxEnvelope({ eventId: taskId, taskId: correlationId, idempotencyKey: 'idem-key-00000002', payloadSha256: 'a'.repeat(64), body: '{}' }));
  const lease = await claimOutbox(s, { workerId: 'worker-a' });
  assert.equal(lease.state, 'leased');
  await assert.rejects(() => finishOutbox(s, { eventId: taskId, workerId: 'worker-b', outcome: 'sent' }), { code: 'LEASE_LOST' });
  assert.equal((await finishOutbox(s, { eventId: taskId, workerId: 'worker-a', outcome: 'sent' })).state, 'sent');
});

test('dispatch is durably enqueued without signing until a worker delivers it', async () => {
  const s = store(), e = makeEvent();
  const queued = await enqueueDispatch({ store: s, event: e });
  assert.equal(queued.accepted, true);
  assert.equal(queued.record.requestAuth, undefined);
  assert.equal(queued.record.payloadSha256, createHash('sha256').update(queued.record.body).digest('hex'));
});

test('delivery signs each attempt freshly and receiver accepts it', async () => {
  const s = store(), e = makeEvent(), secret = 'test-only-secret';
  await enqueueDispatch({ store: s, event: e });
  let received;
  const result = await deliverOne({
    store: s, workerId: 'worker-1', signingSecret: secret,
    transport: async ({ body, auth }) => {
      received = await receiveDispatch({
        store: s, secret, timestamp: auth.timestamp, nonce: auth.nonce, method: auth.method,
        path: auth.path, rawBody: Buffer.from(body), signature: auth.signature,
        nowMs: Number(auth.timestamp), authorize: async () => true
      });
      return { ok: received.accepted };
    }
  });
  assert.equal(result.delivered, true);
  assert.equal(received.status, 202);
  assert.equal(s.outbox.get(e.event_id).state, 'sent');
  assert.equal(s.outbox.get(e.event_id).requestAuth.signature.length, 64);
});

test('delivery failure retries and later succeeds with a new nonce', async () => {
  const s = store(), e = makeEvent();
  await enqueueDispatch({ store: s, event: e });
  const failed = await deliverOne({ store: s, workerId: 'worker-1', signingSecret: 'secret', transport: async () => ({ ok: false, code: 'TEMPORARY' }) });
  assert.equal(failed.state, 'retry');
  const succeeded = await deliverOne({ store: s, workerId: 'worker-2', signingSecret: 'secret', transport: async () => ({ ok: true }) });
  assert.equal(succeeded.delivered, true);
  assert.equal(s.outbox.get(e.event_id).state, 'sent');
});

test('receiver rejects a replayed nonce', async () => {
  const s = store(), e = makeEvent(), secret = 'test-only-secret';
  const body = JSON.stringify(e), rawBody = Buffer.from(body), timestamp = String(Date.now()), nonce = 'nonce-value-long-enough-0001', path = '/dispatch';
  const signature = signRequest({ secret, timestamp, nonce, method: 'POST', path, rawBody });
  const input = { store: s, secret, timestamp, nonce, method: 'POST', path, rawBody, signature, nowMs: Number(timestamp), authorize: async () => true };
  assert.equal((await receiveDispatch(input)).accepted, true);
  const replay = await receiveDispatch(input);
  assert.equal(replay.reason, 'replay_detected');
});

test('receiver treats duplicate event id as idempotent with fresh valid nonce', async () => {
  const s = store(), e = makeEvent(), secret = 'test-only-secret';
  const rawBody = Buffer.from(JSON.stringify(e)), timestamp = String(Date.now()), path = '/dispatch';
  const receive = async (nonce) => receiveDispatch({
    store: s, secret, timestamp, nonce, method: 'POST', path, rawBody,
    signature: signRequest({ secret, timestamp, nonce, method: 'POST', path, rawBody }),
    nowMs: Number(timestamp), authorize: async () => true
  });
  assert.equal((await receive('nonce-value-long-enough-0002')).duplicate, false);
  assert.equal((await receive('nonce-value-long-enough-0003')).duplicate, true);
});

test('inbound event ID cannot be reused with a different payload hash', async () => {
  const s = store();
  await claimInboundEvent(s, { eventId: taskId, taskId: correlationId, payloadSha256: 'a'.repeat(64) });
  await assert.rejects(() => claimInboundEvent(s, { eventId: taskId, taskId: correlationId, payloadSha256: 'b'.repeat(64) }), { code: 'REPLAY_PAYLOAD_CONFLICT' });
});
