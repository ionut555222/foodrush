# Architecture decision records

An architecture decision record (ADR) is a short note that records one significant design
decision: the situation that forced it, the options that were considered, the option
chosen, and what the team accepts as a result. It lets anyone (a teammate, the instructor,
the team itself in assignment 5) see *why* the system looks the way it does, and which
alternatives were rejected on purpose.

## Rules for this repository

- The course brief asks for **at least 3 ADRs per assignment**, written by the Project
  Manager **with the owner of the role** the decision belongs to (Backend, Frontend or
  DevOps). The Project Manager decides; the role owner is consulted and named in the ADR.
  ADR-0001 to ADR-0005 were decided before any seat was filled, so they name the role owner
  who reviews them on joining instead.
- Every ADR uses [the template](template.md): context, options, decision, consequences.
  Each option states honestly what it would give and what it would cost. An option that
  the course brief itself rules out is labelled "excluded by the course brief".
- One decision per ADR, one or two pages.
- An ADR is added through a pull request, reviewed like code.
- The code follows the accepted ADRs, and the diagrams in the
  [design document](../design/design-document.md) must match both. A teammate who
  disagrees with an ADR, or whose code needs to depart from it, proposes a new ADR that
  supersedes it; nobody edits an accepted decision quietly.

## Numbering and status

- Files are named `NNNN-short-title.md` with a four-digit number, starting at `0001`.
  Numbers are never reused, even for rejected ADRs.
- Status values:
  - `Proposed`: written, waiting for the Project Manager's decision.
  - `Accepted`: decided; the code must follow it.
  - `Rejected`: considered and turned down; kept for the record.
  - `Deprecated`: no longer relevant.
  - `Superseded by ADR-NNNN`: replaced by a later decision. The old ADR keeps its text and
    gains a link to the new one; the new one links back.
- The date is written when the status changes; `TBD` until then.

## Index

| ADR | Title | Assignment | Status |
|---|---|---|---|
| [0001](0001-typescript-stack.md) | TypeScript on Node.js with Fastify, PostgreSQL and React | 1 | Accepted |
| [0002](0002-service-boundaries-and-data-ownership.md) | Five services by business capability, each owning its data | 1 | Accepted |
| [0003](0003-communication-rest-and-events.md) | REST for queries, events for the order transaction, a small custom gateway | 1 | Accepted |
| [0004](0004-one-code-repository.md) | One code repository, independently built and deployed services | 1 | Accepted |
| [0005](0005-kafka-client-library.md) | `@platformatic/kafka` as the Kafka client, behind one adapter | 1 | Accepted |
| 0006-saga-orchestration | Saga orchestration, with `orders` as orchestrator | 2 | Planned |
| 0007-cache-strategy | Cache strategy | 2 | Planned |
| 0008-search-index-content | What goes into the search index | 2 | Planned |
| 0009-kustomize-and-helm | Kustomize for our services, Helm for third-party charts | 3 | Planned |
| 0010-secrets-management | How secrets are managed | 3 | Planned |
| 0011-environment-promotion | How environments are promoted | 3 | Planned |
| 0012-observability-stack | Observability stack | 4 | Planned |
| 0013-slo-targets-and-error-budget | SLO targets and error budget | 4 | Planned |
| 0014-chaos-tooling | Chaos tooling | 4 | Planned |
| 0015-identity-provider-and-roles | Identity provider and roles | 5 | Planned |
| 0016-browser-token-handling | Token handling in the browser | 5 | Planned |
| 0017-service-to-service-authentication | Service-to-service authentication | 5 | Planned |

"Planned" ADRs are not written yet: each is written when its assignment starts. The
choices already taken for them are summarised in the [roadmap](../roadmap.md). The
brief's required topics are covered: orchestration against choreography (0006), cache
strategy (0007) and search index content (0008) in assignment 2; Helm against Kustomize
(0009), secrets (0010) and environment promotion (0011) in assignment 3. The planned numbers
moved up by one on 16 December 2026, when 0005 went to the Kafka client; planned numbers
were never files, so the shift reuses no number.
