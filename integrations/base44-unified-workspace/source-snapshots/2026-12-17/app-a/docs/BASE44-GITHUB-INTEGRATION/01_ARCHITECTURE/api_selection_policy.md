# API Selection Policy

REST is preferred for repository metadata, pull requests, branches and Actions runs. REST calls must send `X-GitHub-Api-Version: 2026-03-10`; only GET is exposed in this adapter.

GraphQL is used for related nested dashboard fields. GraphQL operations are static checked-in documents; REST date-based version headers do not apply to GraphQL. Schema deprecation must be monitored separately.

Use bounded pagination, request only necessary fields, and surface rate-limit state. Do not automatically retry 403/429 without a bounded policy honoring Retry-After/reset.