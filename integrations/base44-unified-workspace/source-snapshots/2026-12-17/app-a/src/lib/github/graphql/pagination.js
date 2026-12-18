import { GRAPHQL_LIMITS } from "./query-policy.js";

export async function collectGraphQLConnection(fetchPage, {
  pageSize = 50,
  maxPages = GRAPHQL_LIMITS.maxPages,
  maxNodes = GRAPHQL_LIMITS.maxNodes,
  signal,
} = {}) {
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > GRAPHQL_LIMITS.maxPageSize) throw new Error("pageSize must be between 1 and 100");
  if (!Number.isInteger(maxPages) || maxPages < 1 || maxPages > GRAPHQL_LIMITS.maxPages) throw new Error("maxPages exceeds the configured safety limit");
  if (!Number.isInteger(maxNodes) || maxNodes < 1 || maxNodes > GRAPHQL_LIMITS.maxNodes) throw new Error("maxNodes exceeds the configured safety limit");

  const nodes = [];
  let cursor = null;
  let pages = 0;
  let hasNextPage = true;
  while (hasNextPage && pages < maxPages && nodes.length < maxNodes) {
    if (signal?.aborted) throw new Error("GraphQL pagination aborted");
    const connection = await fetchPage({ first: pageSize, after: cursor, signal });
    if (!connection || !Array.isArray(connection.nodes) || !connection.pageInfo) throw new Error("Invalid GraphQL connection response");
    nodes.push(...connection.nodes.slice(0, maxNodes - nodes.length));
    pages += 1;
    hasNextPage = Boolean(connection.pageInfo.hasNextPage);
    const nextCursor = connection.pageInfo.endCursor;
    if (hasNextPage && (!nextCursor || nextCursor === cursor)) throw new Error("GraphQL pagination cursor did not advance");
    cursor = nextCursor ?? null;
  }
  return { nodes, pages, truncated: hasNextPage };
}