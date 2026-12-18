import { assertDurableStore } from './durable-outbox.js';

/**
 * PostgreSQL adapter. Inject a pg-compatible pool with query(text, values).
 * All uniqueness claims and lease acquisition are single-statement atomic operations.
 * The adapter does not open network connections or read credentials itself.
 */
export function createPostgresStore(pool) {
  if (typeof pool?.query !== 'function') throw new TypeError('A PostgreSQL-compatible query pool is required');
  const store = {
    durable: true,
    atomic: true,
    async insertOutbox(record) {
      const inserted = await pool.query(
        "INSERT INTO ucs_outbox (event_id, task_id, idempotency_key, payload_sha256, body, request_auth, state, attempts, created_at, updated_at) VALUES ($1,$2,$3,$4,$5,$6,'pending',0,$7,$7) ON CONFLICT DO NOTHING RETURNING event_id, task_id, idempotency_key, payload_sha256, body, request_auth, state, attempts, created_at, updated_at",
        [record.eventId, record.taskId, record.idempotencyKey, record.payloadSha256, record.body, record.requestAuth ?? null, record.createdAt]
      );
      if (inserted.rows[0]) return { kind: 'inserted', record: mapOutbox(inserted.rows[0]) };
      const existing = await pool.query(
        'SELECT event_id, task_id, idempotency_key, payload_sha256, body, request_auth, state, attempts, created_at, updated_at FROM ucs_outbox WHERE event_id=$1 OR idempotency_key=$2 LIMIT 1',
        [record.eventId, record.idempotencyKey]
      );
      if (!existing.rows[0]) throw new Error('Outbox insert conflicted but no matching row was found');
      return { kind: 'existing', record: mapOutbox(existing.rows[0]) };
    },
    async claimOutbox({ workerId, now, leaseUntil, maxAttempts }) {
      const result = await pool.query(
        "WITH candidate AS (SELECT event_id FROM ucs_outbox WHERE (((state IN ('pending','retry')) AND available_at <= $1) OR (state='leased' AND lease_until <= $1)) AND attempts < $2 ORDER BY created_at FOR UPDATE SKIP LOCKED LIMIT 1) UPDATE ucs_outbox o SET state='leased', lease_owner=$3, lease_until=$4, attempts=o.attempts+1, updated_at=$1 FROM candidate c WHERE o.event_id=c.event_id RETURNING o.event_id, o.task_id, o.idempotency_key, o.payload_sha256, o.body, o.request_auth, o.state, o.attempts, o.created_at, o.updated_at, o.lease_owner, o.lease_until",
        [now, maxAttempts, workerId, leaseUntil]
      );
      if (result.rows[0]) return mapOutbox(result.rows[0]);
      await pool.query("UPDATE ucs_outbox SET state='dead', lease_owner=NULL, lease_until=NULL, updated_at=$1, last_error='max_attempts_exhausted' WHERE state IN ('pending','retry','leased') AND attempts >= $2 AND (state <> 'leased' OR lease_until <= $1)", [now, maxAttempts]);
      return null;
    },
    async updateLeaseAuth({ eventId, workerId, requestAuth }) {
      const result = await pool.query(
        "UPDATE ucs_outbox SET request_auth=$3, updated_at=now() WHERE event_id=$1 AND lease_owner=$2 AND state='leased' RETURNING event_id",
        [eventId, workerId, requestAuth]
      );
      return result.rows.length === 1;
    },
    async finishOutbox({ eventId, workerId, outcome, now, errorCode, maxAttempts }) {
      const result = await pool.query(
        "UPDATE ucs_outbox SET state=$3, lease_owner=NULL, lease_until=NULL, available_at=CASE WHEN $3='retry' THEN $4::timestamptz + LEAST(POWER(2, attempts), 300) * INTERVAL '1 second' ELSE available_at END, last_error=$5, updated_at=$4 WHERE event_id=$1 AND lease_owner=$2 AND state='leased' AND attempts <= $6 RETURNING event_id, task_id, idempotency_key, payload_sha256, body, state, attempts, created_at, updated_at",
        [eventId, workerId, outcome, now, errorCode, maxAttempts]
      );
      return result.rows[0] ? mapOutbox(result.rows[0]) : null;
    },
    async claimNonce({ nonce, expiresAt }) {
      const result = await pool.query('INSERT INTO ucs_replay_nonce (nonce, expires_at) VALUES ($1,$2) ON CONFLICT (nonce) DO NOTHING RETURNING nonce', [nonce, expiresAt]);
      return result.rows.length === 1;
    },
    async claimInboundReceipt({ eventId, payloadSha256, taskId, receivedAt }) {
      const result = await pool.query('INSERT INTO ucs_inbound_receipt (event_id, payload_sha256, task_id, received_at) VALUES ($1,$2,$3,$4) ON CONFLICT (event_id) DO NOTHING RETURNING event_id', [eventId, payloadSha256, taskId, receivedAt]);
      if (result.rows.length === 1) return { kind: 'accepted' };
      const existing = await pool.query('SELECT payload_sha256, task_id FROM ucs_inbound_receipt WHERE event_id=$1', [eventId]);
      const row = existing.rows[0];
      if (!row) throw new Error('Receipt conflict but no existing receipt found');
      return row.payload_sha256 === payloadSha256 && row.task_id === taskId ? { kind: 'duplicate' } : { kind: 'conflict' };
    }
  };
  return assertDurableStore(store);
}

function mapOutbox(row) {
  return {
    eventId: row.event_id, taskId: row.task_id, idempotencyKey: row.idempotency_key,
    payloadSha256: row.payload_sha256, body: row.body, requestAuth: row.request_auth, state: row.state,
    attempts: Number(row.attempts), createdAt: row.created_at, updatedAt: row.updated_at,
    ...(row.lease_owner ? { leaseOwner: row.lease_owner } : {}),
    ...(row.lease_until ? { leaseUntil: row.lease_until } : {})
  };
}
