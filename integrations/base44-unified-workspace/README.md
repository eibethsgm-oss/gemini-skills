# UCS Unified Workspace — Base44 source mirror

This directory stores reviewable source snapshots from the two Base44 UCS applications. The complete tracked-file snapshots for the 2026-12-17 export are under `source-snapshots/2026-12-17/`.

## Current source snapshots

- **App A — Control Hub:** Base44 branch `feature/base44-github-integration`, source commit `76d3039b56211a25a07456010679b442fefbd533`, 138 tracked files. Tests 15/15, lint and build passed.
- **App B — Development Workspace:** Base44 branch `feature/ucs-unified-workspace-v1`, source commit `5149537b7c457addc2b45fd0c87069da55c6d022`, 114 tracked files. Tests 4/4, lint and build passed.
- Each snapshot has a `SHA256SUMS.txt` file for per-file integrity verification.

## Sync semantics

GitHub is the review/history mirror for these exported source snapshots. This is a **manual, one-way source export**, not automatic or bidirectional synchronization. The Base44 native GitHub connector remains disconnected.

The snapshots include tracked source, configuration, documentation, tests and lockfiles. They exclude untracked files, environment files, credentials, runtime databases, dependency folders, build outputs and local caches.

## Data and integration boundaries

- App A and App B remain separate Base44 applications with separate databases.
- App A does not dispatch tasks to App B. No signed inter-app bridge, durable outbox, atomic replay claim, retry/dead-letter processor or reconciliation service is implemented.
- This source mirror does not copy live records, production data, credentials or deployment state.
- The source upload archive is preserved separately under `source-imports/2026-12-17/`. Older uploaded README/plugin metadata are retained as evidence and do not replace the newer canonical repository files.

See `SYNC-MANIFEST.json` and `SYNC-REPORT-2026-12-17.md` for source IDs, hashes, validation results and limitations.
