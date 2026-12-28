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
  The order-status poll and `GET /api/status` are exempt: their retry is switched off and
  they follow only the intervals of the two rules below.
  Retries with backoff and jitter, and a circuit breaker, arrive in assignment 4, only for
  idempotent calls.
- **Web waiting rules (order status).** The status screen polls `GET /api/orders/{id}`
  every 2 s; the next poll starts after the previous answer, so polls never overlap. After
  30 s in `PENDING_PAYMENT` the screen says the payment is taking longer than expected,
  shows the order id and the correlation id, and polls every 10 s. 5 minutes after the
  screen opened, polling stops: the screen says it stopped checking, that the order is
  saved and its payment still pending, and offers a "Check again" button that sends one
  request per click; a final status is shown, otherwise the screen stays stopped. A failed
  poll (`503`, `504` or the web timeout) keeps the last known status with "reconnecting…"
  and polling continues at the same interval; it counts toward the same 5 minutes. A final
  status (`PAID`, `PAYMENT_FAILED`) always stops polling, and the screen never shows
  success before `PAID`. These are starting values; A1-BE-15 may tune them with
  measurements.
- **Wake-up window (web).** The web app has a wake-up window, set by the environment
  setting `VITE_WAKE_UP_SECONDS`: 0 locally, where nothing sleeps, so a service that does
  not answer is an error at once; 90 online, because a sleeping Render service takes about
  a minute to wake (as of 16 December 2026; the SRE re-measures it in A1-SRE-03 and adjusts
  the value). A service counts as waking from the first moment it is reported not ready,
  or the gateway itself does not answer within the web timeout, for at most the window.
  During it the UI shows "waking up", names what it waits for, and asks `GET /api/status`
  again every 5 s. The web app asks `/api/status` this way on load and again after any
  `503` or `504`. When every service is ready the banner goes and the screen loads its
  data. When the window ends with a service still not ready, the banner becomes the error
  state: which service is unavailable, the correlation id of the last status call, and a
  "Try again" button that starts a new window.
- **Idempotent order placement.** The web app creates one `Idempotency-Key` per checkout
  attempt and reuses it for every resend. `orders` looks up (customer, key) first: found
  with the same request hash → return the first order; found with a different hash →
  `409`. Otherwise it calls `POST /quotes`, then inserts the order (UUID id), its items, the
  key and the request hash in **one transaction** under a unique constraint on
  (customer, key). If two requests with the same key race, PostgreSQL makes the second
  insert wait for the first transaction and then fail on the constraint; `orders` then
  reads the stored row and compares the request hash again: same hash → the first order;
  different hash → `409`. A failed quote stores nothing, so the same key can be retried.
- **Consumer rule (Kafka).** A consumer never commits an offset past a message it failed to
  process or whose resulting event it failed to publish. On failure it retries the same
  message in place with bounded backoff (5 attempts in all, waiting 200, 400, 800 and
  1600 ms between them, about 3 s; starting values); if it still fails, it stops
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
  publish the outcome, then commit the offset. `PaymentDeclined` carries a reason:
  `DECLINED` (the stub said no), `PROVIDER_TIMEOUT` (no answer within the timeout) or
  `PROVIDER_ERROR` (the call failed).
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
| G9 | **An event lost by a broker power-off.** Aiven free Kafka powers off when idle and loses its topic data (as of 16 December 2026). An `OrderPlaced` or payment event not yet consumed is gone, and its order stays `PENDING_PAYMENT` with no automatic recovery; a lost payment event leaves a decided payment beside it. | Outbox and re-publish from the database | A2 |

## 2. Failure table

| # | Call | On timeout | On duplicate delivery | On partial failure | What the user sees |
|---|---|---|---|---|---|
| 1 | web → gateway (any request, including a cold start) | Web aborts (§1.1). A sleeping gateway on Render can exceed this. `GET` is retried by the client; `POST` is not. | Harmless: `GET`s read only; a resent `POST /api/orders` carries the same `Idempotency-Key`. | Gateway awake but a service asleep: the gateway answers `504` or `503` before the web's own timeout. | On load, `GET /api/status` drives a "waking up" banner within the wake-up window (§1.3); when the window ends with a service still not ready, it becomes the error state with "Try again". Other failures: a message, a "try again" button and the correlation id, never a blank page. |
| 2 | gateway → `catalog` (`GET` restaurants, menu) | `504`. Safe to retry: read only. | Harmless (read only). | `catalog` up but its database unreachable: `catalog` answers `503` (it refuses rather than guess); the gateway passes it through. | Error state on that screen with retry and correlation id. An empty list is an empty state, not an error. The cart, held in the browser, survives. |
| 3 | gateway → `orders` (`POST /api/orders`) | `504`, **but the order may already be committed**. The gateway does not retry. | Same (customer, key) and body → the first order; same key, different body → `409`. Both hold even under concurrency: the unique constraint blocks a second row, and the losing request re-reads the stored row and compares the request hash (§1.3). | `orders` commits, then the response is lost: the client cannot tell. Resending with the same key returns the stored order, so the outcome becomes known. | "We could not confirm your order." "Check again" resends with the same key and opens the order if it exists. A double click never creates two orders. |
| 4 | `orders` → `catalog` (`POST /quotes`) | `orders` answers `503` (code `CATALOG_UNAVAILABLE`); nothing stored. Safe to retry: the quote reads only, `POST` just carries the item list. | Harmless: no state changes in `catalog`. | Some items unknown or unavailable, or the restaurant closed: `catalog` says which; `orders` answers `422` and stores nothing. | `503`: "prices could not be confirmed, your order was not placed, try again". `422`: the cart marks the items to change. |
| 5 | `orders` → broker (publish `OrderPlaced`) | The order is already committed; the failure is logged with order id and correlation id and `orders` still answers `201`. The order stays `PENDING_PAYMENT` (gap G1). | A producer retry after a lost broker acknowledgement, or a publish that timed out but was delivered, writes `OrderPlaced` twice. The unique constraint on order id in `payments` absorbs it. (A client resend does not republish: it returns the stored order.) | A crash between the commit and the publish loses the event (G1). | "Waiting for payment" that does not end. The web waiting rules (§1.3) apply: the screen says the payment is taking longer than expected, with the order id and correlation id, then stops checking and offers "Check again". |
| 6 | broker → `payments` (consume `OrderPlaced`) | `payments` slow, crashed or asleep: the event waits in `orders.events` while the broker stays on (Aiven free loses its topic data when it powers off, gap G9) and is read from the last committed offset; a new consumer group starts from `earliest`. | Redelivery after a crash before the offset commit: the existing payment row is reused; a final outcome is republished without calling the stub. | Processing or publishing fails: the consumer rule (§1.3) applies: retry in place, then stop and report unhealthy; the offset is not moved past the message (G3). | "Waiting for payment" lasts longer; if `payments` was asleep, the "waking up" banner explains why. |
| 7 | `payments` → payment provider stub (authorize) | Payment stored `DECLINED` with reason `PROVIDER_TIMEOUT`, `PaymentDeclined` published (fail closed, G4). | The stub is called twice only if `payments` crashed after the call and before storing the result. Harmless for the stub; a real provider would get the order id as its idempotency key. | Stub configured to fail or be slow (the chaos hook) → `PaymentDeclined`. The payment row is either `PENDING` (redelivery finishes it) or final, never half-written. | "Payment failed" with a button that starts a **new** checkout attempt with a new key. |
| 8 | `payments` → broker → `orders` (`PaymentAuthorized` / `PaymentDeclined`) | Publish fails or times out: by the consumer rule (§1.3) `payments` retries the publish in place, then stops and reports unhealthy without committing the `OrderPlaced` offset. After restart the message is read again and the stored outcome is republished. `orders` asleep or down: the event waits in `payments.events`. | `orders`' conditional update changes zero rows; the duplicate is logged and its offset committed. | Crash in `orders` after the update and before the offset commit: redelivery, zero rows changed. An event for an unknown order id fails processing and falls under the consumer rule (it cannot happen unless data was lost: the order is committed before `OrderPlaced`). | Status turns `PAID` or `PAYMENT_FAILED` on the next poll. |
| 9 | web → gateway → `orders` (`GET /api/orders/{id}` polling) | `504`. Safe to retry: read only. | Harmless (read only). | `orders` down or its database unreachable → `503`. Polling continues at the same interval (web waiting rules, §1.3). | Last known status stays on screen with a "reconnecting…" marker; polling stops at the limit of the web waiting rules with "Check again". Never shows success before `PAID`. |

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
   and is reported as not ready; the UI shows "waking up" and asks again within the wake-up
   window (§1.3), then shows the error state with "Try again".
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
| Order and its status | `orders` database | Strong inside `orders`; the payment outcome arrives eventually, or never if its event is lost (G1, G9) | Transactions; conditional status update |
| Payment authorization | `payments` database | Strong inside `payments`; at most one per order | Unique constraint on order id |
| Idempotency key and request hash | `orders` database | Strong | Unique constraint on (customer, key), same transaction as the order |
| Order status seen in the browser | `orders` database, read by polling | Eventual (as old as the polling interval) | The UI labels `PENDING_PAYMENT` as waiting, never as success |
| Events on the broker | the publishing service's database | Eventual between `orders` and `payments`. Each is strong inside its own database and learns of the other only through events, so the order status and the payment converge when the event is consumed. In assignment 1 they can stay apart for good: a lost `OrderPlaced` (G1, G9) leaves an order `PENDING_PAYMENT` with no payment; a payment event lost by a broker power-off (G9) leaves a decided payment and an order still `PENDING_PAYMENT`. Nothing reconciles them until the outbox and re-publish of assignment 2. No money moves: the provider is a stub. | Consumer rule (§1.3); outbox and re-publish in A2 |
| Cart | the browser (not shared) | Local to one tab; prices are confirmed by the quote | `POST /quotes` at checkout |
| Courier assignment (A2) | `dispatch` database | Strong inside `dispatch` | – |
| Courier location (A2) | `dispatch` | Eventual, last write wins; losing one update is acceptable | – |

**Delivery guarantees (a separate matter from consistency).** `payments`' events are
at-least-once: the offset is committed only after the publish. `OrderPlaced` is
at-most-once because of the dual write (G1), and a producer retry can also duplicate it
(row 5). Consumers absorb duplicates by state checks (G2).

## 5. CAP: which side each store takes during a partition

| Store | Setup | During a partition |
|---|---|---|
| PostgreSQL (one database per service) | Single node (course brief: "small, single node") | **Consistency.** A service that cannot reach its database refuses the request (`503`) rather than answer from a guess. A single node cannot diverge. If the three databases share one server, they share one failure domain: separate data, not separate outages. |
| Kafka-protocol broker | Redpanda single node locally; Aiven free Kafka online, assumed single node without replicas (to check) | **Consistency.** A partitioned client cannot produce or consume; producers fail after their timeout and nothing diverges. With replicas and acknowledgement from all in-sync replicas it would still refuse rather than diverge. |
| Gateway | Stateless | Nothing to keep consistent; it reports the partition as `503` or `504`. |
| Valkey cache (A2) | Single node, so the store itself cannot diverge | **Availability, chosen by the application.** When `catalog` cannot reach its database it may answer from the cached menu, which can be stale; when the cache is unreachable it reads the database. |
| OpenSearch index (A2) | Single node, no replicas (course brief), so it cannot diverge | **Availability, chosen by the application.** Search may return results that lag the database; if the index is unreachable the app falls back to the plain list from `catalog`. Never the system of record. |
