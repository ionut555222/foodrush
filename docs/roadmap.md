# FoodRush roadmap: assignments 2 to 5

**Assignment 1 is the only one being worked on now.** This page lists what the later
assignments will add and the main choices the Project Manager has already taken, so that
nothing surprises the team. Everything below is planned; nothing is built. The detailed
documents, backlogs and ADRs are written when each assignment starts, and each planned ADR
will be revisited then if measurements disagree. Assignment 1 is described in the
[design document](design/design-document.md); ADRs are indexed in [docs/adr](adr/README.md).

## Assignment 2: data consistency, messaging, caching, search

Goal: make the data flows reliable, in three milestones with a team demo after each
(A messaging and saga, B CQRS and cache, C search).

- **Saga, orchestrated by `orders`** (ADR-0006). Steps: authorize payment, restaurant
  accepts on the order board (a human step with a timeout, value `TBD`), assign courier.
  Compensations: refund and cancel. The saga state is stored in `orders` and shown to the
  user. Contract change from assignment 1: `payments` will consume an `AuthorizePayment`
  command instead of reacting to `OrderPlaced`, which stays as a domain event.
- **Messaging.** Transactional outbox in every producer, inbox table in every consumer,
  retries with backoff and jitter, dead letter topics that can be inspected and redriven.
  **Topic budget: 5 in total, dead letter topics included**, because Aiven free Kafka
  allows at most 5 topics (as of 16 December 2026). **Replay from the database, not from
  broker retention**: Aiven free Kafka loses its topic data when it powers off after idle
  time, so views are rebuilt by re-publishing from the owning service's database (the
  outbox), and an event lost by a power-off is published again from there.
- **New services:** `dispatch` (simulated couriers) and `notifications` (a log only, no
  real e-mail or SMS).
- **CQRS read model** in `orders` for tracking and the order board, rebuilt by replay from
  the database; live updates by server-sent events with polling as fallback.
- **Cache-aside in Valkey** (ADR-0007) for menus and delivery estimates, with TTL jitter,
  event-driven invalidation and stampede protection.
- **One OpenSearch index of restaurants** (ADR-0008), explicit mapping, alias-based
  reindex; PostgreSQL stays the system of record.

## Assignment 3: containers, Kubernetes, CI/CD, IaC, GitOps

Goal: run the system on a local Kubernetes cluster created by code, deployed by a pipeline
and reconciled from Git.

- Local cluster with **k3d**, created and destroyed by one `make` target each.
- **Kustomize for our own services** (a base with `dev` and `stage` overlays), **Helm only
  for third-party charts** (ADR-0009).
- **Argo CD** syncs the cluster from the second repository, `foodrush-config`.
- **Sealed Secrets** in the cluster, the CI secret store and platform settings elsewhere
  (ADR-0010).
- **Build once, promote by pull request** from `dev` to `stage`; online, a merge to `main`
  deploys (ADR-0011).
- Release process with semantic versions, a changelog and rollback by revert commit; lead
  time from commit to running system recorded per release.

## Assignment 4: observability, SRE, resilience, chaos

Goal: make the system visible, define "good" with numbers, harden it, then break it on
purpose.

- **OpenTelemetry** in every service, through the Collector to **Prometheus, Loki, Tempo,
  Grafana and Alertmanager** locally and **Grafana Cloud Free** online; Grafana Faro in the
  browser (ADR-0012). Grafana Cloud Free allows 3 active users a month (as of 16 December
  2026): the SRE, the DevOps lead and the PM hold the 3 logins, and dashboards and alerts
  live as code in the repository so everyone else reads them there.
- **Three SLOs** measured at the gateway (ADR-0013): availability of checkout, latency of
  checkout, latency of search. The targets are set before any measurement and will be
  revised after the first week of data, with an error budget policy and burn-rate alerts.
- Resilience patterns: retries only for idempotent calls, circuit breaker, concurrency
  limit, rate limiting, degradation paths.
- **Chaos tooling** (ADR-0014): Toxiproxy for latency, Chaos Mesh for pod kills and CPU
  limits, scripts to stop the broker; local only, each experiment with a written
  hypothesis. A game day with the Project Manager as incident commander and a blameless
  postmortem.

## Assignment 5: security, scaling, cost, capstone

Goal: secure the system, show how far it scales, estimate its cost in a public cloud, and
present the whole project.

- **OpenID Connect** with **Keycloak** locally and a hosted free identity provider online
  (to be chosen; it must need no card), roles and object-level authorization in every
  service (ADR-0015).
- **Tokens in memory only** in the browser, authorization code flow with PKCE, strict
  Content Security Policy (ADR-0016).
- **Service-to-service authentication** with client-credentials tokens, default-deny
  network policies and per-service broker credentials (ADR-0017).
- A STRIDE threat model with at least 10 threats.
- **Load test with k6**, locally only, at the brief's 500 orders per minute.
- **Cost model** in three scenarios (small, expected, 10 times load) with three reduction
  proposals; prices taken on the day from public price lists, no purchases.
- The capstone storyline, final report and an honest list of limitations.
