# iBrainMis Workplace Architecture

## Role

iBrainMis is the planning and policy-coordination layer for iBethSGM. It converts an Owner-defined goal into a traceable work plan and mediates explicitly registered connector operations. It is not an unrestricted agent, credential broker, or source of Owner identity.

## Logical components

1. **Brain Planner** — converts a goal and declared system list into a proposal-only staged plan.
2. **Governance Gate** — requires a trusted approval verifier for every mutating action. Approval must bind the Owner ID, action, resource, expiry, unique approval ID, and nonce. The verifier must consume the nonce exactly once.
3. **Connector Registry** — permits only explicitly registered adapters and declared methods. No dynamic module loading or arbitrary tool-name execution.
4. **UCS Engineering Layer** — handles source discovery, validation, manifests, synchronization plans, and recovery. iBrainMis does not replace UCS.
5. **Audit Evidence Layer** — hash-chains each connector attempt and outcome. The current implementation is in-memory only; production must persist evidence to a durable, append-only, access-controlled store.
6. **Workplace UI** — future Base44 presentation layer for tasks, approval requests, test results, evidence, and system health.
7. **Governance Knowledge** — future Notion decision records, roadmaps, policies, and acceptance evidence. Notion remains a governance record, not an execution authority.

## System boundaries

| System | Intended role | Initial permission |
|---|---|---|
| GitHub | Source of truth, branches, reviews, CI evidence | Read-only until a scoped approval is verified |
| UCS | Source validation, sync planning, recovery | Proposal/read-only until separately approved |
| Notion | Governance records and decisions | Read-only; no record mutation in this scaffold |
| Base44 | Workplace UI and execution status | No deployment or app writes |
| Dropbox | Evidence archive | Read-only until archive policy is approved |
| HubSpot | Governance tracking | No CRM writes |
| Stripe | Billing/payment analysis | Read-only; no payment/refund actions |
| Firecrawl / Consensus / Common Room | Research inputs | Read-only and source-attributed |

Each connector owns its credentials and scope. No credential is copied between systems. A connector must expose only the methods it is authorized to use.

## Execution lifecycle

Inspect → Plan → Owner Approval → Verify Approval → Execute One Scoped Action → Record Evidence → Verify Result.

A plan is not an authorization. A connected account or technical permission is not an Owner approval. Missing approval state, unavailable policy data, stale state, or connector errors must stop execution.

## Deployment boundary

This project is a scaffold. It does not connect to external services, store credentials, create Base44 applications, modify Notion pages, edit CRM records, or perform payment actions. Those adapters require separate implementation, security review, explicit connector consent, and Owner approval.
