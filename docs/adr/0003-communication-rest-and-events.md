# ADR-0003: REST for queries, events for the order transaction, a small custom gateway

- Status: Accepted
- Date: 16 December 2026
- Deciders: Project Manager
- Consulted: none; no seat was filled when this was decided. The Backend lead reviews it on joining and may challenge it with a new ADR.
- Assignment: 1

## Context

The course brief asks for one synchronous call (REST or gRPC) and one asynchronous
interaction in assignment 1, an OpenAPI file per service with contract tests, a timeout on
every outgoing call, and a correlation id through every call. Assignment 2 adds a saga on a
broker (Redpanda or Kafka locally, Aiven Kafka online), the transactional outbox,
idempotent consumers and a dead letter queue. The acceptance check stops one service and
expects the gateway to return a clear error within the defined timeout.

The web app is static on Cloudflare Pages and calls the API over CORS. The services run on
Render free instances that sleep after 15 idle minutes, and Aiven free Kafka gives about
250 KB/s, its retention of up to 3 days holding only while the broker stays powered on (as
of 8 December 2026, course brief; updated 16 December 2026).

## Options

### Option A: REST with OpenAPI for queries and validation, Kafka-protocol events for the order transaction, a small custom gateway

- Synchronous: the web app reaches services only through the gateway over REST.
  `orders` calls `catalog`'s `POST /quotes` to validate items and take current prices.
- Asynchronous: `orders` publishes `OrderPlaced` on `orders.events`; `payments` publishes
  `PaymentAuthorized` or `PaymentDeclined` on `payments.events`. Both topics are keyed by
  order id, so one order's events stay in order. Event schemas (Zod) and topic names live
  in `packages/event-contracts` and are validated by producer and consumer.
- Gateway: a small Fastify service. It strips `/api`, routes by method and path from an
  explicit allow list (internal endpoints such as `POST /quotes` are not on it), sets a
  timeout on every call, creates the correlation id, turns timeouts and unreachable
  services into clear JSON errors, allows the web origins by CORS, and serves
  `GET /api/status`. Later: token validation and rate limiting.
- Gives: OpenAPI maps directly onto the brief's contract tests and the generated web client.
  The payment does not block the order request, so a slow payment (the chaos hook) does not
  hold the customer's HTTP request open. A Kafka log keeps events for replay, which the A2
  read model and search index need. The same client code is meant to work against Redpanda
  and Aiven; Aiven is not yet measured ([ADR-0005](0005-kafka-client-library.md), updated
  16 December 2026).
  The gateway is a small amount of TypeScript the whole team can read, with exactly the
  error format the UI needs.
- Costs: two communication styles to learn and test. The broker is one more component, on
  the laptop and online. The custom gateway is code to own: routing, timeouts and CORS are
  ours to get right.

### Option B: everything synchronous, `orders` calls `payments` over REST (excluded by the course brief)

- Gives: one style, simpler to trace and test; the user gets the payment result in the
  same response.
- Costs: the brief requires an asynchronous interaction in assignment 1 and a broker-based
  saga in assignment 2. It would also make a slow or down `payments` service block or fail
  every order: exactly the dinner-peak failure the project injects.

### Option C: gRPC between services

- Gives: compact binary contracts, generated stubs, streaming.
- Costs: browsers need a bridge (gRPC-Web or a translating proxy), so the gateway still
  speaks REST; extra tooling for eight students; the brief's OpenAPI and contract-test
  requirement maps more directly onto REST.

### Option D: an off-the-shelf proxy as gateway (for example NGINX, Traefik or Envoy)

- Gives: proven routing, timeouts and TLS with configuration instead of code.
- Costs: the JSON error with the correlation id, the `/api/status` aggregate and the wake-up
  ping, and later token validation each need plugins or extra configuration languages. One
  more technology outside TypeScript. A reasonable choice; rejected here for team
  readability and control of error messages, and worth revisiting in A3 when Kubernetes
  brings an Ingress.

### Option E: a simple queue (for example RabbitMQ or a PostgreSQL-backed queue) instead of a log

- Gives: per-message acknowledgement and built-in dead-lettering; a simpler mental model.
- Costs: messages are gone once consumed, so the A2 read model and search index cannot be
  rebuilt by replay; the brief's online plan offers Kafka on Aiven, not a queue; A2 asks for
  a broker with topics, keys and retention.

## Decision

Option A: REST with OpenAPI for queries and validation, Kafka-protocol events for the order
transaction, and a small custom Fastify gateway. Timeout values, error codes and the
consumer rule are fixed in the [failure analysis](../design/failure-analysis.md#1-values-and-rules).

## Consequences

- **Dual write in assignment 1.** `orders` commits the order, then publishes `OrderPlaced`
  as a second step, so `OrderPlaced` can be lost (gap G1 in the failure analysis) until
  the transactional outbox in assignment 2.
- **Delivery guarantee in assignment 1.** Only `payments`' events are at-least-once:
  `payments` commits the `OrderPlaced` offset only after publishing its result. A consumer
  never commits past a message it failed to process; it retries in place and then stops
  and reports unhealthy, because committing a later offset would skip the failed message.
  Duplicates are absorbed by state checks until the inbox table, retries with backoff and
  the dead letter queue of assignment 2.
- **Sleeping consumer on free hosting.** `payments` only consumes events and receives no
  user HTTP traffic, so on Render it may sleep and `OrderPlaced` waits in the topic. The
  gateway wakes it twice over: `GET /api/status` pings every `/health` in parallel when the
  web app loads, and every `POST /api/orders` sends a fire-and-forget `/health` ping to
  `payments`. The UI shows "waking up" and the README documents the wake-up. Events older
  than the broker's retention would be lost, so the demo wakes the system first. (Updated
  16 December 2026: the free online broker also loses all topic data when it powers off,
  gap G9 in the [failure analysis](../design/failure-analysis.md).)
- The web app sees the payment result by polling `GET /api/orders/{id}` in assignment 1;
  live updates come in assignment 2.
- Messages stay small to respect the free broker's throughput.
- The correlation id travels in the `X-Correlation-Id` header and in event headers.
- Open points (in the [appendix](../design/appendix.md)), closed on 16 December 2026: the
  Kafka client library is chosen in [ADR-0005](0005-kafka-client-library.md); Render's free
  services cannot receive private-network traffic, so `POST /quotes` is publicly reachable
  until service-to-service authentication in assignment 5.
