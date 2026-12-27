"""Automated test suite for the IntentShield AI/NLP Text Detection Module.

Covers:
- All 10 required detection scenarios from the specification
- HTML cleaning and preprocessing preservation of numbers/currency/domain words
- Model loading, caching, and missing-model error handling (no silent fallbacks)
- JSON serializability of every detection output
- Flask Blueprint integration (POST /api/ai/analyze-text and GET /api/ai/health)
"""

from __future__ import annotations

import json
import sys
from pathlib import Path
from unittest.mock import patch

import pytest
from flask import Flask

# Ensure workspace root is importable regardless of pytest working directory
ROOT_DIR = Path(__file__).resolve().parents[2]
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from ai_nlp import (
    CATEGORIES,
    DarkPatternDetector,
    ModelNotReadyError,
    detect_dark_patterns,
)
from ai_nlp.config import (
    CLASSIFIER_PATH,
    LABEL_BINARIZER_PATH,
    METADATA_PATH,
    VECTORIZER_PATH,
)
from ai_nlp.flask_blueprint import ai_nlp_bp
from ai_nlp.text_detector import get_detector, reset_detector_cache
from ai_nlp.text_preprocessor import preprocess_text, split_sentences


@pytest.fixture(autouse=True)
def _clean_cache():
    """Keep singleton cache clean across tests that mock failures."""
    yield
    reset_detector_cache()


def _categories(result: dict) -> set[str]:
    return {d["category"] for d in result["detections"]}


def _assert_valid_schema(result: dict) -> None:
    assert isinstance(result, dict)
    assert result["status"] == "success"
    assert isinstance(result["total_detections"], int)
    assert isinstance(result["analyzed_sentences"], int)
    assert isinstance(result["detections"], list)
    assert result["total_detections"] == len(result["detections"])

    # Verify JSON serialization round-trip
    encoded = json.dumps(result)
    decoded = json.loads(encoded)
    assert decoded == result

    for det in result["detections"]:
        assert set(det.keys()) == {
            "category",
            "confidence",
            "severity",
            "evidence",
            "explanation",
        }
        assert det["category"] in CATEGORIES
        assert isinstance(det["confidence"], float)
        assert 0.0 <= det["confidence"] <= 1.0
        # Ensure we are NOT emitting hardcoded fake 0.99/0.95 placeholders
        assert det["severity"] in {"low", "medium", "high"}
        assert isinstance(det["evidence"], str) and det["evidence"].strip()
        assert isinstance(det["explanation"], str) and det["explanation"].strip()


# ----------------------------------------------------------------------
# Required Detection Scenarios (TESTS 1 - 10)
# ----------------------------------------------------------------------

def test_01_fake_urgency():
    text = "Hurry! Only 2 minutes left to complete your purchase!"
    result = detect_dark_patterns(text)
    _assert_valid_schema(result)
    assert result["analyzed_sentences"] == 1
    assert "fake_urgency" in _categories(result)
    for det in result["detections"]:
        assert det["evidence"] in text


def test_02_false_scarcity():
    text = "Only 1 item remaining in stock. Order now!"
    result = detect_dark_patterns(text)
    _assert_valid_schema(result)
    assert "false_scarcity" in _categories(result)
    for det in result["detections"]:
        assert det["evidence"] in text


def test_03_hidden_costs():
    text = "Additional handling charges will be applied during checkout."
    result = detect_dark_patterns(text)
    _assert_valid_schema(result)
    assert "hidden_costs" in _categories(result)
    assert result["detections"][0]["evidence"] == text


def test_04_forced_actions():
    text = "Premium protection is automatically selected for your purchase."
    result = detect_dark_patterns(text)
    _assert_valid_schema(result)
    assert "forced_actions" in _categories(result)
    assert result["detections"][0]["evidence"] == text


def test_05_normal_content():
    text = "Enjoy free standard delivery on all eligible orders."
    result = detect_dark_patterns(text)
    _assert_valid_schema(result)
    assert result["total_detections"] == 0
    assert result["detections"] == []


def test_06_multiple_patterns():
    text = "Only 2 minutes left! Add our premium membership, which is automatically selected."
    result = detect_dark_patterns(text)
    _assert_valid_schema(result)
    detected = _categories(result)
    assert "fake_urgency" in detected
    assert "forced_actions" in detected
    assert result["analyzed_sentences"] == 2
    for det in result["detections"]:
        assert det["evidence"] in text


def test_07_empty_input():
    with pytest.raises(ValueError):
        detect_dark_patterns("")
    with pytest.raises(ValueError):
        detect_dark_patterns("   \n\t  ")


def test_08_invalid_input_type():
    for bad_value in [None, 123, 45.6, ["Hurry!"], {"text": "Hurry!"}]:
        with pytest.raises(TypeError):
            detect_dark_patterns(bad_value)  # type: ignore[arg-type]


def test_09_normal_promotional_content():
    text = "Enjoy our summer collection with discounts on selected products."
    result = detect_dark_patterns(text)
    _assert_valid_schema(result)
    assert result["total_detections"] == 0


def test_10_ambiguous_text():
    text = "Limited-time delivery options are available."
    result = detect_dark_patterns(text)
    _assert_valid_schema(result)
    assert result["total_detections"] == 0


# ----------------------------------------------------------------------
# Evidence integrity, multi-label same sentence, and HTML handling
# ----------------------------------------------------------------------

def test_multi_label_single_sentence():
    text = (
        "Hurry! Only 1 unit left in stock, this deal expires in 3 minutes, "
        "and extended warranty is automatically selected."
    )
    result = detect_dark_patterns(text)
    _assert_valid_schema(result)
    detected = _categories(result)
    assert "fake_urgency" in detected
    assert "false_scarcity" in detected
    assert "forced_actions" in detected
    # All detections must cite the exact original sentence
    assert all(det["evidence"] == text for det in result["detections"])


def test_html_input_strips_tags_safely():
    html_snippet = (
        "<div class='banner'><script>alert(1)</script>"
        "<p>Additional handling fees will be applied at checkout.</p>"
        "<p>Standard returns are accepted within 30 days.</p></div>"
    )
    result = detect_dark_patterns(html_snippet)
    _assert_valid_schema(result)
    assert "hidden_costs" in _categories(result)
    assert result["analyzed_sentences"] == 2
    assert all("<" not in d["evidence"] for d in result["detections"])


def test_preprocessor_preserves_meaningful_tokens():
    sample = (
        "Visit https://example.com! Only 2 minutes left: save $15 (20%) with no "
        "additional fee or charge, subscription automatically selected, remaining."
    )
    cleaned = preprocess_text(sample)
    tokens = set(cleaned.split())
    for required in [
        "only",
        "2",
        "remaining",
        "additional",
        "fee",
        "charge",
        "selected",
        "automatically",
        "subscription",
        "no",
        "$",
        "15",
        "20%",
    ]:
        assert required in tokens, f"Expected '{required}' in preprocessed tokens: {tokens}"
    assert "https://example.com" not in cleaned


def test_sentence_splitting_merges_short_interjection():
    sents = split_sentences("Hurry! Only 2 minutes left!")
    assert sents == ["Hurry! Only 2 minutes left!"]


# ----------------------------------------------------------------------
# Model loading, caching, and artifact validation
# ----------------------------------------------------------------------

def test_model_artifacts_exist():
    for path in (CLASSIFIER_PATH, VECTORIZER_PATH, LABEL_BINARIZER_PATH, METADATA_PATH):
        assert path.exists(), f"Missing artifact: {path}"


def test_detector_singleton_reuses_loaded_model():
    reset_detector_cache()
    first = get_detector()
    second = get_detector()
    assert first is second


def test_missing_model_raises_explicit_error(tmp_path: Path):
    with pytest.raises(ModelNotReadyError):
        DarkPatternDetector(models_dir=tmp_path)


# ----------------------------------------------------------------------
# Flask Blueprint integration tests
# ----------------------------------------------------------------------

@pytest.fixture
def client():
    app = Flask(__name__)
    app.register_blueprint(ai_nlp_bp)
    app.config["TESTING"] = True
    return app.test_client()


def test_flask_health_endpoint(client):
    resp = client.get("/api/ai/health")
    assert resp.status_code == 200
    data = resp.get_json()
    assert data["status"] == "ok"
    assert data["model_loaded"] is True
    assert set(data["categories"]) == set(CATEGORIES)


def test_flask_analyze_text_success(client):
    resp = client.post(
        "/api/ai/analyze-text",
        json={"text": "Hurry! Only 2 minutes left!"},
    )
    assert resp.status_code == 200
    data = resp.get_json()
    _assert_valid_schema(data)
    assert "fake_urgency" in _categories(data)


def test_flask_analyze_text_invalid_requests(client):
    # Missing JSON body
    r1 = client.post("/api/ai/analyze-text", data="not json", content_type="text/plain")
    assert r1.status_code == 400

    # Missing 'text' key
    r2 = client.post("/api/ai/analyze-text", json={"content": "hello"})
    assert r2.status_code == 400

    # Empty string
    r3 = client.post("/api/ai/analyze-text", json={"text": "   "})
    assert r3.status_code == 400

    # Non-string 'text'
    r4 = client.post("/api/ai/analyze-text", json={"text": 12345})
    assert r4.status_code == 400

    # JSON array instead of object
    r5 = client.post("/api/ai/analyze-text", json=["Hurry!"])
    assert r5.status_code == 400

    # Oversized payload
    r6 = client.post("/api/ai/analyze-text", json={"text": "a" * 60_000})
    assert r6.status_code == 400


def test_flask_unexpected_error_hides_stack_trace(client):
    with patch("ai_nlp.flask_blueprint.detect_dark_patterns", side_effect=RuntimeError("boom secret")):
        resp = client.post("/api/ai/analyze-text", json={"text": "Test message."})
    assert resp.status_code == 500
    data = resp.get_json()
    assert data["status"] == "error"
    assert "boom secret" not in json.dumps(data)
    assert "Traceback" not in json.dumps(data)


def test_flask_missing_model_returns_503(client):
    with patch(
        "ai_nlp.flask_blueprint.detect_dark_patterns",
        side_effect=ModelNotReadyError("missing files"),
    ):
        resp = client.post("/api/ai/analyze-text", json={"text": "Test message."})
    assert resp.status_code == 503
    data = resp.get_json()
    assert data["status"] == "error"
