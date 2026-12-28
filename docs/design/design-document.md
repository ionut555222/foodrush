# FoodRush design document (assignment 1)

Status: decided by the Project Manager; nothing is built yet. Timeouts, error codes and
known gaps: [failure analysis](failure-analysis.md). Common mistakes and open points:
[appendix](appendix.md). Decisions: [ADRs](../adr/README.md).

## 1. Business capabilities

Customers order from restaurants; couriers deliver (project 1 of the course brief).

| Capability | Question it answers | Service | From |
|---|---|---|---|
| Offer | What can be ordered, where, at what price? | `catalog` | A1 |
| Order | What was ordered, and what state is it in? | `orders` | A1 |
| Payment | Is the money authorized, captured or refunded? | `payments` | A1 |
| Delivery | Who brings the order, where are they, when will it arrive? | `dispatch` | A2 |
| Notification | Who must be told what happened? | `notifications` | A2 |

A stateless `gateway` is the single entry point for the React `web` application.

## 2. Service boundaries and data ownership

Boundaries follow business capabilities, not technical layers
([ADR-0002](../adr/0002-service-boundaries-and-data-ownership.md)). Each service is a
bounded context with its own language: in `catalog` a "menu item" is on offer; in `orders`
an "order item" is a committed line at a fixed price.

| Service | Owns (source of truth) | Does not own |
|---|---|---|
| `catalog` | restaurants, menu items, prices, opening hours | orders, prices already charged |
| `orders` | orders (UUID ids), order items with a price snapshot, status, the restaurant's accept/reject decision, saga state (A2) | menu data, payment details, couriers |
| `payments` | authorizations, captures, refunds, one payment per order | order contents |
| `dispatch` (A2) | couriers, assignments, latest courier location, delivery estimates | order contents, payment |
| `notifications` (A2) | notification log, delivery preferences | any business state |
| `gateway` | nothing (stateless) | – |

One PostgreSQL database and one database user per service, with rights on its own database
only; other services' data is reached only through their API or events. Each service owns
its migrations. Event schemas and topic names live in `packages/event-contracts`, a
contract, not shared logic.

**Why the restaurant's accept/reject lives in `orders`.** It is a status transition of one
order (a saga step in A2) that must stay consistent with its other statuses. `catalog`
describes what a restaurant offers, not what happened to an order.

**Why `orders` keeps a price snapshot.** At placement `orders` takes current prices from
`catalog` (`POST /quotes`) and stores them on each item, so a later price change never
alters an order and reading one needs no call to `catalog`. The browser never supplies
prices.

**Payment provider.** A stub inside `payments` with configurable delay and failure (the
brief's chaos hook). Checkout offers a succeeding or a declined test payment; no card
fields. The choice travels as `testPaymentOutcome` (`succeed` or `decline`) in
`POST /api/orders` and in `OrderPlaced`, and the stub follows it.

## 3. Context diagram

```mermaid
flowchart LR
    customer(["Customer"]) -->|"browse, order, follow status"| fr["FoodRush"]
    staff(["Restaurant staff"]) -->|"see orders (accept/reject in A2)"| fr
    courier(["Courier (A2)"]) -.->|"deliveries, location"| fr
    fr -->|"authorize test payment"| stub["Payment stub (inside payments)"]
```

## 4. Container diagram

Solid lines are assignment 1; dashed ones arrive in assignment 2.

```mermaid
flowchart TB
    web["web: React (Cloudflare Pages)"] -->|"HTTPS, CORS"| gw["gateway (stateless)"]
    gw --> cat["catalog"]
    gw --> ord["orders"]
    gw -->|"GET /health only"| pay["payments + stub"]
    ord -->|"POST /quotes"| cat
    cat --> catdb[("catalog DB")]
    ord --> orddb[("orders DB")]
    pay --> paydb[("payments DB")]
    ord -->|"OrderPlaced"| toe["orders.events"]
    toe --> pay
    pay -->|"PaymentAuthorized / PaymentDeclined"| tpe["payments.events"]
    tpe --> ord
    toe -.-> dis["dispatch (A2)"]
    toe -.-> notif["notifications (A2)"]
```

Online, services run on Render free web services and the topics on Aiven Kafka
(Redpanda locally), keyed by order id so one order's events stay in order. The gateway
strips `/api` and routes by method and path from an explicit allow list
(`GET /api/restaurants/{id}/menu` → `catalog`, `GET /api/restaurants/{id}/orders` →
`orders`); internal endpoints such as `POST /quotes` are not on it. Every service has
`GET /health` and JSON logs; the gateway creates `X-Correlation-Id` when missing, and it
travels on every call, event and log line.

## 5. Main flow of assignment 1

Status `PENDING_PAYMENT` → `PAID` or `PAYMENT_FAILED`; restaurant acceptance, couriers and
compensations come in A2. No login until A5: one seeded demo customer places all orders.

```mermaid
sequenceDiagram
    participant W as web
    participant G as gateway
    participant C as catalog
    participant O as orders
    participant K as broker
    participant P as payments
    W->>G: GET /api/status
    G->>G: ping every /health in parallel
    G-->>W: state of each service
    W->>G: browse: restaurants?cuisine=, then menu
    G->>C: forward
    C-->>G: restaurants, menu
    G-->>W: restaurants, menu
    W->>G: POST /api/orders + Idempotency-Key
    G-)P: GET /health (fire and forget, wakes payments)
    G->>O: forward
    alt key already used
        O-->>G: the first order, nothing published
    else new key
        O->>C: POST /quotes
        C-->>O: items, current prices, total
        O->>O: one transaction: order, snapshot, key, PENDING_PAYMENT
        O->>K: OrderPlaced (orders.events)
        O-->>G: 201 Created
    end
    G-->>W: order id, status
    K->>P: OrderPlaced, once per new order
    P->>P: one payment per order id, call stub
    P->>K: PaymentAuthorized or PaymentDeclined
    K->>O: payment event
    O->>O: PAID or PAYMENT_FAILED, only from PENDING_PAYMENT
    loop every 2 s until final status or 5 min
        W->>G: GET /api/orders/{id}
        G->>O: forward
        O-->>G: order, status
        G-->>W: order, status
    end
```

The web app shows "waiting for payment" while the status is `PENDING_PAYMENT`, never
success before `PAID`.

## 6. Failures, consistency and known gaps

Per-call failure behaviour, consistency per data item, CAP per store, and the known gaps of
assignment 1 with their fixes: [failure analysis](failure-analysis.md).
