# Serpstat Traceability, Risk and Test Register

**Document ID:** SERPSTAT-TRACE-001  
**Version:** 1.0.0-DRAFT  
**Parent:** SERPSTAT-PROVIDER-ASSESSMENT-001

## Requirement-to-test traceability

| Requirement | Test IDs | Evidence required | Current state |
|---|---|---|---|
| SERP-REQ-001 Adapter boundary | SERP-T001, T007 | Interface and normalized fixtures | Planned |
| SERP-REQ-002 API contract | SERP-T001–T004 | Provider API specification | Blocked |
| SERP-REQ-003 Commercial license | SERP-T010 | Signed license/addendum | Blocked |
| SERP-REQ-004 Display/white-label | SERP-T010 | Explicit rights matrix | Blocked |
| SERP-REQ-005 AI/ML rights | SERP-T010 | Explicit written permission | Blocked |
| SERP-REQ-006 Retention/deletion | SERP-T009 | Contract and deletion evidence | Blocked |
| SERP-REQ-007 Security | SERP-T008 | Security test report | Planned |
| SERP-REQ-008 Cost controls | SERP-T005 | Budget-guard test evidence | Planned |
| SERP-REQ-009 Provenance/hash | SERP-T011 | SHA-256 manifest | Planned |
| SERP-REQ-010 Export restrictions | SERP-T010 | License-aware export tests | Blocked |
| SERP-REQ-011 GitHub review | N/A | Draft PR and review record | In progress |
| SERP-REQ-012 Owner approval | N/A | Decision record | Pending |

## Test register

| Test ID | Procedure summary | Expected result | Status |
|---|---|---|---|
| SERP-T001 | Validate provider API contract against approved schema | Contract and auth behavior match provider spec | NOT RUN |
| SERP-T002 | Validate valid, missing and unknown response fields | Deterministic normalization; unknown fields safely handled | NOT RUN |
| SERP-T003 | Exercise pagination and row limits with mock fixtures | No skipped/duplicated rows | NOT RUN |
| SERP-T004 | Simulate 429, 5xx and provider timeout | Bounded retry and safe failure | NOT RUN |
| SERP-T005 | Simulate exhausted budget and per-request credit ceiling | Request blocked before paid call | NOT RUN |
| SERP-T006 | Simulate provider outage | Circuit/error state visible; no unbounded retries | NOT RUN |
| SERP-T007 | Validate normalized records and provenance | Source, market, timestamp and contract version preserved | NOT RUN |
| SERP-T008 | Scan code/log fixtures for token and sensitive data leakage | No secret or restricted query leakage | NOT RUN |
| SERP-T009 | Exercise retention expiry and deletion | Data removed per approved schedule | NOT RUN |
| SERP-T010 | Attempt raw export, white-label and AI/ML use under each rights profile | Denied unless explicitly licensed | BLOCKED |
| SERP-T011 | Recompute file and dataset SHA-256 | Hashes match manifest | NOT RUN |
| SERP-T012 | Run mock-only integration tests | Pass without provider credentials or credits | NOT RUN |

## Evidence record format

Each executed test must record:
- Test ID and Requirement ID
- Preconditions and procedure
- Expected and actual result
- Evidence location and SHA-256
- Pass / Fail / Blocked
- External action, if any
- Reviewer and approval

## Non-negotiable gates

- No paid API request until cost controls and a test budget are approved.
- No raw/derived data export until the license explicitly permits it.
- No AI/ML training, fine-tuning, embeddings or vector-index retention without explicit written rights.
- No secrets in source code, logs, PR text or screenshots.
- No merge, production deployment or live activation without System Owner approval.
