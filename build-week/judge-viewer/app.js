"use strict";

const EXPECTED_SCHEMA = "francis.build_week.proof_bundle.v1";
const EXPECTED_SCOPE = "managed_copies.container_isolation.execute";
const EXPECTED_OPERATION = "tenant_work_briefing";
const MAX_FILE_BYTES = 4 * 1024 * 1024;

const byId = (id) => document.getElementById(id);
const stages = [...document.querySelectorAll(".stage")];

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
  byId("overall-dot").className = "status-dot neutral";
  byId("overall-status").textContent = "NO BUNDLE LOADED";
  byId("failure-panel").hidden = true;
  byId("metric-authority").textContent = "—";
  byId("metric-result").textContent = "—";
  byId("metric-replay").textContent = "—";
  byId("metric-containers").textContent = "—";
  stages.forEach((stage) => { stage.className = "stage"; stage.querySelector(".stage-state").textContent = "WAITING"; });
}

function render(data) {
  byId("overall-dot").className = "status-dot success";
  byId("overall-status").textContent = "VERIFIED BUNDLE";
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
}

function fail(message) {
  reset();
  byId("overall-dot").className = "status-dot failure";
  byId("overall-status").textContent = "BUNDLE REJECTED";
  byId("failure-panel").hidden = false;
  byId("failure-message").textContent = message;
}

async function loadFile(file) {
  reset();
  if (!file) return;
  if (file.size > MAX_FILE_BYTES) return fail(`Bundle exceeds ${MAX_FILE_BYTES} bytes.`);
  try {
    const bundle = JSON.parse(await file.text());
    render(await verify(bundle));
  } catch (error) {
    fail(error instanceof Error ? error.message : String(error));
  }
}

const input = byId("bundle-input");
const dropZone = byId("drop-zone");
input.addEventListener("change", () => loadFile(input.files?.[0]));
for (const eventName of ["dragenter", "dragover"]) {
  dropZone.addEventListener(eventName, (event) => { event.preventDefault(); dropZone.classList.add("dragging"); });
}
for (const eventName of ["dragleave", "drop"]) {
  dropZone.addEventListener(eventName, (event) => { event.preventDefault(); dropZone.classList.remove("dragging"); });
}
dropZone.addEventListener("drop", (event) => loadFile(event.dataTransfer?.files?.[0]));

reset();
