# Requirements & Evidence Traceability

| ID | Requirement | Implementation | Test / Evidence | Status |
|---|---|---|---|---|
| UCS-CRM-SEC-01 | Sign exact raw request body and bind request context | `src/security.js` | `test/security.test.js` | Implemented in draft |
| UCS-CRM-SEC-02 | Reject stale timestamps and replayed nonces | `src/security.js`; atomic nonce-store contract | `test/security.test.js` | Code + contract; durable adapter pending |
| UCS-CRM-OAUTH-01 | Use PKCE S256 and high-entropy state/nonce | `src/oauth.js` | `test/oauth.test.js` | Implemented in draft |
| UCS-CRM-OAUTH-02 | Enforce one-time state consumption and expiry | `src/oauth.js`; atomic store contract | `test/oauth.test.js` | Code + contract; durable adapter pending |
| UCS-CRM-CRM-01 | Prevent Contact/Deal creation before legal/commercial verification | `src/crm-policy.js` | `test/crm-policy.test.js` | Held by default |
| UCS-CRM-CRM-02 | Require Owner approval for Company changes | `src/crm-policy.js` | `test/crm-policy.test.js` | Preview only |
| UCS-CRM-CRM-03 | Prevent unreviewed new Company creation | `src/crm-policy.js` | `test/crm-policy.test.js` | Held by default |
| UCS-CRM-OUTBOX-01 | Define explicit retry/lease/dead-letter transitions | `src/outbox.js` | `test/outbox.test.js` | State machine only; durable adapter pending |
| UCS-CRM-OUTBOX-02 | Require atomic durable adapter | `src/outbox.js` | `test/outbox.test.js` | Contract enforced |
| UCS-CRM-GOV-01 | No live OAuth or CRM writes in this draft | Package boundary / no provider clients | Static inspection | Implemented by omission |

## Evidence interpretation

- `PASS` means the included unit test passed locally in the isolated draft package.
- It does not establish production security, provider compatibility, Base44 runtime compatibility, or end-to-end integration.
- No secrets, external OAuth grants, provider APIs, customer data, or production systems were accessed by these tests.
