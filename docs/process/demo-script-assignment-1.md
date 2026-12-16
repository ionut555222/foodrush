# Demo script: assignment 1

Status: Accepted by the Project Manager; to be rehearsed. Nothing here has been run yet. Length: 10 minutes live. Lead: Backend developer (seat 3), per the [demo-lead rotation](../team/roles.md). All four roles speak. Seat numbers: 1 PM, 2 Backend lead, 3 Backend developer, 4 Frontend lead, 5 Frontend developer, 6 DevOps lead, 7 QA, 8 SRE.

Command names below use only what the course brief requires (`make up`, `make test`) and Docker Compose; other commands are `TBD` until they exist.

## Time boxes

| Step | Time | Box | Speaker | What happens | Proves |
|---|---|---|---|---|---|
| 1 | 0:00 | 0:45 | 3 (lead) | Say what FoodRush is and show the container diagram from the [design document](../design/design-document.md): `catalog`, `orders`, `payments`, gateway, web, one database per service, one broker. The system was started before the demo and is already running | Design matches code |
| 2 | 0:45 | 0:30 | 6 | Show every container healthy, say that `make up` was run on a clean clone in rehearsal (evidence saved), and mention the pipeline is green | Acceptance check 1 (local) |
| 3 | 1:15 | 2:00 | 4 and 5 | Main flow in the browser: filter restaurants by cuisine, open a menu, fill the cart, check out with the succeeding test payment, watch the order go from `PENDING_PAYMENT` to `PAID`, then show the restaurant board with the order | US-1 to US-5 |
| 4 | 3:15 | 1:00 | 5, then 2 | Declined test payment ends `PAYMENT_FAILED`; double click on "Place order" yields one order; 2 shows the one row in the `orders` database and the one payment | US-3 unhappy paths |
| 5 | 4:15 | 1:00 | 8 | Stop one service (`catalog`) with Docker Compose; the UI shows its helpful message with a correlation id; 8 finds the same id in the gateway log and shows the error arrived within the gateway timeout defined in the [failure analysis](../design/failure-analysis.md); restart the service | Acceptance check 2 |
| 6 | 5:15 | 1:00 | 7 | Show the prepared pull request that changes one field in one OpenAPI file: the contract-test job in CI is red; show `make test` failing for the same reason | Acceptance check 3 |
| 7 | 6:15 | 0:45 | 6, with 2 or 3 | Show host, database and user of each service's connection string, password masked: each uses its own database and user, none points at another service's database | Acceptance check 4 |
| 8 | 7:00 | 1:30 | 4 and 6 | Open the online URL: wake-up message, then the same main flow online; 6 shows the two or more services running online; mention that services sleep when idle and where the README explains waking | Acceptance check 1 (online), hosted milestone |
| 9 | 8:30 | 0:30 | 1 | Close: the ADRs, the failure analysis, the known gaps of assignment 1 (listed in the [failure analysis](../design/failure-analysis.md)) and what assignment 2 fixes | Honest limits |
| | 9:00 | 1:00 | all | Buffer for overrun and the instructor's questions | |

Total planned: 9 minutes plus a 1 minute buffer. Rehearsal timings are saved under `docs/evidence/assignment-1/` and the boxes adjusted.

## Preparation checklist

- [ ] Rehearsal: fresh clone of `main` in an empty folder, no leftover containers or volumes, `make up` run and its start time measured (`TBD`); output saved under `docs/evidence/assignment-1/`.
- [ ] Before the demo: the system is started with `make up` and the main flow was tried once.
- [ ] Browser windows ready: local UI, online UI, GitHub pull requests page, CI run list. Seed data visible.
- [ ] Broker powered on by the SRE (8) in the Aiven Console before waking anything else: the free Kafka powers off when idle and loses its topic data. The SRE checks that `orders.events` and `payments.events` exist.
- [ ] Online environment woken with the README procedure at least `TBD` minutes before the demo (a sleeping Render service takes about a minute to wake), and a test order placed online to confirm.
- [ ] Prepared pull request with the one-field OpenAPI change and its red CI run.
- [ ] Terminal ready to stop and restart one service and to show the masked connection strings.
- [ ] Failure analysis table and ADR index open in tabs.
- [ ] Screenshots and a recorded run of the main flow saved as backup.
- [ ] Every speaker knows their step; every student can explain their own commits and the whole flow.
- [ ] No secrets visible on screen: terminals and environment pages checked before sharing the screen.

## Fallback

| Situation | Action |
|---|---|
| Online environment asleep | Follow the README wake-up steps while steps 1 to 7 run; return to step 8 and say that waking takes time (measured value `TBD`) |
| Online broker powered off | The SRE powers it on in the Aiven Console and checks the topics; say that orders placed before the power-off stay `PENDING_PAYMENT` (gap G9 in the [failure analysis](../design/failure-analysis.md)) and place a new order |
| Online environment down | Say what happened, show the platform notice or logs, show the saved screenshots and recorded run, and run the main flow locally again. If caused by a free-tier limit outside the team's control and documented, the course brief does not penalize the online part |
| Local system not running | Use the second prepared machine; if that fails, show the recorded run and the green pipeline, and say so |
| CI slow | Show the already failed run of the prepared pull request |
| Overrun | Drop the second half of step 4 and step 9 detail first; never drop an acceptance check |
