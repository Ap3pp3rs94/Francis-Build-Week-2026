"use strict";

const EXPECTED_SCHEMA = "francis.build_week.proof_bundle.v1";
const EXPECTED_SCOPE = "managed_copies.container_isolation.execute";
const EXPECTED_OPERATION = "tenant_work_briefing";
const EXPECTED_OFFICIAL_BUNDLE_SHA256 = "61da4adddf43b820e6c51adb49e2733b38cd2feb8b2e5d86da232e56595097b6";
const OFFICIAL_BUNDLE_URL = "../proof/final-proof-bundle.json";
const MAX_FILE_BYTES = 4 * 1024 * 1024;

const byId = (id) => document.getElementById(id);
const stages = [...document.querySelectorAll(".stage")];
let officialBundleForChallenge = null;

function exactKeys(value, expected, label) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(`${label} must be an object`);
  const actual = Object.keys(value).sort();
  const wanted = [...expected].sort();
  if (actual.length !== wanted.length || actual.some((key, index) => key !== wanted[index])) {
    throw new Error(`${label} has missing or unexpected fields`);
  }
  return value;
}

function text(value, label, min = 1, max = 256) {
  if (typeof value !== "string" || value.length < min || value.length > max) throw new Error(`${label} is invalid`);
  return value;
}

function boolean(value, expected, label) {
  if (typeof value !== "boolean" || value !== expected) throw new Error(`${label} must be ${expected}`);
}

function integer(value, label, min = 0) {
  if (!Number.isInteger(value) || value < min) throw new Error(`${label} must be an integer >= ${min}`);
  return value;
}

async function sha256(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function verify(bundle) {
  const root = exactKeys(bundle, ["schema", "candidate", "run", "authority", "isolation", "receipts", "limitations"], "bundle");
  if (root.schema !== EXPECTED_SCHEMA) throw new Error(`schema must equal ${EXPECTED_SCHEMA}`);

  const candidate = exactKeys(root.candidate, ["head_sha", "ci", "codeql"], "candidate");
  const head = text(candidate.head_sha, "candidate.head_sha", 40, 40);
  if (!/^[0-9a-f]{40}$/.test(head)) throw new Error("candidate.head_sha must be lowercase hex");
  if (candidate.ci !== "success" || candidate.codeql !== "success") throw new Error("exact-head CI and CodeQL must both be success");

  const run = exactKeys(root.run, ["run_id", "operation", "useful_output", "synthetic_input"], "run");
  text(run.run_id, "run.run_id", 1, 128);
  if (run.operation !== EXPECTED_OPERATION) throw new Error(`operation must equal ${EXPECTED_OPERATION}`);
  text(run.useful_output, "run.useful_output");
  boolean(run.synthetic_input, true, "run.synthetic_input");

  const authority = exactKeys(root.authority, ["lease_id", "scope", "consumed", "replay"], "authority");
  text(authority.lease_id, "authority.lease_id", 1, 128);
  if (authority.scope !== EXPECTED_SCOPE) throw new Error(`scope must equal ${EXPECTED_SCOPE}`);
  boolean(authority.consumed, true, "authority.consumed");
  const replay = exactKeys(authority.replay, ["ok", "error"], "authority.replay");
  boolean(replay.ok, false, "authority.replay.ok");
  if (replay.error !== "api_permission_denied") throw new Error("replay must return api_permission_denied");

  const isolation = exactKeys(root.isolation, ["container_id", "image_id", "network_mode", "non_root", "read_only_rootfs", "cap_drop", "host_pid", "namespace_pid", "namespace_parent_pid", "identity_correlated", "containers_remaining"], "isolation");
  text(isolation.container_id, "isolation.container_id", 12, 128);
  text(isolation.image_id, "isolation.image_id", 12, 128);
  if (isolation.network_mode !== "none") throw new Error("network_mode must equal none");
  boolean(isolation.non_root, true, "isolation.non_root");
  boolean(isolation.read_only_rootfs, true, "isolation.read_only_rootfs");
  if (!Array.isArray(isolation.cap_drop) || !isolation.cap_drop.includes("ALL")) throw new Error("cap_drop must include ALL");
  integer(isolation.host_pid, "isolation.host_pid", 1);
  if (integer(isolation.namespace_pid, "isolation.namespace_pid") !== 1) throw new Error("namespace_pid must equal 1");
  if (integer(isolation.namespace_parent_pid, "isolation.namespace_parent_pid") !== 0) throw new Error("namespace_parent_pid must equal 0");
  boolean(isolation.identity_correlated, true, "isolation.identity_correlated");
  if (integer(isolation.containers_remaining, "isolation.containers_remaining") !== 0) throw new Error("containers_remaining must equal 0");

  if (!Array.isArray(root.receipts) || root.receipts.length < 2 || root.receipts.length > 16) throw new Error("receipts must contain 2–16 entries");
  const verifiedReceipts = [];
  const kinds = new Set();
  for (const [index, raw] of root.receipts.entries()) {
    const receipt = exactKeys(raw, ["kind", "sha256", "content_json"], `receipts[${index}]`);
    const kind = text(receipt.kind, `receipts[${index}].kind`, 1, 64);
    if (kinds.has(kind)) throw new Error(`duplicate receipt kind: ${kind}`);
    kinds.add(kind);
    const expected = text(receipt.sha256, `receipts[${index}].sha256`, 64, 64);
    if (!/^[0-9a-f]{64}$/.test(expected)) throw new Error(`receipts[${index}].sha256 must be lowercase hex`);
    const content = text(receipt.content_json, `receipts[${index}].content_json`, 2, 262144);
    const parsed = JSON.parse(content);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error(`receipts[${index}] must encode an object`);
    const actual = await sha256(content);
    if (actual !== expected) throw new Error(`${kind} receipt SHA-256 mismatch`);
    verifiedReceipts.push({ kind, sha256: actual });
  }
  if (!kinds.has("ready") || !kinds.has("cleanup")) throw new Error("ready and cleanup receipts are required");

  if (!Array.isArray(root.limitations) || root.limitations.length < 1 || root.limitations.length > 16) throw new Error("limitations must contain 1–16 entries");
  root.limitations.forEach((item, index) => text(item, `limitations[${index}]`, 1, 512));
  return { candidate, run, authority, isolation, receipts: verifiedReceipts, limitations: root.limitations };
}

function reset() {
  officialBundleForChallenge = null;
  byId("overall-dot").className = "status-dot neutral";
  byId("overall-status").textContent = "NO BUNDLE LOADED";
  byId("candidate-sha").textContent = "Candidate —";
  byId("failure-panel").hidden = true;
  byId("failure-message").textContent = "";
  byId("metric-authority").textContent = "—";
  byId("metric-result").textContent = "—";
  byId("metric-replay").textContent = "—";
  byId("metric-containers").textContent = "—";
  stages.forEach((stage) => { stage.className = "stage"; stage.querySelector(".stage-state").textContent = "WAITING"; });

  byId("authority-detail").textContent = "One actor, one scope, one consumable lease.";
  byId("isolation-detail").textContent = "Fixed identity, no network, non-root, bounded execution.";
  byId("result-detail").textContent = "Useful output must survive independent recomputation.";
  byId("cleanup-detail").textContent = "The proof-owned runtime must be absent.";
  byId("replay-detail").textContent = "Consumed authority must have zero second effect.";

  byId("identity-badge").className = "badge neutral";
  byId("identity-badge").textContent = "UNVERIFIED";
  byId("host-pid").textContent = "—";
  byId("namespace-pid").textContent = "—";
  byId("parent-pid").textContent = "—";
  byId("image-id").textContent = "—";

  byId("receipt-badge").className = "badge neutral";
  byId("receipt-badge").textContent = "0 / 0";
  const empty = document.createElement("p");
  empty.className = "empty";
  empty.textContent = "No receipt bytes loaded.";
  byId("receipt-list").replaceChildren(empty);

  const limitation = document.createElement("li");
  limitation.textContent = "No bundle loaded. No success state is being simulated.";
  byId("limitations").replaceChildren(limitation);

  byId("load-official").className = "official-load";
  byId("load-official").removeAttribute("aria-busy");
  byId("official-load-label").textContent = "LOAD OFFICIAL FROZEN PROOF";
  resetChallenge();
}

function resetChallenge() {
  const panel = byId("challenge-panel");
  panel.className = "challenge-panel";
  const button = byId("run-challenge");
  button.disabled = true;
  button.removeAttribute("aria-busy");
  byId("challenge-button-label").textContent = "VERIFY OFFICIAL PROOF FIRST";
  for (const id of ["receipt", "replay", "cleanup"]) {
    const attack = byId(`challenge-${id}`);
    attack.className = "attack waiting";
    attack.querySelector("small").textContent = "WAITING";
  }
  byId("challenge-summary").textContent = "Challenge locked until the official proof is verified.";
}

function unlockChallenge(bundle) {
  officialBundleForChallenge = bundle;
  const button = byId("run-challenge");
  button.disabled = false;
  byId("challenge-button-label").textContent = "RUN 3 ATTACKS AGAINST THIS PROOF";
  byId("challenge-summary").textContent = "Ready. Every attack must fail closed for this challenge to pass.";
}

function updateAttack(id, state, message) {
  const attack = byId(`challenge-${id}`);
  attack.className = `attack ${state}`;
  attack.querySelector("small").textContent = message;
}

function cloneOfficialBundle() {
  return JSON.parse(JSON.stringify(officialBundleForChallenge));
}

async function runChallenge() {
  if (!officialBundleForChallenge) return;
  const panel = byId("challenge-panel");
  const button = byId("run-challenge");
  panel.className = "challenge-panel running";
  button.disabled = true;
  button.setAttribute("aria-busy", "true");
  byId("challenge-button-label").textContent = "ATTACKING VERIFIED COPY…";
  byId("challenge-summary").textContent = "Three derived copies are being tested in memory.";

  const attacks = [
    {
      id: "receipt",
      expected: "receipt SHA-256 mismatch",
      mutate(candidate) { candidate.receipts[0].content_json += " "; },
    },
    {
      id: "replay",
      expected: "authority.replay.ok must be false",
      mutate(candidate) { candidate.authority.replay.ok = true; },
    },
    {
      id: "cleanup",
      expected: "containers_remaining must equal 0",
      mutate(candidate) { candidate.isolation.containers_remaining = 1; },
    },
  ];

  const unexpected = [];
  for (const attack of attacks) {
    updateAttack(attack.id, "running", "TESTING");
    const candidate = cloneOfficialBundle();
    attack.mutate(candidate);
    try {
      await verify(candidate);
      unexpected.push(`${attack.id}: verifier accepted weakened evidence`);
      updateAttack(attack.id, "failed", "NOT REJECTED");
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (message.includes(attack.expected)) {
        updateAttack(attack.id, "rejected", "REJECTED");
      } else {
        unexpected.push(`${attack.id}: unexpected rejection: ${message}`);
        updateAttack(attack.id, "failed", "WRONG FAILURE");
      }
    }
  }

  button.disabled = false;
  button.removeAttribute("aria-busy");
  if (unexpected.length) {
    panel.className = "challenge-panel failed";
    byId("challenge-button-label").textContent = "CHALLENGE FAILED — RUN AGAIN";
    byId("challenge-summary").textContent = unexpected.join(" | ");
    return;
  }
  panel.className = "challenge-panel passed";
  byId("challenge-button-label").textContent = "CHALLENGE PASSED — RUN AGAIN";
  byId("challenge-summary").textContent = "3 / 3 ATTACKS REJECTED. The verified proof remained unchanged.";
}

function render(data, source = {}) {
  byId("overall-dot").className = "status-dot success";
  byId("overall-status").textContent = source.official ? "OFFICIAL PROOF VERIFIED" : "BUNDLE INTERNALLY VERIFIED";
  byId("candidate-sha").textContent = `Candidate ${data.candidate.head_sha.slice(0, 12)}`;
  byId("metric-authority").textContent = "ONE RUN";
  byId("metric-result").textContent = data.run.useful_output;
  byId("metric-replay").textContent = "DENIED";
  byId("metric-containers").textContent = String(data.isolation.containers_remaining);

  stages.forEach((stage) => {
    stage.className = `stage ${stage.dataset.stage === "replay" ? "denied" : "verified"}`;
    stage.querySelector(".stage-state").textContent = stage.dataset.stage === "replay" ? "DENIED" : "VERIFIED";
  });
  byId("authority-detail").textContent = `${data.authority.lease_id} consumed for one exact scope.`;
  byId("isolation-detail").textContent = `No network. Non-root. Read-only rootfs. Host PID ${data.isolation.host_pid}.`;
  byId("result-detail").textContent = `${data.run.operation} independently accepted ${data.run.useful_output}.`;
  byId("cleanup-detail").textContent = `${data.isolation.containers_remaining} proof containers remain.`;
  byId("replay-detail").textContent = data.authority.replay.error;

  byId("identity-badge").className = "badge success";
  byId("identity-badge").textContent = "CORRELATED";
  byId("host-pid").textContent = String(data.isolation.host_pid);
  byId("namespace-pid").textContent = String(data.isolation.namespace_pid);
  byId("parent-pid").textContent = String(data.isolation.namespace_parent_pid);
  byId("image-id").textContent = data.isolation.image_id;

  byId("receipt-badge").className = "badge success";
  byId("receipt-badge").textContent = `${data.receipts.length} / ${data.receipts.length}`;
  const list = byId("receipt-list");
  list.replaceChildren(...data.receipts.map((receipt) => {
    const row = document.createElement("div");
    row.className = "receipt";
    const kind = document.createElement("strong");
    kind.textContent = receipt.kind;
    const hash = document.createElement("code");
    hash.textContent = receipt.sha256;
    const state = document.createElement("span");
    state.textContent = "HASH MATCH";
    row.append(kind, hash, state);
    return row;
  }));

  const limitations = byId("limitations");
  limitations.replaceChildren(...data.limitations.map((value) => {
    const item = document.createElement("li");
    item.textContent = value;
    return item;
  }));

  if (source.official) {
    byId("load-official").className = "official-load verified";
    byId("official-load-label").textContent = "OFFICIAL PROOF VERIFIED";
  }
}

function fail(message, official = false) {
  reset();
  byId("overall-dot").className = "status-dot failure";
  byId("overall-status").textContent = "BUNDLE REJECTED";
  byId("failure-panel").hidden = false;
  byId("failure-message").textContent = message;
  if (official) {
    byId("load-official").className = "official-load rejected";
    byId("official-load-label").textContent = "OFFICIAL PROOF REJECTED";
  }
}

async function loadText(rawText, { official = false } = {}) {
  reset();
  if (new TextEncoder().encode(rawText).byteLength > MAX_FILE_BYTES) {
    return fail(`Bundle exceeds ${MAX_FILE_BYTES} bytes.`, official);
  }
  try {
    const bundleSha256 = await sha256(rawText);
    if (official && bundleSha256 !== EXPECTED_OFFICIAL_BUNDLE_SHA256) {
      throw new Error("Official bundle SHA-256 mismatch");
    }
    const bundle = JSON.parse(rawText);
    render(await verify(bundle), { official, bundleSha256 });
    if (official) unlockChallenge(bundle);
  } catch (error) {
    fail(error instanceof Error ? error.message : String(error), official);
  }
}

async function loadFile(file) {
  if (!file) return;
  if (file.size > MAX_FILE_BYTES) return fail(`Bundle exceeds ${MAX_FILE_BYTES} bytes.`);
  await loadText(await file.text());
}

async function loadOfficial() {
  reset();
  const button = byId("load-official");
  button.className = "official-load loading";
  button.setAttribute("aria-busy", "true");
  byId("official-load-label").textContent = "READING EXACT BUNDLE…";
  try {
    const response = await fetch(OFFICIAL_BUNDLE_URL, {
      cache: "no-store",
      credentials: "omit",
      referrerPolicy: "no-referrer",
    });
    if (!response.ok) throw new Error(`Official bundle request failed with HTTP ${response.status}`);
    const length = Number(response.headers.get("content-length") || 0);
    if (length > MAX_FILE_BYTES) throw new Error(`Bundle exceeds ${MAX_FILE_BYTES} bytes.`);
    await loadText(await response.text(), { official: true });
  } catch (error) {
    fail(error instanceof Error ? error.message : String(error), true);
  } finally {
    button.removeAttribute("aria-busy");
  }
}

const input = byId("bundle-input");
const dropZone = byId("drop-zone");
byId("load-official").addEventListener("click", loadOfficial);
byId("run-challenge").addEventListener("click", runChallenge);
input.addEventListener("change", () => loadFile(input.files?.[0]));
for (const eventName of ["dragenter", "dragover"]) {
  dropZone.addEventListener(eventName, (event) => { event.preventDefault(); dropZone.classList.add("dragging"); });
}
for (const eventName of ["dragleave", "drop"]) {
  dropZone.addEventListener(eventName, (event) => { event.preventDefault(); dropZone.classList.remove("dragging"); });
}
dropZone.addEventListener("drop", (event) => loadFile(event.dataTransfer?.files?.[0]));

reset();
