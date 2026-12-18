# UCS Unified Workspace — Base44 source mirror

This directory stores reviewable source snapshots from the two Base44 UCS applications.

## Current source snapshots

- **App A — Control Hub:** Base44 branch `feature/base44-github-integration`, source commit `76d3039b56211a25a07456010679b442fefbd533`, 138 tracked files. Tests 15/15, lint and build passed.
- **App B — Development Workspace:** Base44 branch `feature/ucs-unified-workspace-v1`, source commit `5149537b7c457addc2b45fd0c87069da55c6d022`, 114 tracked files. Tests 4/4, lint and build passed.

## Exact source recovery

The canonical, byte-for-byte exports are:
- `source-snapshots/2026-12-17/app-a-source.tar.gz` — SHA-256 `ce10979574c00c5651b07fdc185b25ef9872154577d135a0297362f87bed33b0`
- `source-snapshots/2026-12-17/app-b-source.tar.gz` — SHA-256 `08f5022332b217943cf639cb05d64cbd8e75f590e71ad5b5cd64a97014faa1f1`

Each archive was created with `git archive` from the exact Base44 feature-branch HEAD. Its Git blob SHA-1 was checked against the Base44-generated object hash. Per-file SHA-256 manifests are beside the text snapshots.

The individual UTF-8 files under `source-snapshots/2026-12-17/app-a/` and `app-b/` are convenient review projections. The Base44 read-file interface may normalize line endings; **use the tar.gz archives for byte-exact restore or re-import**.

## Sync semantics

This is a **manual, one-way source export**, not automatic or bidirectional synchronization. The Base44 native GitHub connector remains disconnected.

The snapshots include tracked source, configuration, documentation, tests and lockfiles. They exclude untracked files, environment files, credentials, runtime databases, dependency folders, build outputs and local caches.

## Data and integration boundaries

- App A and App B remain separate Base44 applications with separate databases.
- App A does not dispatch tasks to App B. No signed inter-app bridge, durable outbox, atomic replay claim, retry/dead-letter processor or reconciliation service is implemented.
- This source mirror does not copy live records, production data, credentials or deployment state.
- The source upload archive is preserved separately under `source-imports/2026-12-17/`. Older uploaded README/plugin metadata are retained as evidence and do not replace the newer canonical repository files.

See `SYNC-MANIFEST.json` and `SYNC-REPORT-2026-12-17.md` for source IDs, hashes, validation results and limitations.
