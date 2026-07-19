from __future__ import annotations

import hashlib
import re
from html.parser import HTMLParser
from pathlib import Path

VIEWER_ROOT = Path(__file__).parents[1]
APP_PATH = VIEWER_ROOT / "app.js"
INDEX_PATH = VIEWER_ROOT / "index.html"
PROOF_PATH = VIEWER_ROOT.parent / "proof" / "final-proof-bundle.json"
PAGES_ROOT_PATH = VIEWER_ROOT.parent / "index.html"


class _IdCollector(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.ids: set[str] = set()

    def handle_starttag(self, _tag: str, attrs: list[tuple[str, str | None]]) -> None:
        for name, value in attrs:
            if name == "id" and value is not None:
                self.ids.add(value)


def test_official_bundle_is_exactly_bound_to_viewer() -> None:
    app = APP_PATH.read_text(encoding="utf-8")
    match = re.search(r'const EXPECTED_OFFICIAL_BUNDLE_SHA256 = "([0-9a-f]{64})";', app)
    assert match is not None
    expected_hash = hashlib.sha256(PROOF_PATH.read_bytes()).hexdigest()
    assert expected_hash == match.group(1)
    assert f"SHA-256 {expected_hash}" in INDEX_PATH.read_text(encoding="utf-8")


def test_official_loader_uses_same_origin_proof_path_without_credentials() -> None:
    app = APP_PATH.read_text(encoding="utf-8")
    assert 'const OFFICIAL_BUNDLE_URL = "../proof/final-proof-bundle.json";' in app
    assert 'credentials: "omit"' in app
    assert 'referrerPolicy: "no-referrer"' in app


def test_official_loader_controls_are_present_without_embedded_success_state() -> None:
    parser = _IdCollector()
    index = INDEX_PATH.read_text(encoding="utf-8")
    parser.feed(index)
    assert {"load-official", "official-load-label", "official-bundle-hash"} <= parser.ids
    assert "pilot-001" not in index


def test_adversarial_challenge_is_locked_to_the_verified_official_bundle() -> None:
    parser = _IdCollector()
    index = INDEX_PATH.read_text(encoding="utf-8")
    parser.feed(index)
    assert {
        "challenge-panel",
        "run-challenge",
        "challenge-button-label",
        "challenge-receipt",
        "challenge-replay",
        "challenge-cleanup",
        "challenge-summary",
    } <= parser.ids
    assert 'id="run-challenge" class="challenge-button" type="button" disabled' in index

    app = APP_PATH.read_text(encoding="utf-8")
    assert "if (official) unlockChallenge(bundle);" in app
    assert "if (!officialBundleForChallenge) return;" in app
    assert "await verify(candidate);" in app
    assert 'candidate.receipts[0].content_json += " ";' in app
    assert "candidate.authority.replay.ok = true;" in app
    assert "candidate.isolation.containers_remaining = 1;" in app


def test_scorecard_maps_all_four_official_criteria() -> None:
    index = INDEX_PATH.read_text(encoding="utf-8")
    assert "Technological implementation" in index
    assert "Design" in index
    assert "Potential impact" in index
    assert "Quality of idea" in index
    assert 'href="../JUDGE_SCORECARD.md"' in index


def test_hidden_failure_panel_has_an_explicit_css_guard() -> None:
    styles = (VIEWER_ROOT / "styles.css").read_text(encoding="utf-8")
    assert ".failure-panel[hidden] { display: none; }" in styles


def test_pages_root_routes_to_judge_viewer_without_script() -> None:
    root = PAGES_ROOT_PATH.read_text(encoding="utf-8")
    assert 'content="0; url=judge-viewer/"' in root
    assert 'href="judge-viewer/"' in root
    assert "<script" not in root
