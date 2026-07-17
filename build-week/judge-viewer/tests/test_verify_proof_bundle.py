from __future__ import annotations

import copy
import hashlib
import importlib.util
import json
import sys
from pathlib import Path

import pytest

MODULE_PATH = Path(__file__).parents[1] / "verify_proof_bundle.py"
SPEC = importlib.util.spec_from_file_location("verify_proof_bundle", MODULE_PATH)
assert SPEC is not None and SPEC.loader is not None
MODULE = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = MODULE
SPEC.loader.exec_module(MODULE)


def _receipt(kind: str) -> dict[str, str]:
    content = json.dumps({"kind": kind, "status": "verified"}, separators=(",", ":"), sort_keys=True)
    return {"kind": kind, "sha256": hashlib.sha256(content.encode()).hexdigest(), "content_json": content}


@pytest.fixture
def valid_bundle() -> dict[str, object]:
    return {
        "schema": "francis.build_week.proof_bundle.v1",
        "candidate": {"head_sha": "a" * 40, "ci": "success", "codeql": "success"},
        "run": {
            "run_id": "mciso-build-week-final",
            "operation": "tenant_work_briefing",
            "useful_output": "pilot-001",
            "synthetic_input": True,
        },
        "authority": {
            "lease_id": "lease-build-week-final",
            "scope": "managed_copies.container_isolation.execute",
            "consumed": True,
            "replay": {"ok": False, "error": "api_permission_denied"},
        },
        "isolation": {
            "container_id": "c" * 64,
            "image_id": "sha256:" + "d" * 64,
            "network_mode": "none",
            "non_root": True,
            "read_only_rootfs": True,
            "cap_drop": ["ALL"],
            "host_pid": 42001,
            "namespace_pid": 1,
            "namespace_parent_pid": 0,
            "identity_correlated": True,
            "containers_remaining": 0,
        },
        "receipts": [_receipt("ready"), _receipt("cleanup")],
        "limitations": ["Synthetic local pilot; no production tenant or external action."],
    }


def test_valid_bundle_passes(valid_bundle: dict[str, object]) -> None:
    result = MODULE.verify_bundle(valid_bundle)
    assert result.head_sha == "a" * 40
    assert result.useful_output == "pilot-001"
    assert result.receipt_count == 2


def test_tampered_receipt_fails_closed(valid_bundle: dict[str, object]) -> None:
    candidate = copy.deepcopy(valid_bundle)
    candidate["receipts"][0]["content_json"] += " "
    with pytest.raises(ValueError, match="SHA-256 mismatch"):
        MODULE.verify_bundle(candidate)


def test_replay_success_is_rejected(valid_bundle: dict[str, object]) -> None:
    candidate = copy.deepcopy(valid_bundle)
    candidate["authority"]["replay"]["ok"] = True
    with pytest.raises(ValueError, match="authority.replay.ok"):
        MODULE.verify_bundle(candidate)


def test_extra_field_is_rejected(valid_bundle: dict[str, object]) -> None:
    candidate = copy.deepcopy(valid_bundle)
    candidate["claimed_magic"] = True
    with pytest.raises(ValueError, match="keys mismatch"):
        MODULE.verify_bundle(candidate)


def test_nonzero_container_count_is_rejected(valid_bundle: dict[str, object]) -> None:
    candidate = copy.deepcopy(valid_bundle)
    candidate["isolation"]["containers_remaining"] = 1
    with pytest.raises(ValueError, match="containers_remaining"):
        MODULE.verify_bundle(candidate)


def test_cli_json_path_passes(
    valid_bundle: dict[str, object], tmp_path: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    bundle_path = tmp_path / "bundle.json"
    bundle_path.write_text(json.dumps(valid_bundle), encoding="utf-8")

    assert MODULE.main([str(bundle_path), "--json"]) == 0
    output = json.loads(capsys.readouterr().out)
    assert output["ok"] is True
    assert output["useful_output"] == "pilot-001"


def test_duplicate_json_key_is_rejected(tmp_path: Path) -> None:
    bundle_path = tmp_path / "duplicate.json"
    bundle_path.write_text('{"schema":"first","schema":"second"}', encoding="utf-8")

    with pytest.raises(ValueError, match="duplicate key"):
        MODULE.load_bundle(bundle_path)
