# UCS Unified Workspace — Persistent Workspace Milestone

Date: 2026-12-17
Repository: `eibethsgm-oss/gemini-skills`
Branch: `feature/ucs-unified-workspace-v1`
Status: Implemented in Base44 feature branches; awaiting user runtime verification and secure inter-app integration.

## App A — Control Hub
- Authenticated route; private data is loaded only after session resolution.
- Creates one `WorkspaceProject` and nine `WorkspaceTask` records from an objective.
- Lists recent projects/tasks from persistent Base44 entities.
- Internal plan creation does not dispatch external actions or send App B events.
- Plan builder extracted to `src/lib/workspace-plan.js`.

Base44 app: `6b1e634e256068919f1373a9`
Branch: `feature/base44-github-integration`
Checkpoint: `6b22e238964a8d745d7aa88a`
Commit: `c7d6548fcc7c62845a07339df6dbe12e14fe1b91`

## App B — Development Workspace
- Authenticated route; private data is loaded only after session resolution.
- Lists, creates and updates `DevelopmentTask` records in persistent Base44 storage.
- Supports SEO/AEO/GEO lanes and low/medium/high/critical priorities.
- UI lifecycle: queued/received → running → succeeded.
- Task payload and lifecycle helpers extracted to `src/lib/task-contract.js`.

Base44 app: `6b1e63051c36f9e080e18701`
Branch: `feature/ucs-unified-workspace-v1`
Checkpoint: `6b22e23ad323b457d4bac384`
Commit: `5149537b7c457addc2b45fd0c87069da55c6d022`

## Verification
App A:
- ESLint: passed.
- Node tests: 15/15 passed (13 existing GitHub security tests + 2 workspace plan tests).
- Vite build: passed.

App B:
- ESLint: passed.
- Node tests: 4/4 passed.
- Vite build: passed.

Live data inspection before user-driven testing:
- App A WorkspaceProject: 0 records.
- App B DevelopmentTask: 0 records.
No sample business records were inserted.

## SHA-256
App A:
- `src/routes/index.jsx`: `9013959961891dcf8eff3c393db38036b81aded10a3fa75ef3d0f0314bc116a2`
- `src/lib/workspace-plan.js`: `f678db548513bd8b6c6b7df54f8cef68979758c1ddec1ce0117a592bdb2683ad`
- `tests/ucs/workspace-plan.test.js`: `21eeedd952478dd4d3be5b1b70ce902065ab609d0461b01050d921424acb7dc8`
- `package.json`: `48e51bd3d2a94f84af0370486a37abc8eca3991c29ec7787e56e08b475de76bc`
- `base44/entities/WorkspaceProject.jsonc`: `91c09edc1a11228b84e9aa965e3b6a1f2e8749fc2b81e38605c4de1b65f182c1`
- `base44/entities/WorkspaceTask.jsonc`: `112f95ead633a2f42b1a5bd4731a9c215fedc04c96814fb6c9361d6b9bba2d34`

App B:
- `src/routes/index.jsx`: `e7e9aaba52c95c76f39614f59ddafa114ce28b86f803d8ce81260eb5547f36bc`
- `src/lib/task-contract.js`: `66c055e327aca1adec1cfe8f03288619ee2849c78a3332de7095f2bcf8063214`
- `tests/ucs/task-contract.test.js`: `27843a668166c993300346563c6d0b35ad6ef1afe9c973da5fdca9f8b71e571c`
- `package.json`: `748528f4a1e2176380e33aa12b2ab91133231c6f434d53b721c2f2fa9a27bfe9`
- `base44/entities/DevelopmentTask.jsonc`: `7837d8d5cb96f1acee4b95c5fe6e577ef1616bfd2aac77c77b1a390cec64a157`

## Not yet complete
- App A → App B task dispatch and status callbacks.
- Signed webhook/bridge, atomic replay protection, durable outbox, retries/dead-letter and reconciliation.
- Continuous GitHub sync from inside Base44; the Base44 GitHub connector is disconnected.
- No OAuth scopes or external write permissions changed.
- No merge or production deployment has occurred.

## Acceptance gates
1. User creates a project in App A and confirms 1 project + 9 tasks persist after reload.
2. User creates a task in App B and confirms it persists after reload.
3. Build the inter-app bridge with authenticated service identity, HMAC, strict event contract and atomic idempotency.
4. Enable GitHub connector only after selecting shared or app-user mode and reviewing exact scopes.
5. End-to-end tests verify isolation, replay rejection, retry, audit integrity and evidence hashes.
