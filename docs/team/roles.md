# Roles and seats

Status: Accepted by the Project Manager. The course brief defines four roles (Project Manager, Backend, Frontend, DevOps) and says extra members take QA and SRE and share work with DevOps and Backend. With 8 students, FoodRush uses 8 seats. Names are GitHub usernames, as of 19 December 2026; seat 6 is not yet named.

## The 8 seats

| # | Seat | Name | Attached to | Owns across the whole project |
|---|---|---|---|---|
| 1 | Project Manager (role owner) | [ionut555222](https://github.com/ionut555222) (repository owner) | none | Scope, backlog, milestones, risks, design document and ADRs, definition of done, demo script, SLO targets, cost model, final report, storyline |
| 2 | Backend lead (role owner) | [dragos1908](https://github.com/dragos1908) | none | `orders` and `payments` services, the saga, event contracts, server-side auth |
| 3 | Backend developer | [marapara07](https://github.com/marapara07) | Backend | `catalog` service and the `gateway`; from assignment 2 `dispatch`, the CQRS read model, the search index |
| 4 | Frontend lead (role owner) | [economuteo](https://github.com/economuteo) | none | Customer flow (restaurant search, menu and cart, checkout), generated API client, UI hosting |
| 5 | Frontend developer | [deliarosu06](https://github.com/deliarosu06) | Frontend | Order tracking screen, restaurant order board, shared loading, empty and error states, runtime configuration, status page |
| 6 | DevOps lead (role owner) | [BorlovanAndrei](https://github.com/BorlovanAndrei) | none | Repositories and branch rules, containers, pipelines, Kubernetes, IaC, GitOps, hosting (sole owner of the one free Render workspace; opens the Neon and Aiven accounts and invites the SRE where the provider allows it), the dependency catalog, security scanning, cost tracking |
| 7 | QA engineer | [RomanAndrei-Bogdan](https://github.com/RomanAndrei-Bogdan) | Backend, shares with DevOps | Test strategy, contract tests, integration tests, acceptance-check rehearsals with saved evidence, local load tests; from assignment 2 the `notifications` service |
| 8 | SRE | [amaliastoian](https://github.com/amaliastoian) | DevOps, shares with Backend | Health and logging conventions (small shared library), correlation id, cold-start and wake-up procedure, later SLO dashboards, alerts, runbooks, chaos experiments |

A role owner stays accountable for that role's task list and for reviewing every pull request in the area. Attached seats deliver parts of the list, named per assignment below.

## Rules from the course brief

- Roles are not walls. Everyone writes code and must be able to explain the whole system in the demo.
- Each assignment ends with a 10 minute live demo. A different student leads it each time, and all four roles speak about their part.
- Roles may rotate after assignment 3 if the team and the instructor agree. Default: roles stay fixed.

## Who reviews what

A pull request is reviewed by another student and by the role owner of its area, or by the owner's attached seat when the owner is the author. CODEOWNERS lists both for each area.

| Area | Reviewer | Reviewer when the author is the reviewer |
|---|---|---|
| Backend services, event contracts, OpenAPI | Backend lead (2) | Backend developer (3) |
| Web application | Frontend lead (4) | Frontend developer (5) |
| Pipelines, Docker, hosting, infrastructure | DevOps lead (6) | SRE (8) |
| Dependency catalog (`pnpm-workspace.yaml`) | DevOps lead (6) | SRE (8) |
| Tests and contract-test harness | QA (7), plus the owner of the area under test | Backend lead (2) |
| Shared library `packages/service-kit` | SRE (8) and Backend lead (2) | Backend developer (3) |
| Event schemas `packages/event-contracts` | Backend lead (2) | Backend developer (3) |
| Design, ADRs, scope, backlog, process documents | PM (1) | the role owner whose area the document describes |

## Demo-lead rotation

Decided by the Project Manager. The lead introduces and steers the 10 minute demo; all roles speak about their part. The Frontend lead and Frontend developer each lead the UI part in every demo.

| Demo | Lead |
|---|---|
| Assignment 1 | Backend developer (3) |
| Assignment 2 | Backend lead (2) |
| Assignment 3 | DevOps lead (6) |
| Assignment 4 | SRE (8) |
| Assignment 5 | QA engineer (7) |
| Capstone | PM (1) writes the storyline |

## Assignment 1: split of the brief's role bullets

| Brief bullet | Seat delivering it |
|---|---|
| **PM** (all bullets) | PM (1): user stories with acceptance criteria, backlog and board, planning meetings, design document, failure analysis, 3 ADRs, demo script, definition of done |
| **Backend**: three services and a gateway, own databases, one sync and one async interaction | Backend lead (2): `orders`, `payments`, the events. Backend developer (3): `catalog`, `gateway` |
| Backend: OpenAPI file per service | The author of each service |
| Backend: contract tests or schema checks | QA (7) writes the harness |
| Backend: health endpoints, JSON logs, correlation id, timeouts | SRE (8) writes the shared convention and library; service authors apply it |
| Backend: seed data | Backend developer (3) for `catalog`, Backend lead (2) for `orders` |
| **Frontend**: screens of the main flow | Frontend lead (4): search, menu and cart, checkout. Frontend developer (5): order tracking, order board |
| Frontend: generated API client | Frontend lead (4) |
| Frontend: loading, empty and error states, correlation id on error pages | Frontend developer (5) |
| Frontend: API base URL by environment | Frontend developer (5) |
| Frontend: deploy with pull-request previews | Frontend lead (4) with DevOps lead (6) |
| **DevOps**: repositories, branch protection, pull request template, CODEOWNERS, Makefile | DevOps lead (6) |
| DevOps: Dockerfiles and Compose with seed data | DevOps lead (6), with SRE (8) for health checks |
| DevOps: CI pipeline | DevOps lead (6); QA (7) adds the contract-test job and the Compose smoke test |
| DevOps: first online deployment | DevOps lead (6); SRE (8) documents the cold-start behaviour |

The item-level split is in [the assignment 1 backlog](../backlog/assignment-1.md).

## Outline of assignments 2 to 5

Derived from the brief's task lists; each assignment's backlog refines it. A short overview is in [the roadmap](../roadmap.md).

| Seat | Assignment 2: data, messaging, cache, search | Assignment 3: platform and GitOps |
|---|---|---|
| 1 PM | Three milestones with a demo each; risk list reviewed; consistency report; 3 ADRs; demo script with a planned failure | Release process; migration plan Compose to Kubernetes; 3 ADRs; deployment diagram; lead-time measure |
| 2 Backend lead | Broker topics, saga with compensations and visible state, outbox, inbox, retries with backoff and jitter, dead letter queue | Twelve-factor readiness, graceful shutdown, readiness and liveness endpoints, controlled migrations for `orders` and `payments` |
| 3 Backend dev | `dispatch`; CQRS read model; search index with mapping, aggregation, `search_after`, alias reindex; cache (split with seat 2) | Same readiness work for `catalog`, `gateway`, `dispatch` |
| 4 Frontend lead | Search screen with facets and empty state; no double submits | UI container image, build once and configure at run time, UI checks and previews in the pipeline |
| 5 Frontend dev | Saga status screen with live updates; eventual-consistency markers and banner | Version label in the UI footer |
| 6 DevOps lead | Broker, cache, search in Compose with memory limits; Aiven provisioning; secrets; scheduled online health check | Images, cluster as code, manifests, pipeline to registry with scan, GitOps with two environments, secrets |
| 7 QA | `notifications` service; integration tests in CI (happy path, compensation, duplicate message, index rebuild) | Resource profile under small load; rehearsal of the acceptance checks |
| 8 SRE | Online health workflow with DevOps lead; wake-up procedure update | Readiness and liveness convention in the shared library; restart under 15 minutes; rollback rehearsal |

| Seat | Assignment 4: observability and resilience | Assignment 5: security, scale, cost, capstone |
|---|---|---|
| 1 PM | At least two SLIs with SLOs, error budget policy; game day as incident commander; postmortem; chaos plan with hypotheses | STRIDE threat model with at least 10 threats; cost model in three scenarios; storyline, final report of 6 to 8 pages, limitations, free-tier table |
| 2 Backend lead | OpenTelemetry in `orders` and `payments`, trace across services and broker; resilience patterns; fixes from chaos results | Authentication and authorization, token validation, object-level authorization, service-to-service auth |
| 3 Backend dev | Same instrumentation and resilience for the other services; graceful degradation with cached data | Input validation, rate limiting, audit logs, secrets removed, one bottleneck fixed with before and after numbers |
| 4 Frontend lead | Browser observability linked to backend traces; resilient UI with backoff and no infinite spinners | Login and logout with authorization code flow and PKCE; strict CSP and security headers |
| 5 Frontend dev | Internal status page; skeleton and degraded states | Performance budget in CI; capstone demo UI with version and health indicator |
| 6 DevOps lead | Observability stack with GitOps; Grafana Cloud Free; dashboards and alerts as code; chaos tooling | Pipeline security gates, ZAP scan, cluster hardening, scaling limits, capstone environment |
| 7 QA | Chaos experiments with written hypotheses and reports | Load test as code with percentiles; CI tests for rejected tokens |
| 8 SRE | SLO dashboards, burn-rate alerts with runbooks, chaos experiments with QA | Scaling limits per component with DevOps lead; clean start and restart procedure for the capstone |

## Open grading question

The brief gives task lists and individual grading for the four role owners only. How the four extra seats (Backend developer, Frontend developer, QA, SRE) are graded individually is unknown. Until the instructor answers (see [questions-for-the-instructor.md](../process/questions-for-the-instructor.md)), this document names, per assignment, which bullets each extra seat delivers, so the git history and pull request reviews can show it.
