# FoodRush design appendix (assignment 1)

Material moved out of the [design document](design-document.md) so that it stays within the
course brief's 4 pages. Values (timeouts, error codes) and the known gaps are in the
[failure analysis](failure-analysis.md#1-values-and-rules).

## A. How the design avoids the common mistakes of assignment 1

| Mistake (course brief) | How this design avoids it |
|---|---|
| Distributed monolith (services that must be deployed together) | Each service has its own Dockerfile, image, database, OpenAPI file and CI path filter, and is deployed alone. Services share only technical helpers (`packages/service-kit`) and contracts (`packages/event-contracts`, OpenAPI files), never domain code. Contracts change backward-compatibly, so one service can change without redeploying the others ([ADR-0004](../adr/0004-one-code-repository.md)). |
| Shared database | One database and one database user per service, with rights on its own database only. No service holds another service's connection string ([ADR-0002](../adr/0002-service-boundaries-and-data-ownership.md)). |
| Chatty calls | One synchronous call between services per order: `POST /quotes` validates all items at once, not one call per item. Reading an order needs no call to `catalog` thanks to the price snapshot. The payment runs on events, not by request chaining. |
| Boundaries that follow technical layers | Services map to business capabilities (offer, order, payment, delivery, notification), each owning its data, not to "API", "logic" and "data" tiers. |
| A UI that assumes every call succeeds | Every screen has loading, empty and error states. The gateway turns timeouts and unreachable services into a JSON error with `code`, `message` and `correlationId`, which the error page shows. A sleeping service shows "waking up". Checkout keeps one `Idempotency-Key` per attempt, so a retry or double click cannot create a second order. `PENDING_PAYMENT` is shown as waiting, never as success. |

## B. Contract tests

Contract tests cover three things ([ADR-0003](../adr/0003-communication-rest-and-events.md)):

1. Each committed OpenAPI file equals the one generated from the service's Zod schemas.
2. The web client and `orders`' quote client are typed from the provider's OpenAPI file and
   must type-check against it.
3. Events validate against `packages/event-contracts` on both the producing and the
   consuming side.

## C. Technical open points

| Open point | Why it matters | Who settles it |
|---|---|---|
| Consumer retry attempts and backoff before a consumer stops (consumer rule) | Row 6 and row 8 of the failure analysis | Backend lead |
| Whether the free Aiven Kafka service is a single node without replicas | CAP notes assume it | DevOps lead, from the sign-up page |
| Whether Render accepts Blueprints and Docker deploys on the free plan | A1-DO-09 deploys from `render.yaml`; no Render page states it either way (16 December 2026) | DevOps lead |
| Whether Aiven free Kafka accepts log compaction and SASL, and its exact idle time before power-off | Assignment 2 topic design; authentication; how early the broker must be powered on before a demo | DevOps lead |
| Whether the Kafka client's admin API can create the topics in a deploy step | The deploy step that creates missing topics ([ADR-0005](../adr/0005-kafka-client-library.md) did not test it) | Backend lead |
| CORS allow rule for the production and pull-request preview origins | The gateway must allow both; values `TBD` | DevOps lead with Frontend lead |
| Whether `orders` refuses an order when the quoted total differs from the cart total the customer saw | The design lets the server's quote win | Project Manager, before A2 |

Closed on 16 December 2026 unless a row says otherwise (limits read on the providers' pages; see the
[stack notes](stack-notes.md#7-free-tier-limits-that-shape-the-rules)):

| Open point | Finding |
|---|---|
| Polling interval, and the time after which the tracking screen stops polling and says "taking longer than expected" | Decided on 19 December 2026: the web waiting rules in [section 1.3 of the failure analysis](failure-analysis.md#13-rules-the-table-relies-on); A1-BE-15 may tune them with measurements |
| Kafka client library for Node.js | `@platformatic/kafka` 2.22.0, behind one adapter in `packages/service-kit` ([ADR-0005](../adr/0005-kafka-client-library.md)) |
| Whether Render's free instances can be reached over a private network | No: free services cannot receive private-network traffic. Every service has a public URL and `POST /quotes` is reachable without the gateway until service-to-service authentication (A5) |
| Whether Render's 750 instance hours a month are per account or per service | Per workspace, shared by all its free services; a free workspace has one member. Budget in the [failure analysis](failure-analysis.md#3-the-sleeping-consumer-on-free-hosting-gap-g5) |
| Whether Render, Aiven and Neon still open accounts without a card | No provider asks for a card; for Render this is implied by its pages, not stated. Not checked by signing up |

## D. Questions for the instructor that touch the design

- The brief says "three services and a gateway, each with its own database"; this design
  keeps the gateway stateless with no database.
- Whether one code repository is acceptable
  ([ADR-0004](../adr/0004-one-code-repository.md)).

The full list is in [questions for the instructor](../process/questions-for-the-instructor.md).
