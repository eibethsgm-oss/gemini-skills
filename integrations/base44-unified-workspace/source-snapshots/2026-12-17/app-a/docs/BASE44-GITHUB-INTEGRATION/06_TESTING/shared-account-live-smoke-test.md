# Shared GitHub Connector Live Smoke Test

Date: 2026-12-14  
Base44 app: `6b1e634e256068919f1373a9`  
Base44 branch: `feature/base44-github-integration` (`6b1e965cf93a07762cae8ab6`)  
GitHub account: `eibethsgm-oss`  
Repository allowlist: `eibethsgm-oss/gemini-skills`

## OAuth connection evidence

The Base44 connector listing was re-checked and reports:

- Connector: `github` / GitHub API
- Connector mode: `all` (Shared account connection)
- Auth method: OAuth
- Connected: `true`
- Status: `active`
- Connected account: `eibethsgm-oss`
- Granted scopes: `read:user`

No repository or workflow write scope is granted. Successful OAuth connection alone does not prove repository API access.

## Live test harness

A server-side, admin-gated, read-only smoke endpoint exists at:

`GET /api/github-smoke`

It obtains the connector credential server-side through
`context.getBase44().asServiceRole.connectors.getConnection("github")`.
The token is not accepted from request input, returned, or logged.

The endpoint is designed to perform:
1. REST `GET /repos/eibethsgm/gemini-skills`
2. REST `GET /repos/eibethsgm/gemini-skills/pulls?state=open&per_page=20&page=1`
3. An allowlisted GraphQL `RepositorySecurity` query (repository metadata, default branch, open PRs and rate-limit metadata)

It returns only a sanitized report. It requires an authenticated app user with admin role and is pinned to the repository allowlist. No mutation, branch, commit, PR, workflow dispatch, or repository write operation is present.

## Actual execution attempt

- Base44 returned a branch-specific preview URL and a short-lived preview token.
- A request to the preview endpoint without an authenticated preview session returned **HTTP 401: Invalid or missing preview authentication**.
- An attempt to exchange the one-time preview token and reuse the resulting session from the available command runner was blocked by the execution security boundary.
- Therefore the authenticated `GET /api/github-smoke` handler was **not reached** and no GitHub REST or GraphQL request is evidenced by this run.
- No GitHub API HTTP status, repository payload, PR count, GraphQL response, or GitHub API error was captured. These must not be reported as pass or fail.

## Results

| Check | Result | Evidence |
|---|---|---|
| OAuth connection | PASS | Base44 connector listing: active |
| Shared account identity | PASS | Connected account is `eibethsgm-oss` |
| Granted scope inspection | PASS | `read:user` |
| Preview route without session | BLOCKED (401) | Preview authentication required |
| Authenticated smoke endpoint | NOT EXECUTED | Preview session could not be established by available runner |
| REST live request via shared token | NOT EXECUTED | Handler was not reached |
| GraphQL live request via shared token | NOT EXECUTED | Handler was not reached |
| Regression tests | PASS | 13/13 tests |
| ESLint | PASS | `npm run lint` exit 0 |
| Vite build | PASS | `npm run build` exit 0 |

## Granted-scope limitations

The only confirmed OAuth scope is `read:user`.

- It confirms user-profile identity access.
- It does not grant private repository access via the `repo` scope.
- It does not grant `public_repo` or `workflow`.
- Public repository data may still be readable depending on GitHub's endpoint authorization behavior and the connected token. This run did not establish whether the connector token can read this repository.
- A 401 from GitHub would indicate an authentication failure; a 403 may indicate insufficient permission, organization policy, or rate limiting; a 404 may mean the resource is not visible to this token or does not exist. The observed 401 in this run came from Base44 preview authentication, not GitHub.
- Keep the scope set unchanged until an authenticated live request demonstrates a specific missing permission. Do not request write scopes for this read-only test.

## Safety and release status

- Only the pinned repository is in scope.
- No access token, preview token, authorization header, or raw provider error body is included in this report.
- No GitHub write operation was attempted.
- No deployment, publication, or merge was performed.
- Next required action: open the branch preview in an already authenticated browser session as an app Admin and invoke `GET /api/github-smoke`; then record its sanitized JSON response here.