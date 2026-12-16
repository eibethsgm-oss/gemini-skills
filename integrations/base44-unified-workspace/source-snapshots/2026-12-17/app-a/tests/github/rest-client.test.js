import test from "node:test";
import assert from "node:assert/strict";
import { githubRequest, createGitHubRestClient, isAllowedRestPath } from "../../src/lib/github/rest/client.server.js";
import { assertRestApiVersion, buildRestHeaders } from "../../src/lib/github/rest/version-policy.js";

test("REST API version is explicit and rejects unsupported values", () => {
  assert.equal(assertRestApiVersion("2026-03-10"), "2026-03-10");
  assert.throws(() => assertRestApiVersion("2099-01-01"), /Unsupported/);
  assert.equal(buildRestHeaders("token")["X-GitHub-Api-Version"], "2026-03-10");
});

test("REST path policy allows only selected repository endpoints", () => {
  assert.equal(isAllowedRestPath("/repos/eibethsgm-oss/gemini-skills"), true);
  assert.equal(isAllowedRestPath("/repos/a/b/pulls?state=open&per_page=20"), true);
  for (const path of ["//evil.example/repos/a/b", "https://evil.example/", "/users/octocat", "/repos/a/b/../../secrets", "/repos/a/b%2fpulls", "/repos/a/b/pulls?token=secret", "/repos/a/b/pulls?per_page=101"]) {
    assert.equal(isAllowedRestPath(path), false, path);
  }
});

test("githubRequest sends GET, bearer auth and REST version header", async () => {
  let captured;
  const result = await githubRequest("/repos/eibethsgm-oss/gemini-skills", "secret-test-token", {
    fetchImpl: async (url, options) => {
      captured = { url, options };
      return new Response(JSON.stringify({ full_name: "eibethsgm-oss/gemini-skills" }), { status: 200, headers: { "content-type": "application/json" } });
    },
  });
  assert.equal(result.full_name, "eibethsgm-oss/gemini-skills");
  assert.equal(captured.options.method, "GET");
  assert.equal(captured.options.headers.Authorization, "Bearer secret-test-token");
  assert.equal(captured.options.headers["X-GitHub-Api-Version"], "2026-03-10");
});

test("REST client bounds pagination and validates repository segments", async () => {
  let calls = 0;
  const client = createGitHubRestClient({ token: "test", fetchImpl: async () => { calls += 1; return new Response("[]", { headers: { "content-type": "application/json" } }); } });
  assert.throws(() => client.listPullRequests("a", "b", { perPage: 101 }), /between 1 and 100/);
  assert.throws(() => client.getRepository("../evil", "repo"), /Invalid GitHub owner/);
  assert.equal(calls, 0);
});

test("REST errors expose rate-limit metadata without provider response body", async () => {
  await assert.rejects(
    githubRequest("/repos/a/b", "token", { fetchImpl: async () => new Response("private provider detail", { status: 403, headers: { "x-ratelimit-remaining": "0", "x-ratelimit-reset": "1234", "retry-after": "30" } }) }),
    (error) => error.status === 403 && error.rateLimitRemaining === 0 && error.retryAfterSeconds === 30 && !error.message.includes("private provider detail"),
  );
});