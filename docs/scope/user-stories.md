# User stories and scope of assignment 1

Status: Accepted by the Project Manager. Nothing described here is built yet. The final request and response shapes belong to the OpenAPI files of each service. Design context: [design document](../design/design-document.md) and [failure analysis](../design/failure-analysis.md).

Common assumptions for all criteria:
- Assignment 1 has no login. One seeded demo customer places all orders (known limitation; object-level authorization arrives in assignment 5).
- Checkout has no card-number fields. The user picks "test payment that succeeds" or "test payment that is declined". No real payment data is ever entered.
- "Clear error" means a message in plain words plus the correlation id (`X-Correlation-Id`); never a blank page or an endless spinner. Every error body is JSON with `code`, `message` and `correlationId`.
- Timeout values, HTTP error codes and the known gaps of assignment 1 are defined once, in the first section of the [failure analysis](../design/failure-analysis.md). "Within the timeout" below means the value defined there.

## US-1: As a customer I find a restaurant

Scope in assignment 1: list of restaurants with a cuisine filter.

| # | Criterion |
|---|---|
| 1 | **Given** seeded restaurants, **when** I open the restaurant screen, **then** I see the list with name and cuisine. |
| 2 | **Given** the list, **when** I choose a cuisine, **then** only restaurants of that cuisine are shown. |
| 3 | **Given** a cuisine with no restaurant, **when** I choose it, **then** I see an empty-state message and a way to clear the filter, not an empty page. |
| 4 | **Given** the `catalog` service is stopped, **when** I open the screen, **then** the gateway answers with a clear error within its timeout and the screen shows a helpful message with the correlation id and a retry action. |
| 5 | **Given** the `catalog` service is asleep (online environment), **when** the screen loads, **then** it shows a "waking up" message while the service starts instead of an error, and the list appears once the service answers; if the service is still not ready when the wake-up window of the failure analysis ends, the screen shows the error of criterion 4. |

## US-2: As a customer I read a menu and fill a cart

Scope: menu of one restaurant; add, change quantity, remove; running total.

| # | Criterion |
|---|---|
| 1 | **Given** a restaurant, **when** I open it, **then** I see its menu items with prices. |
| 2 | **Given** a menu, **when** I add an item, change its quantity or remove it, **then** the cart and its running total update. |
| 3 | **Given** an empty cart, **when** I look at the cart, **then** I see an empty-cart message and checkout is disabled. |
| 4 | **Given** a restaurant that does not exist, **when** I open its menu, **then** I see a "not found" message, not a blank page. |
| 5 | **Given** the `catalog` service is stopped, **when** I open a menu, **then** I see the same clear error as in US-1 criterion 4 and my existing cart is kept. |

## US-3: As a customer I check out and pay

Scope: place the order once (idempotent); payment authorized asynchronously with a test payment.

| # | Criterion |
|---|---|
| 1 | **Given** a non-empty cart and "test payment that succeeds", **when** I place the order, **then** the order is created with status `PENDING_PAYMENT` and the prices are those of the `catalog` service, not those sent by the browser. |
| 2 | **Given** a placed order, **when** the payment is authorized, **then** the order status becomes `PAID`. |
| 3 | **Given** "test payment that is declined", **when** I place the order, **then** the order status becomes `PAYMENT_FAILED` and the screen says the payment was declined and that no charge was made. |
| 4 | **Given** I double-click "Place order" or the request is retried with the same `Idempotency-Key`, **when** the second request arrives, **then** the first order is returned and exactly one order and one payment exist. |
| 5 | **Given** the `catalog` service is stopped, **when** I place an order, **then** no order is created and I see a clear error within the timeout chain defined in the failure analysis. |
| 6 | **Given** the `payments` service is stopped or asleep, **when** I place an order, **then** the order is created and stays `PENDING_PAYMENT`, the screen says the payment is still pending, and the order resolves once `payments` starts and consumes the event. |
| 7 | **Given** a request with an item that is not on the menu or is unavailable, **when** I place the order, **then** it is rejected with a clear validation error and no order is created. |
| 8 | **Given** a request without an `Idempotency-Key`, or with a key already used for a different request body, **when** I place the order, **then** no new order is created and the error body says which problem it is, using the error codes in section 1.2 of the [failure analysis](../design/failure-analysis.md). |
| 9 | **Given** the broker is down, **when** I place an order, **then** the order is still created (the success code in the failure analysis) and stays `PENDING_PAYMENT`, and the status screen says the payment is pending (known gap: the event is lost, see the failure analysis). |

## US-4: As a customer I follow my order

Scope: status screen that refreshes by polling until `PAID` or `PAYMENT_FAILED`. Live updates arrive in assignment 2.

| # | Criterion |
|---|---|
| 1 | **Given** a placed order, **when** I open its status screen, **then** it shows the current status and refreshes by polling until the status is `PAID` or `PAYMENT_FAILED`, or until the polling limit of the failure analysis, then stops. |
| 2 | **Given** the status is `PENDING_PAYMENT`, **when** it stays that way longer than 30 s (the web waiting rules of the failure analysis), **then** the screen says the payment is taking longer than expected instead of showing an endless spinner; when polling stops at the limit, the screen says it stopped checking, that the order is saved and its payment still pending, and offers a "Check again" button. |
| 3 | **Given** an order id that does not exist, **when** I open the screen, **then** I see a "not found" message. |
| 4 | **Given** the `orders` service is stopped, **when** a poll fails, **then** the screen keeps the last known status, marks it as possibly outdated, shows the correlation id and retries. |
| 5 | **Given** a status is shown, **when** I look at the screen, **then** it makes clear that the status is as old as the last poll (eventual consistency). |

## US-5: As restaurant staff I see incoming orders

Scope: read-only board of the restaurant's orders. Accept and reject arrive with the saga in assignment 2.

| # | Criterion |
|---|---|
| 1 | **Given** a restaurant with orders, **when** staff open its board, **then** they see its orders with items, total and status. |
| 2 | **Given** a restaurant with no orders, **when** staff open the board, **then** they see an empty-state message. |
| 3 | **Given** a new order was placed for the restaurant, **when** the board is refreshed, **then** the order appears with its current status. |
| 4 | **Given** the `orders` service is stopped, **when** the board loads, **then** it shows a clear error with the correlation id and a retry action. |
| 5 | **Given** the board, **when** staff look at an order, **then** it offers no accept or reject action in assignment 1. |

## Scope of assignment 1

In scope:
- Services `catalog`, `orders`, `payments`, the `gateway` and the web app, running locally with `make up` and a first version online (at least two services).
- One synchronous call (`orders` to `catalog`, `POST /quotes`) and one asynchronous interaction (`OrderPlaced`, then `PaymentAuthorized` or `PaymentDeclined`).
- Stories US-1 to US-5 as limited above; health endpoints, JSON logs, correlation id, timeouts; seed data with fake restaurants, menus and one demo customer.

Out of scope, and the assignment that brings it:

| Postponed part | Assignment |
|---|---|
| Search by name and distance; dish search; search index | 2 |
| Restaurant accept and reject; courier assignment; refund and cancel compensation; saga state; `dispatch` and `notifications` services | 2 |
| Live order tracking by push, courier locations, delivery estimates | 2 |
| Cached menus and delivery estimates | 2 |
| Transactional outbox, inbox table, retries with backoff, dead letter queue | 2 |
| Kubernetes, GitOps, second repository `foodrush-config` | 3 |
| Metrics, traces, dashboards, SLOs, alerts, resilience patterns, chaos experiments | 4 |
| Login, object-level authorization, rate limiting (assignment 4 at the gateway, assignment 5 on sensitive endpoints), load test of 500 orders per minute (local only) | 5 |

The known gaps of assignment 1 are listed in the first section of the [failure analysis](../design/failure-analysis.md).

## Open points

- Final field names and error format: set by the OpenAPI files.
