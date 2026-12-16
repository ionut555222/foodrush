# FoodRush

FoodRush is a food-delivery platform built as microservices by a team of 8 students for a university course (project 1 of the course brief). Customers order from restaurants and couriers deliver. The brief's hooks: the services catalog, orders, payments, dispatch and notifications, a saga for placing an order (with refund and cancel as compensation), cached menus and delivery estimates, searched restaurants and dishes, and events for order status and courier locations.

**Status: design phase. There is no runnable code yet. `make up` is a deliverable of assignment 1.** The architecture and scope decisions are accepted by the Project Manager; the teammates build the code with AI assistance and push it through pull requests. Assignment 1 is the current work, due on Tuesday 5 January 2027 (the date given by the Project Manager, still to be confirmed against the course calendar); [docs/process/plan-assignment-1.md](docs/process/plan-assignment-1.md) holds its dates and [docs/roadmap.md](docs/roadmap.md) shows what follows. Every statement in this repository about behaviour is a plan until the evidence for it is saved under `docs/evidence/assignment-N/`.

## Stack

Accepted by the Project Manager. The reasoning and the rejected alternatives are in [docs/adr/0001-typescript-stack.md](docs/adr/0001-typescript-stack.md); all decisions are indexed in [docs/adr/README.md](docs/adr/README.md). A teammate who disagrees proposes a new ADR that supersedes the old one.

| Area | Choice |
|---|---|
| Language and runtime | TypeScript on Node.js 24 (exactly 24.18.0) in every service, run with Node's type stripping, no build step |
| Services | Fastify, Zod schemas, OpenAPI file generated from them and committed |
| Database | PostgreSQL, one database and one database user per service, migrations with Drizzle |
| Messaging | Kafka protocol: Redpanda locally, Aiven free Apache Kafka online; client `@platformatic/kafka` behind one adapter ([ADR-0005](docs/adr/0005-kafka-client-library.md)) |
| Web | React, Vite, TanStack Query, React Router; API client generated from the OpenAPI files |
| Tests | Vitest; three-part contract tests (see [docs/design/appendix.md](docs/design/appendix.md), section B) |
| Tooling | pnpm 11 workspaces with one version catalog, Biome (lint and format), Docker, Docker Compose, GNU Make; versions and rules in [docs/design/stack-notes.md](docs/design/stack-notes.md) |
| CI and registry | GitHub Actions, GitHub Container Registry |
| Hosting (course default plan) | Cloudflare Pages (web), Render free web services (one workspace), Neon free PostgreSQL (one project, three databases), Aiven free Kafka; limits as of 16 December 2026 in [stack notes](docs/design/stack-notes.md#7-free-tier-limits-that-shape-the-rules) |

## Planned repository layout

```
services/catalog  services/orders  services/payments  services/gateway
services/dispatch  services/notifications     (dispatch and notifications: assignment 2)
web/                                          (React application)
packages/service-kit/                         (logging, correlation id, HTTP client with timeout, Kafka adapter)
packages/event-contracts/                     (event schemas and topic names, a contract like an OpenAPI file)
docs/                                         (design, ADRs, scope, backlog, process, team)
docker-compose.yml  Makefile  render.yaml
```

From assignment 3 a second repository, `foodrush-config`, will hold the deployment configuration.

## Documents

| Document | Purpose |
|---|---|
| [docs/design/design-document.md](docs/design/design-document.md) | Capabilities, service boundaries, diagrams, main flow |
| [docs/design/failure-analysis.md](docs/design/failure-analysis.md) | Timeouts, error codes, known gaps of assignment 1, failure analysis table, consistency and CAP choices |
| [docs/design/appendix.md](docs/design/appendix.md) | Common-mistakes mapping and technical open points |
| [docs/design/stack-notes.md](docs/design/stack-notes.md) | Pinned versions, TypeScript and dependency rules, traps with their exact errors, free-tier limits |
| [docs/roadmap.md](docs/roadmap.md) | One-page overview of assignments 2 to 5 |
| [AGENTS.md](AGENTS.md) | Rules for the teammates' AI coding assistants |
| [docs/adr/README.md](docs/adr/README.md) | Index of architecture decision records |
| [docs/scope/user-stories.md](docs/scope/user-stories.md) | User stories with acceptance criteria, scope of assignment 1 |
| [docs/backlog/assignment-1.md](docs/backlog/assignment-1.md) | Assignment 1 backlog, order of work, board set-up |
| [docs/process/plan-assignment-1.md](docs/process/plan-assignment-1.md) | Assignment 1 dates, critical path, Must and Can-slip cards |
| [docs/team/roles.md](docs/team/roles.md) | The 8 seats, ownership, reviews, demo-lead rotation |
| [docs/process/definition-of-done.md](docs/process/definition-of-done.md) | Definition of done for every assignment |
| [docs/process/working-agreement.md](docs/process/working-agreement.md) | How the team works |
| [docs/process/demo-script-assignment-1.md](docs/process/demo-script-assignment-1.md) | 10 minute demo script |
| [docs/process/risks.md](docs/process/risks.md) | Risk list |
| [docs/process/questions-for-the-instructor.md](docs/process/questions-for-the-instructor.md) | Open questions and working assumptions |

## Getting started

Prerequisites:

- Node.js 24.18.0 exactly (the version in [.node-version](.node-version) and [.nvmrc](.nvmrc)). Install it with `nvm install 24.18.0 && nvm use 24.18.0`, or with fnm, mise or asdf, which read `.node-version`. pnpm 11 crashes on Node 20, and Node 25 does not work: `engines` refuses it and it ships no corepack.
- Docker with Docker Compose, and GNU Make (needed from `make up` on).
- Windows: work inside WSL2. Nothing was tested natively on Windows.

Then, in the cloned repository:

```
corepack enable   # provides pnpm 11.8.0, as pinned in package.json; it asks once before downloading pnpm: answer yes
pnpm install
pnpm lint
```

Every dependency version lives once in [pnpm-workspace.yaml](pnpm-workspace.yaml); the rules and the known traps are in [docs/design/stack-notes.md](docs/design/stack-notes.md).

## How to run

The course brief requires that, after cloning, one command starts the system on a laptop and another runs the tests:

```
make up      # start everything locally with seed data (Docker Compose)
make test    # run the tests
```

**Neither command is available yet.** Both are deliverables of assignment 1 (backlog items `A1-DO-02` and `A1-DO-04` in [docs/backlog/assignment-1.md](docs/backlog/assignment-1.md)). This section will be rewritten, with prerequisites and the exact steps, when they exist. Local running will always remain possible without the online environment.

## Waking the online environment

`TBD`. Free web services sleep after idle time, so the online environment may need waking before use. The procedure, its measured duration and the restart steps will be written here by the SRE seat (backlog item `A1-SRE-03`). No online URL exists yet.

Known from the providers' pages on 16 December 2026: a sleeping Render service takes about a minute to wake. Aiven free Kafka powers off when idle, must be powered on by hand in the Aiven Console, and loses its topic data when it powers off. Before every demo the SRE powers the broker on, checks that `orders.events` and `payments.events` exist, and places a test order. There is no keep-alive pinger: the 750 free instance hours a month are shared by all services (see the [failure analysis](docs/design/failure-analysis.md#3-the-sleeping-consumer-on-free-hosting-gap-g5)).

## Re-creating the online environment

`TBD`. The Render workspace allows one member, so the DevOps lead is its only owner. The DevOps lead also opens the Neon and Aiven accounts and invites the SRE wherever the provider allows it (Neon does, as of 16 December 2026; Aiven not checked). So everything needed to rebuild the online environment in other accounts is code or written down: `render.yaml`, the variable names in `.env.example`, deploys triggered from GitHub Actions, and the steps written here (backlog item `A1-DO-09`).

## Rules that apply to every contribution

No secrets, no real personal data and no real payment data in this public repository. See [docs/process/working-agreement.md](docs/process/working-agreement.md).
