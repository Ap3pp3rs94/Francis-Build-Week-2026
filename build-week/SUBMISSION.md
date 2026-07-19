# Devpost submission draft

## Submission metadata

- **Project name:** Francis — Governed Local Execution for AI Agents
- **Track:** Developer Tools
- **Tagline:** AI agents can act. Francis makes them prove they were allowed.
- **Judge repository:** https://github.com/Ap3pp3rs94/Francis-Build-Week-2026
- **Canonical Francis repository:** https://github.com/Ap3pp3rs94/Francis
- **Entrant:** Austin Peppers — individual entrant
- **4K demo URL:** https://youtu.be/fIhdQmG2h8g
- **Interactive proof:** https://ap3pp3rs94.github.io/Francis-Build-Week-2026/judge-viewer/
- **Judge scorecard:** https://github.com/Ap3pp3rs94/Francis-Build-Week-2026/blob/main/build-week/JUDGE_SCORECARD.md
- **Primary Codex Session ID:** `019f3cd6-9636-7dc3-9a56-0477c43f3a75`

## Entrant and contributor disclosure

Austin Peppers is entering individually. Austin's current factual statement is
that no other human contributed code, designs, data, funding, or paid work to the
submitted project, and that no employment, school, client, contractor, grant, or
prior agreement affecting Francis ownership has been identified. Development
assistance came from OpenAI Codex and GPT-5.6 and is disclosed throughout the
submission. These are founder statements, not legal conclusions.

## Short description

Francis is a local-first governed execution layer for agentic work. During Build
Week, it gained a real managed-copy runtime that binds a one-run actor lease,
exact approvals, a fixed container image, tenant lineage, synthetic input, useful
output, cleanup, and immutable receipts into one fail-closed lifecycle. The same
authority cannot be replayed.

## The problem

Agent systems are becoming capable of operating tools and infrastructure, but
their authority is often implicit: a prompt becomes a tool call, the tool call
becomes a side effect, and the operator has to reconstruct what was permitted
afterward. Logs can show that something happened. They rarely prove that the
exact actor was allowed to perform the exact action only once, in the exact
environment, against the exact input.

That gap gets more dangerous as agent workflows become longer-lived, local,
multi-tool, and able to mutate real systems.

## What Francis does

Francis treats model output as a proposal, never as permission. The Build Week
vertical proves a governed local execution lifecycle:

1. A scoped pilot lease binds one actor to one route, action, method, run, and
   expiration window.
2. Separate approvals bind runtime start and container isolation to exact
   fingerprints.
3. Francis revalidates the tenant lineage, fixed image, command, mounts,
   resource limits, runtime source, and controller source before Docker starts.
4. The runtime executes as a non-root user with no network, read-only boundaries,
   dropped capabilities, and bounded resources.
5. A handshake and heartbeat correlate Docker's host PID with PID 1 inside the
   container namespace without pretending those identifiers are equal.
6. The runtime performs `tenant_work_briefing` on synthetic local work items.
   The controller independently recomputes the output instead of trusting the
   runtime's assertion.
7. Exact cleanup removes the proof-owned container.
8. Replaying the consumed lease returns the governed public denial contract.

The visual proof is deliberately simple:

> useful result -> replay denied -> zero container -> receipt survives

Without Francis, a capable agent may retain authority longer than the task that
justified it. Francis makes that authority exact, consumable, and provably gone.

The public viewer also includes an adversarial challenge: after the exact
official bundle verifies, the same verifier must reject altered receipt bytes,
reusable authority, and a hidden leftover container. These are temporary
in-memory copies, not new runtime evidence.

## Why it is different

Francis is not another model router, prompt framework, or autonomous loop. It is
the runtime law around agent action:

- proposal is not permission;
- authority is exact, time-bounded, and consumable;
- identity is correlated across trust boundaries;
- useful output is independently checked;
- denial and cleanup are first-class evidence; and
- the operator can see what was allowed, attempted, completed, denied, and
  removed.

Local-first matters here. The sensitive work and receipts remain under the
operator's control, while external action remains a separate governed boundary.

## What was built during OpenAI Build Week

Francis existed before the event. The event-window work is explicitly isolated
from the pre-event baseline in `BUILD_WEEK_DELTA.md`.

The Build Week extension added the managed-copy vertical from governed creation
requests through provisioned tenant state, integrity evidence, runtime evidence,
one-run pilot scope leases, a real non-fixture Francis process, a fixed Docker
runtime, real lifecycle composition, independent output verification, exact
cleanup, and namespace-correct identity correlation.

At the candidate freeze:

- pre-event baseline: `e3733f7cf8cc10c388c182aa65261436a38b9bb0`;
- candidate head: `fe987d85d2cbac84495b9b7ef023c59785d53313`;
- eligible delta: 134 commits across 197 files;
- verified public release baseline: `a298afdefb466f471d25f2e9647e815ca27baec8`;
- [CodeQL attempt 2](https://github.com/Ap3pp3rs94/Francis-Build-Week-2026/actions/runs/29646874558): terminal-success; and
- [full CI attempt 2](https://github.com/Ap3pp3rs94/Francis-Build-Week-2026/actions/runs/29646874592): terminal-success across the Windows and Ubuntu smoke/full matrix.

## How Codex and GPT-5.6 were used

Codex was the primary engineering collaborator for the majority of the Build
Week extension. Austin assigned stable names to replaceable Codex sessions so
each bounded role could survive a session ending. ATLAS is the primary named
Codex build session; other names identify implementation, review, and
verification lanes. They are not characters, separate products, or independent
authorities.

The canonical roadmap defines direction. The completion ledger preserves
validated progress, exact commits, receipts, blockers, and handoffs. If a model
session is stopped or replaced, its successor resumes from those durable
artifacts instead of relying on lost private context. ATLAS coordinates that
roadmap-to-ledger loop, but cannot rewrite ledger truth or grant Francis runtime
permission.

GPT-5.6 powered the primary ATLAS build task and named review lanes used to
inspect contracts, implement bounded slices, run tests, diagnose real Docker
failures, and challenge claims before promotion.

The strongest examples were not one-shot code generation:

- Codex reconstructed current repository and CI truth before each mutation.
- GPT-5.6 helped split proposal, authority, execution, evidence, and cleanup into
  explicit contracts instead of one privileged tool call.
- The system diagnosed a real Docker `SecurityOpt` representation difference and
  corrected only the proven equivalent spellings.
- A later real run exposed the difference between Docker's host PID and PID 1 in
  the container namespace. Codex corrected the identity model to preserve both
  identities and bind them to the same container evidence.
- Independent review lanes challenged receipt truth, denial behavior, source
  drift, replay, cleanup, and unrelated-container preservation.

GPT-5.6 is used as build intelligence, not as hidden runtime authority. Francis's
governance layer remains deterministic and fail-closed; model reasoning proposes
work, while explicit code contracts decide whether execution is permitted.

Austin made the product and authority decisions: local-first execution,
consumable permission instead of ambient access, useful-work verification rather
than a start-only demo, exact cleanup ownership, public denial redaction, and the
decision not to claim Stage 18 closure. Codex accelerated the repository
reconstruction, bounded implementation, reviews, diagnostics, tests, and
exact-head evidence needed to realize and challenge those decisions.

The submission includes primary `/feedback` Session ID
`019f3cd6-9636-7dc3-9a56-0477c43f3a75`. The video names Codex and GPT-5.6 and
shows the two measured Docker failures that tightened the final contracts; the
repository and session provide the inspectable implementation record.

## Technical architecture

```text
operator decision
      |
      v
one-run actor lease -----> API permission gate
      |                            |
      v                            v
exact approval bindings -> tenant/runtime/image revalidation
                                   |
                                   v
                         constrained Docker runtime
                                   |
                        handshake + heartbeat + work
                                   |
                                   v
                    independent result recomputation
                                   |
                                   v
                         exact cleanup + receipts
                                   |
                    replay of lease -> public denial
```

## Supported environment

The proven environment is Windows 11 x64, PowerShell 7, Docker Desktop using the
Linux engine, and Python 3.12. CI also covers Python 3.12/3.13 on Windows and
Ubuntu, but the physical Docker proof should not be claimed on platforms that
were not actually run.

## Honest limitations

- Francis is an active Phase 2 system, not a finished product.
- Stage 18 remains open at the candidate freeze.
- The demonstrated input is synthetic and non-sensitive.
- The proof is a bounded local pilot, not production multi-tenant deployment.
- No persistent actor grant, live production tenant, Orb authority, credential
  access, or external network action is part of this proof.
- The judge path is the frozen proof bundle plus dependency-free verifier and
  browser viewer. It does not rebuild the live Docker image or grant runtime
  authority.

## Judging criteria map

### Technological Implementation

The implementation crosses API permission, one-run lease, exact approvals,
tenant lineage, Docker security, cross-namespace identity, runtime handshake,
heartbeat, independent output verification, cleanup, replay denial, receipts,
tests, CI, and CodeQL. Real Docker behavior changed the design twice; the final
contracts reflect measured runtime truth rather than mocked assumptions.

### Design

The design compresses a complex security lifecycle into one operator-legible
sequence: grant once, run, verify, deny replay, clean up, retain evidence. The
submission includes a dependency-free Execution Flight Recorder that loads a
frozen real proof bundle, recomputes exact receipt hashes locally, rejects weaker
or malformed states, and visualizes the lifecycle without inventing success data.
Its default state is explicitly `NO BUNDLE LOADED`.

### Potential Impact

The first user is a technical founder managing several AI agents alongside
sensitive local work. Their recurring job is concrete: authorize one bounded
agent task against the right local tenant, verify the useful result, remove the
runtime, prevent the authority from being reused, and retain proof they can
inspect later. Francis demonstrates that exact lifecycle rather than asking the
judge to extrapolate from a chat or an unrestricted tool call.

Every useful agent platform eventually needs a defensible answer to five
questions: who acted, what were they allowed to do, what actually ran, what did
it change, and can that authority be used again? Francis turns those questions
into enforceable local contracts and receipts for coding agents, automation,
sensitive local work, and future operator systems.

### Quality of Idea

The category bet is that the next leap in agent usefulness will not come only
from more model capability. It will come from making capability governable
enough to trust. Francis is not just a model router, sandbox, agent loop, or log:
the novel unit is a consumable authority lifecycle that joins exact permission,
cross-boundary identity, useful-work verification, cleanup, denial, and receipts
into one operator-legible contract. Francis aims to be that operating layer
without becoming a sovereign actor over the user.

## Suggested final Devpost closing

Most demos ask you to watch what an agent can do. Francis asks you to watch what
it is *not allowed to do twice*.

## Devpost testing instructions

No account, paid service, Docker rebuild, or local install is required for the
judge path.

1. Open <https://ap3pp3rs94.github.io/Francis-Build-Week-2026/judge-viewer/>.
2. Select **LOAD OFFICIAL FROZEN PROOF**.
3. Confirm `OFFICIAL PROOF VERIFIED`, `ONE RUN`, useful result `pilot-001`, replay
   `DENIED`, containers left `0`, cross-namespace identity `CORRELATED`, and all
   five receipt hashes matched.

The viewer is read-only. It makes one credential-free same-origin read, binds the
bundle's exact bytes to the published SHA-256, persists nothing, and grants no
runtime authority. For an independent CLI check, clone the public repository and
run:

```powershell
python .\build-week\judge-viewer\verify_proof_bundle.py `
  .\build-week\proof\final-proof-bundle.json
```

Primary Codex `/feedback` Session ID:
`019f3cd6-9636-7dc3-9a56-0477c43f3a75`.
