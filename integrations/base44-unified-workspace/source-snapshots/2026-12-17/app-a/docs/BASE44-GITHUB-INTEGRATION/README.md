# BASE44-GITHUB-INTEGRATION

Base44 app integration modules for `eibethsgm-oss/gemini-skills`.

## Modules
- `src/lib/github/rest/client.server.js`: REST GET-only adapter with pinned `2026-03-10` header, endpoint allowlist, bounded pagination, timeout and safe rate-limit errors.
- `src/lib/github/graphql/client.server.js`: GraphQL client with approved operation allowlist, timeout and HTTP-200 GraphQL error handling.
- `src/lib/github/graphql/pagination.js`: bounded cursor pagination (maximum 5 pages / 500 nodes by default).
- `src/lib/github/security`: admin/repository authorization, audit metadata redaction and webhook HMAC/replay primitives.
- `tests/github`: Node test-runner regression tests using mocked fetch responses.

## Server-only rule
Files ending in `.server.js` must only be imported from server functions or other server-only modules. Never import them into React components or browser routes. Pass a connector access token only from a server-side Base44 connector call; never accept it from user input or return it to the browser.

## Connector activation
The GitHub connector is present in the app catalog, mode `all`, but is not connected. Before connector-backed live calls are implemented, choose one:
- Shared: the app owner connects one GitHub account for all authorized app users.
- App User: each signed-in app user connects their own GitHub account.

No OAuth flow or token access is performed by these adapter modules. Keep live calls disabled until the mode is selected and OAuth consent is completed.

## Current security scope
Read-only REST and GraphQL only. No write endpoints, merge, branch deletion, or main-branch mutation are exposed. Webhook replay protection intentionally requires a durable store with an atomic `claim(deliveryId)` implementation; a process-local set is not acceptable.