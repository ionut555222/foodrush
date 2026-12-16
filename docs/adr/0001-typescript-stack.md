# ADR-0001: TypeScript on Node.js with Fastify, PostgreSQL and React

- Status: Accepted
- Date: 16 December 2026
- Deciders: Project Manager
- Consulted: none; no seat was filled when this was decided. The Backend, Frontend and DevOps leads review it on joining and may challenge it with a new ADR.
- Assignment: 1

## Context

Eight students build FoodRush over five assignments. The course brief says roles are not
walls: everyone writes code and everyone must be able to explain the whole system in the
demo, and a student who cannot explain their own commits loses points. The stack must
therefore be readable by all eight, not only by the backend seats.

The brief also fixes constraints that weigh on the choice:

- Online hosting on Render free web services: 512 MB RAM per instance, sleep after 15 idle
  minutes, 750 instance hours a month (as of 8 December 2026, course brief). Every cold start
  is on the user's path.
- `make up` must start everything on one laptop with Docker Compose, and later a local
  Kubernetes cluster, a broker, a cache, a search engine and an observability stack.
- An OpenAPI file per service, a generated API client in the web app, and contract tests
  that fail when one field changes.
- Saga, outbox, idempotent consumers and resilience patterns must be written by the team in
  later assignments.

## Options

### Option A: TypeScript everywhere (Node.js, Fastify, Zod, PostgreSQL, React)

Services in Fastify with Zod schemas as the single definition of request and response
shapes; each service generates its OpenAPI file from them. Drizzle for migrations. Web in
React with Vite, TanStack Query and React Router, with a client generated from the OpenAPI
files (openapi-typescript and openapi-fetch). Vitest for tests, pnpm workspaces.

- Gives: one language for web and services, so every student can read every pull request.
  Types flow from the Zod schema to the OpenAPI file to the web client, so a changed field
  breaks the type check and the contract test. Small memory footprint and fast start,
  which suit 512 MB instances that sleep.
- Costs: the Node.js ecosystem has no saga or resilience framework as mature as Spring's;
  the team writes the outbox relay, retries and circuit breaker itself or picks smaller
  libraries. Runtime type safety depends on validating every input with Zod; TypeScript
  types alone vanish at run time. Many small libraries mean more dependency choices and more
  supply-chain surface to scan in assignment 5.

### Option B: Java with Spring Boot

- Gives: the richest ecosystem for this course: Spring Kafka, mature resilience libraries,
  established saga and outbox patterns, strong typing and tooling.
- Costs: each service must fit in 512 MB and wake from sleep on the user's path. In the
  Project Manager's assessment (not measured), JVM start-up time and memory make that
  harder, and five JVM services next to a broker and a search engine would weigh on a
  student laptop. A second language beside the TypeScript web app splits the code base in
  two.

### Option C: Python with FastAPI

- Gives: light services, quick to write, OpenAPI generated from Pydantic models.
- Costs: a second language beside the web app. Contract checks across services rely on
  runtime validation and optional type checking, weaker than one compiler that sees both
  the services' schemas and the web client.

### Option D: Go

- Gives: the smallest images, lowest memory and fastest start; strong for the sleep-and-wake
  pattern of free hosting.
- Costs: in the Project Manager's assessment, Go is new to most of the team, so the
  "everyone can explain everything" rule would be hard to meet. OpenAPI is usually written
  first and code generated from it, a different workflow from the web app's.

Sub-option considered inside Option A: NestJS instead of Fastify. It brings more structure
(modules, dependency injection) but more framework to learn and a larger footprint.
Fastify stays closer to plain functions.

## Decision

Option A: TypeScript on Node.js 24.18.0, pinned (updated 16 December 2026), in every service, Fastify with Zod,
PostgreSQL with Drizzle, React with Vite. One language lets all eight students review and
explain all code, and schema-first types make the brief's contract tests direct. A
teammate who sees a better option proposes a new ADR that supersedes this one.

## Consequences

- One toolchain (pnpm, Vitest, Biome; updated 16 December 2026) in CI for services and web.
- Contract tests are concrete: each committed OpenAPI file equals the one generated from
  code; the web client and `orders`' quote client type-check against the provider's file;
  events validate against `packages/event-contracts` (Zod) on both sides.
- The team must write or choose libraries for the outbox relay, retries with backoff and
  jitter, and the circuit breaker; these appear as backlog items in assignments 2 and 4.
- Every external input (HTTP bodies, events, responses from other services,
  configuration) is validated with Zod at the boundary, because TypeScript types do not
  exist at run time.
- Dependency scanning and an SBOM (assignment 5) matter more with many small packages.
- Open points: the Kafka client library for Node.js (Backend lead): closed on 16 December
  2026 by [ADR-0005](0005-kafka-client-library.md). On the same date the toolchain was
  pinned: Node.js 24.18.0, pnpm 11.8.0, TypeScript 5.9.3 and Biome
  ([stack notes](../design/stack-notes.md)). Revisit if measured
  memory or start time on Render rules Node.js out, which no one expects but no one has
  measured yet.
