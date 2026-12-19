# Release Checklist

- [ ] Select Shared or App User connector mode.
- [ ] Complete GitHub OAuth and verify minimum required scopes.
- [ ] Add server functions that retrieve the selected connector connection and pass its token only to `.server.js` adapters.
- [ ] Enforce `requireUser`, admin authorization and repository allowlist in every server function.
- [ ] Verify no token is present in client bundles, entity records, logs or responses.
- [ ] Run `npm test`, `npm run lint` and `npm run build`.
- [ ] Add provider integration tests and cross-platform checks where needed.
- [ ] Complete human security review before enabling any write operation.
- [ ] Do not publish or merge without explicit approval.