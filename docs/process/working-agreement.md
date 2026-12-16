# Working agreement

Status: Accepted by the Project Manager. A teammate who wants a change opens a pull request against this file.

## Decisions and AI assistance

- The Project Manager takes the architecture and scope decisions and records them as ADRs with status `Accepted`. A teammate who disagrees proposes a new ADR that supersedes the old one.
- The teammates build the code, with AI assistance where the instructor allows it, and push it to GitHub through pull requests.
- [AGENTS.md](../../AGENTS.md) holds the rules their AI coding assistants must follow. An assistant that reads a different instruction file by default must be pointed at AGENTS.md; personal assistant files stay out of Git.
- AI-written code is reviewed like any other code, and its author must be able to explain it.

## Repository and pull requests

- `main` is protected: no direct pushes; changes arrive by pull request with at least one review from another student and a green pipeline.
- No forks. Every teammate is a collaborator and pushes branches to the one repository: Cloudflare Pages builds pull-request previews only for branches of the repository itself (as of 16 December 2026).
- Dependency versions live once, in the catalog of `pnpm-workspace.yaml`. Adding or raising a dependency is a pull request that changes that file, reviewed by the DevOps lead ([stack notes](../design/stack-notes.md)).
- Pull requests are small: one backlog card or one concern each. A reviewer can read it in one sitting; if not, split it.
- A pull request is reviewed by another student and by the role owner of its area, or by the owner's attached seat when the owner is the author ([who reviews what](../team/roles.md)). Nobody approves their own pull request.
- Each pull request names its backlog id, says how it was checked, and updates docs and ADRs when behaviour or a decision changes.
- Branch names and commit subjects are short and in the imperative; the commit body says why.
- Decisions that are hard to undo (stack, boundaries, data ownership, messaging, hosting) get an ADR with context, options, decision and consequences. The PM writes ADRs with the role owner concerned.

## Meetings

Cadence is set; days and times are `TBD` until the teammates agree them.

| Meeting | Cadence | Content |
|---|---|---|
| Planning | Weekly, short | Review the board, pick what is Ready, decide who takes what, record decisions and actions on the board |
| Check-in | Brief, a few times a week (days `TBD`) | What is done, what is blocked, what is next; no design discussions |

## Picking work

- Take cards from Ready, top first. A card is Ready when its dependencies are Done.
- Assign yourself before starting and move the card to In progress; move it to In review when the pull request is open; Done only when the acceptance criterion on the card is checked.
- Roles are not walls: anyone may take a card from any role. The role owner is told, and still reviews.
- Keep work in progress low: finish and review before starting new cards.

## When blocked

1. Say so at the next check-in, or sooner in the team chat, with the card id and what is needed.
2. If the blocker is another seat, that seat answers the same day or names a time.
3. If nobody can unblock within the working week, the PM raises it as a risk in [risks.md](risks.md) and, when it needs the instructor, adds it to [questions-for-the-instructor.md](questions-for-the-instructor.md).

## When the pipeline is red

- Whoever broke it fixes it first, or reverts the change. Stop merging other work meanwhile.
- A red `main` is announced to the team the same day. The DevOps lead helps with pipeline problems, the role owner with test problems.
- The course instructor intervenes when a pipeline has been red for more than 2 days (course brief). The team aims never to get there.
- Never weaken or skip a check to make the pipeline green.

## Free-tier etiquette

- No credit card or other payment method on any platform. If a service asks for one, use the fallback ladder of the course brief and tell the PM.
- No heavy load tests and no chaos experiments against free hosting or free managed services; they run locally only.
- Check platform quota dashboards regularly and record usage (DevOps lead).
- Online services that sleep are expected; the wake-up procedure is in the README.
- No keep-alive pinger: the free Render instance hours are shared by all services. A scheduled health check of the online environment runs at most twice a day.

## Secrets and data

- The repository is public. No secrets in code, configuration, logs, screenshots or history; real values live only in the CI secret store and platform settings. Use placeholder example files.
- No real personal data and no real payment data anywhere. Seed data is fake. Checkout has no card fields.
- A leaked secret is revoked first, then removed from the code, and reported to the DevOps lead.

## Individual accountability

Every student must be able to explain their own commits and the whole system in the demo. The instructor reads the git log and pull request reviews, may ask any student to explain code or infrastructure, and a student who cannot explain their own commits loses points in the individual part. Each student submits a peer review after every assignment.
