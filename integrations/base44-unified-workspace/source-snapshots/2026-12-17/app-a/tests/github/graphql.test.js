import test from "node:test";
import assert from "node:assert/strict";
import { REPOSITORY_SECURITY_QUERY } from "../../src/lib/github/graphql/queries.js";
import { validateGraphQLRequest } from "../../src/lib/github/graphql/query-policy.js";
import { collectGraphQLConnection } from "../../src/lib/github/graphql/pagination.js";
import { createGitHubGraphQLClient } from "../../src/lib/github/graphql/client.server.js";

const variables = { owner: "eibethsgm-oss", name: "gemini-skills", first: 20, after: null };

test("GraphQL allows only the checked-in read-only query", () => {
  assert.equal(validateGraphQLRequest({ operationName: "RepositorySecurity", query: REPOSITORY_SECURITY_QUERY, variables }), true);
  assert.throws(() => validateGraphQLRequest({ operationName: "Unknown", query: REPOSITORY_SECURITY_QUERY, variables }), /not allowlisted/);
  assert.throws(() => validateGraphQLRequest({ operationName: "RepositorySecurity", query: "mutation { deleteRepository }", variables }), /does not match/);
  assert.throws(() => validateGraphQLRequest({ operationName: "RepositorySecurity", query: REPOSITORY_SECURITY_QUERY, variables: { ...variables, first: 101 } }), /between 1 and 100/);
});

test("GraphQL pagination is bounded and advances cursor", async () => {
  const cursors = [];
  const result = await collectGraphQLConnection(async ({ after }) => {
    cursors.push(after);
    return after == null
      ? { nodes: [1, 2], pageInfo: { hasNextPage: true, endCursor: "cursor-1" } }
      : { nodes: [3, 4], pageInfo: { hasNextPage: true, endCursor: "cursor-2" } };
  }, { pageSize: 2, maxPages: 2, maxNodes: 3 });
  assert.deepEqual(result.nodes, [1, 2, 3]);
  assert.equal(result.pages, 2);
  assert.equal(result.truncated, true);
  assert.deepEqual(cursors, [null, "cursor-1"]);
});

test("GraphQL pagination fails on non-advancing cursor", async () => {
  await assert.rejects(collectGraphQLConnection(async () => ({ nodes: [], pageInfo: { hasNextPage: true, endCursor: null } })), /cursor did not advance/);
});

test("GraphQL client rejects errors returned with HTTP 200", async () => {
  const client = createGitHubGraphQLClient({
    token: "test",
    fetchImpl: async () => new Response(JSON.stringify({ data: { repository: null }, errors: [{ message: "denied" }] }), { status: 200, headers: { "content-type": "application/json" } }),
  });
  await assert.rejects(client.request({ operationName: "RepositorySecurity", query: REPOSITORY_SECURITY_QUERY, variables }), /one or more errors/);
});