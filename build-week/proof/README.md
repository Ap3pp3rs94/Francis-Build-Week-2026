# Final proof bundle gate

`final-proof-bundle.json` is intentionally absent.

It may be added only after ATLAS exports it from the final authorized real Docker
proof and confirms all of the following:

- exact submitted repository head;
- terminal CI and CodeQL success for that head;
- exact real proof run ID;
- consumed one-run authority;
- useful `tenant_work_briefing` output;
- correlated host and container namespace identities;
- ready and cleanup receipt bytes and SHA-256 values;
- governed public replay denial;
- zero proof containers remaining;
- unrelated containers and live Orb state unchanged;
- redaction of usernames, full local paths, credentials, tokens, internal denial
  reasons, and unrelated private state; and
- final bundle SHA-256 recorded in `BUILD_WEEK.md`.

Do not hand-author, backfill, or infer a passing bundle.
