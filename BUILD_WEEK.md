# Francis — OpenAI Build Week 2026

## Judge orientation

- **Entrant:** Austin Peppers — individual entrant
- **Track:** Developer Tools
- **Tagline:** AI agents can act. Francis makes them prove they were allowed.
- **4K demo video:** [Francis: One Permission. One Execution. No Replay.](https://youtu.be/fIhdQmG2h8g)
- **One-click proof:** [Execution Flight Recorder](https://ap3pp3rs94.github.io/Francis-Build-Week-2026/judge-viewer/)
- **Four-criterion evidence map:** [Judge scorecard](build-week/JUDGE_SCORECARD.md)
- **Primary Codex Session ID:** `019f3cd6-9636-7dc3-9a56-0477c43f3a75`
- **Pre-event baseline:** `e3733f7cf8cc10c388c182aa65261436a38b9bb0`
- **Candidate freeze:** `fe987d85d2cbac84495b9b7ef023c59785d53313`
- **Final proof run:** `mciso2-20260717T220607Z-r5`
- **Final proof bundle SHA-256:** `61da4adddf43b820e6c51adb49e2733b38cd2feb8b2e5d86da232e56595097b6`
- **Canonical project:** Francis, represented in full by this repository
- **Submitted capability:** the event-window governed managed-copy execution
  vertical described below

![Francis Build Week key visual](build-week/assets/francis-build-week-key-visual.png)

## The 30-second proof

Francis binds one actor, one route, one action, one fixed runtime, one isolated
container, and one synthetic input to a consumable authority lease. It performs
useful local work, independently verifies the output, removes the exact
proof-owned container, denies reuse of the consumed lease, and retains
hash-verifiable ready and cleanup receipts.

```text
EXACT AUTHORITY
      |
      v
ISOLATED EXECUTION -> USEFUL OUTPUT -> INDEPENDENT VERIFICATION
      |                                      |
      v                                      v
EXACT CLEANUP                         IMMUTABLE RECEIPTS
      |
      v
LEASE REPLAY -> API PERMISSION DENIED
```

The memorable result is:

> **USEFUL WORK -> REPLAY DENIED -> CONTAINER GONE -> RECEIPT REMAINS**

Without Francis, a capable agent may retain authority longer than the task that
justified it. Francis makes that authority exact, consumable, and provably gone.

After the official bundle verifies, the viewer offers a real adversarial
challenge. It derives three in-memory copies and requires the same verifier to
reject altered receipt bytes, reusable authority, and false cleanup. The
official evidence remains unchanged; the challenge creates no runtime claim.

![Official proof verified in the Execution Flight Recorder](build-week/assets/francis-flight-recorder-proof.png)

## Why the full Francis repository is here

Francis existed before Build Week. It is a local-first governed AI operating
layer being built toward an OS-layer Digital Twin Operator. The project separates
cognition, governance, identity, execution, observability, memory, interface,
and evidence so useful AI action does not outrun operator authority.

This judge repository is not a miniature rewrite or a detached proof wrapper. It
contains the complete committed project and history so the entry can be evaluated
in its real architectural context:

- `src/francis/` — runtime, API, governance, missions, memory, and observability
- `apps/chat_ui/` — React/TypeScript operator interface
- `docs/canonical/` — Francis vision, roadmap, and build manifest
- `docs/operations/COMPLETION_LEDGER.md` — shipped truth and explicit gaps
- `tests/` — unit, integration, API, and end-to-end coverage
- `infra/managed-copy-runtime/` — fixed non-fixture container runtime
- `build-week/` — event delta, judge verifier/viewer, and submission evidence

The Build Week submission is intentionally only the new managed-copy vertical.
The full repository is included to represent Francis accurately, not to claim
that all prior work was created during the event.

## What was meaningfully extended during Build Week

The event-window work added and hardened:

1. governed managed-copy requests and exact approval lineage;
2. provisioned tenant state and structural isolation validation;
3. live integrity evidence, runtime evidence, and fail-closed completion sources;
4. one-run process-local actor leases;
5. a real non-fixture Francis `tenant_work_briefing` runtime;
6. a fixed-image non-root Docker isolation path with no network;
7. handshake, heartbeat, useful output, independent recomputation, and cleanup;
8. correct separation and correlation of Docker host PID and container PID 1;
9. governed public replay denial after lease consumption; and
10. exact receipt and cleanup evidence.

See [the full eligibility delta](build-week/BUILD_WEEK_DELTA.md) for the baseline,
commit sequence, measured runtime corrections, and limitations.

## How Codex and GPT-5.6 were used

Codex was the primary engineering collaborator for the Build Week extension.
Austin assigned stable names to replaceable Codex sessions so each bounded role
could survive a session ending. ATLAS is the primary named Codex build session;
other names identify implementation, review, and verification lanes. They are
not characters, separate products, or independent authorities.

The canonical roadmap defines direction, while the completion ledger preserves
validated progress, exact commits, receipts, blockers, and handoffs. A successor
session resumes from those durable artifacts rather than lost private context.
ATLAS coordinates the roadmap-to-ledger loop, but cannot rewrite ledger truth or
become Francis runtime authority. GPT-5.6 powered the ATLAS build task and review
lanes that:

- reconstructed current repository, runtime, and GitHub truth before mutation;
- implemented bounded contracts instead of one privileged agent tool call;
- ran focused tests, full CI, CodeQL, and real Docker proofs;
- challenged claims before ledger or capability promotion;
- diagnosed Docker's alternate `no-new-privileges` representation; and
- corrected the category error of comparing a host PID numerically with PID 1
  inside a container namespace.

The underlying continuity protocol is public and inspectable in
[ATLAS Context Lifecycle](docs/operations/control_room/PROTOCOL.md#atlas-context-lifecycle),
the [Control Room decision record](docs/operations/control_room/DECISIONS.md),
and the append-only [completion ledger](docs/operations/COMPLETION_LEDGER.md).

The important design boundary is that GPT-5.6 supplies build and reasoning
intelligence; it does not become hidden runtime authority. Model output proposes
work. Deterministic code, exact approvals, identity, isolation, and receipts
govern whether that work may execute.

Austin retained the key product and engineering decisions: keep Francis
local-first, make authority consumable rather than ambient, require a useful
result rather than a container-start demo, preserve denial redaction, protect
unrelated runtimes, and leave Stage 18 open when the wider evidence gates were
not met. Codex accelerated repository reconstruction, implementation, focused
review, real-Docker diagnosis, regression coverage, and exact-head validation;
it did not choose the authority boundary or promote the capability by itself.

## Judge test path

### 1. Verify the frozen proof bundle

The final bundle was deterministically exported from the authorized real proof,
not written by hand, and is stored at:

```text
build-week/proof/final-proof-bundle.json
```

Run the dependency-free verifier:

```powershell
python .\build-week\judge-viewer\verify_proof_bundle.py `
  .\build-week\proof\final-proof-bundle.json
```

Expected high-level result:

```text
PASS exact-head CI and CodeQL
PASS one-run authority and replay denial
PASS useful output
PASS isolation identity and exact cleanup
PASS receipt hashes
```

### 2. Open the Execution Flight Recorder

Hosted, zero-install path:

```text
https://ap3pp3rs94.github.io/Francis-Build-Week-2026/judge-viewer/
```

Select **LOAD OFFICIAL FROZEN PROOF**. The page reads only the exact same-origin
submitted bundle, requires its published SHA-256, and performs the lifecycle and
receipt checks locally in the browser.

Local path:

```powershell
python -m http.server 8787 --directory .\build-week
```

Open `http://127.0.0.1:8787/judge-viewer/`, then select the official-proof button
or drop `build-week/proof/final-proof-bundle.json` into the manual target.

The hosted official path makes one same-origin request with credentials omitted.
It makes no external requests, persists nothing, grants no authority, and mutates
no proof state. It begins at `NO BUNDLE LOADED`; no fake passing bundle is
embedded.

### 3. Run the verifier's fail-closed tests

After the normal repository dependency sync:

```powershell
uv sync --frozen --extra core --extra web --extra dev
uv run pytest .\build-week\judge-viewer\tests -q
```

The suite covers a valid schema-level bundle plus receipt tampering, replay
success, unknown fields, nonzero cleanup, CLI JSON output, and duplicate JSON
keys. Test fixtures exist only inside temporary test state and are not judge
evidence.

### 4. Inspect the real implementation

Primary implementation surfaces:

- `src/francis/managed_copy_container_isolation.py`
- `src/francis/managed_copy_runtime.py`
- `src/francis/managed_copy_pilot_runtime.py`
- `src/francis/governance/pilot_scope_lease.py`
- `src/francis/api/routes/managed_copies.py`
- `infra/managed-copy-runtime/Dockerfile`
- `tests/unit/test_managed_copy_container_isolation.py`
- `tests/test_api_managed_copies.py`

## Supported environment

The physical Docker proof target is Windows 11 x64, PowerShell 7, Python 3.12,
and Docker Desktop using the Linux engine. Repository CI covers Python 3.12 and
3.13 on Windows and Ubuntu. CI coverage is not presented as proof that the
physical Docker lifecycle ran on every matrix platform.

The frozen proof verifier and viewer need only Python 3 and a modern browser.
They do not require rebuilding the Docker image or running privileged actions.

## Honest boundary

- Francis remains an active Phase 2 system.
- Stage 18 remains open at the candidate freeze unless the canonical completion
  ledger later records valid gate movement.
- The proof is a bounded local pilot using synthetic input.
- It is not a production multi-tenant deployment.
- It grants no persistent actor authority.
- It performs no credential access, external network action, live Orb mutation,
  or production evidence recording.
- The proof viewer validates bundle structure and exact embedded receipt bytes;
  source authenticity still depends on the authorized exporter, recorded bundle
  hash, exact submitted commit, and terminal GitHub results.

## Submission files

- [Submission narrative](build-week/SUBMISSION.md)
- [Build Week delta](build-week/BUILD_WEEK_DELTA.md)
- [Verifier/viewer README](build-week/judge-viewer/README.md)
- [Proof-bundle schema](build-week/judge-viewer/proof_bundle.schema.json)
- [Build Week evaluation permission](BUILD_WEEK_EVALUATION_LICENSE.md)

## Contributor disclosure

Austin Peppers is entering individually. Austin's current factual statement is
that no other human contributed code, designs, data, funding, or paid work to the
submitted project, and no employment, school, client, contractor, grant, or
prior-agreement claim affecting ownership has been identified. Development
assistance came from OpenAI Codex and GPT-5.6. These are entrant statements, not
legal conclusions.
