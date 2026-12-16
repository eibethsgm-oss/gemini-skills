export const GITHUB_REST_API_VERSION = "2026-03-10";
export const SUPPORTED_REST_API_VERSIONS = Object.freeze([
  "2026-03-10",
  "2022-11-28",
]);

export function assertRestApiVersion(version) {
  if (!SUPPORTED_REST_API_VERSIONS.includes(version)) {
    throw new Error("Unsupported GitHub REST API version");
  }
  return version;
}

export function buildRestHeaders(token, version = GITHUB_REST_API_VERSION) {
  if (typeof token !== "string" || token.trim().length < 1) {
    throw new Error("GitHub access token is required");
  }
  assertRestApiVersion(version);
  return {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": version,
  };
}