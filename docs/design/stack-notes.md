# Stack notes: pinned versions, rules and traps

Status: decided by the Project Manager on 16 December 2026. The versions and rules below were
measured in a spike on 16 December 2026 on macOS arm64, and in `node:24.18.0-bookworm-slim`
containers on arm64 and on linux/amd64 (under emulation). Section 6 lists what was not
measured. The Kafka client is chosen in [ADR-0005](../adr/0005-kafka-client-library.md).

The pinned files are in the repository root: [package.json](../../package.json),
[pnpm-workspace.yaml](../../pnpm-workspace.yaml), [tsconfig.base.json](../../tsconfig.base.json),
[biome.json](../../biome.json), [.node-version](../../.node-version),
[.nvmrc](../../.nvmrc) and [pnpm-lock.yaml](../../pnpm-lock.yaml). The rules for AI assistants are summarised in
[AGENTS.md](../../AGENTS.md).

## 1. Version table

Every version is exact and lives once, in the `catalog:` block of `pnpm-workspace.yaml`.
"Held back" means a newer version exists and was deliberately not taken.

| Package | Version | Status on 16 December 2026 | Note |
|---|---|---|---|
| Node.js (`.node-version`, `.nvmrc`, image tags) | 24.18.0 | one patch behind | Image `node:24.18.0-bookworm-slim` for build and runtime. 24.18.1 not tested |
| pnpm (`packageManager`) | 11.8.0 | held back | pnpm 12 exists, not tested |
| typescript | 5.9.3 | held back (7.0.2 exists) | `openapi-typescript` 7.13.0 crashes on TypeScript 7 (trap T2). Raise only when that tool supports 7 |
| fastify | 5.12.9 | held back | 5.12.10 was inside pnpm's 1-day release-age gate on the day (trap T3); raise by a catalog pull request |
| @types/node | 24.19.5 | held back | Follows the Node major in use |
| @platformatic/kafka | 2.22.0 | latest | The Kafka client ([ADR-0005](../adr/0005-kafka-client-library.md)) |
| openapi-typescript | 7.13.0 | latest | |
| zod | 4.6.7 | latest | |
| fastify-type-provider-zod | 7.0.0 | latest | Its peers are all met |
| @fastify/swagger | 9.10.0 | latest | |
| @fastify/cors | 11.4.3 | latest | The web app calls the API from another origin |
| openapi-types | 12.1.3 | latest | Peer of fastify-type-provider-zod; must be listed explicitly |
| pino | 10.4.0 | latest | |
| drizzle-orm | 0.45.4 | latest | |
| drizzle-kit | 0.31.11 | latest | Its deprecated `@esbuild-kit/*` dependencies give the only install warning |
| pg / @types/pg | 8.23.1 / 8.23.1 | latest | |
| vitest | 5.1.2 | latest | |
| vite | 8.4.4 | latest | |
| @vitejs/plugin-react | 6.3.1 | latest | |
| react / react-dom | 19.3.1 / 19.3.1 | latest | |
| @types/react / @types/react-dom | 19.3.4 / 19.3.0 | latest | |
| react-router | 8.5.4 | latest | |
| @tanstack/react-query | 5.108.7 | latest | |
| openapi-fetch | 0.17.0 | latest | |
| @biomejs/biome | 2.6.11 | latest | Lint and format; replaces ESLint |
| postgres image | 18.7 | previous major | 19.0 not tested |
| redpandadata/redpanda image | v26.3.2 | latest | |
| @confluentinc/kafka-javascript | 1.11.1 | not in the catalog | Documented fallback client only |
| kafkajs | 2.2.4 | not in the catalog | Rejected (section 5) |

## 2. Runtime and package manager

- Node.js 24.18.0 exactly. `.node-version` and `.nvmrc` both hold it and change together.
  Install it with `nvm install 24.18.0 && nvm use 24.18.0`, or with fnm, mise or asdf, which
  read `.node-version`. The `engines` field refuses anything outside `>=24.18.0 <25`, and
  `engineStrict` is on. Node 25 is refused by `engines` and ships no corepack.
- pnpm 11.8.0 through `corepack enable`. pnpm 11 crashes on Node 20 (trap T1).
- Windows: use WSL2, which `make` also needs. Nothing was tested natively on Windows.
- Getting started is in the [README](../../README.md#getting-started).

## 3. Dependencies

- Every dependency version lives once, in the `catalog:` block of `pnpm-workspace.yaml`, as
  an exact version. A package's `package.json` writes `"catalog:"` instead of a version.
  `catalogMode: strict` makes pnpm refuse anything else.
- Adding or raising a dependency is a pull request that changes `pnpm-workspace.yaml`,
  reviewed by the DevOps lead.
- pnpm 11 refuses packages published less than a day ago (trap T3) and blocks install
  scripts (trap T4). Only `esbuild` is allowed to run one, under `allowBuilds`. Nobody
  bypasses either: no `minimumReleaseAgeExclude`, no `pnpm approve-builds`.
- The optional native CRC32C addon of the Kafka client is excluded under
  `ignoredOptionalDependencies`, so the client stays pure JavaScript and WebAssembly.
- Commit `pnpm-lock.yaml`. Images install with `--frozen-lockfile`.

### Lint and format

- `pnpm lint` runs Biome. It does not check Markdown.
- Biome skips generated files by name: `openapi.json`, `web/src/api/schema.d.ts` and
  `drizzle/meta`. Generated files must keep those names, or Biome will check them.
- Change `biome.json` only by a pull request reviewed by the DevOps lead. Never add a second
  `biome.json` (trap T14).

## 4. How services run TypeScript

Services run TypeScript with Node's built-in type stripping (`node src/server.ts`). There is
no build step and no `dist/` folder: `tsc` only checks types (`noEmit: true`). This works
locally and in a Linux image, provided the rules below hold. `tsconfig.base.json` and
`biome.json` enforce rules 1 to 3; rules 4 to 6 are kept by review.

1. No `enum`, `namespace` or constructor parameter properties. Use `as const` objects or
   string unions (trap T5).
2. Relative imports end in `.ts`, never `.js` and never without an extension (trap T6).
3. Types are imported with `import type` or `type` specifiers (trap T7).
4. No `paths` aliases in `tsconfig`. Share code through workspace packages whose `exports`
   point at `src/*.ts`.
5. Container images copy the workspace with its symlinks. Never use `pnpm deploy` and never
   copy workspace packages into `node_modules` (traps T8 and T9).
6. Each package's `tsconfig.json` extends `../../tsconfig.base.json`. The web app overrides
   the module settings for Vite (`module: esnext`, `moduleResolution: bundler`, JSX, DOM).

## 5. Traps

Each trap was hit in the spike. The exact error text is quoted so that a search for it finds
this page.

### Toolchain traps (T1 to T18)

| Id | What happens (exact text) | Rule that avoids it |
|---|---|---|
| T1 | The shell's default Node is 20 and pnpm 11 crashes: `TypeError [ERR_VM_DYNAMIC_IMPORT_CALLBACK_MISSING]: A dynamic import callback was not specified.` | Switch to Node 24.18.0 before anything else: `nvm install 24.18.0 && nvm use 24.18.0`, or fnm, mise or asdf, which read `.node-version` |
| T2 | TypeScript 7 with `openapi-typescript`: `TypeError: Cannot read properties of undefined (reading 'createKeywordTypeNode')`, after the install warned `✕ unmet peer typescript ... Installed: 7.0.2 Wanted: ^5.x` | Stay on the catalog's TypeScript 5.9.3. An assistant that "upgrades to latest" breaks client generation |
| T3 | pnpm silently added `minimumReleaseAgeExclude: - fastify@5.12.10` to `pnpm-workspace.yaml`; later `[ERR_PNPM_MINIMUM_RELEASE_AGE_VIOLATION] 1 lockfile entries failed verification: fastify@5.12.10 was published at 2026-12-15T17:45:09.906Z, within the minimumReleaseAge cutoff` | Only catalog versions at least 1 day old. Revert any `minimumReleaseAgeExclude` pnpm adds |
| T4 | `[ERR_PNPM_IGNORED_BUILDS] Ignored build scripts: ...`, with placeholders such as `set this to true or false` written under `allowBuilds`. A package left unbuilt fails at run time with `Error: Could not locate the bindings file.` | `allowBuilds` is part of the pinned foundation (only `esbuild`). Do not run `pnpm approve-builds` |
| T5 | `SyntaxError [ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX]: TypeScript enum is not supported in strip-only mode` (also `... parameter property is not supported ...`) | Section 4, rule 1 |
| T6 | An import without an extension: `Error [ERR_MODULE_NOT_FOUND]: Cannot find module '.../types'`. `tsc` then suggests the wrong fix, `TS2835: ... Did you mean './types.js'?`; a `.js` import passes `tsc` but fails in Node with `ERR_MODULE_NOT_FOUND ... types.js` | Section 4, rule 2. Biome's `useImportExtensions` catches both |
| T7 | A type imported as a value: `SyntaxError: The requested module './types.ts' does not provide an export named 'Order'` | Section 4, rule 3 (`tsc` TS1484, Biome `useImportType`) |
| T8 | TypeScript under `node_modules`: `Error [ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING]: Stripping types is currently unsupported for files under node_modules` | Section 4, rule 5 |
| T9 | `pnpm deploy` fails with `[ERR_PNPM_DEPLOY_NONINJECTED_WORKSPACE] By default, starting from pnpm v10, we only deploy from workspaces that have "inject-workspace-packages=true" set`; with `--legacy` it copies packages into `node_modules` and the server dies with T8; a failed deploy leaves files behind: `[ERR_PNPM_DEPLOY_DIR_NOT_EMPTY]` | Section 4, rule 5: the Dockerfile copies the workspace |
| T10 | A pino logger passed as Fastify `loggerInstance` changes the instance type: `TS2345 ... Type 'FastifyBaseLogger' is not assignable to type 'Logger'. Property 'msgPrefix' is missing` | Type injected loggers as `FastifyBaseLogger` |
| T11 | `[FSTDEP024] FastifyDeprecation: requestIdLogLabel option is deprecated. Use the logController option ...` | Use `logController: new LogController({ requestIdLogLabel: "correlationId" })` (in `packages/service-kit`) |
| T12 | Fallback client only. The Confluent source build on Linux under pnpm: `ar: /repo/node_modules/.pnpm/: file format not recognized`, then `make: *** ... Error 2` and `gyp ERR! not ok`. The same build downloads third-party sources from outside npm | Never set `npm_config_build_from_source` |
| T13 | Drizzle wraps driver errors: `error.code` is undefined on a unique violation; the `pg` `DatabaseError` (`code 23505`) is in `error.cause` | Prefer `onConflictDoNothing` plus a re-read; when catching, check `error.cause instanceof DatabaseError` |
| T14 | Biome: `× Biome couldn't find an ignore file in the following folder` (with `vcs.useIgnoreFile` and no `.gitignore`); `× Found a nested root configuration, but there's already a root configuration.` (a second `biome.json`); Biome 2.6 also reformats `pnpm-workspace.yaml`, including pnpm's own edits | Change the root `biome.json` only by a pull request reviewed by the DevOps lead; never add a second `biome.json`; run `pnpm format` after pnpm edits the workspace file |
| T15 | After a consumer crash, the restarted consumer seems to hang until the broker drops the dead member (its session timeout). Not a bug | Process idempotently by message id: redelivery is real. The adapter sets a 10 s session timeout (K3) |
| T16 | Fallback client only. The Confluent client is CommonJS; named ESM imports of `KafkaJS` were not tested | `import confluentKafka from "@confluentinc/kafka-javascript"; const { Kafka } = confluentKafka.KafkaJS;` |
| T17 | In `zsh`, `$?` after a pipe reports the last command, which hides a failure earlier in the pipe | Use `set -o pipefail` (or `pipestatus`) in scripts |
| T18 | The last log line written just before a `SIGKILL` did not reach standard output | Do not rely on the last log line of a crashed process |

### Kafka client traps (K1 to K5)

K1 to K4 are defaults that break our rules; the adapter in `packages/service-kit` fixes
them ([ADR-0005](../adr/0005-kafka-client-library.md)). K5 is a misleading error message.
Never call the client outside the adapter.

| Id | What happens (exact text) | Rule that avoids it |
|---|---|---|
| K1 | `mode` and `fallbackMode` default to `latest`: a new group with defaults got `records received by a new group in 6 s = 0` | Always `mode: "committed", fallbackMode: "earliest"` |
| K2 | `autocommit` defaults to `true` and commits by fetch progress, so it would commit records still being processed. `process()` refuses it: `Error PLT_KFK_USER: process() requires autocommit to be disabled, as it would commit messages still running.` | `autocommit: false` and `stream.process(handler, { concurrency: 1 })`; never iterate the stream and commit by hand |
| K3 | `sessionTimeout` defaults to 60 000 ms, so a restarted consumer waits that long for its first record after a crash | `sessionTimeout: 10000` (Redpanda's minimum is 6 000 ms), `heartbeatInterval: 3000` |
| K4 | An idempotent producer without `sendTimeout` never settles while the broker is down: `send() still pending after 15000 ms` | `sendTimeout: 2000` (the 2 s publish limit) and `connectTimeout: 2000`. With it the error is `TimeoutError: Producing messages timed out after 2000 ms.` |
| K5 | A missing client certificate on a broker that requires one reports only `Error PLT_KFK_NETWORK: Connection closed` (inside `PLT_KFK_MULTIPLE: Listing topics failed`), not a TLS error | When Aiven connections close at once, check `ca`, `cert` and `key` first |

### Why `kafkajs` was rejected (J1 to J4)

`kafkajs` 2.2.4 is unmaintained since February 2023. On Node 24 it prints
`TimeoutNegativeWarning: ... is a negative number. Timeout duration was set to 1.` on every
start (J1). Named imports of its error classes pass `tsc` but fail in Node with
`SyntaxError: The requested module 'kafkajs' does not provide an export named 'KafkaJSNonRetriableError'`
(J2). On a crash it emits its stop event before its crash event, so a naive adapter reports a
failed consumer as running (J3). It has no per-send deadline: a publish to a closed port
failed after 8 156 ms, and `disconnect()` hung 169 s on a frozen broker (J4).

## 6. Not measured

- Windows, Intel Macs and Linux student machines. The amd64 run was Linux under emulation.
- The real Aiven broker: its CA, server name and quotas; SASL; the client's admin API for
  creating topics. The Backend lead confirms these in A1-DO-08.
- Rebalances with several consumers and partitions (every test used one partition and one
  consumer).
- pnpm 12, TypeScript 7 for client generation, Node 24.18.1 and PostgreSQL 19.
- The web page clicked in a browser against the running API: it was type-checked and built
  only.
- The fallback client's Linux binary inside the image.

## 7. Free-tier limits that shape the rules

Read on the providers' own public pages on 16 December 2026, without signing up. No provider
asks for a card; for Render this is implied by its free-plan page, not stated.

| Provider | Limit | Rule it causes | Source |
|---|---|---|---|
| Render | A free (Hobby) workspace has one member and at most 25 services. Its 750 instance hours a month are shared by all its free services; a sleeping service uses none. When they run out, Render suspends all free services until the next month | The DevOps lead owns the one workspace holding `gateway`, `catalog`, `orders`, `payments`. Four services awake together burn 4 hours per hour, so 750 h is about 187 hours of "everything awake" a month. No keep-alive pinger; a scheduled health check of the online environment runs at most twice a day (each run keeps four services awake at least 15 minutes: about 1 h per run, about 60 h a month) | [render.com/docs/free](https://render.com/docs/free), [platform features by plan](https://render.com/docs/platform-features-by-plan) |
| Render | A free service sleeps after 15 minutes without inbound traffic and takes about a minute to wake. Free services cannot receive private-network traffic | Service-to-service calls use public URLs, so `POST /quotes` is publicly reachable until service authentication (assignment 5) | [render.com/docs/free](https://render.com/docs/free), [private network](https://render.com/docs/private-network) |
| Render | Free PostgreSQL is deleted 30 days after creation (plus a grace period) | Not used | [render.com/docs/free](https://render.com/docs/free) |
| Aiven Kafka | One free Kafka per organization; at most 5 topics with 2 partitions each; about 250 KiB/s in and out. It powers off when there is no Kafka activity (a new unused service can power off within hours; the exact idle threshold is not published); power-on is manual in the Aiven Console; topic data is lost on power-off, the configuration is kept. Client certificates are the default authentication | Assignment 1 uses 2 topics (`orders.events`, `payments.events`); the budget for assignment 2 is 5 in total, dead letter topics included. The database is the source of truth: nothing relies on broker retention for replay. A deploy step checks that the topics exist and creates them if not. Before every demo the SRE powers the broker on, checks the topics and places a test order | [free tier](https://aiven.io/docs/products/kafka/free-tier/kafka-free-tier), [create a free Kafka](https://aiven.io/docs/products/kafka/free-tier/create-free-tier-kafka-service), [free Kafka](https://aiven.io/free-kafka) |
| Neon | Free: 1 GB per project (20 GB account total); compute suspends after 5 idle minutes and wakes in a few hundred milliseconds | One Neon project with three databases and three roles | [plans](https://neon.com/docs/introduction/plans), [scale to zero](https://neon.com/docs/introduction/scale-to-zero) |
| Cloudflare Pages | 500 builds a month, one at a time; pull-request previews only for branches of the repository itself, not forks | No forks: every teammate pushes branches to the one repository | [limits](https://developers.cloudflare.com/pages/platform/limits/), [preview deployments](https://developers.cloudflare.com/pages/configuration/preview-deployments/) |
| Grafana Cloud Free (assignment 4) | 3 active users a month; 10k active series, 50 GB logs, 50 GB traces, 14 days retention | The SRE, the DevOps lead and the PM hold the logins; dashboards and alerts live as code in the repository | [grafana.com/pricing](https://grafana.com/pricing/) |

Still unverified (need an account or the pages are silent): Render Blueprints and Docker
deploys on the free plan; whether Aiven free Kafka accepts log compaction and SASL; the exact
Aiven idle threshold; whether the free Aiven Kafka is a single node without replicas;
whether one free Neon project accepts three databases with three roles (fallback: three
projects; the free plan allows 100).
