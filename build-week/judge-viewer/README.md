# Francis Execution Flight Recorder

This is a dependency-free, read-only viewer for the final Build Week proof
bundle. It does not run Francis, start Docker, grant authority, or mutate proof
state. It validates a frozen bundle and makes the lifecycle legible to a judge.

## Instant judge path

Open the hosted viewer:

```text
https://ap3pp3rs94.github.io/Francis-Build-Week-2026/judge-viewer/
```

Select **LOAD OFFICIAL FROZEN PROOF**. The viewer makes one credential-free,
same-origin read of `proof/final-proof-bundle.json`, requires the exact published
bundle SHA-256, and then runs the lifecycle and receipt checks in the browser.
No proof state is written or persisted.

After the official proof verifies, select **RUN 3 ATTACKS AGAINST THIS PROOF**.
The viewer derives three temporary copies in memory and confirms that the same
verifier rejects altered receipt bytes, reusable authority, and a hidden
leftover container. The verified official bundle remains unchanged.

## Run locally

From the judge repository root:

```powershell
python -m http.server 8787 --directory .\build-week
```

Open `http://127.0.0.1:8787/judge-viewer/`, then select the official-proof button
or drop a local bundle into the manual verification target.

The viewer does not embed sample success data. Its default state is visibly
`NO BUNDLE LOADED`. The official path becomes green only after the exact hosted
bundle bytes match SHA-256
`61da4adddf43b820e6c51adb49e2733b38cd2feb8b2e5d86da232e56595097b6`
and every verifier check passes. Manual bundles remain explicitly source
unverified even when they pass internal structure and receipt checks.

The compact four-criterion map in the viewer links to
[`JUDGE_SCORECARD.md`](../JUDGE_SCORECARD.md) for exact implementation, design,
impact, idea-quality, eligibility, and limitation evidence.

## Command-line verification

```powershell
python .\build-week\judge-viewer\verify_proof_bundle.py `
  .\build-week\proof\final-proof-bundle.json
```

Use `--json` for a machine-readable result.

The verifier requires:

- exact bundle schema and allowlisted fields;
- exact-head CI and CodeQL success;
- a consumed one-run lease;
- governed public replay denial;
- non-root, network-disabled, read-only-rootfs isolation with all capabilities
  dropped;
- positive host PID and namespace PID/parent `1/0`;
- explicit identity correlation;
- useful `tenant_work_briefing` output;
- zero proof containers remaining;
- ready and cleanup receipts; and
- SHA-256 equality for the exact embedded receipt bytes.

## Proof boundary

This tool proves that a supplied bundle is internally well-formed and that its
embedded receipt bytes match their declared SHA-256 values. It does not query
Docker, GitHub, or the original host. Authenticity still depends on exporting
the bundle from the authorized Francis proof path and publishing its bundle hash
with the submitted commit.

## Published evidence

The final redacted bundle was deterministically exported from the authorized
Francis proof path, conforms to `proof_bundle.schema.json`, passes both verifier
surfaces, and has its exact SHA-256 bound above. It was not hand-authored.
