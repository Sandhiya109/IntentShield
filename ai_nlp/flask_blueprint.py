"""Independent Flask Blueprint for integrating IntentShield AI/NLP detection.

This module intentionally does NOT create or replace the main Flask application.
Register it from your existing Flask app with:

    from ai_nlp.flask_blueprint import ai_nlp_bp
    app.register_blueprint(ai_nlp_bp)

Exposed endpoints:
    POST /api/ai/analyze-text   Analyze website text for dark patterns.
    GET  /api/ai/health         Lightweight readiness check for the NLP model.
"""

from __future__ import annotations

import logging

from flask import Blueprint, jsonify, request

from .text_detector import ModelNotReadyError, detect_dark_patterns, get_detector

logger = logging.getLogger(__name__)

ai_nlp_bp = Blueprint("ai_nlp", __name__, url_prefix="/api/ai")


@ai_nlp_bp.route("/health", methods=["GET"])
def health_check():
    """Report whether the NLP model artifacts are loaded and ready."""
    try:
        detector = get_detector()
        return (
            jsonify(
                {
                    "status": "ok",
                    "model_loaded": True,
                    "categories": detector.categories,
                }
            ),
            200,
        )
    except ModelNotReadyError:
        logger.exception("IntentShield NLP model artifacts are not ready.")
        return (
            jsonify(
                {
                    "status": "error",
                    "model_loaded": False,
                    "error": "AI/NLP model artifacts are unavailable.",
                }
            ),
            503,
        )


@ai_nlp_bp.route("/analyze-text", methods=["POST"])
def analyze_text():
    """Analyze submitted website text and return structured detections JSON."""
    payload = request.get_json(silent=True)
    if payload is None or not isinstance(payload, dict):
        return (
            jsonify(
                {
                    "status": "error",
                    "error": "Request body must be a valid JSON object containing a 'text' string.",
                }
            ),
            400,
        )

    if "text" not in payload:
        return (
            jsonify(
                {
                    "status": "error",
                    "error": "Missing required field: 'text'.",
                }
            ),
            400,
        )

    raw_text = payload["text"]
    if not isinstance(raw_text, str):
        return (
            jsonify(
                {
                    "status": "error",
                    "error": "Field 'text' must be a string.",
                }
            ),
            400,
        )

    try:
        result = detect_dark_patterns(raw_text)
        return jsonify(result), 200
    except (TypeError, ValueError) as exc:
        return (
            jsonify(
                {
                    "status": "error",
                    "error": str(exc),
                }
            ),
            400,
        )
    except ModelNotReadyError:
        logger.exception("IntentShield NLP model failed to load during request.")
        return (
            jsonify(
                {
                    "status": "error",
                    "error": "AI/NLP detection model is currently unavailable.",
                }
            ),
            503,
        )
    except Exception:
        # Log internally without exposing stack traces to API callers
        logger.exception("Unexpected error during dark-pattern text analysis.")
        return (
            jsonify(
                {
                    "status": "error",
                    "error": "An internal error occurred while analyzing text.",
                }
            ),
            500,
        )
