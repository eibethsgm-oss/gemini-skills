# Base44 source snapshots

Date: 2026-12-17. Each app folder contains a complete tracked-file UTF-8 projection from its named Base44 feature branch. Per-file SHA-256 values were computed from the original Base44 tracked files.

**Byte-exact restore source:** use the adjacent `app-a-source.tar.gz` and `app-b-source.tar.gz` archives. They were created directly with `git archive`; their Git blob SHA-1 values were verified against Base44. The text projection can normalize line endings through the read-file interface and must not be used for byte-exact restore.

Runtime state, untracked files, dependencies, build output, caches and environment secrets are excluded.
