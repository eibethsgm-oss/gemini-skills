# Durable dispatch database migration

This migration is designed for PostgreSQL 14+ and defines durable uniqueness boundaries for outbox event IDs and idempotency keys, replay nonce claims, and inbound event receipts.

## Safety
The migration has **not** been applied to any database. The SQL file is source code only. Before use, the database owner must approve the target environment, backup, migration window, credentials, retention, and rollback plan.

## Adapter contract
The `src/postgres-store.js` adapter accepts an injected pg-compatible pool. It never creates a network connection or reads secrets. The host application must:
1. provide a least-privilege database role;
2. apply `001-durable-dispatch.sql` under an approved migration process;
3. store credentials in the platform secret manager;
4. run concurrency/replay/lease integration tests against the actual database;
5. monitor dead-letter rows and nonce retention;
6. keep task payloads free of provider credentials and unnecessary PII.

The included Node tests use an in-memory atomic test double only. They prove application state-machine behavior, **not** PostgreSQL concurrency or durability. Production acceptance requires integration tests against the real PostgreSQL version and a failover/restart test.
