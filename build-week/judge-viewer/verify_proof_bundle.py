from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import Any

SCHEMA = "francis.build_week.proof_bundle.v1"
SCOPE = "managed_copies.container_isolation.execute"
OPERATION = "tenant_work_briefing"
MAX_BUNDLE_BYTES = 4 * 1024 * 1024
MAX_RECEIPT_BYTES = 256 * 1024
HEX_40 = re.compile(r"^[0-9a-f]{40}$")
HEX_64 = re.compile(r"^[0-9a-f]{64}$")


class DuplicateKeyError(ValueError):
    pass


def _no_duplicate_keys(pairs: list[tuple[str, Any]]) -> dict[str, Any]:
    result: dict[str, Any] = {}
    for key, value in pairs:
        if key in result:
            raise DuplicateKeyError(f"duplicate key: {key}")
        result[key] = value
    return result


def _load_json(text: str, *, label: str) -> Any:
    try:
        return json.loads(text, object_pairs_hook=_no_duplicate_keys)
    except (json.JSONDecodeError, DuplicateKeyError) as exc:
        raise ValueError(f"{label} is not strict JSON: {exc}") from exc


def _exact_keys(value: Any, expected: set[str], *, label: str) -> dict[str, Any]:
    if not isinstance(value, dict):
        raise ValueError(f"{label} must be an object")
    actual = set(value)
    if actual != expected:
        missing = sorted(expected - actual)
        extra = sorted(actual - expected)
        raise ValueError(f"{label} keys mismatch; missing={missing}; extra={extra}")
    return value


def _strict_bool(value: Any, expected: bool, *, label: str) -> None:
    if type(value) is not bool or value is not expected:
        raise ValueError(f"{label} must be {expected}")


def _strict_int(value: Any, *, label: str, minimum: int = 0) -> int:
    if type(value) is not int or value < minimum:
        raise ValueError(f"{label} must be an integer >= {minimum}")
    return value


def _bounded_text(value: Any, *, label: str, minimum: int = 1, maximum: int = 256) -> str:
    if not isinstance(value, str) or not minimum <= len(value) <= maximum:
        raise ValueError(f"{label} length must be between {minimum} and {maximum}")
    return value


@dataclass(frozen=True)
class VerificationResult:
    head_sha: str
    run_id: str
    useful_output: str
    receipt_count: int
    receipt_hashes: tuple[str, ...]

    def as_dict(self) -> dict[str, Any]:
        return {
            "ok": True,
            "schema": SCHEMA,
            "head_sha": self.head_sha,
            "run_id": self.run_id,
            "useful_output": self.useful_output,
            "receipt_count": self.receipt_count,
            "receipt_hashes": list(self.receipt_hashes),
        }


def verify_bundle(bundle: Any) -> VerificationResult:
    root = _exact_keys(
        bundle,
        {"schema", "candidate", "run", "authority", "isolation", "receipts", "limitations"},
        label="bundle",
    )
    if root["schema"] != SCHEMA:
        raise ValueError(f"schema must equal {SCHEMA}")

    candidate = _exact_keys(root["candidate"], {"head_sha", "ci", "codeql"}, label="candidate")
    head_sha = _bounded_text(candidate["head_sha"], label="candidate.head_sha", minimum=40, maximum=40)
    if not HEX_40.fullmatch(head_sha):
        raise ValueError("candidate.head_sha must be lowercase 40-character hex")
    if candidate["ci"] != "success" or candidate["codeql"] != "success":
        raise ValueError("candidate CI and CodeQL must both be success")

    run = _exact_keys(root["run"], {"run_id", "operation", "useful_output", "synthetic_input"}, label="run")
    run_id = _bounded_text(run["run_id"], label="run.run_id", maximum=128)
    if run["operation"] != OPERATION:
        raise ValueError(f"run.operation must equal {OPERATION}")
    useful_output = _bounded_text(run["useful_output"], label="run.useful_output")
    _strict_bool(run["synthetic_input"], True, label="run.synthetic_input")

    authority = _exact_keys(root["authority"], {"lease_id", "scope", "consumed", "replay"}, label="authority")
    _bounded_text(authority["lease_id"], label="authority.lease_id", maximum=128)
    if authority["scope"] != SCOPE:
        raise ValueError(f"authority.scope must equal {SCOPE}")
    _strict_bool(authority["consumed"], True, label="authority.consumed")
    replay = _exact_keys(authority["replay"], {"ok", "error"}, label="authority.replay")
    _strict_bool(replay["ok"], False, label="authority.replay.ok")
    if replay["error"] != "api_permission_denied":
        raise ValueError("authority.replay.error must equal api_permission_denied")

    isolation = _exact_keys(
        root["isolation"],
        {
            "container_id",
            "image_id",
            "network_mode",
            "non_root",
            "read_only_rootfs",
            "cap_drop",
            "host_pid",
            "namespace_pid",
            "namespace_parent_pid",
            "identity_correlated",
            "containers_remaining",
        },
        label="isolation",
    )
    _bounded_text(isolation["container_id"], label="isolation.container_id", minimum=12, maximum=128)
    _bounded_text(isolation["image_id"], label="isolation.image_id", minimum=12, maximum=128)
    if isolation["network_mode"] != "none":
        raise ValueError("isolation.network_mode must equal none")
    _strict_bool(isolation["non_root"], True, label="isolation.non_root")
    _strict_bool(isolation["read_only_rootfs"], True, label="isolation.read_only_rootfs")
    caps = isolation["cap_drop"]
    if not isinstance(caps, list) or not 1 <= len(caps) <= 8 or any(not isinstance(item, str) for item in caps):
        raise ValueError("isolation.cap_drop must be a bounded string array")
    if "ALL" not in caps:
        raise ValueError("isolation.cap_drop must include ALL")
    _strict_int(isolation["host_pid"], label="isolation.host_pid", minimum=1)
    if _strict_int(isolation["namespace_pid"], label="isolation.namespace_pid") != 1:
        raise ValueError("isolation.namespace_pid must equal 1")
    if _strict_int(isolation["namespace_parent_pid"], label="isolation.namespace_parent_pid") != 0:
        raise ValueError("isolation.namespace_parent_pid must equal 0")
    _strict_bool(isolation["identity_correlated"], True, label="isolation.identity_correlated")
    if _strict_int(isolation["containers_remaining"], label="isolation.containers_remaining") != 0:
        raise ValueError("isolation.containers_remaining must equal 0")

    receipts = root["receipts"]
    if not isinstance(receipts, list) or not 2 <= len(receipts) <= 16:
        raise ValueError("receipts must contain between 2 and 16 entries")
    kinds: set[str] = set()
    hashes: list[str] = []
    for index, raw_receipt in enumerate(receipts):
        receipt = _exact_keys(raw_receipt, {"kind", "sha256", "content_json"}, label=f"receipts[{index}]")
        kind = _bounded_text(receipt["kind"], label=f"receipts[{index}].kind", maximum=64)
        if kind in kinds:
            raise ValueError(f"duplicate receipt kind: {kind}")
        kinds.add(kind)
        expected_hash = _bounded_text(receipt["sha256"], label=f"receipts[{index}].sha256", minimum=64, maximum=64)
        if not HEX_64.fullmatch(expected_hash):
            raise ValueError(f"receipts[{index}].sha256 must be lowercase 64-character hex")
        content_json = _bounded_text(
            receipt["content_json"], label=f"receipts[{index}].content_json", minimum=2, maximum=MAX_RECEIPT_BYTES
        )
        parsed_receipt = _load_json(content_json, label=f"receipts[{index}].content_json")
        if not isinstance(parsed_receipt, dict):
            raise ValueError(f"receipts[{index}].content_json must encode an object")
        actual_hash = hashlib.sha256(content_json.encode("utf-8")).hexdigest()
        if actual_hash != expected_hash:
            raise ValueError(f"receipts[{index}] SHA-256 mismatch")
        hashes.append(actual_hash)
    if not {"ready", "cleanup"}.issubset(kinds):
        raise ValueError("receipts must include ready and cleanup kinds")

    limitations = root["limitations"]
    if not isinstance(limitations, list) or not 1 <= len(limitations) <= 16:
        raise ValueError("limitations must contain between 1 and 16 entries")
    for index, limitation in enumerate(limitations):
        _bounded_text(limitation, label=f"limitations[{index}]", maximum=512)

    return VerificationResult(
        head_sha=head_sha,
        run_id=run_id,
        useful_output=useful_output,
        receipt_count=len(receipts),
        receipt_hashes=tuple(hashes),
    )


def load_bundle(path: Path) -> Any:
    size = path.stat().st_size
    if size > MAX_BUNDLE_BYTES:
        raise ValueError(f"bundle exceeds {MAX_BUNDLE_BYTES} bytes")
    return _load_json(path.read_text(encoding="utf-8"), label="bundle")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Verify a Francis Build Week proof bundle")
    parser.add_argument("bundle", type=Path)
    parser.add_argument("--json", action="store_true", dest="as_json")
    args = parser.parse_args(argv)

    try:
        result = verify_bundle(load_bundle(args.bundle))
    except (OSError, UnicodeError, ValueError) as exc:
        if args.as_json:
            print(json.dumps({"ok": False, "error": str(exc)}, sort_keys=True))
        else:
            print(f"FAIL {exc}", file=sys.stderr)
        return 1

    if args.as_json:
        print(json.dumps(result.as_dict(), sort_keys=True))
    else:
        print(f"PASS schema {SCHEMA}")
        print(f"PASS exact-head CI and CodeQL {result.head_sha}")
        print(f"PASS one-run authority and replay denial {result.run_id}")
        print(f"PASS useful output {result.useful_output}")
        print("PASS isolation identity and exact cleanup")
        print(f"PASS receipt hashes {result.receipt_count}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
