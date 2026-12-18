# Security Review — Draft 0.2.0

## Positive controls

- HMAC-SHA256 binds timestamp, nonce, HTTP method, path and SHA-256 of the exact raw request body.
- Signature comparison uses constant-time comparison after strict hex/length checks.
- Every outbox delivery attempt receives a fresh timestamp, nonce and signature; signed attempt metadata is updated only while the worker owns the lease.
- PostgreSQL adapter uses unique event/idempotency keys, atomic nonce and inbound receipt inserts, and a row-locking worker claim.
- Outbox leases are owner-bound; bounded attempts transition to retry or dead-letter; stale workers cannot complete a lease they no longer own.
- App B validates signature before parsing, target/schema/payload hash, capability scope, approval authorization hook and idempotent receipt.
- App A callback receiver validates HMAC, timestamp, nonce replay, task/correlation/approval reference, payload digest and optimistic task version.
- App A and App B tests cover approval expiry, HMAC, replay, duplicate receipts, callback signing and stale callbacks.
- CRM module produces plans only; it has no provider network client or CRM write API.

## Residual risks / blockers

1. PostgreSQL migration and adapter are source artifacts only. No real database has been provisioned or migrated; unit tests use atomic test doubles and do not establish real DB concurrency, durability, failover or recovery.
2. No live HTTP server route, request-size enforcement, rate limiter, tenant/project authorization middleware or redacted production logging is enabled.
3. App A/App B Base44 branches contain pure contract helpers only; they do not share a database or execute live cross-app dispatch/callbacks.
4. OAuth transaction storage remains an injected contract; no provider-specific OAuth client, secret manager, issuer/audience validation or consent activation exists.
5. HMAC key rotation, key identifiers, secret-manager integration, revocation, retention cleanup and incident response are not implemented.
6. Dead-letter operations, reconciliation service, metrics/alerts and independent operator review are not implemented.
7. The request signature protocol is an internal draft and requires independent cryptographic/protocol review before production use.
8. No penetration test, dependency audit, SAST, DAST, database concurrency test or production load test has been performed.

## Risk disposition

**Not production-ready.** Keep disconnected. Do not apply the SQL migration, provision secrets, enable a route, connect external systems or process live tasks until the listed blockers are closed and separately approved.
