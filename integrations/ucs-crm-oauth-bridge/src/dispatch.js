import { createHash, randomUUID } from 'node:crypto';
import { canonicalJson } from './canonical-json.js';
import { signRequest } from './security.js';
import { createOutboxEnvelope, enqueueOutbox, claimOutbox, finishOutbox, updateLeaseAuth } from './durable-outbox.js';

export function createDispatchEvent({ taskId, correlationId, idempotencyKey, sourceSystem, targetSystem, actor, operation, capabilityScope, approvalReference, payload, now = new Date().toISOString() }) {
  const event = {
    schema_version: '1.0.0', event_id: randomUUID(), event_type: 'ucs.task.dispatch',
    task_id: taskId, correlation_id: correlationId, idempotency_key: idempotencyKey,
    source_system: sourceSystem, target_system: targetSystem, occurred_at: now, actor,
    requested_operation: operation, capability_scope: [...new Set(capabilityScope ?? [])].sort(),
    payload_sha256: createHash('sha256').update(canonicalJson(payload)).digest('hex'),
    approval_reference: approvalReference ?? null, payload
  };
  validateDispatchEvent(event);
  return event;
}

export function validateDispatchEvent(event) {
  if (!event || event.schema_version !== '1.0.0' || !/^[0-9a-f-]{36}$/i.test(event.event_id ?? '') ||
      !/^[0-9a-f-]{36}$/i.test(event.task_id ?? '') || !/^[0-9a-f-]{36}$/i.test(event.correlation_id ?? '') ||
      typeof event.idempotency_key !== 'string' || event.idempotency_key.length < 16 ||
      !['ucs_app_a','ucs_app_b'].includes(event.source_system) || !['ucs_app_a','ucs_app_b'].includes(event.target_system) ||
      !event.actor || !['human','agent','service'].includes(event.actor.actor_type) ||
      typeof event.actor.actor_id !== 'string' || !event.actor.actor_id ||
      typeof event.requested_operation !== 'string' || !Array.isArray(event.capability_scope) ||
      !/^[a-f0-9]{64}$/.test(event.payload_sha256 ?? '') || !event.payload || typeof event.payload !== 'object' || Array.isArray(event.payload)) {
    throw new TypeError('Invalid UCS dispatch event');
  }
  if (event.source_system === event.target_system) throw new TypeError('Source and target must differ');
  const actual = createHash('sha256').update(canonicalJson(event.payload)).digest('hex');
  if (actual !== event.payload_sha256) throw new Error('Payload SHA-256 mismatch');
  return true;
}

export async function enqueueDispatch({ store, event }) {
  validateDispatchEvent(event);
  const body = canonicalJson(event);
  const rawBody = Buffer.from(body);
  const record = createOutboxEnvelope({
    eventId: event.event_id, taskId: event.task_id, idempotencyKey: event.idempotency_key,
    payloadSha256: createHash('sha256').update(rawBody).digest('hex'), body
  });
  return enqueueOutbox(store, record);
}

export async function deliverOne({ store, workerId, transport, signingSecret, path = '/api/public-routes/ucs-dispatch', maxAttempts = 8, nowMs = Date.now() }) {
  if (typeof transport !== 'function' || !signingSecret) throw new TypeError('A delivery transport and signing secret are required');
  const leased = await claimOutbox(store, { workerId, maxAttempts });
  if (!leased) return { delivered: false, reason: 'empty' };
  try {
    const timestamp = String(nowMs), nonce = randomUUID();
    const rawBody = Buffer.from(leased.body);
    const requestAuth = { timestamp, nonce, signature: signRequest({ secret: signingSecret, timestamp, nonce, method: 'POST', path, rawBody }), method: 'POST', path };
    await updateLeaseAuth(store, { eventId: leased.eventId, workerId, requestAuth });
    const response = await transport({ body: leased.body, eventId: leased.eventId, payloadSha256: leased.payloadSha256, auth: requestAuth });
    if (!response?.ok) {
      const state = leased.attempts >= maxAttempts ? 'dead' : 'retry';
      await finishOutbox(store, { eventId: leased.eventId, workerId, outcome: state, errorCode: response?.code ?? 'transport_error', maxAttempts });
      return { delivered: false, state };
    }
    await finishOutbox(store, { eventId: leased.eventId, workerId, outcome: 'sent', maxAttempts });
    return { delivered: true, eventId: leased.eventId };
  } catch (error) {
    const state = leased.attempts >= maxAttempts ? 'dead' : 'retry';
    await finishOutbox(store, { eventId: leased.eventId, workerId, outcome: state, errorCode: error?.code ?? 'transport_exception', maxAttempts });
    return { delivered: false, state };
  }
}
