export class GitHubApiError extends Error {
  constructor(message, details = {}) {
    super(message);
    this.name = "GitHubApiError";
    this.status = details.status ?? 0;
    this.code = details.code ?? "GITHUB_API_ERROR";
    this.retryAfterSeconds = details.retryAfterSeconds ?? null;
    this.rateLimitRemaining = details.rateLimitRemaining ?? null;
    this.rateLimitReset = details.rateLimitReset ?? null;
    this.requestId = details.requestId ?? null;
  }
}

function numericHeader(headers, name) {
  const value = headers?.get?.(name);
  if (value == null || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

export function toGitHubApiError(response) {
  const status = Number(response?.status ?? 0);
  const retryAfterHeader = response?.headers?.get?.("retry-after");
  const retryAfterSeconds = retryAfterHeader && Number.isFinite(Number(retryAfterHeader))
    ? Math.max(0, Number(retryAfterHeader))
    : null;

  return new GitHubApiError(`GitHub API request failed (${status})`, {
    status,
    code: status === 401 ? "GITHUB_UNAUTHORIZED"
      : status === 403 ? "GITHUB_FORBIDDEN_OR_RATE_LIMITED"
      : status === 404 ? "GITHUB_NOT_FOUND"
      : status === 429 ? "GITHUB_RATE_LIMITED"
      : "GITHUB_API_ERROR",
    retryAfterSeconds,
    rateLimitRemaining: numericHeader(response?.headers, "x-ratelimit-remaining"),
    rateLimitReset: numericHeader(response?.headers, "x-ratelimit-reset"),
    requestId: response?.headers?.get?.("x-github-request-id") ?? null,
  });
}

export function normalizeGraphQLErrors(errors = []) {
  return errors.slice(0, 10).map((error) => ({
    message: String(error?.message ?? "GraphQL request failed").slice(0, 300),
    type: String(error?.type ?? error?.extensions?.type ?? "GRAPHQL_ERROR").slice(0, 80),
  }));
}