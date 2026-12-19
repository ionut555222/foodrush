# Plan: assignment 1

Status: decided by the Project Manager on Wednesday 16 December 2026. Delivery is on
**Tuesday 5 January 2027**, the date given by the PM; it is still to be confirmed against the
course calendar ([question 1](questions-for-the-instructor.md)). The cards are those of the
[assignment 1 backlog](../backlog/assignment-1.md); the stages are the backlog's own
"suggested order of work".

## Milestones

| By | Milestone |
|---|---|
| Sat 19 Dec | Team invited and seats assigned (seat 6, the DevOps lead, is not yet named) |
| Mon 21 Dec | Kickoff held; every teammate has accepted the invitation and run Getting started; stage 1 cards started |
| Tue 22 Dec | Stage 1 done: `main` protected, with the minimal lint workflow as its required check; repository template with Makefile, CI file and pull request template; secrets rule in place; event contracts and OpenAPI files merged; shared library with logging, correlation id, HTTP client and health convention |
| Thu 24 Dec | Checkpoint: the Kafka adapter of A1-SRE-01 merged; `make up` starts the databases, the broker and every service answering `/health`; the pipeline runs lint and unit tests |
| Mon 28 Dec | Stage 2 done: the main flow works locally; acceptance checks 1 to 3 pass locally |
| Wed 30 Dec | Online: the services and the UI deployed; acceptance check 4; wake-up steps written |
| Sat 2 Jan | Code freeze: fixes only. First demo rehearsal |
| Sun 3 Jan | Evidence collected, documents final, second rehearsal |
| Mon 4 Jan | Buffer |
| Tue 5 Jan | Delivery |

Stages overlap: a card starts as soon as the cards it depends on are merged, and the dates
above are the latest finish. The stage-3 cards A1-DO-08 and A1-DO-09 start as soon as their
dependencies allow, not on 28 December. No work is planned on 25, 26 and 31 December and on
1 January.

Cards the backlog lists in no stage are placed by their dependencies: A1-PM-03 (a planning
meeting before stage 2 starts) is in stage 1.

## Critical path: the four cards that start first

1. **A1-DO-01** Repository, branch protection, template, CODEOWNERS. Every other card ends in
   a pull request against the protected `main`. It brings the minimal workflow
   (`pnpm install --frozen-lockfile` and `pnpm lint`) that branch protection requires as its
   green check; A1-DO-05 later extends it.
2. **A1-DO-02** Repository template and Makefile. `make up`, the web scaffold, the shared
   library and the Dockerfiles all depend on it.
3. **A1-BE-01** Event contracts and topics. `orders` and `payments`, the two large backend
   cards, both depend on it.
4. **A1-SRE-01** Shared library and conventions. It now holds the Kafka adapter, the riskiest
   code of the assignment. `orders` (A1-BE-04, A1-BE-07) and `payments` (A1-BE-06) cannot
   finish without it, even though their Depends-on cells do not list it, and the Aiven check
   of A1-DO-08 also waits for it. The Backend lead pairs with the SRE on the adapter, using
   the settings of [ADR-0005](../adr/0005-kafka-client-library.md).

## Must and Can slip

- **Must**: an acceptance check, the hosted milestone, or a deliverable the course brief
  names for assignment 1 depends on the card. When in doubt, a card is Must.
- **Can slip**: the assignment still passes without the card.

Totals: 61 Must, 2 Can slip. Scope has almost no slack, because the brief requires nearly
every card. The lever is time: start on 21 December, hold the checkpoints, and report a late
Must card to the PM the same day.

**Cut rule.** A Can-slip card that is not In review by its cut date is moved to assignment 2
on the board; it keeps its id and stays listed in the backlog. A1-QA-03 (stage 2) is cut on
Monday 28 December; A1-BE-15 (stage 3) on Saturday 2 January.

| Card | Title | Stage | Mark | What is lost if it slips |
|---|---|---|---|---|
| A1-PM-01 | User stories with acceptance criteria | 1 | Must | |
| A1-PM-02 | Backlog and board | 1 | Must | |
| A1-PM-03 | Planning meetings | 1 | Must | |
| A1-PM-04 | Design document (max 4 pages) | 1 | Must | |
| A1-PM-05 | Failure analysis table | 1 | Must | |
| A1-PM-06 | Three ADRs | 1 | Must | |
| A1-PM-07 | Demo script | 3 | Must | |
| A1-PM-08 | Definition of done | 1 | Must | |
| A1-PM-09 | Risk list and questions for the instructor | 1 | Must | |
| A1-PM-10 | README that runs the project | 3 | Must | |
| A1-PM-11 | Peer reviews | 3 | Must | |
| A1-BE-01 | Event contracts and topics | 1 | Must | |
| A1-BE-02 | `catalog` service | 2 | Must | |
| A1-BE-03 | `catalog` seed data | 2 | Must | |
| A1-BE-04 | `orders` service | 2 | Must | |
| A1-BE-05 | Synchronous call `orders` to `catalog` | 2 | Must | |
| A1-BE-06 | `payments` service | 2 | Must | |
| A1-BE-07 | `orders` consumes payment events | 2 | Must | |
| A1-BE-08 | `gateway` | 2 | Must | |
| A1-BE-09 | OpenAPI file per service, schemas first | 1 | Must | |
| A1-BE-16 | OpenAPI file matches the implementation | 2 | Must | |
| A1-BE-10 | Own database per service | 2 | Must | |
| A1-BE-11 | Apply the shared conventions | 2 | Must | |
| A1-BE-12 | `orders` seed data | 2 | Must | |
| A1-BE-13 | Unit tests per service | 2 | Must | |
| A1-BE-14 | Gateway CORS | 2 | Must | |
| A1-BE-15 | Measure and tune the timeouts | 3 | Can slip | The timeout values stay as designed in the failure analysis, unconfirmed by local measurements. Cut on 2 January |
| A1-FE-01 | Web application scaffold and API base URL | 2 | Must | |
| A1-FE-02 | Generated API client | 2 | Must | |
| A1-FE-03 | Restaurant search screen | 2 | Must | |
| A1-FE-04 | Menu and cart screen | 2 | Must | |
| A1-FE-05 | Checkout screen | 2 | Must | |
| A1-FE-06 | Order tracking screen | 2 | Must | |
| A1-FE-07 | Restaurant order board | 2 | Must | |
| A1-FE-08 | Loading, empty and error states | 2 | Must | |
| A1-FE-09 | Correlation id on error pages | 2 | Must | |
| A1-FE-10 | "Waking up" handling | 3 | Must | |
| A1-FE-11 | UI deployment with previews | 3 | Must | |
| A1-DO-01 | Repository, branch protection, template, CODEOWNERS | 1 | Must | |
| A1-DO-02 | Repository template and Makefile | 1 | Must | |
| A1-DO-03 | Dockerfiles | 2 | Must | |
| A1-DO-04 | Docker Compose with seed data | 2 | Must | |
| A1-DO-05 | CI pipeline: lint, unit tests, image build | 2 | Must | |
| A1-DO-06 | CI job: contract tests | 2 | Must | |
| A1-DO-07 | CI job: Compose smoke test | 2 | Must | |
| A1-DO-08 | Online databases and broker | 3 | Must | |
| A1-DO-09 | Online services on Render | 3 | Must | |
| A1-DO-10 | Online UI connected to online gateway | 3 | Must | |
| A1-DO-11 | Secrets handling | 1 | Must | |
| A1-DO-12 | Free-tier usage check | 3 | Must | |
| A1-QA-01 | Contract-test harness | 2 | Must | |
| A1-QA-02 | Evidence folder for the acceptance checks | 3 | Must | |
| A1-QA-03 | Review of unit tests | 2 | Can slip | A second review of unhappy-path tests; A1-BE-13 already has QA review the tests. Cut on 28 December |
| A1-SRE-01 | Shared library and conventions | 1 | Must | |
| A1-SRE-02 | Health convention | 1 | Must | |
| A1-SRE-03 | Cold-start and wake-up documentation | 3 | Must | |
| A1-SRE-04 | Timeout chain verified | 2 | Must | |
| A1-MS-01 | Hosted milestone | 3 | Must | |
| A1-AC-01 | Check 1, local: `make up` | 2 | Must | |
| A1-AC-05 | Check 1, online: the URL works | 3 | Must | |
| A1-AC-02 | Check 2: stop one service | 2 | Must | |
| A1-AC-03 | Check 3: change an OpenAPI field | 2 | Must | |
| A1-AC-04 | Check 4: connection strings | 3 | Must | |

Not a card, and Can slip: if time allows, the SRE rehearses re-creating the online
environment in their own free accounts, to reduce the single-owner risk (R18 in the
[risk list](risks.md)).
