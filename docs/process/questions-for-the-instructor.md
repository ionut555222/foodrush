# Questions for the instructor

Status: open. The PM sends these and records each answer here. Until answered, the team follows the stated assumption. Related: [risks](risks.md), [roles](../team/roles.md).

| # | Question | Why it matters | Assumption until answered | Answer |
|---|---|---|---|---|
| 1 | What are the deadlines and demo dates for assignments 1 to 5 and the capstone? | Planning; risk R12 | Assignment 1 is delivered on Tuesday 5 January 2027, the date given by the PM, to be confirmed against the course calendar ([plan](plan-assignment-1.md)); later assignments in stages without dates | `TBD` |
| 2 | Do teams use a class GitHub organization or their own accounts? | Repository creation, branch protection and permissions in A1-DO-01 | The repository owner (PM) creates it on a personal account and transfers it if an organization is announced | `TBD` |
| 3 | How are the four extra seats (Backend developer, Frontend developer, QA, SRE) graded individually, given that the brief lists tasks and individual grading for the four role owners only? | Fairness and the evidence we must keep | Each extra seat's deliverables are named per assignment in the roles document and visible in git and reviews | `TBD` |
| 4 | Assignment 1 scope: the brief asks for three services, a gateway and a web UI, with at least two services online. Our understanding from the team lead was "2 ready modules and 3 to 4 as proof of concept". Which is right? | Decides whether all of `catalog`, `orders`, `payments`, gateway and web must work end to end | The brief's scope: three services, a gateway, a web UI, at least two services online | `TBD` |
| 5 | Is one code repository (monorepo) acceptable, given the brief says "create the repositories" and requires a second repository for deployment configuration from assignment 3? | Repository layout and the CI path filters | One code repository with services that deploy independently, plus `foodrush-config` from assignment 3 | `TBD` |
| 6 | Do Render, Aiven, Neon and Grafana Cloud still open accounts without a card today, and are the free limits as listed in the brief? | Hosting plan, risk R1 | The brief's default plan; the fallback ladder if a card is requested | `TBD` from the instructor. The team's own finding, 16 December 2026, from the providers' pages without signing up: no provider asks for a card (Render: implied, not stated). Limits differ from the brief: Render's 750 h are per workspace and a free workspace has one member; Aiven free Kafka allows 5 topics and loses topic data when it powers off; Grafana Cloud Free allows 3 active users a month. Details in the [stack notes](../design/stack-notes.md#7-free-tier-limits-that-shape-the-rules) |

## Open points for the team (not the instructor)

- Names of the 7 teammates and who takes which seat: `TBD`, to be filled in [roles.md](../team/roles.md).
- Meeting days and times: agreed by the teammates.
- The stack, boundaries, API, timeouts, role split and demo rotation are decided by the Project Manager; a disagreement goes through a superseding ADR, not this list.
