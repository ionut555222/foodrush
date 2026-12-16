# FoodRush failure analysis (assignment 1)

Status: decided by the Project Manager. This is the planned behaviour; nothing is built or
measured yet. Each row becomes a test or a rehearsed acceptance check with saved evidence
before it is claimed in a report.

Section 1 is the **single source** for timeout values, HTTP error codes and the known gaps
of assignment 1; other documents link here instead of repeating them.

Related: [design document](design-document.md), [appendix](appendix.md),
[ADR-0003](../adr/0003-communication-rest-and-events.md).

## 1. Values and rules

### 1.1 Timeouts

Timeouts nest so the caller closest to the user answers first with a clear error. The
values are set before any measurement and will be tuned with measurements.

| Call | Timeout |
|---|---|
| web → gateway | 8 s |
| gateway → any service (including `/health` pings) | 5 s |
| `orders` → `catalog` (`POST /quotes`) | 2 s |
| `orders` and `payments` → broker (publish) | 2 s |
| `payments` → payment provider stub | 3 s |

The quote (2 s) and the publish (2 s) both happen inside `POST /api/orders`, and together
stay under the gateway's 5 s.

### 1.2 Error codes

Every error body is JSON with `code`, `message` and `correlationId`; the web app branches
on `code`, never on the text.

| Status | Meaning | Returned by |
|---|---|---|
| `400` | `Idempotency-Key` header missing, or the body is malformed | `orders` |
| `409` | Same `Idempotency-Key`, different body (compared through the stored request hash) | `orders` |
| `422` | Order content invalid: unknown or unavailable item, restaurant closed | `orders` (from the quote) |
| `503` | Upstream cannot be reached (connection refused, DNS failure), or a service cannot reach its own database or `catalog` | gateway, `catalog`, `orders` |
| `504` | Upstream did not answer within the timeout | gateway |
| `201` | Order stored, **even if publishing `OrderPlaced` failed** (gap G1) | `orders` |

Errors returned by a service pass through the gateway unchanged, with the correlation id
added.

### 1.3 Rules the table relies on

- **Gateway.** Strips `/api` and routes by method and path from an explicit allow list;
  internal endpoints such as `POST /quotes` are not on it. It never retries. On every
  `POST /api/orders` it also sends a fire-and-forget `GET /health` to `payments`, so the
  order itself wakes the consumer. `GET /api/status` pings every service's `/health` in
  parallel.
- **Retries.** No automatic retries between services in assignment 1. The web app lets
  TanStack Query retry failed `GET` queries; it never retries `POST /api/orders` by itself.
  Retries with backoff and jitter, and a circuit breaker, arrive in assignment 4, only for
  idempotent calls.
- **Idempotent order placement.** The web app creates one `Idempotency-Key` per checkout
  attempt and reuses it for every resend. `orders` looks up (customer, key) first: found
  with the same request hash → return the first order; found with a different hash →
  `409`. Otherwise it calls `POST /quotes`, then inserts the order (UUID id), its items, the
  key and the request hash in **one transaction** under a unique constraint on
  (customer, key). If two requests with the same key race, PostgreSQL makes the second
  insert wait for the first transaction and then fail on the constraint; `orders` returns
  the first order. A failed quote stores nothing, so the same key can be retried.
- **Consumer rule (Kafka).** A consumer never commits an offset past a message it failed to
  process or whose resulting event it failed to publish. On failure it retries the same
  message in place with bounded backoff (attempt count `TBD`); if it still fails, it stops
  consuming and reports unhealthy on `/health`. Offsets are positional: committing a later
  message's offset would silently skip the failed one, so "just do not commit" is not
  enough; the consumer must stop. When it stops, the service process stays up and
  `/health` answers `503`; it does not exit. A restart, by hand or by the platform, re-reads
  the same record, which is safe. New consumer groups start from `earliest`. The client
  settings that implement this rule are fixed in
  [ADR-0005](../adr/0005-kafka-client-library.md).
- **A record that breaks the contract.** A record that cannot be parsed, or does not match
  its schema in `packages/event-contracts`, can never succeed by retrying, and assignment 1
  has no dead letter topic. The consumer logs it at error level (topic, partition, offset,
  validation issues, and message id and correlation id when readable; never the whole
  payload), commits past it and continues (gap G8). Producers validate before sending, so
  such a record means a bug or a version mismatch.
- **`payments` on `OrderPlaced`.** Insert a payment row `PENDING` under a unique constraint
  on order id, or reuse the existing row. If the row is already final, skip the stub and
  publish that outcome again. Otherwise call the stub, store `AUTHORIZED` or `DECLINED`,
  publish the outcome, then commit the offset.
- **`orders` on a payment event.** Conditional update: set `PAID` or `PAYMENT_FAILED` only
  where the status is still `PENDING_PAYMENT`. A second copy changes zero rows; the offset
  is committed.

### 1.4 Known gaps of assignment 1

| Id | Gap | Fix | When |
|---|---|---|---|
| G1 | **Dual write in `orders`.** The order is committed, then `OrderPlaced` is published as a second step. A crash or broker failure between them leaves the order in `PENDING_PAYMENT` with no event and no automatic recovery. | Transactional outbox with a relay | A2 |
| G2 | **Duplicates absorbed only by state checks** (unique payment per order id, update only from `PENDING_PAYMENT`). | Inbox table in every consumer | A2 |
| G3 | **No dead letter queue.** A message that keeps failing stops its consumer (rule above) until someone fixes it. Nothing restarts a stopped consumer locally (Docker Compose does not restart unhealthy containers): restart it by hand (`docker compose restart payments`) or let the platform restart it; the SRE wake-up procedure covers it. | Retries with backoff and jitter; inspectable, redrivable dead letter topic | A2 |
| G4 | **Stub timeout treated as a decline.** Safe only because the stub moves no money. | None needed while the provider is a stub; a real provider would need a status query before any refund. | – |
| G5 | **Sleeping consumer** on Render free hosting (section 3). | Mitigated, not removed: wake-up pings, "waking up" in the UI, documented wake-up | A1 |
| G6 | **No login.** Anyone who knows an order's UUID can read it. | OpenID Connect and object-level authorization | A5 |
| G7 | **No retries or circuit breaker between services.** | Retries for idempotent calls, circuit breaker, concurrency limit | A4 |
| G8 | **A record that breaks the contract is skipped.** It is logged and committed past (rule above); it survives only in the log. | Dead letter topic | A2 |
| G9 | **An event lost by a broker power-off.** Aiven free Kafka powers off when idle and loses its topic data (as of 16 December 2026). An `OrderPlaced` or payment event not yet consumed is gone, and its order stays `PENDING_PAYMENT`. | Outbox and re-publish from the database | A2 |

## 2. Failure table

| # | Call | On timeout | On duplicate delivery | On partial failure | What the user sees |
|---|---|---|---|---|---|
| 1 | web → gateway (any request, including a cold start) | Web aborts (§1.1). A sleeping gateway on Render can exceed this. `GET` is retried by the client; `POST` is not. | Harmless: `GET`s read only; a resent `POST /api/orders` carries the same `Idempotency-Key`. | Gateway awake but a service asleep: the gateway answers `504` or `503` before the web's own timeout. | On load, `GET /api/status` drives a "waking up" banner that refreshes until every service is up. Other failures: a message, a "try again" button and the correlation id, never a blank page. |
| 2 | gateway → `catalog` (`GET` restaurants, menu) | `504`. Safe to retry: read only. | Harmless (read only). | `catalog` up but its database unreachable: `catalog` answers `503` (it refuses rather than guess); the gateway passes it through. | Error state on that screen with retry and correlation id. An empty list is an empty state, not an error. The cart, held in the browser, survives. |
| 3 | gateway → `orders` (`POST /api/orders`) | `504`, **but the order may already be committed**. The gateway does not retry. | Same (customer, key) and body → the first order; the unique constraint blocks a second row, even under concurrency. Same key, different body → `409`. | `orders` commits, then the response is lost: the client cannot tell. Resending with the same key returns the stored order, so the outcome becomes known. | "We could not confirm your order." "Check again" resends with the same key and opens the order if it exists. A double click never creates two orders. |
| 4 | `orders` → `catalog` (`POST /quotes`) | `orders` answers `503` (code `CATALOG_UNAVAILABLE`); nothing stored. Safe to retry: the quote reads only, `POST` just carries the item list. | Harmless: no state changes in `catalog`. | Some items unknown or unavailable, or the restaurant closed: `catalog` says which; `orders` answers `422` and stores nothing. | `503`: "prices could not be confirmed, your order was not placed, try again". `422`: the cart marks the items to change. |
| 5 | `orders` → broker (publish `OrderPlaced`) | The order is already committed; the failure is logged with order id and correlation id and `orders` still answers `201`. The order stays `PENDING_PAYMENT` (gap G1). | A producer retry after a lost broker acknowledgement, or a publish that timed out but was delivered, writes `OrderPlaced` twice. The unique constraint on order id in `payments` absorbs it. (A client resend does not republish: it returns the stored order.) | A crash between the commit and the publish loses the event (G1). | "Waiting for payment" that does not end. After a limit (`TBD`) the screen says "this is taking longer than expected" with the order id and correlation id. |
| 6 | broker → `payments` (consume `OrderPlaced`) | `payments` slow, crashed or asleep: the event waits in `orders.events` while the broker stays on (Aiven free loses its topic data when it powers off, gap G9) and is read from the last committed offset; a new consumer group starts from `earliest`. | Redelivery after a crash before the offset commit: the existing payment row is reused; a final outcome is republished without calling the stub. | Processing or publishing fails: the consumer rule (§1.3) applies: retry in place, then stop and report unhealthy; the offset is not moved past the message (G3). | "Waiting for payment" lasts longer; if `payments` was asleep, the "waking up" banner explains why. |
| 7 | `payments` → payment provider stub (authorize) | Payment stored `DECLINED` with reason `PROVIDER_TIMEOUT`, `PaymentDeclined` published (fail closed, G4). | The stub is called twice only if `payments` crashed after the call and before storing the result. Harmless for the stub; a real provider would get the order id as its idempotency key. | Stub configured to fail or be slow (the chaos hook) → `PaymentDeclined`. The payment row is either `PENDING` (redelivery finishes it) or final, never half-written. | "Payment failed" with a button that starts a **new** checkout attempt with a new key. |
| 8 | `payments` → broker → `orders` (`PaymentAuthorized` / `PaymentDeclined`) | Publish fails or times out: by the consumer rule (§1.3) `payments` retries the publish in place, then stops and reports unhealthy without committing the `OrderPlaced` offset. After restart the message is read again and the stored outcome is republished. `orders` asleep or down: the event waits in `payments.events`. | `orders`' conditional update changes zero rows; the duplicate is logged and its offset committed. | Crash in `orders` after the update and before the offset commit: redelivery, zero rows changed. An event for an unknown order id fails processing and falls under the consumer rule (it cannot happen unless data was lost: the order is committed before `OrderPlaced`). | Status turns `PAID` or `PAYMENT_FAILED` on the next poll. |
| 9 | web → gateway → `orders` (`GET /api/orders/{id}` polling) | `504`. Safe to retry: read only. | Harmless (read only). | `orders` down or its database unreachable → `503`. Polling continues at the normal interval (`TBD`). | Last known status stays on screen with a "reconnecting…" marker; polling stops after the limit (`TBD`) with a clear message. Never shows success before `PAID`. |

## 3. The sleeping consumer on free hosting (gap G5)

Render free web services sleep after 15 idle minutes and have 512 MB of RAM (as of
8 December 2026, course brief). Render's own pages add, as of 16 December 2026: a sleeping
service takes about a minute to wake, and the 750 instance hours a month are shared by all
free services of the one workspace. Sleep follows the absence of inbound HTTP traffic, and
`payments` only consumes events, so it is the service most likely to be asleep when an
order arrives.

1. A customer opens the web app; the gateway itself may be asleep (row 1).
2. The web app calls `GET /api/status`; the gateway pings every `/health` in parallel,
   which starts the sleeping services. A service that is still starting times out or fails
   and is reported as not ready; the UI shows "waking up" and asks again.
3. Placing an order sends a fire-and-forget `/health` ping to `payments`, so the order
   wakes the consumer even if the page was opened long before.
4. Until `payments` is up, `OrderPlaced` waits in the topic and the order stays
   `PENDING_PAYMENT`. Nothing is lost while the broker stays powered on.
5. The README must document the wake-up, and the cold-start procedure (SRE seat) must
   restart the environment in under 15 minutes, as the course brief requires.

Not handled in assignment 1: Aiven free Kafka powers off when idle and loses its topic
data, so an event not yet consumed is gone (gap G9). Before every demo the SRE powers the
broker on in the Aiven Console, checks the topics and places a test order.

**Hour budget.** Four services awake together burn 4 instance hours per hour, so 750 h is
about 187 hours of "everything awake" a month; if the hours run out, Render suspends all
free services until the next month. There is no keep-alive pinger. A scheduled health check
of the online environment arrives in assignment 2 and runs at most twice a day: each run
keeps four services awake at least 15 minutes, about 1 h per run, about 60 h a month.

## 4. Consistency choice per data item

| Data item | Source of truth | Consistency | What enforces it |
|---|---|---|---|
| Restaurant, menu, price | `catalog` database | Strong inside `catalog`; every other copy (order snapshot, later cache and search index) can be stale | Only `catalog` writes it; the snapshot is a deliberate copy |
| Order and its status | `orders` database | Strong inside `orders`; the payment outcome arrives eventually | Transactions; conditional status update |
| Payment authorization | `payments` database | Strong inside `payments`; at most one per order | Unique constraint on order id |
| Idempotency key and request hash | `orders` database | Strong | Unique constraint on (customer, key), same transaction as the order |
| Order status seen in the browser | `orders` database, read by polling | Eventual (as old as the polling interval) | The UI labels `PENDING_PAYMENT` as waiting, never as success |
| Events on the broker | the publishing service's database | `payments`' events: at-least-once (offset committed only after the publish). `OrderPlaced`: can be lost by the dual write (G1) and can be duplicated (row 5). | Consumer rule (§1.3); outbox in A2 |
| Cart | the browser (not shared) | Local to one tab; prices are confirmed by the quote | `POST /quotes` at checkout |
| Courier assignment (A2) | `dispatch` database | Strong inside `dispatch` | – |
| Courier location (A2) | `dispatch` | Eventual, last write wins; losing one update is acceptable | – |

## 5. CAP: which side each store takes during a partition

| Store | Setup | During a partition |
|---|---|---|
| PostgreSQL (one database per service) | Single node (course brief: "small, single node") | **Consistency.** A service that cannot reach its database refuses the request (`503`) rather than answer from a guess. A single node cannot diverge. If the three databases share one server, they share one failure domain: separate data, not separate outages. |
| Kafka-protocol broker | Redpanda single node locally; Aiven free Kafka online, assumed single node without replicas (to check) | **Consistency.** A partitioned client cannot produce or consume; producers fail after their timeout and nothing diverges. With replicas and acknowledgement from all in-sync replicas it would still refuse rather than diverge. |
| Gateway | Stateless | Nothing to keep consistent; it reports the partition as `503` or `504`. |
| Valkey cache (A2) | Single node, so the store itself cannot diverge | **Availability, chosen by the application.** When `catalog` cannot reach its database it may answer from the cached menu, which can be stale; when the cache is unreachable it reads the database. |
| OpenSearch index (A2) | Single node, no replicas (course brief), so it cannot diverge | **Availability, chosen by the application.** Search may return results that lag the database; if the index is unreachable the app falls back to the plain list from `catalog`. Never the system of record. |
