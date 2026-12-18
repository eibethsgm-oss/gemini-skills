const STATES = new Set(['pending', 'leased', 'retry', 'sent', 'dead']);

export function assertDurableStore(store) {
  const methods = ['insertOutbox', 'claimOutbox', 'finishOutbox', 'updateLeaseAuth', 'claimNonce', 'claimInboundReceipt'];
  for (const method of methods) if (typeof store?.[method] !== 'function') throw new TypeError('Durable store missing ' + method + '()');
  if (store.durable !== true || store.atomic !== true) throw new Error('Store must guarantee durable=true and atomic=true');
  return store;
}

export function createOutboxEnvelope({ eventId, taskId, idempotencyKey, payloadSha256, body, requestAuth = null, createdAt = new Date().toISOString() }) {
  if (![eventId, taskId, idempotencyKey].every((v) => typeof v === 'string' && v.length > 0)) throw new TypeError('eventId, taskId and idempotencyKey are required');
  if (!/^[a-f0-9]{64}$/.test(payloadSha256 ?? '')) throw new TypeError('payloadSha256 must be lowercase SHA-256 hex');
  if (!body || typeof body !== 'string') throw new TypeError('body must be canonical JSON text');
  return { eventId, taskId, idempotencyKey, payloadSha256, body, requestAuth, state: 'pending', attempts: 0, createdAt, updatedAt: createdAt };
}

export async function enqueueOutbox(store, record) {
  assertDurableStore(store);
  const result = await store.insertOutbox(record);
  if (!result || !['inserted', 'existing'].includes(result.kind)) throw new Error('Store returned an invalid insert result');
  if (result.record.eventId !== record.eventId || result.record.taskId !== record.taskId || result.record.payloadSha256 !== record.payloadSha256 || result.record.idempotencyKey !== record.idempotencyKey) {
    throw Object.assign(new Error('Idempotency conflict: existing event has different identity or payload'), { code: 'IDEMPOTENCY_CONFLICT' });
  }
  return { accepted: true, duplicate: result.kind === 'existing', record: result.record };
}

export async function claimOutbox(store, { workerId, now = new Date().toISOString(), leaseMs = 30_000, maxAttempts = 8 }) {
  assertDurableStore(store);
  if (!workerId || !Number.isSafeInteger(leaseMs) || leaseMs < 1000 || !Number.isSafeInteger(maxAttempts) || maxAttempts < 1) throw new TypeError('Invalid lease parameters');
  return store.claimOutbox({ workerId, now, leaseUntil: new Date(Date.parse(now) + leaseMs).toISOString(), maxAttempts });
}

export async function updateLeaseAuth(store, { eventId, workerId, requestAuth }) {
  assertDurableStore(store);
  if (!eventId || !workerId || !requestAuth?.signature) throw new TypeError('Lease and signed attempt metadata are required');
  const updated = await store.updateLeaseAuth({ eventId, workerId, requestAuth });
  if (!updated) throw Object.assign(new Error('Lease lost before delivery'), { code: 'LEASE_LOST' });
  return updated;
}

export async function finishOutbox(store, { eventId, workerId, outcome, now = new Date().toISOString(), errorCode = null, maxAttempts = 8 }) {
  assertDurableStore(store);
  if (!['sent', 'retry', 'dead'].includes(outcome)) throw new TypeError('Invalid terminal/retry outcome');
  if (!eventId || !workerId) throw new TypeError('eventId and workerId are required');
  const result = await store.finishOutbox({ eventId, workerId, outcome, now, errorCode, maxAttempts });
  if (!result) throw Object.assign(new Error('Lease lost or record not in leased state'), { code: 'LEASE_LOST' });
  return result;
}

export async function claimReplayNonce(store, nonce, expiresAt) {
  assertDurableStore(store);
  if (typeof nonce !== 'string' || nonce.length < 16 || nonce.length > 128) throw new TypeError('Invalid nonce');
  if (!Number.isFinite(Date.parse(expiresAt))) throw new TypeError('Invalid nonce expiry');
  return store.claimNonce({ nonce, expiresAt });
}

export async function claimInboundEvent(store, { eventId, payloadSha256, taskId, receivedAt = new Date().toISOString() }) {
  assertDurableStore(store);
  if (!eventId || !taskId || !/^[a-f0-9]{64}$/.test(payloadSha256 ?? '')) throw new TypeError('Invalid inbound receipt');
  const result = await store.claimInboundReceipt({ eventId, payloadSha256, taskId, receivedAt });
  if (result.kind === 'conflict') throw Object.assign(new Error('Event ID replayed with different payload'), { code: 'REPLAY_PAYLOAD_CONFLICT' });
  if (!['accepted', 'duplicate'].includes(result.kind)) throw new Error('Store returned an invalid receipt result');
  return result;
}

export function isKnownOutboxState(state) { return STATES.has(state); }
