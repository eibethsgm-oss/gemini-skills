# UCS-FRONTIER-ARCHITECTURE-001
Version: 0.1.0-DRAFT
Status: Owner-approved draft implementation; non-production
Date: 2026-12-18
Owner: System Owner & Technology Architect

## 1. Purpose
Define a UCS-native control plane inspired by the human-led, agent-operated Frontier Firm model. This is a vendor-neutral UCS architecture; it does not imply access to Microsoft Work IQ, Agent 365, or Microsoft proprietary APIs.

## 2. System boundaries
- GitHub: canonical versioned source, issues, pull requests, CI, and immutable commit references.
- Base44 App A: Control Hub; owns task intake, policy evaluation, approval state, integration registry, and dispatch intent.
- Base44 App B: Development Workspace; receives approved, scoped tasks and returns execution status and evidence references.
- Notion: canonical human-readable architecture, decision, risk, and acceptance documentation.
- HubSpot: CRM system of record for approved commercial relationships only; no automatic writes until onboarding, field mapping, deduplication, legal basis, and per-operation approval gates pass.

## 3. Control plane modules
M01 Agent Identity & Registry: stable agent_id, owner, purpose, version, trust tier, enabled state, and capability manifest.
M02 Context & Intelligence: source references, project context, data classification, provenance, and permitted retrieval scope. Context is data, never authority.
M03 Workflow Orchestration & MCP Gateway: task_id, correlation_id, idempotency_key, signed event envelope, allowlisted operations, durable outbox, retry limits, and dead-letter handling.
M04 Security & Owner Approval: least privilege, tenant binding, replay protection, explicit approval records, expiry, revocation, and separation of duties.
M05 Evidence & Audit: test results, commit references, SHA-256 digests, artifact provenance, redacted audit events, and acceptance decision.

## 4. Canonical event envelope
Required fields: schema_version, event_id, event_type, task_id, correlation_id, idempotency_key, source_system, target_system, occurred_at, actor, requested_operation, capability_scope, payload_sha256, approval_reference, and payload.
The JSON Schema is stored at `schemas/ucs-sync-event-v1.schema.json`.

## 5. App A / App B contract
App A creates a task in `awaiting_approval`. After an explicit Owner decision, it may transition to `approved` and enqueue a signed dispatch event. App B must validate schema, signature, expiry, target, operation allowlist, task_id uniqueness, and idempotency before accepting work. App B returns status and evidence metadata only; secrets and provider tokens never travel with task payloads.
Both apps must preserve source-of-truth ownership and reject conflicting version updates. Cross-app delivery must be at-least-once with idempotent processing; do not claim exactly-once delivery.

## 6. HubSpot write policy
Read-only discovery and draft mapping are allowed. Create/update/associate operations require:
1. onboarding complete and object write access confirmed;
2. legal entity and authorized contact verified;
3. exact property mapping and duplicate search reviewed;
4. purpose/legal basis and retention recorded;
5. exact change preview approved by Owner;
6. idempotency and audit evidence available.
Current state: onboarding not complete; three Contacts exist (including an owner record and sample records); zero Deals were returned by the current search. No CRM write is authorized by this draft. Do not treat sample records as business leads.

## 7. Notion policy
Notion stores human-readable approved decisions and drafts. Each technical artifact must link to a GitHub commit/PR and include version, status, owner, evidence, unresolved risks, and last verification. Notion does not override repository state or approval records.

## 8. Security and failure handling
- Verify HMAC over exact raw request bytes and canonical request context before parsing.
- Enforce timestamp skew, atomic nonce claims, state/PKCE one-time use, route and operation allowlists, tenant binding, body limits, rate limits, and redacted logs.
- Keep credentials in server-side secret storage; never expose tokens to App B or browser clients.
- Use a durable transactional outbox with unique event IDs, leases, bounded retry, dead-letter queue, and reconciliation.
- Fail closed on missing approval, invalid signature, expired task, unknown schema, duplicate idempotency key with mismatched payload, or insufficient scope.
- Treat prompts, retrieved documents, CRM notes, and external MCP output as untrusted data.

## 9. Acceptance gates
G01 Contract: schema validation and version compatibility tests pass.
G02 Identity: actor and agent identity are authenticated and authorized.
G03 Approval: unauthorized dispatch and expired/revoked approval tests fail closed.
G04 Replay: duplicate event and nonce tests prove idempotent behavior.
G05 Persistence: transactional outbox, retry, dead-letter, and reconciliation tests pass.
G06 Data: PII minimization, redaction, retention, and tenant isolation tests pass.
G07 CRM: dry-run preview, duplicate detection, and exact field mapping pass before any write.
G08 Evidence: CI, test results, commit IDs, artifact hashes, and review decision are recorded.
G09 Human review: independent security review and Owner acceptance before production.

## 10. Current implementation status
- GitHub PR #16 contains the provider-neutral HMAC/PKCE/CRM-policy/outbox draft and unit tests.
- GitHub CI for PR #16: UCS CRM OAuth Bridge CI and both security regression workflows completed successfully on the inspected head.
- Base44 App A/B source branches have been inspected; no live cross-app dispatch or durable integration service has been verified.
- Base44 workflows entitlement is reported disabled; no workflow was created or activated.
- HubSpot onboarding remains incomplete; no CRM records changed.
- Notion canonical architecture page updated with PR, Base44 checkpoints, CRM readiness and SHA-256 evidence.
- Production, live OAuth, external API writes, merge to main, and deploy remain disabled.

## 11. Decision record
Approved scope: prepare versioned design and bounded draft changes on feature branches, update Notion documentation, and perform read-only HubSpot readiness assessment.
Not included: activating OAuth/connectors, sending data to external providers, creating or updating CRM records, merging PRs, deploying production, or enabling autonomous recurring actions.
