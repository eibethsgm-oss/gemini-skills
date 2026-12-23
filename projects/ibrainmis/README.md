# iBrainMis Workplace v0.1.0

iBrainMis is the governed AI-brain orchestration layer for the iBethSGM workplace. It coordinates planning and explicitly registered system adapters; it is not an autonomous administrator and does not grant an AI model independent authority to mutate connected systems.

## Current implementation boundary

- Node.js 20+; Node built-ins only; no third-party dependencies.
- Planning is deterministic and produces a proposal. It does not execute tasks.
- Connectors must be explicitly registered by a trusted host.
- Read operations are allowed only through registered adapter methods.
- Mutating operations require a verified, exact-scope Owner approval and one-time approval consumption.
- Missing, invalid, expired, replayed, or mismatched approval fails closed.
- Every connector attempt is recorded in a hash-chained in-memory audit log. Production deployment must supply a durable, access-controlled, append-only evidence store.
- No credentials, tokens, connector endpoints, or live external integrations are included in this scaffold.

## System synergy model

GitHub is the engineering source of truth. UCS provides source inventory, validation, synchronization planning, and recovery mechanisms. Notion is the governance/decision-record layer; Base44 is the workplace UI and execution-status layer; Dropbox is the evidence/archive layer. HubSpot, Stripe, Firecrawl, Consensus, Common Room, Gmail, and other services are optional adapters with separate credentials, scopes, and audit identities.

This repository currently contains adapter contracts only. No external service is connected or changed by iBrainMis.

## Quick start

```sh
npm test
npm run lint
npm run security
npm run check
```

There are no declared runtime or development dependencies, so installing third-party packages is not required.

## Safety model

See [ARCHITECTURE.md](./docs/ARCHITECTURE.md) and [THREAT-MODEL.md](./docs/THREAT-MODEL.md). This is a development scaffold, not a production-ready agent platform. Production use requires independent security review, durable audit storage, a trusted approval verifier, credential isolation, connector-specific least privilege, and owner acceptance.
