# Francis Execution Flight Recorder

This is a dependency-free, read-only viewer for the final Build Week proof
bundle. It does not run Francis, start Docker, grant authority, or mutate proof
state. It validates a frozen bundle and makes the lifecycle legible to a judge.

## Run

From the judge repository root:

```powershell
python -m http.server 8787 --directory .\build-week\judge-viewer
```

Open `http://127.0.0.1:8787`, then drop the final proof bundle into the page.

The viewer does not include sample success data. Its default state is visibly
`NO BUNDLE LOADED` so a screenshot cannot be mistaken for runtime evidence.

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

## Finalization gate

The final redacted bundle must be exported from the authorized Francis proof
path, conform to `proof_bundle.schema.json`, pass both verifier surfaces, and
have its final SHA-256 recorded. A passing bundle must never be hand-authored.
