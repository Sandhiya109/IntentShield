"""Reusable ML-powered dark-pattern detection engine for IntentShield.

Loads the trained TF-IDF vectorizer, MultiLabelBinarizer, OneVsRest
LogisticRegression classifier, and validation-tuned per-category thresholds once
and exposes `detect_dark_patterns(website_text: str) -> dict`.

Key guarantees:
- Genuine Scikit-learn multi-label prediction (no keyword-only shortcuts).
- Never fabricates evidence: every detection quotes the exact original sentence.
- Never assigns artificial 0.95/0.99 confidence scores: reports model-derived
  probabilities rounded to 4 decimal places.
- Fails loudly with ModelNotReadyError if artifacts are missing or invalid
  instead of returning fake fallback predictions.
"""

from __future__ import annotations

import json
import threading
from pathlib import Path
from typing import Any, Dict, List, Optional

import joblib
import numpy as np

from .config import (
    BASE_SEVERITY,
    CATEGORY_EXPLANATIONS,
    CLASSIFIER_PATH,
    DEFAULT_THRESHOLD,
    LABEL_BINARIZER_PATH,
    METADATA_PATH,
    MODELS_DIR,
    NEGATION_SCOPE_WINDOW,
    VECTORIZER_PATH,
)
from .text_preprocessor import preprocess_for_model, split_sentences, validate_text_input


class ModelNotReadyError(RuntimeError):
    """Raised when required trained model artifacts are missing or unreadable."""


def _compute_severity(category: str, confidence: float, threshold: float) -> str:
    """Map category risk and model probability relative to threshold to a severity tier."""
    margin = confidence - threshold
    base = BASE_SEVERITY.get(category, "medium")

    if base == "high":
        if margin >= 0.12 or confidence >= 0.72:
            return "high"
        return "medium"

    if margin >= 0.22 or confidence >= 0.80:
        return "high"
    if margin >= 0.08 or confidence >= 0.62:
        return "medium"
    return "low"


class DarkPatternDetector:
    """Thread-safe wrapper around the trained IntentShield multi-label NLP pipeline."""

    def __init__(self, models_dir: Path = MODELS_DIR) -> None:
        self.models_dir = Path(models_dir)
        self.classifier = None
        self.vectorizer = None
        self.label_binarizer = None
        self.categories: List[str] = []
        self.thresholds: Dict[str, float] = {}
        self.metadata: Dict[str, Any] = {}
        self._load_artifacts()

    def _load_artifacts(self) -> None:
        """Load trained joblib artifacts and validation metadata strictly."""
        classifier_file = self.models_dir / CLASSIFIER_PATH.name
        vectorizer_file = self.models_dir / VECTORIZER_PATH.name
        binarizer_file = self.models_dir / LABEL_BINARIZER_PATH.name
        metadata_file = self.models_dir / METADATA_PATH.name

        missing = [
            p.name
            for p in (classifier_file, vectorizer_file, binarizer_file)
            if not p.exists()
        ]
        if missing:
            raise ModelNotReadyError(
                f"Missing trained model artifact(s) in {self.models_dir}: {', '.join(missing)}. "
                "Run `python -m ai_nlp.train_model` to generate them."
            )

        try:
            self.classifier = joblib.load(classifier_file)
            self.vectorizer = joblib.load(vectorizer_file)
            self.label_binarizer = joblib.load(binarizer_file)
            if metadata_file.exists():
                with metadata_file.open("r", encoding="utf-8") as fp:
                    self.metadata = json.load(fp)
            else:
                self.metadata = {}
        except Exception as exc:
            raise ModelNotReadyError(
                f"Failed to load trained model artifacts from {self.models_dir}: {exc}"
            ) from exc

        self.categories = [str(c) for c in self.label_binarizer.classes_]
        self.negation_scope_window = int(
            self.metadata.get("negation_scope_window", NEGATION_SCOPE_WINDOW)
        )
        raw_thresholds = self.metadata.get("thresholds", {})
        self.thresholds = {
            cat: float(raw_thresholds.get(cat, DEFAULT_THRESHOLD))
            for cat in self.categories
        }

    def detect(self, website_text: str) -> Dict[str, Any]:
        """Analyze website text and return structured dark-pattern detections.

        Args:
            website_text: Raw plain text or HTML snippet extracted from a webpage.

        Returns:
            JSON-serializable dict with keys:
              - status: "success"
              - total_detections: int
              - detections: list of detection dicts containing category,
                confidence (model probability, NOT factual certainty), severity,
                evidence (exact original sentence), and explanation.
              - analyzed_sentences: int
        """
        validate_text_input(website_text, allow_empty=False)
        sentences = split_sentences(website_text)

        if not sentences:
            return {
                "status": "success",
                "total_detections": 0,
                "detections": [],
                "analyzed_sentences": 0,
            }

        preprocessed = [
            preprocess_for_model(sent, negation_window=self.negation_scope_window)
            for sent in sentences
        ]

        # Only run inference on sentences that retain at least one meaningful token
        valid_indices = [i for i, proc in enumerate(preprocessed) if proc]
        detections: List[Dict[str, Any]] = []

        if valid_indices:
            matrix = self.vectorizer.transform([preprocessed[i] for i in valid_indices])
            probabilities = np.asarray(self.classifier.predict_proba(matrix), dtype=float)

            for row_offset, sent_idx in enumerate(valid_indices):
                original_sentence = sentences[sent_idx]
                row_probs = probabilities[row_offset]

                # Allow multiple categories to be detected from the same sentence
                for col_idx, category in enumerate(self.categories):
                    prob = float(row_probs[col_idx])
                    threshold = self.thresholds[category]
                    if prob >= threshold:
                        rounded_conf = round(prob, 4)
                        detections.append(
                            {
                                "category": category,
                                "confidence": rounded_conf,
                                "severity": _compute_severity(category, rounded_conf, threshold),
                                "evidence": original_sentence,
                                "explanation": CATEGORY_EXPLANATIONS.get(
                                    category,
                                    f"Potential {category.replace('_', ' ')} pattern detected.",
                                ),
                            }
                        )

        return {
            "status": "success",
            "total_detections": len(detections),
            "detections": detections,
            "analyzed_sentences": len(sentences),
        }


_DETECTOR_LOCK = threading.Lock()
_DEFAULT_DETECTOR: Optional[DarkPatternDetector] = None


def get_detector(models_dir: Path = MODELS_DIR) -> DarkPatternDetector:
    """Return a cached singleton DarkPatternDetector instance (loaded once)."""
    global _DEFAULT_DETECTOR
    if Path(models_dir) != MODELS_DIR:
        return DarkPatternDetector(models_dir=models_dir)

    if _DEFAULT_DETECTOR is None:
        with _DETECTOR_LOCK:
            if _DEFAULT_DETECTOR is None:
                _DEFAULT_DETECTOR = DarkPatternDetector(models_dir=MODELS_DIR)
    return _DEFAULT_DETECTOR


def reset_detector_cache() -> None:
    """Clear the cached singleton detector (useful for tests or model reloads)."""
    global _DEFAULT_DETECTOR
    with _DETECTOR_LOCK:
        _DEFAULT_DETECTOR = None


def detect_dark_patterns(website_text: str) -> Dict[str, Any]:
    """Public reusable interface for IntentShield dark-pattern text detection.

    Note on confidence scores:
        Each detection's `confidence` value is the trained Scikit-learn model's
        predicted probability for that category on synthetic training data. It
        represents statistical model confidence, not verified factual certainty.
    """
    validate_text_input(website_text, allow_empty=False)
    detector = get_detector()
    return detector.detect(website_text)
