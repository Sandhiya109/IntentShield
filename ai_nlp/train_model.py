"""Train the IntentShield multi-label dark-pattern text classifier.

Pipeline:
1. Load and validate `dataset/dark_patterns_dataset.csv`.
2. Hold out a 20% grouped test split (`GroupShuffleSplit` on `group_id`) that
   is NEVER used for fitting, hyperparameter selection, or threshold tuning.
3. Run 5-fold `GroupKFold` cross-validation on the remaining 80% (`train_val`)
   to select `LogisticRegression` regularization strength `C` and tune
   per-category probability thresholds using out-of-fold probabilities.
4. Fit the final `TfidfVectorizer` (unigrams + bigrams, preserving numbers,
   currency symbols, percentages, and times), `MultiLabelBinarizer`, and
   `OneVsRestClassifier(LogisticRegression)` on `train_val` only.
5. Save joblib artifacts and `model_metadata.json`.
"""

from __future__ import annotations

import hashlib
import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, List, Tuple

import joblib
import nltk
import numpy as np
import pandas as pd
import sklearn
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import f1_score, precision_score, recall_score
from sklearn.model_selection import GroupKFold, GroupShuffleSplit
from sklearn.multiclass import OneVsRestClassifier
from sklearn.preprocessing import MultiLabelBinarizer

from .config import (
    CATEGORIES,
    CLASSIFIER_PATH,
    CV_FOLDS,
    DATASET_PATH,
    LABEL_BINARIZER_PATH,
    METADATA_PATH,
    MODELS_DIR,
    NEGATION_SCOPE_WINDOW,
    RANDOM_STATE,
    SYNTHETIC_DATA_DISCLAIMER,
    TEST_SIZE,
    VECTORIZER_PATH,
)
from .text_preprocessor import TFIDF_TOKEN_PATTERN, preprocess_for_model


def _sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as fp:
        for chunk in iter(lambda: fp.read(65536), b""):
            digest.update(chunk)
    return digest.hexdigest()


def load_dataset(dataset_path: Path = DATASET_PATH) -> pd.DataFrame:
    """Load and validate the labelled multi-label dataset CSV."""
    if not dataset_path.exists():
        raise FileNotFoundError(
            f"Dataset not found at {dataset_path}. Run `python -m ai_nlp.build_dataset` first."
        )

    df = pd.read_csv(dataset_path)
    required_cols = {"text", *CATEGORIES}
    missing = required_cols - set(df.columns)
    if missing:
        raise ValueError(f"Dataset is missing required column(s): {sorted(missing)}")

    df["text"] = df["text"].astype(str).str.strip()
    if (df["text"] == "").any():
        raise ValueError("Dataset contains empty text rows.")

    for col in CATEGORIES:
        values = set(df[col].unique())
        if not values.issubset({0, 1}):
            raise ValueError(f"Column '{col}' must contain only binary values 0 or 1; found {values}.")
        df[col] = df[col].astype(int)

    if "group_id" not in df.columns:
        df["group_id"] = [f"row_{i}" for i in range(len(df))]
    if "example_type" not in df.columns:
        df["example_type"] = np.where(df[CATEGORIES].sum(axis=1) == 0, "normal", "manipulative")

    # Verify zero exact duplicates
    norm_texts = df["text"].str.lower().str.replace(r"\s+", " ", regex=True)
    dup_count = int(norm_texts.duplicated().sum())
    if dup_count > 0:
        raise ValueError(f"Dataset contains {dup_count} duplicate text row(s).")

    return df


def _build_vectorizer() -> TfidfVectorizer:
    """Construct a TF-IDF vectorizer aligned with preprocess_text output."""
    return TfidfVectorizer(
        ngram_range=(1, 2),
        sublinear_tf=True,
        min_df=1,
        max_features=8000,
        lowercase=False,  # Already lowercased consistently in preprocess_text
        token_pattern=TFIDF_TOKEN_PATTERN,
    )


def _build_classifier(c_value: float) -> OneVsRestClassifier:
    """Construct the multi-label LogisticRegression classifier."""
    base_estimator = LogisticRegression(
        C=c_value,
        class_weight="balanced",
        max_iter=2000,
        solver="lbfgs",
        random_state=RANDOM_STATE,
    )
    return OneVsRestClassifier(base_estimator)


def _rows_to_label_tuples(df: pd.DataFrame) -> List[Tuple[str, ...]]:
    labels: List[Tuple[str, ...]] = []
    for row in df[CATEGORIES].itertuples(index=False, name=None):
        active = tuple(cat for cat, flag in zip(CATEGORIES, row) if flag == 1)
        labels.append(active)
    return labels


def _tune_threshold(y_true: np.ndarray, y_prob: np.ndarray) -> Tuple[float, Dict[str, float]]:
    """Select an optimal probability threshold on out-of-fold validation predictions.

    Balances F1 maximization with a preference for high precision so ambiguous
    legitimate sentences do not trigger false alarms.
    """
    candidates = np.round(np.arange(0.35, 0.86, 0.01), 2)
    best_thresh = 0.50
    best_score = (-1.0, -1.0, -1.0)
    best_metrics = {"precision": 0.0, "recall": 0.0, "f1": 0.0}

    for thresh in candidates:
        y_pred = (y_prob >= thresh).astype(int)
        if y_pred.sum() == 0:
            continue
        prec = float(precision_score(y_true, y_pred, zero_division=0))
        rec = float(recall_score(y_true, y_pred, zero_division=0))
        f1 = float(f1_score(y_true, y_pred, zero_division=0))

        # Optimize F1 score with a mild precision preference and tie-breaker around 0.50
        # (avoids extreme thresholds that destroy recall on small validation folds).
        beta_sq = 0.85 ** 2
        f_beta = (
            ((1.0 + beta_sq) * prec * rec) / (beta_sq * prec + rec)
            if (prec + rec) > 0
            else 0.0
        )
        centered_bonus = -abs(float(thresh) - 0.50) * 0.002
        score = (f_beta + centered_bonus, f1, prec)

        if score > best_score:
            best_score = score
            best_thresh = float(thresh)
            best_metrics = {
                "precision": round(prec, 4),
                "recall": round(rec, 4),
                "f1": round(f1, 4),
            }

    return best_thresh, best_metrics


def _compute_oof_probabilities(
    texts: np.ndarray,
    y_bin: np.ndarray,
    groups: np.ndarray,
    c_value: float,
) -> np.ndarray:
    """Generate out-of-fold validation probabilities using GroupKFold."""
    gkf = GroupKFold(n_splits=CV_FOLDS)
    oof_probs = np.zeros_like(y_bin, dtype=float)

    for fold_train_idx, fold_val_idx in gkf.split(texts, y_bin, groups=groups):
        vec = _build_vectorizer()
        X_tr = vec.fit_transform(texts[fold_train_idx])
        X_va = vec.transform(texts[fold_val_idx])

        clf = _build_classifier(c_value=c_value)
        clf.fit(X_tr, y_bin[fold_train_idx])
        oof_probs[fold_val_idx] = clf.predict_proba(X_va)

    return oof_probs


def train_and_save(
    dataset_path: Path = DATASET_PATH,
    models_dir: Path = MODELS_DIR,
) -> Dict[str, object]:
    """Run grouped training, CV threshold tuning, and persist model artifacts."""
    df = load_dataset(dataset_path)
    print(f"Loaded {len(df)} validated unique records from {dataset_path}")

    # Preprocess all sentences using the exact shared inference pipeline
    processed_texts = np.array(
        [preprocess_for_model(t, negation_window=NEGATION_SCOPE_WINDOW) for t in df["text"].tolist()],
        dtype=object,
    )

    # Fit MultiLabelBinarizer with explicit canonical class ordering
    label_binarizer = MultiLabelBinarizer(classes=CATEGORIES)
    y_all = label_binarizer.fit_transform(_rows_to_label_tuples(df))
    groups = df["group_id"].astype(str).to_numpy()

    # Hold out a strict grouped test split (never seen during training or tuning)
    splitter = GroupShuffleSplit(n_splits=1, test_size=TEST_SIZE, random_state=RANDOM_STATE)
    train_idx, test_idx = next(splitter.split(processed_texts, y_all, groups=groups))

    train_texts = processed_texts[train_idx]
    y_train = y_all[train_idx]
    train_groups = groups[train_idx]
    test_groups = sorted(set(groups[test_idx].tolist()))

    print(
        f"Grouped split -> train_val: {len(train_idx)} rows "
        f"({len(set(train_groups))} groups) | held-out test: {len(test_idx)} rows "
        f"({len(test_groups)} groups)"
    )

    # Select regularization C via 5-fold GroupKFold OOF macro-F1 at default threshold 0.50
    c_candidates = [2.0, 4.0, 6.0, 8.0]
    best_c = c_candidates[0]
    best_cv_macro_f1 = -1.0
    best_oof_probs = None

    for c_val in c_candidates:
        oof_probs = _compute_oof_probabilities(train_texts, y_train, train_groups, c_value=c_val)
        cv_preds = (oof_probs >= 0.50).astype(int)
        macro_f1 = float(f1_score(y_train, cv_preds, average="macro", zero_division=0))
        micro_f1 = float(f1_score(y_train, cv_preds, average="micro", zero_division=0))
        print(f"  CV (C={c_val:.1f}) -> macro_F1={macro_f1:.4f}, micro_F1={micro_f1:.4f}")
        if macro_f1 > best_cv_macro_f1:
            best_cv_macro_f1 = macro_f1
            best_c = c_val
            best_oof_probs = oof_probs

    assert best_oof_probs is not None
    print(f"Selected C={best_c:.1f} (OOF macro_F1@0.50 = {best_cv_macro_f1:.4f})")

    # Tune per-category thresholds on OOF probabilities from train_val only
    thresholds: Dict[str, float] = {}
    oof_metrics: Dict[str, Dict[str, float]] = {}
    for col_idx, category in enumerate(label_binarizer.classes_):
        thresh, metrics = _tune_threshold(y_train[:, col_idx], best_oof_probs[:, col_idx])
        thresholds[category] = thresh
        oof_metrics[category] = metrics
        print(
            f"  Tuned threshold [{category}] = {thresh:.2f} "
            f"(OOF P={metrics['precision']:.3f}, R={metrics['recall']:.3f}, F1={metrics['f1']:.3f})"
        )

    # Fit final vectorizer and classifier on train_val ONLY (leaving held-out test unseen)
    vectorizer = _build_vectorizer()
    X_train_final = vectorizer.fit_transform(train_texts)

    classifier = _build_classifier(c_value=best_c)
    classifier.fit(X_train_final, y_train)

    # Persist artifacts
    models_dir.mkdir(parents=True, exist_ok=True)
    joblib.dump(classifier, models_dir / CLASSIFIER_PATH.name)
    joblib.dump(vectorizer, models_dir / VECTORIZER_PATH.name)
    joblib.dump(label_binarizer, models_dir / LABEL_BINARIZER_PATH.name)

    metadata: Dict[str, object] = {
        "model_type": "OneVsRestClassifier(LogisticRegression)",
        "vectorizer_type": "TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True)",
        "categories": list(label_binarizer.classes_),
        "thresholds": thresholds,
        "best_C": best_c,
        "class_weight": "balanced",
        "random_state": RANDOM_STATE,
        "test_size": TEST_SIZE,
        "cv_folds": CV_FOLDS,
        "tfidf_token_pattern": TFIDF_TOKEN_PATTERN,
        "negation_scope_window": NEGATION_SCOPE_WINDOW,
        "vocabulary_size": int(len(vectorizer.vocabulary_)),
        "dataset_path": str(dataset_path.name),
        "dataset_sha256": _sha256_file(dataset_path),
        "dataset_total_rows": int(len(df)),
        "train_val_rows": int(len(train_idx)),
        "held_out_test_rows": int(len(test_idx)),
        "train_group_ids": sorted(set(train_groups.tolist())),
        "test_group_ids": test_groups,
        "oof_validation_metrics": oof_metrics,
        "trained_at_utc": datetime.now(timezone.utc).isoformat(),
        "package_versions": {
            "scikit_learn": sklearn.__version__,
            "numpy": np.__version__,
            "pandas": pd.__version__,
            "nltk": nltk.__version__,
            "joblib": joblib.__version__,
        },
        "probability_note": (
            "Confidence values are model-estimated probabilities derived from "
            "LogisticRegression with balanced class weighting on synthetic data. "
            "They are NOT verified factual certainty."
        ),
        "disclaimer": SYNTHETIC_DATA_DISCLAIMER,
    }

    metadata_path = models_dir / METADATA_PATH.name
    with metadata_path.open("w", encoding="utf-8") as fp:
        json.dump(metadata, fp, indent=2)

    print(f"\nSaved model artifacts to {models_dir}")
    print(f"  - {CLASSIFIER_PATH.name}")
    print(f"  - {VECTORIZER_PATH.name}")
    print(f"  - {LABEL_BINARIZER_PATH.name}")
    print(f"  - {METADATA_PATH.name}")
    return metadata


if __name__ == "__main__":
    train_and_save()
