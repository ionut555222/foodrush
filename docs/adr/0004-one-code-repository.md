# ADR-0004: One code repository, independently built and deployed services

- Status: Accepted
- Date: 16 December 2026
- Deciders: Project Manager
- Consulted: none; no seat was filled when this was decided. The DevOps lead reviews it on joining and may challenge it with a new ADR.
- Assignment: 1

## Context

The course brief asks DevOps to "create the repositories" with branch protection, a pull
request template, CODEOWNERS and a Makefile (`make up`, `make test`), and requires a second
repository for deployment configuration from assignment 3. It also lists a distributed
monolith (services that must be deployed together) as a common mistake.

FoodRush has three services and a gateway in TypeScript in assignment 1 (two more services in assignment 2), a React
web app whose API client is generated from the services' OpenAPI files, a small shared
library for logging, correlation id and HTTP timeouts, the event contracts, and the design
documents and ADRs.
Eight students review each other's pull requests.

## Options

### Option A: one code repository (pnpm workspaces), plus `foodrush-config` from assignment 3

```
services/catalog  services/orders  services/payments  services/gateway
services/dispatch  services/notifications        (assignment 2)
web/
packages/service-kit/        (logging, correlation id, HTTP client with timeout)
packages/event-contracts/    (event schemas in Zod and topic names)
docs/
docker-compose.yml  Makefile  render.yaml
```

- Gives: `make up` works right after one clone. A change to an OpenAPI file and the web
  client that uses it can land in one pull request, and the contract test sees both. One
  set of branch rules, one PR template, one CODEOWNERS file mapping folders to role owners.
  All eight students see all work, which supports "everyone can explain the whole system".
- Costs: it is easier to couple services by accident (importing another service's code,
  changing several services in one pull request). CI must use path filters, or every change
  rebuilds everything. Repository permissions cannot differ per service.

### Option B: one repository per service (plus web, shared library and docs)

- Gives: hard boundaries; each repository has its own history, pipeline and permissions;
  coupling is visible because it must go through a published package or contract.
- Costs: eight or more repositories for eight students. `make up` needs a script that
  clones or pulls images from all of them. A contract change needs coordinated pull
  requests across repositories. The shared library must be published and versioned.
  Branch rules, templates and CODEOWNERS are repeated in every repository.

## Decision

Option A: one code repository with independently built and deployed services, and from
assignment 3 a second repository, `foodrush-config`, that holds the desired deployment state
(manifests, environment overlays, the online configuration), as the brief requires.

Guard rails that stop the code repository from becoming a distributed monolith:

1. Every service has its own Dockerfile, image, database, OpenAPI file and migrations, and
   can be built, tested and deployed alone.
2. CI uses path filters: a change under `services/orders/` builds and tests `orders` only
   (plus the contract check of its consumers).
3. A service never imports code from another service's folder. Services depend only on
   contracts (OpenAPI files, `packages/event-contracts`) and on `packages/service-kit`,
   enforced by a lint rule. `packages/event-contracts` holds schemas and topic names only,
   no behaviour.
4. `packages/service-kit` holds only technical helpers (logging, correlation id, HTTP client
   with timeout), never domain models or business rules.
5. Contracts change in a backward-compatible way: add fields, do not remove or rename them
   while a consumer still uses them. A breaking change needs a new version and an ADR.
6. A pull request is reviewed by another student and by the role owner of its area, or by
   the owner's attached seat when the owner is the author; CODEOWNERS lists both for each
   folder.

## Consequences

- One clone and `make up` start the whole system locally, as the brief requires.
- The guard rails must be enforced by CI and review, not by repository boundaries; a lapse
  is visible in the pull request diff.
- The pipeline grows a little more complex (path filters, one job per service).
- From assignment 3 the image tag update is an automated pull request to `foodrush-config`,
  keeping build (code repository) and desired state (configuration repository) apart.
- A teammate who needs to break a guard rail proposes a new ADR first.
- Open point: the brief says "create the repositories" and requires a second one for
  deployment configuration from assignment 3. Whether one code repository is acceptable is
  to be confirmed with the instructor. If not, the guard rails above make the split
  mechanical: each folder already builds alone.
