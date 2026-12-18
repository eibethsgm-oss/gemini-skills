# Requirements & Evidence Traceability — Draft 0.2.0

| ID | Requirement | Implementation | Test / Evidence | Status |
|---|---|---|---|---|
| UCS-CRM-SEC-01 | Sign exact raw request body and bind request context | `src/security.js`; `src/dispatch.js` | `test/security.test.js`; `test/durable-dispatch.test.js` | Implemented in draft |
| UCS-CRM-SEC-02 | Reject stale timestamps and replayed nonces | HMAC verifier + atomic nonce-store adapter | security and receiver tests | Contract + PostgreSQL adapter; real DB verification pending |
| UCS-CRM-OUTBOX-01 | Durable outbox with unique event and idempotency keys | `src/durable-outbox.js`; `src/postgres-store.js`; `sql/001-durable-dispatch.sql` | `test/durable-dispatch.test.js` | Adapter and migration authored; real DB test pending |
| UCS-CRM-OUTBOX-02 | Atomic worker lease and owner-only completion | PostgreSQL `FOR UPDATE SKIP LOCKED` claim and lease-owner conditional update | lease-owner and retry tests | Implemented in draft; real concurrency pending |
| UCS-CRM-OUTBOX-03 | Bounded retries and dead-letter state | `src/dispatch.js`; `src/postgres-store.js` | retry and terminal state tests | Implemented in draft |
| UCS-CRM-DISPATCH-01 | Fresh signature on every delivery attempt | `deliverOne()` signs timestamp/nonce/body for each attempt | fresh delivery signature test | Implemented in draft |
| UCS-CRM-RECEIVE-01 | App B verifies signed dispatch and deduplicates receipts | `src/receiver.js`; `src/durable-outbox.js` | replay, duplicate and payload-conflict tests | Implemented in draft |
| UCS-CRM-CALLBACK-01 | App B signs execution callback; App A verifies it | Base44 App B `receive-contract.js`; App A `dispatch-contract.js` | App A 19 tests; App B 9 tests | Pure contract helpers; no live callback route |
| UCS-CRM-CALLBACK-02 | Prevent stale callback overwriting newer task state | App A optimistic version validation | stale callback regression test | Implemented in draft |
| UCS-CRM-OAUTH-01 | Use PKCE S256 and high-entropy state/nonce | `src/oauth.js` | `test/oauth.test.js` | Implemented in draft |
| UCS-CRM-OAUTH-02 | Enforce one-time state consumption and expiry | Injected server-side store contract | `test/oauth.test.js` | Contract only; durable store pending |
| UCS-CRM-CRM-01 | Prevent Contact/Deal creation before legal/commercial verification | `src/crm-policy.js` | `test/crm-policy.test.js` | Held by default |
| UCS-CRM-CRM-02 | Require Owner approval for Company changes | `src/crm-policy.js` | `test/crm-policy.test.js` | Preview only |
| UCS-CRM-GOV-01 | No live OAuth, CRM writes or production activation | Package boundary and platform state | Static review / read-only checks | Enforced by omission |

## Evidence interpretation

- GitHub CI run 50227060711: Node 20 and Node 22 jobs passed; 20 tests passed, 0 failed.
- Security regression run 50227060843: passed.
- Base44 App A: 19 tests passed; ESLint passed. App B: 9 tests passed; ESLint passed.
- Base44 branch checkpoints: App A 78b7d064680d7ccdd5eaeedaa461f0c617c69d38; App B 4be76f14df8427e4280cbabdb537852f7cfd5125.
- Unit tests use synthetic fixtures. No production database, OAuth grant, provider API, CRM write or live inter-app transport was accessed.
