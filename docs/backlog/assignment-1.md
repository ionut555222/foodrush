# Backlog: assignment 1 (foundations and microservices)

Status: Accepted by the Project Manager. Nothing listed here is done. Goal from the course brief: design first, then a walking skeleton of three services, a gateway and a web UI, running locally and a first version online.

Delivery: Tuesday 5 January 2027 (date given by the PM, to be confirmed against the course calendar). Dates, the critical path and the Must or Can-slip mark of every card are in the [plan for assignment 1](../process/plan-assignment-1.md).

Conventions:
- **Seat** numbers refer to [roles.md](../team/roles.md): 1 PM, 2 Backend lead, 3 Backend developer, 4 Frontend lead, 5 Frontend developer, 6 DevOps lead, 7 QA, 8 SRE.
- **Serves**: a user story ([US-1 to US-5](../scope/user-stories.md)), a bullet of the brief's assignment 1 task list, or a decision recorded in the design documents.
- Timeout values, HTTP error codes and known gaps are defined once in the first section of the [failure analysis](../design/failure-analysis.md); criteria below point there.
- **Size**: S small, M medium, L large (relative; no time estimate).
- Done means the criterion is true and the item meets [the definition of done](../process/definition-of-done.md).

## Project Manager

| Id | Title | Seat | Serves | Size | Depends on | Acceptance criterion |
|---|---|---|---|---|---|---|
| A1-PM-01 | User stories with acceptance criteria | 1 | Brief PM: scope | S | none | [user-stories.md](../scope/user-stories.md) holds 3 to 5 stories, each with Given/When/Then criteria that include an unhappy path; reviewed by the 3 other role owners |
| A1-PM-02 | Backlog and board | 1 | Brief PM: backlog and board | S | A1-DO-01 | A GitHub Projects board exists with the columns and fields below; every item of this file is a card with Role, Assignment and Size set |
| A1-PM-03 | Planning meetings | 1 | Brief PM: short planning meetings | S | A1-PM-02 | Cadence and days are written in the [working agreement](../process/working-agreement.md); a meeting is held before stage 2 starts and its decisions and actions are on the board |
| A1-PM-04 | Design document (max 4 pages) | 1 | Brief PM: design document | L | A1-PM-01 | [design-document.md](../design/design-document.md) contains capabilities, boundaries with reasoning (bounded contexts, data ownership), context and container diagram, sequence diagram of the main flow; a reviewer prints or previews it and counts at most 4 pages |
| A1-PM-05 | Failure analysis table | 1 | Brief PM: failure analysis | M | A1-PM-04 | [failure-analysis.md](../design/failure-analysis.md) covers at least 6 calls (the design lists 9), each with timeout, duplicate delivery and partial failure; names strong or eventual for each data item and the CAP side of each store |
| A1-PM-06 | Three ADRs | 1 | Brief PM: 3 ADRs | M | A1-PM-04 | [docs/adr/README.md](../adr/README.md) indexes at least 3 ADRs, each with context, options, decision, consequences, written with the role owner concerned |
| A1-PM-07 | Demo script | 1 | Brief PM: demo script | S | A1-PM-04 | [demo-script-assignment-1.md](../process/demo-script-assignment-1.md) exists; a timed rehearsal fits in 10 minutes and the timing is noted in the evidence folder |
| A1-PM-08 | Definition of done | 1 | Brief PM: definition of done | S | none | [definition-of-done.md](../process/definition-of-done.md) covers assignments 1 to 5 and is reviewed by the 4 role owners in a pull request |
| A1-PM-09 | Risk list and questions for the instructor | 1 | Team decision | S | none | [risks.md](../process/risks.md) and [questions-for-the-instructor.md](../process/questions-for-the-instructor.md) exist; the questions are sent to the instructor and answers are recorded |
| A1-PM-10 | README that runs the project | 1 | Brief: works from the README | S | A1-DO-04 | A teammate who did not write the README follows it on a clean clone and reaches the main flow with `make up`, with no other help |
| A1-PM-11 | Peer reviews | 1 | Brief: grading | S | none | All 8 students have submitted the peer review for assignment 1, confirmed on the board |

## Backend

| Id | Title | Seat | Serves | Size | Depends on | Acceptance criterion |
|---|---|---|---|---|---|---|
| A1-BE-01 | Event contracts and topics | 2 | Brief Backend: one async interaction | S | A1-PM-04 | `packages/event-contracts/` holds the Zod schemas of `OrderPlaced`, `PaymentAuthorized`, `PaymentDeclined` and the topic names `orders.events` and `payments.events`; events are keyed by order id; the correlation id travels in event headers; producer and consumer both validate against the package |
| A1-BE-02 | `catalog` service | 3 | US-1, US-2 | M | A1-DO-02 | `GET /restaurants` with `cuisine` filter, `GET /restaurants/{id}/menu` and `POST /quotes` answer as described in the OpenAPI file (internal paths have no `/api` prefix; see A1-BE-08); the service has its own database and migrations |
| A1-BE-03 | `catalog` seed data | 3 | Brief Backend: seed data | S | A1-BE-02 | After `make up`, at least 3 fake restaurants of at least 2 cuisines with menus are returned; no real names or data |
| A1-BE-04 | `orders` service | 2 | US-3, US-4, US-5 | L | A1-BE-02, A1-BE-01 | `POST /orders`, `GET /orders/{id}`, `GET /restaurants/{id}/orders` work (no `/api` prefix, see A1-BE-08); order ids are UUIDs; two requests with the same key and body return the same order and create one row (unique constraint; the service stores a hash of the request next to the key); a missing key gives `400`, a reused key with a different body `409`, also when the two requests race (the losing request re-reads the stored row and compares the request hash), unknown or unavailable items `422`; `201` is returned even if publishing `OrderPlaced` fails; every error body is JSON with `code`, `message`, `correlationId`; the service has its own database |
| A1-BE-05 | Synchronous call `orders` to `catalog` | 2 | Brief Backend: one sync call | M | A1-BE-02, A1-BE-04 | `orders` calls `POST /quotes` with the timeout from the failure analysis; stored item prices come from `catalog`, and a price sent by the client is ignored (unit test); with `catalog` stopped, `POST /orders` fails with a clear error and no order row exists |
| A1-BE-06 | `payments` service | 2 | US-3 | L | A1-BE-01 | `payments` consumes `OrderPlaced`, authorizes with a stub provider whose outcome (success or decline), delay and failure are configurable (the stub call has a timeout), and publishes `PaymentAuthorized` or `PaymentDeclined`; a unique constraint allows one payment per order id (a duplicate `OrderPlaced` has no second effect); the consumer never commits an offset past a message it failed to process or publish, retries it with bounded backoff, then stops and reports unhealthy; a record that breaks the contract is logged and committed past (gap G8 in the failure analysis); new consumer groups start from `earliest`; the consumer and producer use the `packages/service-kit` Kafka adapter with the settings of [ADR-0005](../adr/0005-kafka-client-library.md); the service has its own database |
| A1-BE-07 | `orders` consumes payment events | 2 | US-3, US-4 | M | A1-BE-04, A1-BE-06 | After `PaymentAuthorized` the order is `PAID`; after `PaymentDeclined` it is `PAYMENT_FAILED`; the same event delivered twice leaves the same state (unit test); the consumer rule of A1-BE-06 applies |
| A1-BE-08 | `gateway` | 3 | Brief Backend: gateway; US-1 to US-5 | M | A1-BE-02, A1-SRE-01 | Strips `/api` and routes by method and path from an explicit allow list, not by prefix (`GET /api/restaurants/{id}/orders` reaches `orders`, `GET /api/restaurants/{id}/menu` reaches `catalog`; `POST /quotes` is not on the list and a request for it is refused); creates `X-Correlation-Id` when missing; uses the gateway timeout of the failure analysis; answers `504` on upstream timeout, `503` when the upstream cannot be reached, passes other upstream errors through, all as JSON with `code`, `message`, `correlationId`; `GET /api/status` pings the `/health` of every service in parallel; every `POST /api/orders` also sends a fire-and-forget `/health` ping to `payments` |
| A1-BE-09 | OpenAPI file per service, schemas first | 3 for `catalog`, `gateway`; 2 for `orders`, `payments` | Brief Backend: OpenAPI per service | M | A1-PM-04 | Each service has Zod schemas for its routes and an OpenAPI file in its folder, generated from them and committed, before the implementation exists; each file describes every route of the service |
| A1-BE-16 | OpenAPI file matches the implementation | 3 for `catalog`, `gateway`; 2 for `orders`, `payments` | Brief Backend: contract tests | S | A1-BE-02, A1-BE-04, A1-BE-06, A1-BE-08, A1-BE-09 | The routes of each running service use the same schemas, and the file generated from the code equals the committed file |
| A1-BE-10 | Own database per service | 2, 3 | Brief Backend: no shared tables; acceptance check 4 | S | A1-BE-02, A1-BE-04, A1-BE-06 | Each service has its own logical database and database user; no service configuration contains the connection string of another service's database; see check A1-AC-04 |
| A1-BE-11 | Apply the shared conventions | 2, 3 | Brief Backend: health, logs, correlation id, timeouts | M | A1-SRE-01 | Every service answers `GET /health`, writes JSON logs to standard output with the correlation id, and sets a timeout on every outgoing call (grep shows no call without one) |
| A1-BE-12 | `orders` seed data | 2 | Brief Backend: seed data | S | A1-BE-04 | After `make up`, one demo customer exists and the restaurant board shows at least one seeded order |
| A1-BE-13 | Unit tests per service | 2, 3 | Brief DevOps: unit tests in CI | M | A1-BE-02, A1-BE-04, A1-BE-06 | `make test` runs unit tests for each service, including idempotency (`400`, `409`), the price rule and the duplicate payment event; QA reviews the tests |
| A1-BE-14 | Gateway CORS | 3 | Brief Frontend: static UI calls APIs over CORS | S | A1-BE-08 | The gateway allows the production and pull-request preview web origins (values `TBD`) and no other origin; a request from another origin is refused (test) |
| A1-BE-15 | Measure and tune the timeouts | 2 | Failure analysis: timeouts tuned with measurements | S | A1-BE-11, A1-DO-04 | Response times of each call in the failure analysis are measured locally and saved under `docs/evidence/assignment-1/`; the values in the failure analysis are confirmed or changed by a pull request that cites the measurements |

## Frontend

| Id | Title | Seat | Serves | Size | Depends on | Acceptance criterion |
|---|---|---|---|---|---|---|
| A1-FE-01 | Web application scaffold and API base URL | 5 | Brief Frontend: configurable by environment | S | A1-DO-02 | The API base URL comes from environment configuration; the same build is pointed at the local and the online gateway by changing configuration only |
| A1-FE-02 | Generated API client | 4 | Brief Frontend: generated client | S | A1-BE-09, A1-FE-01 | The client is generated from the committed OpenAPI files by one command; no hand-written request types; the web build type-checks against it |
| A1-FE-03 | Restaurant search screen | 4 | US-1 | M | A1-FE-02 | Lists restaurants and filters by cuisine; shows the empty state when nothing matches |
| A1-FE-04 | Menu and cart screen | 4 | US-2 | M | A1-FE-03 | Add, change quantity, remove and running total work; checkout is disabled for an empty cart |
| A1-FE-05 | Checkout screen | 4 | US-3 | M | A1-FE-04, A1-BE-04 | Shows a choice "test payment that succeeds" or "declined" and no card fields; sends an `Idempotency-Key`; the button is disabled while the request runs; a double click creates one order |
| A1-FE-06 | Order tracking screen | 5 | US-4 | M | A1-FE-02, A1-BE-07 | Polls the order by the web waiting rules of the [failure analysis](../design/failure-analysis.md) (interval, the 30 s message of US-4 criterion 2, the 5 minute stop, "Check again"); a final status stops polling |
| A1-FE-07 | Restaurant order board | 5 | US-5 | M | A1-FE-02, A1-BE-12 | Shows a restaurant's orders read-only, with empty and error states |
| A1-FE-08 | Loading, empty and error states | 5 | Brief Frontend: states in every screen | M | A1-FE-03 | Every screen has all three states, verified by a checklist in the pull request; the web app applies the web timeout of the failure analysis and shows a message; it branches on the error `code`, not on the text |
| A1-FE-09 | Correlation id on error pages | 5 | Brief Frontend: correlation id | S | A1-FE-08, A1-BE-08 | An induced error shows the correlation id, and the same id is found in the gateway log |
| A1-FE-10 | "Waking up" handling | 5 | Team decision (sleeping services) | S | A1-BE-08 | On load, and after any `503` or `504`, the web app calls `GET /api/status`; while a service is not ready, for at most the wake-up window set by `VITE_WAKE_UP_SECONDS` (failure analysis), the UI shows a "waking up" message instead of an error and asks again every 5 s; when the window ends with a service still not ready, it shows the error state with the unavailable service, the correlation id and a "Try again" button that starts a new window |
| A1-FE-11 | UI deployment with previews | 4 | Brief Frontend: deploy with previews | M | A1-FE-01, A1-DO-01 | The UI is deployed to Cloudflare Pages (or the brief's alternatives); each pull request from a branch of this repository gets a preview link (Pages builds none for forks; the team uses no forks) |

## DevOps

| Id | Title | Seat | Serves | Size | Depends on | Acceptance criterion |
|---|---|---|---|---|---|---|
| A1-DO-01 | Repository, branch protection, template, CODEOWNERS | 6 | Brief DevOps: repositories, protection, PR template, CODEOWNERS | S | none | Repository is public; `main` rejects direct pushes and needs 1 review and a green required check: a minimal workflow that runs `pnpm install --frozen-lockfile` and `pnpm lint` on every pull request; the pull request template exists; CODEOWNERS lists, for each area, the role owner and the owner's attached seat, so a pull request is reviewed by another student and by the role owner, or by the attached seat when the owner is the author; a test pull request proves the rules; the repository owner (the PM) applies the settings the DevOps lead prepares, because collaborators on a personal repository cannot change settings, branch rules or Actions secrets |
| A1-DO-02 | Repository template and Makefile | 6 | Brief DevOps: repository template with Makefile | S | A1-DO-01 | The template contains a README skeleton, a Makefile with `make up` and `make test` targets, the CI file of A1-DO-01, the pull request template, an ADR folder and the pinned root files of the [stack notes](../design/stack-notes.md); a new repository created from it has all six, and `pnpm install` and `pnpm lint` pass in it |
| A1-DO-03 | Dockerfiles | 6 | Brief DevOps: Dockerfiles | M | A1-DO-02 | Each service and the web app has its own Dockerfile; each image builds alone with one command |
| A1-DO-04 | Docker Compose with seed data | 6 (SRE 8 for health checks) | Brief DevOps: Compose; acceptance check 1 | M | A1-DO-03, A1-BE-03, A1-BE-12, A1-SRE-02 | On a clean clone `make up` starts the 3 services, gateway, web, databases and broker; each container has a health check; the main flow works; seed data is present |
| A1-DO-05 | CI pipeline: lint, unit tests, image build | 6 | Brief DevOps: CI pipeline | M | A1-DO-03, A1-BE-13 | The workflow of A1-DO-01 is extended with unit tests and image build, so GitHub Actions runs lint, unit tests and image build on every pull request; path filters run only the changed service's jobs |
| A1-DO-06 | CI job: contract tests | 7 | Brief DevOps: contract tests in CI | S | A1-QA-01, A1-DO-05 | The pipeline runs the contract tests as its own job; a pull request that breaks them cannot merge |
| A1-DO-07 | CI job: Compose smoke test | 7 with 6 | Brief DevOps: Compose smoke test | M | A1-DO-04, A1-DO-05 | The pipeline starts the system with Compose and calls the health endpoints of every service; the job fails when one is down |
| A1-DO-08 | Online databases and broker | 6 | Brief DevOps: first online deployment | M | A1-BE-10 | One Neon project holds three databases with three roles, one per service, and a Kafka service exists on Aiven; a deploy step checks that `orders.events` and `payments.events` exist and creates them if not; the Backend lead confirms the Kafka client against Aiven (client certificates, one event produced and consumed, [ADR-0005](../adr/0005-kafka-client-library.md)); no payment method was added; connection settings are in the platform and CI secret stores, not in Git |
| A1-DO-09 | Online services on Render | 6 | Brief DevOps: first online deployment; hosted milestone | L | A1-DO-03, A1-DO-08 | At least two services (the design puts all of `catalog`, `orders`, `payments`, `gateway`) run in the one free Render workspace, owned by the DevOps lead, from a `render.yaml` Blueprint or Git deploy, with deploys triggered from GitHub Actions; each answers `GET /health` at its public address; `.env.example` names every variable and the README holds the re-creation steps; no keep-alive pinger exists |
| A1-DO-10 | Online UI connected to online gateway | 6 with 4 | Brief DevOps: connected to the UI | S | A1-DO-09, A1-FE-11 | The UI at its public URL completes the main flow against the online gateway |
| A1-DO-11 | Secrets handling | 6 | Brief: no secrets in Git | S | A1-DO-01 | A search of the repository history for keys, passwords and connection strings finds none; real values live only in CI and platform settings; examples use placeholder files |
| A1-DO-12 | Free-tier usage check | 6 | Brief: cost guardrails | S | A1-DO-08 | Quota screens of each platform used are saved under `docs/evidence/assignment-1/`; no payment method is attached to any platform |

## QA

| Id | Title | Seat | Serves | Size | Depends on | Acceptance criterion |
|---|---|---|---|---|---|---|
| A1-QA-01 | Contract-test harness | 7 | Brief Backend: contract tests or schema checks | M | A1-BE-09 | Three checks, all run by `make test`: (1) for each service the committed OpenAPI file equals the one generated from code; (2) the web client and the quote client in `orders` are typed from the provider's OpenAPI file and must type-check; (3) events validate against `packages/event-contracts` on the producing and the consuming side. Changing any of the three makes the test fail |
| A1-QA-02 | Evidence folder for the acceptance checks | 7 | Brief: evidence | S | A1-AC-01 to A1-AC-05 | `docs/evidence/assignment-1/` has one entry per acceptance check (command output, screenshots, CI run link) and the result of the clean-clone `make up` rehearsal |
| A1-QA-03 | Review of unit tests | 7 | Brief DevOps: unit tests | S | A1-BE-13 | Every service has tests for its unhappy paths in the stories; gaps are written as cards on the board |

## SRE

| Id | Title | Seat | Serves | Size | Depends on | Acceptance criterion |
|---|---|---|---|---|---|---|
| A1-SRE-01 | Shared library and conventions | 8 | Brief Backend: logs, correlation id, timeouts | M | A1-DO-02 | `packages/service-kit` provides JSON logging with the correlation id, correlation id propagation, an HTTP client with a mandatory timeout, and the Kafka adapter of [ADR-0005](../adr/0005-kafka-client-library.md), the only code that imports the Kafka client, with its fixed settings; unit tests prove each; the convention is documented in the README of the package |
| A1-SRE-02 | Health convention | 8 | Brief Backend: health endpoints | S | A1-SRE-01 | `GET /health` has the same shape in every service and is documented in the README of `packages/service-kit`; a test checks the shape |
| A1-SRE-03 | Cold-start and wake-up documentation | 8 | Brief DevOps: document cold-start behaviour; hosted milestone | S | A1-DO-09 | The README section "Waking the online environment" states how to wake the services and how to restart the environment, including powering the Aiven broker on in the Aiven Console, checking the two topics and placing a test order, and the time measured for a cold start and for a full restart; the online `VITE_WAKE_UP_SECONDS` is set from the measured cold start (failure analysis); the restart takes under 15 minutes (course brief) |
| A1-SRE-04 | Timeout chain verified | 8 | Brief Backend: timeouts; acceptance check 2 | S | A1-BE-08, A1-FE-08 | With one service stopped, the gateway answers within its timeout and the UI shows its message within the web timeout (values in the failure analysis), measured and saved as evidence |

## Hosted milestone and acceptance checks

Hosted milestone (course brief): a public URL where a user can complete the main flow, with at least two services running online. It may sleep when idle if the README explains how to wake it.

| Id | Title | Seat | Serves | Size | Depends on | Acceptance criterion |
|---|---|---|---|---|---|---|
| A1-MS-01 | Hosted milestone | 6 | Hosted milestone | S | A1-DO-10, A1-SRE-03 | The public URL completes the flow US-1 to US-4 from a device outside the team's network, after following the README wake-up steps; screenshots saved |
| A1-AC-01 | Check 1, local: `make up` | 7 | Acceptance check 1 | S | A1-DO-04 | On a clean clone `make up` reaches a working main flow |
| A1-AC-05 | Check 1, online: the URL works | 7 | Acceptance check 1 | S | A1-MS-01 | The online URL completes the main flow |
| A1-AC-02 | Check 2: stop one service | 8 with 7 | Acceptance check 2 | S | A1-SRE-04 | With one service stopped, the gateway returns a clear error within the defined timeout and the UI shows a helpful message, not a blank page |
| A1-AC-03 | Check 3: change an OpenAPI field | 7 | Acceptance check 3 | S | A1-DO-06 | Changing one field in one OpenAPI file in a pull request makes the contract-test job in CI fail; the failed run link is saved |
| A1-AC-04 | Check 4: connection strings | 6 with 2, 3 | Acceptance check 4 | S | A1-BE-10 | Listing host, database and user of the connection strings of all services (passwords masked) shows that each service uses only its own database and user |

## Suggested order of work

The dates of each stage are in the [plan for assignment 1](../process/plan-assignment-1.md). Each stage ends with a short check by the PM that its items are done.

1. **Contracts and repository first.** A1-DO-01, A1-DO-02, A1-DO-11; A1-PM-01, A1-PM-02, A1-PM-04 to A1-PM-06, A1-PM-08, A1-PM-09; A1-BE-01 and A1-BE-09 (schemas and OpenAPI files before the code behind them); A1-SRE-01, A1-SRE-02.
2. **Local skeleton.** A1-BE-02 to A1-BE-08, A1-BE-10 to A1-BE-14, A1-BE-16; A1-FE-01 to A1-FE-09; A1-DO-03 to A1-DO-07; A1-QA-01, A1-QA-03, A1-SRE-04. Stage ends when A1-AC-01, A1-AC-02 and A1-AC-03 pass locally.
3. **Online deployment and demo rehearsal.** A1-FE-10, A1-FE-11, A1-DO-08 to A1-DO-10, A1-DO-12, A1-BE-15, A1-SRE-03, A1-MS-01; A1-PM-07, A1-PM-10, A1-PM-11; A1-QA-02 and A1-AC-04, A1-AC-05 with the evidence of all five checks saved; a full demo rehearsal following the [demo script](../process/demo-script-assignment-1.md).

## Board set-up (GitHub Projects)

- Columns: Backlog, Ready, In progress, In review, Done.
- Fields: Role (PM, Backend, Frontend, DevOps, QA, SRE), Assignment (1 to 5), Size (S, M, L).
- One card per backlog id; the card title starts with the id. A card moves to Ready when its dependencies are Done, and to Done only when it meets the definition of done.
