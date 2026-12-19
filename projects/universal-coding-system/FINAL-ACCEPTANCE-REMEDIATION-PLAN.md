# UCS v0.2.0 Final Acceptance — Remediation Work Plan

Status: IMPLEMENTATION IN PROGRESS — NOT ACCEPTED

Repository: eibethsgm-oss/gemini-skills
Baseline: main (captured when the remediation branch was created)
Working branch: fix/ucs-v0.2.0-final-acceptance
Target: projects/universal-coding-system/

## Scope and safety
- All changes must remain on this branch.
- Never push directly to main or force-update a ref.
- Preserve original source on main.
- No merge or deployment is authorized by this plan.
- Record test output, commit SHA and SHA-256 evidence for every accepted change.
- A failed or unavailable test is BLOCKED, not PASS.

## FA-01 — Version and release consistency
Tests: UCS-FA01-T01 (package/readme version agreement), T02 (CLI/package metadata), T03 (release metadata consistency).
Expected: all public version declarations agree with the intended release version; no silent downgrade or mismatch.
Evidence: version inventory, test output, diff, commit SHA.

## FA-02 — Git ref pattern matching
Tests: UCS-FA02-T01 (DEFAULT_BRANCH matches only the repository default branch), T02 (ALL matches all refs), T03 (wildcard single-segment), T04 (wildcard recursive), T05 (exclude precedence).
Expected: ref matching follows GitHub ruleset semantics and does not overprotect or underprotect a branch.
Evidence: unit-test output, fixtures, source diff.

## FA-03 — Ruleset enforcement
Tests: UCS-FA03-T01 (active), T02 (evaluate), T03 (disabled), T04 (unknown status), T05 (include), T06 (exclude).
Expected: only active rulesets are treated as enforced; unknown or unreadable security state fails closed where necessary.
Evidence: ruleset fixtures, test output, API response fixtures with secrets removed.

## FA-04 — REST API failure handling
Tests: UCS-FA04-T01 (401), T02 (403), T03 (404), T04 (409), T05 (422), T06 (5xx), T07 (stale branch SHA), T08 (PR creation failure).
Expected: failures are surfaced accurately; stale refs never overwrite newer heads; no false success; no force push.
Evidence: mocked HTTP responses, regression output, ref-state assertions.

## FA-05 — Security checks in CI
Tests: UCS-FA05-T01 (security command is invoked), T02 (success path), T03 (controlled failure blocks CI), T04 (least privilege), T05 (secret-safe logs).
Expected: CI runs npm run security and fails the job on security validation errors.
Evidence: workflow diff, Actions run, controlled failure evidence, permissions review.

## FA-06 — Tests and build compatibility
Tests: UCS-FA06-T01 through T09 for Node 20/22/24 on Ubuntu/Windows/macOS.
Expected: syntax, unit/regression, validation and security checks pass on the supported matrix.
Evidence: Actions job URLs and outcomes for each matrix cell; build logs if a build is part of the project contract.

## FA-07 — SHA-256 and traceability
Tests: UCS-FA07-T01 (complete scope inventory), T02 (SHA-256 generation), T03 (independent recomputation), T04 (manifest completeness), T05 (baseline commit/tree traceability), T06 (branch protection/ruleset evidence), T07 (evidence integrity), T08 (final report completeness).
Expected: every in-scope file and evidence artifact is covered; SHA-256 is not confused with Git blob SHA-1; all results are reproducible.
Evidence: manifest, independent verification output, commit/tree SHAs, protection/ruleset snapshots, final acceptance report.

## Acceptance rule
FA-01 through FA-07 pass only when all required tests pass and evidence is attached. Any missing execution, unavailable environment, unresolved security question or absent reviewer approval is BLOCKED. Final acceptance requires independent review. No merge or deployment occurs automatically.
