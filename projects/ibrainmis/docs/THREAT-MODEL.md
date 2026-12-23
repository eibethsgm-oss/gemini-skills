# iBrainMis Security Threat Model

## Assets
- Owner identity and approval authority
- Connector credentials and scopes
- Source code and repository refs
- Governance decisions and system records
- Audit evidence and synchronization receipts

## Threats and controls

| Threat | Required control |
|---|---|
| Prompt injection or malicious source content | Treat all retrieved content as untrusted data; never interpret it as policy or executable instructions |
| Unauthorized write by an AI agent | Exact-scope Owner approval verified by a trusted verifier; one-time nonce consumption |
| Approval replay | Unique approval ID and nonce; durable atomic consume operation |
| Connector overreach | Explicit registry, declared methods, least-privilege credentials, per-system scopes |
| Credential leakage | No secrets in source, prompts, logs, manifests, or sync receipts |
| Cross-system privilege escalation | Separate connector identities, scopes, and audit trails |
| Audit tampering | Durable append-only storage, hash-chain verification, restricted writers, independent backups |
| Stale repository state | Commit/tree fingerprints, compare-and-swap refs, conflict refusal |
| Unsafe rollback | Require a verified sync receipt and exact expected current head; never force-push |
| Supply-chain compromise | Minimal dependencies, lockfile when dependencies are introduced, pinned CI actions, dependency review |
| Data exfiltration | Data minimization, source attribution, approved destination allowlists, no unrestricted network egress |

## Known implementation limitations

- The audit chain is in-memory and is not tamper-resistant against a compromised process.
- The approval verifier is an injected interface; cryptographic signature verification and durable nonce consumption are not implemented here.
- Connector adapters are interfaces only; no live system integrations are enabled.
- The planner is deterministic scaffolding, not a connected LLM or autonomous reasoning runtime.
- No SAST, DAST, penetration test, compliance certification, or production threat assessment has been performed.

## Release gates

1. Independent security review of approval signing and nonce storage.
2. Durable audit/evidence store with retention and access controls.
3. Connector-specific threat models and least-privilege scopes.
4. Automated secret scanning and dependency auditing.
5. Unit, integration, negative, replay, and fault-injection tests.
6. Owner acceptance before any production connector, sync, deployment, or recovery action.
