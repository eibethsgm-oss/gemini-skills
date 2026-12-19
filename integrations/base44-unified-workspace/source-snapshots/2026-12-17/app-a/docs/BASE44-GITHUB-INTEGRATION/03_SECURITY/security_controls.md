# Security Controls

- Keep REST/GraphQL token-bearing clients in `.server.js` modules only.
- Obtain credentials from the Base44 GitHub connector in server code after its mode is selected and OAuth consent is completed.
- Never accept a GitHub token from the browser, write it to entities, or log authorization headers.
- Enforce signed-in identity and admin role in every server function; the route guard/UI is not the authorization boundary.
- Restrict repository access to `eibethsgm-oss/gemini-skills` until a reviewed allowlist change.
- REST path allowlist, GET-only requests, input validation and pagination caps.
- GraphQL static query allowlist, read-only operation checks, query size/depth caps and bounded cursor pagination.
- Treat GraphQL errors in HTTP 200 responses as failures; do not silently use partial data.
- Audit only allowlisted metadata fields; exclude credentials, raw headers, prompts and raw response bodies.
- Webhook signatures use HMAC SHA-256. Do not enable webhooks until an atomic durable delivery-ID store is wired.
- No main-branch mutation, merge or repository write methods in the current adapter.