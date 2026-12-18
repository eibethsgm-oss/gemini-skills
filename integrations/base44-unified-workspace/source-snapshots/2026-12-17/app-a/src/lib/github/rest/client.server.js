import { GITHUB_REST_API_VERSION, buildRestHeaders } from "./version-policy.js";
import { toGitHubApiError } from "./error-handler.js";

const API_BASE = "https://api.github.com";
const SEGMENT = /^[A-Za-z0-9_.-]{1,100}$/;
const ALLOWED_ENDPOINTS = [
  /^\/repos\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/,
  /^\/repos\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/pulls$/,
  /^\/repos\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/branches$/,
  /^\/repos\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/actions\/runs$/,
  /^\/repos\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/dependabot\/alerts$/,
  /^\/repos\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/code-scanning\/alerts$/,
];

export function isAllowedRestPath(path) {
  if (typeof path !== "string" || !path.startsWith("/") || path.startsWith("//")) return false;
  if (/[\\\\#]/.test(path) || /%(?:2f|5c|2e)/i.test(path)) return false;
  let parsed;
  try {
    parsed = new URL(path, API_BASE);
  } catch {
    return false;
  }
  if (parsed.origin !== API_BASE || parsed.username || parsed.password) return false;
  if (!ALLOWED_ENDPOINTS.some((pattern) => pattern.test(parsed.pathname))) return false;
  if (parsed.pathname.endsWith("/pulls")) {
    for (const key of parsed.searchParams.keys()) {
      if (!["state", "per_page", "page", "sort", "direction", "base", "head"].includes(key)) return false;
    }
    if (parsed.searchParams.has("per_page")) {
      const n = Number(parsed.searchParams.get("per_page"));
      if (!Number.isInteger(n) || n < 1 || n > 100) return false;
    }
    if (parsed.searchParams.has("page")) {
      const n = Number(parsed.searchParams.get("page"));
      if (!Number.isInteger(n) || n < 1 || n > 100) return false;
    }
  } else if (parsed.search) {
    return false;
  }
  return true;
}

function validateSegment(value, label) {
  if (typeof value !== "string" || !SEGMENT.test(value) || value === "." || value === "..") {
    throw new Error(`Invalid GitHub ${label}`);
  }
  return value;
}

export async function githubRequest(path, token, {
  fetchImpl = fetch,
  signal,
  timeoutMs = 10_000,
  apiVersion = GITHUB_REST_API_VERSION,
} = {}) {
  if (!isAllowedRestPath(path)) throw new Error("GitHub API path is not allowed");
  if (typeof token !== "string" || token.trim().length === 0) {
    throw new Error("GitHub token is required");
  }
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 60_000) {
    throw new Error("timeoutMs must be between 1 and 60000");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(new Error("GitHub API timeout")), timeoutMs);
  const abortFromCaller = () => controller.abort(signal.reason);
  if (signal?.aborted) controller.abort(signal.reason);
  else signal?.addEventListener?.("abort", abortFromCaller, { once: true });

  try {
    const response = await fetchImpl(new URL(path, API_BASE).toString(), {
      method: "GET",
      headers: buildRestHeaders(token, apiVersion),
      signal: controller.signal,
    });
    if (!response.ok) throw toGitHubApiError(response);
    if (response.status === 204) return null;
    const contentType = response.headers?.get?.("content-type") ?? "";
    if (!contentType.toLowerCase().includes("json")) {
      throw new Error("GitHub API returned a non-JSON response");
    }
    return await response.json();
  } catch (error) {
    if (error?.name === "AbortError" || controller.signal.aborted && error?.code !== "GITHUB_API_ERROR") {
      throw new Error("GitHub API request timed out or was aborted");
    }
    throw error;
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener?.("abort", abortFromCaller);
  }
}

export function createGitHubRestClient({ token, fetchImpl = fetch, apiVersion = GITHUB_REST_API_VERSION, timeoutMs = 10_000 } = {}) {
  if (typeof token !== "string" || !token.trim()) throw new Error("GitHub token is required");

  const request = (path, options = {}) => githubRequest(path, token, {
    fetchImpl, apiVersion, timeoutMs, ...options,
  });

  return Object.freeze({
    getRepository(owner, repo, options) {
      const safeOwner = validateSegment(owner, "owner");
      const safeRepo = validateSegment(repo, "repository");
      return request(`/repos/${encodeURIComponent(safeOwner)}/${encodeURIComponent(safeRepo)}`, options);
    },
    listPullRequests(owner, repo, { state = "open", perPage = 20, page = 1, ...options } = {}) {
      const safeOwner = validateSegment(owner, "owner");
      const safeRepo = validateSegment(repo, "repository");
      if (!["open", "closed", "all"].includes(state)) throw new Error("Invalid pull request state");
      if (!Number.isInteger(perPage) || perPage < 1 || perPage > 100) throw new Error("perPage must be between 1 and 100");
      if (!Number.isInteger(page) || page < 1 || page > 100) throw new Error("page must be between 1 and 100");
      const query = new URLSearchParams({ state, per_page: String(perPage), page: String(page) });
      return request(`/repos/${encodeURIComponent(safeOwner)}/${encodeURIComponent(safeRepo)}/pulls?${query}`, options);
    },
    listBranches(owner, repo, { perPage = 30, page = 1, ...options } = {}) {
      const safeOwner = validateSegment(owner, "owner");
      const safeRepo = validateSegment(repo, "repository");
      if (!Number.isInteger(perPage) || perPage < 1 || perPage > 100) throw new Error("perPage must be between 1 and 100");
      if (!Number.isInteger(page) || page < 1 || page > 100) throw new Error("page must be between 1 and 100");
      const query = new URLSearchParams({ per_page: String(perPage), page: String(page) });
      return request(`/repos/${encodeURIComponent(safeOwner)}/${encodeURIComponent(safeRepo)}/branches?${query}`, options);
    },
    listWorkflowRuns(owner, repo, { perPage = 20, page = 1, ...options } = {}) {
      const safeOwner = validateSegment(owner, "owner");
      const safeRepo = validateSegment(repo, "repository");
      if (!Number.isInteger(perPage) || perPage < 1 || perPage > 100) throw new Error("perPage must be between 1 and 100");
      if (!Number.isInteger(page) || page < 1 || page > 100) throw new Error("page must be between 1 and 100");
      const query = new URLSearchParams({ per_page: String(perPage), page: String(page) });
      return request(`/repos/${encodeURIComponent(safeOwner)}/${encodeURIComponent(safeRepo)}/actions/runs?${query}`, options);
    },
  });
}