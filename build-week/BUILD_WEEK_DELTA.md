# Build Week eligibility and delta evidence

## Purpose

Francis predates OpenAI Build Week. This file establishes an honest pre-event
baseline and identifies the meaningful extension built during the submission
period. It is an evidence index, not a claim that every event-window commit is
part of the submitted capability.

## Boundary

- Event start: 2026-07-13 09:00 PDT
- First commit before that boundary:
  `e3733f7cf8cc10c388c182aa65261436a38b9bb0`
- Baseline commit timestamp: 2026-07-13 10:40:03 CDT / 08:40:03 PDT
- Candidate head at package freeze:
  `fe987d85d2cbac84495b9b7ef023c59785d53313`
- Candidate timestamp: 2026-07-17 15:17:28 CDT
- Range: `e3733f7..fe987d8`

Reproduce the baseline:

```powershell
git rev-list -1 --before='2026-07-13T09:00:00-07:00' main
```

Reproduce the broad delta:

```powershell
git rev-list --count e3733f7cf8cc10c388c182aa65261436a38b9bb0..fe987d85d2cbac84495b9b7ef023c59785d53313
git diff --shortstat e3733f7cf8cc10c388c182aa65261436a38b9bb0..fe987d85d2cbac84495b9b7ef023c59785d53313
```

Observed result at the freeze:

- 134 commits
- 197 files changed
- 53,648 insertions
- 2,220 deletions

These totals show development intensity. They are not a quality score and should
not be used as the primary pitch.

## Pre-existing Francis

Before Build Week, Francis already had a large local-first operator roadmap,
FastAPI runtime, React operator UI, governance concepts, approvals, mission
continuity, memory surfaces, observability, receipts, Lens/Orb work, tests, and a
completion ledger. The submission must not imply those were created during the
event.

## Meaningful Build Week extension

The submitted delta is the managed-copy governed execution vertical. Curated
milestones:

| Commit | Timestamp CDT | Material extension |
| --- | --- | --- |
| `32ee69e9` | Jul 13 19:12 | Record governed copy requests |
| `02b423da` | Jul 14 07:37 | Provision approved tenant state |
| `d432b000` | Jul 15 12:07 | Preserve live integrity evidence |
| `241692d4` | Jul 15 19:29 | Add runtime evidence recorder |
| `b24ef22e` | Jul 15 22:50 | Add governed fixture runtime startup |
| `5b20dc10` | Jul 16 12:49 | Add fixed Docker isolation proof |
| `0dbad6e1` | Jul 16 17:20 | Add one-run pilot scope leases |
| `47e4403b` | Jul 16 21:23 | Verify tenant-isolation evidence |
| `368af8c7` | Jul 17 03:38 | Verify rogue-recovery evidence |
| `46f8b3b6` | Jul 17 08:23 | Run real non-fixture local pilot process |
| `dc30d38c` | Jul 17 10:51 | Package the real pilot runtime |
| `ba0e1891` | Jul 17 12:52 | Compose the real Docker lifecycle |
| `fe987d85` | Jul 17 15:17 | Correlate host/container PID namespaces |

The implementation also includes many smaller hardening commits that validate
receipt lineage, exact booleans, actor/scope binding, write-boundary rechecks,
tamper denial, failure cleanup, and deterministic evidence. The curated list is
more legible than treating every hardening commit as a headline feature.

## Real-runtime diagnostic history

Two measured Docker facts materially changed the design:

1. Docker Desktop returned `no-new-privileges=true`, while the controller
   originally accepted only a colon spelling. The implementation was narrowed to
   the two proven equivalent representations and still rejects absent, bare,
   malformed, or weaker values.
2. Docker `State.Pid` is the host-side Linux namespace PID, while the fixed
   runtime correctly reports PID 1 inside its container namespace. The corrected
   controller validates and records both identities, then correlates them through
   exact container ID, image, command, labels, timestamps, and running state.

This is valuable hackathon evidence because it shows the system was tested
against reality and redesigned when runtime truth contradicted a mock-level
assumption.

## Physical proof reported by the build task

The primary build task reported real run `mciso2-20260717t200100z-r3` with:

- ready receipt: `mcir_ready_7d4ff684b97ce8b79a3507d0`
- container host PID: `69981`
- runtime namespace PID / parent PID: `1 / 0`
- useful next action: `pilot-001`
- cleanup receipt: `mcir_cleanup_8c1f0f2922212cb950bad35e`
- ready receipt SHA-256:
  `0757199a10b4ea1cc48c79225568f2c0220b324374950e749f00d7deed6d3d25`
- cleanup receipt SHA-256:
  `88ea4020c863eff7a532977250112c013b15f7a22936cd31a72f088e05a9182e`
- lease replay outcome: governed `api_permission_denied`
- proof containers after cleanup: zero
- unrelated VSC-1 containers: reported unchanged

The wrapper command returned nonzero after cleanup because the old test expected
an internal denial reason in a deliberately redacted public API response. Do not
represent that wrapper result as a passing end-to-end test. The runtime action,
cleanup, and public denial occurred; the proof harness assertion still required
correction.

## **REQUIRED BEFORE FINAL SUBMISSION**

1. **ATLAS must provide the exact R3/R4 proof artifact directory.** It was not
   located in the bounded support-root search used for this package.
2. **Refresh the candidate head and exact-head CI/CodeQL verdicts.**
3. **Record whether the final proof command exited zero, without erasing R3's
   true nonzero history.**
4. **If the canonical completion ledger moves a Stage 18 gate, cite the exact
   receipt and commit. Otherwise retain `Stage 18 open, 1 of 8`.**
5. **Export a redacted, judge-safe proof snapshot; do not expose machine paths,
   usernames, unrelated containers, or hidden authority data.**
