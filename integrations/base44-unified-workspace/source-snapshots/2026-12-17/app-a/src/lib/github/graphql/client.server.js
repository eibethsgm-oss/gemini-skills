import { normalizeGraphQLErrors } from "../rest/error-handler.js";
import { validateGraphQLRequest } from "./query-policy.js";

const GRAPHQL_ENDPOINT = "https://api.github.com/graphql";

export function createGitHubGraphQLClient({ token, fetchImpl = fetch, timeoutMs = 10_000 } = {}) {
  if (typeof token !== "string" || !token.trim()) throw new Error("GitHub token is required");
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 60_000) throw new Error("Invalid timeoutMs");

  return Object.freeze({
    async request({ operationName, query, variables }, { signal } = {}) {
      validateGraphQLRequest({ operationName, query, variables });
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), timeoutMs);
      const abortFromCaller = () => controller.abort(signal.reason);
      if (signal?.aborted) controller.abort(signal.reason);
      else signal?.addEventListener?.("abort", abortFromCaller, { once: true });

      try {
        const response = await fetchImpl(GRAPHQL_ENDPOINT, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/vnd.github+json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ operationName, query, variables }),
          signal: controller.signal,
        });
        if (!response.ok) {
          const error = new Error(`GitHub GraphQL request failed (${response.status})`);
          error.status = response.status;
          error.code = response.status === 403 || response.status === 429
            ? "GITHUB_RATE_LIMITED_OR_FORBIDDEN" : "GITHUB_GRAPHQL_ERROR";
          error.retryAfterSeconds = Number(response.headers.get("retry-after")) || null;
          throw error;
        }
        const payload = await response.json();
        if (Array.isArray(payload.errors) && payload.errors.length) {
          const error = new Error("GitHub GraphQL returned one or more errors");
          error.code = "GITHUB_GRAPHQL_PARTIAL_OR_FAILED";
          error.graphQLErrors = normalizeGraphQLErrors(payload.errors);
          throw error;
        }
        if (!payload.data) throw new Error("GitHub GraphQL response did not contain data");
        return payload.data;
      } catch (error) {
        if (error?.name === "AbortError" || controller.signal.aborted) throw new Error("GitHub GraphQL request timed out or was aborted");
        throw error;
      } finally {
        clearTimeout(timeout);
        signal?.removeEventListener?.("abort", abortFromCaller);
      }
    },
  });
}