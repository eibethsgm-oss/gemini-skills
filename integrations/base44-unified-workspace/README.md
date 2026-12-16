# UCS Unified Workspace v1.0 — Base44 integration

This directory contains a reviewed source snapshot of two Base44 apps. GitHub is the source of truth for code review and history; each Base44 app currently has an independent database.

## Implemented
- App A Control Hub: authenticated, owner-scoped persistent project and task creation.
- App A plan builder: one objective creates one project and nine SEO/AEO/GEO tasks in App A's persistent store.
- App B Development Workspace: authenticated, owner-scoped persistent task listing, creation and status updates.
- App B task lifecycle: queued/received → running → succeeded.
- Contract helpers and automated tests for both apps.
- Entity definitions and implementation evidence are mirrored in this repository.

## Real integration boundaries
- App A and App B are separate Base44 apps with separate data stores.
- App A creates project/tasks in App A only. It does not dispatch tasks to App B.
- App B manages records created in its own store. It does not receive App A tasks yet.
- No signed inter-app bridge, durable outbox, atomic replay claim, retry processor or reconciliation service is implemented.
- No sample records were seeded. Initial live entity queries returned zero records.
- Base44's GitHub connector is disconnected. This PR is a source/review snapshot, not continuous two-way app-to-repository sync.
- Other provider connectors remain disconnected.

## Security
- Workspace pages require an authenticated session before accessing personal data.
- Entity read/update/delete rules are owner-scoped using Base44's built-in `created_by_id`.
- Current UI data calls run as the signed-in user; no service-role bypass is used for these paths.
- Creating plans only creates internal records; it does not publish content or write to external providers.
- A future inter-app bridge must use HMAC authentication, timestamp validation, strict payload validation, atomic replay claims, durable delivery and reconciliation. A non-atomic check-then-insert against a normal entity is not sufficient against concurrent replay.

## Next integration gate
Before connecting GitHub inside Base44, choose the connector mode:
- **Shared:** one owner GitHub account serves all app users.
- **App-user:** each app user connects their own GitHub account.

The connector currently reports `connected: false`; no OAuth scopes have been requested or changed.
