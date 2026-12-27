"""Shared configuration and constants for the IntentShield AI/NLP module."""

from pathlib import Path

# Base paths
MODULE_DIR = Path(__file__).resolve().parent
DATASET_DIR = MODULE_DIR / "dataset"
MODELS_DIR = MODULE_DIR / "models"

DATASET_PATH = DATASET_DIR / "dark_patterns_dataset.csv"
CLASSIFIER_PATH = MODELS_DIR / "text_classifier.joblib"
VECTORIZER_PATH = MODELS_DIR / "tfidf_vectorizer.joblib"
LABEL_BINARIZER_PATH = MODELS_DIR / "label_binarizer.joblib"
METADATA_PATH = MODELS_DIR / "model_metadata.json"

# Supported dark-pattern categories (multi-label binary targets)
CATEGORIES = [
    "fake_urgency",
    "false_scarcity",
    "hidden_costs",
    "forced_actions",
]

# Reproducibility and split configuration
RANDOM_STATE = 42
TEST_SIZE = 0.20
CV_FOLDS = 5

# Input safety limits
MAX_TEXT_LENGTH = 50_000
MAX_SENTENCES = 500

# Default fallback threshold only if metadata lacks one (training always tunes per-category thresholds)
DEFAULT_THRESHOLD = 0.50

# Negation-scope window applied consistently in training, evaluation, and inference
NEGATION_SCOPE_WINDOW = 5

# Human-readable explanations per category (used alongside evidence extracted from actual text)
CATEGORY_EXPLANATIONS = {
    "fake_urgency": (
        "This text uses time-pressure language that may rush the user into acting "
        "before reviewing details or alternatives."
    ),
    "false_scarcity": (
        "This text signals limited stock or dwindling availability, which may "
        "pressure the user into buying quickly due to fear of missing out."
    ),
    "hidden_costs": (
        "This text mentions extra, additional, or deferred fees, taxes, or "
        "surcharges that may not be fully disclosed upfront."
    ),
    "forced_actions": (
        "This text suggests an option, add-on, or recurring subscription is "
        "pre-selected, mandatory, or automatically included without clear opt-in."
    ),
}

# Severity mapping based on category risk and model probability relative to threshold.
# Note: Probabilities are model-derived scores on synthetic training data, NOT factual certainty.
BASE_SEVERITY = {
    "fake_urgency": "medium",
    "false_scarcity": "medium",
    "hidden_costs": "high",
    "forced_actions": "high",
}

SYNTHETIC_DATA_DISCLAIMER = (
    "All training and evaluation records in dark_patterns_dataset.csv are "
    "artificially generated synthetic examples for academic/prototype development. "
    "They do not represent verified real-world website observations. Model "
    "probabilities reflect statistical confidence relative to this synthetic "
    "corpus and must not be interpreted as factual or legal certainty."
)
