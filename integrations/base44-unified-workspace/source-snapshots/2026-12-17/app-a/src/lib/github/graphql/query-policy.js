import { REPOSITORY_SECURITY_QUERY } from "./queries.js";

export const GRAPHQL_OPERATIONS = Object.freeze({
  RepositorySecurity: REPOSITORY_SECURITY_QUERY,
});
export const GRAPHQL_LIMITS = Object.freeze({
  maxQueryCharacters: 8_000,
  maxDepth: 10,
  maxPageSize: 100,
  maxPages: 5,
  maxNodes: 500,
});

const normalize = (query) => String(query).replace(/\s+/g, " ").trim();

export function validateGraphQLRequest({ operationName, query, variables = {} }) {
  const approved = GRAPHQL_OPERATIONS[operationName];
  if (!approved) throw new Error("GraphQL operation is not allowlisted");
  if (typeof query !== "string" || query.length > GRAPHQL_LIMITS.maxQueryCharacters) {
    throw new Error("GraphQL query is invalid or too large");
  }
  if (normalize(query) !== normalize(approved)) throw new Error("GraphQL query does not match the approved operation");
  if (/\bmutation\b|\bsubscription\b|__schema|__type/i.test(query)) {
    throw new Error("Only approved read-only GraphQL queries are permitted");
  }
  if ((query.match(/{/g) ?? []).length > GRAPHQL_LIMITS.maxDepth) throw new Error("GraphQL query depth exceeds policy");
  if (!variables || typeof variables !== "object" || Array.isArray(variables)) throw new Error("GraphQL variables must be an object");
  const { owner, name, first, after } = variables;
  if (typeof owner !== "string" || !/^[A-Za-z0-9-]{1,39}$/.test(owner)) throw new Error("Invalid repository owner");
  if (typeof name !== "string" || !/^[A-Za-z0-9_.-]{1,100}$/.test(name)) throw new Error("Invalid repository name");
  if (!Number.isInteger(first) || first < 1 || first > GRAPHQL_LIMITS.maxPageSize) throw new Error("GraphQL page size must be between 1 and 100");
  if (after != null && (typeof after !== "string" || after.length > 500)) throw new Error("Invalid GraphQL pagination cursor");
  return true;
}