# Final proof bundle

`final-proof-bundle.json` was deterministically exported from the authorized
real Docker proof `mciso2-20260717T220607Z-r5`.

Bundle SHA-256:

```text
61da4adddf43b820e6c51adb49e2733b38cd2feb8b2e5d86da232e56595097b6
```

The exporter confirmed the original Francis candidate head and terminal CI and
CodeQL, exact run lineage, consumed one-run authority and public replay denial,
useful output, correlated host/container namespace identities, exact cleanup,
zero remaining proof containers, and receipt-byte SHA-256 equality. Embedded
records contain no username, full local path, credential marker, token, or
internal denial reason.

Run the independent verifier from the judge repository root:

```powershell
python .\build-week\judge-viewer\verify_proof_bundle.py `
  .\build-week\proof\final-proof-bundle.json
```

The proof remains a bounded synthetic local pilot. It is not evidence of a
production multi-tenant deployment or Stage 18 closure.
