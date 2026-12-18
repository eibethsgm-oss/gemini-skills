-- PostgreSQL 14+; apply only through a separately approved database migration process.
-- This is source code only. No database was contacted or modified.
CREATE TABLE IF NOT EXISTS ucs_outbox (
  event_id uuid PRIMARY KEY,
  task_id uuid NOT NULL,
  idempotency_key text NOT NULL UNIQUE,
  payload_sha256 char(64) NOT NULL CHECK (payload_sha256 ~ '^[a-f0-9]{64}$'),
  body text NOT NULL,
  request_auth jsonb, 
  state text NOT NULL CHECK (state IN ('pending','leased','retry','sent','dead')),
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  lease_owner text,
  lease_until timestamptz,
  available_at timestamptz NOT NULL DEFAULT now(),
  last_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((state = 'leased' AND lease_owner IS NOT NULL AND lease_until IS NOT NULL) OR (state <> 'leased' AND lease_owner IS NULL AND lease_until IS NULL))
);
CREATE INDEX IF NOT EXISTS ucs_outbox_ready_idx ON ucs_outbox (available_at, created_at) WHERE state IN ('pending','retry');
CREATE INDEX IF NOT EXISTS ucs_outbox_expired_lease_idx ON ucs_outbox (lease_until) WHERE state='leased';
CREATE TABLE IF NOT EXISTS ucs_replay_nonce (
  nonce text PRIMARY KEY, expires_at timestamptz NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ucs_replay_nonce_expiry_idx ON ucs_replay_nonce (expires_at);
CREATE TABLE IF NOT EXISTS ucs_inbound_receipt (
  event_id uuid PRIMARY KEY, payload_sha256 char(64) NOT NULL CHECK (payload_sha256 ~ '^[a-f0-9]{64}$'),
  task_id uuid NOT NULL, received_at timestamptz NOT NULL DEFAULT now()
);
-- Cleanup is an approved scheduled operation, not an unauthenticated request:
-- DELETE FROM ucs_replay_nonce WHERE expires_at < now();
