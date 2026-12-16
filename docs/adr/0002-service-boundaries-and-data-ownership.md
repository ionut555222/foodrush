# ADR-0002: Five services by business capability, each owning its data

- Status: Accepted
- Date: 16 December 2026
- Deciders: Project Manager
- Consulted: none; no seat was filled when this was decided. The Backend lead reviews it on joining and may challenge it with a new ADR.
- Assignment: 1

## Context

The course brief fixes the FoodRush services (catalog, orders, payments, dispatch,
notifications) and asks for three services and a gateway in assignment 1, each with its
own database and no shared tables. Its acceptance check reads the connection strings to
prove that no service reads another's database. Its list of common mistakes names a shared
database, a distributed monolith, chatty calls and boundaries that follow technical layers.

Later assignments need the boundaries to hold: a saga across orders, payments and dispatch
(A2), a read model and a search index fed by events (A2), and independent deployment on
Kubernetes (A3). What remains to decide is what each service owns, where the
restaurant's accept/reject decision lives, and how data is isolated.

## Options

### Option A: five services by business capability, one database and one user each

`catalog` (what can be ordered), `orders` (the life of an order, including the restaurant's
accept/reject and, from A2, the saga state), `payments` (money), `dispatch` (delivery),
`notifications` (messages). A stateless `gateway` in front. Each service has its own
PostgreSQL database and database user with rights only on that database; no shared tables.

- Gives: matches the brief and its grading. Each service can change its schema and deploy
  alone. Ownership is clear: one source of truth per data item. The saga and event-fed read
  models in A2 have natural boundaries.
- Costs: data that crosses services must be copied (the price snapshot in `orders`) or
  fetched; cross-service reports need events or API calls, not joins. Five databases to
  migrate and seed. Consistency across services becomes eventual and needs the saga, the
  outbox and idempotent consumers.

### Option B: a modular monolith (excluded by the course brief)

One deployable application with internal modules per capability and one database with a
schema per module.

- Gives: simplest to build, run and debug; local transactions across modules; one
  process for 512 MB of free hosting. For a real product team of this size it would be a
  serious contender.
- Costs: the brief requires three services and a gateway with separate databases, events
  between services and independent deployment, so it cannot be chosen here.

### Option C: fewer, larger services (for example `catalog` and one "order-and-pay" service)

- Gives: fewer moving parts; the payment can be a local transaction with the order.
- Costs: the brief names payments as its own service, and its chaos hook (payment service
  slow or down) needs payments to fail on its own. Merging hides exactly the failure the
  course wants to study.

### Option D: boundaries by technical layer (API service, logic service, data service)

- Gives: familiar layering; each layer has one technical concern.
- Costs: every feature touches every service, so they must deploy together: the
  distributed monolith the brief warns against, with chatty calls between layers.

### Option E: a shared database used by several services (excluded by the course brief)

- Gives: joins and transactions across services; no copies.
- Costs: the brief forbids shared tables and checks the connection strings. A schema change
  in one service would break others, and nothing would stop one service from reading
  another's tables.

## Decision

Option A. Five services by business capability, introduced as `catalog`, `orders`,
`payments` in assignment 1 and `dispatch`, `notifications` in assignment 2, plus a stateless
`gateway`. One logical PostgreSQL database and one database user per service, no shared
tables, each service owning its migrations. Event schemas and topic names live in
`packages/event-contracts`: a contract, like an OpenAPI file, not shared business logic.

Two placement rules follow from the capabilities:

- The restaurant's accept/reject is a step in the life of an order, so it lives in `orders`,
  not in `catalog`. `catalog` describes what a restaurant offers, not what happened to an
  order.
- `orders` stores a price snapshot on each order item, taken from `catalog`'s `POST /quotes`
  when the order is placed. Later menu changes never alter an existing order, and reading an
  order needs no call to `catalog`.

Order ids are UUIDs, not sequential numbers, because the API is public and has no login
until assignment 5.

## Consequences

- The connection string of each service names only its own database and user, so the
  brief's check can be shown directly.
- Prices exist in two places on purpose: the current price in `catalog`, the charged price
  in `orders`. The snapshot is never updated.
- Cross-service consistency is eventual and must be shown honestly in the UI
  (`PENDING_PAYMENT` is "waiting", not "success").
- Online, the three databases live in one free Neon project (updated 16 December 2026). They
  are then separated by database and user but share one failure domain; the
  [failure analysis](../design/failure-analysis.md) says so.
- `notifications` owns no business state; `dispatch` owns couriers and delivery estimates.
  Revisit if the A2 saga shows a boundary that forces chatty calls.
