export const REPOSITORY_SECURITY_QUERY = `query RepositorySecurity($owner: String!, $name: String!, $first: Int!, $after: String) {
  repository(owner: $owner, name: $name) {
    name
    defaultBranchRef {
      name
      target { ... on Commit { oid } }
    }
    pullRequests(first: $first, after: $after, states: OPEN) {
      nodes { number title state isDraft url }
      pageInfo { hasNextPage endCursor }
    }
  }
  rateLimit { cost remaining resetAt }
}`;