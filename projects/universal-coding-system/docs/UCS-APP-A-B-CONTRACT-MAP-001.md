# UCS App A / App B Contract Map
Version: 0.1.0-DRAFT
Status: Draft — no live dispatch
Date: 2026-12-18

| Concern | App A — Control Hub | App B — Development Workspace | Contract rule |
|---|---|---|---|
| Task identity | `WorkspaceTask.task_id` | `DevelopmentTask.task_id` | Same immutable UUID |
| Correlation | `correlation_id` | `correlation_id` | Same value across hops |
| Idempotency | `idempotency_key` | `DevelopmentExecution.idempotency_key` | Unique per logical operation |
| Approval | `Approval` | Must verify referenced approval | App A owns approval decision |
| Dispatch | `SyncEvent` + outbox | `InboundEventReceipt` | Signed, versioned, replay-safe |
| Execution | `Execution` | `DevelopmentExecution` | App B owns execution details |
| Evidence | `Evidence` | `TaskArtifact` | URI + SHA-256 + verification state |
| Audit | `AuditLog` | Execution audit reference | Redacted and correlated |

## Known schema differences
- App A `WorkspaceTask.status` includes `draft`, `planned`, `awaiting_approval`, `approved`, `queued`, `running`, `blocked`, `succeeded`, `failed`, `cancelled`.
- App B `DevelopmentTask.status` includes `received`, `queued`, `running`, `blocked`, `succeeded`, `failed`, `cancelled`, `expired`.
- App A has `WorkspaceProject`; App B currently uses a project reference without a matching `WorkspaceProject` entity.
- App A has `SystemConnection`; App B does not own provider credentials.
- App A `SyncEvent` has payload hash and deduplication key; App B `InboundEventReceipt` has event ID and payload hash. The receiving transaction must atomically claim event ID before processing.

## Required mapping / transition
`draft -> planned -> awaiting_approval -> approved -> queued -> running -> succeeded|failed|blocked|cancelled`
App B may accept a dispatch only after validating an approval reference and signed capability manifest. A status callback cannot move App A backward or overwrite a newer version. Use optimistic concurrency and explicit reconciliation for conflicting updates.

## Gaps before executable sync
1. Align enum and version semantics with explicit mapping code.
2. Add durable transactional outbox and atomic inbound receipt claim.
3. Add cryptographic verification of capability grants; field presence alone is not proof of signature.
4. Add tenant/project membership authorization, not just owner-scoped RLS.
5. Add callback signature, replay, payload-hash and version-conflict tests.
6. Add reconciliation and dead-letter operations with auditable manual resolution.
7. Do not enable connector or workflow until entitlements, scopes, and Owner approval are confirmed.

## Test matrix
- Contract: unknown fields, missing required fields, unsupported schema version.
- Security: invalid HMAC, stale timestamp, replayed nonce, wrong tenant, wrong target.
- Approval: missing, expired, revoked, wrong-scope approval.
- Delivery: duplicate event, duplicate idempotency key with same and different payloads.
- Persistence: atomic outbox insert, lease expiry, bounded retries, dead-letter.
- Reconciliation: stale callback, version conflict, missing evidence digest.
