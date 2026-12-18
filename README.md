# Gemini Skills & Universal Coding System

A repository-level guide to the Gemini API agent skills, the Universal Coding System (UCS), Base44 source snapshots, security engineering, GitHub automation, governance, and evidence.

> **Documentation status:** This is a consolidated project map, not a claim that every planned integration is complete. Status labels distinguish implemented code, recorded verification, plans, and capabilities that are not implemented. Review linked source documents and pull requests before relying on implementation details.

## 1. Project Overview & System Architecture

This repository contains two related but distinct software areas:

1. **Gemini API Skills** — agent-facing reference material and utilities for building applications with Gemini APIs.
2. **Universal Coding System (UCS)** — a local-first toolkit for multi-language source discovery, structural validation, heuristic security checks, SHA-256 manifests, synchronization planning, and opt-in GitHub synchronization.

Base44 UCS applications are maintained as separate application projects. Their source snapshots and evidence are proposed in [Draft PR #12](https://github.com/eibethsgm-oss/gemini-skills/pull/12); they are not part of `main` until that PR is reviewed and merged.

### Status vocabulary

| Label | Meaning |
|---|---|
| **Implemented** | Relevant source or configuration exists in the referenced revision. |
| **Verified (recorded)** | A dated report or CI result records a successful check; it is not a fresh result from this README change. |
| **Planned** | Described as a future task or design, with no implementation claim. |
| **Not implemented** | Explicitly absent or not enabled in the inspected scope. |
| **Unverified** | Evidence was not available to establish the claim. |

## 2. Gemini API Skills

The repository's five skills provide task-specific context for Gemini development:

| Skill | Purpose |
|---|---|
| [gemini-api-dev](skills/gemini-api-dev/SKILL.md) | Gemini API application development, SDK usage, interactions, structured output, tools, and related workflows. |
| [gemini-api-cli](skills/gemini-api-cli/SKILL.md) | Gemini API workflows from the command line. |
| [gemini-live-api-dev](skills/gemini-live-api-dev/SKILL.md) | Real-time, bidirectional Gemini Live API application patterns. |
| [gemini-omni-flash-api](skills/gemini-omni-flash-api/SKILL.md) | Gemini media/video generation workflows and local batch utilities. |
| [genie-4-live-world](skills/genie-4-live-world/SKILL.md) | Real-time interactive world-generation and simulation patterns. |

Each skill has its own security guidance where applicable. These are instructional assets and sample utilities; their presence does not certify applications built with them or Google's hosted services.

## 3. Universal Coding System (UCS)

The UCS project is located at [`projects/universal-coding-system/`](projects/universal-coding-system/README.md).

**Implemented in repository source:** language/file discovery, bounded filesystem traversal, configuration validation, heuristic security scanning, SHA-256 manifests, local three-way directory synchronization, and a separate GitHub Git-object synchronization module.

**Scope boundary:** UCS is not a universal compiler, semantic translator, or arbitrary code runner. It treats discovered source as data and does not execute source files, configured compilers, shell commands, hooks, or plugins.

The project README describes UCS as v0.2.0, while the checked-in `package.json` currently reports package version `0.2.1`. Treat package metadata as the current package version and resolve this documentation/version discrepancy as a separate release-governance task.

### Requirements and local checks

- Node.js 20 or later.
- The UCS package declares no runtime dependencies.
- From `projects/universal-coding-system/`, run `npm test`, `npm run lint`, `npm run validate`, and `npm run security`.
- `npm run check` combines lint, tests, validation, and the heuristic security scan.

See [UCS README](projects/universal-coding-system/README.md), [Security Policy](projects/universal-coding-system/SECURITY.md), [Sync Engine](projects/universal-coding-system/SYNC-ENGINE.md), and [GitHub Sync](projects/universal-coding-system/GITHUB-SYNC.md).

## 4. UCS App A — Control Hub

**Source of truth for the Base44 snapshot:** Draft PR #12, not `main`.

- Base44 app: UCS App A — Control Hub.
- Base44 source branch: `feature/base44-github-integration`.
- Source revision: `76d3039b56211a25a07456010679b442fefbd533`.
- Recorded tracked-file count: 138.
- Recorded validation in the 2026-12-17 sync report: 15/15 tests passed; lint and build passed.

The source projection, per-file manifest, and byte-exact archive are available in [Draft PR #12](https://github.com/eibethsgm-oss/gemini-skills/pull/12/files). Exact archive SHA-256: `ce10979574c00c5651b07fdc185b25ef9872154577d135a0297362f87bed33b0`.

## 5. UCS App B — Development Workspace

**Source of truth for the Base44 snapshot:** Draft PR #12, not `main`.

- Base44 app: UCS App B — Development Workspace.
- Base44 source branch: `feature/ucs-unified-workspace-v1`.
- Source revision: `5149537b7c457addc2b45fd0c87069da55c6d022`.
- Recorded tracked-file count: 114.
- Recorded validation in the 2026-12-17 sync report: 4/4 tests passed; lint and build passed.

The source projection, per-file manifest, and byte-exact archive are available in [Draft PR #12](https://github.com/eibethsgm-oss/gemini-skills/pull/12/files). Exact archive SHA-256: `08f5022332b217943cf639cb05d64cbd8e75f590e71ad5b5cd64a97014faa1f1`.

These test counts are historical report values, not test runs performed by this README change.

## 6. Base44 Integration & Sync Architecture

Draft PR #12 proposes a source mirror at `integrations/base44-unified-workspace/` and records two separate Base44 applications.

**Verified in the PR's sync report and manifest:**
- 138 tracked files for App A and 114 for App B (252 total).
- Per-file SHA-256 manifests and two byte-exact `git archive` tarballs.
- Uploaded source files retained in a separate import archive rather than overwriting canonical repository files.
- No production records, credentials, runtime databases, or deployment state copied.

**Not implemented / not enabled in the reported snapshot:**
- Base44 native GitHub connector remains disconnected.
- Sync is a manual, one-way source snapshot, not continuous or bidirectional synchronization.
- App A and App B retain separate databases.
- No inter-app dispatch bridge, signed durable outbox, replay protection, retry/dead-letter processor, or reconciliation service is implemented.

The authoritative report and manifest are linked from [Draft PR #12](https://github.com/eibethsgm-oss/gemini-skills/pull/12). Their paths are on that PR's feature branch and are not yet guaranteed to exist on `main`.

## 7. Owner Identity & Governance

**Project owner:** iBeth SGM  
**Role:** System Owner & Technology Architect  
**Governance direction:** Owner approval is required for project changes and release/merge decisions.

The repository's [AI Security Governance](AI_SECURITY_GOVERNANCE.md) establishes human accountability, least privilege, data minimization, evidence-based claims, and human review before merge. That document explicitly distinguishes policy from technical enforcement.

**Enforcement status:** This README records the owner-governance requirement; it does not prove that GitHub branch protection, CODEOWNERS, required reviews, or organization-level policies enforce it. The inspected `main` branch API reported branch protection disabled at the time of this documentation work. Repository administrators should configure and independently verify the required protections.

## 8. Security Architecture & Threat Boundaries

Security is component-specific. Relevant references include:

- [AI Security Governance](AI_SECURITY_GOVERNANCE.md)
- [Security Hardening Baseline](SECURITY_HARDENING.md)
- [Security Remediation Notes](SECURITY_REMEDIATION.md)
- [UCS Security Policy](projects/universal-coding-system/SECURITY.md)

**Gemini Skills:** the hardening guidance covers credential handling, caller authentication and authorization, prompt-injection boundaries, rate and resource limits, log redaction, dependency pinning, and isolation of media processors. Remediation notes state that the batch input-side TOCTOU mitigation is pending CI and reviewer validation; do not treat it as independently certified or universally applied to every local-file entry point.

**UCS:** bounded traversal, symlink rejection, heuristic secret/risky-code patterns, and fail-closed conflict handling are documented. Heuristic scanning can have false positives and false negatives and is not a full SAST, malware, dependency, or secret-scanning solution.

**Base44 snapshot:** the recorded pattern scan found no matches for the tested common token/private-key patterns and no tracked environment/credential-named paths. The report explicitly says this is not a full secret scan.

No section of this README is a security certification or guarantee that a deployed application is secure.

## 9. Dependencies & Configuration

- Gemini Skills: inspect individual skill instructions and scripts for runtime and SDK requirements.
- UCS: Node.js 20+; `package.json` reports no runtime dependencies. The package lockfile and scripts remain part of the project source.
- Base44 snapshots: the PR #12 source trees include `package.json`, `package-lock.json`, `vite.config.js`, `wrangler.jsonc`, ESLint/Tailwind configuration, and `base44/config.jsonc` where present.

No dependencies were installed or updated as part of this README work. No new build or runtime compatibility claim is made for the Base44 apps.

## 10. Tests, Build & Quality Assurance

| Component | Evidence available | Interpretation |
|---|---|---|
| UCS local project | `npm test`, `npm run lint`, `npm run validate`, `npm run security` scripts; CI workflow configured | Commands and workflow are implemented; current run status must be checked in GitHub Actions. |
| Gemini media utilities | Python compile and unittest commands in security workflows | Workflow configuration exists; check the run for the exact commit before claiming a pass. |
| Base44 App A | 15/15 tests, lint/build passed in 2026-12-17 sync report | Historical recorded result. |
| Base44 App B | 4/4 tests, lint/build passed in 2026-12-17 sync report | Historical recorded result. |

The Base44 results above are not fresh tests for this README commit. This documentation task does not install packages or run application builds.

## 11. GitHub Automation & Branch Governance

Workflows currently present on `main` include:

- `.github/workflows/ucs-ci.yml` — UCS CI on relevant project changes, with an OS/Node.js matrix.
- `.github/workflows/ucs-manifest.yml` — manual, scheduled, and path-triggered UCS manifest generation; uploads an artifact.
- `.github/workflows/gemini-security-regression.yml` and `.github/workflows/security-regression.yml` — Python compilation and batch-security unittest workflows.

The UCS GitHub sync module is opt-in and uses an injected least-privilege GitHub client. Its documentation describes non-force ref updates for unprotected branches and draft PR creation for protected branches. It does not merge PRs or force-push.

**Governance warning:** the inspected `main` branch was reported as unprotected. Workflow permissions and branch rules are separate controls. Configure and verify branch protection/rulesets, required checks, required human review, and least-privilege automation credentials before relying on enforced governance.

## 12. Export, Import & Recovery

- **Local UCS sync:** explicit source-to-destination three-way synchronization with a trusted common base, staging, verification, retained history, and explicit rollback. This is a local filesystem operation, not a distributed transaction.
- **UCS GitHub sync:** records commit/tree history and uses non-force updates; rollback is a new commit and is refused if the target branch has advanced. Protected-branch operations use draft PRs.
- **Base44 source recovery:** the PR #12 tar.gz archives are the byte-exact recovery sources. Text projections are convenient for review but may normalize line endings.
- **Runtime recovery:** live Base44 records, production databases, secrets, and deployment state were not included in the reported source snapshots. This README does not claim they can be restored from those archives.

Never perform a rollback, restore, or destructive sync without reviewing the exact target, receipt, backup integrity, authorization, and expected impact.

## 13. SHA-256, Evidence & Traceability

The Base44 sync report records these archive hashes:

| Artifact | SHA-256 |
|---|---|
| UCS App A source archive | `ce10979574c00c5651b07fdc185b25ef9872154577d135a0297362f87bed33b0` |
| UCS App B source archive | `08f5022332b217943cf639cb05d64cbd8e75f590e71ad5b5cd64a97014faa1f1` |
| Uploaded import ZIP | `fbb4da7a7b934d5361d8b12b4abf625a11c18d0fdcdc006642479c0041e35676` |

The existing root README on `main` has Git blob SHA-1 `3612fd23546967def5d4d35f353980095fe34eff`; this is **not** a SHA-256 digest. The consolidated README's SHA-256 must be recorded against the exact committed file bytes in the feature-branch evidence record.

For this README change, see the [traceability record](docs/README-TRACEABILITY-2026-12-18.md) and [SHA-256 manifest](docs/README-SHA256SUMS-2026-12-18.txt). For every release or sync, preserve repository, branch, base/head commit SHAs, source revision, changed paths, test commands, CI run/job URLs, SHA-256 manifests, reviewer decision, and residual risks. See [AI Security Governance](AI_SECURITY_GOVERNANCE.md) for evidence expectations.

## 14. Installation & Developer Guide

### Gemini Skills

Examples from the existing Gemini Skills installation instructions:

```sh
npx skills add google-gemini/gemini-skills --list
npx skills add google-gemini/gemini-skills --skill gemini-api-dev
```

Other setup paths (including Context7, Antigravity, Claude Code, Cursor, and Codex) are described in the individual skill repository documentation.

### UCS

```sh
cd projects/universal-coding-system
node --version
npm test
npm run check
node src/cli.js detect .
node src/cli.js validate .
node src/cli.js security .
node src/cli.js manifest .
```

The checks above assume Node.js 20 or later. The package currently declares no runtime dependencies.

### Base44 applications

The Base44 App A/B snapshots in Draft PR #12 are source exports, not a turnkey production deployment. Follow app-specific Base44 documentation and verify environment configuration, secrets, database ownership, and deployment permissions before running or deploying either app.

## 15. Known Limitations & Roadmap

Known limitations documented in the inspected sources:

- Base44 App A and App B are separate applications and databases.
- Base44 native GitHub connector is not connected; no continuous/bidirectional sync is enabled.
- Inter-app dispatch, durable outbox, replay protection, retry/dead-letter handling, and reconciliation are not implemented in the Base44 snapshot.
- UCS heuristic security scanning is not a substitute for dedicated scanners.
- UCS local sync is not a distributed transaction; filesystem and crash-durability limits are documented in `SYNC-ENGINE.md`.
- UCS GitHub sync does not support submodule pointer synchronization and depends on GitHub API permissions and branch/ruleset visibility.
- Root branch protection was reported disabled in the inspected GitHub response; enforcement must be configured and rechecked.
- Base44 source snapshots do not include live data, credentials, runtime state, or deployment state.
- UCS README version text (v0.2.0) and package metadata (0.2.1) need release/version alignment.

Potential next steps (not claims of completed work): review and merge Draft PR #12; reconcile UCS version metadata; establish required branch protection and owner review rules; run current CI and security scans; design and separately approve Base44 inter-app integration and bidirectional sync; define runtime-data backup and recovery separately from source-code export.

## 16. License & Third-party Notices

- The repository root `LICENSE` is **Apache License 2.0**.
- The UCS project README states that files under `projects/universal-coding-system/` are **MIT**; confirm file-level notices and distribution boundaries before redistributing mixed repository contents.
- Gemini Skills and third-party SDKs/tools may have their own terms, notices, and attribution requirements. Review the relevant source package and upstream license before redistribution.
- A root license must not be assumed to override a nested project license or third-party terms.

---

## Source of truth and review

This consolidated README is proposed on the documentation feature branch and does not replace the original `main` README unless an authorized human later reviews and merges its pull request.

- Repository: https://github.com/eibethsgm-oss/gemini-skills
- UCS Base44 source snapshot: https://github.com/eibethsgm-oss/gemini-skills/pull/12
- Governance reference: [AI_SECURITY_GOVERNANCE.md](AI_SECURITY_GOVERNANCE.md)
- Original Gemini Skills content is preserved in the base branch history.
