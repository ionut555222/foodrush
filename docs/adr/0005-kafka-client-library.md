# ADR-0005: `@platformatic/kafka` as the Kafka client, behind one adapter

- Status: Accepted
- Date: 16 December 2026
- Deciders: Project Manager
- Consulted: none; no seat was filled when this was decided. The Backend lead reviews it on joining and may challenge it with a new ADR.
- Assignment: 1

## Context

`orders` and `payments` publish and consume events on the Kafka protocol: Redpanda locally,
Aiven free Kafka online ([ADR-0003](0003-communication-rest-and-events.md)). ADR-0001 and
ADR-0003 left the Node.js client library open. The client decides whether the team can
keep the rules already fixed in the [failure analysis](../design/failure-analysis.md#1-values-and-rules):

- The consumer rule: commit an offset only after the record was processed, retry in place,
  then stop and report unhealthy without committing past the failed record.
- A publish fails within 2 s when the broker is down.
- New consumer groups start from `earliest`.
- Aiven authenticates clients with client certificates by default.

The toolchain adds constraints ([stack notes](../design/stack-notes.md)): pnpm 11 blocks
install scripts, services run TypeScript with Node 24's type stripping, and images are built
for Linux. Eight students must install the client without a compiler.

Three clients were tried in a spike on 16 December 2026, against Redpanda v26.3.2 with
Node 24.18.0 and pnpm 11.8.0. Only `@platformatic/kafka` was taken through all eight points
of the evaluation, on macOS arm64 and in a `node:24.18.0-bookworm-slim` container on arm64
and on linux/amd64 (under emulation). The Confluent client was measured earlier, on the
macOS host only, and its Linux compile failed. `kafkajs` was stopped at the publish-timeout
point.

## Options

### Option A: `@platformatic/kafka` 2.22.0

Pure JavaScript plus bundled WebAssembly; no install script and no native code.

- Gives: installs from the npm registry alone, in the container too. Measured: commit only
  after processing; a killed consumer's record redelivered about 10 s after the restart; a
  failing record retried in place, then the consumer stopped and reported unhealthy with the
  offset uncommitted; after the fix, the same record and the later ones processed
  in order; a publish to a down broker failed at 2.0 s through the `sendTimeout` setting;
  mutual TLS with client certificates worked against a local broker; an HTTP request and
  its consumed event round-tripped inside the Linux image on arm64 and amd64.
- Costs: younger and less used than the other two. It releases often (ten minor versions in
  under three months), so behaviour may change between minor versions. Its API is stream
  based (`consume()` then `stream.process()`), so KafkaJS examples from the web do not
  apply. Four of its defaults (K1 to K4) break our rules; K5 is a misleading error message
  ([stack notes](../design/stack-notes.md#kafka-client-traps-k1-to-k5)).

### Option B: `@confluentinc/kafka-javascript` 1.11.1

A binding to librdkafka, backed by Confluent, with a KafkaJS-compatible API.

- Gives: the most widely used engine (librdkafka) and vendor support. In the earlier
  measurement, on the macOS host only, it passed produce, consume, commit after processing,
  redelivery and `earliest`. It was not re-measured against the eight points.
- Costs: native code. Its installer downloads a prebuilt binary from GitHub releases or
  compiles librdkafka, which also downloads third-party sources. pnpm 11 blocks that script
  unless it is allowed. The compile failed inside Linux under pnpm (trap T12). The client
  was never proven inside the container.

### Option C: `kafkajs` 2.2.4

- Gives: pure JavaScript, no dependencies, the API most examples on the web use.
- Costs: unmaintained since February 2023. It prints a `TimeoutNegativeWarning` on every
  start under Node 24, which will never be fixed. It has no per-send timeout: a publish to a
  closed port failed only after 8.2 s, and `disconnect()` hung 169 s on a frozen broker. It
  fails the 2 s publish rule.

## Decision

Option A: `@platformatic/kafka` 2.22.0. It is the only option that passed all eight points,
including the 2 s publish limit and the event round trip inside the Linux image, without
native code; the Confluent client was not re-measured against them. Option B stays the
documented fallback; Option C is not a fallback.

Services never import the client directly. One adapter in `packages/service-kit` owns it
and fixes these settings:

| Side | Setting | Why |
|---|---|---|
| Consumer | `autocommit: false` and `stream.process(handler, { concurrency: 1 })` | Trap K2: commits records still being processed |
| Consumer | `mode: "committed"`, `fallbackMode: "earliest"` | Trap K1: a new group reads nothing |
| Consumer | `sessionTimeout: 10000`, `heartbeatInterval: 3000` | Trap K3: a 60 s wait after a crash |
| Producer | `idempotent: true`, `acks`: all replicas (`ProduceAcks.ALL`) | No lost or duplicated writes on broker retries (a design choice, not a measured trap) |
| Producer | `sendTimeout: 2000` (the team's 2 s publish limit) | Trap K4: a publish that never settles while the broker is down |
| Producer and consumer | `connectTimeout: 2000` | A connection attempt to a down broker fails fast |

**When the consumer stops.** When the consumer stops on a failed record, the service
process stays up and `/health` answers 503; it does not exit. A restart, by hand or by the
platform, re-reads the same record, which is safe because processing is idempotent.

**A record that breaks the contract.** The consumer rule covers a record whose handling
fails. A record that cannot be parsed, or does not match its schema in
`packages/event-contracts`, can never succeed by retrying, and assignment 1 has no dead
letter topic. In assignment 1 the adapter logs it at error level (topic, partition, offset,
validation issues, and message id and correlation id when readable; never the whole
payload), commits past it and continues. Producers validate before sending, so such a record
means a bug or a version mismatch. The rejected record survives only in the log: gap G8 in
the [failure analysis](../design/failure-analysis.md#14-known-gaps-of-assignment-1), closed
by the dead letter topic of assignment 2.

## Consequences

- Swapping the client touches only the adapter: services see a publisher and a running
  consumer with `health()`, not the library.
- The version is pinned in the catalog and raised only on purpose, by a pull request that
  re-runs the consumer-rule test.
- Teammates and their AI assistants cannot copy KafkaJS examples; they use the adapter.
- Not measured: the real Aiven broker (its CA, server name and quotas), SASL, Windows and
  Intel Macs, rebalances with several consumers or partitions, and the client's admin API
  for creating topics. The docs say a send that timed out may still be written, so consumers
  stay idempotent by message id either way.
- Follow-up: the Backend lead confirms the client against Aiven in A1-DO-08, and may
  challenge this choice with a new ADR if it fails there.
- Fallback: Option B, which needs its install script allowed in `pnpm-workspace.yaml` and a
  download of its prebuilt binary, and whose Linux binary must first be proven in the image.
