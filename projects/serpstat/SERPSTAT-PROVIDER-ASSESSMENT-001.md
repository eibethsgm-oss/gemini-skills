# SERPSTAT-PROVIDER-ASSESSMENT-001

**Version:** 1.1.0-DRAFT  
**Date:** 2026-12-18  
**Owner:** iBeth SGM — System Owner & Technology Architect  
**Visibility:** Public + Internal  
**Target:** Universal Coding System (UCS)  
**Provider:** Serpstat  
**Status:** DRAFT — Commercial license confirmation pending  
**Inspection / implementation boundary:** Documentation and internal draft workspace only

## 1. Executive decision

Serpstat is a plausible external **SEO & Search Intelligence Data Provider** for UCS. Serpstat publicly markets data/API packages for SaaS, software platforms, dashboards, agency white-label reporting and enterprise licensing. Its data-source page explicitly describes API-based integration into product interfaces and providing data to end users.

This establishes that Serpstat offers a platform-integration commercial path. It does **not** establish that UCS has purchased or received a license, nor does it prove that every intended use (raw-data redistribution, white-label resale, long-term storage, derived datasets, or AI/ML training) is permitted. The specific UCS rights must be stated in a signed order form, enterprise data license, or written addendum from Serpstat.

**Decision:** Continue with a provider-neutral adapter design and internal draft workspace. Do not activate the API, ingest real data, redistribute data, train models, or sell data-backed features until written rights and technical terms are approved.

## 2. Inspection boundary and evidence discipline

- No Serpstat account was accessed and no API token was created or used.
- No Serpstat API or paid-credit dataset request was executed.
- No production/customer data was sent to Serpstat.
- No Stripe product, price, subscription, invoice, payment, or webhook was created or changed.
- No HubSpot CRM record was created in this phase.
- No GitHub main-branch write, merge, release, deployment, or secret change was performed.
- No Base44 production deployment or live provider connection was activated.
- Public web statements are treated as vendor claims, not independent certification or a negotiated license.
- Original UCS files remain the source of truth; changes are confined to the existing Base44 feature branch and the new GitHub feature branch.

## 3. Seven-category assessment

### 3.1 Structure and data types

Publicly described datasets include:
- Keyword metrics: search volume, CPC, competition, difficulty, intent and SERP features.
- Domain metrics: organic/paid keywords, estimated traffic, movement and competitors.
- Backlinks: referring domains, active/lost links, anchors and link attributes.
- SERP data: current and historical search results, snippets, positions and SERP features.
- Custom datasets, regional databases, CSV/JSON exports and API delivery.
- AI Overview-related data is advertised on the Data page.

Coverage, fields, historical depth, freshness, regional availability and data entitlements must be specified in the purchased package. The public Data page currently advertises 230 regional databases and a subset of market coverage; do not assume every market or field is included in a particular quote.

### 3.2 Source code and components

No Serpstat SDK or provider source package was supplied for inspection. UCS should use a provider-neutral adapter boundary rather than coupling core workflows to a Serpstat-specific response model.

Proposed components:
- SerpstatDataProvider interface
- API transport and authentication module
- Request/credit budget guard
- Response schema validation and normalization
- Data provenance and retrieval timestamp capture
- Retention/export policy enforcement
- Error, retry, timeout and rate-limit handling

### 3.3 Dependencies and configuration

The public Data page advertises API/JSON and bulk CSV/JSON delivery. Its platform-data offer is presented as a tailored package and onboarding process. The exact Data API contract must be requested from Serpstat.

Required before implementation:
- Contracted base URL and API version
- Authentication method and token lifecycle
- Supported methods and request/response schemas
- Rate limits, quotas, concurrency and pagination
- Credit calculation and billing rules
- Regional database identifiers
- Error codes, retry guidance and SLA
- Sandbox or non-billable test access
- Export, cache and retention rules

**Protocol caution:** Do not assume that the enterprise Data API and the standard public API share the same endpoint, authentication, protocol or entitlement model. Obtain the actual contract for the quoted Data package.

### 3.4 Security, privacy and licensing

Security controls required in UCS:
- Store credentials only in a server-side secret store.
- Never commit API keys, tokens, customer prompts or provider responses containing restricted data.
- Apply least privilege, request allowlists, input validation, output filtering and bounded retries.
- Redact credentials and sensitive query data from logs.
- Encrypt data in transit and at rest.
- Record provider, package, market, method, retrieval time and license reference for every dataset.
- Enforce deletion, retention, export and customer-access obligations.

Licensing status:
- Public platform-integration and white-label marketing statements found.
- Standard subscription cancellation/renewal terms found.
- The public cancellation page refers to a separate user/license agreement accepted during payment; that agreement and a UCS-specific enterprise data license have not been obtained.
- General Terms URL checked in this review returned 404; it is not treated as evidence of a valid current license.
- No written permission for UCS, AI/ML training, raw redistribution, resale, white-label delivery, derived data or persistent storage has been received.

**Licensing gate:** BLOCKED pending written confirmation and contract review.

### 3.5 Tests and build compatibility

Planned tests (not run; no live API calls):
- SERP-T001: API contract and authentication configuration
- SERP-T002: response schema and unknown-field handling
- SERP-T003: pagination and row limits
- SERP-T004: rate-limit and retry behavior
- SERP-T005: credit/budget guard
- SERP-T006: timeout and provider outage handling
- SERP-T007: normalized data and provenance fields
- SERP-T008: secret and PII leakage prevention
- SERP-T009: retention/deletion enforcement
- SERP-T010: license-scope enforcement for export and customer display
- SERP-T011: SHA-256 manifest verification
- SERP-T012: mock-only integration tests with no provider credits

Acceptance requires all mandatory tests to pass against a documented sandbox or approved test fixture. Live paid tests require separate approval.

### 3.6 Export, GitHub and UCS synchronization

Target architecture:

`UCS Core → SEO/Search Intelligence Interface → Serpstat Adapter → Contracted Data API`

Evidence and governance:
- GitHub feature branch and Draft PR only.
- Notion canonical assessment and decision record.
- Base44 internal workspace page with read-only status and links.
- Firecrawl used for public-source research; no Serpstat data endpoint invoked.
- Stripe limited to future billing architecture research; no Stripe account objects changed.
- HubSpot vendor record is pending the CRM connector's explicit record-level confirmation and account onboarding.

This is documentation synchronization, not a live bidirectional data pipeline.

### 3.7 SHA-256 and evidence

Evidence register:
- E-SERP-001: Serpstat Data page — platform/API/white-label/enterprise licensing claims.
- E-SERP-002: Serpstat Data Source for SaaS page — product integration and public support contact.
- E-SERP-003: Serpstat public API documentation link — API reference entry point; exact enterprise contract still required.
- E-SERP-004: Serpstat license cancellation/renewal page — subscription administration only; not a data-rights grant.
- E-SERP-005: Serpstat Privacy Policy — personal-data processing policy; not a dataset license.
- E-SERP-006: Base44 App B feature-branch inspection — TanStack Start, React 19, existing owner-scoped workspace and test scripts.
- E-SERP-007: GitHub main baseline — commit `0e0d80a4e2265362fd9175a8263ca174291a9927`.

SHA-256 values for committed assessment artifacts are recorded in the adjacent `SHA256SUMS.txt` after writing and verification. Hashes establish byte integrity only; they do not establish authorship, legal rights or provider approval.

## 4. Requirements register

| Requirement ID | Requirement | Priority | Acceptance evidence |
|---|---|---:|---|
| SERP-REQ-001 | Provider-neutral UCS adapter | MUST | Interface and adapter contract |
| SERP-REQ-002 | Exact enterprise API specification | MUST | Provider-issued API contract |
| SERP-REQ-003 | Written commercial license for UCS | MUST | Signed agreement/addendum |
| SERP-REQ-004 | Explicit raw/derived/white-label/customer display rights | MUST | Rights matrix in agreement |
| SERP-REQ-005 | Explicit AI/ML training, inference and embedding rights | MUST | Written opt-in/permission |
| SERP-REQ-006 | Storage, cache, historical retention and deletion terms | MUST | Contracted retention schedule |
| SERP-REQ-007 | Secure credential and data handling | MUST | Threat model and security tests |
| SERP-REQ-008 | API quota, rate and cost guard | MUST | Tested budget enforcement |
| SERP-REQ-009 | Provenance and SHA-256 evidence | MUST | Dataset manifest |
| SERP-REQ-010 | Export and customer access policy | MUST | License-aware export tests |
| SERP-REQ-011 | GitHub feature branch and Draft PR review | MUST | PR review evidence |
| SERP-REQ-012 | Human approval before live integration | MUST | Owner decision record |

## 5. Risk register

| Risk ID | Risk | Severity | Mitigation |
|---|---|---:|---|
| SERP-R01 | Public marketing statement mistaken for a binding license | Critical | Obtain signed UCS-specific license |
| SERP-R02 | Raw or derived data redistributed beyond entitlement | Critical | Contracted rights matrix and export controls |
| SERP-R03 | AI/ML training or embeddings not permitted | High | Explicit written permission; default deny |
| SERP-R04 | API credits or usage costs exceed budget | High | Quota guard, hard budget cap and alerts |
| SERP-R05 | Enterprise API differs from public API | High | Obtain exact API contract and mock tests |
| SERP-R06 | Historical data retained after license expiry | High | Retention/deletion workflow and exit clause |
| SERP-R07 | API credential exposed in code or logs | Critical | Secret store, redaction and secret scanning |
| SERP-R08 | Vendor or subprocessors process customer query data | High | DPA, data-flow and residency review |
| SERP-R09 | Stale or incomplete data presented as current | Medium | Timestamp, freshness metadata and UI labels |
| SERP-R10 | GitHub/Base44 drift or untracked sync | Medium | Versioned manifests and explicit one-way sync records |

## 6. Written licensing confirmation required

Request Serpstat to confirm in writing:
1. Whether UCS may use the Data API in a commercial SaaS/software product.
2. Whether raw records may be displayed to UCS customers or only used internally.
3. Whether white-label dashboards, reports, exports and resale are allowed.
4. Whether derived metrics, aggregates, cached results and historical snapshots may be stored and displayed.
5. Whether any raw or derived data may be redistributed, exported or made downloadable.
6. Whether data may be used for AI/ML training, fine-tuning, inference context, embeddings, vector indexes or retrieval-augmented generation.
7. Whether customer prompts, URLs, domains or search queries are retained or used by Serpstat or subprocessors.
8. Permitted markets, regions, users, request volume, concurrency, retention and deletion requirements.
9. API rate limits, credit schedule, sandbox/test access, SLA, support and incident notification.
10. Contract duration, termination, post-termination data deletion and audit rights.
11. Attribution, branding, confidentiality and restrictions on competitive products.
12. DPA, subprocessors, processing locations and cross-border transfer terms.

No provider response has yet been received. Status remains PENDING.

## 7. Acceptance and release gates

- [ ] Serpstat-issued Data API specification reviewed
- [ ] Written UCS commercial license received
- [ ] White-label and end-user display rights confirmed
- [ ] Raw/derived/export rights confirmed
- [ ] AI/ML permissions explicitly confirmed or disabled
- [ ] DPA, subprocessors and residency reviewed
- [ ] Price, credits, quota and SLA approved
- [ ] Mock contract tests passed
- [ ] Security and retention tests passed
- [ ] SHA-256 manifest independently verified
- [ ] GitHub Draft PR reviewed
- [ ] Base44 workspace reviewed
- [ ] HubSpot vendor record approved and created if desired
- [ ] System Owner approval recorded before live activation

## 8. Integration destination status

| Destination | Intended role | Status in this draft |
|---|---|---|
| GitHub | Versioned assessment and Draft PR | Draft branch/PR |
| Notion | Canonical research and governance record | Draft page |
| Base44 | Internal UCS provider assessment workplace | Feature-branch page |
| Stripe | Future UCS monetization/billing design | Documentation only; no account changes |
| Firecrawl | Public source research and evidence capture | Research used; no paid Serpstat dataset call |
| HubSpot | Vendor/partner CRM tracking | Pending record-level approval; portal onboarding incomplete |

## 9. Final status

**Assessment:** DRAFT  
**Commercial license:** PENDING WRITTEN CONFIRMATION  
**API credentials:** NOT CONFIGURED  
**Live API requests:** NOT STARTED  
**Data ingestion:** NOT STARTED  
**Stripe billing objects:** NOT CREATED  
**Production approval:** NOT GRANTED  
**Owner approval:** Required before any live integration, payment, data redistribution or release.

**Owner:** iBeth SGM — System Owner & Technology Architect
