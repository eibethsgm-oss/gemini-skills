import { createFileRoute } from "@tanstack/react-router";
import { requireUserRoute } from "@/lib/auth-middleware";
import { assertAdmin, assertAllowedRepository } from "@/lib/github/security/authorization";
import { createGitHubRestClient } from "@/lib/github/rest/client.server";
import { createGitHubGraphQLClient } from "@/lib/github/graphql/client.server";
import { REPOSITORY_SECURITY_QUERY } from "@/lib/github/graphql/queries";

const TARGET = Object.freeze({ owner: "eibethsgm-oss", name: "gemini-skills" });

function safeError(error) {
  return {
    status: Number.isInteger(error?.status) ? error.status : null,
    code: typeof error?.code === "string" ? error.code : "GITHUB_REQUEST_FAILED",
    message: typeof error?.message === "string" && error.message.length < 160
      ? error.message : "GitHub request failed",
    retryAfterSeconds: Number.isFinite(error?.retryAfterSeconds) ? error.retryAfterSeconds : null,
  };
}

export const Route = createFileRoute("/api/github-smoke")({
  server: {
    middleware: [requireUserRoute],
    handlers: {
      GET: async ({ context }) => {
        try {
          assertAdmin(context.user);
          const repository = assertAllowedRepository(TARGET.owner, TARGET.name);
          const { accessToken } = await context.getBase44().asServiceRole.connectors.getConnection("github");
          if (typeof accessToken !== "string" || !accessToken.trim()) {
            return Response.json({ ok: false, error: { code: "GITHUB_CONNECTION_TOKEN_MISSING" } }, { status: 503 });
          }

          const rest = createGitHubRestClient({ token: accessToken });
          const restResults = await Promise.allSettled([
            rest.getRepository(repository.owner, repository.name),
            rest.listPullRequests(repository.owner, repository.name, { state: "open", perPage: 20, page: 1 }),
          ]);
          const restReport = {
            repository: restResults[0].status === "fulfilled"
              ? {
                  ok: true,
                  fullName: restResults[0].value.full_name,
                  visibility: restResults[0].value.visibility ?? (restResults[0].value.private ? "private" : "public"),
                  defaultBranch: restResults[0].value.default_branch,
                }
              : { ok: false, error: safeError(restResults[0].reason) },
            openPullRequests: restResults[1].status === "fulfilled"
              ? { ok: true, count: restResults[1].value.length }
              : { ok: false, error: safeError(restResults[1].reason) },
          };

          const graphQL = createGitHubGraphQLClient({ token: accessToken });
          let graphQLReport;
          try {
            const data = await graphQL.request({
              operationName: "RepositorySecurity",
              query: REPOSITORY_SECURITY_QUERY,
              variables: { owner: repository.owner, name: repository.name, first: 20, after: null },
            });
            graphQLReport = {
              ok: Boolean(data.repository),
              repositoryFound: Boolean(data.repository),
              defaultBranch: data.repository?.defaultBranchRef?.name ?? null,
              openPullRequests: data.repository?.pullRequests?.nodes?.length ?? null,
              rateLimit: data.rateLimit ? {
                cost: data.rateLimit.cost,
                remaining: data.rateLimit.remaining,
                resetAt: data.rateLimit.resetAt,
              } : null,
            };
          } catch (error) {
            graphQLReport = { ok: false, error: safeError(error) };
          }

          const restOk = restReport.repository.ok && restReport.openPullRequests.ok;
          const graphQLOk = graphQLReport.ok === true;
          return Response.json({
            target: repository.fullName,
            mode: "shared",
            connector: "github",
            execution: "server-side",
            readOnly: true,
            testedAt: new Date().toISOString(),
            rest: { ok: restOk, ...restReport },
            graphQL: graphQLReport,
            overall: restOk && graphQLOk ? "PASS" : "PARTIAL_OR_BLOCKED",
          });
        } catch (error) {
          const status = Number.isInteger(error?.status) ? error.status : 500;
          return Response.json({
            ok: false,
            error: safeError(error),
          }, { status });
        }
      },
    },
  },
});