# Rules for AI coding assistants working on FoodRush

You are helping a student on a university team build FoodRush, a food-delivery platform
made of microservices (project 1 of the course brief). Eight students build it over five
assignments; only assignment 1 is in progress. Follow these rules in every task. If a
request conflicts with them, say so and stop instead of working around them.

## Where the decisions live

The Project Manager has decided the architecture. Read the relevant document before you
write code, and do not contradict it.

- [Design document](docs/design/design-document.md): services, boundaries, main flow.
- [Failure analysis](docs/design/failure-analysis.md): timeout values, HTTP error codes,
  the consumer rule, known gaps. It is the single source for these values.
- [Appendix](docs/design/appendix.md): contract tests, open points.
- [ADRs](docs/adr/README.md): stack, boundaries, communication, repository, Kafka client.
- [Stack notes](docs/design/stack-notes.md): pinned versions, TypeScript and dependency
  rules, traps with their exact error text, free-tier limits.
- [Backlog for assignment 1](docs/backlog/assignment-1.md) and
  [definition of done](docs/process/definition-of-done.md).

## Stack and layout

TypeScript on Node.js 24.18.0 everywhere. Services: Fastify with Zod schemas, PostgreSQL
with Drizzle, Kafka protocol (Redpanda locally, client `@platformatic/kafka`). Web: React
with Vite, TanStack Query, React Router, API client generated from the OpenAPI files.
Tests: Vitest. Lint and format: Biome. pnpm 11 workspaces, Docker Compose, `make up` and
`make test`.

```
services/catalog  services/orders  services/payments  services/gateway
web/                       React application
packages/service-kit/      logging, correlation id, HTTP client with timeout, Kafka adapter
                           (no domain code)
packages/event-contracts/  event schemas (Zod) and topic names (no behaviour)
docs/                      design, ADRs, scope, backlog, process
```

## Hard rules

1. One database and one database user per service. Never read or write another service's
   tables, and never put another service's connection string in config. Reach other data
   only through that service's API or events.
2. No secrets, real personal data or real payment data anywhere: not in code, tests,
   seed data, logs or commits. Secrets come from environment variables. Checkout has no
   card fields.
3. Validate every input with Zod: HTTP bodies, params, headers, events, configuration, and
   every response from another service.
4. Database access only through Drizzle with parameterised queries. Never build SQL by
   string concatenation.
5. Every outgoing call (HTTP, broker publish, payment stub) has a timeout, with the value
   from the failure analysis. No automatic retries between services in assignment 1.
6. Pass `X-Correlation-Id` on every HTTP call and in every event's headers, and write it in
   every log line.
7. Logs are structured JSON to standard output. Never log secrets or full request bodies.
8. Every service exposes `GET /health`.
9. Each service's OpenAPI file is generated from its Zod schemas and committed. Change the
   schema, regenerate, commit both; never edit the file by hand.
10. Order ids are UUIDs, never sequential numbers.
11. Every error response is JSON with `code`, `message` and `correlationId`, using the
    status codes in the failure analysis.
12. Event schemas and topic names come only from `packages/event-contracts`; validate on
    publish and on consume. Follow the consumer rule in the failure analysis: never commit
    an offset past a message that failed. The one exception is a record that breaks the
    contract: log it at error level without its payload, commit past it and continue.
13. `POST /api/orders` is idempotent by `Idempotency-Key`; never weaken that.
14. Every new behaviour gets a Vitest test, including its unhappy path.
15. Do not depart from an ADR or make a breaking contract change without a new ADR
    approved by the Project Manager. Add a runtime dependency only if an ADR or the
    backlog item names it; otherwise propose it in the pull request and let the role owner
    decide whether it is needed. The DevOps lead then reviews the pull request that adds it
    to the catalog (see below).

## Toolchain and platform rules

Details, versions and the exact error texts are in the
[stack notes](docs/design/stack-notes.md).

- Use Node.js 24.18.0 (`.node-version`) and pnpm 11.8.0 through `corepack enable`. On
  Windows, work inside WSL2.
- Ignore pnpm's update notice; never run `corepack use` or change `packageManager`.
- Write every dependency version once, as an exact version, in the `catalog:` block of
  `pnpm-workspace.yaml`; packages write `"catalog:"`. Adding or raising one is a pull
  request that changes that file, reviewed by the DevOps lead.
- Keep TypeScript on 5.9.3. Do not "upgrade to latest".
- Never bypass pnpm's 1-day release-age gate or its block on install scripts: no
  `minimumReleaseAgeExclude`, no `pnpm approve-builds`. Only `esbuild` may run one.
- Write TypeScript that Node can strip: no `enum`, `namespace` or constructor parameter
  properties; relative imports end in `.ts`; import types with `import type`; no `paths`
  in `tsconfig`; workspace packages export `src/*.ts`.
- In Dockerfiles, copy the workspace; never use `pnpm deploy`.
- Never import the Kafka client in a service; use the adapter in `packages/service-kit`
  and never change its settings ([ADR-0005](docs/adr/0005-kafka-client-library.md)).
- Never rely on broker retention: the database is the source of truth, and the online
  broker loses its topic data when it powers off.
- Never add a keep-alive pinger. A scheduled health check of the online environment runs
  at most twice a day.

## How to work

- Small pull requests, one backlog item each. Never push to `main`; open a pull request.
- Run `make test` and `pnpm lint` before saying a task is done, and report what you ran.
- Match the style of the surrounding code. Keep functions small and names clear.
- The student who opens the pull request must understand and be able to explain every
  line you wrote. Explain non-obvious code when asked, and keep it simple enough to explain.

## Never

- Invent requirements, endpoints, fields or values that are not in the documents. Ask.
- Weaken, skip or delete a test, a check or a validation to make something pass.
- Commit `.env` files or any credentials; never loosen `.gitignore`.
- Claim something works, is tested or is deployed without having run it.
- Run load or chaos tests against online or free hosted services, sign up for a platform,
  or add a payment method to one.
- Approve or merge a pull request, or bypass branch protection.
- Add an internal endpoint (such as `POST /quotes`) to the gateway allow list.
