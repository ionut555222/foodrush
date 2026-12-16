# Definition of done

Status: Accepted by the Project Manager, who owns it. It applies to every assignment. An assignment is done only when every item of the common checklist and of its own section is true and the evidence is saved. "Almost" does not count.

## How the brief scores an assignment

| Part | Share | What this document does about it |
|---|---|---|
| Works | 50% | The acceptance checks pass locally from the README and online at the public URL. A project whose main flow does not start from the README gets at most 50% of that assignment (course brief). |
| Design quality | 25% | Decisions are ADRs with alternatives; diagrams match the code. |
| Evidence | 15% | Numbers, screenshots, test output and dashboards support every claim. |
| Engineering hygiene | 10% | Green pipeline, small reviewed pull requests, no secrets, a readable README. |

If the online environment is down because of a free-tier limit outside the team's control, the online part is not penalized when the team documented what happened and shows the local environment (course brief).

## Common checklist (every assignment)

| # | Item | Checked how | Score part |
|---|---|---|---|
| 1 | Works from the README: on a clean clone, `make up` leads to a working main flow | A teammate who did not write the README follows it, with no help | Works |
| 2 | Pipeline green on `main` | The latest `main` run is green; no run on `main` has been red for more than 2 days | Hygiene |
| 3 | Tests exist for new behaviour and pass; `make test` passes | Test output saved | Works, evidence |
| 4 | Docs updated: README, design document, failure analysis where flows changed | Pull request diff | Design |
| 5 | At least 3 ADRs for the assignment, each with context, options, decision, consequences | [ADR index](../adr/README.md) | Design |
| 6 | Diagrams match the code | A reviewer compares each diagram with the code or configuration | Design |
| 7 | Every pull request was reviewed by another student and by the role owner of its area, or by the owner's attached seat when the owner is the author | Pull request history | Hygiene |
| 8 | No secrets, no real personal data, no real payment data in the repository or its history | Review of the diff; secret scanning once it exists | Hygiene |
| 9 | The acceptance checks of the assignment were rehearsed and the evidence is saved under `docs/evidence/assignment-N/` (command output, screenshots, run links) | Folder exists and each check has an entry | Evidence |
| 10 | Hosted milestone reachable, or the outage documented (what happened, what was tried, screenshot of the platform notice) | Public URL opened from outside the team's network | Works |
| 11 | Every claim in documents has a test, a dashboard or a log behind it; unfinished work is described as planned | PM reads the claims against the evidence | Evidence |
| 12 | Peer reviews submitted by all 8 students | Board confirmation | Individual part |
| 13 | Demo rehearsed in 10 minutes with the planned lead; every student can explain their own commits | Rehearsal note in the evidence folder | Individual part |
| 14 | Each backlog card is Done only with its acceptance criterion checked | Board | Hygiene |

## Assignment-specific checks

These come from the course brief's hosted milestones and acceptance checks. They are added to the common checklist.

### Assignment 1: foundations and microservices

- Hosted milestone: a public URL where a user can complete the main flow, with at least two services running online; if it sleeps, the README explains how to wake it.
- `make up` leads to a working main flow locally, and the online URL works.
- Stop one service: the gateway returns a clear error within the defined timeout, and the UI shows a helpful message, not a blank page.
- Change a field in one OpenAPI file: the contract test in CI fails.
- No service reads another service's database (connection strings checked).
- Design document of at most 4 pages and failure analysis table are present; 3 ADRs; demo script.

### Assignment 2: data consistency, messaging, caching and search

- Hosted milestone: the online environment runs the saga with Aiven Kafka and PostgreSQL, the cache on Valkey or Upstash, and the search on Aiven OpenSearch, within the free limits (small messages, low message rate).
- Kill the consumer in the middle of a saga and restart it: the saga completes, with no duplicate effects.
- Send the same message twice: one effect only.
- Force a failing step: compensation runs, the final state is consistent, and the UI shows it.
- Flush the cache under a small local load: no stampede on the database, numbers shown.
- Delete the search index and replay events: the index is rebuilt and the results match the database.
- A demo at the end of each of the three milestones (A messaging and saga, B CQRS and caching, C search); consistency report.

### Assignment 3: containers, Kubernetes, CI/CD, IaC and GitOps

- Hosted milestone: the online environment is updated only by the pipeline (a merge to `main` deploys), and the UI shows the deployed version; the local cluster shows the full GitOps flow with two environments.
- Delete the local cluster and recreate it from code: the system comes back by itself from Git.
- Change a value by hand with `kubectl`: the GitOps tool reverts it.
- Deploy a version that fails its readiness probe: the rollout stalls, users are not affected, and a revert commit restores the good state.
- Kill a pod: Kubernetes replaces it. Apply a small load: the autoscaler adds pods.
- A merge to `main` changes the online version, and the version label in the UI shows it.
- A second repository holds the deployment configuration; no plain-text secret in either repository.

### Assignment 4: observability, SRE practices, resilience and chaos

- Hosted milestone: dashboards for the online environment on Grafana Cloud, an alert that really fires (a controlled test), and the status page published with the UI.
- Any request: its logs, trace and metrics can be found and linked within a minute.
- Inject latency in one dependency: the circuit breaker opens, the UI degrades gracefully, and the burn of the error budget is visible on a dashboard.
- Stop the broker for two minutes and start it again: no message is lost, consumer lag returns to normal, recovery time reported.
- Every alert has a runbook. The postmortem has action items with owners and dates.
- Each chaos experiment has a written hypothesis before it runs; chaos runs locally only.

### Assignment 5: security, scaling, cost and the capstone

- Hosted milestone: the online environment runs the final release with login, security headers and dashboards; a tagged release is deployed by the pipeline in front of the instructor.
- A request without a valid token, or with another user's token, is rejected, and a test for it runs in CI.
- A pull request that adds a fake secret or a vulnerable image is blocked.
- A pod that tries to run as root, or a call to a forbidden service, is denied.
- The load test is repeatable with one command and the instructor can reproduce the numbers within a reasonable margin (local only; percentiles, not averages).
- The demo starts from a clean state with no manual steps.
- Capstone: 20 minute talk and demo, 10 minutes of questions, all roles speak and every student can answer questions on their part; final report of 6 to 8 pages with the honest list of limitations and the free-tier usage table.
