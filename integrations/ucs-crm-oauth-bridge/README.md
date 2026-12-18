# UCS CRM / OAuth Bridge — Draft 0.1.0

**Status:** Draft implementation / non-production / no live connector enabled.

This package establishes a provider-neutral security and policy boundary for UCS workspace events and CRM synchronization. It is deliberately unable to call HubSpot, GitHub, Common Room, Consensus, or Base44 APIs. No credentials, tokens, customer records, or provider SDKs are included.

## Implemented in this draft

- HMAC-SHA256 request signing over timestamp, nonce, method, path, and the hash of the exact raw request body.
- Timestamp-window validation, constant-time signature comparison, and an injected atomic nonce-claim contract for replay protection.
- OAuth authorization-code + PKCE S256 material and one-time state transaction contract. State/verifier storage is injected and must be server-side, encrypted at rest, TTL-bound, and atomically consumed.
- CRM write-plan generation only. No HTTP client or write function exists.
- Contact and Deal plans are always held until legal counterparty, authorized contact, opportunity scope, commercial terms, currency, forecast basis, and Owner approval are evidenced.
- Existing Company updates are preview-only and require Owner approval. New Company creation is held for duplicate review and approval.
- Durable outbox API with unique event/idempotency identity, worker leases, bounded retries, dead-letter handling, and persisted signed request metadata.
- PostgreSQL adapter and migration for atomic outbox claims, replay nonce claims, and inbound event receipts.
- App A dispatch event creation with current Owner approval and capability-scope checks; App B HMAC verification, nonce replay protection, authorization hook, receipt deduplication, and execution callback contract.
- Node built-in tests; no runtime dependencies.

## Trust boundaries and deployment requirements

1. App A / central integration service owns OAuth credentials, approval state, and provider calls. App B is a workspace and must not receive provider refresh tokens or service-role secrets.
2. Keep OAuth tokens server-side only. Use the provider connector's granted scopes; never put access/refresh tokens in browser state, URLs, logs, artifacts, or source control.
3. Implement `nonceStore.claim` as an atomic unique insert with expiry in durable storage. The included in-memory test adapter is test-only.
4. Implement OAuth `store.put` and `store.consume` using a durable server-side store with encryption at rest and atomic get-and-delete semantics. The included Map store is test-only.
5. The PostgreSQL adapter requires the supplied migration and a pg-compatible pool; the included tests use a test double and do not prove production database durability or concurrency.
6. Verify signatures against the exact raw body before JSON parsing. The receiver core enforces HMAC, timestamp skew, nonce replay claim, target binding, event schema and injected approval authorization; the production HTTP boundary must still enforce route allowlists, tenant binding, rate limits, request size and log redaction.
7. Use provider-specific OAuth redirect URI allowlists, issuer/audience checks where supported, PKCE, state, nonce, and least-privilege scopes. Do not use an app-scoped shared connector until its account ownership and data-sharing model are explicitly approved.
8. No HubSpot writes are permitted by this draft. Existing Serpstat Company remains unchanged; Contacts, Deals, and pipeline creation remain held.

## Local checks

Requires Node.js 20+.

```sh
npm test
npm run check
```

No dependency installation is required. CI must be run on the dedicated implementation PR; see `evidence/VALIDATION.md` for the latest verified run. Tests do not connect to PostgreSQL.

## Out of scope

- OAuth connection or user consent flow activation.
- Live HubSpot/GitHub API requests or CRM record writes.
- Common Room / Consensus ingestion or licensing.
- Live Base44 inbound/outbound endpoints or deployment; App A/B pure contract modules are included, but no active inter-app transport is enabled.
- Applying the SQL migration to a real database, secret-manager provisioning, tenant isolation middleware, retention jobs, production monitoring, and real inter-app transport.
- Live Base44 inbound/outbound endpoints: App A/B contain pure contract modules only; the platform does not currently expose an enabled workflow/outbox integration in these branches.
- Merge to `main`, production release, rollback, or restore.

## Traceability

See `docs/TRACEABILITY.md`, `docs/SECURITY-REVIEW.md`, and `evidence/SHA256SUMS.txt`.
