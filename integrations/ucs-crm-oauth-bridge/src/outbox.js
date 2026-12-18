const TRANSITIONS = Object.freeze({
  pending: new Set(['leased', 'dead']),
  leased: new Set(['sent', 'retry', 'dead']),
  retry: new Set(['leased', 'dead']),
  sent: new Set(),
  dead: new Set()
});

export function transitionOutbox(record, nextState, patch = {}) {
  if (!record || !TRANSITIONS[record.state]?.has(nextState)) {
    throw new Error(`Invalid outbox transition: ${record?.state ?? 'missing'} -> ${nextState}`);
  }
  return { ...record, ...patch, state: nextState, updatedAt: new Date().toISOString() };
}

export function createOutboxRecord({ eventId, taskId, payloadSha256, createdAt = new Date().toISOString() }) {
  if (![eventId, taskId].every((v) => typeof v === 'string' && v.length > 0)) throw new TypeError('eventId and taskId are required');
  if (!/^[a-f0-9]{64}$/i.test(payloadSha256 ?? '')) throw new TypeError('payloadSha256 must be a SHA-256 hex digest');
  return { eventId, taskId, payloadSha256, state: 'pending', attempts: 0, createdAt, updatedAt: createdAt };
}

/** Durable adapter contract: insertIfAbsent(eventId), lease(eventId), and transition(eventId,...)
 * must be transactional/atomic in the database. This module deliberately provides no in-memory
 * production store because it would not protect against multi-worker replay or process restarts.
 */
export function assertDurableOutboxAdapter(adapter) {
  for (const method of ['insertIfAbsent', 'lease', 'transition']) {
    if (typeof adapter?.[method] !== 'function') throw new TypeError(`Durable outbox adapter missing ${method}()`);
  }
  if (adapter.durable !== true || adapter.atomic !== true) throw new Error('Outbox adapter must declare durable=true and atomic=true');
  return true;
}
