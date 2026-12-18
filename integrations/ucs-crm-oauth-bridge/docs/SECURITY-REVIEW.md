# Security Review — Draft 0.1.0

## Positive controls

- HMAC-SHA256 signature is bound to timestamp, nonce, HTTP method, path, and SHA-256 of the exact raw body.
- Signature comparison uses constant-time comparison after strict hex/length checks.
- Timestamp skew is bounded; nonce claim is required before acceptance.
- OAuth transaction material uses random state, nonce, and PKCE verifier with S256 challenge.
- OAuth state consumption and replay prevention are delegated to an atomic server-side store contract.
- CRM module produces plans only; it has no network client or write API.
- Contact/Deal writes remain held; Company edits require Owner approval; new Company creation is held.
- Outbox state transitions are explicit and invalid transitions throw.

## Residual risks / blockers

1. No production nonce store or OAuth transaction store is implemented. In-memory stores are used only inside unit tests.
2. No durable database outbox, unique constraints, leases, retry scheduler, or dead-letter processor is implemented.
3. No HTTP server middleware, body-size limit, rate limiter, tenant authorization, or request logging/redaction layer is included.
4. OAuth issuer, audience, redirect URI, authorization server metadata, and provider-specific scopes remain to be configured and reviewed.
5. The package does not integrate with Base44 SDK, HubSpot SDK/API, GitHub API, Common Room, or Consensus.
6. The request signature scheme is a proposed internal protocol and requires independent cryptographic/protocol review before production use.
7. HMAC key rotation, key identifiers, secret-manager integration, revocation, and incident response are not implemented.
8. No penetration test, dependency audit, SAST, DAST, or production load test has been performed.

## Risk disposition

**Not production-ready.** Keep behind a feature flag and do not connect external systems until durable adapters, provider-specific security review, Owner approvals, and end-to-end tests are complete.
